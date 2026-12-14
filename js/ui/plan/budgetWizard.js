// Piano · modulo a passi del budget di una spesa variabile (tela U1e): importo, uguale ogni mese?,
// mesi diversi (solo se no), riepilogo con barrette. Budget esistente: si apre sul riepilogo; "cambia"
// porta al passo e poi torna lì.

import { esc, formatMoney, centsToInput, parseMoney } from '../components/dom.js';
import { openWizard } from '../components/wizard.js';
import { openSheet } from '../components/sheet.js';
import { categoryLabel } from '../../themes/themes.js';
import { saveVariableBudget } from '../../logic/plan.js';
import { MONTHS, MONTHS_LONG, sum } from '../../logic/planMath.js';
import {
  STEP_NUMBER, STEP_TOTAL, prevBudgetStep, nextBudgetStep, initialBudgetDraft, hasBudget, setBase, setSame,
  setMonth, resetMonths, budgetStepError, draftMonths, budgetHero, differentText, budgetBars,
} from '../../logic/budgetWizard.js';

const node = (html) => { const d = document.createElement('div'); d.className = 'wizard-step'; d.innerHTML = html; return d; };
const plain = (cents) => (cents ? centsToInput(cents).replace(/,00$/, '') : '');
const INI = 'GFMAMGLASOND';

