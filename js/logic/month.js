// Mese (U3a): lettura dei dati di un mese e scelte su soldi in più e sforamento. I calcoli stanno in monthMath.js.
// Archivi: monthCloses (scelte sul mese: overrunMoved, surplus), dues (scadenze; la parte «da parte» di una
// scelta = versamento in più già fatto, sourceType 'extra'; la scelta su un'entrata in più sta nella scadenza).

import { getAll, get, put, remove, write, newId, getSetting, setSetting } from '../db/db.js';
import { loadPlan } from './plan.js';
import { listFunds } from './goals.js';
import { loadNow, todayIso } from './dues.js';
import { extraDue } from './dueMath.js';
import { monthRaw, runMonths, computeMonth, extraIncome, perDay, nextPeriod } from './monthMath.js';

// Primo mese seguito dall'app (prima apertura; vale anche il vecchio nowStart di E ora?).
async function monthStart(period) {
  const start = await getSetting('monthStart', null) || await getSetting('nowStart', null);
  if (!start) await setSetting('monthStart', period);
  return start || period;
}

// Dati grezzi di ogni mese da start a end, con il Piano di ogni anno (un solo calcolo per anno).
async function rawMonths(periods, dues, txs, categories) {
  const variable = new Set(categories.filter((c) => c.type === 'variable').map((c) => c.id));
  const isVariable = (id) => variable.has(id);
  const plans = new Map();
  const out = new Map();
  for (const p of periods) {
    const [y, m] = p.split('-').map(Number);
    if (!plans.has(y)) plans.set(y, await loadPlan(y));
    const { calc } = plans.get(y);
    const varBudget = -(calc.totals.variable[m - 1] || 0);
    out.set(p, monthRaw({
      planFree: calc.free[m - 1] || 0, varBudget, isVariable,
      txs: txs.filter((t) => t.date?.startsWith(p)), dues: dues.filter((d) => d.period === p),
    }));
  }
  return out;
}

// Tutto quello che serve al Mese. view: 'aaaa-mm' da mostrare (default: il mese in corso; mai nel futuro).
export async function loadMonth(view = null, today = todayIso()) {
  const now = await loadNow(today);                                     // allinea le scadenze del mese in corso
  const period = now.period;
  const start = await monthStart(period);
  const shown = view && view < period ? (view < start ? start : view) : period;   // mai prima del primo mese seguito
  const [closesList, txs, categories, allFunds] = await Promise.all([
    getAll('monthCloses'), getAll('transactions'), getAll('categories'), listFunds({ includeArchived: true }),
  ]);
  const closes = new Map(closesList.map((c) => [c.period, c]));
  const surpluses = [...closesList.map((c) => c.surplus), ...now.dues.map((d) => d.surplus)].filter(Boolean);
  const first = shown < start ? shown : start;
  const months = await rawMonths(runPeriods(first, period), now.dues, txs, categories);
  const runs = runMonths({ start, period, months, closes, surpluses });
  const month = runs.find((r) => r.period === shown)
    || { period: shown, ...computeMonth(months.get(shown)), pending: false, decided: closes.get(shown)?.surplus || null };

  // Da decidere: avanzi dei mesi finiti ed entrate in più senza scelta (fino a oggi).
  const asks = [
    ...runs.filter((r) => r.pending).map((r) => ({ kind: 'month', period: r.period, amount: r.surplus })),
    ...now.dues.filter((d) => d.period <= period && !d.surplus && extraIncome(d) > 0)
      .map((d) => ({ kind: 'income', period: d.period, amount: extraIncome(d), due: d })),
  ];
  const catById = new Map(categories.map((c) => [c.id, c]));
  const addSources = surpluses.filter((s) => s.decidedPeriod === shown && s.toFree > 0);
  return {
    ...now, start, shown, current: shown === period, month, asks, addSources, closes, categories, catById,
    funds: allFunds.filter((f) => !f.archived),
    day: perDay(month.free, today),
    moves: txs.filter((t) => t.date?.startsWith(shown)).sort((a, b) => b.date.localeCompare(a.date)),
  };
}

const runPeriods = (a, b) => { const out = []; for (let p = a; p <= b; p = nextPeriod(p)) out.push(p); return out; };

// Scelta dalla Domanda. ask: { kind, period, amount, due? }; toFree + toSave = amount; fundId se toSave > 0.
// Restituisce una funzione che la annulla (per «Annulla»).
export async function decideSurplus(ask, { toFree, toSave, fundId = null }, today = todayIso()) {
  const decidedPeriod = today.slice(0, 7);
  const saveDue = toSave > 0 ? extraDue({ id: newId(), fundId, amount: toSave, todayIso: today }) : null;
  const surplus = { kind: ask.kind, period: ask.period, amount: ask.amount, toFree, toSave, fundId: saveDue ? fundId : null, dueId: saveDue?.id || null, decidedPeriod };
  const prevClose = ask.kind === 'month' ? await get('monthCloses', ask.period) : null;
  await write(['dues', 'monthCloses'], (tx) => {
    if (saveDue) tx.put('dues', saveDue);
    if (ask.kind === 'month') tx.put('monthCloses', { ...(prevClose || { period: ask.period }), surplus });
    else tx.put('dues', { ...ask.due, surplus });
  });
  return async () => {
    if (saveDue) await remove('dues', saveDue.id);
    if (ask.kind === 'month') await (prevClose ? put('monthCloses', prevClose) : remove('monthCloses', ask.period));
    else await put('dues', ask.due);
  };
}

// «Sposta a <mese dopo>» (o lo annulla): lo sforamento del mese pesa sul mese dopo.
export async function moveOverrun(period, moved) {
  const prev = await get('monthCloses', period);
  const next = { ...(prev || { period }) };
  if (moved) next.overrunMoved = true; else delete next.overrunMoved;
  await put('monthCloses', next);
  return async () => (prev ? put('monthCloses', prev) : remove('monthCloses', period));
}

// Correzione di un movimento (Movimenti, mese passato compreso).
export const saveMove = (t) => put('transactions', t);
