// Testi di E ora? (B5a): etichette delle schede, giorni, righe di «Più avanti» e di «N fatte». Funzioni pure.

import { MONTHS_LONG } from './planMath.js';
import { frequencyShort } from './itemText.js';

const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);

// '2027-03-18' → '18 marzo'; '2027-03-01' → '1 marzo'.
export function dayLabel(iso) {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_LONG[m - 1]}`;
}

// Quando, rispetto a oggi: 'oggi' · 'domani' · 'tra 3 giorni' · 'ieri' · '18 marzo'.
export function whenLabel(iso, todayIso) {
  const n = daysBetween(todayIso, iso);
  if (n === 0) return 'oggi';
  if (n === 1) return 'domani';
  if (n === -1) return 'ieri';
  if (n > 1 && n <= 7) return `tra ${n} giorni`;
  return dayLabel(iso);
}

export const kindWord = (due) => {
  if (due.sourceType !== 'fixed') return 'Versamento';
  return due.expectedAmount > 0 ? 'Entrata' : 'Scadenza';
};

// Tasto della spunta: Pagata (uscite) · Arrivato (entrate) · Fatto (versamenti).
export const doneVerb = (due) => {
  if (due.sourceType !== 'fixed') return 'Fatto';
  return due.expectedAmount > 0 ? 'Arrivato' : 'Pagata';
};

// Testo del messaggio dopo la spunta: «Luce pagata» · «Stipendio arrivato» · «Vacanze: versamento fatto».
export function doneToast(due, name) {
  if (due.sourceType !== 'fixed') return `${name}: versamento fatto`;
  return `${name} ${due.expectedAmount > 0 ? 'arrivato' : 'pagata'}`;
}

// Riga in alto della scheda: 'Scaduta · 10 marzo' · 'Entrata · oggi' · 'Versamento · oggi, con lo stipendio'.
export function cardKind(due, todayIso, { withSalary = false } = {}) {
  if (due.dueDate < todayIso) return `Scaduta · ${dayLabel(due.dueDate)}`;
  const when = whenLabel(due.dueDate, todayIso);
  return `${kindWord(due)} · ${when}${withSalary && due.sourceType === 'fund' ? ', con lo stipendio' : ''}`;
}

// Riga sotto: frequenza della voce, o cosa è il fondo. source = voce fissa o fondo (può mancare).
export function cardSub(due, source) {
  if (due.sourceType === 'fixed') {
    if (due.expectedAmount > 0) return 'Importo da correggere se diverso';
    const f = source ? frequencyShort(source.frequency) : '';
    return f ? f[0].toUpperCase() + f.slice(1) : '';
  }
  if (source?.kind === 'cushion') return 'Per gli imprevisti';
  if (source?.targetDate) {
    const [y, m] = source.targetDate.split('-').map(Number);
    return `Obiettivo · ${MONTHS_LONG[m - 1]} ${y}`;
  }
  return 'Obiettivo';
}

// Riga di «N fatte»: stato e sotto. paid: 'Pagata' + '5 mar · previsti 70 €' se diverso.
export function doneState(due) {
  if (due.status === 'skipped') return due.sourceType === 'fixed' && due.expectedAmount < 0 ? 'Saltata' : 'Saltato';
  if (due.sourceType === 'extra') return 'Messo da parte';
  return doneVerb(due);
}
