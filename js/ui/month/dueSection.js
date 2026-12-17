// Mese · Scadenze (tavola 2 U2b, da E ora? B5a3): schede a scorrimento (scadute, oggi, 7 giorni),
// «Più avanti», link a «N fatte». Solo nel mese in corso.

import { esc, formatMoney } from '../components/dom.js';
import { showToast } from '../components/toast.js';
import { dueName, payDue, skipDue, restoreDue } from '../../logic/dues.js';
import { cardKind, cardSub, dayLabel, doneVerb, doneToast } from '../../logic/dueText.js';
import { openDoneSheet, openLaterSheet } from './dueSheets.js';

const iconClass = (d) => (d.sourceType !== 'fixed' ? 'cat3' : d.expectedAmount > 0 ? 'cat1' : 'cat5');

function cardHtml(d, k, ctx, firstNow) {
  const late = d.dueDate < ctx.today;
  const cls = late ? 'todo todo--late' : k === firstNow ? 'todo' : 'todo todo--fund';
  const withSalary = d.sourceType === 'fund' && ctx.salaryDates.has(d.dueDate);
  return `
    <div class="${cls}" data-card="${esc(d.id)}">
      <span class="todo-kind">${esc(cardKind(d, ctx.today, { withSalary }))}</span>
      <span class="todo-main"><span>${esc(dueName(d, ctx.sources))}</span><span>${formatMoney(Math.abs(d.expectedAmount))}</span></span>
      <span class="todo-sub">${esc(cardSub(d, ctx.sources.get(d.fundId ?? d.sourceId)))}</span>
      <div class="todo-actions">
        <button type="button" class="btn btn--primary" data-done="${esc(d.id)}">${esc(doneVerb(d))}</button>
        <button type="button" class="btn btn--ghost" data-skip="${esc(d.id)}">Salta</button>
      </div>
    </div>`;
}

function emptyHtml(next, ctx) {
  const line = next ? `Prossima: ${esc(dueName(next, ctx.sources))}, ${esc(dayLabel(next.dueDate))} · ${formatMoney(Math.abs(next.expectedAmount))}`
    : 'Nessun\'altra scadenza questo mese.';
  return `
    <div class="panel panel--pad now-empty">
      <strong>Tutto in ordine</strong>
      <span class="muted">Niente da segnare nei prossimi 7 giorni.</span>
      <span class="small">${line}</span>
    </div>`;
}

// ctx: da loadMonth; refresh() ridisegna il Mese.
export function renderDues(el, ctx, refresh) {
  const { groups, done } = ctx;
  ctx.salaryDates = new Set(ctx.dues.filter((d) => d.sourceType === 'fixed' && d.expectedAmount > 0).map((d) => d.dueDate));

  const cards = groups.cards;
  const firstNow = cards.findIndex((d) => d.dueDate >= ctx.today);
  el.insertAdjacentHTML('beforeend', `
    <div class="section-row"><h2 class="section-title">Scadenze${cards.length ? ` · ${cards.length}` : ''}</h2>
      ${cards.length > 1 ? `<span class="dots" aria-hidden="true">${cards.map((_, k) => `<span${k ? '' : ' class="on"'}></span>`).join('')}</span>` : ''}</div>
    ${cards.length ? `<div class="now-cards" aria-label="Scadenze">${cards.map((d, k) => cardHtml(d, k, ctx, firstNow)).join('')}</div>`
    : emptyHtml(groups.later[0], ctx)}
    <div class="section-row">${groups.later.length ? '<h2 class="section-title">Più avanti</h2>' : '<span></span>'}
      ${done.length ? `<a class="btn btn--text now-done-link" href="#/fatte">${done.length} ${done.length === 1 ? 'fatta' : 'fatte'} ✓</a>` : ''}</div>
    ${groups.later.length ? `<div class="panel">${groups.later.map((d) => `
      <button type="button" class="item" data-later="${esc(d.id)}">
        <span class="item-icon ${iconClass(d)}" aria-hidden="true">${esc(dueName(d, ctx.sources).slice(0, 1).toUpperCase())}</span>
        <span class="item-body"><span class="item-title">${esc(dueName(d, ctx.sources))}</span><span class="item-sub">${esc(dayLabel(d.dueDate))}</span></span>
        <span class="item-amount">${d.expectedAmount > 0 ? '+' : ''}${formatMoney(Math.abs(d.expectedAmount))}</span>
      </button>`).join('')}</div>` : ''}`);

  const all = [...cards, ...groups.later];
  const find = (id) => all.find((d) => d.id === id);
  const markDone = (d) => {
    const name = dueName(d, ctx.sources);
    openDoneSheet({
      due: d, name, today: ctx.today,
      onSave: async (cents, day) => {
        const prev = await payDue(d, cents, day);
        showToast({ text: doneToast(d, name), onAction: async () => { await restoreDue(prev); await refresh(); } });
        await refresh();
      },
    });
  };
  const skip = async (d) => {
    const name = dueName(d, ctx.sources);
    const prev = await skipDue(d);
    showToast({ text: `Saltata: ${name}`, sub: 'Non conta nel reale', onAction: async () => { await restoreDue(prev); await refresh(); } });
    await refresh();
  };
  el.querySelectorAll('[data-done]').forEach((b) => b.addEventListener('click', () => markDone(find(b.dataset.done))));
  el.querySelectorAll('[data-skip]').forEach((b) => b.addEventListener('click', () => skip(find(b.dataset.skip))));
  el.querySelectorAll('[data-later]').forEach((b) => b.addEventListener('click', () => {
    const d = find(b.dataset.later);
    openLaterSheet({
      due: d, name: dueName(d, ctx.sources), sub: cardSub(d, ctx.sources.get(d.fundId ?? d.sourceId)),
      onDone: () => markDone(d), onSkip: () => skip(d),
    });
  }));

  // Pallini: seguono la scheda visibile.
  const strip = el.querySelector('.now-cards');
  const dots = el.querySelectorAll('.dots > span');
  strip?.addEventListener('scroll', () => {
    const w = strip.firstElementChild?.getBoundingClientRect().width || 1;
    const k = Math.min(dots.length - 1, Math.round(strip.scrollLeft / (w + 10)));
    dots.forEach((s, j) => s.classList.toggle('on', j === k));
  }, { passive: true });
}
