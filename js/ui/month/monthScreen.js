// Mese (tavole 2 e 3 U2b): si apre sempre qui. Mese in corso: da decidere (avanzo, entrate in più), Libero del mese
// con spese variabili e sforamento, Scadenze, Movimenti del mese. Mese passato (#/mese/aaaa-mm): sola lettura,
// avanzo e sua divisione, scadenze in una riga, movimenti (correggibili da Movimenti).

import { esc, formatMoney } from '../components/dom.js';
import { showToast } from '../components/toast.js';
import { setPageTitle, setTitleAction } from '../components/pageHead.js';
import { ICONS } from '../components/icons.js';
import { loadMonth, moveOverrun } from '../../logic/month.js';
import { varBar, nextPeriod } from '../../logic/monthMath.js';
import { monthTitle, monthWord, toMonth, toNextMonth, askTitle, addsLine, carryLine, duesLine } from '../../logic/monthText.js';
import { categoryLabel } from '../../themes/themes.js';
import { renderDues } from './dueSection.js';
import { openAsk } from './askSheet.js';
import { moveRow, bindMoves } from './moveRows.js';

const prevPeriod = (p) => { const [y, m] = p.split('-').map(Number); return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`; };
const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);

function monthSwitch(ctx) {
  const box = document.createElement('div');
  box.className = 'year-switch';
  const prev = prevPeriod(ctx.shown);
  const next = nextPeriod(ctx.shown);
  box.innerHTML = `
    ${ctx.shown <= ctx.start ? `<button type="button" class="icon-btn" disabled aria-label="Mese prima"><span class="flip">${ICONS.chevron}</span></button>`
    : `<a class="icon-btn" href="#/mese/${prev}" aria-label="Mese prima: ${esc(monthWord(prev, { year: true }))}"><span class="flip">${ICONS.chevron}</span></a>`}
    ${ctx.current ? `<button type="button" class="icon-btn" disabled aria-label="Mese dopo">${ICONS.chevron}</button>`
    : `<a class="icon-btn" href="#/mese${next === ctx.period ? '' : `/${next}`}" aria-label="Mese dopo: ${esc(monthWord(next, { year: true }))}">${ICONS.chevron}</a>`}`;
  return box;
}

function askCard(ask, k) {
  return `
    <div class="todo month-ask">
      <span class="todo-kind">Da decidere</span>
      <span class="month-ask-title">${esc(askTitle(ask, formatMoney))}</span>
      <button type="button" class="btn month-ask-btn" data-ask="${k}">Decidi dove va</button>
    </div>`;
}

function varRow(m) {
  const bar = varBar(m.varSpent, m.varBudget);
  return `
    <a class="month-var" href="#/piano-variabili/mese" aria-label="Spese variabili: apri il dettaglio in Anno">
      <span class="month-var-row"><strong>Spese variabili</strong>
        <span><b class="${bar.over ? 'bad' : ''}">${formatMoney(Math.max(0, m.varSpent))}</b> <span class="muted">di ${formatMoney(m.varBudget)} ›</span></span></span>
      <span class="progress-bar progress-bar--thin"><span style="width:${bar.pct}%" class="${bar.over ? 'is-bad' : ''}"></span></span>
    </a>`;
}

function overrunBox(ctx) {
  const m = ctx.month;
  if (!(m.overrun > 0) || !ctx.current) return '';
  if (m.overrunMoved) {
    return `<div class="month-over"><span class="month-over-row"><strong>Spese variabili oltre di ${formatMoney(m.overrun)}</strong>
      <span class="muted small">spostati ${esc(toNextMonth(ctx.shown))}</span></span>
      <button type="button" class="btn btn--ghost" data-overrun="0">Tieni ${esc(toMonth(ctx.shown))}</button></div>`;
  }
  return `<div class="month-over"><span class="month-over-row"><strong class="bad">Spese variabili oltre di ${formatMoney(m.overrun)}</strong>
    <span class="muted small">tolti dal libero</span></span>
    <button type="button" class="btn btn--ghost month-over-btn" data-overrun="1">Sposta ${esc(toNextMonth(ctx.shown))}</button></div>`;
}

function freeCard(ctx) {
  const m = ctx.month;
  if (!ctx.current) {
    return `<div class="panel panel--pad month-free">
      <span class="month-label">Libero del mese</span>
      <span class="month-free-line"><span class="month-free-value${m.free < 0 ? ' bad' : ''}">${formatMoney(m.free)}</span>
        <span class="muted">${m.free < 0 ? 'oltre il libero' : 'non spesi'} di ${formatMoney(m.budgetFree)}</span></span>
      ${varRow(m)}</div>`;
  }
  const extra = [addsLine(m.addsIn, ctx.addSources, formatMoney), carryLine(m.carryIn, prevPeriod(ctx.shown), formatMoney)].filter(Boolean);
  return `<div class="panel panel--pad month-free">
    <span class="month-label">Libero del mese</span>
    <span class="month-free-line"><span class="month-free-value${m.free < 0 ? ' bad' : ''}">${formatMoney(m.free)}</span>
      <span class="muted">di ${formatMoney(m.budgetFree)}</span></span>
    <span class="progress-bar progress-bar--big"><span style="width:${pct(m.free, m.budgetFree)}%"></span></span>
    ${extra.map((t) => `<span class="muted small">${esc(t)}</span>`).join('')}
    <span class="muted small">Restano ${ctx.day.days} ${ctx.day.days === 1 ? 'giorno' : 'giorni'} · circa ${formatMoney(ctx.day.perDay)} al giorno</span>
    ${varRow(m)}
    ${overrunBox(ctx)}</div>`;
}

function pastSurplus(ctx) {
  const m = ctx.month;
  const name = monthTitle(ctx.shown, ctx.period);
  if (m.pending) {
    const k = ctx.asks.findIndex((a) => a.kind === 'month' && a.period === ctx.shown);
    return askCard(ctx.asks[k], k);
  }
  const d = m.decided;
  if (!d) return m.carryOut > 0 ? `<div class="panel panel--pad"><strong>${esc(name)} è finito oltre il libero</strong>
    <p class="muted small">${formatMoney(m.carryOut)} tolti dal libero di ${esc(monthWord(nextPeriod(ctx.shown)))}</p></div>` : '';
  const fund = ctx.funds.find((f) => f.id === d.fundId) || ctx.sources.get(d.fundId);
  return `<div class="panel"><div class="item"><span class="item-body"><span class="item-title">${esc(name)} ti ha lasciato ${formatMoney(d.amount)}</span></span></div>
    ${d.toFree ? `<div class="item"><span class="item-body"><span class="item-sub">Al libero di ${esc(monthWord(d.decidedPeriod))}</span></span><span class="item-amount">${formatMoney(d.toFree)}</span></div>` : ''}
    ${d.toSave ? `<div class="item"><span class="item-body"><span class="item-sub">${fund?.kind === 'cushion' ? 'Al cuscinetto' : `A ${esc(fund?.name || 'da parte')}`}</span></span><span class="item-amount">${formatMoney(d.toSave)}</span></div>` : ''}</div>`;
}

function movesHtml(ctx) {
  const last = ctx.moves.slice(0, 3);
  const all = `#/movimenti${ctx.current ? '' : `/${ctx.shown}`}`;
  return `
    <div class="section-row"><h2 class="section-title">Movimenti del mese</h2>${ctx.moves.length ? `<a class="btn btn--text" href="${all}">Tutti ›</a>` : '<span></span>'}</div>
    ${last.length ? `<div class="panel">${last.map((t) => moveRow(t, ctx, { short: true })).join('')}</div>`
    : '<div class="panel panel--pad"><p class="muted">Nessuna spesa registrata. Usa il + per aggiungerne una.</p></div>'}`;
}

