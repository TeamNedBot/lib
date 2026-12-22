export class ConfigError extends Error {
    public readonly key: string;

    public constructor(key: string, message: string) {
        super(`${key} ${message}`);

        this.name = 'ConfigError';
        this.key = key;
    }
}