# MODELLO GIOCO
Motore comune a tutti i mondi (vocabolari, chiavi e nucleo in MODELLO-TEMI.md). Progettato il 2026-12-10, da realizzare nel blocco "Temi e gioco".

## Voto del mese (0–100)
- Budget variabili 40: totale 30 (pieno fino al 100% del budget, 0 al 130%, lineare) + categorie non in rosso 10 (in proporzione)
- Fisse 20: scadenze del mese pagate o saltate entro scadenza + 3 giorni
- Fondi 20: versamenti fatti / pianificati
- Costanza 20: settimane con movimenti aggiornati (a mano o import)
- Parte che non si applica → peso diviso sulle altre
- Piano di riferimento: com'era il 1° del mese; le modifiche contano dal mese dopo
- Voto "in corso" nel mese; definitivo alla chiusura del mese o il 10 del mese dopo
- Mese "in budget" = spesa variabile totale ≤ budget variabile totale

## XP e gradi
- XP solo in crescita: voto definitivo + obiettivi + quiz
- Obiettivo mensile +30, scelto sulla parte del voto più debole del mese prima
- Obiettivi settimanali +5: uno per settimana (lun–dom, del mese in cui cade il giovedì: 4 o 5 al mese)
- Quiz +5, facoltativo, al massimo 1 a settimana
- Soglie: 1:0 · 2:100 · 3:250 · 4:450 · 5:700 · 6:1.050 · 7:1.500 · 8:2.100 · 9:2.900 · 10:4.000; nomi dal file del mondo
- Grado 7 richiede anche il fondo emergenze avviato (almeno un versamento su saving.emergency)
- Taratura: mese fatto bene ≈ 145 XP → grado 7 al mese 11–12

## Quiz
- Gradi 1–3: sul proprio budget, generati dai dati (Fase 1)
- Gradi 4–6 basi di finanza personale; 7–10 avvicinamento agli investimenti (Fase 2): domande fisse nel codice, comuni ai mondi, cornice a tema; bozze di Claude riviste dall'utente; solo concetti, nessun prodotto né consiglio

## Traguardi
- Una volta sola, permanenti; key fissa, nome ed emoji dal file del mondo
- Elenco iniziale: firstExpense, firstMonthOnBudget, streak3, streak6, streak12, firstFundGoal, firstImport, firstBackup
- Unica serie: mesi consecutivi in budget

## Messaggi
- Informativi (categoria 80%/100%, scadenza vicina/scaduta, obiettivo, grado, chiusura mese): sempre, una volta per evento e periodo
- Di colore (saluto, commento a una spesa): al massimo 1 per apertura, senza ripetere le ultime 5 frasi
- Mai colpevolizzanti: sforamento = frase neutra + dato utile
- Frasi nel file del mondo per evento, variabili {categoria} {residuo} {giorni}, condizioni `when`; mondo none con frasi neutre

## Classifica tra amici (Fase 2)
- Firebase gratuito (Firestore + accesso anonimo); facoltativa, solo in leghe con codice d'invito
- Scheda: soprannome, mondo, grado, voto ultimo mese, media 3 mesi definitivi, serie, n. traguardi, data. Ordine: media, poi serie, poi traguardi
- Regole del database: ognuno scrive solo la propria scheda, campi e valori controllati; "Esci dalla lega" la cancella
- Aggiornata all'apertura e quando un voto diventa definitivo; offline nessun effetto
- Soprannome chiesto all'ingresso in una lega
- Informativa al primo ingresso e in Impostazioni: cosa parte, cosa non parte mai (importi, movimenti, conti, banche, dati personali), chi vede (solo la lega), dove (server Google, identità anonima), come uscire; i punteggi non permettono di risalire a importi

## Stato del gioco (archivi da aggiungere allo schema v2)
- gameState (1 record): xp, grade, monthStreak, lastQuizAt, league {code, uid, nickname} (Fase 2)
- gameMonths: month (AAAA-MM), parts {budget, fixed, funds, steady}, score, final, xp, planSnapshot (budget per categoria al 1°)
- goals: id, period (mese o settimana), kind, target, status, xp
- achievements: key, date
- messageLog: eventKey, lastShownAt; righe oltre 3 mesi cancellate
- Il gioco si calcola anche con gameOn = no: chi lo accende ritrova la storia
