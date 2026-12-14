// Piano · Sistema (pannello dal basso, tela U0d): per il primo blocco di mesi in rosso propone quanto
// togliere alle spese variabili dei mesi prima; spunte modificabili, "Applica" aggiorna i budget.
// U1e: mentre si spunta, nuovo importo per categoria (in colore); dopo Applica «Annulla» per 5 s.

import { esc, formatMoney } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { showToast } from '../components/toast.js';
import { categoryLabel } from '../../themes/themes.js';
import { saveVariableBudget } from '../../logic/plan.js';
import { MONTHS_LONG } from '../../logic/planMath.js';
import { firstOpenMonth, sentinelProposal, applyCut, cutPreview } from '../../logic/sentinel.js';

export function openSistema(p, refresh) {
  const prop = sentinelProposal({
    alerts: p.calc.alerts, budgets: p.budgets, categories: p.categories, fromMonth: firstOpenMonth(p.year),
  });
  if (!prop) return;
  const { block } = prop;
  const one = block.start === block.end;
  const title = one ? `Sistema ${MONTHS_LONG[block.start]}` : `Sistema ${MONTHS_LONG[block.start]}–${MONTHS_LONG[block.end]}`;
  const head = `
    <div class="sheet-row">
      <span class="item-body"><span class="item-title">Punto peggiore: ${MONTHS_LONG[block.worstMonth]}</span>
        <span class="item-sub">${one ? `Solo ${MONTHS_LONG[block.start]} è sotto zero` : `Da ${MONTHS_LONG[block.start]} a ${MONTHS_LONG[block.end]} sotto zero`}</span></span>
      <span class="sheet-value bad">${formatMoney(block.worst)}</span>
    </div>`;

  const from = MONTHS_LONG[prop.months[0]];
  const to = MONTHS_LONG[prop.months[prop.months.length - 1]];
  const period = !prop.months.length ? '' : from === to ? `a ${from}` : `da ${from} a ${to}`;
  let body;
  if (!prop.months.length) {
    body = '<p class="muted">Non ci sono mesi prima del blocco su cui intervenire: puoi aumentare il saldo di partenza o le entrate.</p>';
  } else if (!prop.options.length) {
    body = `<p class="muted">Servirebbero ${formatMoney(prop.perMonth)} al mese in meno ${period}, ma non ci sono budget variabili da ridurre.</p>`;
  } else {
    body = `
      <p>Togli <strong>${formatMoney(prop.perMonth)} al mese</strong> ${period} dai budget che spunti. Ho già spuntato i più facili da ridurre.</p>
      <div class="panel">${prop.options.map((o) => `
        <label class="item check-row">
          <input type="checkbox" data-cut="${o.category.id}"${o.suggested ? ' checked' : ''}>
          <span class="item-body"><span class="item-title">${esc(categoryLabel(o.category))}</span></span>
          <span class="item-right"><span class="item-amount" data-after></span><span class="item-note" data-was></span></span>
        </label>`).join('')}</div>
      <p class="muted small" data-cover></p>
      <button type="button" class="btn btn--primary btn--block" data-apply>Applica</button>`;
  }

  const sheet = openSheet({ title, content: head + body });
  const box = sheet.body;
  const apply = box.querySelector('[data-apply]');
  if (!apply) return;
  const chosen = () => [...box.querySelectorAll('[data-cut]:checked')].map((c) => c.dataset.cut);
  const cover = () => {
    const ids = chosen();
    const preview = cutPreview({ budgets: p.budgets, months: prop.months, perMonth: prop.perMonth, categoryIds: ids });
    for (const o of prop.options) {
      const row = box.querySelector(`[data-cut="${o.category.id}"]`).closest('.check-row');
      const v = preview.get(o.category.id);
      const after = row.querySelector('[data-after]');
      after.textContent = `${formatMoney(v ? v.after : o.avg)}/mese`;
      after.classList.toggle('sys-new', !!v);
      row.querySelector('[data-was]').textContent = v ? `era ${formatMoney(v.before)} · −${formatMoney(v.before - v.after)}` : 'invariato';
    }
    const avail = prop.options.filter((o) => ids.includes(o.category.id)).reduce((s, o) => s + o.avg, 0);
    const miss = prop.perMonth - avail;
    box.querySelector('[data-cover]').innerHTML = !ids.length ? 'Spunta almeno una categoria.'
      : miss > 0 ? `<span class="bad">Le categorie scelte non bastano: ne mancano ${formatMoney(miss)} al mese.</span>`
        : 'Riduzione in proporzione ai budget, mai sotto zero.';
    apply.disabled = !ids.length;
  };
  box.querySelectorAll('[data-cut]').forEach((c) => c.addEventListener('change', cover));
  cover();
  apply.addEventListener('click', async () => {
    const { changes, missing } = applyCut({ budgets: p.budgets, months: prop.months, perMonth: prop.perMonth, categoryIds: chosen() });
    const before = changes.map((c) => ({ budget: c.budget, months: [...c.budget.months] }));
    for (const c of changes) await saveVariableBudget(p.year, c.budget.categoryId, c.months, c.budget);
    sheet.close();
    await refresh();
    showToast({
      text: 'Budget modificati',
      sub: missing ? '' : `${MONTHS_LONG[block.start].replace(/^./, (x) => x.toUpperCase())} non è più sotto zero`,
      onAction: async () => {
        for (const b of before) await saveVariableBudget(p.year, b.budget.categoryId, b.months, b.budget);
        await refresh();
      },
    });
  });
}
