// Test del Mese (U3a): libero del mese, sforamento, avanzo, entrate in più, divisione. Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nextPeriod, periodsBetween, extraIncome, fixedDiff, monthRaw, computeMonth, runMonths, perDay, splitSurplus, varBar, addsByPeriod,
} from '../js/logic/monthMath.js';

const E = 100;
const isVariable = (id) => ['spesa', 'svago'].includes(id);
const tx = (categoryId, euro, more = {}) => ({ categoryId, amount: -euro * E, ...more });

test('mesi: dicembre → gennaio, elenco a cavallo d\'anno', () => {
  assert.equal(nextPeriod('2026-12'), '2027-01');
  assert.deepEqual(periodsBetween('2026-11', '2027-02'), ['2026-11', '2026-12', '2027-01', '2027-02']);
});

test('entrata in più solo se Arrivato sopra il previsto; differenze delle fisse nel libero senza l\'entrata in più', () => {
  const stip = { sourceType: 'fixed', expectedAmount: 1800 * E, status: 'paid', paidAmount: 1920 * E };
  const luce = { sourceType: 'fixed', expectedAmount: -70 * E, status: 'paid', paidAmount: -80 * E };
  const gas = { sourceType: 'fixed', expectedAmount: -50 * E, status: 'skipped' };
  const ripet = { sourceType: 'fixed', expectedAmount: 350 * E, status: 'paid', paidAmount: 300 * E };
  const vers = { sourceType: 'fund', expectedAmount: -100 * E, status: 'paid', paidAmount: -150 * E };
  assert.equal(extraIncome(stip), 120 * E);
  assert.equal(extraIncome(ripet), 0);
  assert.equal(extraIncome({ ...stip, status: 'todo' }), 0);
  // luce −10, gas saltato +50, ripetizioni −50, stipendio 0 (va alla Domanda), versamento escluso
  assert.equal(fixedDiff([stip, luce, gas, ripet, vers]), -10 * E);
});

test('dati del mese: variabili senza impreviste né usi dei fondi; rimborsi riducono', () => {
  const r = monthRaw({
    planFree: 420 * E, varBudget: 490 * E, isVariable,
    txs: [tx('spesa', 200), tx('svago', 50), { categoryId: 'spesa', amount: 20 * E }, tx('farmaci', 40, { unplanned: true }), tx('svago', 300, { fundId: 'va' })],
  });
  assert.equal(r.varSpent, 230 * E);
  assert.equal(r.unplanned, 40 * E);
  assert.equal(r.hasSpending, true);
});

test('tavola 2: marzo con 60 € da febbraio, sforamento di 25 € e 40 € di impreviste', () => {
  const raw = { planFree: 420 * E, varBudget: 490 * E, varSpent: 515 * E, unplanned: 40 * E, fixedDiff: 0, hasSpending: true };
  const m = computeMonth(raw, { addsIn: 60 * E });
  assert.equal(m.budgetFree, 480 * E);
  assert.equal(m.overrun, 25 * E);
  assert.equal(m.free, 415 * E);
  const moved = computeMonth(raw, { addsIn: 60 * E, overrunMoved: true });
  assert.equal(moved.free, 440 * E);
  assert.equal(moved.carryOut, 25 * E);
});

test('tavola 3: febbraio lascia 50 € di libero + 35 € di variabili = 85 €', () => {
  const m = computeMonth({ planFree: 420 * E, varBudget: 490 * E, varSpent: 455 * E, unplanned: 370 * E, fixedDiff: 0, hasSpending: true });
  assert.equal(m.free, 50 * E);
  assert.equal(m.surplus, 85 * E);
  assert.equal(m.carryOut, 0);
});

test('mese senza spese registrate: variabili spese per intero; sotto zero scende dal mese dopo', () => {
  const vuoto = computeMonth({ planFree: 100 * E, varBudget: 490 * E, varSpent: 0, unplanned: 0, fixedDiff: 0, hasSpending: false });
  assert.equal(vuoto.surplus, 100 * E);
  const rosso = computeMonth({ planFree: 100 * E, varBudget: 0, varSpent: 0, unplanned: 130 * E, fixedDiff: 0, hasSpending: true });
  assert.equal(rosso.surplus, 0);
  assert.equal(rosso.carryOut, 30 * E);
});

