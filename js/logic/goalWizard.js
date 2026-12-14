// Modulo «+ Obiettivo» (tela B4, ObPasso1–5): passi, bozza, errori, testi del passo 3 e 4 e del riepilogo.
// Calcolo puro. Importi in centesimi; mesi assoluti come in goalMath.js; now = { year, month, day }.

import { formatMoney } from '../ui/components/dom.js';
import { MONTHS, MONTHS_LONG } from './planMath.js';
import {
  monthIndex, fromIndex, monthLabel, firstQuotaMonth, monthsBetween, neededQuota, arrivalMonth, roundNice,
  quotaOptions, goalPlans, quotaAt, nextQuotaMonth,
} from './goalMath.js';

const cap = (s) => s.replace(/^./, (c) => c.toUpperCase());
const months = (n) => `${n} ${n === 1 ? 'mese' : 'mesi'}`;

export const GOAL_SUGGESTIONS = ['Vacanze', 'Auto nuova', 'Casa', 'Studi', 'Regali'];
export const GOAL_TYPES = [{ value: 'saving', label: 'Risparmio' }, { value: 'investment', label: 'Investimento' }];
export const typeLabel = (t) => GOAL_TYPES.find((x) => x.value === t)?.label || 'Risparmio';
export const MAX_YEARS = 30;

// ---- Passi ----
// per cosa → quanto → entro quando (saltato con «Nessuna cifra») → al mese → riepilogo. Numerazione fissa «n di 5».
export const STEP_NUMBER = { what: 1, amount: 2, when: 3, quota: 4, summary: 5 };
export const STEP_TOTAL = 5;
export const goalSteps = (draft) => ['what', 'amount', ...(draft?.noTarget ? [] : ['when']), 'quota', 'summary'];
export const prevGoalStep = (draft, step) => { const s = goalSteps(draft); return s[s.indexOf(step) - 1] ?? null; };
export const nextGoalStep = (draft, step) => { const s = goalSteps(draft); return s[s.indexOf(step) + 1] ?? null; };

// ---- Bozza ----
export function emptyGoalDraft() {
  return { name: '', goalType: 'saving', target: null, startAmount: 0, noTarget: false, deadline: null, noDeadline: false, quota: null, custom: false, quotaKey: null };
}

// Cifra e scadenza che contano davvero (con «Nessuna cifra» niente scadenza).
export const goalTarget = (d) => (d.noTarget ? null : d.target);
export const goalDeadline = (d) => (d.noTarget || d.noDeadline ? null : d.deadline);
// Le scelte che decidono la quota: se cambiano, il passo 4 riparte dalla proposta.
export const quotaKey = (d) => JSON.stringify([goalTarget(d), d.startAmount || 0, goalDeadline(d)]);

// Bozza da un obiettivo salvato (Modifica). plans: le sue quote.
export function draftFromGoal(fund, plans, now) {
  const target = fund.targetAmount ?? null;
  let deadline = null;
  if (fund.targetDate) { const [y, m] = fund.targetDate.split('-').map(Number); deadline = monthIndex(y, m); }
  const d = {
    ...emptyGoalDraft(), name: fund.name, goalType: fund.goalType || 'saving', target, startAmount: fund.startAmount || 0,
    noTarget: target == null, deadline, noDeadline: target != null && deadline == null,
  };
  const from = nextQuotaMonth(plans, now) ?? firstQuotaMonth(now);
  d.quota = quotaAt(plans, from) || null;
  d.quotaKey = quotaKey(d);
  return d;
}

// Libero per questo obiettivo: libero mensile prima del risparmio − quote degli altri (cuscinetto e obiettivi)
// nel primo mese delle quote. others: [[righe]] di ogni altro obiettivo attivo.
export function freeForGoal(freeBefore, others, now) {
  const first = firstQuotaMonth(now);
  return freeBefore - others.reduce((s, plans) => s + quotaAt(plans, first), 0);
}

