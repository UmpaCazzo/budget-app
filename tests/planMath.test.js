// Test dei calcoli puri del piano annuale. Avvio: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { occurrences, splitOver, itemCost, computePlan, sum } from '../js/logic/planMath.js';
import { planProposalFor, PLAN_PROPOSALS } from '../js/logic/defaultCategories.js';

const zeros = () => new Array(12).fill(0);
const fill = (v) => new Array(12).fill(v);
const at = (map) => { const a = zeros(); for (const [m, v] of Object.entries(map)) a[m] = v; return a; };

// 1. Mesi di cassa per frequenza
test('occurrences: mesi giusti per ogni frequenza', () => {
  assert.deepEqual(occurrences({ frequency: 'monthly', startMonth: 1, amount: -10 }), fill(-10));
  assert.deepEqual(occurrences({ frequency: 'bimonthly', startMonth: 2, amount: -100 }),
    at({ 1: -100, 3: -100, 5: -100, 7: -100, 9: -100, 11: -100 }));
  assert.deepEqual(occurrences({ frequency: 'quarterly', startMonth: 1, amount: -30 }),
    at({ 0: -30, 3: -30, 6: -30, 9: -30 }));
  assert.deepEqual(occurrences({ frequency: 'semiannual', startMonth: 3, amount: -60 }), at({ 2: -60, 8: -60 }));
  assert.deepEqual(occurrences({ frequency: 'annual', startMonth: 12, amount: 500 }), at({ 11: 500 }));
  assert.deepEqual(occurrences({ frequency: 'once', startMonth: 6, amount: -600 }), at({ 5: -600 }));
});

// 2. Peso sul budget per frequenza
test('itemCost: mensile resta nel suo mese', () => {
  assert.deepEqual(itemCost({ frequency: 'monthly', startMonth: 1, amount: -5000 }), fill(-5000));
});

test('itemCost: ricorrente non mensile in 12 quote, somma esatta al centesimo', () => {
  const item = { frequency: 'bimonthly', startMonth: 2, amount: -10001 };
  const cost = itemCost(item);
  assert.equal(sum(cost), sum(occurrences(item)));
  assert.deepEqual(cost, [...fill(-5001).slice(0, 6), ...fill(-5000).slice(0, 6)]);
});

test('itemCost: entrata ricorrente annuale (Tredicesima) in 12 quote', () => {
  assert.deepEqual(itemCost({ frequency: 'annual', startMonth: 12, amount: 120000 }), fill(10000));
});

test('itemCost: uscita una tantum ripartita da gennaio alla scadenza compresa', () => {
  assert.deepEqual(itemCost({ frequency: 'once', startMonth: 6, amount: -600 }),
    at({ 0: -100, 1: -100, 2: -100, 3: -100, 4: -100, 5: -100 }));
});

test('itemCost: entrata una tantum solo nel mese in cui arriva', () => {
  assert.deepEqual(itemCost({ frequency: 'once', startMonth: 3, amount: 500 }), at({ 2: 500 }));
});

// 3. Ripartizione dei centesimi
test('splitOver: centesimi in più ai primi mesi, segno corretto', () => {
  assert.deepEqual(splitOver(-7, 3), at({ 0: -3, 1: -2, 2: -2 }));
  assert.deepEqual(splitOver(10, 12), [...fill(1).slice(0, 10), 0, 0]);
  assert.equal(sum(splitOver(-100003, 12)), -100003);
});

// 4. Libero mensile
const cats = [
  { id: 'inc', type: 'income' },
  { id: 'fix', type: 'fixed' },
  { id: 'var', type: 'variable' },
];

