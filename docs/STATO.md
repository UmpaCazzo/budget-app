# STATO
Aggiornato: 2026-12-09 · Blocco corrente: **B3 Piano annuale** (da iniziare)

## Fatto
- B0 Setup: istruzioni, file di riferimento, whiteboard, GitHub collegato
- B1 Scheletro app: modello dati, PWA con 7 schermate segnaposto, database v1, offline. Online su https://umpacazzo.github.io/budget-app/ (repo UmpaCazzo/budget-app, ramo main); docs/ nel repo
- B2 Conti e categorie (bozza grezza): Impostazioni → Conti (crea, modifica, archivia, saldo) e Categorie (gruppi, ordine, archivia); set predefinito 13 gruppi/44 categorie caricato al primo avvio (js/logic/defaultCategories.js); componenti comuni in js/ui/components/

## Prossimo blocco
**B3 Piano annuale**: entrate e fisse (frequenza, scadenza, conto), variabili mese per mese. Leggere MODELLO-DATI (fixedItems, variableBudgets) e SPEC.

## Punti aperti (ipotesi tra parentesi)
- Obiettivo dei fondi di risparmio obbligatorio? (no, facoltativo; già previsto nel modello)
- Import anche file Excel? (sì, CSV e XLSX)

## Da valutare
- **Nucleo familiare** (richiesta utente, blocco da decidere): configurazione iniziale con componenti del nucleo; conto personale o condiviso (campo sul conto); scelta degli animali domestici che decide le categorie animali (es. "Cane" invece di "Cane/Gatto")
- Elenchi a scelta delle categorie: mostrare "Gruppo › Categoria" (nomi ripetuti: Casa, Cane/Gatto)
- Saldo conto: aggiungere i giroconti in entrata (toAccountId) quando ci sono i movimenti
- Interfaccia: B13 solo rifinitura; la prova con gli amici (B7) cade prima: decidere in B6 se anticipare una passata leggera. Sul telefono i pulsanti delle categorie vanno a capo
- Barra di navigazione: 7 voci non stanno sul telefono → B13
- Aggiornamenti: a ogni rilascio aumentare CACHE_VERSION in sw.js (ora v2). Avviso "nuova versione" (B7 o B13)
- Test automatici nel repo (Playwright)
- Backup su Google Drive opzionale (dopo Fase 1)
- Modello: Sonnet per blocchi di codice semplici, Opus per architettura e import CSV
- Istruzioni di progetto (utente): "B0…B12" → "B0…B13"; aggiungere MODELLO-DATI 4.000 ai limiti e "MODELLO-DATI.md per i dati" all'apertura

## Riferimenti
Whiteboard: https://claude.ai/artifact/4PmYaUwhdjvMY9XK4KY13w
