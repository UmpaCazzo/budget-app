// Testi della pagina Anno e delle pagine dei 12 mesi (U3b). money = formatMoney (passata da chi chiama).

import { MONTHS_LONG } from './planMath.js';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Frase della scheda e della testa della pagina dei 12 mesi. kind: income | fixed | variable; s = partSummary.
export function partSentence(kind, s, money) {
  if (!s.tracked) return `Previsti ${money(s.yearPlanned)} nell'anno`;
  if (kind === 'income') return `Arrivati ${money(s.real)} dei ${money(s.planned)} previsti`;
  if (kind === 'fixed') return `Pagate ${money(s.real)} di ${money(s.planned)}${s.skipped ? ` · ${plural(s.skipped, 'saltata', 'saltate')}` : ''}`;
  return `Spesi ${money(s.real)} su ${money(s.planned)} previsti`;
}

// Riga sotto «Il piano, al mese» quando il libero mensile è sotto zero (difetto 11).
export function overLine(over, money) {
  if (!over) return '';
  if (over.kind === 'savings') return `Il risparmio supera di ${money(over.amount)} al mese quello che resta dopo le spese (${money(over.left)})`;
  return `Le spese superano le entrate di ${money(over.amount)} al mese`;
}

// Nota sotto il saldo al 1° gennaio, se non è scritto a mano o è stato alzato al già da parte.
export function startNote(info, year, money) {
  if (info.floored) return `Almeno il già da parte (${money(info.amount)}) · tocca per correggere`;
  if (info.estimated) return `≈ dal 31 dicembre ${year - 1} previsto · tocca per correggere`;
  return '';
}

// Riga del saldo previsto: «di cui da parte X € · liberi Y €».
export const balanceSplit = (b, money) => (b.aside ? `di cui da parte ${money(b.aside)} · liberi ${money(b.free)}` : '');

// Categoria oltre il previsto (solo segnalata).
export const overCategory = (row, totalOk, money) => `Oltre di ${money(row.spent - row.planned)}${totalOk ? ' · il totale delle variabili è nei limiti' : ''}`;

// «da gennaio» o «da dicembre» (primo mese seguito); range = trackedRange.
export const sinceWord = (range) => `da ${MONTHS_LONG[range.from]}`;
