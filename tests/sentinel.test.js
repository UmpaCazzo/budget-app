// Test della sentinella con proposta. Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstOpenMonth, sentinelProposal, applyCut, redBlocks } from '../js/logic/sentinel.js';
import { computePlan, sum } from '../js/logic/planMath.js';

const fill = (v) => new Array(12).fill(v);
const cats = [
  { id: 'inc', type: 'income', name: 'Stipendio' },
  { id: 'fix', type: 'fixed', name: 'Assicurazione auto' },
  { id: 'food', type: 'variable', name: 'Alimentari' },
  { id: 'fun', type: 'variable', name: 'Svago' },
  { id: 'dine', type: 'variable', name: 'Ristoranti e bar' },
];
const budgets = [
  { categoryId: 'food', months: fill(30000) },
  { categoryId: 'fun', months: fill(5000) },
  { categoryId: 'dine', months: fill(4000) },
];
// Luglio (indice 6) in rosso di 439 €: entrate 400/mese, variabili 390/mese, uscita una tantum a luglio.
const input = {
  categories: cats, budgets, startBalance: 0,
  items: [
    { categoryId: 'inc', frequency: 'monthly', amount: 40000 },
    { categoryId: 'fix', frequency: 'once', startMonth: 7, amount: -50900 },
  ],
};

test('firstOpenMonth: anno passato, corrente, futuro', () => {
  const today = new Date(2026, 11, 11);
  assert.equal(firstOpenMonth(2025, today), 12);
  assert.equal(firstOpenMonth(2026, today), 11);
  assert.equal(firstOpenMonth(2027, today), 0);
});

test('proposta: primo mese in rosso, quota al mese arrotondata per eccesso, consigliate spuntate', () => {
  const calc = computePlan(input);
  assert.equal(calc.alerts[0].month, 6);
  assert.equal(calc.alerts[0].balance, -43900);
  const p = sentinelProposal({ alerts: calc.alerts, budgets, categories: cats, fromMonth: 0 });
  assert.deepEqual(p.months, [0, 1, 2, 3, 4, 5]);
  assert.equal(p.perMonth, 7400);
  assert.deepEqual(p.options.map((o) => o.category.id), ['fun', 'dine', 'food']);
  assert.deepEqual(p.options.map((o) => o.suggested), [true, true, false]);
});

test('proposta: nessun mese aperto prima → si riduce nel mese in rosso; mesi già passati → nessun mese', () => {
  const calc = computePlan(input);
  const p = sentinelProposal({ alerts: calc.alerts, budgets, categories: cats, fromMonth: 6 });
  assert.deepEqual(p.months, [6]);
  assert.equal(p.perMonth, 43900);
  assert.deepEqual(p.options.map((o) => o.suggested), [true, true, false]);   // Alimentari non rinunciabile
  assert.deepEqual(sentinelProposal({ alerts: calc.alerts, budgets, categories: cats, fromMonth: 7 }).months, []);
});

test('gennaio in rosso con saldo di partenza 0: si riduce a gennaio e torna in positivo', () => {
  const inp = { ...input, items: [input.items[0], { categoryId: 'fix', frequency: 'once', startMonth: 1, amount: -5000 }] };
  const calc = computePlan(inp);
  assert.equal(calc.alerts[0].month, 0);
  const p = sentinelProposal({ alerts: calc.alerts, budgets, categories: cats, fromMonth: 0 });
  assert.deepEqual(p.months, [0]);
  const { changes, missing } = applyCut({ budgets, months: p.months, perMonth: p.perMonth, categoryIds: ['fun', 'dine'] });
  assert.equal(missing, 0);
  const next = budgets.map((b) => changes.find((c) => c.budget.categoryId === b.categoryId) ? { ...b, months: changes.find((c) => c.budget.categoryId === b.categoryId).months } : b);
  assert.ok(!computePlan({ ...inp, budgets: next }).alerts.some((a) => a.month === 0));
});

