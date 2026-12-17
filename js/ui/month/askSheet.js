// Domanda (tavola 4 U2b): dove vanno i soldi in più (avanzo di fine mese o entrata in più).
// Tutto al libero · Tutto da parte · Dividi (si scrive la parte al libero); da parte su cuscinetto o un obiettivo.
// «Decido dopo» chiude: la scheda resta in cima al Mese.

import { esc, formatMoney, parseMoney } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { showToast } from '../components/toast.js';
import { createSeg } from '../components/controls.js';
import { decideSurplus } from '../../logic/month.js';
import { splitSurplus } from '../../logic/monthMath.js';
import { askTitle, askSub, monthWord } from '../../logic/monthText.js';
import { dueName } from '../../logic/dues.js';

const CHOICES = [{ value: 'free', label: 'Tutto al libero' }, { value: 'save', label: 'Tutto da parte' }, { value: 'split', label: 'Dividi' }];

// ask: { kind, period, amount, due? }; ctx: da loadMonth (funds, period, sources); onDone() ridisegna.
export function openAsk({ ask, ctx, onDone }) {
  const funds = [...ctx.funds].sort((a, b) => (a.kind === 'cushion' ? -1 : b.kind === 'cushion' ? 1 : 0));
  let choice = 'free';
  let fundId = funds[0]?.id || null;
  const name = ask.due ? dueName(ask.due, ctx.sources) : '';
  const sheet = openSheet({
    title: askTitle(ask, formatMoney),
    content: `
      <p class="muted">${esc(askSub(ask, name, formatMoney))}</p>
      <div data-choice></div>
      <div class="field" data-split hidden><label for="ask-free">Al libero di ${esc(monthWord(ctx.period))}</label>
        <label class="amount-in"><input id="ask-free" inputmode="decimal" placeholder="0"><span aria-hidden="true">€</span></label>
        <p class="small muted" data-rest></p></div>
      <div class="field" data-where hidden><span class="list-label" id="ask-where">Da parte</span>
        ${funds.length ? `<div class="choice-list" role="radiogroup" aria-labelledby="ask-where">${funds.map((f) => `
          <button type="button" class="choice" role="radio" data-fund="${esc(f.id)}" aria-checked="${f.id === fundId}" aria-pressed="${f.id === fundId}">
            <span class="choice-body"><span class="choice-title">${esc(f.kind === 'cushion' ? 'Cuscinetto' : f.name)}</span></span>
          </button>`).join('')}</div>`
        : '<p class="small">Nessun cuscinetto né obiettivo: crealo in Anno, poi torna qui.</p>'}</div>
      <p class="field-error" role="alert" hidden></p>
      <button type="button" class="btn btn--primary btn--block" data-save>Conferma</button>
      <button type="button" class="btn btn--text btn--block" data-later>Decido dopo</button>`,
  });
  const b = sheet.body;
  const split = b.querySelector('[data-split]');
  const where = b.querySelector('[data-where]');
  const input = b.querySelector('#ask-free');
  const rest = b.querySelector('[data-rest]');
  const err = b.querySelector('.field-error');
  const toFree = () => (choice === 'split' ? parseMoney(input.value) ?? 0 : 0);
  const update = () => {
    split.hidden = choice !== 'split';
    where.hidden = choice === 'free';
    rest.textContent = `Da parte: ${formatMoney(Math.max(0, ask.amount - toFree()))}`;
    err.hidden = true;
  };
  const seg = createSeg({ options: CHOICES, value: choice, full: true, onChange: (v) => { choice = v; update(); } });
  seg.setAttribute('aria-label', 'Dove li metti');
  b.querySelector('[data-choice]').replaceWith(seg);
  b.querySelectorAll('[data-fund]').forEach((btn) => btn.addEventListener('click', () => {
    fundId = btn.dataset.fund;
    b.querySelectorAll('[data-fund]').forEach((x) => { const on = String(x === btn); x.setAttribute('aria-checked', on); x.setAttribute('aria-pressed', on); });
  }));
  input.addEventListener('input', update);
  b.querySelector('[data-later]').addEventListener('click', () => sheet.close());
  b.querySelector('[data-save]').addEventListener('click', async () => {
    let parts;
    try { parts = splitSurplus(ask.amount, choice, toFree()); } catch {
      err.hidden = false; err.textContent = `Al libero: da 0 a ${formatMoney(ask.amount)}`; input.focus(); return;
    }
    if (parts.toSave > 0 && !fundId) { err.hidden = false; err.textContent = 'Per mettere da parte serve un cuscinetto o un obiettivo'; return; }
    sheet.close({ restoreFocus: false });
    const undo = await decideSurplus(ask, { ...parts, fundId });
    const fund = funds.find((f) => f.id === fundId);
    const text = parts.toSave === 0 ? `${formatMoney(parts.toFree)} al libero`
      : parts.toFree === 0 ? `${formatMoney(parts.toSave)} ${fund?.kind === 'cushion' ? 'nel cuscinetto' : `in ${fund?.name}`}`
        : `${formatMoney(parts.toFree)} al libero · ${formatMoney(parts.toSave)} da parte`;
    showToast({ text, onAction: async () => { await undo(); await onDone(); } });
    await onDone();
  });
  update();
}
