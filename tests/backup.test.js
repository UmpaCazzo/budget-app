// Test del backup JSON. Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { backupFileName } from '../js/logic/backup.js';

test('nome del file del backup', () => {
  assert.equal(backupFileName('2026-12-17T18:51:00.000Z'), 'budget-backup-2026-12-17.json');
});
