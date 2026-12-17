// Piccoli aiuti comuni per l'interfaccia: escape HTML e importi.

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// Centesimi interi → importo come sulla tela: punto delle migliaia sempre, centesimi solo se ci sono.
// 447000 → "4.470 €" · 2990 → "29,90 €" · -18000 → "−180 €" (segno meno tipografico).
export function formatMoney(cents) {
  const c = Math.round(cents || 0);
  const abs = Math.abs(c);
  const euros = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const rest = abs % 100;
  return `${c < 0 ? '−' : ''}${euros}${rest ? `,${String(rest).padStart(2, '0')}` : ''} €`;
}

// Centesimi → "1234,56" per i campi di input.
export function centsToInput(cents) {
  return ((cents || 0) / 100).toFixed(2).replace('.', ',');
}

// "1.234,56" / "1234.56" / "-50" → centesimi interi. Restituisce null se non valido.
export function parseMoney(text) {
  let s = String(text ?? '').trim().replace(/\s|€/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

export const today = () => new Date().toISOString().slice(0, 10);

// Ridisegna una schermata senza farla scorrere in cima: tiene l'altezza finché il contenuto nuovo è pronto,
// poi torna dov'era (prima lo svuotamento faceva ricomparire per un attimo titolo e «‹ indietro»).
export async function redraw(el, render) {
  const y = window.scrollY;
  el.style.minHeight = `${el.offsetHeight}px`;
  el.innerHTML = '';
  try { await render(el); } finally { el.style.minHeight = ''; }
  window.scrollTo(0, y);
}
