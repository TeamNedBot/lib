import * as SentrySDK from '@sentry/node';
import type { NodeOptions } from '@sentry/node';
import type { Logger } from '@teamnedbot/logger';

export interface SentryOptions {
    logger: Logger;
    dsn?: string;
    environment?: string;
    release?: string;
    enabled?: boolean;
    sdk?: Omit<NodeOptions, 'dsn' | 'environment' | 'release'>;
}

export interface SentryCaptureOptions {
    source?: string;
    context?: string;
    tags?: Record<string, string>;
}

export class Sentry {
    private readonly logger: Logger;
    private readonly dsn: string | undefined;
    private readonly environment: string | undefined;
    private readonly release: string | undefined;
    private readonly enabled: boolean;
    private readonly sdkOptions: Omit<NodeOptions, 'dsn' | 'environment' | 'release'>;
    private initialized = false;

    public constructor(options: SentryOptions) {
        this.logger = options.logger;
        this.dsn = options.dsn;
        this.environment = options.environment;
        this.release = options.release;
        this.enabled = options.enabled ?? Boolean(options.dsn);
        this.sdkOptions = options.sdk ?? {};
    }

    public get active(): boolean {
        return this.initialized && SentrySDK.isEnabled();
    }

    /**
     * Initialises the Sentry SDK
     */
    public init(): void {
        if (!this.enabled || !this.dsn) {
            this.logger.debug('Sentry disabled');
            return;
        }

        if (SentrySDK.isInitialized()) {
            throw new Error('Sentry SDK has already been initialised');
        }

        SentrySDK.init({
            ...this.sdkOptions,
            dsn: this.dsn,
            ...(this.environment === undefined ? {} : { environment: this.environment }),
            ...(this.release === undefined ? {} : { release: this.release })
        });

        this.initialized = true;
        this.logger.info('Sentry initialised');
    }

    /**
     * Captures an exception
     */
    public capture(error: unknown, options: SentryCaptureOptions = {}): string | undefined {
        if (!this.active || error === undefined || error === null) return undefined;

        const context = {
            ...(options.source === undefined ? {} : { Source: options.source }),
            ...(options.context === undefined ? {} : { Context: options.context })
        };

        return SentrySDK.captureException(error, {
            ...(options.tags === undefined ? {} : { tags: options.tags }),
            ...(Object.keys(context).length === 0 ? {} : { contexts: { Context: context } })
        });
    }

    /**
     * Captures a message
     */
    public captureMessage(message: string, level?: 'fatal' | 'error' | 'warning' | 'log' | 'info' | 'debug', options: SentryCaptureOptions = {}): string | undefined {
        if (!this.active) return undefined;

        return SentrySDK.captureMessage(message, {
            ...(level === undefined ? {} : { level }),
            ...(options.tags === undefined ? {} : { tags: options.tags })
        });
    }

    /**
     * Flushes pending events
     */
    public flush(timeout = 2000): Promise<boolean> {
        if (!this.active) return Promise.resolve(true);

        return SentrySDK.flush(timeout);
    }

    /**
     * Flushes pending events and closes the SDK
     */
    public async close(timeout = 2000): Promise<boolean> {
        if (!this.initialized) return true;

        const result = await SentrySDK.close(timeout);
        this.initialized = false;

        return result;
    }
}