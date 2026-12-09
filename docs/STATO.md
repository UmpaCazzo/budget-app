# STATO
Aggiornato: 2026-12-09 · Blocco corrente: **B2 Conti e categorie** (da iniziare)

## Fatto
- B0 Setup: istruzioni, file di riferimento, whiteboard, GitHub collegato
- B1 Scheletro app: modello dati rivisto (MODELLO-DATI), PWA con 7 schermate segnaposto, database v1, funziona offline. Online su https://umpacazzo.github.io/budget-app/ (repo UmpaCazzo/budget-app, ramo main); docs/ nel repo

## Prossimo blocco
**B2 Conti e categorie**: conti (crea, modifica, archivia) e categorie a due livelli con set predefinito. Interfaccia essenziale, rifinitura in B13. Leggere MODELLO-DATI (accounts, categories).

## Punti aperti (ipotesi tra parentesi)
- Obiettivo dei fondi di risparmio obbligatorio? (no, facoltativo; già previsto nel modello)
- Import anche file Excel? (sì, CSV e XLSX)
- Set di categorie predefinito → proporlo in B2

## Da valutare
- Interfaccia: ogni blocco ha la sua schermata funzionale, B13 solo rifinitura. Da B2 componenti comuni (moduli, elenchi, pulsanti) in js/ui/components/ e stile solo nel CSS, così B13 tocca poco codice. La prova con gli amici (B7) cade prima di B13: decidere in B6 se anticipare una passata leggera
- Barra di navigazione: 7 voci non stanno sul telefono, Import e Impostazioni solo scorrendo → B13
- Aggiornamenti: il service worker serve i file dalla cache; a ogni rilascio aumentare CACHE_VERSION in sw.js. Avviso "nuova versione" (B7 o B13)
- Test automatici del database nel repo (Playwright)
- Sincronizzazione opzionale del backup su Google Drive (dopo Fase 1)
- Modello: Sonnet per i blocchi di codice semplici, Opus per architettura e import CSV
- Istruzioni di progetto (utente): "B0…B12" → "B0…B13"; aggiungere MODELLO-DATI 4.000 ai limiti e "MODELLO-DATI.md per i dati" all'apertura

## Riferimenti
Whiteboard: https://claude.ai/artifact/4PmYaUwhdjvMY9XK4KY13w
