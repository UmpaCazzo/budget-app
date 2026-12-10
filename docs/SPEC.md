# SPEC – funzioni
Fase tra parentesi: (1) prima versione, (2), (3).

## Base
- Anno di budget gen–dic; nuovo anno copiando il piano precedente (1)
- Conti: corrente, carta, contanti, risparmio; saldo iniziale (1)
- Categorie a due livelli (gruppo > categoria); tipo: entrata, fissa, variabile, risparmio; set predefinito (1)

## Piano annuale (preventivo)
- Voci fisse ed entrate: nome, categoria, importo (anche stimato), frequenza (mensile, bimestrale, trimestrale, semestrale, annuale, una tantum), mese/giorno prima scadenza, conto (1)
- Frequenza e mese proposti per le categorie tipiche (tredicesima annuale a dicembre, quattordicesima a luglio, bollo annuale, luce bimestrale…), modificabili (1)
- Suggerimento sulle stime: spese per eccesso, entrate per difetto (1)
- Budget variabili: importo per categoria, uguale o diverso mese per mese (1)
- Peso sul budget, deciso dalla frequenza, uguale per tutti (1):
  - mensile: nel mese
  - ricorrente non mensile, entrata o uscita: 12 quote
  - uscita una tantum: quote dai mesi prima fino alla scadenza
  - entrata una tantum: nel mese in cui arriva
- Riepilogo (1): Entrate − Fisse (− Risparmio, con i Fondi) = Netto dopo le fisse − Variabili = **Libero mensile** (benchmark), al mese e all'anno; saldo al 1° gennaio (dai conti o a mano), saldo previsto al 31/12, impegnato per le quote
- Sentinella (1): avvisa i mesi in cui il saldo previsto va sotto zero; propone di aumentare le quote e la applica solo con il tocco dell'utente
- Griglia: categorie × mesi, trimestri o anno; totali, netto, libero, saldo previsto, impegnato (1)
- Fondi (1):
  - accantonamento spese grosse: importo, mese della spesa, quota mensile proposta
  - risparmio: quota mensile, obiettivo (importo/data) facoltativo
  - quote pianificate per anno, mese per mese (anche 0)
  - saldo del fondo progressivo

## Mese (consuntivo)
- Scadenze fisse generate dal piano all'apertura del mese (1)
- Stato scadenza: da pagare / pagata / saltata; importo e data reali; scadute evidenziate (1)
- Versamenti ai fondi spuntati come le fisse (1)
- Inserimento rapido variabili: importo, categoria, data (oggi), conto, nota; categorie frequenti in cima (1)
- Spese fuori piano marcate "impreviste" (1)
- Riepilogo per categoria: previsto, speso, residuo; verde/giallo/rosso (1)
- Riporti: il libero reale meno il previsto passa al mese dopo; avanzo allarga, sforamento stringe (1)
- Chiusura mese con riepilogo e promemoria backup (2)

## Analisi
- Previsto vs reale per mese e progressivo, totale e per categoria (1)
- Scostamenti principali (2)
- Proiezione fine anno = reale finora + piano mesi restanti (2)
- Percentuale di risparmio (2)
- Grafici andamento e ripartizione (2)

## Movimenti
- Elenco con filtri mese, categoria, conto, testo (1)
- Giroconti tra conti propri (non sono spese) (2)
- Rimborsi riducono la spesa della categoria (2)
- Spese divise su più categorie (3)

## Import estratto conto
1. Carica CSV/XLSX → 2. profilo banca (separatore, colonne data/descrizione/importo o Dare/Avere, formato date, riga di inizio, codifica) → 3. normalizza → 4. scarta doppioni (data+importo+descrizione) → 5. regole → 6. spunta fisse → 7. rivedi e conferma
- Import annullabile per intero (2)
- Profili esportabili e condivisibili tra amici (3)
- Passi 1–4 (2); 5–6 (3)

## Servizio
- Backup/ripristino su file JSON (1); esportazione CSV/Excel (2)
- Promemoria scadenze solo dentro l'app (3)

## Temi, nucleo e gioco
- Primo avvio (anche dopo l'aggiornamento a v2): scelta del mondo e del nucleo: persone, animali, conto personale o condiviso (1)
- Impostazioni → Tema: mondo, nome reale visibile sì/no, gioco acceso/spento, termini e categorie personalizzabili con "ripristina" (1)
- Impostazioni → Nucleo familiare: modifica; animali aggiunti o tolti creano o archiviano le loro categorie (1)
- Nomi a tema in tutta l'interfaccia; import, regole, backup ed esportazioni usano il nome reale (1)
- Gioco: voto del mese, XP e 10 gradi, obiettivo mensile e settimanale, traguardi, messaggi; schermata Progressi (1)
- Quiz: gradi 1–3 sul proprio budget (1); gradi 4–10 finanza personale e investimenti, solo concetti (2)
- Classifica tra amici in leghe con codice, facoltativa, con informativa (2)
- Regole e formule: MODELLO-TEMI.md, MODELLO-GIOCO.md

## Modello dati
Archivi, campi e relazioni: vedi MODELLO-DATI.md.
