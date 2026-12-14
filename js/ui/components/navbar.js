// Barra di navigazione: E ora? · Piano · + · Progressi · Altro (componente 2 della tela).
// Le voci sono le schermate con `nav`; il + sta al centro e chiama onAdd.

import { esc } from './dom.js';
import { ICONS } from './icons.js';

export function createNavbar({ screens, onAdd }) {
  const nav = document.createElement('nav');
  nav.className = 'navbar';
  nav.setAttribute('aria-label', 'Sezioni');
  const links = screens.filter((s) => s.nav).map((s) =>
    `<a href="#/${s.id}" data-id="${s.id}">${ICONS[s.icon] || ''}${esc(s.label)}</a>`);
  links.splice(2, 0, `<button type="button" class="fab" aria-label="Aggiungi">${ICONS.plus}</button>`);
  nav.innerHTML = links.join('');
  nav.querySelector('.fab').addEventListener('click', onAdd);
  return nav;
}

export function setActive(nav, id) {
  for (const a of nav.querySelectorAll('a')) {
    if (a.dataset.id === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}
