// Schermata Piano: anno, vista (mesi / trimestri / anno), riepilogo con la scala fino al
// libero mensile e la sentinella del saldo, poi voci fisse, budget variabili e griglia.

import { esc, formatMoney, centsToInput, parseMoney } from '../components/dom.js';
import { getSetting, setSetting } from '../../db/db.js';
import {
  getActiveYear, setActiveYear, loadPlan, savePlanSettings, hasPlan, copyPlan,
} from '../../logic/plan.js';
import { MONTHS_LONG, sum } from '../../logic/planMath.js';
import { renderFixedSection } from './fixedSection.js';
import { renderVariableSection } from './variableSection.js';
import { renderGridSection } from './gridSection.js';

const VIEWS = [
  { value: 'month', label: 'Mesi' },
  { value: 'quarter', label: 'Trimestri' },
  { value: 'year', label: 'Anno' },
];

const seg = (name, options, current) => `
  <div class="seg" role="group">
    ${options.map((o) => `<button type="button" data-${name}="${o.value}"${o.value === current ? ' aria-pressed="true"' : ''}>${esc(o.label)}</button>`).join('')}
  </div>`;

// Riga della scala: etichetta, valore al mese (media), valore dell'anno.
const step = (label, yearValue, { op = '', cls = '', strong = false } = {}) => {
  const month = Math.round(yearValue / 12);
  const v = (x) => `<td class="amount ${cls}">${strong ? `<strong>${formatMoney(x)}</strong>` : formatMoney(x)}</td>`;
  return `<tr class="${strong ? 'total' : ''}"><th scope="row"><span class="op">${op}</span>${label}</th>${v(month)}${v(yearValue)}</tr>`;
};

function summaryHtml(p) {
  const { calc } = p;
  const income = sum(calc.totals.income);
  const fixed = -sum(calc.totals.fixed);
  const variable = -sum(calc.totals.variable);
  const net = sum(calc.net);
  const free = sum(calc.free);
  const committedEnd = calc.committed[11];

  const alerts = calc.alerts.length
    ? `<div class="alert"><strong>Attenzione al saldo</strong><ul>${calc.alerts.map((a) =>
        `<li>A ${MONTHS_LONG[a.month]} il saldo previsto scende a ${formatMoney(a.balance)}: mancano ${formatMoney(-a.balance)}.</li>`).join('')}</ul>
        <p class="small">Le uscite di quel mese superano i soldi sul conto. Puoi aumentare il saldo di partenza, ridurre le spese o anticipare il risparmio.</p></div>`
    : '<p class="small ok">Il saldo previsto copre tutte le uscite dell\'anno.</p>';

  return `
    <div class="card">
      <h2>Riepilogo ${p.year}</h2>
      <table class="ladder">
        <thead><tr><th></th><th scope="col">al mese</th><th scope="col">anno</th></tr></thead>
        <tbody>
          ${step('Entrate', income)}
          ${step('Spese fisse', fixed, { op: '−' })}
          ${step('Netto dopo le fisse', net, { op: '=', cls: net < 0 ? 'bad' : '' })}
          ${step('Budget variabili', variable, { op: '−' })}
          ${step('Libero mensile', free, { op: '=', cls: free < 0 ? 'bad' : 'ok', strong: true })}
        </tbody>
      </table>
      <p class="muted small">Il libero è il traguardo: quello che resta dopo tutte le uscite previste. Le spese non mensili contano in quote, tredicesima e quattordicesima anche.</p>
      <dl class="kv">
        <dt>Saldo dei conti al 1° gennaio</dt>
        <dd><span class="amount">${formatMoney(p.startBalance)}</span>
          <button data-edit-start class="small">Modifica</button>
          ${p.settings.startBalance != null ? '<span class="tag">a mano</span>' : '<span class="tag">dai conti</span>'}</dd>
        <dt>Saldo previsto al 31 dicembre</dt><dd class="amount">${formatMoney(calc.balance[11])}</dd>
        <dt>di cui impegnato per le quote</dt><dd class="amount">${formatMoney(committedEnd)}</dd>
      </dl>
      <div id="start-slot"></div>
      <p class="muted small">Impegnato: soldi del saldo già destinati a spese non mensili ancora da pagare. Non sono da spendere.</p>
      ${alerts}
    </div>`;
}

export async function renderPlan(el) {
  const year = await getActiveYear();
  const view = await getSetting('planView', 'month');
  const p = await loadPlan(year);
  const canCopy = !(await hasPlan(year)) && (await hasPlan(year - 1));

  el.innerHTML = `
    <div class="card plan-head">
      <div class="row">
        <button data-year="-1" aria-label="Anno precedente">‹</button>
        <strong class="year">${year}</strong>
        <button data-year="1" aria-label="Anno successivo">›</button>
        <span class="grow"></span>
      </div>
      <div class="row"><span class="muted small">Vista</span>${seg('view', VIEWS, view)}</div>
      ${canCopy ? `<p><button class="primary" data-copy>Copia il piano dal ${year - 1}</button></p>` : ''}
    </div>
    ${summaryHtml(p)}
    <section id="fixed"></section>
    <section id="variable"></section>
    <section id="grid"></section>`;

  // Ridisegna mantenendo la posizione di scorrimento.
  const refresh = async () => { const y = window.scrollY; await renderPlan(el); window.scrollTo(0, y); };
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
  on('[data-year]', async (b) => { await setActiveYear(year + Number(b.dataset.year)); await refresh(); });
  on('[data-view]', async (b) => { await setSetting('planView', b.dataset.view); await refresh(); });
  on('[data-copy]', async () => { await copyPlan(year - 1, year); await refresh(); });
  on('[data-edit-start]', () => {
    const slot = el.querySelector('#start-slot');
    slot.innerHTML = `
      <form class="row">
        <input name="v" inputmode="decimal" value="${esc(centsToInput(p.startBalance))}" aria-label="Saldo al 1° gennaio">
        <button class="primary">Salva</button>
        <button type="button" data-auto>Calcola dai conti (${formatMoney(p.computedStart)})</button>
      </form><p class="error" hidden></p>`;
    const form = slot.querySelector('form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const cents = parseMoney(form.elements.v.value);
      if (cents === null) { slot.querySelector('.error').textContent = 'Importo non valido'; slot.querySelector('.error').hidden = false; return; }
      await savePlanSettings(year, { ...p.settings, startBalance: cents }); await refresh();
    });
    slot.querySelector('[data-auto]').addEventListener('click', async () => {
      await savePlanSettings(year, { ...p.settings, startBalance: null }); await refresh();
    });
  });

  await renderFixedSection(el.querySelector('#fixed'), p, refresh);
  renderVariableSection(el.querySelector('#variable'), p, refresh);
  renderGridSection(el.querySelector('#grid'), p, view);
}
