// Righe dei movimenti (Mese, Movimenti) e correzione nel pannello dal basso: importo, giorno, categoria, nota.
// Correggibili anche nei mesi passati. ctx: da loadMonth (categories, catById, today).

import { esc, formatMoney, parseMoney, centsToInput } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { showToast } from '../components/toast.js';
import { createTilePicker } from '../components/tilePicker.js';
import { categoryLabel } from '../../themes/themes.js';
import { saveMove } from '../../logic/month.js';
import { moveTag } from '../../logic/monthText.js';
import { MONTHS_LONG } from '../../logic/planMath.js';

const ICON = { income: 'cat1', fixed: 'cat5', variable: 'cat3', saving: 'cat7' };
const dayWord = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS_LONG[m - 1]}`; };
const signed = (t) => `${t.amount > 0 ? '+' : ''}${formatMoney(Math.abs(t.amount))}`;

// short: sotto il nome «Categoria · giorno» (Mese); altrimenti «Categoria · imprevista» (Movimenti, già per giorno).
export function moveRow(t, ctx, { short = false } = {}) {
  const c = ctx.catById.get(t.categoryId);
  const cat = c ? categoryLabel(c) : 'Senza categoria';
  const name = t.note || cat;
  const sub = [cat, short ? dayWord(t.date) : moveTag(t)].filter(Boolean).join(' · ');
  return `
    <button type="button" class="item" data-move="${esc(t.id)}">
      <span class="item-icon ${ICON[c?.type] || 'cat3'}" aria-hidden="true">${esc(name.slice(0, 1).toUpperCase())}</span>
      <span class="item-body"><span class="item-title">${esc(name)}</span><span class="item-sub">${esc(sub)}</span></span>
      <span class="item-amount${t.amount > 0 ? ' goal-good' : ''}">${signed(t)}</span>
    </button>`;
}

// Gruppi della griglia: entrate per un'entrata, spese (fisse e variabili) per una spesa.
function tileGroups(ctx, income) {
  const ok = (c) => !c.archived && (income ? c.type === 'income' : ['fixed', 'variable'].includes(c.type));
  return ctx.categories.filter((g) => !g.parentId && !g.archived).map((g, k) => ({
    title: categoryLabel(g), cat: (k % 8) + 1,
    tiles: ctx.categories.filter((c) => c.parentId === g.id && ok(c)).map((c) => ({ value: c.id, label: categoryLabel(c) })),
  }));
}

export function openMove(t, ctx, onDone) {
  let categoryId = t.categoryId;
  const label = () => { const c = ctx.catById.get(categoryId); return c ? categoryLabel(c) : 'Scegli'; };
  const sheet = openSheet({
    title: t.amount > 0 ? 'Correggi entrata' : 'Correggi spesa',
    content: `
      <div class="field"><label for="mv-amount">Importo</label>
        <label class="amount-in"><input id="mv-amount" inputmode="decimal" value="${esc(centsToInput(Math.abs(t.amount)).replace(/,00$/, ''))}"><span aria-hidden="true">€</span></label>
        <p class="field-error" role="alert" hidden></p></div>
      <div class="field"><label for="mv-date">Giorno</label><input type="date" id="mv-date" value="${esc(t.date)}" max="${esc(ctx.today)}"></div>
      <div class="field"><span class="list-label">Categoria</span>
        <button type="button" class="item" data-cat><span class="item-body"><span class="item-title" data-cat-label>${esc(label())}</span></span><span class="muted">cambia</span></button>
        <div data-picker hidden></div></div>
      <div class="field"><label for="mv-note">Nota</label><input id="mv-note" value="${esc(t.note || '')}" maxlength="80"></div>
      <button type="button" class="btn btn--primary btn--block" data-save>Salva</button>`,
  });
  const b = sheet.body;
  const picker = b.querySelector('[data-picker]');
  b.querySelector('[data-cat]').addEventListener('click', () => {
    picker.hidden = !picker.hidden;
    if (!picker.hidden) {
      picker.replaceChildren(createTilePicker({
        groups: tileGroups(ctx, t.amount > 0), selected: categoryId,
        onPick: (id) => { categoryId = id; b.querySelector('[data-cat-label]').textContent = label(); picker.hidden = true; },
      }));
    }
  });
  const input = b.querySelector('#mv-amount');
  const err = b.querySelector('.field-error');
  b.querySelector('[data-save]').addEventListener('click', async () => {
    const cents = parseMoney(input.value);
    if (cents === null || cents <= 0) { err.hidden = false; err.textContent = 'Importo: scrivi una cifra, ad esempio 42'; input.focus(); return; }
    const date = b.querySelector('#mv-date').value || t.date;
    const next = { ...t, amount: (t.amount > 0 ? 1 : -1) * cents, date: date > ctx.today ? ctx.today : date, categoryId, note: b.querySelector('#mv-note').value.trim() };
    sheet.close({ restoreFocus: false });
    await saveMove(next);
    showToast({ text: 'Movimento corretto', onAction: async () => { await saveMove(t); await onDone(); } });
    await onDone();
  });
}

// Tocco su una riga → correzione.
export function bindMoves(el, ctx, onDone) {
  const all = ctx.allMoves || ctx.moves;
  el.querySelectorAll('[data-move]').forEach((btn) => btn.addEventListener('click', () => {
    const t = all.find((x) => x.id === btn.dataset.move);
    if (t) openMove(t, ctx, onDone);
  }));
}
