// Panoramica del Piano (tela U1c): cifre del riquadro principale, barra delle quote, tappe dei mesi,
// titolo dell'avviso e righe della griglia per gruppo. Calcoli puri, niente database né HTML.

import { sum, sumBy, endBy, MONTHS_LONG } from './planMath.js';
import { redBlocks } from './sentinel.js';

const cap = (t) => t[0].toUpperCase() + t.slice(1);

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
  const red = new Set(calc.alerts.map((a) => a.month));
  return {
    income, fixed, variable, savings, freeYear,
    savingsMonth: perMonth(savings),
    freeMonth: perMonth(freeYear),
    freeBeforeMonth: perMonth(sum(calc.freeBefore || calc.free)),
    balanceEnd: calc.balance[11],
    committedEnd: calc.committed[11],
    bar: quotaBar({ income, fixed, savings, variable }),
    months: Array.from({ length: 12 }, (_, m) => red.has(m)),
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

// Titolo dell'avviso per il primo blocco in rosso: "Agosto: −180 €" o "Da agosto a ottobre: −300 €".
// Restituisce { label, worst } (worst in centesimi, negativo) oppure null.
export function warnTitle(alerts) {
  const b = redBlocks(alerts)[0];
  if (!b) return null;
  const label = b.start === b.end ? cap(MONTHS_LONG[b.start]) : `Da ${MONTHS_LONG[b.start]} a ${MONTHS_LONG[b.end]}`;
  return { label, worst: b.worst };
}

// Righe della griglia nei Dettagli dell'anno, per periodi (view: month | quarter | year).
// Ogni gruppo (entrate, fisse, variabili) ha i totali e le sue voci; seguono le righe di chiusura.
// order(category) → numero per l'ordinamento; label(category) → nome mostrato.
export function gridGroups(calc, view, { order = () => 0, label = (c) => c.name } = {}) {
  const abs = (arr) => sumBy(arr, view).map(Math.abs);
  const groups = [['income', 'Entrate'], ['fixed', 'Spese fisse'], ['variable', 'Spese variabili']].map(([kind, title]) => ({
    kind, title,
    values: abs(calc.totals[kind]),
    year: Math.abs(sum(calc.totals[kind])),
    items: calc.rows.filter((r) => calc.kindOf(r) === kind)
      .sort((a, b) => order(a.category) - order(b.category))
      .map((r) => ({ name: label(r.category), values: abs(r.cost), year: Math.abs(sum(r.cost)) })),
  }));
  const flow = (name, arr) => ({ name, values: sumBy(arr, view), year: sum(arr) });
  const end = (name, arr) => ({ name, values: endBy(arr, view), year: arr[11] });
  const savings = calc.savings || new Array(12).fill(0);
  return {
    groups,
    savings: { values: sumBy(savings, view), year: sum(savings) },
    closing: [
      flow('Netto dopo le fisse', calc.net),
      flow('Libero mensile', calc.free),
      end('Saldo conti previsto', calc.balance),
      end('di cui impegnato', calc.committed),
      end('di cui da parte', calc.setAside || new Array(12).fill(0)),
    ],
  };
}
