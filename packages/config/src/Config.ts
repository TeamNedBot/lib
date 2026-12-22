import { ConfigError } from './ConfigError.js';

export type ConfigSource = Record<string, string | undefined>;

export class Config {
    private readonly source: ConfigSource;

    public constructor(source: ConfigSource) {
        this.source = source;
    }

    /**
     * Checks whether a value is defined for the given key
     */
    public has(key: string): boolean {
        return this.source[key] !== undefined;
    }

    /**
     * Reads a string value, returning the fallback when it is not defined
     */
    public getString(key: string, fallback?: string): string | undefined {
        return this.source[key] ?? fallback;
    }

    /**
     * Reads a required string and rejects missing or whitespace-only values
     */
    public getRequiredString(key: string): string {
        const value = this.source[key];

        if (value === undefined || value.trim().length === 0) {
            throw new ConfigError(key, 'is required');
        }

        return value;
    }

    /**
     * Reads a boolean value
     * Accepts true/false, 1/0, yes/no and on/off
     */
    public getBoolean(key: string, fallback?: boolean): boolean | undefined {
        const value = this.source[key];

        if (value === undefined) return fallback;

        switch (value.trim().toLowerCase()) {
            case 'true':
            case '1':
            case 'yes':
            case 'on':
                return true;
            case 'false':
            case '0':
            case 'no':
            case 'off':
                return false;
            default:
                throw new ConfigError(key, 'must be a boolean');
        }
    }

    /**
     * Reads a finite numeric value
     */
    public getNumber(key: string, fallback?: number): number | undefined {
        const value = this.source[key];

        if (value === undefined) return fallback;
        if (value.trim().length === 0) throw new ConfigError(key, 'must be a number');

        const parsed = Number(value);

        if (!Number.isFinite(parsed)) {
            throw new ConfigError(key, 'must be a number');
        }

        return parsed;
    }

    /**
     * Reads a safe integer value
     */
    public getInteger(key: string, fallback?: number): number | undefined {
        const value = this.getNumber(key, fallback);

        if (value === undefined) return undefined;
        if (!Number.isSafeInteger(value)) throw new ConfigError(key, 'must be a safe integer');

        return value;
    }

    /**
     * Reads an integer greater than zero
     */
    public getPositiveInteger(key: string, fallback?: number): number | undefined {
        const value = this.getInteger(key, fallback);

        if (value === undefined) return undefined;
        if (value < 1) throw new ConfigError(key, 'must be a positive integer');

        return value;
    }

    /**
     * Reads an integer greater than or equal to zero
     */
    public getNonNegativeInteger(key: string, fallback?: number): number | undefined {
        const value = this.getInteger(key, fallback);

        if (value === undefined) return undefined;
        if (value < 0) throw new ConfigError(key, 'must be a non-negative integer');

        return value;
    }

    /**
     * Splits a string value into trimmed, non-empty entries
     */
    public getArray(key: string, fallback?: string[], separator = ','): string[] | undefined {
        if (separator.length === 0) throw new TypeError('separator must not be empty');

        const value = this.source[key];

        if (value === undefined) return fallback;

        return value
            .split(separator)
            .map(item => item.trim())
            .filter(Boolean);
    }

    /**
     * Reads a string value restricted to the supplied choices
     */
    public getEnum<const T extends string>(key: string, values: readonly T[], fallback?: T): T | undefined {
        if (values.length === 0) throw new TypeError('values must not be empty');

        const value = this.source[key];

        if (value === undefined) return fallback;
        if (!values.includes(value as T)) throw new ConfigError(key, `must be one of: ${values.join(', ')}`);

        return value as T;
    }
}