// Test dei testi delle voci fisse (elenco e riepilogo, U1d).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemReal, itemQuota, itemWeight, listTotals, joinAnd, frequencyShort, dueMonths } from '../js/logic/itemText.js';

const v = (o) => ({ amount: -10000, frequency: 'monthly', startMonth: 1, dueDay: 1, ...o });

test('riga sotto il nome per ogni frequenza', () => {
  assert.equal(itemReal(v({ amount: -75000 })), '750 € ogni mese · giorno 1');
  assert.equal(itemReal(v({ amount: -13600, frequency: 'bimonthly', startMonth: 2 })), '136 € ogni 2 mesi · da febbraio');
  assert.equal(itemReal(v({ amount: -13600, frequency: 'bimonthly', startMonth: 1 })), '136 € ogni 2 mesi');
  assert.equal(itemReal(v({ amount: -24000, frequency: 'annual', startMonth: 5 })), "240 € l'anno · maggio");
  assert.equal(itemReal(v({ amount: -30000, frequency: 'once', startMonth: 3, dueDay: 15 })), '300 € una volta · 15 marzo');
  assert.equal(itemReal(v({ amount: -12000, frequency: 'custom', months: [10, 1, 4, 7] })), '120 € · gen, apr, lug, ott');
});

test('stima: ≈ davanti; entrate in positivo', () => {
  assert.equal(itemReal(v({ amount: -13600, estimated: true, frequency: 'bimonthly', startMonth: 2 })), '≈ 136 € ogni 2 mesi · da febbraio');
  assert.equal(itemReal(v({ amount: 200000, dueDay: 27 })), '2.000 € ogni mese · giorno 27');
});

test('quota a destra', () => {
  assert.deepEqual(itemQuota(v({ amount: -13600, frequency: 'bimonthly', startMonth: 2 })), { amount: 6800, note: 'al mese' });
  assert.deepEqual(itemQuota(v({ amount: -30000, frequency: 'once', startMonth: 3 })), { amount: 10000, note: 'fino a marzo' });
  assert.deepEqual(itemQuota(v({ amount: 50000, frequency: 'once', startMonth: 6 })), { amount: 50000, note: 'a giugno' });
});

test('riquadro del riepilogo', () => {
  const luce = itemWeight(v({ amount: -13600, frequency: 'bimonthly', startMonth: 2 }));
  assert.equal(luce.label, 'Pesa sul budget');
  assert.equal(luce.value, '68 € al mese');
  assert.equal(luce.line, "816 € nell'anno in 6 pagamenti, divisi su 12 mesi.");
  assert.equal(itemWeight(v({ amount: -7000 })).line, "840 € nell'anno.");
  assert.equal(itemWeight(v({ amount: -30000, frequency: 'once', startMonth: 3 })).line, '300 € a marzo, divisi sui 3 mesi fino ad allora.');
  assert.equal(itemWeight(v({ amount: -30000, frequency: 'once', startMonth: 1 })).line, 'Tutto a gennaio: 300 €.');
  const tredicesima = itemWeight(v({ amount: 180000, frequency: 'annual', startMonth: 12 }));
  assert.equal(tredicesima.label, 'Conta nel budget');
  assert.equal(tredicesima.value, '150 € al mese');
  assert.equal(tredicesima.line, "1.800 € nell'anno in un'unica volta, divisi su 12 mesi.");
  assert.equal(itemWeight(v({ amount: 50000, frequency: 'once', startMonth: 6 })).value, '500 €');
});

test('totali dell\'elenco', () => {
  const t = listTotals([v({ amount: -75000 }), v({ amount: -13600, frequency: 'bimonthly', startMonth: 2 })]);
  assert.deepEqual(t, { perMonth: 75000 + 6800, year: 900000 + 81600, count: 2 });
});

test('aiuti: elenco, frequenza breve, mesi della scadenza', () => {
  assert.equal(joinAnd(['a', 'b', 'c']), 'a, b e c');
  assert.equal(joinAnd(['a']), 'a');
  assert.deepEqual(itemQuota(v({ amount: 50000, frequency: 'once', startMonth: 4 })).note, 'ad aprile');
  assert.equal(frequencyShort('quarterly'), 'ogni 3 mesi');
  assert.deepEqual(dueMonths(v({ frequency: 'semiannual', startMonth: 3 })), [2, 8]);
});
