// Calcoli puri di cuscinetto e obiettivi (B4b). Niente database né HTML.
// Importi in centesimi (positivi = soldi messi da parte). Mesi assoluti: index = anno * 12 + (mese − 1),
// così si contano i mesi anche a cavallo degli anni. now = { year, month, day? } con month 1–12.

import { occurrences, sum, MONTHS_LONG } from './planMath.js';

export const EURO = 100;
export const CUSHION_START = 1000 * EURO;          // tappa 1 del cuscinetto
export const CUSHION_PCTS = [50, 60, 75, 100];      // proposta e «Voglio mettere di più»
export const OPEN_PCTS = [25, 50, 75];              // obiettivi senza scadenza o senza cifra

// ---- Mesi ----

export const monthIndex = (year, month) => year * 12 + (month - 1);
export const fromIndex = (i) => ({ year: Math.floor(i / 12), month: (i % 12) + 1 });
export const monthLabel = (i) => { const { year, month } = fromIndex(i); return `${MONTHS_LONG[month - 1]} ${year}`; };
// Primo mese delle quote: fino al 15 il mese corrente, dal 16 il mese dopo (senza giorno: il mese dopo).
export const QUOTA_LAST_DAY = 15;
export const firstQuotaMonth = (now) => monthIndex(now.year, now.month) + ((now.day ?? 99) <= QUOTA_LAST_DAY ? 0 : 1);
// Mesi da start a end, entrambi compresi.
export const monthsBetween = (start, end) => Math.max(0, end - start + 1);

// ---- Cuscinetto ----

// Un mese di spese: fisse che si ripetono (non le una tantum) + budget delle spese variabili, media sui 12 mesi.
// items: voci fisse attive dell'anno (anche entrate: si ignorano); budgets: [{ months }] con importi positivi.
export function monthlySpending({ items = [], budgets = [] }) {
  const fixed = items
    .filter((i) => i.frequency !== 'once' && i.amount < 0)
    .reduce((s, i) => s - sum(occurrences(i)), 0);
  const variable = budgets.reduce((s, b) => s + sum((b.months || []).map((v) => v || 0)), 0);
  return Math.round((fixed + variable) / 12);
}

// Tappe: 1.000 € · 1 mese · 3 mesi di spese. Se un mese vale meno di 1.000 €, le tappe 2 e 3 partono da 1.000 €.
export function cushionStages(monthSpend) {
  const base = monthSpend >= CUSHION_START ? 0 : CUSHION_START;
  return [CUSHION_START, base + monthSpend, base + 3 * monthSpend];
}

// Tappa corrente = la prima non raggiunta. stage 1–3; pct della barra (0–100) da 0 € alla cifra della tappa.
export function cushionProgress(saved, stages) {
  const i = stages.findIndex((s) => saved < s);
  const done = i < 0;
  const stage = done ? stages.length : i + 1;
  const target = stages[stage - 1];
  const pct = target > 0 ? Math.min(100, Math.floor((Math.max(0, saved) / target) * 100)) : 100;
  return { stage, of: stages.length, target, missing: Math.max(0, target - saved), pct, done };
}

// Quota del cuscinetto: percentuale del libero mensile prima del cuscinetto, all'euro.
export const cushionQuota = (freeMonth, pct) => Math.max(0, Math.round((freeMonth * pct) / 100 / EURO) * EURO);

// ---- Obiettivi ----

// Quota che serve: mancante ÷ mesi, per eccesso all'euro.
export function neededQuota(missing, months) {
  if (missing <= 0) return 0;
  if (months <= 0) return missing;
  return Math.ceil(missing / months / EURO) * EURO;
}

// Mese d'arrivo con una quota fissa, partendo da start (compreso). null se la quota è 0.
export function arrivalMonth(missing, quota, start) {
  if (missing <= 0) return start - 1;
  if (quota <= 0) return null;
  return start + Math.ceil(missing / quota) - 1;
}

// Cifre tonde: ai 50 € più vicini, sotto i 50 € ai 10 €.
export function roundNice(v) {
  const step = v >= 50 * EURO ? 50 * EURO : 10 * EURO;
  return Math.round(v / step) * step;
}

