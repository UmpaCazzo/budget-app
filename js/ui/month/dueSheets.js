// E ora? · pannelli dal basso (tela «tocco su Pagata»): Pagata / Arrivato / Fatto con importo reale e giorno;
// riga di «Più avanti nel mese» → Pagata o Salta.

import { esc, formatMoney, parseMoney, centsToInput } from '../components/dom.js';
import { openSheet } from '../components/sheet.js';
import { createSeg } from '../components/controls.js';
import { addDays } from '../../logic/dueMath.js';
import { dayLabel, doneVerb, kindWord } from '../../logic/dueText.js';

const WHEN = [{ value: 'today', label: 'Oggi' }, { value: 'yesterday', label: 'Ieri' }, { value: 'other', label: 'Altro giorno' }];
const AMOUNT_LABEL = { Pagata: 'Importo pagato', Arrivato: 'Importo arrivato', Fatto: 'Importo versato' };

// onSave(cents positivi, 'aaaa-mm-gg') salva; il pannello si chiude prima.
export function openDoneSheet({ due, name, today, onSave }) {
  const verb = doneVerb(due);
  let when = 'today';
  const sheet = openSheet({
    title: `${name} · ${verb.toLowerCase()}`,
    content: `
      <p class="muted">${esc(kindWord(due))} del ${esc(dayLabel(due.dueDate))} · previsti ${formatMoney(Math.abs(due.expectedAmount))}</p>
      <div class="field"><label for="due-amount">${AMOUNT_LABEL[verb]}</label>
        <label class="amount-in"><input id="due-amount" inputmode="decimal" value="${esc(centsToInput(Math.abs(due.expectedAmount)).replace(/,00$/, ''))}"><span aria-hidden="true">€</span></label>
        <p class="field-error" role="alert" hidden></p></div>
      <div class="field"><span class="list-label" id="due-when">Quando</span><div data-when></div>
        <input type="date" id="due-date" max="${esc(today)}" value="${esc(addDays(today, -2))}" hidden aria-label="Giorno"></div>
      <button type="button" class="btn btn--primary btn--block" data-save>Segna ${esc(verb.toLowerCase())}</button>`,
  });
  const b = sheet.body;
  const date = b.querySelector('#due-date');
  const seg = createSeg({ options: WHEN, value: when, full: true, onChange: (v) => { when = v; date.hidden = v !== 'other'; } });
  seg.setAttribute('aria-labelledby', 'due-when');
  b.querySelector('[data-when]').replaceWith(seg);
  const input = b.querySelector('#due-amount');
  const err = b.querySelector('.field-error');
  b.querySelector('[data-save]').addEventListener('click', async () => {
    const cents = parseMoney(input.value);
    if (cents === null || cents <= 0) {
      err.hidden = false;
      err.textContent = 'Importo: scrivi una cifra, ad esempio 68';
      input.focus();
      return;
    }
    const day = when === 'today' ? today : when === 'yesterday' ? addDays(today, -1) : (date.value || today);
    sheet.close({ restoreFocus: false });
    await onSave(cents, day > today ? today : day);
  });
}

// Riga di «Più avanti»: due tasti, come sulla scheda.
export function openLaterSheet({ due, name, sub, onDone, onSkip }) {
  const sheet = openSheet({
    title: name,
    content: `
      <p class="sheet-value">${formatMoney(Math.abs(due.expectedAmount))}</p>
      <p class="muted">${esc(kindWord(due))} del ${esc(dayLabel(due.dueDate))}${sub ? ` · ${esc(sub)}` : ''}</p>
      <div class="todo-actions">
        <button type="button" class="btn btn--primary" data-done>${esc(doneVerb(due))}</button>
        <button type="button" class="btn btn--ghost" data-skip>Salta</button>
      </div>`,
  });
  sheet.body.querySelector('[data-done]').addEventListener('click', () => { sheet.close({ restoreFocus: false }); onDone(); });
  sheet.body.querySelector('[data-skip]').addEventListener('click', () => { sheet.close({ restoreFocus: false }); onSkip(); });
}
