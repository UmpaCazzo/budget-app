# MODELLO DATI
IndexedDB `budget`, versione 1 (codice: js/db/schema.js). Approvato in B1.

## Regole
- ID UUID; importi interi in centesimi con segno (− uscita, + entrata); date aaaa-mm-gg, mese aaaa-mm
- Conti, categorie, voci, fondi: si archiviano (`archived`), non si cancellano
- Calcolati, mai salvati: saldi dei conti, saldi dei fondi, riporti del mese in corso
- Cambio schema = nuova versione del database + migrazione in schema.js; il backup JSON riporta schemaVersion

## Archivi (13): campi · indici
- **settings**: key, value (anno attivo, ultimo backup, categoriesSeeded…)
- **accounts**: name, type (checking/card/cash/savings), openingBalance, openingDate, bankProfileId?, order
- **categories**: name, parentId (null = gruppo), type (income/fixed/variable/saving), order · parentId
- **fixedItems** (anche le entrate): year, name, categoryId, amount, estimated, frequency, startMonth, dueDay, accountId · year
- **variableBudgets**: year, categoryId, months[12] · year, [year+categoryId] unico
- **funds**: name, kind (sinking/saving), targetAmount?, targetDate?
- **fundPlans**: year, fundId, months[12] · year, [year+fundId] unico
- **dues** (scadenze): period, sourceType (fixed/fund), sourceId, expectedAmount, dueDate, status (todo/paid/skipped), transactionId · period, [sourceId+period] unico
- **transactions**: date, amount, accountId, categoryId, note, toAccountId?, fundId?, unplanned, origin (manual/import), importId?, importKey?, splits? · date, [categoryId+date], [accountId+date], fundId, importKey, importId
- **monthCloses**: period (chiave), closedAt, carryovers {categoryId: importo}
- **bankProfiles**: name, delimiter, encoding, startRow, dateFormat, decimalSep, columns
- **rules**: contains, categoryId? o fixedItemId?, priority
- **imports**: date, fileName, profileId, count

## Relazioni e uso
- Scadenza pagata → crea un movimento e ne salva l'id; l'import abbina il movimento importato invece di duplicarlo
- Fondi: versamento = scadenza (sourceType fund); prelievo = movimento con fundId
- Quota fondo: per anno in fundPlans; per gli accantonamenti proposta = importo / mesi mancanti, modificabile
- Giroconto = movimento con toAccountId (senza categoria); rimborso = importo positivo su categoria di spesa; spesa divisa = splits [{categoryId, amount}]
- Riporto: avanzo e sforamento passano al mese dopo; calcolato, fissato in monthCloses alla chiusura del mese (fase 2)
- Nuovo anno: copia fixedItems, variableBudgets, fundPlans cambiando year; conti e fondi restano