// Cifre del passo 4. goal = { target?, startAmount? }; start = primo mese delle quote; deadline? = mese assoluto;
// free = libero mensile che resta dopo cuscinetto e altri obiettivi.
// Ogni opzione: { quota, needed, arrival?, delta? (mesi: − prima, + dopo la scadenza), yearly, freeLeft, overFree }.
export function quotaOptions({ target = null, startAmount = 0, start, deadline = null, free }) {
  const missing = target == null ? null : Math.max(0, target - (startAmount || 0));
  const opts = [];
  if (missing != null && deadline != null) {
    const need = neededQuota(missing, monthsBetween(start, deadline));
    opts.push({ quota: need, needed: true });
    for (const f of [1.5, 0.75, 0.5]) {
      const q = roundNice(need * f);
      if (q > 0 && q <= free) opts.push({ quota: q, needed: false });
    }
  } else {
    for (const p of OPEN_PCTS) {
      const q = roundNice((free * p) / 100);
      if (q > 0) opts.push({ quota: q, needed: false });
    }
  }
  const seen = new Set();
  return opts
    .filter((o) => (seen.has(o.quota) ? false : seen.add(o.quota)))
    .sort((a, b) => b.quota - a.quota)
    .map((o) => {
      const r = { ...o, yearly: o.quota * 12, freeLeft: free - o.quota, overFree: o.quota > free };
      if (missing != null) r.arrival = arrivalMonth(missing, o.quota, start);
      if (missing != null && deadline != null && r.arrival != null) r.delta = r.arrival - deadline;
      return r;
    });
}

// Quote per anno, da start alla scadenza compresa (senza scadenza: fino a dicembre dell'anno di start).
// → [{ year, months[12] }]
export function goalPlans({ start, deadline = null, quota }) {
  const end = deadline ?? monthIndex(fromIndex(start).year, 12);
  const byYear = new Map();
  for (let i = start; i <= end; i++) {
    const { year, month } = fromIndex(i);
    if (!byYear.has(year)) byYear.set(year, new Array(12).fill(0));
    byYear.get(year)[month - 1] = quota;
  }
  return [...byYear].map(([year, months]) => ({ year, months }));
}

// Quota prevista in un mese assoluto, dalle righe [{ year, months }].
export function quotaAt(plans, i) {
  const { year, month } = fromIndex(i);
  return plans.find((p) => p.year === year)?.months[month - 1] || 0;
}

// Primo mese da oggi in poi con una quota (un obiettivo creato dopo il 15 parte dal mese dopo); null se nessuno.
export function nextQuotaMonth(plans, now) {
  const cur = monthIndex(now.year, now.month);
  const months = [];
  for (const p of plans) p.months.forEach((v, m) => { const i = monthIndex(p.year, m + 1); if (v && i >= cur) months.push(i); });
  return months.length ? Math.min(...months) : null;
}

// Da parte finora (previsto, fino a B5): già da parte + quote dei mesi prima di quello corrente.
export function savedSoFar(startAmount, plans, now) {
  const cur = monthIndex(now.year, now.month);
  let total = startAmount || 0;
  for (const p of plans) {
    p.months.forEach((v, m) => { if (monthIndex(p.year, m + 1) < cur) total += v || 0; });
  }
  return total;
}

// Stato di un obiettivo.
// kind: 'open' (senza cifra) · 'done' · 'onTrack' · 'behind' (needed €/mese) · 'late' (scadenza passata)
//       · 'arrive' (senza scadenza: month d'arrivo) · 'stopped' (senza scadenza e senza quota)
export function goalStatus({ target = null, deadline = null, saved, plans, now }) {
  if (target == null) return { kind: 'open', saved };
  const missing = Math.max(0, target - saved);
  if (!missing) return { kind: 'done', saved, missing };
  const cur = monthIndex(now.year, now.month);
  const from = nextQuotaMonth(plans, now) ?? cur;
  const quota = quotaAt(plans, from);
  if (deadline == null) {
    const month = arrivalMonth(missing, quota, from);
    return month == null ? { kind: 'stopped', saved, missing } : { kind: 'arrive', saved, missing, quota, month };
  }
  if (deadline < cur) return { kind: 'late', saved, missing };
  const needed = neededQuota(missing, monthsBetween(Math.min(from, deadline), deadline));
  return quota >= needed
    ? { kind: 'onTrack', saved, missing, quota, needed }
    : { kind: 'behind', saved, missing, quota, needed };
}

