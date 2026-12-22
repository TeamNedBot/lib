import { createClient, type RedisClientOptions, type RedisClientType } from 'redis';
import type { Logger } from '@teamnedbot/logger';

export type RedisClient = RedisClientType;

export interface RedisOptions {
    logger: Logger;
    onError: (error: Error) => void;
    url?: string;
    socket?: RedisClientOptions['socket'];
    username?: string;
    password?: string;
    database?: number;
    clientOptions?: Omit<RedisClientOptions, 'url' | 'socket' | 'username' | 'password' | 'database'>;
}

export interface RedisStatus {
    connected: boolean;
    latency: number | null;
}

export class Redis {
    public client: RedisClient | null = null;
    public subscriber: RedisClient | null = null;

    private readonly options: RedisOptions;
    private readonly logger: Logger;
    private connectPromise: Promise<void> | null = null;
    private disconnectPromise: Promise<void> | null = null;
    private subscriberConnectPromise: Promise<void> | null = null;

    public constructor(options: RedisOptions) {
        this.options = options;
        this.logger = options.logger;
    }

    public get connected(): boolean {
        return this.client?.isReady ?? false;
    }

    /**
     * Opens the Redis connection
     */
    public async connect(): Promise<void> {
        if (this.disconnectPromise) {
            await this.disconnectPromise;
            return this.connect();
        }

        if (this.connected) return;
        if (this.connectPromise) return this.connectPromise;

        const client = createClient(this.createOptions());
        this.client = client;

        client.on('ready', () => this.logger.debug('Connected to Redis'));
        client.on('end', () => this.logger.debug('Disconnected from Redis'));
        client.on('error', error => this.options.onError(error));

        this.connectPromise = client.connect().then(() => undefined);

        try {
            await this.connectPromise;
        } catch (error) {
            if (this.client === client) this.client = null;
            if (client.isOpen) client.destroy();
            throw error;
        } finally {
            this.connectPromise = null;
        }
    }

    /**
     * Closes the Redis connections
     */
    public async disconnect(): Promise<void> {
        if (this.disconnectPromise) return this.disconnectPromise;

        this.disconnectPromise = (async () => {
            await this.connectPromise?.catch(() => undefined);
            await this.subscriberConnectPromise?.catch(() => undefined);

            const subscriber = this.subscriber;
            this.subscriber = null;

            if (subscriber) {
                if (subscriber.isOpen) await subscriber.quit();
                else subscriber.destroy();
            }

            const client = this.client;
            this.client = null;

            if (client) {
                if (client.isOpen) await client.quit();
                else client.destroy();
            }
        })();

        try {
            await this.disconnectPromise;
        } finally {
            this.disconnectPromise = null;
            this.subscriberConnectPromise = null;
        }
    }

    /**
     * Returns connection status and ping latency
     */
    public async status(): Promise<RedisStatus> {
        let latency: number | null = null;

        if (this.connected) {
            try {
                const started = Date.now();
                await this.require().ping();
                latency = Date.now() - started;
            } catch (error) {
                this.options.onError(error instanceof Error ? error : new Error(String(error)));
            }
        }

        return { connected: this.connected, latency };
    }

    /**
     * Returns the connected Redis client
     */
    public require(): RedisClient {
        if (!this.connected || !this.client) {
            throw new Error('Redis is not connected');
        }

        return this.client;
    }

    /**
     * Subscribes using a dedicated Redis connection
     */
    public async subscribe(channel: string, callback: (message: string) => void | Promise<void>): Promise<void> {
        if (!this.connected || !this.client) {
            throw new Error('Redis is not connected');
        }

        if (!this.subscriber) {
            const subscriber = this.client.duplicate();
            this.subscriber = subscriber;
            subscriber.on('error', error => this.options.onError(error));
            this.subscriberConnectPromise = subscriber.connect().then(() => undefined);

            try {
                await this.subscriberConnectPromise;
            } catch (error) {
                if (this.subscriber === subscriber) this.subscriber = null;
                if (subscriber.isOpen) subscriber.destroy();
                throw error;
            } finally {
                this.subscriberConnectPromise = null;
            }
        } else if (this.subscriberConnectPromise) {
            await this.subscriberConnectPromise;
        }

        if (!this.subscriber?.isReady) {
            throw new Error('Redis subscriber is not connected');
        }

        await this.subscriber.subscribe(channel, callback);
    }

    /**
     * Publishes a message to a Redis channel
     */
    public publish(channel: string, message: string): Promise<number> {
        return this.require().publish(channel, message);
    }

    private createOptions(): RedisClientOptions {
        const connectionOptions: RedisClientOptions = {
            ...this.options.clientOptions,
            ...(this.options.url === undefined ? {} : { url: this.options.url }),
            ...(this.options.username === undefined ? {} : { username: this.options.username }),
            ...(this.options.password === undefined ? {} : { password: this.options.password }),
            ...(this.options.database === undefined ? {} : { database: this.options.database }),
            ...(this.options.socket === undefined ? {} : { socket: this.options.socket })
        };

        if (this.options.database !== undefined && (!Number.isInteger(this.options.database) || this.options.database < 0)) {
            throw new RangeError('database must be a non-negative integer');
        }

        return connectionOptions;
    }
}