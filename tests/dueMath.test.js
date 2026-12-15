// Test di E ora? (B5a): scadenze, gruppi, libero reale e accumulato, da parte reale. Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  dueDateIn, addDays, salaryDay, expectedDues, syncDues, groupDues, doneDues, realMonthFree, realSaved, paidByMonth,
  extraDue, markPaid, markSkipped, markTodo,
} from '../js/logic/dueMath.js';

const E = 100;
const stipendio = { id: 'st', amount: 1800 * E, frequency: 'monthly', startMonth: 1, dueDay: 27 };
const stanza = { id: 'sz', amount: 300 * E, frequency: 'monthly', startMonth: 1, dueDay: 5 };
const affitto = { id: 'af', amount: -650 * E, frequency: 'monthly', startMonth: 1, dueDay: 31 };
const luce = { id: 'lu', amount: -80 * E, frequency: 'bimonthly', startMonth: 1, dueDay: 20 };
const assic = { id: 'as', amount: -200 * E, frequency: 'quarterly', startMonth: 1, dueDay: 10 };
const items = [stipendio, stanza, affitto, luce, assic];
const plans = [{ fundId: 'cu', months: new Array(12).fill(100 * E) }, { fundId: 'va', months: new Array(12).fill(0) }];

test('il 31 a febbraio va all\'ultimo giorno; addDays passa il mese', () => {
  assert.equal(dueDateIn(2027, 2, 31), '2027-02-28');
  assert.equal(dueDateIn(2028, 2, 31), '2028-02-29');
  assert.equal(addDays('2026-12-28', 7), '2027-01-04');
});

test('versamenti il giorno dell\'entrata mensile più grande; senza entrate il 1°', () => {
  assert.equal(salaryDay(items, 3), 27);
  assert.equal(salaryDay([affitto], 3), 1);
});

test('scadenze di febbraio: mensili, luce di marzo no, assicurazione no, versamento cuscinetto il 27', () => {
  const ds = expectedDues({ items, plans, year: 2027, month: 2 });
  assert.deepEqual(ds.map((d) => d.sourceId).sort(), ['af', 'cu', 'st', 'sz']);
  assert.equal(ds.find((d) => d.sourceId === 'af').dueDate, '2027-02-28');
  const cu = ds.find((d) => d.sourceId === 'cu');
  assert.deepEqual([cu.expectedAmount, cu.dueDate, cu.fundId], [-100 * E, '2027-02-27', 'cu']);
  assert.ok(expectedDues({ items, plans, year: 2027, month: 1 }).some((d) => d.sourceId === 'as'));
});

test('Piano cambiato: la da fare segue, la fatta resta, la voce tolta sparisce, l\'extra non si tocca', () => {
  const saved = [
    { id: 1, sourceType: 'fixed', sourceId: 'lu', expectedAmount: -80 * E, dueDate: '2027-01-20', status: 'todo' },
    { id: 2, sourceType: 'fixed', sourceId: 'af', expectedAmount: -650 * E, dueDate: '2027-01-31', status: 'paid', paidAmount: -650 * E },
    { id: 3, sourceType: 'fixed', sourceId: 'vecchia', expectedAmount: -10 * E, dueDate: '2027-01-02', status: 'todo' },
    { id: 4, sourceType: 'extra', sourceId: 'x', fundId: 'cu', expectedAmount: -50 * E, dueDate: '2027-01-03', status: 'paid' },
  ];
  const exp = expectedDues({ items: [{ ...luce, amount: -95 * E }, { ...affitto, amount: -700 * E }], plans: [], year: 2027, month: 1 });
  const { add, update, remove } = syncDues(saved, exp);
  assert.deepEqual(add, []);
  assert.deepEqual(update.map((d) => [d.id, d.expectedAmount]), [[1, -95 * E]]);
  assert.deepEqual(remove.map((d) => d.id), [3]);
  assert.equal(syncDues([], exp).add.length, 2);
});

test('gruppi: scadute (anche del mese prima), oggi in ordine entrate-uscite-versamenti, 7 giorni, più avanti', () => {
  const d = (id, dueDate, expectedAmount, sourceType = 'fixed', status = 'todo') => ({ id, dueDate, expectedAmount, sourceType, status });
  const dues = [
    d('vers', '2027-03-12', -100 * E, 'fund'), d('aff', '2027-03-12', -650 * E), d('stip', '2027-03-12', 1800 * E),
    d('luceFeb', '2027-02-20', -80 * E), d('int', '2027-03-18', -29 * E), d('gas', '2027-03-28', -70 * E),
    d('pagata', '2027-03-01', -10 * E, 'fixed', 'paid'), d('ieri', '2027-03-11', -45 * E),
  ];
  const g = groupDues(dues, '2027-03-12');
  assert.deepEqual(g.overdue.map((x) => x.id), ['luceFeb', 'ieri']);
  assert.deepEqual(g.today.map((x) => x.id), ['stip', 'aff', 'vers']);
  assert.deepEqual(g.week.map((x) => x.id), ['int']);
  assert.deepEqual(g.later.map((x) => x.id), ['gas']);
  assert.equal(g.cards.length, 6);
});

