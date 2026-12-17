// Calcoli puri della pagina Anno e delle pagine dei 12 mesi (tavole 5 e 6 U2b). Niente database né HTML.
// Mesi: indice 0–11. Importi in centesimi; nelle cifre per l'utente uscite e spese sono positive.
// calc = risultato di computePlan; dues e txs = scadenze e movimenti dell'anno; period = mese in corso ('aaaa-mm');
// start = primo mese seguito dal Mese ('aaaa-mm').

import { sum } from './planMath.js';
import { perMonth, quotaBar } from './planOverview.js';
import { periodOf } from './dueMath.js';

const zero = () => new Array(12).fill(0);

// Saldo al 1° gennaio usato nei calcoli (U3b): scritto a mano; se manca, il 31/12 previsto dell'anno prima (≈);
// mai sotto il già da parte (i soldi da parte stanno sul conto). → { amount, estimated, floored }
export function effectiveStart({ written = null, prevEnd = null, setAsideStart = 0 }) {
  const estimated = written == null && prevEnd != null;
  const base = written != null ? written : prevEnd ?? 0;
  const floored = base < setAsideStart;
  return { amount: floored ? setAsideStart : base, estimated, floored };
}

// Mesi dell'anno con dati reali: dal primo mese seguito (o gennaio) al mese in corso (o dicembre).
// → { from, to } (indici) oppure null (anno futuro o non ancora seguito).
export function trackedRange(year, period, start) {
  const first = `${year}-01`;
  const last = `${year}-12`;
  const from = start > first ? start : first;
  const to = period < last ? period : last;
  if (from > to) return null;
  return { from: Number(from.slice(5)) - 1, to: Number(to.slice(5)) - 1 };
}

// Saldo: 1° gennaio → 31 dicembre previsto, con la parte da parte e quella libera.
export function balanceLine(calc, startInfo) {
  const end = calc.balance[11];
  const aside = (calc.setAside || zero())[11];
  return { ...startInfo, start: startInfo.amount, end, aside, free: end - aside };
}

// «Il piano, al mese»: righe e barra (medie all'euro); over = cosa supera le entrate (risparmio o uscite).
export function planLines(calc) {
  const income = perMonth(sum(calc.totals.income));
  const fixed = perMonth(-sum(calc.totals.fixed));
  const variable = perMonth(-sum(calc.totals.variable));
  const savings = perMonth(sum(calc.savings || []));
  const free = perMonth(sum(calc.free));
  const freeBefore = income - fixed - variable;
  let over = null;
  if (free < 0 && savings > 0 && freeBefore >= 0) over = { kind: 'savings', amount: savings - freeBefore, left: freeBefore };
  else if (free < 0) over = { kind: 'spending', amount: -freeBefore };
  return { income, fixed, savings, variable, free, over, bar: quotaBar({ income, fixed, savings, variable }) };
}

// Previsto per tipo, mese per mese (positivo): entrate e fisse = soldi che si muovono; variabili = budget.
export function plannedByMonth(calc, kind) {
  const out = zero();
  for (const r of calc.rows) {
    if (calc.kindOf(r) !== kind) continue;
    r.cash.forEach((v, m) => { out[m] += kind === 'income' ? v : -v; });
  }
  return out;
}

// Reale per tipo, mese per mese (positivo), con le scadenze saltate.
// Entrate: arrivate (scadenze fisse fatte) + entrate fuori piano. Fisse: pagate. Variabili: spese registrate
// (categorie variabili, non impreviste, senza fundId; i rimborsi le riducono).
export function realByMonth(kind, { year, dues = [], txs = [], isVariable = () => false }) {
  const real = zero();
  const skipped = zero();
  const idx = (p) => (p?.startsWith(`${year}-`) ? Number(p.slice(5, 7)) - 1 : -1);
  if (kind === 'variable') {
    for (const t of txs) {
      const m = idx(t.date);
      if (m >= 0 && !t.fundId && !t.unplanned && isVariable(t.categoryId)) real[m] -= t.amount || 0;
    }
    return { real, skipped };
  }
  const income = kind === 'income';
  for (const d of dues) {
    const m = idx(d.period);
    if (m < 0 || d.sourceType !== 'fixed' || (d.expectedAmount > 0) !== income) continue;
    if (d.status === 'paid') real[m] += Math.abs(d.paidAmount ?? d.expectedAmount);
    if (d.status === 'skipped') skipped[m] += 1;
  }
  if (income) for (const t of txs) { const m = idx(t.date); if (m >= 0 && t.unplanned && t.amount > 0) real[m] += t.amount; }
  return { real, skipped };
}

