// Piano · Budget delle spese variabili: un importo uguale ogni mese, oppure mese per mese.

import { esc, formatMoney, centsToInput, parseMoney } from '../components/dom.js';
import { categoryLabel } from '../../themes/themes.js';
import { saveVariableBudget } from '../../logic/plan.js';
import { MONTHS, sum } from '../../logic/planMath.js';

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const allEqual = (months) => months.every((v) => v === months[0]);

export function renderVariableSection(el, p, refresh) {
  const { year, categories, budgets } = p;
  const budgetOf = (id) => budgets.find((b) => b.categoryId === id);
  const groups = categories.filter((c) => !c.parentId && !c.archived).sort(byOrder)
    .map((g) => ({ g, children: categories.filter((c) => c.parentId === g.id && !c.archived && c.type === 'variable').sort(byOrder) }))
    .filter((x) => x.children.length);

  const catRow = (c) => {
    const b = budgetOf(c.id);
    const months = b?.months || new Array(12).fill(0);
    const equal = allEqual(months);
    return `
      <li data-cat="${c.id}">
        <div class="row">
          <span class="grow">${esc(categoryLabel(c))}</span>
          ${equal
            ? `<input class="money-in" data-monthly="${c.id}" inputmode="decimal" value="${months[0] ? esc(centsToInput(months[0])) : ''}" placeholder="0,00" aria-label="${esc(categoryLabel(c))}: al mese"><span class="muted small">/mese</span>`
            : '<span class="tag">varia per mese</span>'}
          <button data-detail="${c.id}" aria-expanded="false">Mese per mese</button>
          <span class="amount muted small">anno ${formatMoney(sum(months))}</span>
        </div>
        <div class="months" hidden></div>
      </li>`;
  };

  const yearTotal = sum(budgets.map((b) => sum(b.months)));
  el.innerHTML = `
    <div class="card">
      <div class="row"><h2 class="grow">Budget spese variabili</h2><span class="amount">anno ${formatMoney(yearTotal)}</span></div>
      <p class="muted small">Importo previsto al mese. Scrivi e premi Invio o esci dal campo per salvare.</p>
      <p class="error" hidden></p>
      ${groups.map(({ g, children }) => `<h3>${esc(categoryLabel(g))}</h3><ul class="list">${children.map(catRow).join('')}</ul>`).join('')
        || '<p class="muted">Nessuna categoria variabile.</p>'}
    </div>`;

  const errorEl = el.querySelector('.error');
  const fail = (msg) => { errorEl.textContent = msg; errorEl.hidden = false; };

  el.querySelectorAll('[data-monthly]').forEach((input) => {
    input.addEventListener('change', async () => {
      const cents = parseMoney(input.value);
      if (cents === null || cents < 0) { fail(`Importo non valido: ${input.value}`); return; }
      const id = input.dataset.monthly;
      await saveVariableBudget(year, id, new Array(12).fill(cents), budgetOf(id));
      await refresh();
    });
  });

  el.querySelectorAll('[data-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.detail;
      const box = btn.closest('li').querySelector('.months');
      const open = box.hidden;
      box.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      if (!open) return;
      const months = budgetOf(id)?.months || new Array(12).fill(0);
      box.innerHTML = `
        <form class="month-grid">
          ${MONTHS.map((m, k) => `<label>${m}<input name="m${k}" inputmode="decimal" value="${months[k] ? esc(centsToInput(months[k])) : ''}" placeholder="0,00"></label>`).join('')}
          <div class="actions"><button class="primary">Salva</button>
          <button type="button" data-fill>Copia gennaio in tutti</button></div>
        </form>`;
      const form = box.querySelector('form');
      form.querySelector('[data-fill]').addEventListener('click', () => {
        for (let k = 1; k < 12; k++) form.elements[`m${k}`].value = form.elements.m0.value;
      });
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const values = MONTHS.map((_, k) => parseMoney(form.elements[`m${k}`].value));
        const bad = values.findIndex((v) => v === null || v < 0);
        if (bad >= 0) { fail(`${MONTHS[bad]}: importo non valido`); return; }
        await saveVariableBudget(year, id, values, budgetOf(id));
        await refresh();
      });
    });
  });
}
