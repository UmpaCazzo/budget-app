# STATO
Aggiornato: 2026-12-10 · Blocco corrente: **B3 Piano annuale** (da iniziare) · in corso, fuori blocco: **progettazione Temi**

## Fatto
- B0 Setup: istruzioni, file di riferimento, whiteboard, GitHub collegato
- B1 Scheletro app: modello dati, PWA con 7 schermate segnaposto, database v1, offline. Online su https://umpacazzo.github.io/budget-app/ (repo UmpaCazzo/budget-app, main); docs/ nel repo
- B2 Conti e categorie (bozza): Impostazioni → Conti e Categorie; set predefinito 13 gruppi/44 categorie (js/logic/defaultCategories.js)
- Temi, passo 1 (2026-12-10): mondi scelti e vocabolari approvati (termini + categorie) nel foglio "Vocabolari dei mondi"; scelte in DECISIONI

## Prossimo
1. **Temi – modello dati** (prossima chat, prima di B3 perché tocca categories e settings): termini con singolare/plurale/genere/emoji, chiave fissa delle categorie predefinite, preferenze (mondo, nome reale visibile, gioco on/off), personalizzazioni dell'utente
2. Temi – motore comune: obiettivi, punteggio, messaggi e frequenza, quiz, traguardi
3. Temi – classifica amici: formula, contenuto della scheda, privacy
4. Integrazione: SPEC, MODELLO-DATI, ARCHITETTURA, nuovo blocco "Temi e gioco" (dopo il consuntivo, prima di B7), whiteboard
5. Poi B3 Piano annuale

## Punti aperti (ipotesi tra parentesi)
- Obiettivo dei fondi obbligatorio? (no, facoltativo)
- Import anche Excel? (sì, CSV e XLSX)
- Gioco nel mondo "Nessun tema"? (presente ma spento di default)

## Da valutare
- **Nucleo familiare**: configurazione iniziale con componenti, conto personale o condiviso, animali che decidono le categorie; da unire alla scelta del mondo al primo avvio
- Elenchi delle categorie: "Gruppo › Categoria" (i nomi a tema risolvono in parte)
- Saldo conto: giroconti in entrata (toAccountId) con i movimenti
- Interfaccia: passata leggera prima di B7? (decidere in B6); categorie che vanno a capo; barra a 7 voci → B13
- Grafica temi: icone libere (Lucide, Tabler, game-icons.net CC BY, OpenMoji) + pagina Crediti; aiuto della fidanzata (grafica)
- A ogni rilascio aumentare CACHE_VERSION in sw.js (ora v2); avviso "nuova versione" (B7 o B13)
- Test Playwright; backup su Google Drive (dopo Fase 1)
- Modello: Sonnet per codice semplice, Opus per architettura e import
- Istruzioni di progetto (utente): "B0…B12" → "B0…B13"; aggiungere MODELLO-DATI 4.000 e "MODELLO-DATI.md per i dati"

## Riferimenti
Whiteboard: https://claude.ai/artifact/4PmYaUwhdjvMY9XK4KY13w
Vocabolari dei mondi: https://claude.ai/artifact/Vci4kgRiZUZ1wjcNhaisxD
