// Anno · Da parte (tavola 5 U2b): cuscinetto poi obiettivi, a scorrimento laterale, «+ Obiettivo» in fondo;
// sotto «Archiviati (N)» con Ripristina. Tocco: cuscinetto → #/cuscinetto, obiettivo → #/obiettivo/<id>.

import { esc, formatMoney } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { showToast } from '../components/toast.js';
import { listFunds, restoreFund, deadlineIndex } from '../../logic/goals.js';
import { monthlySpending, cushionStages, cushionProgress, monthLabel } from '../../logic/goalMath.js';
import { openGoalWizard } from '../progress/goalWizard.js';

const short = (i) => { const [m, y] = monthLabel(i).split(' '); return `${m.slice(0, 3)} ${y}`; };

function cushionCard(y, cushion) {
  if (!cushion) {
    return `<a class="save-card" href="#/cuscinetto"><span class="save-card-head">Cuscinetto</span>
      <span class="save-card-value">Inizia da qui</span><span class="muted small">Soldi solo per gli imprevisti</span></a>`;
  }
  const usable = new Set(y.categories.filter((c) => !c.archived).map((c) => c.id));
  const stages = cushionStages(monthlySpending({ items: y.items.filter((i) => usable.has(i.categoryId)), budgets: y.budgets.filter((b) => usable.has(b.categoryId)) }));
  const saved = y.saved.get(cushion.id) || 0;
  const pr = cushionProgress(saved, stages);
  return `<a class="save-card" href="#/cuscinetto">
    <span class="save-card-head">Cuscinetto · ${pr.done ? 'tappe completate' : `tappa ${pr.stage} di ${pr.of}`}</span>
    <span class="save-card-value">${formatMoney(saved)}</span>
    <span class="progress"><span class="progress-bar progress-bar--thin"><span style="width:${pr.pct}%"></span></span></span>
    <span class="muted small">${pr.done ? 'tutte le tappe raggiunte' : `mancano ${formatMoney(Math.ceil(pr.missing / 100) * 100)}`}</span></a>`;
}

function goalCard(y, g) {
  const saved = y.saved.get(g.id) || 0;
  const pct = g.targetAmount ? Math.min(100, Math.floor((Math.max(0, saved) / g.targetAmount) * 100)) : 0;
  const when = deadlineIndex(g);
  return `<a class="save-card" href="#/obiettivo/${encodeURIComponent(g.id)}">
    <span class="save-card-head">${esc(g.name)}${when != null ? ` · ${esc(short(when))}` : ''}</span>
    <span class="save-card-value">${formatMoney(saved)}</span>
    ${g.targetAmount ? `<span class="progress progress--fund"><span class="progress-bar progress-bar--thin"><span style="width:${pct}%"></span></span></span>
      <span class="muted small">di ${formatMoney(g.targetAmount)}</span>` : '<span class="muted small">senza cifra</span>'}</a>`;
}

export function savingsHtml(y) {
  const cushion = y.funds.find((f) => f.kind === 'cushion');
  const goals = y.funds.filter((f) => f.kind === 'goal');
  const total = y.funds.reduce((s, f) => s + (y.saved.get(f.id) || 0), 0);
  return `
    <h2 class="section-title">Da parte${y.funds.length ? ` · ${formatMoney(total)}` : ''}</h2>
    <div class="save-row" aria-label="Soldi da parte">
      ${cushionCard(y, cushion)}${goals.map((g) => goalCard(y, g)).join('')}
      <button type="button" class="save-card save-card--add" data-add-goal>+ Obiettivo</button>
    </div>
    <div data-archived-slot></div>`;
}

// Tasti di Da parte: «+ Obiettivo» e «Archiviati (N)».
export async function bindSavings(el, refresh) {
  el.querySelector('[data-add-goal]').addEventListener('click', () => openGoalWizard({ onDone: refresh }));
  const archived = (await listFunds({ includeArchived: true })).filter((f) => f.archived && f.kind === 'goal');
  const slot = el.querySelector('[data-archived-slot]');
  if (!archived.length) { slot.remove(); return; }
  slot.outerHTML = `<button type="button" class="btn btn--text archived-link" data-archived>Obiettivi archiviati (${archived.length})</button>`;
  el.querySelector('[data-archived]').addEventListener('click', () => {
    const sheet = openSheet({
      title: 'Obiettivi archiviati',
      content: `<div class="panel">${archived.map((f) => `
        <div class="item"><span class="item-body"><span class="item-title">${esc(f.name)}</span>
          <span class="item-sub">Torna senza quote future: le rimetti con Modifica</span></span>
          <button type="button" class="btn btn--text" data-restore="${esc(f.id)}">Ripristina</button></div>`).join('')}</div>`,
    });
    sheet.body.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', async () => {
      const f = archived.find((x) => x.id === b.dataset.restore);
      await restoreFund(f);
      sheet.close({ restoreFocus: false });
      showToast({ text: `${f.name} ripristinato`, sub: 'Nessuna quota nel piano: rimettila con Modifica' });
      await refresh();
    }));
  });
}
