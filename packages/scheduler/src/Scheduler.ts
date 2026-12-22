import { randomUUID } from 'node:crypto';
import { Cron } from 'croner';
import type { Logger } from '@teamnedbot/logger';
import type { Redis } from '@teamnedbot/redis';

export interface SchedulerOptions {
    redis: Redis;
    logger: Logger;
    onError: (error: Error) => void;
    namespace?: string;
    pollInterval?: number;
    lockDuration?: number;
    concurrency?: number;
}

export interface JobSchedule {
    id?: string;
    runAt?: Date | number;
    delay?: number;
    interval?: number;
    cron?: string;
    timezone?: string;
    maxRetries?: number;
    retryDelay?: number;
}

export interface JobContext {
    id: string;
    attempt: number;
}

interface StoredJob {
    id: string;
    name: string;
    data: unknown;
    runAt: number;
    interval?: number;
    cron?: string;
    timezone?: string;
    maxRetries: number;
    retryDelay: number;
    attempts: number;
}

export type JobHandler = (data: unknown, context: JobContext) => void | Promise<void>;

const CLAIM_SCRIPT = `
local due = redis.call('ZRANGEBYSCORE', KEYS[1], '-inf', ARGV[1], 'LIMIT', 0, 1)
local jobId = due[1]
if jobId then
    redis.call('ZREM', KEYS[1], jobId)
else
    local expired = redis.call('ZRANGEBYSCORE', KEYS[2], '-inf', ARGV[1], 'LIMIT', 0, 1)
    jobId = expired[1]
    if jobId then redis.call('ZREM', KEYS[2], jobId) end
end
if not jobId then return nil end
local payload = redis.call('HGET', KEYS[3], jobId)
if not payload then return nil end
redis.call('ZADD', KEYS[2], ARGV[2], jobId)
return { jobId, payload }
`;

const COMPLETE_SCRIPT = `
redis.call('ZREM', KEYS[1], ARGV[1])
if ARGV[2] == '1' then
    redis.call('HDEL', KEYS[2], ARGV[1])
else
    redis.call('ZADD', KEYS[3], ARGV[3], ARGV[1])
    redis.call('HSET', KEYS[2], ARGV[1], ARGV[4])
end
return 1
`;

const RELEASE_SCRIPT = `
redis.call('ZREM', KEYS[1], ARGV[1])
redis.call('ZADD', KEYS[2], ARGV[2], ARGV[1])
redis.call('HSET', KEYS[3], ARGV[1], ARGV[3])
return 1
`;

export class Scheduler {
    private readonly redis: Redis;
    private readonly logger: Logger;
    private readonly options: Required<Omit<SchedulerOptions, 'redis' | 'logger' | 'onError'>>;
    private readonly onError: (error: Error) => void;
    private readonly handlers = new Map<string, JobHandler>();
    private readonly active = new Set<Promise<void>>();
    private timer: ReturnType<typeof setInterval> | null = null;
    private running = false;
    private polling = false;

    public constructor(options: SchedulerOptions) {
        this.redis = options.redis;
        this.logger = options.logger;
        this.onError = options.onError;
        this.options = {
            namespace: options.namespace ?? 'teamnedbot:scheduler',
            pollInterval: options.pollInterval ?? 1000,
            lockDuration: options.lockDuration ?? 30000,
            concurrency: options.concurrency ?? 5
        };

        if (!this.options.namespace.trim()) throw new TypeError('namespace must not be empty');
        if (!Number.isInteger(this.options.pollInterval) || this.options.pollInterval < 50) throw new RangeError('pollInterval must be an integer of at least 50');
        if (!Number.isInteger(this.options.lockDuration) || this.options.lockDuration < 1000) throw new RangeError('lockDuration must be an integer of at least 1000');
        if (!Number.isInteger(this.options.concurrency) || this.options.concurrency < 1) throw new RangeError('concurrency must be a positive integer');
    }

