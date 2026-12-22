import test from 'node:test';
import assert from 'node:assert/strict';
import { Scheduler } from '../packages/scheduler/dist/index.js';

test('Scheduler is exported as a constructor', () => {
    assert.equal(typeof Scheduler, 'function');
});