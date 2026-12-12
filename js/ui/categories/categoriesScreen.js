// Schermata Categorie (tela U0d): Spese/Entrate, gruppi apribili con il numero di categorie,
// tipo per riga, archiviate in fondo. Toccando una riga si apre il pannello dal basso con il
// modulo, Sposta su/giù e Archivia (o Ripristina).

import { esc } from '../components/dom.js';
import { createForm } from '../components/form.js';
import { openSheet } from '../components/sheet.js';
import { groupHtml, bindGroups, createSeg } from '../components/controls.js';
import { setPageAction } from '../components/pageHead.js';
import { categoryLabel } from '../../themes/themes.js';
import {
  CATEGORY_TYPES, categoryTypeLabel, categoryTree, listArchivedCategories,
  saveCategory, setCategoryArchived, moveCategory,
} from '../../logic/categories.js';

const SIDES = [{ value: 'out', label: 'Spese' }, { value: 'in', label: 'Entrate' }];
// Stato della vista, mantenuto tra un ridisegno e l'altro.
const view = { side: 'out', open: new Set() };

const initial = (c) => (categoryLabel(c).trim()[0] || '?').toUpperCase();
const sideOf = (g) => (g.type === 'income' ? 'in' : 'out');

export async function renderCategories(el) {
  const tree = await categoryTree();
  const archived = await listArchivedCategories();
  const all = [...tree.flatMap((g) => [g, ...g.children]), ...archived];
  const byId = (id) => all.find((c) => c.id === id);
  const groups = tree.filter((g) => sideOf(g) === view.side);
  // Se nessun gruppo di questo lato è aperto, si apre il primo.
  if (groups[0] && !groups.some((g) => view.open.has(g.id))) view.open.add(groups[0].id);

  const row = (c, cat, sub) => `
    <button type="button" class="item" data-id="${c.id}">
      <span class="item-icon cat${cat}" aria-hidden="true">${esc(initial(c))}</span>
      <span class="item-body"><span class="item-title">${esc(categoryLabel(c))}</span>${sub ? `<span class="item-sub">${esc(sub)}</span>` : ''}</span>
      <span class="item-sub">${esc(categoryTypeLabel(c.type).toLowerCase())}</span>
    </button>`;

  const groupPanel = (g) => {
    const cat = (tree.indexOf(g) % 8) + 1;
    const body = g.children.map((c) => row(c, cat)).join('') + `
      <div class="item group-foot">
        <button type="button" class="btn btn--text" data-add-child="${g.id}">+ Categoria in ${esc(categoryLabel(g))}</button>
        <button type="button" class="btn btn--text" data-id="${g.id}">Modifica gruppo</button>
      </div>`;
    return `<div class="panel" data-group="${g.id}">${groupHtml({ title: categoryLabel(g), amount: String(g.children.length), open: view.open.has(g.id), body })}</div>`;
  };

  el.innerHTML = `
    <div data-slot="side"></div>
    ${groups.map(groupPanel).join('') || '<p class="muted">Nessun gruppo qui.</p>'}
    <button type="button" class="btn btn--text" data-new-group>+ Nuovo gruppo</button>
    ${archived.length ? `<div class="panel">${groupHtml({
      title: `Archiviate (${archived.length})`,
      body: archived.map((c) => row(c, 8, c.parentId ? '' : 'gruppo')).join(''),
    })}</div>` : ''}`;

  el.querySelector('[data-slot="side"]').replaceWith(createSeg({
    options: SIDES, value: view.side, full: true, label: 'Spese o entrate',
    onChange: (v) => { view.side = v; renderCategories(el); },
  }));
  bindGroups(el);
  el.querySelectorAll('[data-group] .group-head').forEach((h) => h.addEventListener('click', () => {
    const id = h.closest('[data-group]').dataset.group;
    if (h.getAttribute('aria-expanded') === 'true') view.open.add(id); else view.open.delete(id);
  }));

  const refresh = () => renderCategories(el);

  // category: esistente, oppure null con parent (gruppo padre, o null per un nuovo gruppo).
  const openForm = (category, parent) => {
    const isGroup = category ? !category.parentId : !parent;
    const fields = [
      { name: 'name', label: 'Nome', type: 'text', required: true },
      { name: 'type', label: 'Tipo', type: 'select', options: CATEGORY_TYPES },
    ];
    if (!isGroup) fields.push({ name: 'parentId', label: 'Gruppo', type: 'select', options: tree.map((g) => ({ value: g.id, label: categoryLabel(g) })) });
    const values = category || { type: parent?.type || (view.side === 'in' ? 'income' : 'variable'), parentId: parent?.id };
    const form = createForm({
      fields, values, className: 'form',
      submitLabel: category ? 'Salva' : (isGroup ? 'Crea gruppo' : 'Crea categoria'),
      onSubmit: async (v) => {
        const data = { ...(category || {}), ...v, parentId: isGroup ? null : v.parentId };
        // Spostata in un altro gruppo: va in coda.
        if (category && !isGroup && v.parentId !== category.parentId) data.order = 9999;
        await saveCategory(data);
        if (!isGroup) view.open.add(data.parentId);
        sheet.close(); await refresh();
      },
    });
    if (category) {
      const tools = document.createElement('div');
      tools.className = 'actions';
      tools.innerHTML = category.archived
        ? '<button type="button" class="btn btn--ghost" data-restore>Ripristina</button>'
        : `<button type="button" class="btn btn--ghost" data-move="-1" aria-label="Sposta su">↑ Su</button>
           <button type="button" class="btn btn--ghost" data-move="1" aria-label="Sposta giù">↓ Giù</button>
           <button type="button" class="btn btn--ghost" data-archive>Archivia</button>`;
      // Lo spostamento lascia il pannello aperto, così si può spostare più volte.
      tools.querySelectorAll('[data-move]').forEach((b) => b.addEventListener('click', async () => {
        const fresh = [...(await categoryTree()).flatMap((g) => [g, ...g.children])].find((c) => c.id === category.id);
        await moveCategory(fresh, Number(b.dataset.move)); await refresh();
      }));
      tools.querySelector('[data-archive]')?.addEventListener('click', async () => {
        await setCategoryArchived(category, true); sheet.close(); await refresh();
      });
      tools.querySelector('[data-restore]')?.addEventListener('click', async () => {
        await setCategoryArchived(category, false); sheet.close(); await refresh();
      });
      form.append(tools);
    }
    const title = category ? categoryLabel(category) : (isGroup ? 'Nuovo gruppo' : 'Nuova categoria');
    const sheet = openSheet({ title, content: form });
  };

  const firstOpen = () => groups.find((g) => view.open.has(g.id)) || groups[0];
  setPageAction({ label: '+ Categoria', onClick: () => { const g = firstOpen(); if (g) openForm(null, g); else openForm(null, null); } });
  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
  on('[data-new-group]', () => openForm(null, null));
  on('[data-add-child]', (b) => openForm(null, byId(b.dataset.addChild)));
  on('[data-id]', (b) => openForm(byId(b.dataset.id)));
}
