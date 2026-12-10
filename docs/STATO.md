# STATO
Aggiornato: 2026-12-10 · Blocco corrente: **B3 Piano annuale** (quasi finito)

## Fatto
- B0 Setup · B1 Scheletro app (https://umpacazzo.github.io/budget-app/, repo UmpaCazzo/budget-app, main; docs/ nel repo) · B2 Conti e categorie (bozza)
- Temi, fuori blocco (2026-12-10): MODELLO-TEMI, MODELLO-GIOCO, blocchi T1–T3
- B3 (2026-12-10): schermata Piano. Voci fisse ed entrate, budget variabili, peso per frequenza, riepilogo fino al Libero mensile, impegnato, sentinella (solo avviso), griglia mesi/trimestri/anno, copia anno, categoryLabel(). Codice: js/logic/plan.js, planMath.js; js/ui/plan/; js/themes/themes.js

## ▶ Prossima chat: chiudere B3
Primo messaggio: "lavoriamo sul blocco B3, chiusura"
0. Controllare che il commit B3 sia su main (git log); se manca, pubblicarlo dal lavoro del 2026-12-10
1. Frequenze proposte per categoria: scelta la categoria, il modulo imposta frequenza e mese (Tredicesima annuale dicembre, Quattordicesima annuale luglio, Bollo auto annuale, Assicurazione auto annuale, Luce e Gas bimestrale, TARI semestrale…); mappa in js/logic/defaultCategories.js, modificabile
2. Sentinella con proposta: per il mese in rosso calcola l'aumento delle quote dei mesi prima e lo applica con "Applica"
3. Prova sul telefono con dati veri, correzioni
Leggere: STATO, SPEC (Piano annuale). Codice: js/ui/plan/fixedSection.js, planScreen.js, js/logic/planMath.js
Poi: B4 → B5 → B6 → T1 → T2 → B7 … B10 → T3 → B11 …

## Punti aperti (ipotesi tra parentesi)
- Obiettivo dei fondi obbligatorio? (no, facoltativo)
- Import anche Excel? (sì, CSV e XLSX)
- Gioco nel mondo "Nessun tema"? (presente ma spento di default)

## Da valutare
- Saldo al 1° gennaio dell'anno nuovo: dai conti reali, non dalla previsione dell'anno prima
- Prima di T1: vocabolari per Cane, Gatto, Altro animale e "Animali"; nomi dei gradi e traguardi per mondo; termini del Piano (netto, libero, impegnato)
- Prima di T2: frasi per evento e mondo
- Prima di T3: domande quiz 4–10; informativa classifica (bozza nella chat del 2026-12-10)
- Scheda della classifica come immagine (B13)
- Condizione `when: {people: '>1'}` per il "voi"
- Saldo conto: giroconti in entrata (toAccountId) con i movimenti
- Interfaccia: passata leggera prima di B7? (decidere in B6); elenco variabili lungo nel Piano; barra a 7 voci → B13
- Grafica temi: icone libere (Lucide, Tabler, game-icons.net CC BY, OpenMoji) + pagina Crediti
- A ogni rilascio aumentare CACHE_VERSION in sw.js (ora v3); avviso "nuova versione" (B7 o B13)
- Test Playwright; backup su Google Drive (dopo Fase 1)
- Modello: Sonnet per codice semplice, Opus per architettura e import

## Riferimenti
Whiteboard: https://claude.ai/artifact/4PmYaUwhdjvMY9XK4KY13w
Vocabolari dei mondi: https://claude.ai/artifact/Vci4kgRiZUZ1wjcNhaisxD
