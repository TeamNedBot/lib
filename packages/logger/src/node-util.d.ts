declare module 'node:util' {
    export function inspect(value: unknown, options?: { depth?: number | null; colors?: boolean }): string;
}