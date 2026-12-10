// Piano · Entrate e spese fisse: elenco, nuova voce, modifica, archivia/ripristina.

import { esc, formatMoney } from '../components/dom.js';
import { createForm } from '../components/form.js';
import { categoryLabel, categoryPath } from '../../themes/themes.js';
import { listAccounts } from '../../logic/accounts.js';
import { listFixedItems, saveFixedItem, setFixedItemArchived } from '../../logic/plan.js';
import {
  FREQUENCIES, frequencyLabel, MONTHS_LONG, occurrences, itemCost, isSpread, sum,
} from '../../logic/planMath.js';

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

export async function renderFixedSection(el, p, refresh) {
  const { year, categories } = p;
  const catById = (id) => categories.find((c) => c.id === id);
  const accounts = await listAccounts();
  const archived = (await listFixedItems(year, { includeArchived: true })).filter((i) => i.archived);

  // Categorie utilizzabili: entrate e fisse, non archiviate, solo quelle dentro un gruppo.
  const groups = categories.filter((c) => !c.parentId && !c.archived).sort(byOrder);
  const choices = groups.flatMap((g) => categories
    .filter((c) => c.parentId === g.id && !c.archived && (c.type === 'income' || c.type === 'fixed'))
    .sort(byOrder)
    .map((c) => ({ value: c.id, label: categoryPath(c, catById) })));

  const itemRow = (i) => {
    const cat = catById(i.categoryId);
    const yearTotal = sum(occurrences(i));
    const cost = itemCost(i);
    const quota = Math.max(...cost.map(Math.abs));
    const last = cost.reduce((k, v, m) => (v ? m : k), 0);
    const quotaText = i.frequency === 'once'
      ? `quota ${formatMoney(quota)}/mese fino a ${MONTHS_LONG[last]}`
      : `quota ${formatMoney(quota)}/mese`;
    const when = i.frequency === 'once'
      ? `${i.dueDay} ${MONTHS_LONG[i.startMonth - 1]}`
      : `dal ${i.dueDay} ${MONTHS_LONG[i.startMonth - 1]}`;
    return `
      <li class="row">
        <div class="grow">
          <strong>${esc(i.name)}</strong>${i.estimated ? ' <span class="tag">stimato</span>' : ''}
          <div class="muted small">${esc(cat ? categoryLabel(cat) : 'Categoria mancante')} · ${esc(frequencyLabel(i.frequency))} ${esc(when)}
            ${isSpread(i) ? ` · <span class="tag">${quotaText}</span>` : ''}</div>
        </div>
        <div class="amount right">${formatMoney(i.amount)}
          <div class="muted small">anno ${formatMoney(yearTotal)}</div></div>
        ${i.archived
          ? `<button data-restore="${i.id}">Ripristina</button>`
          : `<button data-edit="${i.id}">Modifica</button><button data-archive="${i.id}">Archivia</button>`}
      </li>`;
  };

  const incomes = p.items.filter((i) => catById(i.categoryId)?.type === 'income');
  const expenses = p.items.filter((i) => catById(i.categoryId)?.type !== 'income');
  const list = (rows, empty) => (rows.length ? `<ul class="list">${rows.map(itemRow).join('')}</ul>` : `<p class="muted small">${empty}</p>`);

  el.innerHTML = `
    <div id="fixed-form"></div>
    <div class="card">
      <div class="row"><h2 class="grow">Entrate e spese fisse</h2><button class="primary" data-new>+ Nuova voce</button></div>
      <h3>Entrate</h3>${list(incomes, 'Nessuna entrata: aggiungi stipendio, tredicesima…')}
      <h3>Spese fisse</h3>${list(expenses, 'Nessuna spesa fissa: aggiungi affitto, bollette, assicurazioni…')}
      ${archived.length ? `<details><summary>Archiviate (${archived.length})</summary><ul class="list">${archived.map(itemRow).join('')}</ul></details>` : ''}
    </div>`;

  const slot = el.querySelector('#fixed-form');
  const all = [...p.items, ...archived];
  const openForm = (item) => {
    if (!choices.length) { slot.innerHTML = '<p class="card error">Nessuna categoria di tipo Entrata o Fissa: creane una in Impostazioni → Categorie.</p>'; return; }
    const fields = [
      { name: 'name', label: 'Nome', type: 'text', required: true },
      { name: 'categoryId', label: 'Categoria', type: 'select', options: choices },
      { name: 'amount', label: 'Importo per scadenza (€)', type: 'money', hint: 'Sempre positivo: entrata o spesa dipende dalla categoria.' },
      { name: 'estimated', label: 'Importo stimato', type: 'checkbox',
        hint: 'Stima prudente: arrotonda le spese per eccesso e le entrate per difetto.' },
      { name: 'frequency', label: 'Frequenza', type: 'select', options: FREQUENCIES,
        hint: 'Le voci non mensili pesano sul budget in quote: su 12 mesi se si ripetono; le spese una tantum sui mesi fino alla scadenza.' },
      { name: 'startMonth', label: 'Mese della prima scadenza dell\'anno', type: 'select',
        options: MONTHS_LONG.map((m, k) => ({ value: k + 1, label: m })) },
      { name: 'dueDay', label: 'Giorno di scadenza', type: 'number', min: 1, max: 31 },
      { name: 'accountId', label: 'Conto', type: 'select',
        options: [{ value: '', label: '—' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))] },
    ];
    const values = item
      ? { ...item, amount: Math.abs(item.amount), accountId: item.accountId || '' }
      : { frequency: 'monthly', startMonth: 1, dueDay: 1, accountId: accounts[0]?.id || '', categoryId: choices[0].value };
    slot.replaceChildren(createForm({
      fields, values,
      submitLabel: item ? 'Salva modifiche' : 'Aggiungi voce',
      onSubmit: async (v) => {
        await saveFixedItem({ ...(item || {}), ...v, year }, catById(v.categoryId));
        await refresh();
      },
      onCancel: () => slot.replaceChildren(),
    }));
    slot.querySelector('input')?.focus();
    slot.scrollIntoView({ block: 'nearest' });
  };

  const byId = (id) => all.find((i) => i.id === id);
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
  on('[data-new]', () => openForm(null));
  on('[data-edit]', (b) => openForm(byId(b.dataset.edit)));
  on('[data-archive]', async (b) => { await setFixedItemArchived(byId(b.dataset.archive), true); await refresh(); });
  on('[data-restore]', async (b) => { await setFixedItemArchived(byId(b.dataset.restore), false); await refresh(); });
}
