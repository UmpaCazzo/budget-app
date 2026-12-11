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
// locked: frequenza non modificabile (il mese sì).
export const PLAN_PROPOSALS = [
  { key: 'income.salary', name: 'Stipendio', frequency: 'monthly', locked: true },
  { key: 'income.thirteenth', name: 'Tredicesima', frequency: 'annual', month: 12, locked: true },
  { key: 'income.fourteenth', name: 'Quattordicesima', frequency: 'annual', month: 7, locked: true },
  { key: 'home.housing', name: 'Affitto o mutuo', frequency: 'monthly' },
  { key: 'home.condo', name: 'Condominio', frequency: 'custom', months: [] },
  { key: 'home.electricity', name: 'Luce', frequency: 'bimonthly' },
  { key: 'home.gas', name: 'Gas', frequency: 'bimonthly' },
  { key: 'home.water', name: 'Acqua', frequency: 'annual' },
  { key: 'home.internet', name: 'Internet', frequency: 'monthly' },
  { key: 'home.wasteTax', name: 'TARI', frequency: 'semiannual' },
  { key: 'carFixed.insurance', name: 'Assicurazione auto', frequency: 'annual' },
  { key: 'carFixed.roadTax', name: 'Bollo auto', frequency: 'annual' },
  { key: 'carFixed.inspection', name: 'Revisione', frequency: 'once' },
  { key: 'carFixed.service', name: 'Tagliando', frequency: 'annual' },
  { key: 'carFixed.maintenance', name: 'Manutenzione programmata', frequency: 'annual' },
  { key: 'carFixed.otherInsurance', name: 'Altre assicurazioni', frequency: 'annual' },
  { key: 'subs.phone', name: 'Abbonamento telefono', frequency: 'monthly' },
  { key: 'subs.streaming', name: 'Streaming e app', frequency: 'monthly' },
  { key: 'subs.gym', name: 'Palestra', frequency: 'monthly' },
  { key: 'subs.taxes', name: 'Tasse e imposte', frequency: 'annual' },
];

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