// Archivia: quote azzerate dal primo mese delle quote; le righe rimaste tutte a 0 si tolgono.
// plans: righe salvate (con id). → { keep: [righe cambiate], drop: [righe da togliere] }
export const archivePlans = (plans, now) => rewritePlans(plans, { from: firstQuotaMonth(now), quota: 0 });

// Riscrive le quote da from in poi: quota fino alla scadenza (senza scadenza: fino a dicembre dell'anno di from),
// 0 dopo; i mesi prima di from restano. Righe nuove senza id. → { keep: [righe cambiate o nuove], drop }
export function rewritePlans(plans, { from, deadline = null, quota }) {
  const fresh = quota > 0 ? goalPlans({ start: from, deadline, quota }) : [];
  const years = new Set([...plans.map((p) => p.year), ...fresh.map((r) => r.year)]);
  const keep = [];
  const drop = [];
  for (const year of [...years].sort((a, b) => a - b)) {
    const old = plans.find((p) => p.year === year);
    const f = fresh.find((r) => r.year === year);
    const months = new Array(12).fill(0).map((_, m) =>
      (monthIndex(year, m + 1) < from ? old?.months[m] || 0 : f?.months[m] || 0));
    if (months.every((v) => !v)) { if (old) drop.push(old); }
    else if (!old) keep.push({ year, months });
    else if (months.some((v, m) => v !== (old.months[m] || 0))) keep.push({ ...old, months });
  }
  return { keep, drop };
}

// Quote cambiate a mano: dal primo mese delle quote all'ultimo con una quota non sono tutte uguali
// (anche un anno tolto perché tutto a 0 conta come mesi a 0).
export function handEdited(plans, now) {
  const from = firstQuotaMonth(now);
  let last = -1;
  for (const p of plans) p.months.forEach((v, m) => { const i = monthIndex(p.year, m + 1); if (v && i > last) last = i; });
  const vals = new Set();
  for (let i = from; i <= last; i++) vals.add(quotaAt(plans, i));
  return vals.size > 1;
}

// Quota di un solo mese (Dettaglio). → { keep, drop } come rewritePlans.
export function setPlanMonth(plans, i, cents) {
  const { year, month } = fromIndex(i);
  const old = plans.find((p) => p.year === year);
  const months = old ? [...old.months] : new Array(12).fill(0);
  months[month - 1] = Math.max(0, cents);
  if (months.every((v) => !v)) return { keep: [], drop: old ? [old] : [] };
  return { keep: [old ? { ...old, months } : { year, months }], drop: [] };
}

// Riga Risparmio del Piano: somma delle quote dell'anno, mese per mese (importi positivi).
export function savingsRow(plans) {
  const out = new Array(12).fill(0);
  for (const p of plans) p.months.forEach((v, m) => { out[m] += v || 0; });
  return out;
}

// Risparmio dell'anno per il Piano. funds: fondi attivi; plans: tutte le righe fundPlans.
// savings = quote dell'anno di tutti (anche archiviati: i mesi passati restano nella riga Risparmio);
// asideSavings = quote dell'anno dei soli attivi; setAsideStart = già da parte dei attivi + loro quote degli anni prima.
export function planSavings({ funds, plans, year }) {
  const active = new Set(funds.map((f) => f.id));
  const mine = plans.filter((p) => active.has(p.fundId));
  const setAsideStart = funds.reduce((s, f) => s + (f.startAmount || 0), 0)
    + mine.filter((p) => p.year < year).reduce((s, p) => s + sum(p.months.map((v) => v || 0)), 0);
  return {
    savings: savingsRow(plans.filter((p) => p.year === year)),
    asideSavings: savingsRow(mine.filter((p) => p.year === year)),
    setAsideStart,
  };
}
