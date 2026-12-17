// Testata delle schermate (tela U0d): "‹ Voce madre" a sinistra, tasto d'azione a destra, titolo sotto
// (con un eventuale controllo sulla stessa riga del titolo).
// app.js la prepara a ogni cambio di schermata; la schermata può aggiungere il tasto d'azione.

import { esc } from './dom.js';
import { ICONS } from './icons.js';

const backEl = () => document.getElementById('page-back');
const actionEl = () => document.getElementById('page-action');

// back: { id, label } della schermata madre, oppure null.
export function setPageHead({ title, back }) {
  document.getElementById('screen-title').textContent = title;
  const b = backEl();
  b.hidden = !back;
  if (back) {
    b.href = `#/${back.id}`;
    b.innerHTML = `<span class="page-back-chev">${ICONS.chevron}</span>${esc(back.label)}`;
  }
  actionEl().replaceChildren();
  document.getElementById('title-action').replaceChildren();
}

// Tasto d'azione in alto a destra (es. "+ Conto").
export function setPageAction({ label, onClick }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'btn btn--text';
  btn.textContent = label;
  btn.addEventListener('click', onClick);
  actionEl().replaceChildren(btn);
  return btn;
}

// Titolo diverso da quello della barra (es. "Dettagli del 2027").
export function setPageTitle(title) {
  document.getElementById('screen-title').textContent = title;
}

// Controllo sulla riga del titolo, a destra (es. "‹ 2027 ›" nel Piano, U1e).
export function setTitleAction(node) {
  document.getElementById('title-action').replaceChildren(node);
}

// «‹ madre» diversa da quella dell'elenco (es. «‹ Febbraio» verso #/mese/2027-02).
export function setPageBack({ href, label }) {
  const b = backEl();
  b.hidden = false;
  b.href = href;
  b.innerHTML = `<span class="page-back-chev">${ICONS.chevron}</span>${esc(label)}`;
}
