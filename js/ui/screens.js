// Elenco delle schermate. nav: nella barra in basso (in quest'ordine); parent: voce della barra accesa.

import { exportAll } from '../db/db.js';
import { esc } from './components/dom.js';
import { ICONS } from './components/icons.js';
import { createSeg } from './components/controls.js';
import { MODES, getModeChoice, setModeChoice } from '../themes/mode.js';
import { renderCategories } from './categories/categoriesScreen.js';
import { renderPlan } from './plan/planScreen.js';
import { renderDetails } from './plan/detailsScreen.js';
import { renderIncome, renderFixed, renderVariable } from './plan/planParts.js';
import { renderPreview } from './more/previewScreen.js';
import { renderProgress } from './progress/progressScreen.js';
import { renderGoalDetail } from './progress/goalDetail.js';
import { renderNow } from './now/nowScreen.js';
import { renderDone } from './now/doneScreen.js';

function placeholder(text) {
  return (el) => {
    el.insertAdjacentHTML('beforeend', `<div class="panel panel--pad"><p class="muted">${text}</p></div>`);
  };
}

const MORE_LINKS = [
  ['categorie', 'Categorie', 'Gruppi e categorie'],
  ['movimenti', 'Movimenti', 'In arrivo'],
  ['analisi', 'Analisi', 'In arrivo'],
  ['import', 'Import', 'In arrivo'],
  ['impostazioni', 'Impostazioni', 'Aspetto e dati'],
  ['componenti', 'Anteprima componenti', 'Prova della pelle'],
];

function renderMore(el) {
  el.insertAdjacentHTML('beforeend', `<nav class="panel" aria-label="Altro">${MORE_LINKS.map(([id, title, sub]) => `
    <a class="item" href="#/${id}">
      <span class="item-body"><span class="item-title">${esc(title)}</span><span class="item-sub">${esc(sub)}</span></span>
      <span class="muted">${ICONS.chevron}</span>
    </a>`).join('')}</nav>`);
}

async function renderSettings(el) {
  const backup = await exportAll();
  const counts = Object.entries(backup.data).map(([name, rows]) => `<li>${esc(name)}: ${rows.length}</li>`).join('');
  el.insertAdjacentHTML('beforeend', `
    <section class="field"><label id="mode-label">Aspetto</label></section>
    <div class="panel panel--pad">
      <strong>Database</strong>
      <p class="muted">Versione schema ${backup.schemaVersion}. I dati restano solo su questo dispositivo.</p>
      <ul>${counts}</ul>
    </div>`);
  const seg = createSeg({ options: MODES, value: getModeChoice(), onChange: setModeChoice, full: true });
  seg.setAttribute('aria-labelledby', 'mode-label');
  el.querySelector('#mode-label').after(seg);
}

export const SCREENS = [
  { id: 'mese', label: 'E ora?', icon: 'now', nav: true, render: renderNow },
  { id: 'fatte', label: 'Fatte', parent: 'mese', render: renderDone },
  { id: 'piano', label: 'Piano', icon: 'plan', nav: true, render: renderPlan },
  { id: 'progressi', label: 'Progressi', icon: 'flag', nav: true, render: renderProgress },
  { id: 'altro', label: 'Altro', icon: 'more', nav: true, render: renderMore },
  { id: 'obiettivo', label: 'Obiettivo', parent: 'progressi', render: renderGoalDetail },
  { id: 'piano-dettagli', label: "Dettagli dell'anno", parent: 'piano', render: renderDetails },
  { id: 'piano-entrate', label: 'Entrate', parent: 'piano', render: renderIncome },
  { id: 'piano-fisse', label: 'Spese fisse', parent: 'piano', render: renderFixed },
  { id: 'piano-variabili', label: 'Spese variabili', parent: 'piano', render: renderVariable },
  { id: 'movimenti', label: 'Movimenti', parent: 'altro', render: placeholder('Elenco movimenti: in arrivo.') },
  { id: 'analisi', label: 'Analisi', parent: 'altro', render: placeholder('Previsto vs reale: in arrivo.') },
  { id: 'import', label: 'Import', parent: 'altro', render: placeholder('Import estratto conto: in arrivo.') },
  { id: 'impostazioni', label: 'Impostazioni', parent: 'altro', render: renderSettings },
  { id: 'categorie', label: 'Categorie', parent: 'altro', render: renderCategories },
  { id: 'componenti', label: 'Componenti', parent: 'altro', render: renderPreview },
];

export const DEFAULT_SCREEN = 'mese';
