// Test della bozza conservata quando si cambia categoria nel modulo di una voce fissa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepOnCategoryChange } from '../js/logic/itemDraft.js';

const gym = { id: 'a', name: 'Palestra' };
const stream = { id: 'b', name: 'Streaming e app' };
const draft = { name: 'Piscina', amount: 3300, estimated: true, dueDay: 5, accountId: 'c1', frequency: 'monthly', startMonth: 1, months: [] };

test('cambia categoria: restano importo, stimato, giorno, conto e il nome scritto', () => {
  const k = keepOnCategoryChange({ draft, oldCategory: gym, newCategory: stream });
  assert.deepEqual(k, { name: 'Piscina', amount: 3300, estimated: true, dueDay: 5, accountId: 'c1' });
});

test('cambia categoria: nome uguale alla vecchia categoria o vuoto → nome della nuova', () => {
  for (const name of ['Palestra', ' palestra ', '']) {
    assert.equal(keepOnCategoryChange({ draft: { ...draft, name }, oldCategory: gym, newCategory: stream }).name, 'Streaming e app');
  }
});

test('stessa categoria (Indietro dalla griglia): resta anche la frequenza', () => {
  const k = keepOnCategoryChange({ draft: { ...draft, frequency: 'custom', months: [3, 9] }, oldCategory: gym, newCategory: gym });
  assert.equal(k.frequency, 'custom');
  assert.deepEqual(k.months, [3, 9]);
});
