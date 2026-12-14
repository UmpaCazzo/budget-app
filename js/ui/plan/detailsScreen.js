// Dettagli dell'anno (tela U1c): saldo al 1° gennaio (dai conti o a mano), saldo previsto al 31/12,
// impegnato, griglia per gruppi apribili con Mesi / Trimestri / Anno.

import { esc, formatMoney } from '../components/dom.js';
import { ICONS } from '../components/icons.js';
import { createSeg } from '../components/controls.js';
import { createForm } from '../components/form.js';
import { openSheet } from '../components/sheet.js';
import { setPageTitle } from '../components/pageHead.js';
import { getSetting, setSetting } from '../../db/db.js';
import { getActiveYear, loadPlan, savePlanSettings } from '../../logic/plan.js';
import { gridGroups } from '../../logic/planOverview.js';
import { periodLabels } from '../../logic/planMath.js';
import { categoryLabel } from '../../themes/themes.js';

const VIEWS = [{ value: 'month', label: 'Mesi' }, { value: 'quarter', label: 'Trimestri' }, { value: 'year', label: 'Anno' }];
const open = new Set();   // gruppi aperti, finché l'app resta aperta

const cell = (v, bad = true) => `<td>${v ? `<span class="${bad && v < 0 ? 'bad' : ''}">${formatMoney(v)}</span>` : '<span class="muted">–</span>'}</td>`;

function gridHtml(p, view) {
  const byId = new Map(p.categories.map((c) => [c.id, c]));
  const order = (c) => { const g = c.parentId ? byId.get(c.parentId) : c; return (g?.order ?? 0) * 1000 + (c.parentId ? (c.order ?? 0) : -1); };
  const { groups, savings, closing } = gridGroups(p.calc, view, { order, label: categoryLabel });
  const showTotal = view !== 'year';
  const row = (values, year) => values.map((v) => cell(v)).join('') + (showTotal ? cell(year) : '');
  let body = '';
  for (const g of groups) {
    const isOpen = open.has(g.kind);
    const head = g.items.length
      ? `<button type="button" class="grid-toggle" data-group="${g.kind}" aria-expanded="${isOpen}"><span class="chev">${ICONS.chevron}</span>${g.title}</button>`
      : `<span class="grid-toggle">${g.title}</span>`;
    body += `<tr class="grid-group"><th scope="row">${head}</th>${row(g.values, g.year)}</tr>`;
    if (isOpen) body += g.items.map((i) => `<tr class="grid-item"><th scope="row">${esc(i.name)}</th>${row(i.values, i.year)}</tr>`).join('');
  }
  body += `<tr class="grid-group"><th scope="row"><span class="grid-toggle">Risparmio</span></th>${row(savings.values, savings.year)}</tr>`;
  body += closing.map((r, k) => `<tr class="grid-close${k === 0 ? ' grid-close--first' : ''}${k >= 3 ? ' grid-close--soft' : ''}"><th scope="row">${r.name}</th>${row(r.values, r.year)}</tr>`).join('');
  return `
    <div class="panel grid-box">
      <table class="grid">
        <thead><tr><th></th>${periodLabels(view).map((l) => `<th scope="col">${l}</th>`).join('')}${showTotal ? '<th scope="col">Anno</th>' : ''}</tr></thead>
        <tbody>${body}</tbody>
      </table>
    </div>`;
}

export async function renderDetails(el) {
  const year = await getActiveYear();
  const view = await getSetting('planView', 'month');
  const p = await loadPlan(year);
  setPageTitle(`Dettagli del ${year}`);
  const rerender = async () => { const y = window.scrollY; el.innerHTML = ''; await renderDetails(el); window.scrollTo(0, y); };
  const manual = p.settings.startBalance != null;

  el.insertAdjacentHTML('beforeend', `
    <div class="panel">
      <div class="item">
        <span class="item-body"><span class="item-title">Saldo al 1° gennaio</span>
          <span><span class="tag">${manual ? 'a mano' : 'dai conti'}</span></span></span>
        <span class="item-amount">${formatMoney(p.startBalance)}</span>
        <button type="button" class="btn btn--text" data-edit-start>Modifica</button>
      </div>
      <div class="item">
        <span class="item-body"><span class="item-title">Saldo previsto al 31/12</span></span>
        <span class="item-amount${p.calc.balance[11] < 0 ? ' bad' : ''}">${formatMoney(p.calc.balance[11])}</span>
      </div>
      <div class="item item--tall">
        <span class="item-body"><span class="item-title">di cui impegnato</span>
          <span class="item-sub">Soldi già destinati a spese non mensili ancora da pagare (assicurazione, bollo…). Non sono da spendere.</span></span>
        <span class="item-amount">${formatMoney(p.calc.committed[11])}</span>
      </div>
      <div class="item item--tall">
        <span class="item-body"><span class="item-title">di cui da parte</span>
          <span class="item-sub">Cuscinetto e obiettivi: restano sul conto ma non sono da spendere (previsto).</span></span>
        <span class="item-amount">${formatMoney(p.calc.setAside?.[11] || 0)}</span>
      </div>
    </div>
    <h2 class="section-title">Griglia</h2>
    <div data-seg></div>
    ${p.calc.rows.length ? gridHtml(p, view) : '<p class="muted">Aggiungi entrate, spese fisse o budget variabili per vedere la griglia.</p>'}
    <p class="muted small">Tocca un gruppo per aprirlo; la griglia scorre di lato. Voci non mensili contate in quote; i saldi seguono i pagamenti veri, alla scadenza.</p>`);

  el.querySelector('[data-seg]').replaceWith(createSeg({
    options: VIEWS, value: view, full: true, label: 'Periodi della griglia',
    onChange: async (v) => { await setSetting('planView', v); await rerender(); },
  }));
  el.querySelectorAll('[data-group]').forEach((b) => b.addEventListener('click', async () => {
    const k = b.dataset.group;
    if (open.has(k)) open.delete(k); else open.add(k);
    await rerender();
  }));

  el.querySelector('[data-edit-start]').addEventListener('click', () => {
    const form = createForm({
      className: 'form',
      fields: [{ name: 'start', label: 'Saldo al 1° gennaio (€)', type: 'money' }],
      values: { start: p.startBalance },
      submitLabel: 'Salva',
      onSubmit: async (v) => { await savePlanSettings(year, { ...p.settings, startBalance: v.start }); sheet.close(); await rerender(); },
    });
    const auto = document.createElement('button');
    auto.type = 'button';
    auto.className = 'btn btn--ghost';
    auto.textContent = `Calcola dai conti (${formatMoney(p.computedStart)})`;
    auto.addEventListener('click', async () => { await savePlanSettings(year, { ...p.settings, startBalance: null }); sheet.close(); await rerender(); });
    form.querySelector('.actions')?.append(auto);
    const sheet = openSheet({ title: 'Saldo al 1° gennaio', content: form });
  });
}
