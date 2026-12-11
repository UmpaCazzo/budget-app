// Piano · Sentinella con proposta: per il primo mese in rosso consiglia quanto togliere alle
// spese variabili dei mesi prima; spunte modificabili, "Applica" aggiorna i budget.

import { esc, formatMoney } from '../components/dom.js';
import { categoryLabel } from '../../themes/themes.js';
import { saveVariableBudget } from '../../logic/plan.js';
import { MONTHS_LONG } from '../../logic/planMath.js';
import { firstOpenMonth, sentinelProposal, applyCut, redBlocks } from '../../logic/sentinel.js';

const cap = (t) => t[0].toUpperCase() + t.slice(1);

// Una riga per blocco di mesi in rosso, con la cifra che copre tutto il periodo.
export function blockLine(b) {
  const span = b.start === b.end ? `A ${MONTHS_LONG[b.start]} il saldo va` : `Da ${MONTHS_LONG[b.start]} a ${MONTHS_LONG[b.end]} il saldo resta`;
  return `${span} sotto zero: per coprire ${b.start === b.end ? 'il mese' : 'tutto il periodo'} mancano <strong>${formatMoney(-b.worst)}</strong>`
    + `${b.start === b.end ? '' : ` (il punto peggiore, a ${MONTHS_LONG[b.worstMonth]})`}.`;
}

export const blockLines = (alerts) => redBlocks(alerts).map(blockLine);

export function renderSentinel(el, p, refresh) {
  const prop = sentinelProposal({
    alerts: p.calc.alerts, budgets: p.budgets, categories: p.categories, fromMonth: firstOpenMonth(p.year),
  });
  if (!prop) { el.innerHTML = ''; return; }
  const head = `<strong>Proposta: coprire ${formatMoney(prop.deficit)} prima di ${MONTHS_LONG[prop.block.start]}.</strong>`;

  if (!prop.months.length) {
    el.innerHTML = `<div class="proposal">${head}
      <p class="small">Non ci sono mesi prima del blocco su cui intervenire: puoi aumentare il saldo di partenza o le entrate.</p></div>`;
    return;
  }
  const from = MONTHS_LONG[prop.months[0]];
  const to = MONTHS_LONG[prop.months[prop.months.length - 1]];
  const period = from === to ? `a ${from}` : `da ${from} a ${to}`;
  if (!prop.options.length) {
    el.innerHTML = `<div class="proposal">${head}
      <p class="small">Servirebbero ${formatMoney(prop.perMonth)}/mese in meno ${period}, ma non ci sono budget variabili da ridurre.</p></div>`;
    return;
  }

  el.innerHTML = `
    <div class="proposal">${head}
      <p class="small">Servono <strong>${formatMoney(prop.perMonth)}/mese</strong> in meno ${period}. Togli da:</p>
      <ul class="list">${prop.options.map((o) => `
        <li><label class="check"><input type="checkbox" data-cut="${o.category.id}"${o.suggested ? ' checked' : ''}>
          ${esc(categoryLabel(o.category))} <span class="muted small">(${formatMoney(o.avg)}/mese)</span>
          ${o.suggested ? '<span class="tag">consigliata</span>' : ''}</label></li>`).join('')}</ul>
      <p class="small" data-cover></p>
      <button class="primary" data-apply>Applica</button>
      <p class="muted small">La riduzione si divide tra le categorie spuntate in proporzione al loro budget.</p>
    </div>`;

  const chosen = () => [...el.querySelectorAll('[data-cut]:checked')].map((c) => c.dataset.cut);
  const cover = () => {
    const ids = chosen();
    const avail = prop.options.filter((o) => ids.includes(o.category.id)).reduce((s, o) => s + o.avg, 0);
    const miss = prop.perMonth - avail;
    el.querySelector('[data-cover]').innerHTML = !ids.length ? 'Spunta almeno una categoria.'
      : miss > 0 ? `<span class="bad">Le categorie scelte non bastano: ne mancano ${formatMoney(miss)}/mese.</span>` : '';
    el.querySelector('[data-apply]').disabled = !ids.length;
  };
  el.querySelectorAll('[data-cut]').forEach((c) => c.addEventListener('change', cover));
  cover();

  el.querySelector('[data-apply]').addEventListener('click', async () => {
    const { changes } = applyCut({ budgets: p.budgets, months: prop.months, perMonth: prop.perMonth, categoryIds: chosen() });
    for (const c of changes) await saveVariableBudget(p.year, c.budget.categoryId, c.months, c.budget);
    await refresh();
  });
}
