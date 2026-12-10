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
- Dettagli in MODELLO-GIOCO.md (nuovo file, tetto 4.000).
- Due misure: voto del mese 0–100 relativo al proprio piano (pesi budget 40, fisse 20, fondi 20, costanza 20) e XP solo in crescita per i gradi; nessun punto negativo, nessuna serie giornaliera.
- Contro i piani gonfiati: il voto usa il piano com'era il 1° del mese.
- Obiettivi: 1 grande al mese (sul punto debole del mese prima) + 1 a settimana.
- Quiz a gradi: budget → finanza personale → investimenti (solo concetti); gradi tarati perché gli investimenti arrivino verso la fine del primo anno fatto bene; grado 7 richiede anche il fondo emergenze avviato.
- Classifica online invece della scheda via WhatsApp: Firebase gratuito, accesso anonimo, leghe con codice, facoltativa, Fase 2; soprannome chiesto solo all'ingresso in una lega; informativa obbligatoria su cosa viene inviato e cosa mai.

## 2026-12-10 · Integrazione temi (fuori blocco)
- Temi e gioco divisi in tre blocchi con sigla propria, senza rinumerare B0–B13: T1 Temi e nucleo e T2 Gioco dopo B6 e prima di B7; T3 Classifica dopo B10 (Fase 2).
- Da B3 i nomi delle categorie passano solo da categoryLabel(), che in T1 diventa il nome a tema: le schermate di B3–B6 non si riscrivono.
