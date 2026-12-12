import { test } from 'node:test';
import assert from 'node:assert/strict';
import evaluate from './evaluate.js';


test('smoke', () => {
    const result = evaluate('x + y', {x: 1, y: 2});
    assert.equal(result, 3);
});
