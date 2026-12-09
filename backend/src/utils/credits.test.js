import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toUnits, fromUnits } from './credits.js';

test('decimal sums do not drift once stored as units', () => {
  // In plain floating-point, 0.1 + 0.2 is not exactly 0.3.
  assert.equal(toUnits(0.1) + toUnits(0.2), toUnits(0.3));
});

test('quantities survive a round trip at four decimal places', () => {
  assert.equal(fromUnits(toUnits(1.2345)), 1.2345);
});