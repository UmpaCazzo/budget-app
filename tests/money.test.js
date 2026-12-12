import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatMoney } from '../js/ui/components/dom.js';

test('formatMoney: punto delle migliaia, centesimi solo se ci sono', () => {
  assert.equal(formatMoney(447000), '4.470 €');
  assert.equal(formatMoney(2990), '29,90 €');
  assert.equal(formatMoney(5), '0,05 €');
  assert.equal(formatMoney(0), '0 €');
  assert.equal(formatMoney(null), '0 €');
  assert.equal(formatMoney(123456789), '1.234.567,89 €');
  assert.equal(formatMoney(-18000), '−180 €');
  assert.equal(formatMoney(-50), '−0,50 €');
});
