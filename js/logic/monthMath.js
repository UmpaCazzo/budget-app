// Calcoli puri del Mese (U3a): libero del mese, sforamento sul totale delle variabili, avanzo di fine mese,
// entrate in più, divisione libero/da parte. Niente database né HTML. Centesimi con segno come in dueMath.
// Regole: DECISIONI § U2 (e scelte U3a: differenze delle scadenze fisse nel libero; mese senza spese registrate
// = variabili spese per intero; libero sotto zero a fine mese scende dal mese dopo).
//
// Scelta su soldi in più (avanzo nel record monthCloses del mese, entrata in più nella scadenza «Arrivato»):
//   surplus: { kind: 'month' | 'income', period (di origine), amount, toFree, toSave, fundId?, dueId?, decidedPeriod } — toFree conta nel mese della decisione.
// monthCloses: { period, overrunMoved?: true, surplus? }.

import { dueEffect, daysInMonth, periodOf } from './dueMath.js';

const sumOf = (list, f) => list.reduce((s, x) => s + f(x), 0);

// Mese dopo e mesi da start a end compresi ('aaaa-mm').
export function nextPeriod(period) {
  const [y, m] = period.split('-').map(Number);
  return m === 12 ? periodOf(y + 1, 1) : periodOf(y, m + 1);
}
export function periodsBetween(start, end) {
  const out = [];
  for (let p = start; p <= end; p = nextPeriod(p)) out.push(p);
  return out;
}

// Entrata in più: scadenza fissa di entrata segnata Arrivato sopra il previsto → differenza (0 altrimenti).
export function extraIncome(d) {
  if (d.sourceType !== 'fixed' || d.status !== 'paid' || !(d.expectedAmount > 0)) return 0;
  return Math.max(0, (d.paidAmount ?? d.expectedAmount) - d.expectedAmount);
}

// Differenza delle scadenze fisse rispetto al previsto (pagata diversa, saltata), senza l'entrata in più
// (quella passa dalla Domanda). Versamenti a cuscinetto e obiettivi esclusi: sono già nel Piano.
export const fixedDiff = (dues) => sumOf(dues.filter((d) => d.sourceType === 'fixed'),
  (d) => dueEffect(d) - d.expectedAmount - extraIncome(d));

// Dati grezzi di un mese. planFree: libero mensile del Piano; varBudget: budget variabili del mese (positivo);
// txs: movimenti del mese; isVariable(categoryId); dues: scadenze del mese.
// Spese variabili = spese registrate su categorie variabili, non impreviste, senza fundId (rimborsi le riducono).
// Impreviste = spese fuori piano senza fundId.
export function monthRaw({ planFree = 0, varBudget = 0, txs = [], dues = [], isVariable = () => false }) {
  const own = txs.filter((t) => !t.fundId);
  return {
    planFree,
    varBudget,
    varSpent: -sumOf(own.filter((t) => !t.unplanned && isVariable(t.categoryId)), (t) => t.amount || 0),
    unplanned: -sumOf(own.filter((t) => t.unplanned && t.amount < 0), (t) => t.amount),
    fixedDiff: fixedDiff(dues),
    hasSpending: own.some((t) => t.amount < 0),
  };
}

// Un mese. carryIn: dal mese prima (sforamento spostato + libero finito sotto zero), positivo = da togliere;
// addsIn: parti «al libero» decise in questo mese; overrunMoved: sforamento spostato al mese dopo.
export function computeMonth(raw, { carryIn = 0, addsIn = 0, overrunMoved = false } = {}) {
  const overrun = Math.max(0, raw.varSpent - raw.varBudget);
  const budgetFree = raw.planFree + addsIn;                                   // «di X €»
  const free = budgetFree - (overrunMoved ? 0 : overrun) - raw.unplanned + raw.fixedDiff - carryIn;
  const varLeft = raw.hasSpending ? Math.max(0, raw.varBudget - raw.varSpent) : 0;
  const end = free + varLeft;                                                 // a fine mese
  return {
    ...raw, overrun, overrunMoved: overrunMoved && overrun > 0, carryIn, addsIn, budgetFree, free, varLeft,
    surplus: Math.max(0, end),
    carryOut: Math.max(0, -end) + (overrunMoved ? overrun : 0),
  };
}

// Parti «al libero» decise in ogni mese: Map periodo → centesimi (avanzi ed entrate in più).
export function addsByPeriod(surpluses) {
  const out = new Map();
  for (const s of surpluses) if (s?.decidedPeriod && s.toFree > 0) out.set(s.decidedPeriod, (out.get(s.decidedPeriod) || 0) + s.toFree);
  return out;
}

// Tutti i mesi da start a period (il mese in corso è l'ultimo). months: Map periodo → raw;
// closes: Map periodo → monthCloses; surpluses: scelte già fatte (avanzi ed entrate in più).
// Il mese in corso non ha avanzo: surplus = null. → [{ period, ... computeMonth, pending }]
export function runMonths({ start, period, months, closes = new Map(), surpluses = [] }) {
  const adds = addsByPeriod(surpluses);
  const out = [];
  let carryIn = 0;
  for (const p of periodsBetween(start, period)) {
    const close = closes.get(p) || {};
    const r = computeMonth(months.get(p) || monthRaw({}), { carryIn, addsIn: adds.get(p) || 0, overrunMoved: !!close.overrunMoved });
    const current = p === period;
    out.push({ period: p, ...r, surplus: current ? null : r.surplus, decided: close.surplus || null,
      pending: !current && r.surplus > 0 && !close.surplus });
    carryIn = r.carryOut;
  }
  return out;
}

// Scheda del giorno: «Restano N giorni · circa X € al giorno» (oggi compreso; cifra all'euro, mai sotto zero).
export function perDay(free, todayIso) {
  const [y, m, d] = todayIso.split('-').map(Number);
  const days = daysInMonth(y, m) - d + 1;
  return { days, perDay: Math.max(0, Math.round(free / days / 100) * 100) };
}

// Divisione dalla Domanda. choice: 'free' | 'save' | 'split' (toFree scritto). → { toFree, toSave }
export function splitSurplus(amount, choice, toFree = 0) {
  if (choice === 'free') return { toFree: amount, toSave: 0 };
  if (choice === 'save') return { toFree: 0, toSave: amount };
  if (!(toFree >= 0) || toFree > amount) throw new Error(`Al libero: da 0 a ${amount / 100} €`);
  return { toFree, toSave: amount - toFree };
}

// Barra delle spese variabili: percentuale (max 100) e stato.
export const varBar = (spent, budget) => ({
  pct: budget > 0 ? Math.min(100, Math.round((Math.max(0, spent) / budget) * 100)) : spent > 0 ? 100 : 0,
  over: spent > budget,
});
