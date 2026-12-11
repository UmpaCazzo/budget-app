// Set di categorie predefinito (bozza): gruppo → categorie. Il tipo vale per tutto il gruppo.

export const DEFAULT_CATEGORIES = [
  { name: 'Entrate', type: 'income', children: ['Stipendio', 'Tredicesima', 'Quattordicesima', 'Altre entrate'] },
  { name: 'Casa', type: 'fixed', children: ['Affitto o mutuo', 'Condominio', 'Luce', 'Gas', 'Acqua', 'Internet', 'TARI'] },
  { name: 'Auto e assicurazioni', type: 'fixed', children: ['Assicurazione auto', 'Bollo auto', 'Revisione', 'Tagliando', 'Manutenzione programmata', 'Altre assicurazioni'] },
  { name: 'Abbonamenti e tasse', type: 'fixed', children: ['Abbonamento telefono', 'Streaming e app', 'Palestra', 'Tasse e imposte'] },
  { name: 'Spesa', type: 'variable', children: ['Alimentari', 'Casa e pulizia', 'Cane/Gatto'] },
  { name: 'Auto: uso quotidiano', type: 'variable', children: ['Carburante', 'Parcheggi e pedaggi'] },
  { name: 'Trasporti pubblici', type: 'variable', children: ['Bus, metro e treni', 'Taxi e car sharing'] },
  { name: 'Salute', type: 'variable', children: ['Farmaci', 'Visite ed esami'] },
  { name: 'Tempo libero', type: 'variable', children: ['Ristoranti e bar', 'Svago', 'Viaggi', 'Regali'] },
  { name: 'Persona', type: 'variable', children: ['Abbigliamento', 'Cura personale'] },
  { name: 'Altro', type: 'variable', children: ['Varie'] },
  { name: 'Spese extra', type: 'variable', children: ['Auto', 'Casa', 'Cane/Gatto', 'Spese mediche', 'Altro'] },
  { name: 'Risparmio', type: 'saving', children: ['Fondo emergenze', 'Investimenti'] },
];

// Proposte per le voci fisse: scelta la categoria, il modulo imposta frequenza (e mese, se indicato).
// key = chiave futura (schema v2); finché le chiavi non sono nel database si cerca per nome.
// month: mese della prima scadenza (1–12); months: mesi già spuntati per "Mesi a scelta";
// locked: frequenza non modificabile (il mese sì); emoji: icona del riquadro di scelta.
export const PLAN_PROPOSALS = [
  { key: 'income.salary', name: 'Stipendio', emoji: '💼', frequency: 'monthly', locked: true },
  { key: 'income.thirteenth', name: 'Tredicesima', emoji: '🎄', frequency: 'annual', month: 12, locked: true },
  { key: 'income.fourteenth', name: 'Quattordicesima', emoji: '☀️', frequency: 'annual', month: 7, locked: true },
  { key: 'home.housing', name: 'Affitto o mutuo', emoji: '🏠', frequency: 'monthly' },
  { key: 'home.condo', name: 'Condominio', emoji: '🏢', frequency: 'custom', months: [] },
  { key: 'home.electricity', name: 'Luce', emoji: '💡', frequency: 'bimonthly' },
  { key: 'home.gas', name: 'Gas', emoji: '🔥', frequency: 'bimonthly' },
  { key: 'home.water', name: 'Acqua', emoji: '🚰', frequency: 'annual' },
  { key: 'home.internet', name: 'Internet', emoji: '📶', frequency: 'monthly' },
  { key: 'home.wasteTax', name: 'TARI', emoji: '🗑️', frequency: 'semiannual' },
  { key: 'carFixed.insurance', name: 'Assicurazione auto', emoji: '🛡️', frequency: 'annual' },
  { key: 'carFixed.roadTax', name: 'Bollo auto', emoji: '🧾', frequency: 'annual' },
  { key: 'carFixed.inspection', name: 'Revisione', emoji: '🔍', frequency: 'once' },
  { key: 'carFixed.service', name: 'Tagliando', emoji: '🔧', frequency: 'annual' },
  { key: 'carFixed.maintenance', name: 'Manutenzione programmata', emoji: '🛠️', frequency: 'annual' },
  { key: 'carFixed.otherInsurance', name: 'Altre assicurazioni', emoji: '📄', frequency: 'annual' },
  { key: 'subs.phone', name: 'Abbonamento telefono', emoji: '📱', frequency: 'monthly' },
  { key: 'subs.streaming', name: 'Streaming e app', emoji: '📺', frequency: 'monthly' },
  { key: 'subs.gym', name: 'Palestra', emoji: '🏋️', frequency: 'monthly' },
  { key: 'subs.taxes', name: 'Tasse e imposte', emoji: '🏛️', frequency: 'annual' },
];

// Emoji per le categorie predefinite senza proposta di frequenza.
const EXTRA_EMOJI = [{ key: 'income.other', name: 'Altre entrate', emoji: '➕' }];
export const DEFAULT_EMOJI = '🏷️';

const norm = (s) => String(s || '').trim().toLowerCase();

// Proposta per una categoria (per chiave se presente, altrimenti per nome), o null.
export function planProposalFor(category) {
  if (!category) return null;
  return PLAN_PROPOSALS.find((p) => (category.key ? p.key === category.key : norm(p.name) === norm(category.name))) || null;
}

// Spese variabili da cui la sentinella consiglia di togliere, dalla più rinunciabile.
// tier 1 consigliate per prime, tier 2 se non bastano; le altre (essenziali, Spese extra,
// categorie dell'utente) non si consigliano ma si possono scegliere.
export const CUT_PRIORITY = [
  { key: 'leisure.fun', name: 'Svago', tier: 1 },
  { key: 'leisure.dining', name: 'Ristoranti e bar', tier: 1 },
  { key: 'leisure.travel', name: 'Viaggi', tier: 1 },
  { key: 'leisure.gifts', name: 'Regali', tier: 1 },
  { key: 'personal.clothing', name: 'Abbigliamento', tier: 1 },
  { key: 'personal.care', name: 'Cura personale', tier: 2 },
  { key: 'transit.taxi', name: 'Taxi e car sharing', tier: 2 },
  { key: 'other.misc', name: 'Varie', tier: 2 },
];

// Posizione nella classifica (0 = più rinunciabile) o null se non si consiglia.
export function cutRank(category) {
  if (!category || category.type !== 'variable') return null;
  const k = CUT_PRIORITY.findIndex((p) => (category.key ? p.key === category.key : norm(p.name) === norm(category.name)));
  return k < 0 ? null : k;
}

// Emoji del riquadro: per chiave se presente, altrimenti per nome; generica per le categorie dell'utente.
export function categoryEmoji(category) {
  if (category?.emoji) return category.emoji;
  const match = (p) => (category?.key ? p.key === category.key : norm(p.name) === norm(category?.name));
  return (PLAN_PROPOSALS.find(match) || EXTRA_EMOJI.find(match))?.emoji || DEFAULT_EMOJI;
}
