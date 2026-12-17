// Avvio dell'app e navigazione tra le schermate (router su hash: #/mese, #/mese/aaaa-mm, #/piano, …).

import { openDb } from './db/db.js';
import { SCREENS, DEFAULT_SCREEN } from './ui/screens.js';
import { seedDefaultCategories } from './logic/categories.js';
import { applyMode, watchSystemMode } from './themes/mode.js';
import { createNavbar, setActive } from './ui/components/navbar.js';
import { openAdd } from './ui/month/addSheet.js';
import { setPageHead } from './ui/components/pageHead.js';

const screenEl = document.getElementById('screen');

const navbar = createNavbar({
  screens: SCREENS,
  onAdd: () => openSheet({
    title: 'Aggiungi',
    content: '<p class="muted">Inserimento rapido di spese ed entrate: in arrivo (B5).</p>',
  }),
});

async function route() {
  // #/schermata o #/schermata/argomento (es. #/obiettivo/<id>)
  const [id = DEFAULT_SCREEN, arg = ''] = (location.hash.replace(/^#\//, '') || DEFAULT_SCREEN).split('/');
  const screen = SCREENS.find((s) => s.id === id) || SCREENS.find((s) => s.id === DEFAULT_SCREEN);
  const parent = screen.parent && SCREENS.find((s) => s.id === screen.parent);
  setPageHead({ title: screen.title || screen.label, back: parent ? { id: parent.id, label: parent.label } : null });
  document.title = `${screen.label} · Budget`;
  setActive(navbar, screen.parent || screen.id);
  screenEl.innerHTML = '';
  window.scrollTo(0, 0);
  await screen.render(screenEl, decodeURIComponent(arg));
}

async function start() {
  applyMode();
  watchSystemMode();
  document.body.append(navbar);
  try {
    await openDb();
    await seedDefaultCategories();
  } catch (err) {
    screenEl.innerHTML = `<div class="panel panel--pad"><strong>Impossibile aprire il database.</strong><p class="muted">${err.message}</p></div>`;
    return;
  }
  window.addEventListener('hashchange', route);
  await route();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Service worker non registrato', err));
  }
}

start();
