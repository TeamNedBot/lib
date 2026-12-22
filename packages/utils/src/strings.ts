function caseWords(value: string): string[] {
    return value
        .replace(/([a-z\d])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .split(/[\s._/-]+/)
        .filter(Boolean);
}

/**
 * Capitalises the first letter of a string
 */
export function capitaliseFirstLetter(value: string): string {
    return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Converts a string to camelCase
 */
export function camelCase(value: string): string {
    return caseWords(value)
        .map((word, index) => index === 0 ? word.toLowerCase() : capitaliseFirstLetter(word.toLowerCase()))
        .join('');
}

/**
 * Converts a string to PascalCase
 */
export function pascalCase(value: string): string {
    return caseWords(value).map(word => capitaliseFirstLetter(word.toLowerCase())).join('');
}

/**
 * Converts a string to snake_case
 */
export function snakeCase(value: string): string {
    return caseWords(value).map(word => word.toLowerCase()).join('_');
}

/**
 * Converts a string to kebab-case
 */
export function kebabCase(value: string): string {
    return caseWords(value).map(word => word.toLowerCase()).join('-');
}

/**
 * Converts a string to CONSTANT_CASE
 */
export function constantCase(value: string): string {
    return caseWords(value).map(word => word.toUpperCase()).join('_');
}

/**
 * Converts a string to dot.case
 */
export function dotCase(value: string): string {
    return caseWords(value).map(word => word.toLowerCase()).join('.');
}

/**
 * Converts a string to path/case
 */
export function pathCase(value: string): string {
    return caseWords(value).map(word => word.toLowerCase()).join('/');
}

/**
 * Converts a string to sentence case
 */
export function sentenceCase(value: string): string {
    const words = caseWords(value);

    const first = words.shift();

    return first === undefined
        ? ''
        : `${capitaliseFirstLetter(first.toLowerCase())} ${words.map(word => word.toLowerCase()).join(' ')}`;
}

/**
 * Converts a string to Title Case
 */
export function titleCase(value: string): string {
    return caseWords(value).map(word => capitaliseFirstLetter(word.toLowerCase())).join(' ');
}

/**
 * Replaces the final comma in a list with 'and'
 */
export function replaceLastComma(value: string): string {
    return value.replace(/,([^,]*)$/, ' and$1');
}

/**
 * Truncates a string to the specified length
 */
export function truncate(value: string, length = 512): string {
    if (!Number.isSafeInteger(length) || length < 0) {
        throw new RangeError('length must be a non-negative safe integer');
    }

    if (length <= 3) {
        return value.slice(0, length);
    }

    return value.length > length ? `${value.slice(0, length - 3)}...` : value;
}