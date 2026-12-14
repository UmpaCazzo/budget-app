// Testi di una voce fissa (spesa o entrata) per l'elenco e il riepilogo (tela U1d). Calcolo puro.
// Gli importi delle voci hanno il segno (spese negative): qui si mostrano sempre in positivo.

import { formatMoney } from '../ui/components/dom.js';
import { MONTHS, MONTHS_LONG, FREQUENCIES, occurrences, itemCost, customMonths, sum } from './planMath.js';

const EVERY = { bimonthly: 2, quarterly: 3, semiannual: 6 };
const monthName = (n) => MONTHS_LONG[Math.min(Math.max((Number(n) || 1) - 1, 0), 11)];
// "a marzo", "ad aprile".
export const toMonth = (name) => `${/^[aeiou]/.test(name) ? 'ad' : 'a'} ${name}`;
const money = (cents) => formatMoney(Math.abs(cents || 0));

// Elenco in italiano: "a, b e c".
export function joinAnd(list) {
  if (list.length <= 1) return list.join('');
  return `${list.slice(0, -1).join(', ')} e ${list[list.length - 1]}`;
}

// Frequenza in breve, per il promemoria sopra le domande: "ogni 2 mesi", "una volta l'anno"…
export function frequencyShort(f) {
  if (f === 'monthly') return 'ogni mese';
  if (EVERY[f]) return `ogni ${EVERY[f]} mesi`;
  if (f === 'annual') return "una volta l'anno";
  if (f === 'once') return 'solo una volta';
  if (f === 'custom') return 'mesi a scelta';
  return FREQUENCIES.find((x) => x.value === f)?.label || '';
}

// Riga sotto il nome: importo vero e quando. Stima: "≈" davanti.
// "750 € ogni mese · giorno 1" · "136 € ogni 2 mesi · da febbraio" · "240 € l'anno · maggio"
// "300 € una volta · 15 marzo" · "120 € · gen, apr, lug, ott"
export function itemReal(item) {
  const m = `${item.estimated ? '≈ ' : ''}${money(item.amount)}`;
  const f = item.frequency;
  if (f === 'monthly') return `${m} ogni mese · giorno ${item.dueDay || 1}`;
  if (EVERY[f]) return `${m} ogni ${EVERY[f]} mesi${(item.startMonth || 1) > 1 ? ` · da ${monthName(item.startMonth)}` : ''}`;
  if (f === 'annual') return `${m} l'anno · ${monthName(item.startMonth)}`;
  if (f === 'once') return `${m} una volta · ${item.dueDay || 1} ${monthName(item.startMonth)}`;
  if (f === 'custom') return `${m} · ${customMonths(item).map((k) => MONTHS[k - 1].toLowerCase()).join(', ')}`;
  return m;
}

// Mesi (0–11) in cui la voce si paga o arriva.
export const dueMonths = (item) => occurrences({ ...item, amount: 1 })
  .map((v, k) => (v ? k : -1)).filter((k) => k >= 0);

// Quota a destra della riga: { amount, note }. Spesa una tantum: "fino a marzo";
// entrata una tantum: "a marzo" (conta solo nel mese in cui arriva).
export function itemQuota(item) {
  const cost = itemCost(item);
  const amount = Math.max(0, ...cost.map(Math.abs));
  if (item.frequency !== 'once') return { amount, note: 'al mese' };
  const due = monthName(item.startMonth);
  return { amount, note: item.amount > 0 ? toMonth(due) : `fino a ${due}` };
}

// Riquadro del riepilogo: { label, value, line }.
export function itemWeight(item) {
  const income = item.amount > 0;
  const cost = itemCost(item);
  const year = Math.abs(sum(cost));
  const { amount } = itemQuota(item);
  const label = income ? 'Conta nel budget' : 'Pesa sul budget';
  const n = dueMonths(item).length;
  if (item.frequency === 'once') {
    if (income) return { label, value: money(amount), line: `Arriva ${toMonth(monthName(item.startMonth))}: si conta solo quando arriva.` };
    const months = cost.filter(Boolean).length;
    return {
      label, value: `${money(amount)} al mese`,
      line: months > 1
        ? `Li metti da parte per ${months} mesi, fino a ${monthName(item.startMonth)}: ${money(year)} in tutto.`
        : `Tutto ${toMonth(monthName(item.startMonth))}: ${money(year)}.`,
    };
  }
  if (item.frequency === 'monthly') return { label, value: `${money(amount)} al mese`, line: `${money(year)} nell'anno.` };
  const times = n === 1 ? 'una volta' : `${n} volte`;
  return {
    label, value: `${money(amount)} al mese`,
    line: income
      ? `${money(year)} nell'anno, ricevuti ${times}: li conto divisi su 12 mesi.`
      : `Li metti da parte ogni mese: ${money(year)} nell'anno, pagati ${times}.`,
  };
}

// Totali dell'elenco: { perMonth, year, count } (sempre positivi).
export function listTotals(items) {
  const year = sum(items.map((i) => Math.abs(sum(itemCost(i)))));
  return { perMonth: Math.round(year / 12), year, count: items.length };
}
