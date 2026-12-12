import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveMode } from '../js/themes/mode.js';

test('modalità: scelta esplicita vince, Auto segue il sistema', () => {
  assert.equal(resolveMode('light', true), 'light');
  assert.equal(resolveMode('dark', false), 'dark');
  assert.equal(resolveMode('auto', true), 'dark');
  assert.equal(resolveMode('auto', false), 'light');
  assert.equal(resolveMode(undefined, undefined), 'light');
});