// ---- Errori ----
export function goalStepError(step, d, now) {
  if (step === 'what' && !d.name?.trim()) return 'Scrivi un nome, ad esempio Vacanze.';
  if (step === 'amount') {
    if (!(d.startAmount >= 0)) return 'Già da parte: scrivi una cifra, ad esempio 1.500.';
    if (d.noTarget) return '';
    if (!(d.target > 0)) return 'Scrivi quanto ti serve, ad esempio 8.000.';
    if (d.startAmount >= d.target) return 'Hai già tutta la cifra da parte: scrivi un obiettivo più alto.';
  }
  if (step === 'when' && !d.noDeadline) {
    const { first, last } = deadlineRange(now);
    if (d.deadline == null) return 'Scegli un mese o tocca Nessuna scadenza.';
    if (d.deadline < first || d.deadline > last) return `Scegli un mese da ${monthLabel(first)} a ${monthLabel(last)}.`;
  }
  if (step === 'quota' && !(d.quota > 0)) return 'Scrivi una cifra maggiore di zero.';
  return '';
}

// ---- Passo 3: entro quando ----
export const deadlineRange = (now) => ({ first: firstQuotaMonth(now), last: monthIndex(now.year + MAX_YEARS, 12) });
export const firstShownYear = (d, now) => (d.deadline != null ? fromIndex(d.deadline).year : Math.max(now.year + 1, fromIndex(firstQuotaMonth(now)).year));

// 12 caselle dell'anno: { i, label, disabled, on }.
export function monthCells(year, d, now) {
  const { first, last } = deadlineRange(now);
  return MONTHS.map((label, m) => {
    const i = monthIndex(year, m + 1);
    return { i, label, disabled: i < first || i > last, on: i === d.deadline && !d.noDeadline };
  });
}

export const startNote = (now) => `Prima quota: ${monthLabel(firstQuotaMonth(now))} (fino al 15 si parte da questo mese, dal 16 dal mese dopo)`;

// «Dicembre 2029: mancano 37 mesi, da dicembre 2026.»
export function deadlineNote(deadline, now) {
  const first = firstQuotaMonth(now);
  const n = monthsBetween(first, deadline);
  return `${cap(monthLabel(deadline))}: ${n === 1 ? 'manca' : 'mancano'} ${months(n)}, da ${monthLabel(first)}.`;
}

// ---- Passo 4: quanto al mese ----
const params = (d, now, free) => ({ target: goalTarget(d), startAmount: d.startAmount || 0, start: firstQuotaMonth(now), deadline: goalDeadline(d), free });

// Riquadro della quota che serve (solo con cifra e scadenza), o null.
export function neededBox(d, now, free) {
  const p = params(d, now, free);
  if (p.target == null || p.deadline == null) return null;
  const missing = Math.max(0, p.target - p.startAmount);
  const n = monthsBetween(p.start, p.deadline);
  const quota = neededQuota(missing, n);
  return {
    quota,
    title: `Per arrivare a ${formatMoney(p.target)} a ${monthLabel(p.deadline)}`,
    value: `${formatMoney(quota)} al mese`,
    sub: `${formatMoney(missing)} mancanti ÷ ${months(n)}, da ${monthLabel(p.start)}`,
    over: quota > free ? `Supera il tuo libero mensile di ${formatMoney(quota - free)}` : '',
  };
}

// Righe di una quota: quando arrivi, mesi prima/dopo, libero che resta.
export function quotaInfo(d, now, free, quota) {
  const p = params(d, now, free);
  const freeLeft = free - quota;
  const info = { quota, q: `${formatMoney(quota)}`, lib: `${formatMoney(freeLeft)}/mese`, bad: freeLeft < 0, when: '', delta: '' };
  if (p.target == null) {
    info.when = `${formatMoney(quota * 12)} in un anno`;
  } else {
    const arr = arrivalMonth(Math.max(0, p.target - p.startAmount), quota, p.start);
    info.when = arr == null ? '–' : cap(monthLabel(arr));
    if (p.deadline != null && arr != null) {
      const dl = arr - p.deadline;
      info.delta = dl === 0 ? 'in tempo' : dl < 0 ? `${months(-dl)} prima` : `${months(dl)} dopo`;
      info.late = dl > 0;
    }
  }
  if (quota > free) info.over = `Supera il tuo libero mensile di ${formatMoney(quota - free)}`;
  return info;
}

// Alternative sotto la quota che serve (o proposte 25/50/75% senza scadenza o senza cifra).
export function quotaChoices(d, now, free) {
  return quotaOptions(params(d, now, free)).filter((o) => !o.needed).map((o) => quotaInfo(d, now, free, o.quota));
}

