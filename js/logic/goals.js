// Cuscinetto e obiettivi: salvataggio negli archivi funds (la scheda) e fundPlans (quote per anno).
// I calcoli stanno in goalMath.js; qui solo lettura e scrittura.

import { getAll, getAllByIndex, write, newId } from '../db/db.js';
import { goalPlans, archivePlans, rewritePlans, setPlanMonth, firstQuotaMonth, monthIndex, fromIndex } from './goalMath.js';

// Oggi come { year, month, day }.
export function today(d = new Date()) {
  return { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() };
}

// Scadenza: salvata come 'aaaa-mm', usata come mese assoluto.
export const deadlineKey = (i) => { const { year, month } = fromIndex(i); return `${year}-${String(month).padStart(2, '0')}`; };
export function deadlineIndex(fund) {
  if (!fund?.targetDate) return null;
  const [y, m] = fund.targetDate.split('-').map(Number);
  return monthIndex(y, m);
}

export async function listFunds({ includeArchived = false } = {}) {
  const all = await getAll('funds');
  return all
    .filter((f) => includeArchived || !f.archived)
    .sort((a, b) => (a.kind === 'cushion' ? -1 : 0) - (b.kind === 'cushion' ? -1 : 0) || (a.createdAt || '').localeCompare(b.createdAt || ''));
}

export async function getCushion() {
  return (await listFunds()).find((f) => f.kind === 'cushion') || null;
}

// Quote di tutti gli anni di un obiettivo, in ordine di anno.
export async function plansOf(fundId) {
  return (await getAll('fundPlans')).filter((p) => p.fundId === fundId).sort((a, b) => a.year - b.year);
}

// Quote di un anno, solo di cuscinetto e obiettivi attivi.
export async function listFundPlans(year) {
  const [plans, funds] = await Promise.all([getAllByIndex('fundPlans', 'year', year), listFunds()]);
  const active = new Set(funds.map((f) => f.id));
  return plans.filter((p) => active.has(p.fundId));
}

// Salva la scheda e le sue quote in un'unica scrittura.
async function saveWithPlans(fund, plans, drop = []) {
  await write(['funds', 'fundPlans'], (tx) => {
    tx.put('funds', fund);
    plans.forEach((p) => tx.put('fundPlans', p));
    drop.forEach((p) => tx.remove('fundPlans', p.id));
  });
  return fund;
}

const planRows = (fundId, rows, existing = []) => rows.map((r) => {
  const old = existing.find((p) => p.year === r.year);
  return { id: old?.id || newId(), fundId, year: r.year, months: r.months };
});

// Cuscinetto: uno solo. pct = percentuale scelta; quota = euro al mese (centesimi); startAmount = già da parte.
export async function createCushion({ pct, quota, startAmount = 0, now = today() }) {
  if (await getCushion()) throw new Error('Il cuscinetto esiste già');
  const fund = {
    id: newId(), name: 'Cuscinetto', kind: 'cushion', quotaPct: pct,
    startAmount: Math.max(0, startAmount || 0), archived: false, createdAt: new Date().toISOString(),
  };
  const rows = goalPlans({ start: firstQuotaMonth(now), quota });
  return saveWithPlans(fund, planRows(fund.id, rows));
}

// Obiettivo secondario. target null = «nessuna cifra»; deadline = mese assoluto o null.
export async function createGoal({ name, goalType = 'saving', target = null, startAmount = 0, deadline = null, quota, now = today() }) {
  if (!name?.trim()) throw new Error('Il nome è obbligatorio');
  if (target != null && target <= 0) throw new Error('Obiettivo: inserisci una cifra');
  const fund = {
    id: newId(), name: name.trim(), kind: 'goal', goalType,
    targetAmount: target, targetDate: target != null && deadline != null ? deadlineKey(deadline) : null,
    startAmount: Math.max(0, startAmount || 0), archived: false, createdAt: new Date().toISOString(),
  };
  const rows = goalPlans({ start: firstQuotaMonth(now), deadline: deadlineIndex(fund), quota });
  return saveWithPlans(fund, planRows(fund.id, rows));
}

const withIds = (fundId, rows) => rows.map((r) => (r.id ? r : { id: newId(), fundId, ...r }));

// Nuova quota dal primo mese delle quote (fino alla scadenza, o a dicembre se non c'è). I mesi prima restano.
export async function changeQuota(fund, quota, { pct, now = today() } = {}) {
  const { keep, drop } = rewritePlans(await plansOf(fund.id), { from: firstQuotaMonth(now), deadline: deadlineIndex(fund), quota });
  const updated = pct == null ? fund : { ...fund, quotaPct: pct };
  return saveWithPlans(updated, withIds(fund.id, keep), drop);
}

// Modifica di un obiettivo: scheda e quote riscritte dal primo mese delle quote (con la nuova scadenza).
export async function updateGoal(fund, { name, goalType, target = null, startAmount = 0, deadline = null, quota, now = today() }) {
  if (!name?.trim()) throw new Error('Il nome è obbligatorio');
  const updated = {
    ...fund, name: name.trim(), goalType, targetAmount: target,
    targetDate: target != null && deadline != null ? deadlineKey(deadline) : null, startAmount: Math.max(0, startAmount || 0),
  };
  const { keep, drop } = rewritePlans(await plansOf(fund.id), { from: firstQuotaMonth(now), deadline: deadlineIndex(updated), quota });
  return saveWithPlans(updated, withIds(fund.id, keep), drop);
}

// Quota di un solo mese (i = mese assoluto).
export async function setMonthQuota(fund, i, cents) {
  const { keep, drop } = setPlanMonth(await plansOf(fund.id), i, cents);
  return saveWithPlans(fund, withIds(fund.id, keep), drop);
}

// Archivia: sparisce da Progressi; quote tolte dal primo mese delle quote in poi, quelle prima restano.
export async function archiveFund(fund, now = today()) {
  const { keep, drop } = archivePlans(await plansOf(fund.id), now);
  return saveWithPlans({ ...fund, archived: true }, keep, drop);
}

export async function restoreFund(fund) {
  return saveWithPlans({ ...fund, archived: false }, []);
}

// Nuovo anno: cuscinetto e obiettivi senza scadenza proseguono con la quota di dicembre.
// Chi ha una scadenza ha già le sue righe fino all'ultimo anno.
export async function copyFundPlans(fromYear, toYear) {
  const funds = (await listFunds()).filter((f) => !f.targetDate);
  const [from, to] = await Promise.all([getAllByIndex('fundPlans', 'year', fromYear), getAllByIndex('fundPlans', 'year', toYear)]);
  const rows = [];
  for (const f of funds) {
    const dec = from.find((p) => p.fundId === f.id)?.months[11] || 0;
    if (dec && !to.some((p) => p.fundId === f.id)) rows.push({ id: newId(), fundId: f.id, year: toYear, months: new Array(12).fill(dec) });
  }
  if (rows.length) await write(['fundPlans'], (tx) => rows.forEach((r) => tx.put('fundPlans', r)));
  return rows.length;
}
