// Messaggio in basso con «Annulla» (tela U1e, SistemaAnnulla): sparisce da solo dopo ms; la barretta
// mostra il tempo che resta, solo se c'è Annulla (una conferma semplice non ha barretta). Uno alla volta: un messaggio nuovo chiude il precedente.

import { esc } from './dom.js';

let current = null;

// Chiude il messaggio aperto (all'apertura di un pannello dal basso, per non coprirlo).
export const closeToast = () => current?.close();

export function showToast({ text, sub = '', action = 'Annulla', onAction, ms = 5000 }) {
  current?.close();
  const box = document.createElement('div');
  box.className = 'toast';
  box.setAttribute('role', 'status');
  box.innerHTML = `
    <span class="toast-row">
      <span class="toast-body"><span class="toast-text">${esc(text)}</span>${sub ? `<span class="toast-sub">${esc(sub)}</span>` : ''}</span>
      ${onAction ? `<button type="button" class="toast-btn">${esc(action)}</button>` : ''}
    </span>
    ${onAction ? `<span class="toast-time" aria-hidden="true"><span style="animation-duration:${ms}ms"></span></span>` : ''}`;
  const timer = setTimeout(() => close(), ms);
  function close() {
    clearTimeout(timer);
    box.remove();
    if (current?.box === box) current = null;
  }
  box.querySelector('.toast-btn')?.addEventListener('click', async () => { close(); await onAction(); });
  document.body.append(box);
  current = { box, close };
  return current;
}
