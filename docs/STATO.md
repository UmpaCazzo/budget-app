# STATO
Aggiornato: 2026-12-10 · Blocco corrente: **B3 Piano annuale** (da iniziare) · in corso, fuori blocco: **Temi – integrazione**

## Fatto
- B0 Setup: istruzioni, file di riferimento, whiteboard, GitHub collegato
- B1 Scheletro app: modello dati, PWA con 7 schermate segnaposto, database v1, offline. Online su https://umpacazzo.github.io/budget-app/ (repo UmpaCazzo/budget-app, main); docs/ nel repo
- B2 Conti e categorie (bozza): Impostazioni → Conti e Categorie; set predefinito 13 gruppi/44 categorie (js/logic/defaultCategories.js)
- Temi, passo 1: mondi e vocabolari approvati (foglio "Vocabolari dei mondi")
- Temi, passo 1b: modello dati v2 (temi + nucleo) in MODELLO-TEMI.md
- Temi, passo 2 (2026-12-10): motore del gioco (voto, XP e gradi, obiettivi, quiz, traguardi, messaggi) e classifica online su Firebase progettati in MODELLO-GIOCO.md; scelte in DECISIONI

## Prossimo (nuova chat)
1. **Temi – integrazione**: SPEC (scelta iniziale mondo + nucleo, Impostazioni → Nucleo familiare, gioco, classifica Fase 2), ARCHITETTURA (file dei mondi, motore, Firebase), nuovo blocco "Temi e gioco" (dopo il consuntivo, prima di B7: schema v2 con archivi del gioco, migrazione, chiavi in defaultCategories.js); whiteboard (componenti Dati e Piano di lavoro)
2. Poi B3 Piano annuale

## Punti aperti (ipotesi tra parentesi)
- Obiettivo dei fondi obbligatorio? (no, facoltativo)
- Import anche Excel? (sì, CSV e XLSX)
- Gioco nel mondo "Nessun tema"? (presente ma spento di default)

## Da valutare
- Vocabolari: varianti a tema per Cane, Gatto, Altro animale e il termine "Animali" in ogni mondo; nomi dei 10 gradi e dei traguardi per mondo
- Domande dei quiz (gradi 4–10): bozze di Claude, revisione dell'utente
- Testo completo dell'informativa sulla classifica (bozza nella chat del 2026-12-10)
- Scheda della classifica come immagine da condividere (B13)
- Condizione `when: {people: '>1'}` per il "voi" invece del "tu"
- Elenchi delle categorie: "Gruppo › Categoria"
- Saldo conto: giroconti in entrata (toAccountId) con i movimenti
- Interfaccia: passata leggera prima di B7? (decidere in B6); categorie che vanno a capo; barra a 7 voci → B13
- Grafica temi: icone libere (Lucide, Tabler, game-icons.net CC BY, OpenMoji) + pagina Crediti
- A ogni rilascio aumentare CACHE_VERSION in sw.js (ora v2); avviso "nuova versione" (B7 o B13)
- Test Playwright; backup su Google Drive (dopo Fase 1)
- Modello: Sonnet per codice semplice, Opus per architettura e import
- Istruzioni di progetto (utente): "B0…B12" → "B0…B13"; aggiungere tetti MODELLO-DATI, MODELLO-TEMI, MODELLO-GIOCO 4.000 e "MODELLO-GIOCO.md per il gioco"

## Riferimenti
Whiteboard: https://claude.ai/artifact/4PmYaUwhdjvMY9XK4KY13w
Vocabolari dei mondi: https://claude.ai/artifact/Vci4kgRiZUZ1wjcNhaisxD
