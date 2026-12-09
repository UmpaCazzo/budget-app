// Schermata Categorie: gruppi e categorie, nuova, modifica, sposta su/giù, archivia/ripristina.

import { esc } from '../components/dom.js';
import { createForm } from '../components/form.js';
import {
  CATEGORY_TYPES, categoryTypeLabel, categoryTree, listArchivedCategories,
  saveCategory, setCategoryArchived, moveCategory,
} from '../../logic/categories.js';

export async function renderCategories(el) {
  const tree = await categoryTree();
  const archived = await listArchivedCategories();
  const all = [...tree.flatMap((g) => [g, ...g.children]), ...archived];
  const byId = (id) => all.find((c) => c.id === id);

  const buttons = (c) => `
    <button data-up="${c.id}" aria-label="Sposta su">↑</button>
    <button data-down="${c.id}" aria-label="Sposta giù">↓</button>
    <button data-edit="${c.id}">Modifica</button>
    <button data-archive="${c.id}">Archivia</button>`;

  const group = (g) => `
    <div class="card">
      <div class="row">
        <h2 class="grow">${esc(g.name)} <span class="tag">${esc(categoryTypeLabel(g.type))}</span></h2>
        ${buttons(g)}
      </div>
      <ul class="list">
        ${g.children.map((c) => `
          <li class="row">
            <span class="grow">${esc(c.name)}${c.type !== g.type ? ` <span class="tag">${esc(categoryTypeLabel(c.type))}</span>` : ''}</span>
            ${buttons(c)}
          </li>`).join('')}
      </ul>
      <button data-add-child="${g.id}">+ Categoria in ${esc(g.name)}</button>
    </div>`;

  el.innerHTML = `
    <p><a href="#/impostazioni">← Impostazioni</a></p>
    <div id="form-slot"></div>
    <div class="row"><p class="grow muted">Gruppi e categorie. Archiviare non cancella nulla.</p>
      <button class="primary" data-new-group>+ Nuovo gruppo</button></div>
    ${tree.map(group).join('') || '<p class="muted">Nessuna categoria.</p>'}
    ${archived.length ? `
      <details class="card"><summary>Archiviate (${archived.length})</summary>
        <ul class="list">${archived.map((c) => `
          <li class="row"><span class="grow">${esc(c.name)}${c.parentId ? '' : ' <span class="tag">gruppo</span>'}</span>
          <button data-restore="${c.id}">Ripristina</button></li>`).join('')}
        </ul>
      </details>` : ''}`;

  const refresh = () => renderCategories(el);
  const slot = el.querySelector('#form-slot');

  // category: esistente da modificare, oppure null con parent (gruppo padre o null per nuovo gruppo).
  const openForm = (category, parent) => {
    const groups = tree.map((g) => ({ value: g.id, label: g.name }));
    const isGroup = category ? !category.parentId : !parent;
    const fields = [
      { name: 'name', label: 'Nome', type: 'text', required: true },
      { name: 'type', label: 'Tipo', type: 'select', options: CATEGORY_TYPES },
    ];
    if (!isGroup) fields.push({ name: 'parentId', label: 'Gruppo', type: 'select', options: groups });
    const values = category || { type: parent?.type || 'variable', parentId: parent?.id };
    slot.replaceChildren(createForm({
      fields,
      values,
      submitLabel: category ? 'Salva modifiche' : (isGroup ? 'Crea gruppo' : 'Crea categoria'),
      onSubmit: async (v) => {
        const data = { ...(category || {}), ...v, parentId: isGroup ? null : v.parentId };
        // Spostata in un altro gruppo: va in coda.
        if (category && !isGroup && v.parentId !== category.parentId) data.order = 9999;
        await saveCategory(data);
        await refresh();
      },
      onCancel: () => slot.replaceChildren(),
    }));
    slot.querySelector('input')?.focus();
    slot.scrollIntoView({ block: 'nearest' });
  };

  const on = (sel, fn) => el.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
  on('[data-new-group]', () => openForm(null, null));
  on('[data-add-child]', (b) => openForm(null, byId(b.dataset.addChild)));
  on('[data-edit]', (b) => openForm(byId(b.dataset.edit)));
  on('[data-up]', async (b) => { await moveCategory(byId(b.dataset.up), -1); await refresh(); });
  on('[data-down]', async (b) => { await moveCategory(byId(b.dataset.down), 1); await refresh(); });
  on('[data-archive]', async (b) => { await setCategoryArchived(byId(b.dataset.archive), true); await refresh(); });
  on('[data-restore]', async (b) => { await setCategoryArchived(byId(b.dataset.restore), false); await refresh(); });
}
