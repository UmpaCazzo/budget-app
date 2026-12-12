// Contratto delle pelli: token obbligatori e coppie da controllare col test di contrasto.
// Ogni file in css/skins/ definisce questi token per la modalità chiara (:root)
// e scura (:root[data-mode="dark"]); i mondi (T1) possono ridefinirne solo una parte.

const CATS = 8;

export const COLOR_TOKENS = [
  'bg', 'surface', 'line', 'overlay', 'text', 'muted',
  'accent', 'on-accent', 'on-accent-muted', 'highlight', 'on-highlight',
  'nav-bg', 'nav-text', 'nav-active-bg', 'nav-active-text',
  'chip-bg', 'chip-text', 'xp-track', 'xp-fill',
  'good', 'mid', 'bad', 'track',
  'warn-bg', 'warn-text', 'warn-btn-bg', 'warn-btn-text',
  'ghost', 'sel', 'on-sel', 'focus', 'dot-ok', 'dot-warn',
  ...Array.from({ length: CATS }, (_, i) => [`cat${i + 1}-bg`, `cat${i + 1}-fg`]).flat(),
].map((n) => `--c-${n}`);

// Carattere e raggi: obbligatori solo nella base (gli altri mondi ripiegano su di lei).
export const SHAPE_TOKENS = [
  '--font', '--r-card', '--r-group', '--r-btn', '--r-icon', '--r-nav', '--r-nav-item', '--r-fab', '--r-chip',
];

// Testo su fondo: almeno 4,5:1. [colore del testo, fondo]
export const TEXT_PAIRS = [
  ['text', 'bg'], ['text', 'surface'], ['muted', 'bg'], ['muted', 'surface'],
  ['on-accent', 'accent'], ['on-accent-muted', 'accent'], ['accent', 'on-accent'],
  ['on-highlight', 'highlight'], ['highlight', 'on-highlight'],
  ['nav-text', 'nav-bg'], ['nav-active-text', 'nav-active-bg'],
  ['chip-text', 'chip-bg'], ['muted', 'chip-bg'],
  ['warn-text', 'warn-bg'], ['warn-btn-text', 'warn-btn-bg'],
  ['on-sel', 'sel'], ['sel', 'surface'], ['sel', 'bg'],
  ['bad', 'surface'], ['accent', 'dot-ok'], ['on-highlight', 'dot-warn'],
  ...Array.from({ length: CATS }, (_, i) => [`cat${i + 1}-fg`, `cat${i + 1}-bg`]),
].map(([a, b]) => [`--c-${a}`, `--c-${b}`]);

// Grafica (barre, interruttore, bordo del focus): almeno 3:1.
export const GRAPHIC_PAIRS = [
  ['good', 'track'], ['mid', 'track'], ['bad', 'track'], ['sel', 'track'],
  ['xp-fill', 'xp-track'], ['sel', 'surface'], ['focus', 'surface'], ['bad', 'surface'],
  ['highlight', 'nav-bg'],
].map(([a, b]) => [`--c-${a}`, `--c-${b}`]);

export const TEXT_MIN = 4.5;
export const GRAPHIC_MIN = 3;
