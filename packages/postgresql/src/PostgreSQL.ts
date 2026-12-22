import { Pool, type PoolConfig } from 'pg';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Logger } from '@teamnedbot/logger';

export interface PostgreSQLOptions {
    logger: Logger;
    onError: (error: Error) => void;
    connection: PoolConfig;
    schema?: Record<string, unknown>;
    pool?: Omit<PoolConfig, 'connectionString' | 'user' | 'password' | 'host' | 'port' | 'database' | 'ssl'>;
}

export interface PostgreSQLStatus {
    connected: boolean;
    totalCount: number;
    idleCount: number;
    waitingCount: number;
}

export class PostgreSQL<TSchema extends Record<string, unknown> = Record<string, never>> {
    public readonly pool: Pool;
    public readonly db: NodePgDatabase<TSchema>;
    private readonly logger: Logger;
    private closed = false;

    public constructor(options: PostgreSQLOptions & { schema?: TSchema }) {
        this.logger = options.logger;
        this.pool = new Pool({
            ...options.connection,
            ...options.pool
        });
        this.db = drizzle(this.pool, options.schema ? { schema: options.schema } : {}) as NodePgDatabase<TSchema>;

        this.pool.on('connect', () => {
            this.logger.verbose('Client connected to PostgreSQL');
        });

        this.pool.on('remove', () => {
            this.logger.verbose('Client removed from PostgreSQL pool');
        });

        this.pool.on('error', error => {
            options.onError(error);
        });
    }

    /**
     * Verifies the connection by acquiring a client and running a lightweight query
     */
    public async connect(): Promise<void> {
        if (this.closed) {
            throw new Error('PostgreSQL pool has been closed');
        }

        const client = await this.pool.connect();

        try {
            await client.query('SELECT 1');
            this.logger.info('Connected to PostgreSQL');
        } finally {
            client.release();
        }
    }

    /**
     * Executes a callback inside a Drizzle transaction
     */
    public transaction<T>(
        callback: (transaction: Parameters<Parameters<NodePgDatabase<TSchema>['transaction']>[0]>[0]) => Promise<T>
    ): Promise<T> {
        if (this.closed) {
            throw new Error('PostgreSQL pool has been closed');
        }

        return this.db.transaction(callback);
    }

    /**
     * Returns the current connection pool status
     */
    public status(): PostgreSQLStatus {
        return {
            connected: !this.closed && !this.pool.ended,
            totalCount: this.pool.totalCount,
            idleCount: this.pool.idleCount,
            waitingCount: this.pool.waitingCount
        };
    }

    /**
     * Closes the connection pool and releases its resources
     */
    public async disconnect(): Promise<void> {
        if (this.closed) return;

        this.closed = true;
        await this.pool.end();
        this.logger.info('Disconnected from PostgreSQL');
    }
}