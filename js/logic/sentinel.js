// Sentinella con proposta: per il primo mese in rosso calcola quanto togliere ai budget
// variabili dei mesi prima e come dividerlo. Calcoli puri (testabili), niente database.

import { cutRank } from './defaultCategories.js';
import { sum } from './planMath.js';

// Primo mese (indice 0–11) su cui si può ancora intervenire; 12 = anno passato.
export function firstOpenMonth(year, today = new Date()) {
  const y = today.getFullYear();
  if (year < y) return 12;
  if (year > y) return 0;
  return today.getMonth();
}

// Blocchi di mesi consecutivi in rosso: { start, end, worst, worstMonth }.
// worst = saldo più basso del blocco: è la cifra che copre tutto il periodo (il saldo è cumulativo).
export function redBlocks(alerts) {
  const blocks = [];
  for (const a of alerts) {
    const last = blocks[blocks.length - 1];
    if (last && a.month === last.end + 1) {
      last.end = a.month;
      if (a.balance < last.worst) { last.worst = a.balance; last.worstMonth = a.month; }
    } else blocks.push({ start: a.month, end: a.month, worst: a.balance, worstMonth: a.month });
  }
  return blocks;
}

// Proposta per il primo blocco in rosso, o null se non ce ne sono: la cifra del punto peggiore
// si toglie dai mesi prima dell'inizio del blocco.
// Restituisce { block, deficit, months, perMonth, options }; options: categorie variabili con
// budget nei mesi utili, prima le consigliate (suggested = spuntata in partenza).
export function sentinelProposal({ alerts, budgets, categories, fromMonth }) {
  const block = redBlocks(alerts)[0];
  if (!block) return null;
  const deficit = -block.worst;
  const months = [];
  for (let m = Math.max(0, fromMonth); m < block.start; m++) months.push(m);
  // Nessun mese aperto prima (gennaio in rosso, o mesi prima già passati): si riduce nei mesi del blocco
  // fino al punto peggiore (U3a).
  if (!months.length) for (let m = Math.max(fromMonth, block.start); m <= block.worstMonth; m++) months.push(m);
  if (!months.length) return { block, deficit, months, perMonth: 0, options: [] };
  const perMonth = Math.ceil(deficit / months.length / 100) * 100; // arrotondato all'euro, per eccesso

  const byId = new Map(categories.map((c) => [c.id, c]));
  const options = budgets
    .map((b) => ({ budget: b, category: byId.get(b.categoryId) }))
    .filter((o) => o.category && !o.category.archived && o.category.type === 'variable')
    .map((o) => ({ ...o, avg: Math.round(sum(months.map((m) => o.budget.months[m] || 0)) / months.length), rank: cutRank(o.category) }))
    .filter((o) => o.avg > 0)
    .sort((a, b) => ((a.rank ?? 99) - (b.rank ?? 99)) || (b.avg - a.avg));

  let covered = 0;
  for (const o of options) {
    o.suggested = o.rank != null && covered < perMonth;
    if (o.suggested) covered += o.avg;
  }
  return { block, deficit, months, perMonth, options };
}

// Divide perMonth tra le categorie scelte, mese per mese, in proporzione al budget del mese;
// nessun budget sotto zero. Restituisce i nuovi mesi per budget e quanto resta scoperto.
export function applyCut({ budgets, months, perMonth, categoryIds }) {
  const chosen = budgets.filter((b) => categoryIds.includes(b.categoryId));
  const next = new Map(chosen.map((b) => [b, [...b.months]]));
  let missing = 0;
  for (const m of months) {
    const total = sum(chosen.map((b) => b.months[m] || 0));
    const cut = Math.min(perMonth, total);
    missing += perMonth - cut;
    if (!cut) continue;
    // quote proporzionali; i centesimi che avanzano ai budget più grandi
    const parts = chosen.map((b) => ({ b, v: b.months[m] || 0 })).filter((x) => x.v > 0);
    let given = 0;
    for (const x of parts) { x.cut = Math.floor((cut * x.v) / total); given += x.cut; }
    parts.sort((a, b) => b.v - a.v);
    for (let k = 0; given < cut; k = (k + 1) % parts.length) {
      if (parts[k].cut < parts[k].v) { parts[k].cut += 1; given += 1; }
    }
    for (const x of parts) next.get(x.b)[m] = x.v - x.cut;
  }
  return { changes: [...next].map(([budget, newMonths]) => ({ budget, months: newMonths })), missing };
}

// Anteprima del Sistema: per ogni categoria spuntata, media sui mesi della proposta prima e dopo il taglio.
// Restituisce Map categoryId → { before, after }.
export function cutPreview({ budgets, months, perMonth, categoryIds }) {
  const avg = (arr) => Math.round(sum(months.map((m) => arr[m] || 0)) / (months.length || 1));
  const { changes } = applyCut({ budgets, months, perMonth, categoryIds });
  return new Map(changes.map((c) => [c.budget.categoryId, { before: avg(c.budget.months), after: avg(c.months) }]));
}
