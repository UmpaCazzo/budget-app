// Test della panoramica del Piano (U1c). Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planOverview, quotaBar, warnTitle, gridGroups, perMonth } from '../js/logic/planOverview.js';
import { computePlan } from '../js/logic/planMath.js';

const cats = [
  { id: 'inc', type: 'income', name: 'Stipendio' },
  { id: 'rent', type: 'fixed', name: 'Affitto' },
  { id: 'car', type: 'fixed', name: 'Assicurazione auto' },
  { id: 'food', type: 'variable', name: 'Spesa' },
];
const calc = computePlan({
  categories: cats, startBalance: 100000,
  budgets: [{ categoryId: 'food', months: new Array(12).fill(25000) }],
  items: [
    { categoryId: 'inc', frequency: 'monthly', amount: 215000 },
    { categoryId: 'rent', frequency: 'monthly', amount: -75000 },
    { categoryId: 'car', frequency: 'annual', startMonth: 4, amount: -60000 },
  ],
});

test('panoramica: libero al mese e nell\'anno, saldo finale, tappe senza mesi in rosso', () => {
  const o = planOverview(calc);
  assert.equal(o.income, 2580000);
  assert.equal(o.fixed, 960000);
  assert.equal(o.variable, 300000);
  assert.equal(o.freeYear, 1320000);
  assert.equal(o.freeMonth, 110000);
  assert.equal(o.balanceEnd, calc.balance[11]);
  assert.deepEqual(o.months, new Array(12).fill(false));
});

test('barra: quote sulle entrate, il resto è libero', () => {
  assert.deepEqual(quotaBar({ income: 1000, fixed: 550, savings: 0, variable: 160 }), { fixed: 55, savings: 0, variable: 16, free: 29 });
});

test('barra: uscite oltre le entrate riempiono tutto, libero zero; anno vuoto = barra vuota', () => {
  const b = quotaBar({ income: 100, fixed: 150, savings: 0, variable: 50 });
  assert.equal(b.free, 0);
  assert.equal(b.fixed + b.variable, 100);
  assert.deepEqual(quotaBar({ income: 0, fixed: 0, savings: 0, variable: 0 }), { fixed: 0, savings: 0, variable: 0, free: 0 });
});

test('avviso: un mese o un blocco di mesi, cifra del punto peggiore', () => {
  assert.equal(warnTitle([]), null);
  assert.deepEqual(warnTitle([{ month: 7, balance: -18000 }]), { label: 'Agosto', worst: -18000 });
  assert.deepEqual(warnTitle([{ month: 7, balance: -100 }, { month: 8, balance: -300 }, { month: 11, balance: -5 }]),
    { label: 'Da agosto a settembre', worst: -300 });
});

test('tappe: i mesi in rosso sono segnati', () => {
  const o = planOverview({ ...calc, alerts: [{ month: 7, balance: -1 }] });
  assert.deepEqual(o.months.map((x, i) => (x ? i : -1)).filter((i) => i >= 0), [7]);
});

test('griglia per gruppi: totali positivi, voci ordinate, righe di chiusura', () => {
  const order = { rent: 2, car: 1 };
  const g = gridGroups(calc, 'quarter', { order: (c) => order[c.id] ?? 0 });
  const fixed = g.groups.find((x) => x.kind === 'fixed');
  assert.deepEqual(fixed.items.map((i) => i.name), ['Assicurazione auto', 'Affitto']);
  assert.deepEqual(fixed.values, [240000, 240000, 240000, 240000]);
  assert.equal(fixed.year, 960000);
  assert.deepEqual(g.closing.map((r) => r.name), ['Netto dopo le fisse', 'Libero mensile', 'Saldo conti previsto', 'di cui impegnato']);
  assert.equal(g.closing[2].values.length, 4);
  assert.equal(g.closing[2].year, calc.balance[11]);
});

test('media al mese arrotondata all\'euro', () => {
  assert.equal(perMonth(1060000), 88300);
  assert.equal(perMonth(-80000), -6700);
  assert.equal(perMonth(0), 0);
});
