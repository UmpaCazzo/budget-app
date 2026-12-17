// Elenco delle schermate. nav: nella barra in basso (in quest'ordine); parent: voce della barra accesa.

import { showToast } from './components/toast.js';
import { backupFileName } from '../logic/backup.js';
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
import { renderMonth } from './month/monthScreen.js';
import { renderDone } from './month/doneScreen.js';
import { renderMoves } from './month/movesScreen.js';

function placeholder(text) {
  return (el) => {
    el.insertAdjacentHTML('beforeend', `<div class="panel panel--pad"><p class="muted">${text}</p></div>`);
  };
}

// Altro (tavola 9 U2b): Categorie, Import, Impostazioni; «Anteprima componenti» a parte fino a T1.
const MORE_LINKS = [
  ['categorie', 'Categorie', 'Gruppi e categorie, Archiviate'],
  ['import', 'Import', 'Estratto conto CSV o Excel · Fase 2'],
  ['impostazioni', 'Impostazioni', 'Aspetto, Database, backup'],
];

const linkHtml = ([id, title, sub]) => `
    <a class="item" href="#/${id}">
      <span class="item-body"><span class="item-title">${esc(title)}</span>${sub ? `<span class="item-sub">${esc(sub)}</span>` : ''}</span>
      <span class="muted">${ICONS.chevron}</span>
    </a>`;

function renderMore(el) {
  el.insertAdjacentHTML('beforeend', `<nav class="panel" aria-label="Altro">${MORE_LINKS.map(linkHtml).join('')}</nav>
    <h2 class="list-label">Fino a T1</h2>
    <nav class="panel" aria-label="Prove">${linkHtml(['componenti', 'Anteprima componenti', ''])}</nav>`);
}

// Esporta i dati in un file JSON: sul telefono si apre la condivisione (salva, invia…), altrimenti si scarica.
async function exportFile() {
  const backup = await exportAll();
  const name = backupFileName(backup.exportedAt);
  const file = new File([JSON.stringify(backup, null, 2)], name, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; }
  } catch (err) {
    if (err.name === 'AbortError') return;
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast({ text: `File ${name} scaricato` });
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
      <button type="button" class="btn btn--ghost btn--block" data-export>Esporta dati (JSON)</button>
      <p class="muted small">Un file con tutto il budget, da salvare o condividere. Il ripristino arriva più avanti.</p>
    </div>`);
  el.querySelector('[data-export]').addEventListener('click', () => exportFile());
  const seg = createSeg({ options: MODES, value: getModeChoice(), onChange: setModeChoice, full: true });
  seg.setAttribute('aria-labelledby', 'mode-label');
  el.querySelector('#mode-label').after(seg);
}

// Barra (tavola 1 U2b): Mese · Anno · + · (Gioco, T2) · Altro. «Anno» apre per ora il Piano (id 'piano'):
// in U3b diventa la pagina Anno; Progressi è sua figlia fino ad allora.
export const SCREENS = [
  { id: 'mese', label: 'Mese', icon: 'month', nav: true, render: renderMonth },
  { id: 'piano', label: 'Anno', title: 'Piano', icon: 'plan', nav: true, render: renderPlan },
  { id: 'altro', label: 'Altro', icon: 'more', nav: true, render: renderMore },
  { id: 'fatte', label: 'Fatte', parent: 'mese', render: renderDone },
  { id: 'movimenti', label: 'Movimenti', parent: 'mese', render: renderMoves },
  { id: 'progressi', label: 'Progressi', parent: 'piano', render: renderProgress },
  { id: 'obiettivo', label: 'Obiettivo', parent: 'progressi', render: renderGoalDetail },
  { id: 'piano-dettagli', label: "Dettagli dell'anno", parent: 'piano', render: renderDetails },
  { id: 'piano-entrate', label: 'Entrate', parent: 'piano', render: renderIncome },
  { id: 'piano-fisse', label: 'Spese fisse', parent: 'piano', render: renderFixed },
  { id: 'piano-variabili', label: 'Spese variabili', parent: 'piano', render: renderVariable },
  { id: 'import', label: 'Import', parent: 'altro', render: placeholder('Import estratto conto: in arrivo.') },
  { id: 'impostazioni', label: 'Impostazioni', parent: 'altro', render: renderSettings },
  { id: 'categorie', label: 'Categorie', parent: 'altro', render: renderCategories },
  { id: 'componenti', label: 'Componenti', parent: 'altro', render: renderPreview },
];

export const DEFAULT_SCREEN = 'mese';
