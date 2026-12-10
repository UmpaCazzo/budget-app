# DECISIONI
Una riga per scelta, la più recente in fondo.

## 2026-12-09
- App su misura invece di app esistenti: gli amici hanno banche diverse; la sync bancaria gratuita (Enable Banking) copre solo i conti del titolare; Actual multi-utente richiede server e OpenID.
- Costo zero: nessun server proprio, nessun servizio o libreria a pagamento. Unica eccezione: classifica online facoltativa su Firebase gratuito (2026-12-10).
- Web app installabile (PWA), funziona offline; dati in IndexedDB sul dispositivo di ciascuno.
- Spese inserite a mano o importate dall'estratto conto CSV/Excel tramite "profili banca".
- Avanzi di categoria passano al mese successivo.
- Mese di budget = mese di calendario (dal 1°).
- Conti gestiti dalla prima versione.
- Nessun budget condiviso tra dispositivi: le coppie usano l'app sul conto comune.
- Fondi di due tipi: accantonamento per spese grosse e risparmio; in Fase 1.
- Backup e ripristino su file JSON; nessuna sincronizzazione tra dispositivi.
- Fonte principale dei documenti = KB del progetto (raggiungibile da qualsiasi PC); codice su GitHub; nessuna dipendenza dal PC di casa.

## 2026-12-09 · B1 e B2
- Decisioni di dettaglio archiviate in claude/archivio/decisioni-B1-B2.md: modello dati, hosting, wrapper IndexedDB, bozze grezze e rifinitura in B13, gestione e tipo delle categorie.

## 2026-12-10 · Temi e nucleo (fuori blocco)
- Archiviate in claude/archivio/decisioni-temi-2026-12-10.md: mondi, vocabolari, nomi a tema e nome reale, chiavi fisse, themeOverrides, nucleo familiare, animali. Regola guida: ogni elemento giocoso deve anche informare; niente marchi reali né consigli d'investimento.

## 2026-12-10 · Motore del gioco e classifica (fuori blocco)
- Archiviate in claude/archivio/decisioni-gioco-2026-12-10.md: voto del mese e XP, obiettivi, quiz a gradi, classifica su Firebase. Dettagli in MODELLO-GIOCO.md.

## 2026-12-10 · Integrazione temi (fuori blocco)
- Temi e gioco divisi in tre blocchi con sigla propria, senza rinumerare B0–B13: T1 Temi e nucleo e T2 Gioco dopo B6 e prima di B7; T3 Classifica dopo B10 (Fase 2).
- Da B3 i nomi delle categorie passano solo da categoryLabel(), che in T1 diventa il nome a tema: le schermate di B3–B6 non si riscrivono.

## 2026-12-10 · B3 Piano annuale
- Un solo modo di fare budget: le voci non mensili pesano in quote; tolta la gestione annuale "a scadenza" (valutare una spesa solo nel mese in cui accade va contro il budgeting).
- Peso deciso dalla frequenza, niente scelta per voce: ricorrenti non mensili (anche tredicesima e quattordicesima) in 12 quote; uscite una tantum in quote fino alla scadenza; entrate una tantum nel mese in cui arrivano (incerte).
- Il saldo cambia la cassa, non il budget: chi ha saldo semplicemente non spende le quote; "impegnato" è solo informativo.
- Benchmark = Libero mensile = entrate − fisse − risparmio − variabili; le entrate stimate contano.
- Sentinella: controlla la cassa mese per mese e propone correzioni; il piano cambia solo con il tocco dell'utente (niente modifiche automatiche: il benchmark non si muove da solo).
- Termini del riepilogo (netto, libero, impegnato) come chiavi da tradurre nei mondi in T1.
