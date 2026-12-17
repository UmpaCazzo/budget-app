// Test della panoramica del piano (U1c, ridotta in U3b). Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planOverview, quotaBar, perMonth } from '../js/logic/planOverview.js';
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

test('panoramica: libero al mese e nell\'anno, saldo finale', () => {
  const o = planOverview(calc);
  assert.equal(o.income, 2580000);
  assert.equal(o.fixed, 960000);
  assert.equal(o.variable, 300000);
  assert.equal(o.freeYear, 1320000);
  assert.equal(o.freeMonth, 110000);
  assert.equal(o.balanceEnd, calc.balance[11]);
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

test('media al mese arrotondata all\'euro', () => {
  assert.equal(perMonth(1060000), 88300);
  assert.equal(perMonth(-80000), -6700);
  assert.equal(perMonth(0), 0);
});

test('risparmio nel Piano: libero da 420 a 28 €, saldo invariato, da parte 6.204 €, mesi in rosso sul disponibile', () => {
  const base = {
    categories: [{ id: 'inc', type: 'income' }, { id: 'rent', type: 'fixed' }],
    budgets: [], startBalance: 300000,
    items: [{ categoryId: 'inc', frequency: 'monthly', amount: 200000 }, { categoryId: 'rent', frequency: 'monthly', amount: -158000 }],
  };
  const plain = computePlan(base);
  const c = computePlan({ ...base, savings: new Array(12).fill(39200), setAsideStart: 150000 });
  const o = planOverview(c);
  assert.equal(o.freeBeforeMonth, 42000);
  assert.equal(o.savingsMonth, 39200);
  assert.equal(o.freeMonth, 2800);
  assert.equal(c.balance[11], 804000);
  assert.deepEqual(c.balance, plain.balance);
  assert.equal(c.setAside[11], 620400);
  assert.deepEqual(c.alerts, []);
  // stesso piano ma con 1.000 € al 1° gennaio: i soldi da parte superano il saldo → mesi in rosso
  const tight = computePlan({ ...base, startBalance: 100000, savings: new Array(12).fill(39200), setAsideStart: 150000 });
  assert.equal(tight.alerts[0].month, 0);
  assert.equal(tight.alerts[0].balance, 100000 + 42000 - 150000 - 39200);
  assert.equal(tight.alerts.length, 12);
  assert.equal(tight.alerts[11].balance, -16400);
});

test('di cui da parte: conta solo asideSavings, la riga Risparmio tutte le quote', () => {
  const base = {
    categories: [{ id: 'inc', type: 'income' }], budgets: [], startBalance: 0,
    items: [{ categoryId: 'inc', frequency: 'monthly', amount: 100000 }],
  };
  const c = computePlan({ ...base, savings: new Array(12).fill(15000), asideSavings: new Array(12).fill(10000), setAsideStart: 5000 });
  assert.equal(c.savings[0], 15000);
  assert.equal(c.free[0], 85000);
  assert.equal(c.setAside[11], 5000 + 120000);
});
