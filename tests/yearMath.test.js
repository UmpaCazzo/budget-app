// Test dei calcoli della pagina Anno e delle pagine dei 12 mesi (U3b). Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePlan } from '../js/logic/planMath.js';
import {
  effectiveStart, trackedRange, balanceLine, planLines, plannedByMonth, realByMonth, partSummary, monthRows, byCategory,
} from '../js/logic/yearMath.js';
import { partSentence, overLine, startNote, balanceSplit, overCategory, sinceWord } from '../js/logic/yearText.js';

const money = (c) => `${c / 100} €`;
const cats = [
  { id: 'g', type: 'variable', name: 'Spesa', parentId: null },
  { id: 'inc', type: 'income', name: 'Stipendio', parentId: 'x' },
  { id: 'rent', type: 'fixed', name: 'Affitto', parentId: 'y' },
  { id: 'food', type: 'variable', name: 'Alimentari', parentId: 'g' },
  { id: 'fun', type: 'variable', name: 'Svago', parentId: 'g' },
];
const calc = computePlan({
  categories: cats, startBalance: 0,
  items: [{ categoryId: 'inc', frequency: 'monthly', amount: 200000 }, { categoryId: 'rent', frequency: 'monthly', amount: -80000 }],
  budgets: [{ categoryId: 'food', months: new Array(12).fill(25000) }, { categoryId: 'fun', months: new Array(12).fill(8000) }],
  savings: new Array(12).fill(91600), setAsideStart: 100000,
});

test('saldo al 1° gennaio: scritto, dall\'anno prima (≈), mai sotto il già da parte', () => {
  assert.deepEqual(effectiveStart({ written: 300000, prevEnd: 587000, setAsideStart: 100000 }), { amount: 300000, estimated: false, floored: false });
  assert.deepEqual(effectiveStart({ written: null, prevEnd: 587000, setAsideStart: 191600 }), { amount: 587000, estimated: true, floored: false });
  assert.deepEqual(effectiveStart({ written: 0, prevEnd: null, setAsideStart: 100000 }), { amount: 100000, estimated: false, floored: true });
  assert.deepEqual(effectiveStart({}), { amount: 0, estimated: false, floored: false });
});

test('mesi seguiti: dal primo mese seguito al mese in corso, null per l\'anno futuro', () => {
  assert.deepEqual(trackedRange(2026, '2026-12', '2026-12'), { from: 11, to: 11 });
  assert.deepEqual(trackedRange(2027, '2027-03', '2026-12'), { from: 0, to: 2 });
  assert.deepEqual(trackedRange(2026, '2027-03', '2026-12'), { from: 11, to: 11 });
  assert.equal(trackedRange(2027, '2026-12', '2026-12'), null);
});

test('saldo: 31/12 previsto con la parte da parte e quella libera', () => {
  const b = balanceLine(calc, { amount: 0, estimated: false, floored: false });
  assert.equal(b.end, calc.balance[11]);
  assert.equal(b.aside, 100000 + 12 * 91600);
  assert.equal(b.free, b.end - b.aside);
  assert.equal(balanceSplit(b, money), `di cui da parte ${b.aside / 100} € · liberi ${b.free / 100} €`);
});

test('il piano al mese: risparmio oltre quello che resta → riga in arancio (difetto 11)', () => {
  const l = planLines(calc);
  assert.deepEqual([l.income, l.fixed, l.variable, l.savings, l.free], [200000, 80000, 33000, 91600, -4600]);
  assert.deepEqual(l.over, { kind: 'savings', amount: 4600, left: 87000 });
  assert.equal(overLine(l.over, money), 'Il risparmio supera di 46 € al mese quello che resta dopo le spese (870 €)');
  assert.equal(overLine({ kind: 'spending', amount: 5000 }, money), 'Le spese superano le entrate di 50 € al mese');
  assert.equal(overLine(null, money), '');
});

