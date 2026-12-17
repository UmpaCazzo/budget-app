// Anno (tavola 5 U2b): ‹ anno ›, saldo 1° gennaio → 31 dicembre previsto (tocco corregge il 1° gennaio),
// «Il piano, al mese» con barra, Da parte, schede Entrate · Spese fisse · Spese variabili (→ 12 mesi),
// Per categoria (Mese | Da inizio anno). Anno vuoto: «Copia il piano» dall'anno prima.

import { esc, formatMoney, redraw } from '../components/dom.js';
import { createYearSwitch, createSeg } from '../components/controls.js';
import { createForm } from '../components/form.js';
import { openSheet } from '../components/sheet.js';
import { setTitleAction } from '../components/pageHead.js';
import { ICONS } from '../components/icons.js';
import { categoryLabel } from '../../themes/themes.js';
import { getActiveYear, setActiveYear, hasPlan, copyPlan, savePlanSettings } from '../../logic/plan.js';
import { loadYear } from '../../logic/year.js';
import { balanceLine, planLines, byCategory } from '../../logic/yearMath.js';
import { partSentence, overLine, startNote, balanceSplit, overCategory, sinceWord } from '../../logic/yearText.js';
import { MONTHS_LONG } from '../../logic/planMath.js';
import { savingsHtml, bindSavings } from './savingsCards.js';

const cap = (t) => t[0].toUpperCase() + t.slice(1);
let catView = 'month';   // Per categoria: 'month' | 'year', finché l'app resta aperta

export const PART_PAGES = [
  ['income', 'anno-entrate', 'Entrate'],
  ['fixed', 'anno-fisse', 'Spese fisse'],
  ['variable', 'anno-variabili', 'Spese variabili'],
];

function balanceHtml(b, year) {
  const note = startNote(b, year, formatMoney);
  const split = balanceSplit(b, formatMoney);
  return `
    <button type="button" class="panel year-balance" data-start aria-label="Saldo: tocca per correggere il 1° gennaio">
      <span class="year-balance-row">
        <span class="year-balance-col"><span class="year-label">1° gennaio</span><strong>${b.estimated ? '≈ ' : ''}${formatMoney(b.start)}</strong></span>
        <span class="muted" aria-hidden="true">→</span>
        <span class="year-balance-col year-balance-col--end"><span class="year-label">31 dicembre previsto</span><strong>${formatMoney(b.end)}</strong></span>
      </span>
      ${split ? `<span class="muted small">${esc(split)}</span>` : ''}
      ${note ? `<span class="muted small">${esc(note)}</span>` : ''}
    </button>`;
}

function planHtml(l) {
  const rows = [['fixed', '− Spese fisse', l.fixed], ['savings', '− Risparmio', l.savings], ['variable', '− Spese variabili', l.variable]];
  const over = overLine(l.over, formatMoney);
  return `
    <div class="panel panel--pad year-plan">
      <span class="year-label">Il piano, al mese</span>
      <span class="year-bar" aria-hidden="true">${['fixed', 'savings', 'variable', 'free'].map((k) => `<span class="yb-${k}" style="width:${l.bar[k]}%"></span>`).join('')}</span>
      <span class="year-plan-row year-plan-income"><strong>Entrate</strong><b>${formatMoney(l.income)}</b></span>
      ${rows.map(([k, label, v]) => `<span class="year-plan-row"><i class="yb-${k}"></i><span>${label}</span><span>${formatMoney(v)}</span></span>`).join('')}
      <span class="year-plan-row year-plan-total"><i class="yb-free"></i><strong>= Libero mensile</strong><b class="${l.free < 0 ? 'bad' : ''}">${formatMoney(l.free)}</b></span>
      ${over ? `<span class="year-over">${esc(over)}</span>` : ''}
    </div>`;
}

