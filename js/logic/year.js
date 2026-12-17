// Anno (U3b): lettura dei dati per la pagina Anno e le pagine dei 12 mesi. I calcoli stanno in yearMath.js.

import { getAll, getSetting } from '../db/db.js';
import { loadPlan } from './plan.js';
import { todayIso } from './dues.js';
import { realSaved } from './dueMath.js';
import { trackedRange, plannedByMonth, realByMonth, partSummary } from './yearMath.js';

export const PARTS = ['income', 'fixed', 'variable'];

// Tutto quello che serve ad Anno e alle sue pagine. today 'aaaa-mm-gg'.
export async function loadYear(year, today = todayIso()) {
  const period = today.slice(0, 7);
  const [p, dues, txs, start] = await Promise.all([
    loadPlan(year), getAll('dues'), getAll('transactions'),
    getSetting('monthStart', null).then(async (s) => s || (await getSetting('nowStart', null)) || period),
  ]);
  const variable = new Set(p.categories.filter((c) => c.type === 'variable').map((c) => c.id));
  const yearDues = dues.filter((d) => d.period?.startsWith(`${year}-`));
  const yearTxs = txs.filter((t) => t.date?.startsWith(`${year}-`));
  const range = trackedRange(year, period, start);
  const parts = {};
  for (const kind of PARTS) {
    const planned = plannedByMonth(p.calc, kind);
    const actual = realByMonth(kind, { year, dues: yearDues, txs: yearTxs, isVariable: (id) => variable.has(id) });
    parts[kind] = { planned, actual, summary: partSummary(planned, actual, range) };
  }
  const saved = new Map(p.funds.map((f) => [f.id, realSaved(f, dues, txs)]));
  return { ...p, today, period, start, range, parts, dues: yearDues, txs: yearTxs, saved };
}
