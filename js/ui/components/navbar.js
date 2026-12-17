// Barra di navigazione (tavola 1 U2b): Mese · Anno · + · (Gioco) · Altro. Le voci sono le schermate con `nav`;
// il + è il terzo posto e chiama onAdd. Posti uguali: 4 a gioco spento, 5 con Gioco (T2).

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
  nav.classList.add(`navbar--${links.length}`);
  nav.querySelector('.fab').addEventListener('click', onAdd);
  return nav;
}

export function setActive(nav, id) {
  for (const a of nav.querySelectorAll('a')) {
    if (a.dataset.id === id) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}
