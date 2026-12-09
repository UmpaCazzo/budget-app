// Elenco delle schermate. Ogni schermata avrà la sua cartella in /js/ui/ nei blocchi successivi;
// per ora sono segnaposto.

import { exportAll } from '../db/db.js';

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
      <h2>Database</h2>
      <p class="muted">Versione schema ${backup.schemaVersion}. I dati restano solo su questo dispositivo.</p>
      <ul>${counts}</ul>
    </div>`;
}

export const SCREENS = [
  { id: 'mese', label: 'Mese', icon: '📅', render: placeholder('Scadenze e spese del mese: in arrivo.') },
  { id: 'piano', label: 'Piano', icon: '🗂️', render: placeholder('Piano annuale: in arrivo.') },
  { id: 'movimenti', label: 'Movimenti', icon: '💳', render: placeholder('Elenco movimenti: in arrivo.') },
  { id: 'fondi', label: 'Fondi', icon: '🏦', render: placeholder('Fondi e risparmio: in arrivo.') },
  { id: 'analisi', label: 'Analisi', icon: '📊', render: placeholder('Previsto vs reale: in arrivo.') },
  { id: 'import', label: 'Import', icon: '📥', render: placeholder('Import estratto conto: in arrivo.') },
  { id: 'impostazioni', label: 'Impostazioni', icon: '⚙️', render: renderSettings },
];

export const DEFAULT_SCREEN = 'mese';
