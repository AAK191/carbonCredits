import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalize, computeEventHash, GENESIS_HASH } from './auditChain.js';

test('canonicalize produces the same output regardless of key order', () => {
  assert.equal(
    canonicalize({ b: 1, a: { d: 2, c: 3 } }),
    canonicalize({ a: { c: 3, d: 2 }, b: 1 })
  );
});

test('changing an earlier event changes every later hash', () => {
  const h1 = computeEventHash(GENESIS_HASH, { sequence: 1, action: 'A' });
  const original = computeEventHash(h1, { sequence: 2, action: 'B' });
  const tampered = computeEventHash(h1, { sequence: 2, action: 'C' });
  assert.notEqual(original, tampered);
});