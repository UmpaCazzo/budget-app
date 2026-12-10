# DECISIONI
Una riga per scelta, la più recente in fondo.

## 2026-12-09
- App su misura invece di app esistenti: gli amici hanno banche diverse; la sync bancaria gratuita (Enable Banking) copre solo i conti del titolare; Actual multi-utente richiede server e OpenID.
- Costo zero: nessun server, nessun servizio o libreria a pagamento.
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

## 2026-12-10 · Temi (progettazione, fuori blocco)
- Temi di gioco per alleggerire il budget: ogni elemento giocoso deve anche informare.
- Mondi: Nessun tema (base neutra), Finance Bro "Mindset", Motori "Endurance", Fantasy "La Campagna", Baddies "La tua era"; scelta al primo avvio, modificabile.
- Meccaniche comuni (motore) + un file per mondo: vocabolario, categorie, frasi, progressione propria.
- Ogni termine ha singolare, plurale, genere, emoji; tutti personalizzabili dall'utente, con "ripristina".
- Categorie predefinite: nome a tema in evidenza, nome reale sotto (nascondibile); import, regole e backup usano il nome reale; le categorie create dall'utente tengono il loro nome.
- Niente nomi, loghi, testi o marchi reali (artisti, guru, campionati, giochi); nessun consiglio d'investimento.
- Classifica tra amici senza server: scheda con soli punteggi relativi al proprio piano, condivisa a mano.
- Vocabolari approvati nel foglio "Vocabolari dei mondi" (link in STATO).

## 2026-12-10 · Temi e nucleo – modello dati (fuori blocco)
- Vocabolari predefiniti nel codice (un file per mondo); nel database solo preferenze e personalizzazioni (themeOverrides).
- Personalizzazioni per mondo: cambiando mondo e tornando indietro si ritrovano.
- Termini con articolo singolare salvato (non solo il genere).
- Chiave fissa per gruppi e categorie predefinite: "gruppo.categoria", inglese camelCase, mai rinominata né riusata; nome reale separato.
- Emoji facoltativa anche per le categorie dell'utente.
- Nucleo familiare (persone, animali, conto personale/condiviso) chiesto insieme al mondo nella scelta iniziale; incluso già nello schema v2.
- Animali: una categoria per tipo (Cane, Gatto, Altro animale) in Spesa e Spese extra; "Animali" come termine generico; condizioni `when` nascondono categorie e termini senza animali.
- Modello dati diviso: MODELLO-DATI (archivi base) e MODELLO-TEMI (temi, gioco, nucleo, chiavi), tetto 4.000 ciascuno.
