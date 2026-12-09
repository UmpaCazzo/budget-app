// Piccoli aiuti comuni per l'interfaccia: escape HTML e importi.

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

const moneyFmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

// Centesimi interi → "1.234,56 €"
export function formatMoney(cents) {
  return moneyFmt.format((cents || 0) / 100);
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
