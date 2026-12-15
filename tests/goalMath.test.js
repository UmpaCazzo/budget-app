// Test di cuscinetto e obiettivi (B4b). Avvio: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planSavings,
  monthIndex, monthLabel, firstQuotaMonth, monthsBetween, monthlySpending, cushionStages, cushionProgress,
  cushionQuota, neededQuota, arrivalMonth, roundNice, quotaOptions, goalPlans, savedSoFar, goalStatus,
  archivePlans, savingsRow, nextQuotaMonth, rewritePlans, handEdited, setPlanMonth,
} from '../js/logic/goalMath.js';

const E = 100; // un euro in centesimi
const march2027 = { year: 2027, month: 3 };

test('mesi: da marzo 2027 si parte da aprile; aprile 2027 → dicembre 2029 = 33 mesi', () => {
  const start = firstQuotaMonth(march2027);
  assert.equal(monthLabel(start), 'aprile 2027');
  assert.equal(monthsBetween(start, monthIndex(2029, 12)), 33);
  assert.equal(monthLabel(firstQuotaMonth({ year: 2027, month: 12 })), 'gennaio 2028');
});

test('un mese di spese: fisse che si ripetono + variabili, senza le una tantum né le entrate', () => {
  const items = [
    { frequency: 'monthly', amount: 215000 },                    // stipendio: ignorato
    { frequency: 'monthly', amount: -75000 },                    // affitto 750 €
    { frequency: 'annual', startMonth: 4, amount: -60000 },      // 600 € l'anno = 50 €/mese
    { frequency: 'once', startMonth: 3, amount: -120000 },       // una tantum: ignorata
  ];
  const budgets = [{ months: new Array(12).fill(70000) }];      // 700 €/mese
  assert.equal(monthlySpending({ items, budgets }), 1500 * E);
});

test('tappe: 1.000 € · 1 mese · 3 mesi; sotto i 1.000 € al mese le tappe 2 e 3 partono da 1.000 €', () => {
  assert.deepEqual(cushionStages(1500 * E), [1000 * E, 1500 * E, 4500 * E]);
  assert.deepEqual(cushionStages(1000 * E), [1000 * E, 1000 * E, 3000 * E]);
  assert.deepEqual(cushionStages(800 * E), [1000 * E, 1800 * E, 3400 * E]);
});

test('tappa corrente e barra', () => {
  const st = [1000 * E, 1500 * E, 4500 * E];
  assert.deepEqual(cushionProgress(0, st), { stage: 1, of: 3, target: 1000 * E, missing: 1000 * E, pct: 0, done: false });
  const p = cushionProgress(1200 * E, st);
  assert.equal(p.stage, 2); assert.equal(p.pct, 80); assert.equal(p.missing, 300 * E);
  assert.equal(cushionProgress(1500 * E, st).stage, 3);
  const end = cushionProgress(5000 * E, st);
  assert.equal(end.done, true); assert.equal(end.stage, 3); assert.equal(end.pct, 100);
});

test('quota del cuscinetto: percentuale del libero prima del cuscinetto, all\'euro', () => {
  assert.equal(cushionQuota(420 * E, 50), 210 * E);
  assert.equal(cushionQuota(420 * E, 60), 252 * E);
  assert.equal(cushionQuota(420 * E, 100), 420 * E);
  assert.equal(cushionQuota(-100 * E, 50), 0);
});

test('quota che serve: 6.000 € in 33 mesi = 182 € (per eccesso)', () => {
  assert.equal(neededQuota(6000 * E, 33), 182 * E);
  assert.equal(neededQuota(0, 33), 0);
  assert.equal(neededQuota(500 * E, 0), 500 * E);
});

test('arrotondamento: ai 50 €, sotto i 50 € ai 10 €', () => {
  assert.equal(roundNice(273 * E), 250 * E);
  assert.equal(roundNice(136.5 * E), 150 * E);
  assert.equal(roundNice(91 * E), 100 * E);
  assert.equal(roundNice(52.5 * E), 50 * E);
  assert.equal(roundNice(34 * E), 30 * E);
});

