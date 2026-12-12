// Modalità chiara/scura. Scelta dell'utente: 'light' | 'dark' | 'auto' (segue il telefono).
// La scelta resta in localStorage (preferenza del dispositivo, non un dato del budget).

export const MODES = [
  { value: 'light', label: 'Chiaro' },
  { value: 'dark', label: 'Scuro' },
  { value: 'auto', label: 'Auto' },
];
const KEY = 'budget.mode';

// Pura: scelta salvata + preferenza del sistema → modalità effettiva.
export function resolveMode(choice, systemDark) {
  if (choice === 'light' || choice === 'dark') return choice;
  return systemDark ? 'dark' : 'light';
}

export function getModeChoice() {
  try {
    const v = localStorage.getItem(KEY);
    return MODES.some((m) => m.value === v) ? v : 'auto';
  } catch { return 'auto'; }
}

const media = () => globalThis.matchMedia?.('(prefers-color-scheme: dark)');

export function applyMode() {
  document.documentElement.dataset.mode = resolveMode(getModeChoice(), media()?.matches);
}

export function setModeChoice(choice) {
  try { localStorage.setItem(KEY, choice); } catch { /* modalità privata: vale fino alla chiusura */ }
  applyMode();
}

// Da chiamare una volta all'avvio: in Auto segue i cambi del telefono.
export function watchSystemMode() {
  media()?.addEventListener?.('change', applyMode);
}
