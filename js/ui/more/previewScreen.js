// Anteprima dei 13 componenti comuni con dati di esempio (tela U0c), per provare la pelle
// sul telefono. Nessun dato reale: si toglie o si sposta quando le schermate li usano tutti.

import { groupHtml, bindGroups, createSeg, createSwitch } from '../components/controls.js';
import { openSheet } from '../components/sheet.js';
import { MODES, getModeChoice, setModeChoice } from '../../themes/mode.js';

const MONTHS = 'GFMAMGLASOND'.split('').map((l, i) => `<span${i === 7 ? ' class="warn"' : ''}>${l}</span>`).join('');
const BARS = [['Alimentari', '56%', 56, ''], ['Svago', '88%', 88, 'mid'], ['Ristoranti e bar', '112%', 100, 'bad'], ['Fondo Vacanze', '300 di 800 €', 38, 'fund']];
const item = (title, sub, amount, cat, ini) => `
  <button type="button" class="item"><span class="item-icon cat${cat}" aria-hidden="true">${ini}</span>
    <span class="item-body"><span class="item-title">${title}</span><span class="item-sub">${sub}</span></span>
    <span class="item-amount">${amount}</span></button>`;

export function renderPreview(el) {
  el.innerHTML = `
    <div data-slot="mode"></div>
    <button type="button" class="gamebar" aria-label="Apri i progressi">
      <span class="gamebar-top"><span class="gamebar-grade">Grado 3 · Navigatore</span><span class="gamebar-xp">340 / 450 XP</span></span>
      <span class="xp"><span style="width:45%"></span></span>
    </button>
    <button type="button" class="hero">
      <span class="hero-label">Libero al mese</span><span class="hero-value">420 €</span>
      <span class="hero-sub">Entrate 2.150 − uscite 1.730</span>
      <span class="months" aria-label="Tappe dei mesi: agosto sotto zero">${MONTHS}</span>
    </button>
    <div class="alert-box"><span class="alert-title">Agosto sotto zero</span>
      <span class="alert-main">−180 € <button type="button" class="btn" data-sheet>Sistema</button></span></div>
    <div class="todo"><span class="todo-kind">Scadenza · oggi</span><span class="todo-main"><span>Luce</span><span>68 €</span></span>
      <span class="todo-sub">Bolletta ogni 2 mesi</span>
      <div class="todo-actions"><button type="button" class="btn btn--primary">Pagata</button><button type="button" class="btn btn--ghost">Salta</button></div></div>
    <div class="todo todo--quiz"><span class="todo-kind">Quiz della settimana · +5 XP</span><span class="todo-main">3 domande sul tuo marzo</span>
      <span class="todo-sub">Un minuto, facoltativo</span>
      <div class="todo-actions"><button type="button" class="btn btn--primary">Gioca</button><button type="button" class="btn btn--ghost">Più tardi</button></div></div>
    <div class="todo todo--fund"><span class="todo-kind">Versamento · domani</span><span class="todo-main"><span>Vacanze</span><span>100 €</span></span>
      <span class="todo-sub">Fondo per luglio</span>
      <div class="todo-actions"><button type="button" class="btn btn--primary">Fatto</button><button type="button" class="btn btn--ghost">Salta</button></div></div>
    <div class="dots" aria-hidden="true"><span class="on"></span><span></span><span></span></div>
    <div class="panel">${[1, 2, 3, 4, 5, 6, 7, 8].map((c) => item(`Categoria ${c}`, 'mar 18 · conto corrente', '29 €', c, c)).join('')}</div>
    <div class="panel">
      ${groupHtml({ title: 'Casa', amount: '74 €/mese', open: true, body: item('Luce', '68 € · ogni 2 mesi', '34 €', 3, 'L') + item('Condominio', '120 € · ogni 3 mesi', '40 €', 3, 'C') })}
      ${groupHtml({ title: 'Auto e assicurazioni', amount: '96 €/mese', body: item('Bollo', '192 € · ogni anno', '16 €', 4, 'B') })}
    </div>
    <div data-slot="seg"></div>
    <div class="panel" data-slot="switch"></div>
    <div class="panel panel--pad">${BARS.map(([l, v, w, k]) => `
      <div class="progress${k ? ` progress--${k}` : ''}"><span class="progress-head"><span>${l}</span><span>${v}</span></span>
        <span class="progress-bar"><span style="width:${w}%"></span></span></div>`).join('')}</div>
    <div class="field"><label for="p-nome">Nome</label><input id="p-nome" value="Luce"></div>
    <div class="field"><label for="p-scad">Scadenza</label><input id="p-scad" placeholder="gg/mm" aria-invalid="true" aria-describedby="p-err">
      <span class="field-error" id="p-err">Manca la data della prima scadenza</span></div>
    <button type="button" class="btn btn--primary btn--block" data-sheet>Apri il pannello dal basso</button>
    <button type="button" class="btn btn--ghost btn--block">Annulla</button>
    <button type="button" class="btn btn--text">Vedi tutte le scadenze</button>`;

  const mode = createSeg({ options: MODES, value: getModeChoice(), onChange: setModeChoice, full: true, label: 'Aspetto' });
  el.querySelector('[data-slot="mode"]').replaceWith(mode);
  el.querySelector('[data-slot="seg"]').replaceWith(createSeg({ options: [{ value: 'out', label: 'Spesa' }, { value: 'in', label: 'Entrata' }], value: 'out', full: true, label: 'Tipo' }));
  el.querySelector('[data-slot="switch"]').append(createSwitch({ label: 'Gioco', on: true }), createSwitch({ label: 'Promemoria' }));
  bindGroups(el);
  el.querySelectorAll('[data-sheet]').forEach((b) => b.addEventListener('click', () => openSheet({
    title: 'Cambia importo',
    content: '<p class="sheet-value">68 €</p><button type="button" class="btn btn--primary btn--block">Salva</button>',
  })));
}
