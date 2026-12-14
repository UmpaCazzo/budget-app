// Progressi · cuscinetto (tela B4): pannello «Su cosa si basa?» e schermata «Voglio mettere di più».

import { esc, formatMoney } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { openWizard } from '../components/wizard.js';
import { basisRows, cushionChoices } from '../../logic/goalText.js';

// Pannello dal basso con le 4 righe numerate.
export function openBasis({ monthSpend, pct, freeMonth }) {
  const rows = basisRows(monthSpend, pct, freeMonth);
  const sheet = openSheet({
    title: 'Su cosa si basa il cuscinetto',
    content: `<ol class="basis">${rows.map(([t, txt], k) => `
      <li><span class="basis-num" aria-hidden="true">${k + 1}</span><span><strong>${esc(t)}</strong><span class="muted">${esc(txt)}</span></span></li>`).join('')}</ol>
      <button type="button" class="btn btn--primary btn--block" data-ok>Ho capito</button>`,
  });
  sheet.body.querySelector('[data-ok]').addEventListener('click', () => sheet.close());
}

// Schermata intera con 50/60/75/100%. onCreate(pct) salva e chiude; la cifra «già da parte» la porta chi apre.
export function openMoreCushion({ freeMonth, pct = 50, onCreate, note = '', saveLabel = 'Crea il cuscinetto' }) {
  let chosen = pct;
  let busy = false;
  const wiz = openWizard({ onBack: () => wiz.close() });
  const choices = cushionChoices(freeMonth);

  const draw = () => {
    const el = document.createElement('div');
    el.className = 'wizard-step';
    el.innerHTML = `
      <div class="wizard-head"><span class="wizard-kicker">Cuscinetto</span>
        <h1 class="wizard-q">Quanto del tuo libero metti nel cuscinetto?</h1></div>
      <p class="wizard-hint">Ti avanzano ${formatMoney(freeMonth)} al mese, cioè ${formatMoney(freeMonth * 12)} in un anno (dal Piano). Partiamo dalla metà; puoi mettere di più.</p>
      <div class="choice-list" role="radiogroup" aria-label="Quota del cuscinetto">${choices.map((c) => `
        <button type="button" class="choice cushion-choice" role="radio" aria-checked="${c.pct === chosen}" aria-pressed="${c.pct === chosen}" data-pct="${c.pct}">
          <span class="cushion-pct">${esc(c.title)}</span>
          <span class="choice-body"><span class="choice-title">${esc(c.month)}</span><span class="choice-sub">${esc(c.year)}</span></span>
          <span class="cushion-left"><span class="choice-sub">Ti resta libero</span><strong class="${c.bad ? 'bad' : ''}">${esc(c.left)}</strong></span>
        </button>`).join('')}</div>
      <div class="wizard-foot"><button type="button" class="btn btn--primary btn--block" data-create>${esc(saveLabel)}</button>
        ${note ? `<p class="wizard-note">${esc(note)}</p>` : ''}</div>`;
    el.querySelectorAll('[data-pct]').forEach((b) => b.addEventListener('click', () => { chosen = Number(b.dataset.pct); draw(); }));
    el.querySelector('[data-create]').addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      await onCreate(chosen);
      wiz.close();
    });
    wiz.render({ backLabel: 'Indietro', content: el });
    el.querySelector(`[data-pct="${chosen}"]`)?.focus({ preventScroll: true });
  };
  draw();
}
