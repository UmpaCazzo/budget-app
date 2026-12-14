// Budget di una spesa variabile (tela U1e): passi del modulo, bozza, testi di elenco e riepilogo,
// barrette dei 12 mesi. Calcolo puro. Importi in centesimi, mesi 0–11.

import { formatMoney } from '../ui/components/dom.js';
import { MONTHS_LONG, sum } from './planMath.js';

const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
const zeros = () => new Array(12).fill(0);

// Passi: importo → «È uguale ogni mese?» → mesi diversi (solo se no) → riepilogo.
// Numerazione fissa «n di 4»: con «Sì» si salta dal 2 al 4.
export const STEP_NUMBER = { amount: 1, same: 2, months: 3, summary: 4 };
export const STEP_TOTAL = 4;
export function budgetSteps(draft) {
  return ['amount', 'same', ...(draft?.same === false ? ['months'] : []), 'summary'];
}
export const prevBudgetStep = (draft, step) => { const s = budgetSteps(draft); return s[s.indexOf(step) - 1] ?? null; };
export const nextBudgetStep = (draft, step) => { const s = budgetSteps(draft); return s[s.indexOf(step) + 1] ?? null; };

// Importo «di solito»: il più frequente tra i 12 (a pari merito il primo che compare).
export function usualAmount(months) {
  const counts = new Map();
  for (const v of months) counts.set(v, (counts.get(v) || 0) + 1);
  let best = months[0] ?? 0;
  for (const v of months) if (counts.get(v) > counts.get(best)) best = v;
  return best;
}

export const differentMonths = (months, base) => months.map((v, k) => (v !== base ? k : -1)).filter((k) => k >= 0);
export const hasBudget = (months) => (months || []).some((v) => v > 0);

// Bozza dal budget esistente (o vuota): base = importo di solito; same = nessun mese diverso.
export function initialBudgetDraft(budget) {
  const months = budget?.months?.length === 12 ? [...budget.months] : zeros();
  const base = usualAmount(months);
  return { base, months, same: hasBudget(months) ? differentMonths(months, base).length === 0 : null };
}

// Nuovo importo di solito: i mesi che erano «di solito» lo seguono, quelli diversi restano.
export function setBase(draft, cents) {
  const months = draft.months.map((v) => (v === draft.base ? cents : v));
  return { ...draft, base: cents, months };
}

// Risposta a «È uguale ogni mese?»: sì = tutti i mesi all'importo di solito.
export function setSame(draft, same) {
  return { ...draft, same, months: same ? new Array(12).fill(draft.base) : [...draft.months] };
}

export const setMonth = (draft, k, cents) => ({ ...draft, months: draft.months.map((v, i) => (i === k ? cents : v)) });
export const resetMonths = (draft) => ({ ...draft, months: new Array(12).fill(draft.base) });

// Errore del passo, o '' se va bene.
export function budgetStepError(step, draft) {
  if (step === 'amount' && !(draft.base > 0)) return 'Scrivi un importo maggiore di zero.';
  if (step === 'months' && draft.months.some((v) => !(v >= 0))) return 'Un mese ha un importo non valido.';
  return '';
}

// Bozza → 12 mesi da salvare (con «Sì» tutti uguali, anche se prima ce n'erano di diversi).
export const draftMonths = (draft) => (draft.same ? new Array(12).fill(draft.base) : [...draft.months]);

// Riga dell'elenco: { amount, unit, sub, empty }.
export function budgetRow(months) {
  if (!hasBudget(months)) return { amount: '–', unit: '', sub: 'Nessun budget · tocca per impostarlo', empty: true };
  const diff = differentMonths(months, usualAmount(months)).length;
  if (!diff) return { amount: formatMoney(months[0]), unit: 'al mese', sub: 'Uguale ogni mese', empty: false };
  return { amount: formatMoney(Math.round(sum(months) / 1200) * 100), unit: 'in media', sub: `Diverso in ${diff} ${diff === 1 ? 'mese' : 'mesi'}`, empty: false };
}

// Riquadro del riepilogo: { label, value, sub }.
export function budgetHero(months) {
  const year = sum(months);
  const diff = differentMonths(months, usualAmount(months)).length;
  const avg = Math.round(year / 1200) * 100; // media all'euro
  const extra = diff ? ` · ${diff} ${diff === 1 ? 'mese diverso' : 'mesi diversi'}` : '';
  return { label: diff ? 'In media' : 'Al mese', value: `${formatMoney(avg)} al mese`, sub: `${formatMoney(year)} nell'anno${extra}` };
}

// "Agosto 250 € · dicembre 450 €" (vuoto se nessun mese diverso).
export function differentText(months, base) {
  return cap(differentMonths(months, base).map((k) => `${MONTHS_LONG[k]} ${formatMoney(months[k])}`).join(' · '));
}

// Barrette: altezza in % del mese più alto; diff = mese diverso dal solito (colore e cifra).
export function budgetBars(months, base) {
  const max = Math.max(...months, 1);
  return months.map((v, k) => ({ month: k, height: Math.round((v / max) * 100), diff: v !== base, value: v }));
}