function partsHtml(y) {
  const title = y.range ? (y.range.to === 11 ? `Nel ${y.year}, ${sinceWord(y.range)}` : `${cap(sinceWord(y.range))} a oggi`) : `Nel ${y.year}`;
  return `
    <h2 class="section-title">${esc(title)}</h2>
    ${PART_PAGES.map(([kind, id, name]) => {
      const s = y.parts[kind].summary;
      const over = kind === 'variable' ? s.real > s.planned : kind === 'fixed' ? s.real > s.planned : false;
      return `
      <a class="panel panel--pad year-part" href="#/${id}">
        <span class="year-part-head"><strong>${esc(name)}</strong><span class="year-part-more">12 mesi ›</span></span>
        <span>${esc(partSentence(kind, s, formatMoney))}</span>
        ${s.tracked ? `<span class="progress${over ? ' progress--mid' : kind === 'fixed' ? ' progress--fund' : ''}"><span class="progress-bar"><span style="width:${s.pct}%"></span></span></span>` : ''}
      </a>`;
    }).join('')}`;
}

function categoriesHtml(y) {
  if (!y.range) return '';
  const months = catView === 'month' ? [y.range.to] : Array.from({ length: y.range.to + 1 }, (_, m) => m);
  const { rows, totalOk } = byCategory({ budgets: y.budgets, txs: y.txs, categories: y.categories, year: y.year, months });
  return `
    <h2 class="section-title">Per categoria</h2>
    <div data-cat-seg></div>
    <div class="panel">${rows.length ? rows.map((r) => `
      <a class="item year-cat" href="#/anno-variabili">
        <span class="year-cat-row"><strong>${esc(categoryLabel(r.category))}</strong>
          <span><b class="${r.over ? 'mid' : ''}">${formatMoney(Math.max(0, r.spent))}</b> <span class="muted">di ${formatMoney(r.planned)}</span></span></span>
        <span class="progress${r.over ? ' progress--mid' : ''}"><span class="progress-bar progress-bar--thin"><span style="width:${r.pct}%"></span></span></span>
        ${r.over ? `<span class="small mid">${esc(overCategory(r, totalOk, formatMoney))}</span>` : ''}
      </a>`).join('') : '<p class="muted panel--pad">Nessun budget per le spese variabili.</p>'}</div>`;
}

export async function renderYear(el) {
  const year = await getActiveYear();
  const y = await loadYear(year);
  const full = y.items.length + y.budgets.length > 0;
  const canCopy = !full && (await hasPlan(year - 1));
  const refresh = () => redraw(el, renderYear);
  setTitleAction(createYearSwitch(year, async (n) => { await setActiveYear(n); await refresh(); }));

  el.insertAdjacentHTML('beforeend', `
    ${canCopy ? `
      <div class="panel panel--pad">
        <div class="plan-empty">
          <span class="item-icon cat2">${ICONS.copy}</span>
          <span><strong>L'anno è vuoto</strong><span class="muted">Parti dal ${year - 1}: entrate, spese fisse e budget variabili, da ritoccare dopo.</span></span>
        </div>
        <button type="button" class="btn btn--primary btn--block" data-copy>Copia il piano dal ${year - 1}</button>
      </div>` : ''}
    ${balanceHtml(balanceLine(y.calc, y.startInfo), year)}
    ${planHtml(planLines(y.calc))}
    ${savingsHtml(y)}
    ${partsHtml(y)}
    ${categoriesHtml(y)}`);

  el.querySelector('[data-copy]')?.addEventListener('click', async () => { await copyPlan(year - 1, year); await refresh(); });
  const segSlot = el.querySelector('[data-cat-seg]');
  if (segSlot) {
    const options = [{ value: 'month', label: cap(MONTHS_LONG[y.range.to]) }, { value: 'year', label: 'Da inizio anno' }];
    const seg = createSeg({ options, value: catView, full: true, onChange: async (v) => { catView = v; await refresh(); } });
    seg.setAttribute('aria-label', 'Periodo di Per categoria');
    segSlot.replaceWith(seg);
  }
  el.querySelector('[data-start]').addEventListener('click', () => {
    const form = createForm({
      className: 'form',
      fields: [{ name: 'start', label: 'Saldo al 1° gennaio (€)', type: 'money', hint: 'Quanto avevi sul conto il 1° gennaio, soldi da parte compresi.' }],
      values: { start: y.settings.startBalance ?? y.startInfo.amount },
      submitLabel: 'Salva',
      onSubmit: async (v) => { await savePlanSettings(year, { ...y.settings, startBalance: v.start }); sheet.close(); await refresh(); },
    });
    const sheet = openSheet({ title: `Saldo al 1° gennaio ${year}`, content: form });
  });
  await bindSavings(el, refresh);
}