    public register(name: string, handler: JobHandler): void {
        if (!name.trim()) throw new TypeError('name must not be empty');
        if (this.handlers.has(name)) throw new Error(`A handler is already registered for ${name}`);
        this.handlers.set(name, handler);
    }

    public unregister(name: string): boolean {
        return this.handlers.delete(name);
    }

    public async schedule(name: string, data: unknown, schedule: JobSchedule = {}): Promise<string> {
        if (!this.handlers.has(name)) throw new Error(`No handler is registered for ${name}`);
        if (schedule.interval !== undefined && schedule.cron !== undefined) throw new TypeError('interval and cron cannot be used together');
        if (schedule.interval !== undefined && (!Number.isFinite(schedule.interval) || schedule.interval < 1000)) throw new RangeError('interval must be at least 1000 milliseconds');
        if (schedule.delay !== undefined && (!Number.isFinite(schedule.delay) || schedule.delay < 0)) throw new RangeError('delay must be a non-negative number');
        if (schedule.maxRetries !== undefined && (!Number.isInteger(schedule.maxRetries) || schedule.maxRetries < 0)) throw new RangeError('maxRetries must be a non-negative integer');
        if (schedule.retryDelay !== undefined && (!Number.isFinite(schedule.retryDelay) || schedule.retryDelay < 0)) throw new RangeError('retryDelay must be a non-negative number');

        const runAt = schedule.runAt instanceof Date
            ? schedule.runAt.getTime()
            : schedule.runAt ?? (schedule.cron && schedule.delay === undefined
                ? this.getNextCronRun(schedule.cron, schedule.timezone)
                : Date.now() + (schedule.delay ?? 0));
        if (!Number.isFinite(runAt)) throw new RangeError('runAt must be a valid timestamp');
        if (schedule.cron) this.getNextCronRun(schedule.cron, schedule.timezone);

        const id = schedule.id ?? randomUUID();
        const job: StoredJob = {
            id,
            name,
            data,
            runAt,
            maxRetries: schedule.maxRetries ?? 0,
            retryDelay: schedule.retryDelay ?? 5000,
            attempts: 0,
            ...(schedule.interval === undefined ? {} : { interval: schedule.interval }),
            ...(schedule.cron === undefined ? {} : { cron: schedule.cron }),
            ...(schedule.timezone === undefined ? {} : { timezone: schedule.timezone })
        };

        const client = this.redis.require();
        const result = await client.multi()
            .hSet(this.jobsKey, id, JSON.stringify(job))
            .zAdd(this.dueKey, { score: runAt, value: id })
            .exec();

        if (!result) throw new Error('Failed to schedule job');
        return id;
    }

    public async cancel(id: string): Promise<boolean> {
        const client = this.redis.require();
        const result = await client.multi()
            .zRem(this.dueKey, id)
            .zRem(this.processingKey, id)
            .hDel(this.jobsKey, id)
            .exec();

        return Number(result?.[2] ?? 0) > 0;
    }

    public async start(): Promise<void> {
        if (this.running) return;
        if (!this.redis.connected) throw new Error('Redis is not connected');

        this.running = true;
        this.logger.info('Scheduler started');
        this.timer = setInterval(() => {
            void this.poll().catch(error => this.forwardError(error));
        }, this.options.pollInterval);
        this.timer.unref();
        await this.poll();
    }

    public async stop(): Promise<void> {
        if (!this.running && !this.timer) return;
        this.running = false;
        if (this.timer) clearInterval(this.timer);
        this.timer = null;

        while (this.polling) await new Promise(resolve => setTimeout(resolve, 10));
        await Promise.allSettled([...this.active]);
        this.logger.info('Scheduler stopped');
    }

    private async poll(): Promise<void> {
        if (!this.running || this.polling) return;
        this.polling = true;

        try {
            while (this.running && this.active.size < this.options.concurrency) {
                const claimed = await this.claim();
                if (!claimed) break;

                const task = this.execute(claimed)
                    .catch(error => this.forwardError(error))
                    .finally(() => this.active.delete(task));
                this.active.add(task);
            }
        } finally {
            this.polling = false;
        }
    }