// p: piano dell'anno; category: categoria variabile; cat: colore del gruppo (1–8); onDone(): ridisegna.
export function openBudgetWizard({ p, category, cat = 1, onDone }) {
  const budget = p.budgets.find((b) => b.categoryId === category.id) || null;
  const existing = hasBudget(budget?.months);
  const name = categoryLabel(category);
  let draft = initialBudgetDraft(budget);
  let step = existing ? 'summary' : 'amount';
  let fromSummary = false;
  let error = '';

  const go = (s) => { step = s; error = ''; draw(); };
  const finish = () => { wiz.close(); onDone?.(); };
  const back = () => {
    if (fromSummary && step !== 'summary') { fromSummary = false; return go('summary'); }
    const prev = existing && step === 'summary' ? null : prevBudgetStep(draft, step);
    if (!prev) return wiz.close();
    go(prev);
  };
  const forward = () => {
    const err = budgetStepError(step, draft);
    if (err) { error = err; return draw(); }
    if (fromSummary) { fromSummary = false; return go('summary'); }
    go(nextBudgetStep(draft, step));
  };
  const wiz = openWizard({ onBack: back });

  const chosen = (extra) => `<div class="wizard-chosen"><span class="item-icon cat${cat}" aria-hidden="true">${esc((name.trim()[0] || '?').toUpperCase())}</span>
    <span><strong>${esc(name)}</strong>${extra ? ` · ${esc(extra)}` : ''}</span></div>`;
  const head = (q) => `<div class="wizard-head"><span class="wizard-kicker">Budget spese variabili</span><h1 class="wizard-q">${esc(q)}</h1></div>`;
  const errHtml = () => `<p class="field-error" role="alert"${error ? '' : ' hidden'}>${esc(error)}</p>`;
  const nextBtn = (label = 'Avanti') => `<div class="wizard-foot">${errHtml()}<button type="button" class="btn btn--primary btn--block" data-next>${esc(label)}</button></div>`;
  const hideError = (el) => { const e = el.querySelector('.field-error'); if (e) e.hidden = true; };

  const views = {
    amount() {
      const el = node(chosen('') + head(`Quanto spendi al mese per ${name}?`) + `
        <label class="amount-in"><input id="bw-amount" inputmode="decimal" value="${esc(plain(draft.base))}" placeholder="0" aria-label="Importo al mese in euro" data-autofocus><span aria-hidden="true">€</span></label>
        <p class="wizard-hint">Basta una stima: meglio un po' più alta del vero. Se in qualche mese spendi diverso, lo dici al passo dopo.</p>` + nextBtn());
      const input = el.querySelector('#bw-amount');
      const read = () => { const c = parseMoney(input.value); draft = setBase(draft, c === null ? -1 : c); hideError(el); };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { read(); forward(); } });
      el.querySelector('[data-next]').addEventListener('click', () => { read(); forward(); });
      return el;
    },

    same() {
      const opts = [
        [true, `Sì, sempre ${formatMoney(draft.base)}`, 'vai al riepilogo'],
        [false, 'No, cambia in alcuni mesi', 'per esempio a dicembre o in vacanza'],
      ];
      const el = node(chosen(`${formatMoney(draft.base)} al mese`) + head('È uguale ogni mese?') + `<div class="choice-list">${opts.map(([v, t, s]) => `
        <button type="button" class="choice" data-same="${v}" aria-pressed="${draft.same === v}">
          <span class="choice-body"><span class="choice-title">${esc(t)}</span><span class="choice-sub">${esc(s)}</span></span>
        </button>`).join('')}</div>`);
      el.querySelectorAll('[data-same]').forEach((b) => b.addEventListener('click', () => {
        draft = setSame(draft, b.dataset.same === 'true');
        if (draft.same) { fromSummary = false; return go('summary'); }
        go('months'); // con "cambia" il passo dei mesi torna poi al riepilogo
      }));
      return el;
    },

    months() {
      const el = node(chosen(`di solito ${formatMoney(draft.base)}`) + head('Quali mesi sono diversi?') + `
        <p class="wizard-note">Di solito ${esc(formatMoney(draft.base))}. Tocca un mese e scrivi la cifra giusta.</p>
        <div class="month-cells">${MONTHS.map((m, k) => `
          <label class="month-cell"><span>${m.toLowerCase()}</span>
            <input inputmode="decimal" data-month="${k}" value="${esc(plain(draft.months[k]) || '0')}" aria-label="${MONTHS_LONG[k]}, euro"></label>`).join('')}</div>
        <button type="button" class="btn btn--text month-reset" data-reset>Rimetti tutti a ${esc(formatMoney(draft.base))}</button>
        <p class="wizard-note month-total" data-total></p>` + nextBtn());
      const paint = () => {
        el.querySelectorAll('[data-month]').forEach((i) => i.closest('.month-cell').classList.toggle('month-cell--diff', draft.months[i.dataset.month] !== draft.base));
        el.querySelector('[data-total]').textContent = `Nell'anno: ${formatMoney(sum(draft.months))}`;
      };
      el.querySelectorAll('[data-month]').forEach((i) => {
        i.addEventListener('focus', () => i.select());
        i.addEventListener('input', () => { const c = parseMoney(i.value); draft = setMonth(draft, Number(i.dataset.month), c === null ? -1 : c); hideError(el); paint(); });
      });
      el.querySelector('[data-reset]').addEventListener('click', () => {
        draft = resetMonths(draft);
        el.querySelectorAll('[data-month]').forEach((i) => { i.value = plain(draft.base) || '0'; });
        paint();
      });
      el.querySelector('[data-next]').addEventListener('click', forward);
      paint();
      return el;
    },

    summary() {
      const months = draftMonths(draft);
      const h = budgetHero(months);
      const bars = budgetBars(months, draft.base);
      const label = `${name}: ${draft.same ? `${formatMoney(draft.base)} ogni mese` : `di solito ${formatMoney(draft.base)}, ${differentText(months, draft.base).toLowerCase()}`}`;
      const rows = [
        ['amount', 'Di solito', `${formatMoney(draft.base)} al mese`],
        draft.same ? ['same', 'Mesi', 'Uguale ogni mese'] : ['months', 'Mesi diversi', differentText(months, draft.base)],
      ];
      const el = node(`
        ${existing ? `<div class="wizard-chosen"><span class="item-icon item-icon--big cat${cat}" aria-hidden="true">${esc((name.trim()[0] || '?').toUpperCase())}</span>
          <h1 class="wizard-q wizard-q--title">${esc(name)}</h1></div>` : head('Tutto giusto?')}
        <div class="hero wizard-hero"><span class="hero-label">${esc(h.label)}</span><span class="hero-value">${esc(h.value)}</span><span class="hero-sub">${esc(h.sub)}</span></div>
        <div class="panel panel--pad bars-box">
          <div class="bars" role="img" aria-label="${esc(label)}">${bars.map((b) => `
            <span class="bar${b.diff ? ' bar--diff' : ''}"><i>${b.diff ? Math.round(b.value / 100) : ''}</i><span style="height:${Math.round(b.height * 0.8)}%"></span></span>`).join('')}</div>
          <div class="bars-lbl" aria-hidden="true">${INI.split('').map((l) => `<span>${l}</span>`).join('')}</div>
        </div>
        <div class="panel">${rows.map(([s, l, v]) => `
          <button type="button" class="item summary-row" data-change="${s}">
            <span class="item-body"><span class="item-sub">${esc(l)}</span><span class="item-title">${esc(v)}</span></span>
            <span class="summary-change">cambia</span>
          </button>`).join('')}</div>
        <div class="wizard-foot">${errHtml()}
          <div class="wizard-actions">
            <button type="button" class="btn btn--primary" data-save>${existing ? 'Salva' : 'Salva il budget'}</button>
            ${existing ? '<button type="button" class="btn btn--ghost" data-remove>Togli il budget</button>' : ''}
          </div>
        </div>`);
      el.querySelectorAll('[data-change]').forEach((b) => b.addEventListener('click', () => { fromSummary = true; go(b.dataset.change); }));
      el.querySelector('[data-save]').addEventListener('click', async () => {
        try { await saveVariableBudget(p.year, category.id, months, budget); finish(); } catch (e) { error = e.message; draw(); }
      });
      el.querySelector('[data-remove]')?.addEventListener('click', () => {
        const sheet = openSheet({
          title: `Togliere il budget di ${name}?`,
          content: `<p class="muted">La categoria resta in elenco con «Nessun budget» e puoi impostarlo quando vuoi.</p>
            <div class="wizard-actions"><button type="button" class="btn btn--primary" data-yes>Togli</button>
            <button type="button" class="btn btn--ghost" data-no>Annulla</button></div>`,
        });
        sheet.body.querySelector('[data-no]').addEventListener('click', sheet.close);
        sheet.body.querySelector('[data-yes]').addEventListener('click', async () => {
          await saveVariableBudget(p.year, category.id, new Array(12).fill(0), budget);
          sheet.close();
          finish();
        });
      });
      return el;
    },
  };

  function draw() {
    const atStart = !existing && step === 'amount';
    const backLabel = atStart ? 'Annulla' : (existing && step === 'summary') ? 'Spese variabili' : 'Indietro';
    wiz.render({ backLabel, step: existing ? 0 : STEP_NUMBER[step], total: existing ? 0 : STEP_TOTAL, content: views[step]() });
  }
  draw();
}
