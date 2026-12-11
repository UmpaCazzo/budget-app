// Bozza del modulo di una voce fissa quando si cambia categoria ("cambia"): cosa si conserva.
// Calcolo puro, testabile. draft: valori scritti nel modulo (amount in centesimi).

const norm = (s) => String(s || '').trim().toLowerCase();

// Restano sempre importo, stimato, giorno e conto. Il nome resta se l'ha scritto l'utente
// (non vuoto e diverso dal nome della vecchia categoria), altrimenti prende quello nuovo.
// Frequenza e mesi restano solo se la categoria non cambia: altrimenti valgono le proposte.
export function keepOnCategoryChange({ draft, oldCategory, newCategory }) {
  const typed = norm(draft.name) && norm(draft.name) !== norm(oldCategory?.name);
  const kept = {
    name: typed ? draft.name : (newCategory?.name || draft.name || ''),
    amount: draft.amount || 0,
    estimated: !!draft.estimated,
    dueDay: draft.dueDay,
    accountId: draft.accountId ?? '',
  };
  if (oldCategory && newCategory && oldCategory.id === newCategory.id) {
    Object.assign(kept, { frequency: draft.frequency, startMonth: draft.startMonth, months: draft.months });
  }
  return kept;
}
