import { inspect } from 'node:util';

declare const console: { log(message: string): void };

declare const process: {
    stdout: { isTTY?: boolean };
    env: Record<string, string | undefined>;
};

export type LogLevel = 'error' | 'warn' | 'info' | 'debug' | 'verbose';

export type LogValue = string | (() => string | undefined);

export interface LoggerOptions {
    level?: LogLevel;
    format?: string;
    source?: LogValue;
    context?: LogValue;
    timestamps?: boolean;
}

export interface LogOptions {
    source?: LogValue;
    context?: LogValue;
    timestamp?: Date | number;
}

const LEVELS: Record<LogLevel, number> = {
    error: 0,
    warn: 1,
    info: 2,
    debug: 3,
    verbose: 4
};

const COLOURS: Record<LogLevel | 'timestamp' | 'metadata', string> = {
    timestamp: '\u001B[38;2;155;89;182m',
    metadata: '\u001B[38;2;56;178;127m',
    error: '\u001B[31m',
    warn: '\u001B[38;2;241;196;15m',
    info: '\u001B[38;2;52;152;219m',
    debug: '\u001B[38;2;163;184;204m',
    verbose: '\u001B[38;2;100;116;139m'
};

const RESET = '\u001B[0m';

export class Logger {
    private readonly parent: Logger | undefined;
    private readonly level: LogLevel;
    private readonly format: string;
    private readonly source: LogValue | undefined;
    private readonly context: LogValue | undefined;
    private readonly timestamps: boolean;

    public constructor(options: LoggerOptions = {}, parent?: Logger) {
        this.parent = parent;
        this.level = options.level ?? parent?.level ?? 'info';
        this.format = options.format ?? parent?.format ?? 'YYYY-MM-DD HH:mm:ss';
        this.source = options.source;
        this.context = options.context;
        this.timestamps = options.timestamps ?? parent?.timestamps ?? true;
    }

    /**
     * Logs an error message
     */
    public error(message: unknown, options: LogOptions = {}): void {
        this.log('error', message, options);
    }

    /**
     * Logs a warning message
     */
    public warn(message: unknown, options: LogOptions = {}): void {
        this.log('warn', message, options);
    }

    /**
     * Logs an informational message
     */
    public info(message: unknown, options: LogOptions = {}): void {
        this.log('info', message, options);
    }

    /**
     * Logs a debug message
     */
    public debug(message: unknown, options: LogOptions = {}): void {
        this.log('debug', message, options);
    }

    /**
     * Logs a verbose message
     */
    public verbose(message: unknown, options: LogOptions = {}): void {
        this.log('verbose', message, options);
    }

    /**
     * Creates a child logger that inherits this logger's settings
     */
    public child(options: LoggerOptions = {}): Logger {
        return new Logger(options, this);
    }

    private log(level: LogLevel, message: unknown, options: LogOptions): void {
        if (LEVELS[level] > LEVELS[this.level]) return;

        const useColours = process.stdout.isTTY === true && process.env.NO_COLOR === undefined;
        const metadata = this.resolveMetadata(options);
        const parts: string[] = [];

        if (this.timestamps) {
            const timestamp = options.timestamp ?? Date.now();
            const date = timestamp instanceof Date ? timestamp : new Date(timestamp);

            if (Number.isNaN(date.getTime())) {
                throw new RangeError('timestamp must be a valid date');
            }

            parts.push(
                useColours
                    ? `[${COLOURS.timestamp}${this.formatDate(date)}${RESET}]`
                    : `[${this.formatDate(date)}]`
            );
        }

        if (metadata.source) parts.push(this.formatMetadata(metadata.source, useColours));
        if (metadata.context) parts.push(this.formatMetadata(metadata.context, useColours));

        const output = message instanceof Error
            ? message.stack ?? message.message
            : typeof message === 'string'
                ? message
                : inspect(message, { depth: null, colors: false });

        parts.push(this.colour(output, COLOURS[level], useColours));

        console.log(parts.join(' '));
    }

    private formatDate(date: Date): string {
        const values: Record<string, string> = {
            YYYY: String(date.getFullYear()),
            MM: String(date.getMonth() + 1).padStart(2, '0'),
            DD: String(date.getDate()).padStart(2, '0'),
            HH: String(date.getHours()).padStart(2, '0'),
            mm: String(date.getMinutes()).padStart(2, '0'),
            ss: String(date.getSeconds()).padStart(2, '0')
        };

        return this.format.replace(/YYYY|MM|DD|HH|mm|ss/g, token => values[token] ?? token);
    }

    private colour(value: string, colour: string, enabled: boolean): string {
        return enabled ? `${colour}${value}${RESET}` : value;
    }

    private formatMetadata(value: string, enabled: boolean): string {
        return enabled ? `[${COLOURS.metadata}${value}${RESET}]` : `[${value}]`;
    }

    private resolveMetadata(options: LogOptions): { source?: string; context?: string } {
        const inherited = this.parent?.getMetadataDefaults() ?? {};
        const source = options.source ?? this.source ?? inherited.source;
        const context = options.context ?? this.context ?? inherited.context;
        const resolvedSource = typeof source === 'function' ? source() : source;
        const resolvedContext = typeof context === 'function' ? context() : context;

        return {
            ...(resolvedSource === undefined ? {} : { source: resolvedSource }),
            ...(resolvedContext === undefined ? {} : { context: resolvedContext })
        };
    }

    private getMetadataDefaults(): { source?: LogValue; context?: LogValue } {
        const inherited = this.parent?.getMetadataDefaults() ?? {};
        const source = this.source ?? inherited.source;
        const context = this.context ?? inherited.context;

        return {
            ...(source === undefined ? {} : { source }),
            ...(context === undefined ? {} : { context })
        };
    }
}