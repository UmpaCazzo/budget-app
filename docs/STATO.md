# STATO
Aggiornato: 2026-12-10 · Blocco corrente: **B3 Piano annuale** (da iniziare) · in corso, fuori blocco: **progettazione Temi**

## Fatto
- B0 Setup: istruzioni, file di riferimento, whiteboard, GitHub collegato
- B1 Scheletro app: modello dati, PWA con 7 schermate segnaposto, database v1, offline. Online su https://umpacazzo.github.io/budget-app/ (repo UmpaCazzo/budget-app, main); docs/ nel repo
- B2 Conti e categorie (bozza): Impostazioni → Conti e Categorie; set predefinito 13 gruppi/44 categorie (js/logic/defaultCategories.js)
- Temi, passo 1: mondi e vocabolari approvati (foglio "Vocabolari dei mondi")
- Temi, passo 1b (2026-12-10): modello dati v2 progettato (temi + nucleo familiare): nuovo MODELLO-TEMI.md (regole e chiavi); scelte in DECISIONI

## Prossimo
1. **Temi – motore comune**: obiettivi, punteggio, messaggi e frequenza, quiz, traguardi (stato del gioco in MODELLO-TEMI)
2. Temi – classifica amici: formula, contenuto della scheda, privacy
3. Integrazione: SPEC (scelta iniziale mondo + nucleo, Impostazioni → Nucleo familiare), ARCHITETTURA, nuovo blocco "Temi e gioco" (dopo il consuntivo, prima di B7) che realizza schema v2, migrazione, chiavi in defaultCategories.js; whiteboard (componenti Dati e Piano di lavoro)
4. Poi B3 Piano annuale

## Punti aperti (ipotesi tra parentesi)
- Obiettivo dei fondi obbligatorio? (no, facoltativo)
- Import anche Excel? (sì, CSV e XLSX)
- Gioco nel mondo "Nessun tema"? (presente ma spento di default)

## Da valutare
- Vocabolari: aggiungere varianti a tema per Cane, Gatto, Altro animale e il termine "Animali" in ogni mondo
- Condizione `when: {people: '>1'}` per il "voi" invece del "tu"
- Elenchi delle categorie: "Gruppo › Categoria" (i nomi a tema risolvono in parte)
- Saldo conto: giroconti in entrata (toAccountId) con i movimenti
- Interfaccia: passata leggera prima di B7? (decidere in B6); categorie che vanno a capo; barra a 7 voci → B13
- Grafica temi: icone libere (Lucide, Tabler, game-icons.net CC BY, OpenMoji) + pagina Crediti; aiuto della fidanzata (grafica)
- A ogni rilascio aumentare CACHE_VERSION in sw.js (ora v2); avviso "nuova versione" (B7 o B13)
- Test Playwright; backup su Google Drive (dopo Fase 1)
- Modello: Sonnet per codice semplice, Opus per architettura e import
- Istruzioni di progetto (utente): "B0…B12" → "B0…B13"; aggiungere MODELLO-DATI e MODELLO-TEMI 4.000 e "MODELLO-DATI.md / MODELLO-TEMI.md per i dati"

## Riferimenti
Whiteboard: https://claude.ai/artifact/4PmYaUwhdjvMY9XK4KY13w
Vocabolari dei mondi: https://claude.ai/artifact/Vci4kgRiZUZ1wjcNhaisxD
