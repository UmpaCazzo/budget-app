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
- Lavoro a blocchi B0–B13, una chat per blocco, una chat alla volta.
- Fonte principale dei documenti = KB del progetto (raggiungibile da qualsiasi PC); codice su GitHub; nessuna dipendenza dal PC di casa.
- Limiti file: STATO 3.000, DECISIONI 4.000, SPEC 6.000, ARCHITETTURA 4.000, MODELLO-DATI 4.000 caratteri; codice ~300 righe per file. Da rivedere se il lavoro cresce.
- File di riferimento e whiteboard si aggiornano solo alla chiusura della sessione, mai durante; la chiusura termina con la riga "Manutenzione: …".

## 2026-12-09 · B1
- Modello dati rivisto prima del codice: 13 archivi, dettaglio in MODELLO-DATI.md. Entrata confluisce in VoceFissa; Riporto calcolato; nuovi archivi fundPlans, monthCloses, imports; campi per giroconti, rimborsi e spese divise già previsti per evitare migrazioni.
- ID UUID; importi in centesimi con segno (negativo = uscita).
- Anche lo sforamento passa al mese dopo, in negativo.
- Quota dei fondi pianificata per anno (fundPlans, 12 importi), non fissa nel fondo.
- Gruppi di categorie = categorie con parentId, nessun archivio separato.
- Hosting: GitHub Pages, repo pubblico UmpaCazzo/budget-app.
- IndexedDB senza librerie: wrapper proprio.
- Interfaccia: nei blocchi solo schermate essenziali e funzionali; rifinitura completa nel blocco finale B13.
