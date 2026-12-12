// Icone a tratto (SVG in linea, colore = currentColor). Disegni della tela U0c.

const svg = (body, { size = 22, width = 1.8, fill = false } = {}) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" ${fill
    ? 'fill="currentColor"'
    : `fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`}>${body}</svg>`;

export const ICONS = {
  now: svg('<circle cx="12" cy="12" r="9"/><path d="M10 8l4 4-4 4"/>'),
  plan: svg('<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>'),
  funds: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>'),
  more: svg('<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>', { fill: true }),
  plus: svg('<path d="M12 5v14M5 12h14"/>', { size: 24, width: 2.4 }),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>', { size: 20, width: 2.2 }),
  chevron: svg('<path d="M9 6l6 6-6 6"/>', { size: 18, width: 2.2 }),
};
