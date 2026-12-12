// Pannello dal basso (componente 10): fondo scuro, maniglia, titolo, Chiudi.
// Si chiude con Chiudi, Esc o tocco sul fondo; il focus torna dove era.

import { esc } from './dom.js';
import { ICONS } from './icons.js';

export function openSheet({ title, content, onClose }) {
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
  function close() {
    document.removeEventListener('keydown', onKey);
    back.remove();
    document.body.style.overflow = '';
    returnTo?.focus?.();
    onClose?.();
  }
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  back.querySelector('[data-close]').addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.body.style.overflow = 'hidden';
  document.body.append(back);
  back.querySelector('[data-close]').focus();
  return { close, body };
}
