// Elenco delle schermate. hidden: raggiungibile solo da link (non compare nella barra).

import { exportAll } from '../db/db.js';
import { renderAccounts } from './accounts/accountsScreen.js';
import { renderCategories } from './categories/categoriesScreen.js';
import { renderPlan } from './plan/planScreen.js';

function placeholder(text) {
  return (el) => {
    el.innerHTML = `<div class="card"><p class="muted">${text}</p></div>`;
  };
}

async function renderSettings(el) {
  const backup = await exportAll();
  const counts = Object.entries(backup.data).map(([name, rows]) => `<li>${name}: ${rows.length}</li>`).join('');
  el.innerHTML = `
    <div class="card">
      <h2>Gestione</h2>
      <ul class="list">
        <li class="row"><a class="grow" href="#/conti">Conti →</a></li>
        <li class="row"><a class="grow" href="#/categorie">Categorie →</a></li>
      </ul>
    </div>
    <div class="card">
      <h2>Database</h2>
      <p class="muted">Versione schema ${backup.schemaVersion}. I dati restano solo su questo dispositivo.</p>
      <ul>${counts}</ul>
    </div>`;
}

export const SCREENS = [
  { id: 'mese', label: 'Mese', icon: '📅', render: placeholder('Scadenze e spese del mese: in arrivo.') },
  { id: 'piano', label: 'Piano', icon: '🗂️', render: renderPlan },
  { id: 'movimenti', label: 'Movimenti', icon: '💳', render: placeholder('Elenco movimenti: in arrivo.') },
  { id: 'fondi', label: 'Fondi', icon: '🏦', render: placeholder('Fondi e risparmio: in arrivo.') },
  { id: 'analisi', label: 'Analisi', icon: '📊', render: placeholder('Previsto vs reale: in arrivo.') },
  { id: 'import', label: 'Import', icon: '📥', render: placeholder('Import estratto conto: in arrivo.') },
  { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', render: renderSettings },
  { id: 'conti', label: 'Conti', icon: '', hidden: true, parent: 'impostazioni', render: renderAccounts },
  { id: 'categorie', label: 'Categorie', icon: '', hidden: true, parent: 'impostazioni', render: renderCategories },
];

export const DEFAULT_SCREEN = 'mese';
