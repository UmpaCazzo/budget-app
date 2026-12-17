// + (barra) e «+ Spesa» di Movimenti: inserimento rapido Spesa · Entrata, tavola 7 U2b, in arrivo con B5a3b.

import { openSheet } from '../components/sheet.js';

export function openAdd() {
  openSheet({ title: 'Aggiungi', content: '<p class="muted">Inserimento rapido di spese ed entrate: in arrivo (B5a3b).</p>' });
}