const auto = { target: 8000 * E, startAmount: 2000 * E, start: monthIndex(2027, 4), deadline: monthIndex(2029, 12) };

test('alternative con scadenza (libero 420 €): 250 · 182 · 150 · 100 con arrivo e libero che resta', () => {
  const o = quotaOptions({ ...auto, free: 420 * E });
  assert.deepEqual(o.map((x) => x.quota / E), [250, 182, 150, 100]);
  assert.deepEqual(o.map((x) => monthLabel(x.arrival)), ['marzo 2029', 'dicembre 2029', 'luglio 2030', 'marzo 2032']);
  assert.deepEqual(o.map((x) => x.delta), [-9, 0, 7, 27]);
  assert.deepEqual(o.map((x) => x.freeLeft / E), [170, 238, 270, 320]);
  assert.equal(o[1].needed, true);
});

test('alternative oltre il libero: non proposte; la quota che serve resta, segnata', () => {
  const o = quotaOptions({ ...auto, free: 210 * E });
  assert.deepEqual(o.map((x) => x.quota / E), [182, 150, 100]);
  assert.equal(o[0].freeLeft, 28 * E);
  const tight = quotaOptions({ ...auto, free: 120 * E });
  assert.equal(tight[0].needed, true);
  assert.equal(tight[0].overFree, true);
  assert.equal(tight[0].freeLeft, -62 * E);
});

test('senza scadenza (Casa, 20.000 €, libero 210 €): 25/50/75% del libero', () => {
  const o = quotaOptions({ target: 20000 * E, start: monthIndex(2027, 4), free: 210 * E });
  assert.deepEqual(o.map((x) => x.quota / E), [150, 100, 50]);
  assert.deepEqual(o.map((x) => monthLabel(x.arrival)), ['maggio 2038', 'novembre 2043', 'luglio 2060']);
  assert.equal(o[0].delta, undefined);
});

test('senza cifra: 25/50/75% del libero, con quanto in un anno', () => {
  const o = quotaOptions({ start: monthIndex(2027, 4), free: 210 * E });
  assert.deepEqual(o.map((x) => x.yearly / E), [1800, 1200, 600]);
  assert.equal(o[0].arrival, undefined);
});

test('quote per anno: aprile 2027 → dicembre 2029; senza scadenza fino a dicembre', () => {
  const p = goalPlans({ start: auto.start, deadline: auto.deadline, quota: 182 * E });
  assert.deepEqual(p.map((x) => x.year), [2027, 2028, 2029]);
  assert.deepEqual(p[0].months.map((v) => v / E), [0, 0, 0, 182, 182, 182, 182, 182, 182, 182, 182, 182]);
  assert.ok(p[2].months.every((v) => v === 182 * E));
  const open = goalPlans({ start: auto.start, quota: 100 * E });
  assert.equal(open.length, 1);
  assert.equal(open[0].months.filter(Boolean).length, 9);
});

test('da parte finora: già da parte + quote dei mesi prima di quello corrente', () => {
  const plans = goalPlans({ start: auto.start, deadline: auto.deadline, quota: 182 * E });
  assert.equal(savedSoFar(2000 * E, plans, march2027), 2000 * E);
  assert.equal(savedSoFar(2000 * E, plans, { year: 2027, month: 7 }), (2000 + 3 * 182) * E);
  assert.equal(savedSoFar(0, plans, { year: 2028, month: 2 }), 10 * 182 * E);
});

