// Scadenze di E ora? (B5a2): lettura e scrittura dell'archivio dues. I calcoli stanno in dueMath.js.
// All'apertura di E ora? si allinea al Piano solo il mese corrente (nessun mese passato viene creato).

import { getAll, getAllByIndex, put, remove, write, newId } from '../db/db.js';
import { listFixedItems, listVariableBudgets, getPlanSettings } from './plan.js';
import { listFunds, listFundPlans } from './goals.js';
import {
  periodOf, isoDate, expectedDues, syncDues, groupDues, doneDues, markPaid, markSkipped, markTodo,
  extraDue, realSaved, yearFree,
} from './dueMath.js';

// Oggi come 'aaaa-mm-gg' (ora del telefono, non UTC).
export function todayIso(d = new Date()) {
  return isoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

// Voci fisse e budget usabili (categorie non archiviate) di un anno.
async function planOf(year) {
  const [items, budgets, categories] = await Promise.all([listFixedItems(year), listVariableBudgets(year), getAll('categories')]);
  const usable = new Set(categories.filter((c) => !c.archived).map((c) => c.id));
  return { items: items.filter((i) => usable.has(i.categoryId)), budgets: budgets.filter((b) => usable.has(b.categoryId)) };
}

// Allinea le scadenze del mese al Piano (aggiunge, aggiorna le da fare, toglie quelle senza voce).
export async function syncMonth(year, month, plan) {
  const period = periodOf(year, month);
  const [saved, plans] = await Promise.all([getAllByIndex('dues', 'period', period), listFundPlans(year)]);
  const { add, update, remove: drop } = syncDues(saved, expectedDues({ items: plan.items, plans, year, month }));
  if (!add.length && !update.length && !drop.length) return;
  await write(['dues'], (tx) => {
    add.forEach((d) => tx.put('dues', { id: newId(), ...d }));
    update.forEach((d) => tx.put('dues', d));
    drop.forEach((d) => tx.remove('dues', d.id));
  });
}

// Tutto quello che serve a E ora?: gruppi delle schede, fatte, nomi, libero accumulato.
export async function loadNow(today = todayIso()) {
  const [year, month] = today.split('-').map(Number);
  const plan = await planOf(year);
  await syncMonth(year, month, plan);
  const [dues, txs, allItems, allFunds, settings] = await Promise.all([
    getAll('dues'), getAll('transactions'), getAll('fixedItems'), listFunds({ includeArchived: true }), getPlanSettings(year),
  ]);
  const period = periodOf(year, month);
  const sources = new Map([...allItems, ...allFunds].map((s) => [s.id, s]));
  const funds = allFunds.filter((f) => !f.archived);
  const { free } = yearFree({ year, month, startBalance: settings.startBalance || 0, funds, ...plan, dues, txs });
  return {
    today, year, month, period, sources, funds, free,
    groups: groupDues(dues.filter((d) => d.period <= period), today),
    done: doneDues(dues, period),
    dues,
  };
}

// Nome da mostrare: voce fissa o fondo; se sparito, il tipo.
export function dueName(due, sources) {
  const fundId = due.fundId ?? (due.sourceType === 'fund' ? due.sourceId : null);
  return sources.get(fundId ?? due.sourceId)?.name || (due.sourceType === 'fixed' ? 'Voce tolta' : 'Fondo');
}

// Azioni: ognuna restituisce la scadenza com'era prima, per «Annulla».
export async function payDue(due, amount, date) { await put('dues', markPaid(due, amount, date)); return due; }
export async function skipDue(due) { await put('dues', markSkipped(due)); return due; }
export const restoreDue = (prev) => put('dues', prev);

// Annulla da «N fatte»: torna tra le da fare; un versamento in più sparisce.
export async function undoDone(due) {
  if (due.sourceType === 'extra') await remove('dues', due.id);
  else await put('dues', markTodo(due));
}

// «Metti da parte»: versamento in più già fatto oggi. Restituisce la scadenza (per Annulla).
export async function setAside(fundId, amount, today = todayIso()) {
  const id = newId();
  return put('dues', extraDue({ id, fundId, amount, todayIso: today }));
}
export const removeDue = (due) => remove('dues', due.id);

// Da parte reale per fondo (Progressi): Map fundId → centesimi.
export async function loadRealSaved(funds) {
  const [dues, txs] = await Promise.all([getAll('dues'), getAllByIndex('transactions', 'fundId', IDBKeyRange.lowerBound(''))]);
  return new Map(funds.map((f) => [f.id, realSaved(f, dues, txs)]));
}

// Libero accumulato di oggi (Progressi, «Metti da parte»).
export async function loadFree(today = todayIso()) {
  const [year, month] = today.split('-').map(Number);
  const plan = await planOf(year);
  const [dues, txs, funds, settings] = await Promise.all([getAll('dues'), getAll('transactions'), listFunds(), getPlanSettings(year)]);
  return yearFree({ year, month, startBalance: settings.startBalance || 0, funds, ...plan, dues, txs }).free;
}
