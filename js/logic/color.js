// Funzioni pure sui colori e sui file delle pelli: lettura delle variabili CSS,
// risoluzione di var(), contrasto WCAG.

// Testo CSS → { selettore: { '--nome': 'valore' } } (solo regole semplici, senza @media).
export function parseCssVars(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = {};
  for (const m of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim().replace(/\s+/g, ' ');
    const vars = (blocks[selector] ||= {});
    for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);?/g)) vars[d[1]] = d[2].trim();
  }
  return blocks;
}

// Segue var(--x) fino al valore finale. Restituisce null se manca o c'è un giro.
export function resolveVar(vars, name, seen = new Set()) {
  if (seen.has(name) || !(name in vars)) return null;
  seen.add(name);
  const value = vars[name];
  const ref = value.match(/^var\(\s*(--[\w-]+)\s*\)$/);
  return ref ? resolveVar(vars, ref[1], seen) : value;
}

// "#abc" / "#aabbcc" → [r, g, b] (0–255); null se non è un esadecimale.
export function hexToRgb(hex) {
  const m = String(hex).trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export function luminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

// Rapporto di contrasto WCAG tra due colori esadecimali (1–21).
export function contrastRatio(hexA, hexB) {
  const a = luminance(hexToRgb(hexA));
  const b = luminance(hexToRgb(hexB));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