export async function renderMonth(el, arg = '') {
  const ctx = await loadMonth(/^\d{4}-\d{2}$/.test(arg) ? arg : null);
  const refresh = async () => { const y = window.scrollY; el.innerHTML = ''; await renderMonth(el, arg); window.scrollTo(0, y); };
  setPageTitle(monthTitle(ctx.shown, ctx.period));
  setTitleAction(monthSwitch(ctx));
  ctx.catLabel = (id) => { const c = ctx.catById.get(id); return c ? categoryLabel(c) : 'Senza categoria'; };

  if (ctx.current) {
    el.insertAdjacentHTML('beforeend', `${ctx.asks.map(askCard).join('')}${freeCard(ctx)}`);
    renderDues(el, ctx, refresh);
  } else {
    const dues = ctx.dues.filter((d) => d.period === ctx.shown && d.sourceType !== 'extra');
    el.insertAdjacentHTML('beforeend', `
      <p class="muted small month-ro">chiuso · sola lettura</p>
      ${freeCard(ctx)}${pastSurplus(ctx)}
      <div class="panel"><a class="item" href="#/fatte/${ctx.shown}"><span class="item-body"><span class="item-title">Scadenze</span>
        <span class="item-sub">${dues.length ? esc(duesLine(dues)) : 'Nessuna scadenza segnata'}</span></span><span class="muted">Vedi ›</span></a></div>`);
  }
  el.insertAdjacentHTML('beforeend', movesHtml(ctx));

  el.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => openAsk({ ask: ctx.asks[Number(b.dataset.ask)], ctx, onDone: refresh })));
  el.querySelector('[data-overrun]')?.addEventListener('click', async (e) => {
    const moved = e.currentTarget.dataset.overrun === '1';
    const undo = await moveOverrun(ctx.shown, moved);
    showToast({ text: moved ? `Sforamento spostato ${toNextMonth(ctx.shown)}` : 'Sforamento tolto dal libero di questo mese', onAction: async () => { await undo(); await refresh(); } });
    await refresh();
  });
  bindMoves(el, ctx, refresh);
}