    private async claim(): Promise<StoredJob | null> {
        const now = Date.now();
        const result = await this.redis.require().eval(CLAIM_SCRIPT, {
            keys: [this.dueKey, this.processingKey, this.jobsKey],
            arguments: [String(now), String(now + this.options.lockDuration)]
        }) as string[] | null;

        if (!result) return null;
        try {
            return JSON.parse(result[1]!) as StoredJob;
        } catch (error) {
            await this.redis.require().multi()
                .zRem(this.processingKey, result[0]!)
                .hDel(this.jobsKey, result[0]!)
                .exec();
            this.forwardError(error);
            return null;
        }
    }

    private async execute(job: StoredJob): Promise<void> {
        const handler = this.handlers.get(job.name);
        if (!handler) {
            this.forwardError(new Error(`No handler is registered for scheduled job ${job.name}`));
            await this.complete(job, true);
            return;
        }

        const heartbeat = setInterval(() => {
            void this.redis.require().zAdd(this.processingKey, {
                score: Date.now() + this.options.lockDuration,
                value: job.id
            }).catch(error => this.forwardError(error));
        }, Math.floor(this.options.lockDuration / 3));
        heartbeat.unref();

        try {
            await handler(job.data, { id: job.id, attempt: job.attempts + 1 });
            await this.complete(job, false);
        } catch (error) {
            const normalised = this.toError(error);
            this.forwardError(normalised);
            job.attempts += 1;

            if (job.attempts <= job.maxRetries) {
                job.runAt = Date.now() + job.retryDelay;
                await this.release(job);
            } else {
                await this.complete(job, job.interval === undefined && job.cron === undefined);
            }
        } finally {
            clearInterval(heartbeat);
        }
    }

    private async complete(job: StoredJob, remove: boolean): Promise<void> {
        if (remove) {
            await this.redis.require().eval(COMPLETE_SCRIPT, {
                keys: [this.processingKey, this.jobsKey, this.dueKey],
                arguments: [job.id, '1', '0', '']
            });
            return;
        }

        if (job.interval !== undefined) {
            job.runAt = Date.now() + job.interval;
        } else if (job.cron !== undefined) {
            job.runAt = this.getNextCronRun(job.cron, job.timezone);
        } else {
            await this.redis.require().eval(COMPLETE_SCRIPT, {
                keys: [this.processingKey, this.jobsKey, this.dueKey],
                arguments: [job.id, '1', '0', '']
            });
            return;
        }

        await this.redis.require().eval(COMPLETE_SCRIPT, {
            keys: [this.processingKey, this.jobsKey, this.dueKey],
            arguments: [job.id, '0', String(job.runAt), JSON.stringify(job)]
        });
    }

    private async release(job: StoredJob): Promise<void> {
        await this.redis.require().eval(RELEASE_SCRIPT, {
            keys: [this.processingKey, this.dueKey, this.jobsKey],
            arguments: [job.id, String(job.runAt), JSON.stringify(job)]
        });
    }

    private getNextCronRun(expression: string, timezone?: string): number {
        const cron = new Cron(expression, { paused: true, ...(timezone === undefined ? {} : { timezone }) });
        const next = cron.nextRun();
        cron.stop();
        if (!next) throw new Error(`Cron expression has no upcoming execution: ${expression}`);
        return next.getTime();
    }

    private forwardError(error: unknown): void {
        this.onError(this.toError(error));
    }

    private toError(error: unknown): Error {
        return error instanceof Error ? error : new Error(String(error));
    }

    private get jobsKey(): string {
        return `${this.options.namespace}:jobs`;
    }

    private get dueKey(): string {
        return `${this.options.namespace}:due`;
    }

    private get processingKey(): string {
        return `${this.options.namespace}:processing`;
    }
}