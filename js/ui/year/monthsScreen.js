// Pagine dei 12 mesi (tavola 6 U2b), stesso schema per Entrate, Spese fisse e Spese variabili:
// fascia «Libero mensile» che mostra il cambio dopo ogni modifica, totale da gennaio, mese per mese
// (reale di previsto; futuri solo previsto; tocco → quel mese nel Mese), sotto le voci o i budget per categoria.
// arg 'mese': aperta dal Mese → «‹ Mese».

import { esc, formatMoney } from '../components/dom.js';
import { setPageTitle, setPageBack } from '../components/pageHead.js';
import { getActiveYear } from '../../logic/plan.js';
import { loadYear } from '../../logic/year.js';
import { planLines, monthRows } from '../../logic/yearMath.js';
import { partSentence, sinceWord } from '../../logic/yearText.js';
import { MONTHS } from '../../logic/planMath.js';
import { renderFixedSection } from '../plan/fixedSection.js';
import { renderVariableSection } from '../plan/variableSection.js';

const TEXT = {
  income: { title: 'Entrate', list: 'Voci' },
  fixed: { title: 'Spese fisse', list: 'Voci' },
  variable: { title: 'Spese variabili', list: 'Budget per categoria' },
};
let before = null;   // libero mensile all'apertura della pagina: { key, free }

function freeBand(free, key) {
  const old = before?.key === key && before.free !== free ? before.free : null;
  const diff = old == null ? 0 : free - old;
  return `
    <div class="free-band" aria-live="polite">
      <span>Libero mensile</span>
      <span class="free-band-value">
        ${old != null ? `<s>${formatMoney(old)}</s>` : ''}
        <b class="${free < 0 ? 'free-band-bad' : ''}">${formatMoney(free)}</b>
        ${old != null ? `<span class="free-band-diff">${diff > 0 ? '+' : '−'}${formatMoney(Math.abs(diff))}</span>` : ''}
      </span>
    </div>`;
}

function rowHtml(r, kind) {
  const name = MONTHS[r.month];
  const right = r.real == null ? `<span class="muted">${formatMoney(r.planned)}</span>`
    : `<b class="${r.over && kind !== 'income' ? 'mid' : ''}">${formatMoney(r.real)}</b> <span class="muted">di ${formatMoney(r.planned)}</span>`;
  const inner = `
    <span class="months-row-name${r.state === 'tracked' ? '' : ' muted'}">${name}</span>
    <span class="progress${r.over && kind !== 'income' ? ' progress--mid' : ''}"><span class="progress-bar progress-bar--thin"><span style="width:${r.pct}%"></span></span></span>
    <span class="months-row-amount">${right}</span>`;
  return r.state === 'tracked'
    ? `<a class="months-row" href="#/mese/${r.period}" aria-label="${esc(name)}: apri il mese">${inner}</a>`
    : `<div class="months-row">${inner}</div>`;
}

function partPage(kind) {
  const T = TEXT[kind];
  const render = async (el, arg = '', again = false) => {
    const year = await getActiveYear();
    const y = await loadYear(year);
    const key = `${kind}-${year}`;
    const free = planLines(y.calc).free;
    if (!again) before = { key, free };
    setPageTitle(T.title);
    if (arg === 'mese') setPageBack({ href: '#/mese', label: 'Mese' });
    const part = y.parts[kind];
    const rows = monthRows(year, part.planned, part.actual, y.range);
    const s = part.summary;
    el.innerHTML = `
      <p class="muted small months-year">${year}</p>
      ${freeBand(free, key)}
      <div class="panel panel--pad months-sum">
        <span>${esc(partSentence(kind, s, formatMoney))}${s.tracked ? ` ${sinceWord(y.range)}` : ''}</span>
        ${s.tracked ? `<span class="progress"><span class="progress-bar"><span style="width:${s.pct}%"></span></span></span>` : ''}
      </div>
      <h2 class="section-title">Mese per mese</h2>
      <div class="panel months-list">${rows.map((r) => rowHtml(r, kind)).join('')}</div>
      <h2 class="section-title">${T.list}</h2>
      <div data-list></div>
      ${kind === 'variable' ? '<p class="muted small">Tocca una categoria per cambiare il budget: la cifra in alto si aggiorna subito.</p>' : ''}`;
    const list = el.querySelector('[data-list]');
    const refresh = async () => { const sy = window.scrollY; await render(el, arg, true); window.scrollTo(0, sy); };
    if (kind === 'variable') renderVariableSection(list, y, refresh);
    else await renderFixedSection(list, y, refresh, kind);
  };
  return (el, arg) => render(el, arg, false);
}

export const renderIncome = partPage('income');
export const renderFixed = partPage('fixed');
export const renderVariable = partPage('variable');
