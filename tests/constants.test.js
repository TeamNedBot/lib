import assert from 'node:assert/strict';
import test from 'node:test';
import { DEPLOYMENTS } from '../packages/constants/dist/index.js';

test('exports the supported deployment identifiers', () => {
    assert.deepEqual(DEPLOYMENTS, {
        PROD: 'prod',
        PREMIUM: 'premium',
        BETA: 'beta',
        LOCAL: 'local'
    });
});