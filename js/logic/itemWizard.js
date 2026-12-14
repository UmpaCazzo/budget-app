// Modulo a passi di una voce fissa (tela U1d): quali passi, quali domande, bozza iniziale. Calcolo puro.
// kind: 'fixed' (spesa) | 'income' (entrata). Bozza: amount positivo in centesimi, startMonth e months 1–12.

import { MONTHS_LONG } from './planMath.js';
import { joinAnd, dueMonths, toMonth } from './itemText.js';
import { keepOnCategoryChange } from './itemDraft.js';

const EVERY = { bimonthly: 2, quarterly: 3, semiannual: 6 };

// Scelte del passo "Ogni quanto", con esempi diversi per spese ed entrate.
const CHOICES = [
  ['monthly', 'Ogni mese', 'affitto, internet, abbonamenti', 'stipendio, pensione'],
  ['bimonthly', 'Ogni 2 mesi', 'molte bollette di luce e gas', ''],
  ['quarterly', 'Ogni 3 mesi', 'condominio, acqua', ''],
  ['semiannual', 'Ogni 6 mesi', 'alcune assicurazioni', ''],
  ['annual', "Una volta l'anno", 'TARI, bollo auto', 'tredicesima, rimborso delle tasse'],
  ['once', 'Solo una volta', 'una spesa che non si ripete', 'un regalo, una vendita'],
  ['custom', 'In mesi che scelgo io', 'rate in mesi precisi', 'premi o entrate in mesi precisi'],
];
export const frequencyChoices = (kind) => CHOICES.map(([value, label, fixed, income]) =>
  ({ value, label, hint: kind === 'income' ? income : fixed }));

// Passi del modulo. Frequenza bloccata dalla categoria (Stipendio…) → niente passo "Ogni quanto".
export function wizardSteps({ locked = false } = {}) {
  return ['category', ...(locked ? [] : ['frequency']), 'when', 'amount', 'summary'];
}

// Passo prima e dopo; null = fuori dal modulo (prima) o nessuno (dopo).
export const prevStep = (steps, step) => steps[steps.indexOf(step) - 1] ?? null;
export const nextStep = (steps, step) => steps[steps.indexOf(step) + 1] ?? null;

export const frequencyQuestion = (kind) => (kind === 'income' ? 'Ogni quanto ti arriva questa entrata?' : 'Ogni quanto paghi questa spesa?');

// Passo "Quando": { question, pickMonths: 'none'|'one'|'many', dayLabel }.
// dayLabel null = la domanda principale è già il giorno (voci mensili).
export function whenQuestion(kind, frequency, year) {
  const inc = kind === 'income';
  if (frequency === 'monthly') {
    return { question: inc ? 'Che giorno del mese ti arriva?' : 'Che giorno del mese la paghi?', pickMonths: 'none', dayLabel: null };
  }
  const day = 'Che giorno, più o meno?';
  if (frequency === 'custom') return { question: inc ? 'In quali mesi ti arriva?' : 'In quali mesi la paghi?', pickMonths: 'many', dayLabel: day };
  if (EVERY[frequency]) {
    return { question: inc ? `In che mese ti arriva la prima volta nel ${year}?` : `In che mese la paghi la prima volta nel ${year}?`, pickMonths: 'one', dayLabel: day };
  }
  return { question: inc ? 'In che mese ti arriva?' : 'In che mese la paghi?', pickMonths: 'one', dayLabel: day };
}

// Frase sotto i mesi: "La pagherai a febbraio, aprile e giugno." (vuota se nessun mese).
export function monthsSentence(kind, draft) {
  const months = dueMonths(draft).map((k) => MONTHS_LONG[k]);
  if (!months.length) return '';
  return `${kind === 'income' ? 'Ti arriverà' : 'La pagherai'} ${toMonth(joinAnd(months))}.`;
}

// Domanda dell'importo, legata alla frequenza.
export function amountQuestion(kind, frequency) {
  const verb = kind === 'income' ? 'ti arriva' : 'paghi';
  if (frequency === 'monthly') return `Quanto ${verb} ogni mese?`;
  if (EVERY[frequency]) return `Quanto ${verb} ogni ${EVERY[frequency]} mesi?`;
  if (frequency === 'annual') return `Quanto ${verb} ogni anno?`;
  if (frequency === 'once') return kind === 'income' ? 'Quanto ti arriva?' : 'Quanto costa?';
  return `Quanto ${verb} ogni volta?`;
}

export const estimateHint = (kind) => (kind === 'income'
  ? 'Meglio una cifra un po\' più bassa del vero: se poi arriva di più, tanto meglio.'
  : 'Meglio una cifra un po\' più alta del vero: se poi avanza qualcosa, tanto meglio.');

// Errore del passo (testo) oppure null se si può andare avanti.
export function stepError(step, draft) {
  if (step === 'when') {
    if (draft.frequency === 'custom' && !(draft.months || []).length) return 'Tocca almeno un mese.';
    const d = Number(draft.dueDay);
    if (!(d >= 1 && d <= 31)) return 'Il giorno va da 1 a 31.';
  }
  if (step === 'amount' && !(draft.amount > 0)) return 'Scrivi un importo più grande di zero.';
  if (step === 'summary' && !String(draft.name || '').trim()) return 'Scrivi un nome.';
  return null;
}

// Proposta della categoria applicata alla bozza (frequenza, mese, mesi).
function withProposal(draft, prop) {
  if (!prop) return draft;
  return {
    ...draft,
    frequency: prop.frequency,
    ...(prop.month ? { startMonth: prop.month } : {}),
    ...(prop.months ? { months: [...prop.months] } : {}),
  };
}

// Bozza iniziale: da una voce esistente, oppure nuova con la proposta della categoria.
export function initialDraft({ item = null, category = null, proposal = null, accountId = '' }) {
  if (item) {
    return {
      name: item.name, amount: Math.abs(item.amount), estimated: !!item.estimated, frequency: item.frequency,
      startMonth: item.startMonth || 1, months: [...(item.months || [])], dueDay: item.dueDay || 1,
      accountId: item.accountId || '', categoryId: item.categoryId,
    };
  }
  const base = { name: category?.name || '', amount: 0, estimated: false, frequency: 'monthly', startMonth: 1, months: [], dueDay: 1, accountId, categoryId: category?.id };
  return withProposal(base, proposal);
}

// Cambio di categoria (passo 1, anche da "cambia"): si tiene quanto scritto; frequenza e mesi
// dalla proposta della nuova categoria, se ne ha una (sempre, se la frequenza è bloccata).
export function changeCategory(draft, { oldCategory, newCategory, proposal }) {
  if (!oldCategory || oldCategory.id === newCategory?.id) {
    const d = { ...draft, categoryId: newCategory?.id };
    return proposal?.locked ? withProposal(d, proposal) : d;
  }
  const kept = keepOnCategoryChange({ draft, oldCategory, newCategory });
  const d = { ...draft, ...kept, categoryId: newCategory.id };
  return withProposal(d, proposal);
}

// Dati da salvare (saveFixedItem): mesi solo per "mesi a scelta", prima scadenza = primo mese scelto.
export function draftToItem(draft) {
  const custom = draft.frequency === 'custom';
  const months = custom ? [...new Set(draft.months.map(Number))].sort((a, b) => a - b) : undefined;
  return {
    name: String(draft.name).trim(), amount: draft.amount, estimated: !!draft.estimated, frequency: draft.frequency,
    startMonth: custom ? months[0] : Number(draft.startMonth) || 1, months, dueDay: Number(draft.dueDay) || 1,
    accountId: draft.accountId || '', categoryId: draft.categoryId,
  };
}
