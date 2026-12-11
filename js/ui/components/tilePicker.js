// Scelta a riquadri (stile comune dell'app): gruppi con titolo, riquadri con emoji e nome.
// groups: [{ title, tiles: [{ value, label, emoji }] }]; onPick(value); onCancel(); footer: HTML facoltativo.

import { esc } from './dom.js';

export function createTilePicker({ title, hint, groups, onPick, onCancel, footer = '' }) {
  const box = document.createElement('div');
  box.className = 'card picker';
  box.innerHTML = `
    <div class="row"><button type="button" class="icon" data-back aria-label="Indietro">‹</button><h2 class="grow">${esc(title)}</h2></div>
    ${hint ? `<p class="muted small">${esc(hint)}</p>` : ''}
    ${groups.filter((g) => g.tiles.length).map((g) => `
      ${g.title ? `<h3 class="picker-group">${esc(g.title)}</h3>` : ''}
      <div class="tiles">${g.tiles.map((t) => `
        <button type="button" class="tile" data-pick="${esc(t.value)}"><span class="tile-emoji" aria-hidden="true">${esc(t.emoji)}</span>${esc(t.label)}</button>`).join('')}
      </div>`).join('')}
    ${footer}`;
  box.querySelector('[data-back]').addEventListener('click', onCancel);
  box.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => onPick(b.dataset.pick)));
  return box;
}
