// Calcoli puri di E ora? (B5a): scadenze del mese, gruppi delle schede, libero reale e accumulato, da parte reale.
// Niente database né HTML. Importi in centesimi con segno, come il denaro si muove: entrate +, uscite −,
// versamenti a cuscinetto e obiettivi − (escono dal libero). Date 'aaaa-mm-gg', periodo 'aaaa-mm'.
// Scadenza (archivio dues): { id, period, sourceType: 'fixed' | 'fund' | 'extra', sourceId, fundId?,
//   expectedAmount, dueDate, status: 'todo' | 'paid' | 'skipped', paidAmount?, paidDate? }.
// 'extra' = «Metti da parte»: versamento in più, già fatto (sourceId proprio, fundId = il fondo).

import { occurrences } from './planMath.js';

const pad = (n) => String(n).padStart(2, '0');
export const periodOf = (year, month) => `${year}-${pad(month)}`;
export const isoDate = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;
export const daysInMonth = (year, month) => new Date(Date.UTC(year, month, 0)).getUTCDate();
// Giorno di scadenza dentro il mese: il 31 a febbraio diventa il 28 (o 29).
export const dueDateIn = (year, month, day) => isoDate(year, month, Math.min(Math.max(Number(day) || 1, 1), daysInMonth(year, month)));
export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const fundOf = (due) => due.fundId ?? (due.sourceType === 'fund' ? due.sourceId : null);

// Giorno dei versamenti: quello dell'entrata mensile più grande del mese (lo stipendio); senza: il 1°.
export function salaryDay(items, month) {
  const incomes = items.filter((i) => i.frequency === 'monthly' && i.amount > 0 && occurrences(i)[month - 1]);
  if (!incomes.length) return 1;
  return incomes.reduce((a, b) => (b.amount > a.amount ? b : a)).dueDay || 1;
}

// Scadenze previste di un mese dal Piano. items: voci fisse attive dell'anno (entrate e uscite);
// plans: righe fundPlans dell'anno dei soli fondi attivi. Budget variabili no.
export function expectedDues({ items = [], plans = [], year, month }) {
  const period = periodOf(year, month);
  const out = [];
  for (const i of items) {
    const amount = occurrences(i)[month - 1];
    if (amount) out.push({ period, sourceType: 'fixed', sourceId: i.id, expectedAmount: amount, dueDate: dueDateIn(year, month, i.dueDay) });
  }
  const day = salaryDay(items, month);
  for (const p of plans) {
    const quota = p.months[month - 1] || 0;
    if (quota > 0) out.push({ period, sourceType: 'fund', sourceId: p.fundId, fundId: p.fundId, expectedAmount: -quota, dueDate: dueDateIn(year, month, day) });
  }
  return out;
}

// Allinea le scadenze salvate di un mese al Piano: le da fare seguono il Piano (importo e giorno; tolte se la
// voce non c'è più), le fatte e saltate restano come sono, i versamenti in più non si toccano.
// → { add: [nuove, senza id], update: [salvate cambiate], remove: [salvate da togliere] }
export function syncDues(saved, expected) {
  const planned = saved.filter((d) => d.sourceType !== 'extra');
  const byKey = new Map(planned.map((d) => [d.sourceId, d]));
  const want = new Set(expected.map((e) => e.sourceId));
  const add = [];
  const update = [];
  for (const e of expected) {
    const d = byKey.get(e.sourceId);
    if (!d) add.push({ ...e, status: 'todo' });
    else if (d.status === 'todo' && (d.expectedAmount !== e.expectedAmount || d.dueDate !== e.dueDate)) {
      update.push({ ...d, expectedAmount: e.expectedAmount, dueDate: e.dueDate });
    }
  }
  const remove = planned.filter((d) => d.status === 'todo' && !want.has(d.sourceId));
  return { add, update, remove };
}

// Ordine nello stesso giorno: entrate, uscite, versamenti; poi importo più grande.
const kindRank = (d) => (d.sourceType === 'fixed' ? (d.expectedAmount > 0 ? 0 : 1) : 2);
export const byDueOrder = (a, b) => a.dueDate.localeCompare(b.dueDate) || kindRank(a) - kindRank(b)
  || Math.abs(b.expectedAmount) - Math.abs(a.expectedAmount);

// Gruppi di E ora?. dues: da fare di tutti i mesi fino a oggi (le scadute dei mesi prima restano).
// → { overdue, today, week (prossimi 7 giorni), later (il resto), cards = overdue + today + week }
export function groupDues(dues, todayIso) {
  const todo = dues.filter((d) => d.status === 'todo').sort(byDueOrder);
  const weekEnd = addDays(todayIso, 7);
  const overdue = todo.filter((d) => d.dueDate < todayIso);
  const today = todo.filter((d) => d.dueDate === todayIso);
  const week = todo.filter((d) => d.dueDate > todayIso && d.dueDate <= weekEnd);
  const later = todo.filter((d) => d.dueDate > weekEnd);
  return { overdue, today, week, later, cards: [...overdue, ...today, ...week] };
}

// «N fatte»: fatte e saltate del mese, le ultime segnate per prime (i versamenti in più compresi).
export const doneDues = (dues, period) => dues
  .filter((d) => d.period === period && d.status !== 'todo')
  .sort((a, b) => (b.paidDate || b.dueDate).localeCompare(a.paidDate || a.dueDate));

