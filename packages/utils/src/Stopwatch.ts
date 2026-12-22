function now(): number {
    return (globalThis as typeof globalThis & { performance: { now: () => number } }).performance.now();
}

/**
 * Measures elapsed time using a monotonic clock
 */
export class Stopwatch {
    private startedAt: number | undefined;
    private elapsedTime = 0;

    /**
     * Starts or resumes the stopwatch
     */
    public start(): this {
        if (this.startedAt === undefined) {
            this.startedAt = now();
        }

        return this;
    }

    /**
     * Stops the stopwatch and returns the elapsed time in milliseconds
     */
    public stop(): number {
        if (this.startedAt !== undefined) {
            this.elapsedTime += now() - this.startedAt;
            this.startedAt = undefined;
        }

        return this.elapsedTime;
    }

    /**
     * Resets the stopwatch and returns it to its initial state
     */
    public reset(): this {
        this.startedAt = undefined;
        this.elapsedTime = 0;

        return this;
    }

    /**
     * Returns the elapsed time in milliseconds without stopping the stopwatch
     */
    public getElapsed(): number {
        return this.elapsedTime + (this.startedAt === undefined ? 0 : now() - this.startedAt);
    }

    /**
     * Indicates whether the stopwatch is running
     */
    public get isRunning(): boolean {
        return this.startedAt !== undefined;
    }
}