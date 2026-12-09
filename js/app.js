// Avvio dell'app e navigazione tra le schermate (router su hash: #/mese, #/piano, …).

import { openDb } from './db/db.js';
import { SCREENS, DEFAULT_SCREEN } from './ui/screens.js';
import { seedDefaultCategories } from './logic/categories.js';

const titleEl = document.getElementById('screen-title');
const screenEl = document.getElementById('screen');
const tabbarEl = document.getElementById('tabbar');

function renderTabbar() {
  tabbarEl.innerHTML = SCREENS.filter((s) => !s.hidden).map((s) =>
    `<a href="#/${s.id}" data-id="${s.id}"><span class="icon" aria-hidden="true">${s.icon}</span>${s.label}</a>`
  ).join('');
}

async function route() {
  const id = location.hash.replace(/^#\//, '') || DEFAULT_SCREEN;
  const screen = SCREENS.find((s) => s.id === id) || SCREENS.find((s) => s.id === DEFAULT_SCREEN);
  titleEl.textContent = screen.label;
  document.title = `${screen.label} · Budget`;
  for (const a of tabbarEl.querySelectorAll('a')) {
    if (a.dataset.id === (screen.parent || screen.id)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  screenEl.innerHTML = '';
  await screen.render(screenEl);
}

async function start() {
  renderTabbar();
  try {
    await openDb();
    await seedDefaultCategories();
  } catch (err) {
    screenEl.innerHTML = `<div class="card"><strong>Impossibile aprire il database.</strong><p class="muted">${err.message}</p></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  await route();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker non registrato', err));
  }
}

start();
