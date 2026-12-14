// Scelta a riquadri (tela U1d, passo 1): gruppi con titolo, riquadri con iniziale colorata e nome.
// groups: [{ title, cat, tiles: [{ value, label }] }] (cat 1–8 = colore); selected: valore già scelto;
// onPick(value); footer: HTML facoltativo sotto i riquadri.

import { esc } from './dom.js';

const initial = (s) => (String(s).trim()[0] || '?').toUpperCase();

export function createTilePicker({ groups, onPick, selected = null, footer = '' }) {
  const box = document.createElement('div');
  box.className = 'tile-picker';
  box.innerHTML = `${groups.filter((g) => g.tiles.length).map((g) => `
    ${g.title ? `<h2 class="tile-group">${esc(g.title)}</h2>` : ''}
    <div class="tiles">${g.tiles.map((t) => `
      <button type="button" class="tile" data-pick="${esc(t.value)}" aria-pressed="${t.value === selected}">
        <span class="item-icon cat${g.cat || 1}" aria-hidden="true">${esc(initial(t.label))}</span>${esc(t.label)}</button>`).join('')}
    </div>`).join('')}
    ${footer}`;
  box.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => onPick(b.dataset.pick)));
  return box;
}
