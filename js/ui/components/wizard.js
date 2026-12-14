// Modulo a passi a schermo intero (tela U1d), riusabile: una domanda per schermata.
// In alto "‹ Indietro" (o "Annulla" / "‹ Spese fisse") e "3 di 5"; il contenuto lo dà chi lo usa.
// Il tasto Indietro del telefono chiama onBack, come il tasto in alto.

import { esc } from './dom.js';
import { ICONS } from './icons.js';

// onBack(): passo prima, o chiusura (decide chi usa il modulo).
export function openWizard({ onBack, onClose }) {
  const box = document.createElement('div');
  box.className = 'wizard';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.innerHTML = `
    <div class="wizard-inner">
      <div class="wizard-top">
        <button type="button" class="wizard-back"></button>
        <span class="wizard-progress"></span>
      </div>
      <div class="wizard-body"></div>
    </div>`;
  const back = box.querySelector('.wizard-back');
  const progress = box.querySelector('.wizard-progress');
  const body = box.querySelector('.wizard-body');
  let open = true;

  // Una voce nella cronologia: il tasto Indietro del telefono resta dentro il modulo.
  const onPop = () => { if (!open) return; history.pushState({ wizard: true }, ''); onBack(); };
  history.pushState({ wizard: true }, '');
  window.addEventListener('popstate', onPop);
  back.addEventListener('click', () => onBack());
  document.body.style.overflow = 'hidden';
  document.body.append(box);

  return {
    // backLabel: 'Annulla' (testo grigio) oppure etichetta con freccia; step/total: avanzamento (facoltativo).
    render({ backLabel, step, total, content }) {
      const plain = backLabel === 'Annulla';
      back.classList.toggle('wizard-back--plain', plain);
      back.innerHTML = plain ? 'Annulla' : `<span class="flip">${ICONS.chevron}</span>${esc(backLabel)}`;
      progress.innerHTML = total ? `<span class="wizard-dots" aria-hidden="true">${Array.from({ length: total }, (_, k) =>
        `<span class="${k + 1 === step ? 'on' : k + 1 < step ? 'done' : ''}"></span>`).join('')}</span>${step} di ${total}` : '';
      body.replaceChildren(content);
      box.scrollTop = 0;
      (body.querySelector('[data-autofocus]') || back).focus({ preventScroll: true });
    },
    close() {
      if (!open) return;
      open = false;
      window.removeEventListener('popstate', onPop);
      box.remove();
      document.body.style.overflow = '';
      if (history.state?.wizard) history.back();
      onClose?.();
    },
    el: box,
  };
}
