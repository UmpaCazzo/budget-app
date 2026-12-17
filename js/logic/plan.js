// Piano annuale: anno attivo, impostazioni del piano, voci fisse, budget variabili, copia anno.

import { getAll, getAllByIndex, put, write, getSetting, setSetting, newId } from '../db/db.js';
import { computePlan } from './planMath.js';
import { copyFundPlans, listFunds } from './goals.js';
import { planSavings } from './goalMath.js';
import { effectiveStart } from './yearMath.js';

export async function getActiveYear() {
  return getSetting('activeYear', new Date().getFullYear());
}

export const setActiveYear = (year) => setSetting('activeYear', year);

// Impostazioni per anno: startBalance = saldo al 1° gennaio, scritto a mano (DECISIONI § B5); null = non scritto.
// Fino a B5 poteva essere null (= dai conti): la prima volta si copia il valore calcolato dai vecchi conti,
// una sola volta per tutta l'app; dopo, null vale 0.
export async function getPlanSettings(year) {
  const settings = { startBalance: null, ...(await getSetting(`plan.${year}`, {})) };
  if (settings.startBalance == null && !(await getSetting('startFromAccountsCopied', false))) {
    settings.startBalance = await balanceAtYearStart(year);
    await setSetting(`plan.${year}`, settings);
    await setSetting('startFromAccountsCopied', true);
  }
  return settings;
}

export async function savePlanSettings(year, settings) {
  await setSetting(`plan.${year}`, settings);
}

// Saldo dei vecchi conti attivi al 1° gennaio (solo per la copia sopra): saldo iniziale + movimenti prima dell'anno.
async function balanceAtYearStart(year) {
  const accounts = (await getAll('accounts')).filter((a) => !a.archived);
  const before = `${year}-01-01`;
  let total = 0;
  for (const a of accounts) {
    const range = IDBKeyRange.bound([a.id, ''], [a.id, before], false, true);
    const txs = await getAllByIndex('transactions', 'accountDate', range);
    total += (a.openingBalance || 0) + txs.filter((t) => t.date >= (a.openingDate || '')).reduce((s, t) => s + (t.amount || 0), 0);
  }
  return total;
}

// ---- Voci fisse (anche entrate) ----

export async function listFixedItems(year, { includeArchived = false } = {}) {
  const items = await getAllByIndex('fixedItems', 'year', year);
  return items
    .filter((i) => includeArchived || !i.archived)
    .sort((a, b) => (a.startMonth - b.startMonth) || a.name.localeCompare(b.name));
}

// amount arriva positivo dal modulo: il segno dipende dal tipo di categoria.
export async function saveFixedItem(data, category) {
  if (!data.name) throw new Error('Il nome è obbligatorio');
  if (!category) throw new Error('Scegli una categoria');
  if (!data.amount) throw new Error('Importo: inserisci un valore');
  const dueDay = Number(data.dueDay) || 1;
  if (dueDay < 1 || dueDay > 31) throw new Error('Giorno di scadenza: da 1 a 31');
  if (data.frequency === 'custom' && !(data.months || []).length) throw new Error('Mesi delle rate: spunta almeno un mese');
  const abs = Math.abs(data.amount);
  return put('fixedItems', {
    archived: false,
    ...data,
    amount: category.type === 'income' ? abs : -abs,
    startMonth: Number(data.startMonth) || 1,
    dueDay,
  });
}

export const setFixedItemArchived = (item, archived) => put('fixedItems', { ...item, archived });

// ---- Budget variabili (importi positivi = spesa prevista) ----

export async function listVariableBudgets(year) {
  return getAllByIndex('variableBudgets', 'year', year);
}

export async function saveVariableBudget(year, categoryId, months, existing) {
  const clean = months.map((v) => Math.max(0, Math.round(v || 0)));
  return put('variableBudgets', { ...(existing || {}), year, categoryId, months: clean });
}

// ---- Calcolo completo per la schermata ----

// Quote di cuscinetto e obiettivi per il Piano: riga Risparmio dell'anno (anche archiviati: i mesi passati
// restano) e già da parte al 1° gennaio e nell'anno (solo attivi: già da parte iniziale + quote).
async function loadSavings(year) {
  const [funds, plans] = await Promise.all([listFunds(), getAll('fundPlans')]);
  return { funds, ...planSavings({ funds, plans, year }) };
}

// startInfo: saldo al 1° gennaio usato nei calcoli (yearMath.effectiveStart): scritto, oppure il 31/12 previsto
// dell'anno prima (≈), mai sotto il già da parte. depth limita la catena degli anni prima.
export async function loadPlan(year, depth = 0) {
  const [items, budgets, categories, settings, saved] = await Promise.all([
    listFixedItems(year), listVariableBudgets(year), getAll('categories'), getPlanSettings(year), loadSavings(year),
  ]);
  const written = settings.startBalance ?? null;
  const prevEnd = written == null && depth < 3 && (await hasPlan(year - 1)) ? (await loadPlan(year - 1, depth + 1)).calc.balance[11] : null;
  const startInfo = effectiveStart({ written, prevEnd, setAsideStart: saved.setAsideStart });
  const startBalance = startInfo.amount;
  const active = categories.filter((c) => !c.archived);
  const usable = new Set(active.map((c) => c.id));
  const calc = computePlan({
    items: items.filter((i) => usable.has(i.categoryId)),
    budgets: budgets.filter((b) => usable.has(b.categoryId)),
    categories, startBalance, savings: saved.savings, setAsideStart: saved.setAsideStart, asideSavings: saved.asideSavings,
  });
  return { year, items, budgets, categories, settings, startBalance, startInfo, setAsideStart: saved.setAsideStart, funds: saved.funds, calc };
}

// ---- Nuovo anno: copia voci fisse, budget variabili e quote di cuscinetto e obiettivi senza scadenza
// (il saldo al 1° gennaio si scrive a mano) ----

export async function hasPlan(year) {
  const [items, budgets] = await Promise.all([listFixedItems(year), listVariableBudgets(year)]);
  return items.length + budgets.length > 0;
}

export async function copyPlan(fromYear, toYear) {
  if (await hasPlan(toYear)) throw new Error(`Il piano ${toYear} contiene già delle voci`);
  const items = await listFixedItems(fromYear);
  const budgets = await listVariableBudgets(fromYear);
  await write(['fixedItems', 'variableBudgets'], (tx) => {
    items.forEach((i) => tx.put('fixedItems', { ...i, id: newId(), year: toYear }));
    budgets.forEach((b) => tx.put('variableBudgets', { ...b, id: newId(), year: toYear }));
  });
  await copyFundPlans(fromYear, toYear);
}