// Scheda di Anno e testa delle pagine dei 12 mesi: previsto e reale da gennaio (dal primo mese seguito) a oggi.
// range null → solo il previsto dell'anno. → { planned, real, skipped, pct, yearPlanned, tracked }
export function partSummary(planned, actual, range) {
  const yearPlanned = sum(planned);
  if (!range) return { planned: yearPlanned, real: 0, skipped: 0, pct: 0, yearPlanned, tracked: false };
  const span = (arr) => sum(arr.slice(range.from, range.to + 1));
  const p = span(planned);
  const r = span(actual.real);
  return { planned: p, real: r, skipped: span(actual.skipped), pct: p > 0 ? Math.min(100, Math.round((Math.max(0, r) / p) * 100)) : 0, yearPlanned, tracked: true };
}

// Righe mese per mese della pagina dei 12 mesi. state: 'tracked' (reale di previsto, tocco → Mese) ·
// 'future' (solo previsto) · 'untracked' (prima del primo mese seguito: solo previsto, senza tocco).
export function monthRows(year, planned, actual, range) {
  return planned.map((p, m) => {
    const state = !range || m > range.to ? 'future' : m < range.from ? 'untracked' : 'tracked';
    const real = state === 'tracked' ? actual.real[m] : null;
    return { month: m, period: periodOf(year, m + 1), planned: p, real, state, over: real != null && real > p,
      pct: real == null ? 0 : p > 0 ? Math.min(100, Math.round((Math.max(0, real) / p) * 100)) : real > 0 ? 100 : 0 };
  });
}

// Per categoria (spese variabili): speso su previsto nei mesi scelti. Una categoria oltre il previsto è solo
// segnalata (arancio); totalOk = il totale delle variabili di quei mesi è nei limiti.
// budgets: [{ categoryId, months }]; categories: tutte. → { rows, totalOk }
export function byCategory({ budgets = [], txs = [], categories = [], year, months }) {
  const inMonths = new Set(months);
  const variable = new Map(categories.filter((c) => c.type === 'variable' && c.parentId).map((c) => [c.id, c]));
  const rows = new Map();
  const row = (id) => { if (!rows.has(id)) rows.set(id, { category: variable.get(id), planned: 0, spent: 0 }); return rows.get(id); };
  for (const b of budgets) {
    if (!variable.has(b.categoryId)) continue;
    const v = sum(months.map((m) => b.months[m] || 0));
    if (v) row(b.categoryId).planned += v;
  }
  for (const t of txs) {
    const m = t.date?.startsWith(`${year}-`) ? Number(t.date.slice(5, 7)) - 1 : -1;
    if (!inMonths.has(m) || t.fundId || t.unplanned || !variable.has(t.categoryId)) continue;
    row(t.categoryId).spent -= t.amount || 0;
  }
  const list = [...rows.values()].filter((r) => !r.category.archived || r.spent)
    .map((r) => ({ ...r, over: r.spent > r.planned, pct: r.planned > 0 ? Math.min(100, Math.round((Math.max(0, r.spent) / r.planned) * 100)) : r.spent > 0 ? 100 : 0 }))
    .sort((a, b) => (b.planned - a.planned) || (b.spent - a.spent));
  const totalOk = sum(list.map((r) => r.spent)) <= sum(list.map((r) => r.planned));
  return { rows: list, totalOk };
}
