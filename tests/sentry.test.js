import test from 'node:test';
import assert from 'node:assert/strict';
import { Sentry } from '../packages/sentry/dist/index.js';

test('Sentry remains inactive when no DSN is configured', () => {
    const messages = [];
    const logger = {
        debug: message => messages.push(message),
        info: message => messages.push(message)
    };
    const sentry = new Sentry({ logger });

    assert.equal(sentry.active, false);
    sentry.init();

    assert.equal(sentry.active, false);
    assert.deepEqual(messages, ['Sentry disabled']);
    assert.equal(sentry.capture(new Error('test')), undefined);
    assert.equal(sentry.captureMessage('test'), undefined);
});