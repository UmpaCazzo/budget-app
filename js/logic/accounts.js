// Conti: elenco, salvataggio, archiviazione e saldo calcolato.

import { getAll, getAllByIndex, put } from '../db/db.js';

export const ACCOUNT_TYPES = [
  { value: 'checking', label: 'Conto corrente' },
  { value: 'card', label: 'Carta' },
  { value: 'cash', label: 'Contanti' },
  { value: 'savings', label: 'Risparmio' },
];

export const accountTypeLabel = (t) => ACCOUNT_TYPES.find((x) => x.value === t)?.label || t;

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name);

export async function listAccounts({ includeArchived = false } = {}) {
  const all = (await getAll('accounts')).sort(byOrder);
  return includeArchived ? all : all.filter((a) => !a.archived);
}

export async function saveAccount(data) {
  if (!data.name) throw new Error('Il nome è obbligatorio');
  if (!data.id) {
    const all = await getAll('accounts');
    data = { archived: false, bankProfileId: null, order: all.length, ...data };
  }
  return put('accounts', data);
}

export async function setAccountArchived(account, archived) {
  return put('accounts', { ...account, archived });
}

// Saldo = saldo iniziale + movimenti del conto dalla data di apertura.
// Da completare con i giroconti in entrata (toAccountId) quando arriveranno i movimenti.
export async function accountBalance(account) {
  const range = IDBKeyRange.bound([account.id, account.openingDate || ''], [account.id, '￿']);
  const txs = await getAllByIndex('transactions', 'accountDate', range);
  return txs.reduce((sum, t) => sum + (t.amount || 0), account.openingBalance || 0);
}
