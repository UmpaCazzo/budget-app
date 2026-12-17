// Panoramica del piano: cifre al mese e all'anno, barra delle quote (Anno, cuscinetto). Calcoli puri.

import { sum } from './planMath.js';

// Media al mese di un importo dell'anno, arrotondata all'euro (centesimi).
export const perMonth = (yearCents) => Math.round(yearCents / 1200) * 100;

// calc = risultato di computePlan. Importi in centesimi; quelli "al mese" sono la media dell'anno all'euro.
// bar: quote dell'anno sulle entrate (percentuali intere 0–100, somma ≤ 100).
// freeBeforeMonth: libero al mese prima del risparmio (base della percentuale del cuscinetto).
export function planOverview(calc) {
  const income = sum(calc.totals.income);
  const fixed = -sum(calc.totals.fixed);
  const variable = -sum(calc.totals.variable);
  const savings = sum(calc.savings || []);
  const freeYear = sum(calc.free);
  return {
    income, fixed, variable, savings, freeYear,
    savingsMonth: perMonth(savings),
    freeMonth: perMonth(freeYear),
    freeBeforeMonth: perMonth(sum(calc.freeBefore || calc.free)),
    balanceEnd: calc.balance[11],
    committedEnd: calc.committed[11],
    bar: quotaBar({ income, fixed, savings, variable }),
  };
}

// Percentuali della barra Fisse / Risparmio / Variabili (il resto è Libero). Se le uscite superano
// le entrate la barra si riempie in proporzione alle uscite; senza entrate e uscite è vuota.
export function quotaBar({ income, fixed, savings, variable }) {
  const out = Math.max(0, fixed) + Math.max(0, savings) + Math.max(0, variable);
  const base = Math.max(income, out);
  if (!base) return { fixed: 0, savings: 0, variable: 0, free: 0 };
  const pct = (v) => Math.round((Math.max(0, v) / base) * 100);
  const r = { fixed: pct(fixed), savings: pct(savings), variable: pct(variable) };
  r.free = Math.max(0, 100 - r.fixed - r.savings - r.variable);
  return r;
}
