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
