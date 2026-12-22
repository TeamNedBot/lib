import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PostgreSQL } from '../packages/postgresql/dist/index.js';

describe('PostgreSQL', () => {
    it('exports the PostgreSQL connection manager', () => {
        assert.equal(typeof PostgreSQL, 'function');
    });
});
