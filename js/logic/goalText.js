// Testi di cuscinetto e obiettivi (cuscinetto e obiettivi): funzioni pure, testate. Importi in centesimi.

import { formatMoney } from '../ui/components/dom.js';
import { CUSHION_PCTS, cushionQuota, monthLabel, monthIndex, monthsBetween, arrivalMonth } from './goalMath.js';

// «a luglio» ma «ad agosto».
export const toMonth = (i) => { const l = monthLabel(i); return `${/^[aeiou]/.test(l) ? 'ad' : 'a'} ${l}`; };

export const STAGE_NAMES = ['Partenza', '1 mese di spese', '3 mesi di spese'];

const PCT_WORDS = { 50: 'metà', 60: 'il 60%', 75: 'tre quarti', 100: 'tutto' };
export const pctWords = (pct) => PCT_WORDS[pct] || `il ${pct}%`;

// Riga sotto la proposta: «metà di quello che ti avanza · libero mensile 420 € → 210 €».
export function proposalSub(pct, freeMonth) {
  return `${pctWords(pct)} di quello che ti avanza · libero mensile ${formatMoney(freeMonth)} → ${formatMoney(cushionQuota(freeMonth, pct))}`;
}

// Scelte di «Voglio mettere di più»: al mese, in un anno, libero che resta (bad se a zero o sotto).
export function cushionChoices(freeMonth) {
  return CUSHION_PCTS.map((pct) => {
    const month = cushionQuota(freeMonth, pct);
    const left = freeMonth - month;
    return {
      pct,
      title: `${pct}%`,
      month: `${formatMoney(month)} al mese`,
      year: `${formatMoney(month * 12)} in un anno`,
      left: `${formatMoney(left)}/mese`,
      bad: left <= 0,
    };
  });
}

// Pannello «Su cosa si basa?»: 4 righe [titolo, testo].
export function basisRows(monthSpend, pct, freeMonth) {
  return [
    ['Le tue spese', `Fisse + variabili del Piano: ${formatMoney(monthSpend)} al mese. Le tappe sono 1.000 €, poi 1 mese e 3 mesi di spese.`],
    ['Quanto metti', `${pctWords(pct)[0].toUpperCase()}${pctWords(pct).slice(1)} di quello che ti avanza ogni mese: ${formatMoney(cushionQuota(freeMonth, pct))}.${pct < 100 ? ' Puoi mettere di più.' : ''}`],
    ['Solo imprevisti', 'Vacanze, auto e regali vanno negli obiettivi secondari.'],
    ['Se lo usi', 'Torna da riempire, con la stessa quota.'],
  ];
}

// Stato di un obiettivo (da goalStatus) → { text, tone: good | mid | bad | muted }.
export function statusText(s) {
  switch (s.kind) {
    case 'done': return { text: 'Raggiunto', tone: 'good' };
    case 'onTrack': return { text: 'In linea', tone: 'good' };
    case 'behind': return { text: `Servono ${formatMoney(s.needed)} al mese`, tone: 'mid' };
    case 'late': return { text: `Scadenza passata · mancano ${formatMoney(s.missing)}`, tone: 'bad' };
    case 'arrive': return { text: `Con ${formatMoney(s.quota)} al mese arrivi ${toMonth(s.month)}`, tone: 'muted' };
    case 'stopped': return { text: 'Nessuna quota nel Piano', tone: 'mid' };
    default: return { text: `Da parte ${formatMoney(s.saved)}`, tone: 'muted' };
  }
}

// Dettaglio obiettivo: riga sotto la barra e frase sotto lo stato.
// s = goalStatus(...); deadline = mese assoluto o null; from = primo mese con quota (nextQuotaMonth) o null.
export function goalDetailText(s, { deadline = null, from = null, now }) {
  const cur = monthIndex(now.year, now.month);
  const left = deadline != null && deadline >= cur ? monthsBetween(cur, deadline) : 0;
  const missing = s.missing > 0 ? `Mancano ${formatMoney(s.missing)}${left ? ` · ${left} ${left === 1 ? 'mese' : 'mesi'}` : ''}` : '';
  const arr = s.quota > 0 && s.missing > 0 && from != null ? arrivalMonth(s.missing, s.quota, from) : null;
  let line = '';
  if (s.kind === 'onTrack' && arr != null) line = `Con ${formatMoney(s.quota)} al mese ci arrivi ${toMonth(arr)}.`;
  else if (s.kind === 'behind') line = arr != null
    ? `Con ${formatMoney(s.quota)} al mese arrivi ${toMonth(arr)}: per la scadenza servono ${formatMoney(s.needed)} al mese.`
    : `Per la scadenza servono ${formatMoney(s.needed)} al mese: tocca un mese o Modifica.`;
  else if (s.kind === 'stopped') line = 'Nessuna quota nel Piano: rimettila con Modifica, al passo «al mese».';
  else if (s.kind === 'late') line = 'Puoi spostare la scadenza con Modifica.';
  else if (s.kind === 'open') line = s.quota ? `${formatMoney(s.quota)} al mese, senza una cifra da raggiungere.` : '';
  return { missing, line };
}

export const CURRENT_MONTH_LOCKED = 'Dal 16 la quota di questo mese non si cambia più: cambia quella dei mesi dopo.';
