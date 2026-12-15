// Pannello dal basso (componente 10): fondo scuro, maniglia, titolo, Chiudi.
// Si chiude con Chiudi, Esc, tocco sul fondo o cambio di schermata (hashchange);
// il focus torna dove era, salvo dopo un cambio di schermata. Aprendosi chiude il messaggio con Annulla.

import { esc } from './dom.js';
import { ICONS } from './icons.js';
import { closeToast } from './toast.js';

export function openSheet({ title, content, onClose }) {
  closeToast();
  const back = document.createElement('div');
  back.className = 'sheet-backdrop';
  back.innerHTML = `
    <section class="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <span class="sheet-grip" aria-hidden="true"></span>
      <div class="sheet-head">
        <h2 class="sheet-title" id="sheet-title">${esc(title)}</h2>
        <button type="button" class="icon-btn" aria-label="Chiudi" data-close>${ICONS.close}</button>
      </div>
      <div class="sheet-body"></div>
    </section>`;
  const body = back.querySelector('.sheet-body');
  if (typeof content === 'string') body.innerHTML = content; else if (content) body.append(content);

  const returnTo = document.activeElement;
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  const onNav = () => close({ restoreFocus: false });
  let closed = false;
  function close({ restoreFocus = true } = {}) {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('hashchange', onNav);
    back.remove();
    document.body.style.overflow = '';
    if (restoreFocus) returnTo?.focus?.();
    onClose?.();
  }
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  back.querySelector('[data-close]').addEventListener('click', () => close());
  document.addEventListener('keydown', onKey);
  window.addEventListener('hashchange', onNav);
  document.body.style.overflow = 'hidden';
  document.body.append(back);
  back.querySelector('[data-close]').focus();
  return { close, body };
}