test('runMonths: riporti, avanzo da decidere, parti al libero nel mese della decisione', () => {
  const raw = (unplanned) => ({ planFree: 400 * E, varBudget: 0, varSpent: 0, unplanned: unplanned * E, fixedDiff: 0, hasSpending: true });
  const months = new Map([['2027-01', raw(450)], ['2027-02', raw(300)], ['2027-03', raw(0)]]);
  const surplus = { amount: 50 * E, toFree: 30 * E, toSave: 20 * E, decidedPeriod: '2027-03' };
  const closes = new Map([['2027-02', { surplus }]]);
  const r = runMonths({ start: '2027-01', period: '2027-03', months, closes, surpluses: [surplus] });
  assert.equal(r[0].free, -50 * E);             // gennaio in rosso
  assert.equal(r[1].carryIn, 50 * E);
  assert.equal(r[1].free, 50 * E);              // febbraio: 400 − 300 − 50
  assert.equal(r[1].pending, false);            // deciso
  assert.equal(r[2].free, 430 * E);             // marzo: 400 + 30
  assert.equal(r[2].surplus, null);             // mese in corso
  const undecided = runMonths({ start: '2027-01', period: '2027-03', months });
  assert.equal(undecided[1].pending, true);
  assert.equal(undecided[2].free, 400 * E);     // finché non si decide non conta
});

test('al giorno: oggi compreso, all\'euro, mai sotto zero', () => {
  assert.deepEqual(perDay(400 * E, '2027-03-13'), { days: 19, perDay: 21 * E });
  assert.equal(perDay(-50 * E, '2027-03-31').perDay, 0);
});

test('Domanda: tutto al libero, tutto da parte, dividi con controllo', () => {
  assert.deepEqual(splitSurplus(85 * E, 'free'), { toFree: 85 * E, toSave: 0 });
  assert.deepEqual(splitSurplus(85 * E, 'save'), { toFree: 0, toSave: 85 * E });
  assert.deepEqual(splitSurplus(85 * E, 'split', 60 * E), { toFree: 60 * E, toSave: 25 * E });
  assert.throws(() => splitSurplus(85 * E, 'split', 90 * E));
  assert.equal(addsByPeriod([{ toFree: 10, decidedPeriod: 'a' }, { toFree: 5, decidedPeriod: 'a' }, null]).get('a'), 15);
});

test('barra delle variabili', () => {
  assert.deepEqual(varBar(387 * E, 490 * E), { pct: 79, over: false });
  assert.deepEqual(varBar(515 * E, 490 * E), { pct: 100, over: true });
});

test('testi del Mese: titolo, preposizione, Domanda, righe, giorni', async () => {
  const T = await import('../js/logic/monthText.js');
  const money = (c) => `${c / 100} €`;
  assert.equal(T.monthTitle('2027-03', '2027-03'), 'Marzo');
  assert.equal(T.monthTitle('2026-12', '2027-01'), 'Dicembre 2026');
  assert.equal(T.toNextMonth('2027-03'), 'ad aprile');
  assert.equal(T.toNextMonth('2027-04'), 'a maggio');
  assert.equal(T.askTitle({ kind: 'month', period: '2027-02', amount: 85 * E }, money), 'Febbraio ti ha lasciato 85 €');
  const due = { expectedAmount: 1800 * E, paidAmount: 1920 * E };
  assert.equal(T.askTitle({ kind: 'income', amount: 120 * E, due }, money), 'Sono arrivati 120 € in più');
  assert.equal(T.askSub({ kind: 'income', due }, 'Stipendio', money), 'Stipendio · previsti 1800 €, arrivati 1920 €. Dove li metti?');
  assert.equal(T.addsLine(60 * E, [{ kind: 'month', period: '2027-02' }], money), 'di cui 60 € da febbraio');
  assert.equal(T.addsLine(60 * E, [{ kind: 'income', period: '2027-03' }], money), 'di cui 60 € in più');
  assert.equal(T.addsLine(0, [], money), '');
  assert.equal(T.duesLine([{ status: 'paid' }, { status: 'paid' }, { status: 'skipped' }]), '2 pagate o arrivate · 1 saltata');
  assert.equal(T.dayHead('2027-03-12', '2027-03-12', '2027-03-11'), 'Oggi · 12 marzo');
  assert.equal(T.dayHead('2027-03-10', '2027-03-12', '2027-03-11'), '10 marzo');
  assert.equal(T.moveTag({ unplanned: true, amount: -1 }), 'imprevista');
  assert.equal(T.moveTag({ unplanned: true, amount: 1 }), 'fuori piano');
});

test('«N fatte» senza i versamenti in più della Domanda', async () => {
  const { doneDues } = await import('../js/logic/dueMath.js');
  const ds = [{ id: 1, period: '2027-03', status: 'paid', sourceType: 'fixed', dueDate: '2027-03-01' },
    { id: 2, period: '2027-03', status: 'paid', sourceType: 'extra', dueDate: '2027-03-02' }];
  assert.deepEqual(doneDues(ds, '2027-03').map((d) => d.id), [1]);
});