test('applica: divisione proporzionale, il mese in rosso torna in positivo', () => {
  const calc = computePlan(input);
  const p = sentinelProposal({ alerts: calc.alerts, budgets, categories: cats, fromMonth: 0 });
  const { changes, missing } = applyCut({ budgets, months: p.months, perMonth: p.perMonth, categoryIds: ['fun', 'dine'] });
  assert.equal(missing, 0);
  const fun = changes.find((c) => c.budget.categoryId === 'fun').months;
  const dine = changes.find((c) => c.budget.categoryId === 'dine').months;
  assert.equal(fun[0] + dine[0], 9000 - 7400);           // tolti 74 € nel mese
  assert.equal(fun[0], 5000 - 4112);                     // 74 € × 50/90, centesimo in più al più grande
  assert.equal(fun[6], 5000);                            // mesi dopo invariati
  const after = computePlan({ ...input, budgets: budgets.map((b) => ({ ...b, months: changes.find((c) => c.budget === b)?.months || b.months })) });
  assert.ok(after.balance[6] >= 0);
});

test('applica: budget insufficienti, nessuno sotto zero, scoperto segnalato', () => {
  const { changes, missing } = applyCut({ budgets, months: [0, 1], perMonth: 10000, categoryIds: ['fun'] });
  assert.deepEqual(changes[0].months.slice(0, 3), [0, 0, 5000]);
  assert.equal(missing, 2 * 5000);
  assert.ok(changes.every((c) => c.months.every((v) => v >= 0)));
  assert.equal(sum(budgets[1].months), 60000); // l'originale non cambia
});

test('blocchi: mesi consecutivi raggruppati, punto peggiore', () => {
  const alerts = [{ month: 2, balance: -100 }, { month: 3, balance: -300 }, { month: 4, balance: -50 }, { month: 9, balance: -20 }];
  assert.deepEqual(redBlocks(alerts), [
    { start: 2, end: 4, worst: -300, worstMonth: 3 },
    { start: 9, end: 9, worst: -20, worstMonth: 9 },
  ]);
});

test('proposta: punto peggiore più avanti, un solo Applica copre tutto il blocco', () => {
  // rosso da marzo (−100) ad agosto, peggiore a maggio (−200): due uscite una tantum
  const inp = {
    categories: cats, startBalance: 0,
    budgets: [{ categoryId: 'fun', months: fill(10000) }],
    items: [
      { categoryId: 'inc', frequency: 'monthly', amount: 15000 },
      { categoryId: 'fix', frequency: 'once', startMonth: 3, amount: -25000 },
      { categoryId: 'fix', frequency: 'once', startMonth: 5, amount: -20000 },
    ],
  };
  const calc = computePlan(inp);
  const p = sentinelProposal({ alerts: calc.alerts, budgets: inp.budgets, categories: cats, fromMonth: 0 });
  assert.equal(p.block.start, 2);
  assert.equal(p.deficit, -Math.min(...calc.balance));
  assert.deepEqual(p.months, [0, 1]);
  const { changes, missing } = applyCut({ budgets: inp.budgets, months: p.months, perMonth: p.perMonth, categoryIds: ['fun'] });
  assert.equal(missing, 0);
  const after = computePlan({ ...inp, budgets: [{ ...inp.budgets[0], months: changes[0].months }] });
  assert.deepEqual(after.alerts, []);
});

test('anteprima del Sistema: media prima e dopo per categoria spuntata', async () => {
  const { cutPreview } = await import('../js/logic/sentinel.js');
  const budgets = [
    { categoryId: 'a', months: new Array(12).fill(4000) },
    { categoryId: 'b', months: new Array(12).fill(4000) },
    { categoryId: 'c', months: new Array(12).fill(3000) },
  ];
  const p = cutPreview({ budgets, months: [2, 3, 4, 5, 6], perMonth: 3600, categoryIds: ['a', 'b'] });
  assert.deepEqual(p.get('a'), { before: 4000, after: 2200 });
  assert.deepEqual(p.get('b'), { before: 4000, after: 2200 });
  assert.equal(p.has('c'), false);
});
