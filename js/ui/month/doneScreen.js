// «N fatte» (tela U0d «3 fatte»): fatte e saltate del mese, ognuna con Annulla (torna tra le da fare).
// #/fatte/aaaa-mm: un mese passato, in sola lettura (dal Mese passato, «Vedi ›»).

import { esc, formatMoney } from '../components/dom.js';
import { showToast } from '../components/toast.js';
import { setPageTitle, setPageBack } from '../components/pageHead.js';
import { monthTitle } from '../../logic/monthText.js';
import { loadNow, dueName, undoDone, restoreDue } from '../../logic/dues.js';
import { monthDone, doneDues } from '../../logic/dueMath.js';
import { MONTHS, MONTHS_LONG } from '../../logic/planMath.js';
import { doneState } from '../../logic/dueText.js';

const short = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1].toLowerCase()}`; };

function subOf(d) {
  const when = short(d.paidDate || d.dueDate);
  if (d.status === 'skipped') return `${when} · non conta nel reale`;
  const paid = Math.abs(d.paidAmount ?? d.expectedAmount);
  const planned = Math.abs(d.expectedAmount);
  return paid !== planned && d.sourceType !== 'extra' ? `${when} · previsti ${formatMoney(planned)}` : when;
}

export async function renderDone(el, arg = '') {
  const ctx = await loadNow();
  const past = /^\d{4}-\d{2}$/.test(arg) && arg < ctx.period;
  if (past) {
    const [y, m] = arg.split('-').map(Number);
    setPageBack({ href: `#/mese/${arg}`, label: monthTitle(arg, ctx.period) });
    Object.assign(ctx, { period: arg, year: y, month: m, done: doneDues(ctx.dues, arg) });
  }
  const sum = monthDone(ctx.dues, ctx.period);
  setPageTitle(past ? 'Scadenze' : `${ctx.done.length} ${ctx.done.length === 1 ? 'fatta' : 'fatte'}`);
  const refresh = async () => { el.innerHTML = ''; await renderDone(el, arg); };
  el.insertAdjacentHTML('beforeend', `
    <div class="panel">
      <div class="item"><span class="item-body"><span class="item-title">Fatte a ${MONTHS_LONG[ctx.month - 1]}</span></span>
        <span class="item-amount">${sum.done} di ${sum.total} <span class="muted small">scadenze del mese</span></span></div>
      <div class="item"><span class="item-body"><span class="item-title">Pagato finora</span></span>
        <span class="item-amount">${formatMoney(sum.paidOut)} <span class="muted small">di ${formatMoney(sum.plannedOut)}</span></span></div>
    </div>
    ${ctx.done.length ? `<div class="panel">${ctx.done.map((d) => `
      <div class="item item--tall">
        <span class="item-body"><span class="item-title">${esc(dueName(d, ctx.sources))}</span>
          <span class="item-sub"><span class="${d.status === 'skipped' ? 'muted' : 'goal-good'}">${esc(doneState(d))}</span> · ${esc(subOf(d))}</span></span>
        <span class="item-amount">${d.status === 'skipped' ? '–' : formatMoney(Math.abs(d.paidAmount ?? d.expectedAmount))}</span>
        ${past ? '' : `<button type="button" class="btn btn--text" data-undo="${esc(d.id)}">Annulla</button>`}
      </div>`).join('')}</div>` : '<div class="panel panel--pad"><p class="muted">Nessuna scadenza segnata in questo mese.</p></div>'}
    <p class="muted small">${past ? 'Mese chiuso: sola lettura.' : 'Annulla rimette la scadenza tra le Da fare.'}</p>`);
  el.querySelectorAll('[data-undo]').forEach((b) => b.addEventListener('click', async () => {
    const d = ctx.done.find((x) => x.id === b.dataset.undo);
    await undoDone(d);
    showToast({ text: `${dueName(d, ctx.sources)}: di nuovo da fare`, action: 'Rifai', onAction: async () => { await restoreDue(d); await refresh(); } });
    await refresh();
  }));
}
