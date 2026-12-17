// Testi del Mese (U3a, tavole 2–4 e 8). Funzioni pure. Importi con formatMoney della UI: qui solo parole e mesi.

import { MONTHS_LONG } from './planMath.js';
import { nextPeriod } from './monthMath.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// 'aaaa-mm' → «marzo»; con year anche l'anno («marzo 2027»).
export function monthWord(period, { year = false } = {}) {
  const [y, m] = period.split('-').map(Number);
  return `${MONTHS_LONG[m - 1]}${year ? ` ${y}` : ''}`;
}
// Titolo del Mese: «Marzo», con l'anno se diverso da quello in corso.
export const monthTitle = (period, currentPeriod) => cap(monthWord(period, { year: period.slice(0, 4) !== currentPeriod.slice(0, 4) }));

// «ad aprile» / «a maggio»: preposizione davanti al mese (toNextMonth: al mese dopo).
export function toMonth(period) {
  const w = monthWord(period);
  return `${/^[aeiou]/.test(w) ? 'ad' : 'a'} ${w}`;
}
export const toNextMonth = (period) => toMonth(nextPeriod(period));

// Domanda: titolo e frase sotto. ask: { kind: 'month' | 'income', period, due? }; money(cents) dalla UI.
export function askTitle(ask, money) {
  return ask.kind === 'month' ? `${cap(monthWord(ask.period))} ti ha lasciato ${money(ask.amount)}` : `Sono arrivati ${money(ask.amount)} in più`;
}
export function askSub(ask, name, money) {
  if (ask.kind === 'month') return 'Dove li metti? Finché non decidi non contano.';
  const d = ask.due;
  return `${name} · previsti ${money(d.expectedAmount)}, arrivati ${money(d.paidAmount)}. Dove li metti?`;
}

// Riga sotto il libero: «di cui 60 € da febbraio» (solo avanzo del mese prima) o «di cui 60 € in più».
export function addsLine(adds, sources, money) {
  if (!(adds > 0)) return '';
  const onlyMonth = sources.length && sources.every((s) => s.kind === 'month');
  const from = onlyMonth && new Set(sources.map((s) => s.period)).size === 1 ? `da ${monthWord(sources[0].period)}` : 'in più';
  return `di cui ${money(adds)} ${from}`;
}

// Riga del riporto dal mese prima (sforamento spostato o libero finito sotto zero).
export const carryLine = (carry, prevPeriod, money) => (carry > 0 ? `tolti ${money(carry)} da ${monthWord(prevPeriod)}` : '');

// Mese passato: «11 pagate o arrivate · 1 saltata».
export function duesLine(dues) {
  const paid = dues.filter((d) => d.status === 'paid').length;
  const skipped = dues.filter((d) => d.status === 'skipped').length;
  const todo = dues.filter((d) => d.status === 'todo').length;
  const parts = [`${paid} ${paid === 1 ? 'pagata o arrivata' : 'pagate o arrivate'}`];
  if (skipped) parts.push(`${skipped} ${skipped === 1 ? 'saltata' : 'saltate'}`);
  if (todo) parts.push(`${todo} non ${todo === 1 ? 'segnata' : 'segnate'}`);
  return parts.join(' · ');
}

// Giorno di un movimento: «Oggi · 12 marzo», «Ieri · 11 marzo», «10 marzo».
export function dayHead(iso, todayIso, yesterdayIso) {
  const [, m, d] = iso.split('-').map(Number);
  const label = `${d} ${MONTHS_LONG[m - 1]}`;
  return iso === todayIso ? `Oggi · ${label}` : iso === yesterdayIso ? `Ieri · ${label}` : label;
}

// Riga sotto un movimento: categoria e segno («fuori piano» per le entrate, «imprevista» per le spese).
export const moveTag = (t) => (t.unplanned ? (t.amount > 0 ? 'fuori piano' : 'imprevista') : '');
