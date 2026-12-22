import assert from 'node:assert/strict';
import test from 'node:test';
import { Snowflake, Stopwatch, formatBytes, camelCase, kebabCase, truncate } from '../packages/utils/dist/index.js';

test('generates sequential snowflakes and deconstructs their timestamp', () => {
    const snowflake = new Snowflake({ epoch: 1735689600000, workerId: 7 });
    const first = snowflake.generate(1735689600123);
    const second = snowflake.generate(1735689600123);

    assert.ok(BigInt(second) > BigInt(first));
    assert.equal(snowflake.deconstruct(first).getTime(), 1735689600123);
    assert.throws(() => snowflake.generate(1735689600122), RangeError);
});

test('formats bytes and converts string cases', () => {
    assert.equal(formatBytes(1024), '1 KB');
    assert.equal(camelCase('hello_world'), 'helloWorld');
    assert.equal(kebabCase('HelloWorld'), 'hello-world');
    assert.equal(truncate('abcdefgh', 6), 'abc...');
});

test('measures elapsed time and supports reset', () => {
    const stopwatch = new Stopwatch();

    assert.equal(stopwatch.isRunning, false);
    assert.equal(stopwatch.start(), stopwatch);
    assert.equal(stopwatch.isRunning, true);
    assert.ok(stopwatch.getElapsed() >= 0);
    assert.ok(stopwatch.stop() >= 0);
    assert.equal(stopwatch.isRunning, false);
    assert.equal(stopwatch.reset(), stopwatch);
    assert.equal(stopwatch.getElapsed(), 0);
});