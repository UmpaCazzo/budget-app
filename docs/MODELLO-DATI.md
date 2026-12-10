# MODELLO DATI
IndexedDB `budget` (codice: js/db/schema.js). v1 approvata in B1, in uso. v2 progettata il 2026-12-10 (temi e nucleo, dettagli in MODELLO-TEMI.md), da realizzare in T1 (archivi del gioco in T2).

## Regole
- ID UUID; importi interi in centesimi con segno (− uscita, + entrata); date aaaa-mm-gg, mese aaaa-mm
- Conti, categorie, voci, fondi: si archiviano (`archived`), non si cancellano
- Calcolati, mai salvati: saldi dei conti, saldi dei fondi, riporti del mese in corso, peso delle voci sul budget, impegnato (js/logic/planMath.js)
- Cambio schema = nuova versione del database + migrazione in schema.js; il backup JSON riporta schemaVersion

## Archivi: campi · indici
- **settings**: key, value (activeYear, plan.<anno> {startBalance: null = dai conti}, planView, ultimo backup, categoriesSeeded…; v2: theme.*, household.*, onboardingDone)
- **accounts**: name, type (checking/card/cash/savings), openingBalance, openingDate, bankProfileId?, order
- **categories**: name (nome reale), parentId (null = gruppo), type (income/fixed/variable/saving), order; v2: key?, emoji? · parentId; v2: key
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
- **themeOverrides** (v2): chiave [world, kind (term/category), key]; solo i campi cambiati; nel backup

## Relazioni e uso
- Scadenza pagata → crea un movimento e ne salva l'id; l'import abbina il movimento importato invece di duplicarlo
- Fondi: versamento = scadenza (sourceType fund); prelievo = movimento con fundId
- Quota fondo: per anno in fundPlans; per gli accantonamenti proposta = importo / mesi mancanti, modificabile
- Giroconto = movimento con toAccountId (senza categoria); rimborso = importo positivo su categoria di spesa; spesa divisa = splits [{categoryId, amount}]
- Riporto: avanzo e sforamento passano al mese dopo; calcolato, fissato in monthCloses alla chiusura del mese (fase 2)
- Nuovo anno: copia fixedItems, variableBudgets, fundPlans cambiando year; conti e fondi restano; il saldo al 1° gennaio si ricalcola dai conti
