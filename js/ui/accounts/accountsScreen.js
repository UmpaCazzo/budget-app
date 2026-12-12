// Schermata Conti (tela U0d): totale in testa, un conto per riga, archiviati in un gruppo apribile.
// Toccando un conto si apre il pannello dal basso con il modulo, Archivia o Ripristina.

import { esc, formatMoney, today } from '../components/dom.js';
import { createForm } from '../components/form.js';
import { openSheet } from '../components/sheet.js';
import { groupHtml, bindGroups } from '../components/controls.js';
import { ICONS } from '../components/icons.js';
import { setPageAction } from '../components/pageHead.js';
import {
  ACCOUNT_TYPES, accountTypeLabel, listAccounts, saveAccount, setAccountArchived, accountBalance,
} from '../../logic/accounts.js';

const FIELDS = [
  { name: 'name', label: 'Nome', type: 'text', required: true },
  { name: 'type', label: 'Tipo', type: 'select', options: ACCOUNT_TYPES },
  { name: 'openingBalance', label: 'Saldo iniziale (€)', type: 'money' },
  { name: 'openingDate', label: 'Data del saldo iniziale', type: 'date', required: true },
];

// Colore dell'icona per tipo di conto (come sulla tela).
const TYPE_CAT = { checking: 3, savings: 1, card: 2, cash: 4 };
const initial = (a) => (a.type === 'cash' ? '€' : (a.name.trim()[0] || '?').toUpperCase());

export async function renderAccounts(el) {
  const all = await listAccounts({ includeArchived: true });
  const active = all.filter((a) => !a.archived);
  const archived = all.filter((a) => a.archived);
  const balances = new Map(await Promise.all(active.map(async (a) => [a.id, await accountBalance(a)])));
  const total = [...balances.values()].reduce((s, v) => s + v, 0);

  const row = (a) => {
    const bal = balances.get(a.id);
    return `
      <button type="button" class="item" data-id="${a.id}">
        <span class="item-icon cat${TYPE_CAT[a.type] || 3}" aria-hidden="true">${esc(initial(a))}</span>
        <span class="item-body"><span class="item-title">${esc(a.name)}</span><span class="item-sub">${esc(accountTypeLabel(a.type))}</span></span>
        ${a.archived ? '' : `<span class="item-amount${bal < 0 ? ' bad' : ''}">${formatMoney(bal)}</span>`}
        <span class="chev muted">${ICONS.chevron}</span>
      </button>`;
  };

  el.innerHTML = `
    <div class="hero">
      <span class="hero-label">In tutti i conti</span>
      <span class="hero-value">${formatMoney(total)}</span>
      <span class="hero-sub">${active.length === 1 ? '1 conto' : `${active.length} conti`}</span>
    </div>
    ${active.length ? `<div class="panel">${active.map(row).join('')}</div>`
      : '<p class="muted">Nessun conto. Aggiungine uno con «+ Conto».</p>'}
    ${archived.length ? `<div class="panel">${groupHtml({ title: `Archiviati (${archived.length})`, body: archived.map(row).join('') })}</div>` : ''}`;
  bindGroups(el);

  const refresh = () => renderAccounts(el);
  const openForm = (account) => {
    const form = createForm({
      fields: FIELDS,
      className: 'form',
      values: account || { type: 'checking', openingBalance: 0, openingDate: today() },
      submitLabel: account ? 'Salva' : 'Crea conto',
      onSubmit: async (v) => { await saveAccount({ ...(account || {}), ...v }); sheet.close(); await refresh(); },
    });
    if (account) {
      const arch = document.createElement('button');
      arch.type = 'button';
      arch.className = 'btn btn--ghost';
      arch.textContent = account.archived ? 'Ripristina' : 'Archivia';
      arch.addEventListener('click', async () => {
        await setAccountArchived(account, !account.archived); sheet.close(); await refresh();
      });
      form.querySelector('.actions').append(arch);
    }
    const sheet = openSheet({ title: account ? account.name : 'Nuovo conto', content: form });
  };

  setPageAction({ label: '+ Conto', onClick: () => openForm(null) });
  el.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => openForm(all.find((a) => a.id === b.dataset.id))));
}
