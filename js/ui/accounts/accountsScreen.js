// Schermata Conti: elenco con saldo, nuovo conto, modifica, archivia/ripristina.

import { esc, formatMoney, today } from '../components/dom.js';
import { createForm } from '../components/form.js';
import {
  ACCOUNT_TYPES, accountTypeLabel, listAccounts, saveAccount, setAccountArchived, accountBalance,
} from '../../logic/accounts.js';

const FIELDS = [
  { name: 'name', label: 'Nome', type: 'text', required: true },
  { name: 'type', label: 'Tipo', type: 'select', options: ACCOUNT_TYPES },
  { name: 'openingBalance', label: 'Saldo iniziale (€)', type: 'money' },
  { name: 'openingDate', label: 'Data del saldo iniziale', type: 'date', required: true },
];

export async function renderAccounts(el) {
  const all = await listAccounts({ includeArchived: true });
  const active = all.filter((a) => !a.archived);
  const archived = all.filter((a) => a.archived);
  const balances = new Map(await Promise.all(active.map(async (a) => [a.id, await accountBalance(a)])));
  const total = [...balances.values()].reduce((s, v) => s + v, 0);

  const row = (a) => `
    <li class="row">
      <div class="grow">
        <strong>${esc(a.name)}</strong>
        <div class="muted small">${esc(accountTypeLabel(a.type))}</div>
      </div>
      ${a.archived ? '' : `<span class="amount">${formatMoney(balances.get(a.id))}</span>`}
      ${a.archived
        ? `<button data-restore="${a.id}">Ripristina</button>`
        : `<button data-edit="${a.id}">Modifica</button><button data-archive="${a.id}">Archivia</button>`}
    </li>`;

  el.innerHTML = `
    <p><a href="#/impostazioni">← Impostazioni</a></p>
    <div id="form-slot"></div>
    <div class="card">
      <div class="row"><h2 class="grow">Conti</h2><button class="primary" data-new>+ Nuovo</button></div>
      ${active.length ? `<ul class="list">${active.map(row).join('')}</ul>` : '<p class="muted">Nessun conto. Aggiungine uno.</p>'}
      ${active.length ? `<p class="row"><span class="grow">Totale</span><strong class="amount">${formatMoney(total)}</strong></p>` : ''}
    </div>
    ${archived.length ? `
      <details class="card"><summary>Archiviati (${archived.length})</summary>
        <ul class="list">${archived.map(row).join('')}</ul>
      </details>` : ''}`;

  const refresh = () => renderAccounts(el);
  const slot = el.querySelector('#form-slot');
  const openForm = (account) => {
    slot.replaceChildren(createForm({
      fields: FIELDS,
      values: account || { type: 'checking', openingBalance: 0, openingDate: today() },
      submitLabel: account ? 'Salva modifiche' : 'Crea conto',
      onSubmit: async (v) => { await saveAccount({ ...(account || {}), ...v }); await refresh(); },
      onCancel: () => slot.replaceChildren(),
    }));
    slot.querySelector('input')?.focus();
  };

  const byId = (id) => all.find((a) => a.id === id);
  el.querySelector('[data-new]').addEventListener('click', () => openForm(null));
  el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => openForm(byId(b.dataset.edit))));
  el.querySelectorAll('[data-archive]').forEach((b) => b.addEventListener('click', async () => {
    await setAccountArchived(byId(b.dataset.archive), true); await refresh();
  }));
  el.querySelectorAll('[data-restore]').forEach((b) => b.addEventListener('click', async () => {
    await setAccountArchived(byId(b.dataset.restore), false); await refresh();
  }));
}
