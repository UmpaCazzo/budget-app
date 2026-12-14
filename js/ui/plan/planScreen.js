// Schermata Piano (tela U1c): anno, riquadro "Ogni mese ti restano" con barra delle quote e tappe
// dei mesi, link ai Dettagli dell'anno, avviso con Sistema (o "Copia il piano" se l'anno è vuoto),
// quattro riquadri verso Entrate, Spese fisse, Risparmio e Spese variabili.

import { esc, formatMoney } from '../components/dom.js';
import { ICONS } from '../components/icons.js';
import { setTitleAction } from '../components/pageHead.js';
import { getActiveYear, setActiveYear, loadPlan, hasPlan, copyPlan } from '../../logic/plan.js';
import { planOverview, warnTitle, perMonth } from '../../logic/planOverview.js';
import { sum } from '../../logic/planMath.js';
import { openSistema } from './sentinelSection.js';

const MONTH_INI = 'GFMAMGLASOND'.split('');
const count = (n, one, many, none) => (n ? `${n} ${n === 1 ? one : many}` : none);

function yearControl(year, onChange) {
  const box = document.createElement('div');
  box.className = 'year-switch';
  box.innerHTML = `
    <button type="button" class="icon-btn" data-step="-1" aria-label="Anno precedente"><span class="flip">${ICONS.chevron}</span></button>
    <strong aria-live="polite">${year}</strong>
    <button type="button" class="icon-btn" data-step="1" aria-label="Anno successivo">${ICONS.chevron}</button>`;
  box.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => onChange(year + Number(b.dataset.step))));
  return box;
}

function heroHtml(o, full, year) {
  const months = MONTH_INI.map((l, m) => `<span${o.months[m] ? ' class="warn"' : ''}>${l}</span>`).join('');
  const red = o.months.filter(Boolean).length;
  const legend = [['fixed', 'Fisse'], ['savings', 'Risparmio'], ['variable', 'Variabili'], ['free', 'Libero']];
  return `
    <div class="hero">
      <span class="hero-label">Ogni mese ti restano</span>
      <span class="hero-value${o.freeMonth < 0 ? ' hero-value--bad' : ''}">${formatMoney(o.freeMonth)}</span>
      <span class="hero-sub">${full
        ? `${formatMoney(o.freeYear)} nell'anno · al 31/12: ${formatMoney(o.balanceEnd)}`
        : `Il piano del ${year} non ha ancora voci.`}</span>
      ${full ? `
        <span class="quota-bar" aria-hidden="true">${legend.map(([k]) => `<span class="q-${k}" style="width:${o.bar[k]}%"></span>`).join('')}</span>
        <span class="quota-legend">${legend.map(([k, l]) => `<span><i class="q-${k}"></i>${l}</span>`).join('')}</span>
        <span class="months" aria-label="${red ? `Tappe dei mesi: ${red} sotto zero` : 'Tappe dei mesi: tutti in positivo'}">${months}</span>` : ''}
    </div>`;
}

// «Cuscinetto e 2 obiettivi», «Cuscinetto», «1 obiettivo», «niente da parte».
function savingsSub(funds) {
  const goals = funds.filter((f) => f.kind === 'goal').length;
  const parts = [];
  if (funds.some((f) => f.kind === 'cushion')) parts.push('Cuscinetto');
  if (goals) parts.push(count(goals, 'obiettivo', 'obiettivi'));
  return parts.length ? parts.join(' e ') : 'niente da parte';
}

function tilesHtml(p, o, full) {
  const isIncome = (i) => p.categories.find((c) => c.id === i.categoryId)?.type === 'income';
  const incomes = p.items.filter(isIncome).length;
  const fixed = p.items.length - incomes;
  const budgets = p.budgets.filter((b) => sum(b.months) > 0).length;
  const v = (cents) => (full ? formatMoney(perMonth(cents)) : '–');
  const tiles = [
    ['piano-entrate', 'income', 'cat1', 'Entrate', v(o.income), count(incomes, 'voce', 'voci', 'nessuna voce')],
    ['piano-fisse', 'fixed', 'cat2', 'Spese fisse', v(o.fixed), count(fixed, 'voce', 'voci', 'nessuna voce')],
    ['progressi', 'savings', 'cat3', 'Risparmio', full ? formatMoney(o.savingsMonth) : '–', savingsSub(p.funds)],
    ['piano-variabili', 'cart', 'cat4', 'Spese variabili', v(o.variable), count(budgets, 'budget', 'budget', 'nessun budget')],
  ];
  return `<nav class="plan-tiles" aria-label="Parti del piano">${tiles.map(([id, icon, cat, label, value, sub]) => `
    <a class="plan-tile" href="#/${id}">
      <span class="item-icon ${cat}">${ICONS[icon]}</span>
      <span class="plan-tile-body"><span class="plan-tile-label">${esc(label)}</span>
        <span class="plan-tile-value">${esc(value)}</span><span class="plan-tile-sub">${esc(sub)}</span></span>
    </a>`).join('')}</nav>`;
}

export async function renderPlan(el) {
  const year = await getActiveYear();
  const p = await loadPlan(year);
  const full = await hasPlan(year);
  const canCopy = !full && (await hasPlan(year - 1));
  const o = planOverview(p.calc);
  const warn = full && warnTitle(p.calc.alerts);

  const refresh = async () => { const y = window.scrollY; el.innerHTML = ''; await renderPlan(el); window.scrollTo(0, y); };
  setTitleAction(yearControl(year, async (y) => { await setActiveYear(y); el.innerHTML = ''; await renderPlan(el); }));

  el.insertAdjacentHTML('beforeend', `
    <div class="plan-hero">
      ${heroHtml(o, full, year)}
      ${full ? `<a class="btn btn--text plan-more" href="#/piano-dettagli">Dettagli dell'anno${ICONS.chevron}</a>` : ''}
    </div>
    ${warn ? `
      <div class="plan-warn">
        ${ICONS.warn}
        <span class="plan-warn-text"><strong>${esc(warn.label)}: ${formatMoney(warn.worst)}</strong>Ti propongo come rimediare.</span>
        <button type="button" class="btn" data-fix>Sistema</button>
      </div>` : ''}
    ${canCopy ? `
      <div class="panel panel--pad">
        <div class="plan-empty">
          <span class="item-icon cat2">${ICONS.copy}</span>
          <span><strong>L'anno è vuoto</strong><span class="muted">Parti dal ${year - 1}: entrate, spese fisse e budget variabili, da ritoccare dopo.</span></span>
        </div>
        <button type="button" class="btn btn--primary btn--block" data-copy>Copia il piano dal ${year - 1}</button>
      </div>` : ''}
    ${tilesHtml(p, o, full)}`);

  el.querySelector('[data-copy]')?.addEventListener('click', async () => { await copyPlan(year - 1, year); await refresh(); });
  el.querySelector('[data-fix]')?.addEventListener('click', () => openSistema(p, refresh));
}