test('spunta, salta e annulla; N fatte con le saltate, ultime per prime', () => {
  const due = { id: 1, period: '2027-03', sourceType: 'fixed', expectedAmount: -68 * E, dueDate: '2027-03-15', status: 'todo' };
  const paid = markPaid(due, 70 * E, '2027-03-14');
  assert.deepEqual([paid.status, paid.paidAmount, paid.paidDate], ['paid', -70 * E, '2027-03-14']);
  assert.equal(markPaid({ ...due, expectedAmount: 1800 * E }, 1750 * E, '2027-03-12').paidAmount, 1750 * E);
  assert.deepEqual(markTodo(paid), due);
  const skipped = { ...markSkipped(due), id: 2, dueDate: '2027-03-02' };
  assert.equal(skipped.paidAmount, undefined);
  assert.deepEqual(doneDues([due, paid, skipped], '2027-03').map((x) => x.id), [1, 2]);
});

test('libero reale: spuntate al reale, saltate a 0, da fare al previsto, versamenti solo fatti', () => {
  const dues = [
    { sourceType: 'fixed', sourceId: 'st', expectedAmount: 1800 * E, status: 'paid', paidAmount: 1750 * E },
    { sourceType: 'fixed', sourceId: 'af', expectedAmount: -650 * E, status: 'todo' },
    { sourceType: 'fixed', sourceId: 'lu', expectedAmount: -80 * E, status: 'skipped' },
    { sourceType: 'fund', sourceId: 'cu', expectedAmount: -100 * E, status: 'paid', paidAmount: -100 * E },
    { sourceType: 'fund', sourceId: 'va', expectedAmount: -50 * E, status: 'todo' },
  ];
  const txs = [{ amount: -120 * E }, { amount: -30 * E, fundId: 'cu' }];
  // 1750 − 650 − 0 − 100 + stanza 300 (senza scadenza: previsto) + assicurazione −200 (gennaio) − 120 spese
  const free = realMonthFree({ month: 1, items, budgets: [{ months: new Array(12).fill(400 * E) }], dues, txs });
  assert.equal(free, (1750 - 650 - 100 + 300 - 200 - 120) * E);
  // mese senza spese registrate: budget previsto
  assert.equal(realMonthFree({ month: 2, items: [], budgets: [{ months: new Array(12).fill(400 * E) }], dues: [], txs: [] }), -400 * E);
});

test('da parte reale con «Metti da parte»', () => {
  const fund = { id: 'cu', startAmount: 1000 * E };
  const x = extraDue({ id: 'x1', fundId: 'cu', amount: 200 * E, todayIso: '2027-03-12' });
  assert.deepEqual([x.status, x.paidAmount, x.period, x.sourceType], ['paid', -200 * E, '2027-03', 'extra']);
  assert.throws(() => extraDue({ id: 'x2', fundId: 'cu', amount: 0, todayIso: '2027-03-12' }));
  const dues = [x, { sourceType: 'fund', sourceId: 'cu', status: 'paid', paidAmount: -100 * E, paidDate: '2027-02-27' },
    { sourceType: 'fund', sourceId: 'cu', status: 'skipped', expectedAmount: -100 * E }];
  const txs = [{ fundId: 'cu', amount: -150 * E, date: '2027-03-01' }, { amount: -40 * E, date: '2027-03-01' }];
  assert.equal(realSaved(fund, dues, txs), (1000 + 200 + 100 - 150) * E);
  assert.equal(realSaved(fund, dues, txs, { before: '2027-03-01' }), 1100 * E);
});

test('paidByMonth: versato per mese, solo fatte, versamenti in più compresi', () => {
  const E = 100;
  const dues = [
    { period: '2027-01', sourceType: 'fund', sourceId: 'v', expectedAmount: -100 * E, status: 'paid', paidAmount: -90 * E },
    { period: '2027-02', sourceType: 'fund', sourceId: 'v', expectedAmount: -100 * E, status: 'skipped' },
    { period: '2027-03', sourceType: 'fund', sourceId: 'v', expectedAmount: -100 * E, status: 'todo' },
    { period: '2027-03', sourceType: 'extra', sourceId: 'x', fundId: 'v', expectedAmount: -50 * E, status: 'paid', paidAmount: -50 * E },
    { period: '2027-01', sourceType: 'fund', sourceId: 'c', expectedAmount: -100 * E, status: 'paid' },
    { period: '2027-01', sourceType: 'fixed', sourceId: 'luce', expectedAmount: -68 * E, status: 'paid' },
  ];
  const m = paidByMonth('v', dues);
  assert.equal(m.get('2027-01'), 90 * E);
  assert.equal(m.get('2027-02'), undefined);
  assert.equal(m.get('2027-03'), 50 * E);
  assert.equal(paidByMonth('c', dues).get('2027-01'), 100 * E);
});
