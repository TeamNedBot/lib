import assert from 'node:assert/strict';
import test from 'node:test';
import { Config, ConfigError } from '../packages/config/dist/index.js';

test('reads strings and applies fallbacks', () => {
    const config = new Config({ NAME: 'NedBot' });

    assert.equal(config.getString('NAME'), 'NedBot');
    assert.equal(config.getString('MISSING', 'fallback'), 'fallback');
    assert.equal(config.has('NAME'), true);
    assert.equal(config.has('MISSING'), false);
});

test('parses boolean values', () => {
    const config = new Config({ ENABLED: ' YES ', DISABLED: 'off' });

    assert.equal(config.getBoolean('ENABLED'), true);
    assert.equal(config.getBoolean('DISABLED'), false);
});

test('validates required strings and numeric values', () => {
    const config = new Config({ PORT: '3000', EMPTY: '  ' });

    assert.equal(config.getPositiveInteger('PORT'), 3000);
    assert.throws(() => config.getRequiredString('EMPTY'), ConfigError);
    assert.equal(config.getNumber('PORT_INVALID'), undefined);
});

test('parses arrays and restricts enum values', () => {
    const config = new Config({ HOSTS: 'one, two,, three ', MODE: 'prod' });

    assert.deepEqual(config.getArray('HOSTS'), ['one', 'two', 'three']);
    assert.equal(config.getEnum('MODE', ['prod', 'local']), 'prod');
    assert.throws(() => config.getEnum('MODE', ['local']), ConfigError);
});