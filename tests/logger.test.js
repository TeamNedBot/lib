import assert from 'node:assert/strict';
import test from 'node:test';
import { Logger } from '../packages/logger/dist/index.js';

test('writes formatted messages with inherited child metadata', () => {
    const originalLog = console.log;
    const output = [];

    console.log = message => output.push(message);

    try {
        const logger = new Logger({
            level: 'debug',
            source: 'API',
            format: 'YYYY-MM-DD HH:mm:ss'
        });
        const child = logger.child({ context: 'AuthService' });

        child.info('Service started', { timestamp: new Date(2026, 0, 2, 3, 4, 5) });

        assert.match(output[0], /^\[2026-01-02 03:04:05\] \[API\] \[AuthService\] Service started$/);
    } finally {
        console.log = originalLog;
    }
});

test('filters messages below the configured log level', () => {
    const originalLog = console.log;
    const output = [];

    console.log = message => output.push(message);

    try {
        new Logger({ level: 'warn', timestamps: false }).info('Hidden');
        new Logger({ level: 'warn', timestamps: false }).warn('Visible');

        assert.deepEqual(output, ['Visible']);
    } finally {
        console.log = originalLog;
    }
});