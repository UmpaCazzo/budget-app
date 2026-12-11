// Piano · Entrate e spese fisse: elenco, nuova voce, modifica, archivia/ripristina.

import { esc, formatMoney, parseMoney } from '../components/dom.js';
import { createForm } from '../components/form.js';
import { createTilePicker } from '../components/tilePicker.js';
import { categoryLabel } from '../../themes/themes.js';
import { listAccounts } from '../../logic/accounts.js';
import { listFixedItems, saveFixedItem, setFixedItemArchived } from '../../logic/plan.js';
import {
  FREQUENCIES, frequencyLabel, MONTHS, MONTHS_LONG, occurrences, itemCost, isSpread, sum, customMonths,
} from '../../logic/planMath.js';
import { planProposalFor, categoryEmoji } from '../../logic/defaultCategories.js';
import { keepOnCategoryChange } from '../../logic/itemDraft.js';

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

export async function renderFixedSection(el, p, refresh) {
  const { year, categories } = p;
  const catById = (id) => categories.find((c) => c.id === id);
  const accounts = await listAccounts();
  const archived = (await listFixedItems(year, { includeArchived: true })).filter((i) => i.archived);

  // Categorie utilizzabili: entrate e fisse, non archiviate, solo quelle dentro un gruppo.
  const groups = categories.filter((c) => !c.parentId && !c.archived).sort(byOrder);
  // Riquadri per tipo, divisi per gruppo (il gruppo orienta nella griglia; nel modulo solo il nome).
  const tileGroups = (type) => groups.map((g) => ({
    title: categoryLabel(g),
    tiles: categories.filter((c) => c.parentId === g.id && !c.archived && c.type === type).sort(byOrder)
      .map((c) => ({ value: c.id, label: categoryLabel(c), emoji: categoryEmoji(c) })),
  })).filter((g) => g.tiles.length);
  const KINDS = {
    income: { title: 'Nuova entrata', hint: 'Scegli il tipo di entrata', button: '+ Entrata' },
    fixed: { title: 'Nuova spesa fissa', hint: 'Scegli la spesa', button: '+ Spesa fissa' },
  };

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
      : i.frequency === 'custom'
        ? `il ${i.dueDay} di ${customMonths(i).map((m) => MONTHS[m - 1].toLowerCase()).join(', ')}`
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
      <h2>Entrate e spese fisse</h2>
      <div class="row"><button class="primary grow" data-new="income">${KINDS.income.button}</button><button class="primary grow" data-new="fixed">${KINDS.fixed.button}</button></div>
      <h3>Entrate</h3>${list(incomes, 'Nessuna entrata: aggiungi stipendio, tredicesima…')}
      <h3>Spese fisse</h3>${list(expenses, 'Nessuna spesa fissa: aggiungi affitto, bollette, assicurazioni…')}
      ${archived.length ? `<details><summary>Archiviate (${archived.length})</summary><ul class="list">${archived.map(itemRow).join('')}</ul></details>` : ''}
    </div>`;

  const slot = el.querySelector('#fixed-form');
  const all = [...p.items, ...archived];
  const close = () => slot.replaceChildren();
  const show = (node) => { slot.replaceChildren(node); slot.scrollIntoView({ block: 'start' }); };

  // Griglia di scelta della categoria; item presente = cambio categoria di una voce esistente.
  // draft = valori già scritti nel modulo ("cambia"), fromId = categoria da cui si arriva.
  const openPicker = (kind, item = null, draft = null, fromId = null) => {
    const groupsOfKind = tileGroups(kind);
    if (!groupsOfKind.length) {
      slot.innerHTML = '<p class="card error">Nessuna categoria di questo tipo: creane una in Impostazioni → Categorie.</p>';
      return;
    }
    const footer = kind === 'fixed'
      ? '<p class="small muted picker-foot">Spese variabili (spesa, svago, carburante…)? <a href="#variable" data-goto-variable>Budget spese variabili</a></p>'
      : '';
    const picker = createTilePicker({
      ...KINDS[kind], ...(item ? { title: 'Cambia categoria' } : {}), groups: groupsOfKind, footer,
      onPick: (categoryId) => openForm(item, categoryId, draft, fromId),
      onCancel: () => (fromId ? openForm(item, fromId, draft, fromId) : close()),
    });
    picker.querySelector('[data-goto-variable]')?.addEventListener('click', (e) => {
      e.preventDefault(); close();
      document.getElementById('variable')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    show(picker);
  };

  // Modulo senza Tipo e Categoria: la categoria è scelta dalla griglia ("cambia" per tornarci).
  const openForm = (item, categoryId, draft = null, fromId = null) => {
    const cat = catById(categoryId);
    const kind = cat?.type === 'income' ? 'income' : 'fixed';
    const fields = [
      { name: 'name', label: 'Nome', type: 'text', required: true },
      { name: 'amount', label: 'Importo per scadenza (€)', type: 'money' },
      { name: 'estimated', label: 'Importo stimato', type: 'checkbox',
        hint: 'Stima prudente: arrotonda le spese per eccesso e le entrate per difetto.' },
      { name: 'frequency', label: 'Frequenza', type: 'select', options: FREQUENCIES,
        hint: 'Le voci non mensili pesano sul budget in quote: su 12 mesi se si ripetono; le spese una tantum sui mesi fino alla scadenza.' },
      { name: 'months', label: 'Mesi delle rate', type: 'months', hint: 'Spunta da 1 a 12 mesi.' },
      { name: 'startMonth', label: 'Mese della prima scadenza dell\'anno', type: 'select',
        options: MONTHS_LONG.map((m, k) => ({ value: k + 1, label: m })) },
      { name: 'dueDay', label: 'Giorno di scadenza', type: 'number', min: 1, max: 31 },
      { name: 'accountId', label: 'Conto', type: 'select',
        options: [{ value: '', label: '—' }, ...accounts.map((a) => ({ value: a.id, label: a.name }))] },
    ];
    const kept = draft && keepOnCategoryChange({ draft, oldCategory: catById(fromId), newCategory: cat });
    const values = {
      ...(item
        ? { ...item, amount: Math.abs(item.amount), accountId: item.accountId || '' }
        : { frequency: 'monthly', startMonth: 1, dueDay: 1, accountId: accounts[0]?.id || '' }),
      ...(kept || {}),
    };
    const form = createForm({
      fields, values,
      submitLabel: item ? 'Salva modifiche' : 'Aggiungi voce',
      onSubmit: async (v) => {
        if (v.frequency === 'custom') {
          if (!v.months.length) throw new Error('Mesi delle rate: spunta almeno un mese');
          v.startMonth = Math.min(...v.months);
        } else v.months = undefined;
        await saveFixedItem({ ...(item || {}), ...v, categoryId, year }, cat);
        await refresh();
      },
      onCancel: close,
    });

    // Testata: emoji e nome della categoria, "cambia" torna alla griglia.
    const head = document.createElement('div');
    head.className = 'form-head';
    head.innerHTML = `<span aria-hidden="true">${esc(categoryEmoji(cat))}</span><span>${esc(cat ? categoryLabel(cat) : 'Categoria mancante')}</span>
      <button type="button" class="link" data-change>cambia</button>`;
    // "cambia": si porta dietro quanto già scritto, così non si perde nulla.
    head.querySelector('[data-change]').addEventListener('click', () => {
      const el2 = form.elements;
      const now = {
        name: el2.name.value, amount: parseMoney(el2.amount.value) || 0, estimated: el2.estimated.checked,
        dueDay: el2.dueDay.value, accountId: el2.accountId.value, frequency: freqSel.value,
        startMonth: el2.startMonth.value,
        months: [...form.querySelectorAll('input[name="months"]:checked')].map((c) => Number(c.value)),
      };
      openPicker(kind, item, now, categoryId);
    });
    form.prepend(head);

    const field = (n) => form.querySelector(`[data-field="${n}"]`);
    const freqSel = form.elements.frequency;
    const showFields = () => {
      const custom = freqSel.value === 'custom';
      field('months').hidden = !custom;
      field('startMonth').hidden = custom;
    };
    freqSel.addEventListener('change', showFields);

    // Proposta della categoria: frequenza bloccata per alcune entrate (Stipendio, Tredicesima,
    // Quattordicesima); per una voce nuova, o cambiando categoria, anche frequenza, mese, mesi e nome.
    const prop = planProposalFor(cat);
    const freqHint = field('frequency').querySelector('[data-hint]');
    if (prop?.locked) {
      freqSel.value = prop.frequency;
      freqSel.disabled = true;
      freqHint.textContent = 'Fissata per questa categoria.';
    }
    const changed = item && item.categoryId !== categoryId;
    const sameAsDraft = draft && fromId === categoryId;
    if (prop && !sameAsDraft && (!item || changed)) {
      freqSel.value = prop.frequency;
      if (prop.month) form.elements.startMonth.value = String(prop.month);
      if (prop.months) {
        const on = new Set(prop.months);
        form.querySelectorAll('input[name="months"]').forEach((c) => { c.checked = on.has(Number(c.value)); });
      }
    }
    // nome: quello della categoria per una voce nuova; cambiando categoria si aggiorna se era quello vecchio
    const oldCat = item && catById(item.categoryId);
    if (kept) form.elements.name.value = kept.name;
    else if (cat && (!item || (changed && item.name === oldCat?.name))) form.elements.name.value = cat.name;
    showFields();

    show(form);
    form.elements.amount.focus();
  };

  const byId = (id) => all.find((i) => i.id === id);
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
  on('[data-new]', (b) => openPicker(b.dataset.new));
  on('[data-edit]', (b) => { const i = byId(b.dataset.edit); openForm(i, i.categoryId); });
  on('[data-archive]', async (b) => { await setFixedItemArchived(byId(b.dataset.archive), true); await refresh(); });
  on('[data-restore]', async (b) => { await setFixedItemArchived(byId(b.dataset.restore), false); await refresh(); });
}
