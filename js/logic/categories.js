// Categorie a due livelli: gruppi (parentId null) e categorie figlie.

import { getAll, put, write, getSetting, setSetting, newId } from '../db/db.js';
import { DEFAULT_CATEGORIES } from './defaultCategories.js';

export const CATEGORY_TYPES = [
  { value: 'income', label: 'Entrata' },
  { value: 'fixed', label: 'Fissa' },
  { value: 'variable', label: 'Variabile' },
  { value: 'saving', label: 'Risparmio' },
];

export const categoryTypeLabel = (t) => CATEGORY_TYPES.find((x) => x.value === t)?.label || t;

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name);

// Albero: [{ ...gruppo, children: [...] }], ordinato.
export async function categoryTree({ includeArchived = false } = {}) {
  const all = (await getAll('categories')).filter((c) => includeArchived || !c.archived);
  const groups = all.filter((c) => !c.parentId).sort(byOrder);
  return groups.map((g) => ({ ...g, children: all.filter((c) => c.parentId === g.id).sort(byOrder) }));
}

export async function listArchivedCategories() {
  return (await getAll('categories')).filter((c) => c.archived).sort(byOrder);
}

export async function saveCategory(data) {
  if (!data.name) throw new Error('Il nome è obbligatorio');
  if (!data.id) {
    const siblings = (await getAll('categories')).filter((c) => (c.parentId || null) === (data.parentId || null));
    data = { archived: false, parentId: null, order: siblings.length, ...data };
  }
  return put('categories', data);
}

export async function setCategoryArchived(category, archived) {
  return put('categories', { ...category, archived });
}

// Scambia l'ordine con il fratello precedente (dir = -1) o successivo (dir = +1).
export async function moveCategory(category, dir) {
  const siblings = (await getAll('categories'))
    .filter((c) => (c.parentId || null) === (category.parentId || null) && !c.archived)
    .sort(byOrder);
  const i = siblings.findIndex((c) => c.id === category.id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= siblings.length) return;
  [siblings[i], siblings[j]] = [siblings[j], siblings[i]];
  await write(['categories'], (tx) => siblings.forEach((c, k) => tx.put('categories', { ...c, order: k })));
}

// Al primo avvio carica il set predefinito (una sola volta, anche se poi l'utente cancella tutto).
export async function seedDefaultCategories() {
  if (await getSetting('categoriesSeeded')) return false;
  const existing = await getAll('categories');
  if (existing.length === 0) {
    await write(['categories'], (tx) => {
      DEFAULT_CATEGORIES.forEach((g, gi) => {
        const groupId = newId();
        tx.put('categories', { id: groupId, name: g.name, parentId: null, type: g.type, order: gi, archived: false });
        g.children.forEach((name, ci) => {
          tx.put('categories', { id: newId(), name, parentId: groupId, type: g.type, order: ci, archived: false });
        });
      });
    });
  }
  await setSetting('categoriesSeeded', true);
  return true;
}