test('computePlan: netto dopo le fisse e libero mensile', () => {
  const plan = computePlan({
    categories: cats,
    startBalance: 0,
    items: [
      { categoryId: 'inc', frequency: 'monthly', startMonth: 1, amount: 200000 },
      { categoryId: 'fix', frequency: 'monthly', startMonth: 1, amount: -80000 },
      { categoryId: 'fix', frequency: 'annual', startMonth: 3, amount: -60000 },
    ],
    budgets: [{ categoryId: 'var', months: fill(30000) }],
  });
  assert.deepEqual(plan.net, fill(115000));
  assert.deepEqual(plan.free, fill(85000));
  // il saldo segue la cassa: a marzo esce l'annuale intera
  assert.deepEqual(plan.balance.slice(0, 3), [90000, 180000, 210000]);
});

// 5. Sentinella
const sentinelInput = (startBalance) => ({
  categories: cats,
  startBalance,
  items: [
    { categoryId: 'inc', frequency: 'monthly', startMonth: 1, amount: 10000 },
    { categoryId: 'fix', frequency: 'once', startMonth: 6, amount: -500000 },
  ],
  budgets: [],
});

test('sentinella: segnala solo i mesi con saldo sotto zero', () => {
  const { alerts } = computePlan(sentinelInput(1000));
  assert.deepEqual(alerts.map((a) => a.month), [5, 6, 7, 8, 9, 10, 11]);
  assert.equal(alerts[0].balance, -439000);
});

test('sentinella: nessun avviso con saldo sufficiente', () => {
  assert.deepEqual(computePlan(sentinelInput(1000000)).alerts, []);
});

// 6. Impegnato
test('impegnato: mai sotto zero, si azzera alla scadenza', () => {
  const plan = computePlan({
    categories: cats,
    startBalance: 0,
    items: [{ categoryId: 'fix', frequency: 'once', startMonth: 6, amount: -600 }],
    budgets: [],
  });
  assert.deepEqual(plan.committed, at({ 0: 100, 1: 200, 2: 300, 3: 400, 4: 500 }));

  // scadenza a gennaio, prima delle quote: la differenza la copre il saldo
  const early = computePlan({
    categories: cats,
    startBalance: 0,
    items: [{ categoryId: 'fix', frequency: 'annual', startMonth: 1, amount: -1200 }],
    budgets: [],
  });
  assert.ok(early.committed.every((v) => v >= 0));
  assert.equal(early.committed[0], 0);
});

// 7. Mesi a scelta
test('mesi a scelta: cassa nei mesi spuntati, peso in 12 quote', () => {
  const item = { frequency: 'custom', months: [3, 1, 8, 8, 13], amount: -900 };
  assert.deepEqual(occurrences(item), at({ 0: -900, 2: -900, 7: -900 }));
  assert.deepEqual(itemCost(item), fill(-225));
  assert.deepEqual(occurrences({ frequency: 'custom', months: [], amount: -900 }), zeros());
});

// 8. Proposte per categoria
test('proposte: per nome finché non ci sono le chiavi, poi per chiave', () => {
  assert.deepEqual(planProposalFor({ name: ' tredicesima ' }), PLAN_PROPOSALS.find((p) => p.name === 'Tredicesima'));
  assert.equal(planProposalFor({ name: 'Acqua' }).frequency, 'annual');
  assert.equal(planProposalFor({ name: 'Condominio' }).frequency, 'custom');
  assert.equal(planProposalFor({ name: 'Mia voce' }), null);
  assert.equal(planProposalFor({ key: 'income.fourteenth', name: 'Nome a tema' }).month, 7);
});

test('proposte: frequenza fissata solo per Stipendio, Tredicesima e Quattordicesima', () => {
  assert.deepEqual(PLAN_PROPOSALS.filter((p) => p.locked).map((p) => p.name), ['Stipendio', 'Tredicesima', 'Quattordicesima']);
});

test('emoji: per nome, generica per le categorie dell\'utente', async () => {
  const { categoryEmoji, DEFAULT_EMOJI } = await import('../js/logic/defaultCategories.js');
  assert.equal(categoryEmoji({ name: 'Luce' }), '💡');
  assert.equal(categoryEmoji({ name: 'Altre entrate' }), '➕');
  assert.equal(categoryEmoji({ name: 'Mia voce' }), DEFAULT_EMOJI);
});
