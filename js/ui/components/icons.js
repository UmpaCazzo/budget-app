// Icone a tratto (SVG in linea, colore = currentColor). Disegni della tela U0c.

const svg = (body, { size = 22, width = 1.8, fill = false } = {}) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true" ${fill
    ? 'fill="currentColor"'
    : `fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`}>${body}</svg>`;

export const ICONS = {
  month: svg('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  plan: svg('<path d="M4 20V11M10 20V5M16 20v-6M2 20h20"/>'),
  flag: svg('<path d="M5 21V4"/><path d="M5 4h12l-2.5 4L17 12H5"/>'),
  more: svg('<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>', { fill: true }),
  plus: svg('<path d="M12 5v14M5 12h14"/>', { size: 24, width: 2.4 }),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>', { size: 20, width: 2.2 }),
  income: svg('<path d="M12 19V5M5 12l7-7 7 7"/>', { size: 20, width: 2 }),
  fixed: svg('<path d="M3 11 12 4l9 7v9H3z"/>', { size: 20, width: 2 }),
  cart: svg('<path d="M6 6h15l-2 9H8L6 3H3"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/>', { size: 20, width: 2 }),
  savings: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', { size: 20, width: 2 }),
  warn: svg('<path d="M12 3 2 21h20L12 3z"/><path d="M12 10v5M12 18v.5"/>', { size: 24, width: 2.2 }),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>', { size: 20, width: 2 }),
  chevron: svg('<path d="M9 6l6 6-6 6"/>', { size: 18, width: 2.2 }),
};
