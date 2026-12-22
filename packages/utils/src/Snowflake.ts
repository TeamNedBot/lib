/**
 * Generates and deconstructs snowflakes using a custom epoch and worker ID
 */
export class Snowflake {
    private static readonly TIMESTAMP_BITS = 41n;
    private static readonly WORKER_BITS = 10n;
    private static readonly SEQUENCE_BITS = 12n;
    private static readonly MAX_WORKER_ID = (1n << Snowflake.WORKER_BITS) - 1n;
    private static readonly MAX_SEQUENCE = (1n << Snowflake.SEQUENCE_BITS) - 1n;
    private static readonly WORKER_SHIFT = Snowflake.SEQUENCE_BITS;
    private static readonly TIMESTAMP_SHIFT = Snowflake.WORKER_BITS + Snowflake.SEQUENCE_BITS;
    private static readonly MAX_TIMESTAMP = (1n << Snowflake.TIMESTAMP_BITS) - 1n;

    private readonly epoch: number;
    private readonly workerId: bigint;
    private lastTimestamp = -1;
    private sequence = 0n;

    /**
     * Creates a snowflake generator for a worker
     */
    public constructor(options: { epoch: number; workerId: number }) {
        if (!Number.isSafeInteger(options.epoch) || options.epoch < 0) {
            throw new RangeError('epoch must be a non-negative safe integer');
        }

        if (!Number.isSafeInteger(options.workerId) || options.workerId < 0 || BigInt(options.workerId) > Snowflake.MAX_WORKER_ID) {
            throw new RangeError(`workerId must be an integer between 0 and ${Snowflake.MAX_WORKER_ID}`);
        }

        this.epoch = options.epoch;
        this.workerId = BigInt(options.workerId);
    }

    /**
     * Generates a snowflake for the supplied timestamp or the current time
     */
    public generate(timestamp = Date.now()): string {
        if (!Number.isSafeInteger(timestamp) || timestamp < this.epoch) {
            throw new RangeError('timestamp must be a safe integer at or after the configured epoch');
        }

        const elapsed = BigInt(timestamp - this.epoch);

        if (elapsed > Snowflake.MAX_TIMESTAMP) {
            throw new RangeError('timestamp exceeds the snowflake timestamp range');
        }

        if (timestamp < this.lastTimestamp) {
            throw new RangeError('timestamp cannot be earlier than the previous timestamp');
        }

        if (timestamp === this.lastTimestamp) {
            if (this.sequence === Snowflake.MAX_SEQUENCE) {
                throw new RangeError('sequence limit reached for this timestamp');
            }

            this.sequence++;
        } else {
            this.sequence = 0n;
            this.lastTimestamp = timestamp;
        }

        return ((elapsed << Snowflake.TIMESTAMP_SHIFT) | (this.workerId << Snowflake.WORKER_SHIFT) | this.sequence).toString();
    }

    /**
     * Converts a snowflake into the date encoded in its timestamp
     */
    public deconstruct(snowflake: string): Date {
        if (!/^\d+$/.test(snowflake)) {
            throw new TypeError('snowflake must be a decimal string');
        }

        const value = BigInt(snowflake);
        const timestamp = Number(value >> Snowflake.TIMESTAMP_SHIFT) + this.epoch;

        return new Date(timestamp);
    }
}