// Quota scelta all'apertura: quella che serve, altrimenti la proposta più vicina al 50% del libero.
export function defaultQuota(d, now, free) {
  const box = neededBox(d, now, free);
  if (box) return box.quota || null;
  const opts = quotaChoices(d, now, free);
  if (!opts.length) return null;
  const half = roundNice(free / 2);
  return opts.reduce((best, o) => (Math.abs(o.quota - half) < Math.abs(best.quota - half) ? o : best)).quota;
}

// Entrando nel passo 4: se cifra, già da parte o scadenza sono cambiati, si riparte dalla proposta.
export function prepareQuota(d, now, free) {
  const key = quotaKey(d);
  if (d.quotaKey === key && d.quota > 0) return d;
  return { ...d, quota: defaultQuota(d, now, free), custom: false, quotaKey: key };
}

// ---- Riepilogo ----
export function summaryHero(d) {
  const target = goalTarget(d);
  const deadline = goalDeadline(d);
  const parts = [];
  if (d.startAmount > 0) parts.push(`${formatMoney(d.startAmount)} già da parte`);
  if (target != null) parts.push(deadline != null ? `entro ${monthLabel(deadline)}` : 'senza scadenza');
  else parts.push('senza cifra');
  return {
    label: `${d.name.trim()} · ${typeLabel(d.goalType).toLowerCase()}`,
    value: target != null ? formatMoney(target) : `${formatMoney(d.quota || 0)} al mese`,
    sub: parts.join(' · '),
  };
}

// Righe con «cambia»: [passo, etichetta, valore].
export function summaryRows(d, now) {
  const target = goalTarget(d);
  const deadline = goalDeadline(d);
  const already = d.startAmount > 0 ? ` · già ${formatMoney(d.startAmount)}` : '';
  return [
    ['what', 'Nome e tipo', `${d.name.trim()} · ${typeLabel(d.goalType).toLowerCase()}`],
    ['amount', 'Obiettivo', target != null ? `${formatMoney(target)}${already}` : `Nessuna cifra${already}`],
    ...(target != null ? [['when', 'Entro', deadline != null ? cap(monthLabel(deadline)) : 'Nessuna scadenza']] : []),
    ['quota', 'Al mese', `${formatMoney(d.quota || 0)} da ${monthLabel(firstQuotaMonth(now))}`],
  ];
}

// «nel 2026 (da dicembre), nel 2027 e nel 2028 (fino a marzo)»
function yearsText(rows) {
  const parts = rows.map(({ year, months: ms }) => {
    const on = ms.map((v, m) => (v ? m : -1)).filter((m) => m >= 0);
    const a = on[0];
    const b = on[on.length - 1];
    const range = a > 0 && b < 11 ? ` (da ${MONTHS_LONG[a]} a ${MONTHS_LONG[b]})` : a > 0 ? ` (da ${MONTHS_LONG[a]})` : b < 11 ? ` (fino a ${MONTHS_LONG[b]})` : '';
    return `nel ${year}${range}`;
  });
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} e ${parts[parts.length - 1]}` : parts[0] || '';
}

// Nota sotto il riepilogo di un obiettivo nuovo.
export function planNote(d, now) {
  const deadline = goalDeadline(d);
  const rows = goalPlans({ start: firstQuotaMonth(now), deadline, quota: d.quota || 0 });
  const tail = deadline == null ? '; ogni anno nuovo prosegue con la stessa quota' : '';
  return `Nel Piano compare la voce «${d.name.trim()}» nella riga Risparmio: ${formatMoney(d.quota || 0)} al mese ${yearsText(rows)}${tail}.`;
}

// Nota sotto il riepilogo di Modifica. edited: quote già cambiate a mano (handEdited).
export function editNote(d, now, edited) {
  return `Le quote da ${monthLabel(firstQuotaMonth(now))} diventano ${formatMoney(d.quota || 0)} al mese${edited ? '; le modifiche fatte a mano sui singoli mesi si perdono' : ''}.`;
}

export const archiveNote = (name, now) => `${name} sparisce da Progressi; le quote da ${monthLabel(firstQuotaMonth(now))} escono dal Piano. Le quote passate restano.`;
