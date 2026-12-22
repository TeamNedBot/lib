import test from 'node:test';
import assert from 'node:assert/strict';
import { Telemetry } from '../packages/telemetry/dist/index.js';

test('Telemetry is exported as a constructor', () => {
    assert.equal(typeof Telemetry, 'function');
});

test('Telemetry can be disabled without starting the SDK', async () => {
    const logger = {
        debug() {},
        info() {},
        error() {}
    };
    const telemetry = new Telemetry({
        logger,
        serviceName: 'test-service',
        enabled: false
    });

    await telemetry.start();

    assert.equal(telemetry.active, false);
    await telemetry.flush();
    await telemetry.shutdown();
});