test('previsto e reale: entrate arrivate, fisse pagate e saltate, variabili spese', () => {
  const dues = [
    { period: '2027-01', sourceType: 'fixed', expectedAmount: 200000, status: 'paid', paidAmount: 210000 },
    { period: '2027-01', sourceType: 'fixed', expectedAmount: -80000, status: 'paid' },
    { period: '2027-02', sourceType: 'fixed', expectedAmount: -80000, status: 'skipped' },
    { period: '2027-02', sourceType: 'fund', expectedAmount: -91600, status: 'paid' },
  ];
  const txs = [
    { date: '2027-01-10', categoryId: 'food', amount: -30000 },
    { date: '2027-01-12', categoryId: 'food', amount: 2000 },
    { date: '2027-01-13', categoryId: 'food', amount: -5000, unplanned: true },
    { date: '2027-01-14', categoryId: 'fun', amount: -9000, fundId: 'f' },
    { date: '2027-02-02', categoryId: 'inc', amount: 15000, unplanned: true },
  ];
  const isVariable = (id) => id === 'food' || id === 'fun';
  assert.deepEqual(realByMonth('income', { year: 2027, dues, txs }).real.slice(0, 2), [210000, 15000]);
  const fixed = realByMonth('fixed', { year: 2027, dues, txs });
  assert.deepEqual([fixed.real[0], fixed.real[1], fixed.skipped[1]], [80000, 0, 1]);
  assert.equal(realByMonth('variable', { year: 2027, dues, txs, isVariable }).real[0], 28000);
  const planned = plannedByMonth(calc, 'fixed');
  assert.equal(planned[0], 80000);
  const s = partSummary(planned, fixed, { from: 0, to: 1 });
  assert.deepEqual(s, { planned: 160000, real: 80000, skipped: 1, pct: 50, yearPlanned: 960000, tracked: true });
  assert.equal(partSentence('fixed', s, money), 'Pagate 800 € di 1600 € · 1 saltata');
  assert.equal(partSentence('income', partSummary(plannedByMonth(calc, 'income'), { real: new Array(12).fill(0), skipped: new Array(12).fill(0) }, null), money), 'Previsti 24000 € nell\'anno');
});

test('mese per mese: seguiti con reale e tocco, futuri e prima del primo mese solo previsto', () => {
  const planned = new Array(12).fill(33000);
  const real = new Array(12).fill(0);
  real[1] = 40000;
  const rows = monthRows(2027, planned, { real }, { from: 1, to: 2 });
  assert.deepEqual(rows.map((r) => r.state).slice(0, 4), ['untracked', 'tracked', 'tracked', 'future']);
  assert.deepEqual([rows[1].real, rows[1].over, rows[1].pct, rows[1].period], [40000, true, 100, '2027-02']);
  assert.equal(rows[3].real, null);
});

test('per categoria: speso su previsto nei mesi scelti, oltre solo segnalato', () => {
  const budgets = [{ categoryId: 'food', months: new Array(12).fill(25000) }, { categoryId: 'fun', months: new Array(12).fill(8000) }];
  const txs = [{ date: '2027-03-01', categoryId: 'fun', amount: -11500 }, { date: '2027-03-02', categoryId: 'food', amount: -18000 }];
  const one = byCategory({ budgets, txs, categories: cats, year: 2027, months: [2] });
  assert.deepEqual(one.rows.map((r) => [r.category.id, r.spent, r.planned, r.over]), [['food', 18000, 25000, false], ['fun', 11500, 8000, true]]);
  assert.equal(one.totalOk, true);
  assert.equal(overCategory(one.rows[1], one.totalOk, money), 'Oltre di 35 € · il totale delle variabili è nei limiti');
  const all = byCategory({ budgets, txs, categories: cats, year: 2027, months: [0, 1, 2] });
  assert.equal(all.rows[0].planned, 75000);
});

test('nota del saldo al 1° gennaio', () => {
  assert.equal(startNote({ amount: 587000, estimated: true, floored: false }, 2027, money), '≈ dal 31 dicembre 2026 previsto · tocca per correggere');
  assert.equal(startNote({ amount: 100000, estimated: false, floored: true }, 2026, money), 'Almeno il già da parte (1000 €) · tocca per correggere');
  assert.equal(startNote({ amount: 1, estimated: false, floored: false }, 2026, money), '');
});

test('da quale mese: il primo seguito', () => {
  assert.equal(sinceWord({ from: 0, to: 2 }), 'da gennaio');
  assert.equal(sinceWord({ from: 11, to: 11 }), 'da dicembre');
});
