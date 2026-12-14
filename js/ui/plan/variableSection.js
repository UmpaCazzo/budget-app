// Piano · Spese variabili (tela U1e, VarElenco): riquadro del totale, tutte le categorie variabili per
// gruppo, anche senza budget (promemoria); tocco sulla riga = modulo a passi del budget.

import { esc, formatMoney } from '../components/dom.js';
import { ICONS } from '../components/icons.js';
import { categoryLabel } from '../../themes/themes.js';
import { sum } from '../../logic/planMath.js';
import { budgetRow, hasBudget } from '../../logic/budgetWizard.js';
import { openBudgetWizard } from './budgetWizard.js';

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const initial = (c) => (categoryLabel(c).trim()[0] || '?').toUpperCase();

export function renderVariableSection(el, p, refresh) {
  const { categories, budgets } = p;
  const budgetOf = (id) => budgets.find((b) => b.categoryId === id);
  const tops = categories.filter((c) => !c.parentId && !c.archived).sort(byOrder);
  const groups = tops.map((g, k) => ({
    g, cat: (k % 8) + 1,
    children: categories.filter((c) => c.parentId === g.id && !c.archived && c.type === 'variable').sort(byOrder),
  })).filter((x) => x.children.length);
  const shown = groups.flatMap((x) => x.children);
  const withBudget = shown.filter((c) => hasBudget(budgetOf(c.id)?.months));
  const year = sum(withBudget.map((c) => sum(budgetOf(c.id).months)));

  const row = (c, cat) => {
    const r = budgetRow(budgetOf(c.id)?.months);
    return `
      <button type="button" class="item item--tall budget-row${r.empty ? ' budget-row--empty' : ''}" data-cat="${esc(c.id)}">
        <span class="item-icon cat${cat}" aria-hidden="true">${esc(initial(c))}</span>
        <span class="item-body"><span class="item-title">${esc(categoryLabel(c))}</span><span class="item-sub">${esc(r.sub)}</span></span>
        <span class="item-right"><span class="item-amount">${esc(r.amount)}</span>${r.unit ? `<span class="item-note">${esc(r.unit)}</span>` : ''}</span>
      </button>`;
  };

  el.innerHTML = `
    <div class="panel panel--pad sum-box">
      <span class="item-icon cat4" aria-hidden="true">${ICONS.cart}</span>
      <span class="sum-box-body"><span class="sum-box-value">${formatMoney(Math.round(year / 1200) * 100)} al mese</span>
        <span class="item-sub">${formatMoney(year)} l'anno · ${withBudget.length} budget · nel Piano come Variabili</span></span>
    </div>
    ${groups.map(({ g, cat, children }) => `
      <h2 class="list-label">${esc(categoryLabel(g))}</h2>
      <div class="panel">${children.map((c) => row(c, cat)).join('')}</div>`).join('')
      || '<div class="panel panel--pad"><p class="muted">Nessuna categoria variabile: creane una in Altro → Categorie.</p></div>'}`;

  el.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => {
    const category = categories.find((c) => c.id === b.dataset.cat);
    const cat = groups.find((x) => x.children.includes(category))?.cat || 1;
    openBudgetWizard({ p, category, cat, onDone: refresh });
  }));
}