test('stato: in linea, servono X €/mese, scaduto, completo, arrivi a…, senza cifra', () => {
  const plans = goalPlans({ start: auto.start, deadline: auto.deadline, quota: 182 * E });
  const now = { year: 2027, month: 4 };
  const ok = goalStatus({ target: auto.target, deadline: auto.deadline, saved: 2000 * E, plans, now });
  assert.equal(ok.kind, 'onTrack');
  // appena creato (marzo): le quote partono ad aprile, ed è in linea
  assert.equal(goalStatus({ target: auto.target, deadline: auto.deadline, saved: 2000 * E, plans, now: march2027 }).kind, 'onTrack');
  assert.equal(nextQuotaMonth(plans, march2027), auto.start);
  const low = goalPlans({ start: auto.start, deadline: auto.deadline, quota: 100 * E });
  const behind = goalStatus({ target: auto.target, deadline: auto.deadline, saved: 2000 * E, plans: low, now });
  assert.equal(behind.kind, 'behind'); assert.equal(behind.needed, 182 * E);
  assert.equal(goalStatus({ target: auto.target, deadline: auto.deadline, saved: 1000 * E, plans, now: { year: 2030, month: 1 } }).kind, 'late');
  assert.equal(goalStatus({ target: auto.target, deadline: auto.deadline, saved: 8000 * E, plans, now }).kind, 'done');
  const open = goalPlans({ start: auto.start, quota: 100 * E });
  const arr = goalStatus({ target: 20000 * E, saved: 0, plans: open, now });
  assert.equal(arr.kind, 'arrive'); assert.equal(monthLabel(arr.month), 'novembre 2043');
  assert.equal(goalStatus({ target: 20000 * E, saved: 0, plans: [], now }).kind, 'stopped');
  assert.equal(goalStatus({ saved: 300 * E, plans: open, now }).kind, 'open');
});

test('archivia: quote azzerate dal mese dopo; righe vuote tolte; mesi passati restano', () => {
  const plans = goalPlans({ start: auto.start, deadline: auto.deadline, quota: 182 * E }).map((p, i) => ({ ...p, id: `p${i}` }));
  const { keep, drop } = archivePlans(plans, { year: 2027, month: 6 });
  assert.deepEqual(drop.map((p) => p.id), ['p1', 'p2']);
  assert.equal(keep.length, 1);
  assert.deepEqual(keep[0].months.map((v) => v / E), [0, 0, 0, 182, 182, 182, 0, 0, 0, 0, 0, 0]);
  assert.equal(keep[0].id, 'p0');
});

test('riga Risparmio: somma delle quote mese per mese', () => {
  const a = { year: 2027, months: new Array(12).fill(210 * E) };
  const b = goalPlans({ start: auto.start, deadline: auto.deadline, quota: 182 * E })[0];
  const row = savingsRow([a, b]);
  assert.equal(row[0], 210 * E);
  assert.equal(row[3], 392 * E);
  assert.equal(arrivalMonth(0, 100, 10), 9);
});

// ---- Testi di Progressi ----
import { proposalSub, cushionChoices, basisRows, statusText } from '../js/logic/goalText.js';

test('testi del cuscinetto: proposta, scelte (100% in rosso), pannello', () => {
  assert.equal(proposalSub(50, 420 * E), 'metà di quello che ti avanza · libero mensile 420 € → 210 €');
  const c = cushionChoices(420 * E);
  assert.deepEqual(c.map((x) => x.month), ['210 € al mese', '252 € al mese', '315 € al mese', '420 € al mese']);
  assert.equal(c[0].year, '2.520 € in un anno');
  assert.equal(c[0].left, '210 €/mese');
  assert.deepEqual(c.map((x) => x.bad), [false, false, false, true]);
  const rows = basisRows(1530 * E, 50, 420 * E);
  assert.equal(rows.length, 4);
  assert.match(rows[0][1], /1\.530 € al mese/);
  assert.equal(rows[1][1], 'Metà di quello che ti avanza ogni mese: 210 €. Puoi mettere di più.');
});

test('testi dello stato', () => {
  assert.deepEqual(statusText({ kind: 'onTrack' }), { text: 'In linea', tone: 'good' });
  assert.equal(statusText({ kind: 'behind', needed: 182 * E }).text, 'Servono 182 € al mese');
  assert.equal(statusText({ kind: 'arrive', quota: 100 * E, month: monthIndex(2043, 11) }).text, 'Con 100 € al mese arrivi a novembre 2043');
  assert.equal(statusText({ kind: 'open', saved: 300 * E }).text, 'Da parte 300 €');
});

