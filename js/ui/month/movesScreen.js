// Movimenti (tavola 8 U2b): pagina figlia del Mese (#/movimenti o #/movimenti/aaaa-mm). Cerca, filtri
// Tutti · Spese · Entrate · Categoria, elenco per giorno con totale; tocco → correzione nel pannello.

import { esc, formatMoney } from '../components/dom.js';
import { setPageTitle, setPageBack, setPageAction } from '../components/pageHead.js';
import { createSeg } from '../components/controls.js';
import { openSheet } from '../components/sheet.js';
import { createTilePicker } from '../components/tilePicker.js';
import { categoryLabel } from '../../themes/themes.js';
import { loadMonth } from '../../logic/month.js';
import { addDays } from '../../logic/dueMath.js';
import { monthTitle, dayHead } from '../../logic/monthText.js';
import { moveRow, bindMoves } from './moveRows.js';
import { openAdd } from './addSheet.js';

const FILTERS = [{ value: 'all', label: 'Tutti' }, { value: 'out', label: 'Spese' }, { value: 'in', label: 'Entrate' }, { value: 'cat', label: 'Categoria' }];

export async function renderMoves(el, arg = '') {
  const ctx = await loadMonth(/^\d{4}-\d{2}$/.test(arg) ? arg : null);
  const state = { q: '', filter: 'all', categoryId: null };
  setPageTitle('Movimenti');
  setPageBack({ href: ctx.current ? '#/mese' : `#/mese/${ctx.shown}`, label: monthTitle(ctx.shown, ctx.period) });
  setPageAction({ label: '+ Spesa', onClick: openAdd });
  const refresh = async () => { const y = window.scrollY; el.innerHTML = ''; await renderMoves(el, arg); window.scrollTo(0, y); };
  const yesterday = addDays(ctx.today, -1);

  el.insertAdjacentHTML('beforeend', `
    <div class="field"><label class="sr-only" for="mv-search">Cerca</label>
      <input id="mv-search" type="search" placeholder="Cerca per nota o categoria"></div>
    <div data-filters></div>
    <div data-list></div>
    <p class="muted small">Tocca un movimento per correggerlo nel pannello dal basso.</p>`);
  const list = el.querySelector('[data-list]');

  const pickCategory = () => {
    const sheet = openSheet({ title: 'Categoria', content: '' });
    sheet.body.append(createTilePicker({
      groups: ctx.categories.filter((g) => !g.parentId && !g.archived).map((g, k) => ({
        title: categoryLabel(g), cat: (k % 8) + 1,
        tiles: ctx.categories.filter((c) => c.parentId === g.id && !c.archived).map((c) => ({ value: c.id, label: categoryLabel(c) })),
      })),
      selected: state.categoryId,
      onPick: (id) => { state.categoryId = id; sheet.close(); draw(); },
    }));
  };

  const draw = () => {
    const q = state.q.toLowerCase();
    const label = (t) => { const c = ctx.catById.get(t.categoryId); return c ? categoryLabel(c) : ''; };
    const shown = ctx.moves.filter((t) => (state.filter !== 'out' || t.amount < 0) && (state.filter !== 'in' || t.amount > 0)
      && (state.filter !== 'cat' || !state.categoryId || t.categoryId === state.categoryId)
      && (!q || `${t.note || ''} ${label(t)}`.toLowerCase().includes(q)));
    const days = [...new Set(shown.map((t) => t.date))];
    const chosen = state.filter === 'cat' && state.categoryId ? ctx.catById.get(state.categoryId) : null;
    list.innerHTML = `${chosen ? `<p class="small">Categoria: <strong>${esc(categoryLabel(chosen))}</strong> · <button type="button" class="btn btn--text" data-recat>cambia</button></p>` : ''}
      ${days.length ? days.map((d) => {
    const rows = shown.filter((t) => t.date === d);
    const tot = rows.reduce((s, t) => s + t.amount, 0);
    return `<div class="section-row"><h2 class="section-title month-day">${esc(dayHead(d, ctx.today, yesterday))}</h2>
        <span class="muted small">${tot > 0 ? '+' : tot < 0 ? '−' : ''}${formatMoney(Math.abs(tot))}</span></div>
      <div class="panel">${rows.map((t) => moveRow(t, ctx)).join('')}</div>`;
  }).join('') : `<div class="panel panel--pad"><p class="muted">${ctx.moves.length ? 'Nessun movimento con questi filtri.' : 'Nessun movimento in questo mese.'}</p></div>`}`;
    list.querySelector('[data-recat]')?.addEventListener('click', pickCategory);
    bindMoves(list, ctx, refresh);
  };

  const seg = createSeg({ options: FILTERS, value: state.filter, full: true, onChange: (v) => {
    state.filter = v;
    if (v === 'cat' && !state.categoryId) pickCategory(); else draw();
  } });
  seg.setAttribute('aria-label', 'Filtra i movimenti');
  el.querySelector('[data-filters]').replaceWith(seg);
  el.querySelector('#mv-search').addEventListener('input', (e) => { state.q = e.target.value.trim(); draw(); });
  draw();
}
