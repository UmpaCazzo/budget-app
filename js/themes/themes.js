// Nomi mostrati nell'interfaccia. Fino a T1 restituisce il nome reale;
// in T1 diventa il nome a tema del mondo scelto (le schermate non cambiano).

export function categoryLabel(category) {
  return category?.name ?? '';
}

// "Gruppo › Categoria" per gli elenchi a tendina. byId: (id) => categoria.
export function categoryPath(category, byId) {
  const parent = category?.parentId ? byId(category.parentId) : null;
  return parent ? `${categoryLabel(parent)} › ${categoryLabel(category)}` : categoryLabel(category);
}
