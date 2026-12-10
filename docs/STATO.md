# STATO
Aggiornato: 2026-12-10 · Blocco corrente: **B3 Piano annuale** (da iniziare)

## Fatto
- B0 Setup: istruzioni, file di riferimento, whiteboard, GitHub collegato
- B1 Scheletro app: PWA con 7 schermate segnaposto, database v1, offline. Online su https://umpacazzo.github.io/budget-app/ (repo UmpaCazzo/budget-app, main); docs/ nel repo
- B2 Conti e categorie (bozza): Impostazioni → Conti e Categorie; set predefinito 13 gruppi/44 categorie (js/logic/defaultCategories.js)
- Temi, fuori blocco (2026-12-10): vocabolari, modello v2 (MODELLO-TEMI), motore e classifica (MODELLO-GIOCO), integrazione in SPEC, ARCHITETTURA, whiteboard; blocchi T1–T3 nel piano

## Prossimo (nuova chat)
1. **B3 Piano annuale**: entrate e fisse con frequenza e scadenza, budget variabili mese per mese, griglia anno. Nomi delle categorie solo con categoryLabel()
2. Ordine: B4 → B5 → B6 → T1 → T2 → B7 … B10 → T3 → B11 …

## Punti aperti (ipotesi tra parentesi)
- Obiettivo dei fondi obbligatorio? (no, facoltativo)
- Import anche Excel? (sì, CSV e XLSX)
- Gioco nel mondo "Nessun tema"? (presente ma spento di default)

## Da valutare
- Prima di T1: vocabolari per Cane, Gatto, Altro animale e "Animali" in ogni mondo; nomi dei 10 gradi e dei traguardi per mondo
- Prima di T2: frasi per evento e mondo
- Prima di T3: domande dei quiz 4–10 (bozze di Claude, revisione dell'utente); testo dell'informativa sulla classifica (bozza nella chat del 2026-12-10)
- Scheda della classifica come immagine da condividere (B13)
- Condizione `when: {people: '>1'}` per il "voi"
- Elenchi delle categorie: "Gruppo › Categoria"
- Saldo conto: giroconti in entrata (toAccountId) con i movimenti
- Interfaccia: passata leggera prima di B7? (decidere in B6); categorie che vanno a capo; barra a 7 voci → B13
- Grafica temi: icone libere (Lucide, Tabler, game-icons.net CC BY, OpenMoji) + pagina Crediti
- A ogni rilascio aumentare CACHE_VERSION in sw.js (ora v2); avviso "nuova versione" (B7 o B13)
- Test Playwright; backup su Google Drive (dopo Fase 1)
- Modello: Sonnet per codice semplice, Opus per architettura e import

## Riferimenti
Whiteboard: https://claude.ai/artifact/4PmYaUwhdjvMY9XK4KY13w
Vocabolari dei mondi: https://claude.ai/artifact/Vci4kgRiZUZ1wjcNhaisxD