test('regola del 15: fino al 15 si parte da questo mese, dal 16 dal mese dopo', () => {
  assert.equal(monthLabel(firstQuotaMonth({ year: 2026, month: 12, day: 14 })), 'dicembre 2026');
  assert.equal(monthLabel(firstQuotaMonth({ year: 2026, month: 12, day: 15 })), 'dicembre 2026');
  assert.equal(monthLabel(firstQuotaMonth({ year: 2026, month: 12, day: 16 })), 'gennaio 2027');
  // il 10 dicembre l'archiviazione toglie anche dicembre
  const plans = [{ id: 'a', year: 2026, months: new Array(12).fill(100 * E) }];
  const { keep } = archivePlans(plans, { year: 2026, month: 12, day: 10 });
  assert.equal(keep[0].months[11], 0);
  assert.equal(keep[0].months[10], 100 * E);
});

test('rewritePlans: mesi prima restano, poi nuova quota fino alla nuova scadenza, righe vuote tolte', () => {
  const plans = [
    { id: 'a', year: 2027, months: new Array(12).fill(120 * E) },
    { id: 'b', year: 2028, months: new Array(12).fill(120 * E) },
  ];
  const from = monthIndex(2027, 4);
  const { keep, drop } = rewritePlans(plans, { from, deadline: monthIndex(2027, 8), quota: 100 * E });
  assert.deepEqual(keep[0].months, [120, 120, 120, 100, 100, 100, 100, 100, 0, 0, 0, 0].map((v) => v * E));
  assert.equal(keep[0].id, 'a');
  assert.deepEqual(drop.map((p) => p.id), ['b']);
  // scadenza più lontana: nasce una riga nuova senza id
  const longer = rewritePlans([plans[0]], { from, deadline: monthIndex(2028, 2), quota: 50 * E });
  assert.equal(longer.keep.length, 2);
  assert.equal(longer.keep[1].id, undefined);
  assert.deepEqual(longer.keep[1].months.slice(0, 3), [50 * E, 50 * E, 0]);
});

test('handEdited e setPlanMonth: un mese cambiato a mano si riconosce', () => {
  const now = { year: 2027, month: 3, day: 20 };
  const plans = [{ id: 'a', year: 2027, months: new Array(12).fill(120 * E) }];
  assert.equal(handEdited(plans, now), false);
  const { keep } = setPlanMonth(plans, monthIndex(2027, 4), 0);
  assert.equal(keep[0].months[3], 0);
  assert.equal(handEdited(keep, now), true);
  // un mese cambiato prima del primo mese delle quote non conta
  assert.equal(handEdited(setPlanMonth(plans, monthIndex(2027, 2), 0).keep, now), false);
  // nuovo anno: riga nuova
  assert.equal(setPlanMonth(plans, monthIndex(2028, 1), 80 * E).keep[0].year, 2028);
});

test('handEdited: un anno tolto perché a 0 conta come modifica a mano', () => {
  const plans = [{ id: 'b', year: 2027, months: new Array(12).fill(100 * E) }];
  assert.equal(handEdited(plans, { year: 2026, month: 12, day: 10 }), true);   // dicembre 2026 a 0
  assert.equal(handEdited(plans, { year: 2026, month: 12, day: 20 }), false);  // si parte da gennaio
});

test('planSavings: le quote passate di un obiettivo archiviato restano nel Risparmio ma non nel da parte', () => {
  const m = (v, upTo = 12) => Array.from({ length: 12 }, (_, i) => (i < upTo ? v : 0));
  const funds = [{ id: 'c', startAmount: 50000 }];                  // 'g' archiviato: non tra i fondi attivi
  const plans = [
    { fundId: 'c', year: 2025, months: m(10000) },
    { fundId: 'c', year: 2026, months: m(10000) },
    { fundId: 'g', year: 2025, months: m(5000) },
    { fundId: 'g', year: 2026, months: m(5000, 3) },               // gen–mar, poi archiviato
  ];
  const r = planSavings({ funds, plans, year: 2026 });
  assert.equal(r.setAsideStart, 50000 + 120000);
  assert.deepEqual(r.savings.slice(0, 4), [15000, 15000, 15000, 10000]);
  assert.deepEqual(r.asideSavings, m(10000));
});
