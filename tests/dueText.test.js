// Test dei testi e del libero accumulato di E ora? (B5a2). Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { whenLabel, cardKind, cardSub, doneVerb, doneToast, doneState } from '../js/logic/dueText.js';
import { freeSince, monthDone, extraDue } from '../js/logic/dueMath.js';

const E = 100;
const fix = (amount, dueDate, extra = {}) => ({ sourceType: 'fixed', sourceId: 'x', expectedAmount: amount, dueDate, status: 'todo', ...extra });

test('quando: oggi, domani, tra N giorni, ieri, data', () => {
  assert.equal(whenLabel('2027-03-12', '2027-03-12'), 'oggi');
  assert.equal(whenLabel('2027-03-13', '2027-03-12'), 'domani');
  assert.equal(whenLabel('2027-03-15', '2027-03-12'), 'tra 3 giorni');
  assert.equal(whenLabel('2027-03-11', '2027-03-12'), 'ieri');
  assert.equal(whenLabel('2027-03-28', '2027-03-12'), '28 marzo');
});

test('schede: scaduta, entrata, versamento con lo stipendio; verbi e messaggi', () => {
  assert.equal(cardKind(fix(-650 * E, '2027-03-10'), '2027-03-12'), 'Scaduta · 10 marzo');
  assert.equal(cardKind(fix(1800 * E, '2027-03-12'), '2027-03-12'), 'Entrata · oggi');
  const vers = { sourceType: 'fund', expectedAmount: -100 * E, dueDate: '2027-03-12' };
  assert.equal(cardKind(vers, '2027-03-12', { withSalary: true }), 'Versamento · oggi, con lo stipendio');
  assert.deepEqual([doneVerb(fix(-1, 'x')), doneVerb(fix(1, 'x')), doneVerb(vers)], ['Pagata', 'Arrivato', 'Fatto']);
  assert.equal(doneToast(fix(-1, 'x'), 'Luce'), 'Luce pagata');
  assert.equal(cardSub(fix(-68 * E, 'x'), { frequency: 'bimonthly' }), 'Ogni 2 mesi');
  assert.equal(cardSub(vers, { kind: 'goal', targetDate: '2027-07' }), 'Obiettivo · luglio 2027');
  assert.equal(doneState({ ...fix(-1, 'x'), status: 'skipped' }), 'Saltata');
});

test('libero accumulato: 0 all\'inizio, poi i mesi finiti al reale (anche a cavallo d\'anno), «Metti da parte» subito', () => {
  const items = [{ id: 'st', amount: 1800 * E, frequency: 'monthly', startMonth: 1, dueDay: 27 },
    { id: 'af', amount: -650 * E, frequency: 'monthly', startMonth: 1, dueDay: 1 }];
  const plans = { 2026: { items, budgets: [{ months: new Array(12).fill(400 * E) }] }, 2027: { items, budgets: [] } };
  const dues = [
    // dicembre (mese d'inizio, conta tutto): affitto pagato 700, stipendio al previsto, versamento fatto 100
    { period: '2026-12', ...fix(-650 * E, '2026-12-01', { sourceId: 'af', status: 'paid', paidAmount: -700 * E }) },
    { period: '2026-12', sourceType: 'fund', sourceId: 'cu', fundId: 'cu', expectedAmount: -100 * E, dueDate: '2026-12-27', status: 'paid', paidAmount: -100 * E },
    extraDue({ id: 'x', fundId: 'cu', amount: 50 * E, todayIso: '2027-01-10' }),
  ];
  const txs = [{ date: '2027-01-05', amount: -30 * E }];
  assert.equal(freeSince({ start: '2026-12', period: '2026-12', plans, dues, txs }).free, 0);
  const r = freeSince({ start: '2026-12', period: '2027-01', plans, dues, txs });
  // dicembre: 1800 − 700 − 100 − 400 (nessuna spesa registrata: budget) = 600; gennaio non ancora; extra −50
  assert.deepEqual(r.monthFree, [600 * E]);
  assert.equal(r.free, 550 * E);
  assert.equal(freeSince({ start: '2026-12', period: '2027-02', plans, dues, txs }).monthFree.length, 2);
});

test('fatte del mese: conteggio e pagato finora delle sole spese fisse', () => {
  const dues = [
    { period: '2027-03', ...fix(-750 * E, 'a', { status: 'paid', paidAmount: -750 * E }) },
    { period: '2027-03', ...fix(-70 * E, 'b', { status: 'paid', paidAmount: -74 * E }) },
    { period: '2027-03', ...fix(-13 * E, 'c', { status: 'skipped' }) },
    { period: '2027-03', ...fix(-68 * E, 'd') },
    { period: '2027-03', ...fix(1800 * E, 'e', { status: 'paid', paidAmount: 1800 * E }) },
  ];
  assert.deepEqual(monthDone(dues, '2027-03'), { done: 4, total: 5, paidOut: 824 * E, plannedOut: 901 * E });
});
