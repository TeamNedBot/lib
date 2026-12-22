const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];

/**
 * Formats a byte count using binary units
 */
export function formatBytes(bytes: number, decimals = 2): string {
    if (!Number.isFinite(bytes) || bytes < 0) {
        throw new RangeError('bytes must be a non-negative finite number');
    }

    if (!Number.isSafeInteger(decimals) || decimals < 0 || decimals > 100) {
        throw new RangeError('decimals must be an integer between 0 and 100');
    }

    if (bytes === 0) {
        return '0 B';
    }

    const unit = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), BYTE_UNITS.length - 1);

    return `${Number((bytes / (1024 ** unit)).toFixed(decimals))} ${BYTE_UNITS[unit]}`;
}