// Effetto di una scadenza sul libero reale: fatta = importo segnato, saltata = 0,
// da fare = previsto per le voci fisse, 0 per i versamenti (contano solo quelli fatti).
export function dueEffect(d) {
  if (d.status === 'paid') return d.paidAmount ?? d.expectedAmount;
  if (d.status === 'skipped') return 0;
  return d.sourceType === 'fixed' ? d.expectedAmount : 0;
}

// Libero reale di un mese. items: voci fisse attive dell'anno; budgets: [{ months }] positivi;
// dues: scadenze del mese; txs: spese registrate del mese (movimenti).
// Voci senza scadenza nel mese (mesi prima dell'app) = previsto. Variabili: spese registrate senza fundId
// (l'uso di un fondo esce dal fondo, non dal libero); mese senza nessuna spesa registrata = budget previsto.
export function realMonthFree({ month, items = [], budgets = [], dues = [], txs = [] }) {
  const seen = new Set(dues.filter((d) => d.sourceType === 'fixed').map((d) => d.sourceId));
  let total = dues.reduce((s, d) => s + dueEffect(d), 0);
  for (const i of items) if (!seen.has(i.id)) total += occurrences(i)[month - 1] || 0;
  if (txs.length) total += txs.filter((t) => !t.fundId).reduce((s, t) => s + (t.amount || 0), 0);
  else total -= budgets.reduce((s, b) => s + (b.months?.[month - 1] || 0), 0);
  return total;
}

// Da parte reale di un fondo = già da parte + versamenti fatti − usi (spese con fundId, importi negativi).
export function realSaved(fund, dues = [], txs = [], { before = null } = {}) {
  const inTime = (date) => before == null || date < before;
  const paid = dues
    .filter((d) => d.status === 'paid' && fundOf(d) === fund.id && inTime(d.paidDate || d.dueDate))
    .reduce((s, d) => s - (d.paidAmount ?? d.expectedAmount), 0);
  const used = txs.filter((t) => t.fundId === fund.id && inTime(t.date)).reduce((s, t) => s + (t.amount || 0), 0);
  return (fund.startAmount || 0) + paid + used;
}

// Libero accumulato = saldo al 1° gennaio − già da parte al 1° gennaio + libero reale dei mesi finiti
// + versamenti in più del mese in corso (il libero scende subito). monthFree: libero reale dei mesi 1…(mese corrente − 1).
export function freeAccumulated({ startBalance = 0, setAsideStart = 0, monthFree = [], currentExtras = 0 }) {
  return startBalance - setAsideStart + monthFree.reduce((s, v) => s + v, 0) + currentExtras;
}

// Versamento in più («Metti da parte»): scadenza già fatta oggi.
export function extraDue({ id, fundId, amount, todayIso }) {
  if (!(amount > 0)) throw new Error('Importo: inserisci un valore');
  return {
    id, period: todayIso.slice(0, 7), sourceType: 'extra', sourceId: id, fundId,
    expectedAmount: -amount, dueDate: todayIso, status: 'paid', paidAmount: -amount, paidDate: todayIso,
  };
}

// Spunta: Pagata / Arrivato / Fatto. amount positivo dal pannello; il segno segue il previsto.
export function markPaid(due, amount, dateIso) {
  const sign = due.expectedAmount < 0 ? -1 : 1;
  return { ...due, status: 'paid', paidAmount: sign * Math.abs(amount ?? due.expectedAmount), paidDate: dateIso };
}
export const markSkipped = (due) => { const { paidAmount, paidDate, ...rest } = due; return { ...rest, status: 'skipped' }; };
export const markTodo = (due) => { const { paidAmount, paidDate, ...rest } = due; return { ...rest, status: 'todo' }; };

// Già da parte reale in una data (esclusa): somma dei fondi.
export const setAsideAt = (funds, dues, txs, before) => funds.reduce((s, f) => s + realSaved(f, dues, txs, { before }), 0);

// Libero accumulato dell'anno, da archivi già letti. items, budgets: del Piano dell'anno (voci usabili);
// funds: attivi; dues, txs: tutti. → { free, monthFree: [libero reale dei mesi finiti], extras }
export function yearFree({ year, month, startBalance = 0, funds = [], items = [], budgets = [], dues = [], txs = [] }) {
  const monthFree = [];
  for (let m = 1; m < month; m++) {
    const period = periodOf(year, m);
    monthFree.push(realMonthFree({
      month: m, items, budgets,
      dues: dues.filter((d) => d.period === period),
      txs: txs.filter((t) => t.date?.startsWith(period)),
    }));
  }
  const current = periodOf(year, month);
  const extras = dues.filter((d) => d.sourceType === 'extra' && d.period === current && d.status === 'paid')
    .reduce((s, d) => s + (d.paidAmount ?? d.expectedAmount), 0);
  const setAsideStart = setAsideAt(funds, dues, txs, `${year}-01-01`);
  return { free: freeAccumulated({ startBalance, setAsideStart, monthFree, currentExtras: extras }), monthFree, extras };
}

// «Fatte a marzo»: quante scadenze del mese sono segnate e quanto è uscito per le spese fisse.
export function monthDone(dues, period) {
  const mine = dues.filter((d) => d.period === period && d.sourceType !== 'extra');
  const out = mine.filter((d) => d.sourceType === 'fixed' && d.expectedAmount < 0);
  return {
    done: mine.filter((d) => d.status !== 'todo').length,
    total: mine.length,
    paidOut: -out.filter((d) => d.status === 'paid').reduce((s, d) => s + (d.paidAmount ?? d.expectedAmount), 0),
    plannedOut: -out.reduce((s, d) => s + d.expectedAmount, 0),
  };
}
