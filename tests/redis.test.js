import test from 'node:test';
import assert from 'node:assert/strict';
import { Redis } from '../packages/redis/dist/index.js';

test('Redis is exported as a constructor', () => {
    assert.equal(typeof Redis, 'function');
});
