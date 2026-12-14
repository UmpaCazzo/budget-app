// Piano · Entrate oppure Spese fisse (tela U1d, SpeseFisse): riquadro del totale, gruppi apribili per
// gruppo di categoria, righe con quota al mese; tocco sulla riga = modulo a passi. kind: 'income' | 'fixed'.

import { esc, formatMoney } from '../components/dom.js';
import { ICONS } from '../components/icons.js';
import { setPageAction } from '../components/pageHead.js';
import { groupHtml } from '../components/controls.js';
import { categoryLabel } from '../../themes/themes.js';
import { listAccounts } from '../../logic/accounts.js';
import { listFixedItems } from '../../logic/plan.js';
import { itemReal, itemQuota, listTotals } from '../../logic/itemText.js';
import { openItemWizard } from './itemWizard.js';

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
// Gruppi aperti, mantenuti tra un ridisegno e l'altro (per Entrate e Spese fisse).
const openGroups = { income: new Set(), fixed: new Set() };
const TEXT = {
  income: { button: '+ Entrata', icon: 'income', cat: 'cat1', empty: 'Nessuna entrata: aggiungi stipendio, tredicesima…', add: 'Aggiungi la prima entrata' },
  fixed: { button: '+ Spesa fissa', icon: 'fixed', cat: 'cat2', empty: 'Nessuna spesa fissa: aggiungi affitto, bollette, assicurazioni…', add: 'Aggiungi la prima spesa' },
};
const count = (n) => `${n} ${n === 1 ? 'voce' : 'voci'}`;

export async function renderFixedSection(el, p, refresh, kind) {
  const { year, categories } = p;
  const T = TEXT[kind];
  const catById = (id) => categories.find((c) => c.id === id);
  const accounts = await listAccounts();
  const isKind = (i) => (catById(i.categoryId)?.type === 'income') === (kind === 'income');
  const items = p.items.filter(isKind);
  const archived = (await listFixedItems(year, { includeArchived: true })).filter((i) => i.archived && isKind(i));
  const all = [...items, ...archived];

  // Gruppi nell'ordine delle categorie; voci senza gruppo in fondo.
  const groups = categories.filter((c) => !c.parentId).sort(byOrder)
    .map((g) => ({ id: g.id, title: categoryLabel(g), items: items.filter((i) => catById(i.categoryId)?.parentId === g.id) }))
    .filter((g) => g.items.length);
  const loose = items.filter((i) => !groups.some((g) => g.items.includes(i)));
  if (loose.length) groups.push({ id: 'none', title: 'Senza gruppo', items: loose });
  const open = openGroups[kind];
  if (groups[0] && !groups.some((g) => open.has(g.id))) open.add(groups[0].id);

  const row = (i) => {
    const q = itemQuota(i);
    return `
      <button type="button" class="item item--tall" data-id="${i.id}">
        <span class="item-body"><span class="item-title">${esc(i.name)}</span><span class="item-sub">${esc(itemReal(i))}</span></span>
        <span class="item-right"><span class="item-amount">${formatMoney(q.amount)}</span><span class="item-note">${esc(q.note)}</span></span>
      </button>`;
  };
  const panel = (id, title, list, amount) => `<div class="panel" data-group="${id}">${groupHtml({ title, amount, open: open.has(id), body: '' })}</div>`;

  const t = listTotals(items);
  el.innerHTML = `
    <div class="panel panel--pad sum-box">
      <span class="item-icon ${T.cat}" aria-hidden="true">${ICONS[T.icon]}</span>
      <span class="sum-box-body"><span class="sum-box-value">${formatMoney(t.perMonth)} al mese</span>
        <span class="item-sub">${formatMoney(t.year)} l'anno · ${count(t.count)}</span></span>
    </div>
    ${items.length ? groups.map((g) => panel(g.id, g.title, g.items,
      `${formatMoney(listTotals(g.items).perMonth)}/mese · ${count(g.items.length)}`)).join('') : `
      <div class="panel panel--pad"><p class="muted">${esc(T.empty)}</p>
        <button type="button" class="btn btn--primary btn--block" data-add>${esc(T.add)}</button></div>`}
    ${archived.length ? panel('archived', `Archiviate (${archived.length})`, archived, '') : ''}`;

  // Righe dentro i gruppi (groupHtml mette solo la testata e il corpo vuoto).
  const fill = (id, list) => { el.querySelector(`[data-group="${id}"] .group-body`).innerHTML = list.map(row).join(''); };
  groups.forEach((g) => fill(g.id, g.items));
  if (archived.length) fill('archived', archived);

  el.querySelectorAll('.group-head').forEach((head) => head.addEventListener('click', () => {
    const id = head.closest('[data-group]').dataset.group;
    const now = head.getAttribute('aria-expanded') !== 'true';
    head.setAttribute('aria-expanded', String(now));
    head.nextElementSibling.hidden = !now;
    if (now) open.add(id); else open.delete(id);
  }));

  const wizard = (item = null) => openItemWizard({ kind, p, accounts, item, onDone: refresh });
  setPageAction({ label: T.button, onClick: () => wizard() });
  el.querySelector('[data-add]')?.addEventListener('click', () => wizard());
  el.querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => wizard(all.find((i) => i.id === b.dataset.id))));
}
