# MODELLO TEMI
Parte dello schema v2 per temi e nucleo familiare; archivi base in MODELLO-DATI.md, motore e stato del gioco in MODELLO-GIOCO.md.

## Regole
- settings: theme.world (none/financeBro/motori/fantasy/baddies), theme.showRealName (sì), theme.gameOn (sì; no in none), onboardingDone, household.people, household.pets ['dog','cat','other'], household.accountMode (personal/shared)
- key: fissa e mai mostrata, "gruppo.categoria" in inglese camelCase, anche per i gruppi; mai rinominata né riusata; null per le categorie dell'utente
- Nome a tema = file del mondo (js/themes/<mondo>.js) + key + themeOverrides; key mancante → nome reale. Import, regole e backup usano il nome reale
- Termine del mondo: sing, plur, gender, art (articolo singolare), emoji; plurale dell'articolo e preposizioni articolate ricavati da art. Condizioni `when` ({pets:true}, {pet:'dog'}) su categorie, termini e frasi
- Animali: una categoria per tipo in groceries ed extra, solo per i tipi in household.pets; tolto un animale si archiviano, aggiunto si creano o riattivano
- themeOverrides: "ripristina" = cancella il record
- Migrazione v1→v2: crea themeOverrides e l'indice key; key assegnata abbinando nome e gruppo; le vecchie "Cane/Gatto" si archiviano senza key; onboardingDone assente → scelta iniziale mostrata anche a chi ha già l'app

## Chiavi delle categorie predefinite

| Gruppo (nome reale) | Categorie: chiave (nome reale) |
|---|---|
| income (Entrate) | salary (Stipendio), thirteenth (Tredicesima), fourteenth (Quattordicesima), other (Altre entrate) |
| home (Casa) | housing (Affitto o mutuo), condo (Condominio), electricity (Luce), gas (Gas), water (Acqua), internet (Internet), wasteTax (TARI) |
| carFixed (Auto e assicurazioni) | insurance (Assicurazione auto), roadTax (Bollo auto), inspection (Revisione), service (Tagliando), maintenance (Manutenzione programmata), otherInsurance (Altre assicurazioni) |
| subs (Abbonamenti e tasse) | phone (Abbonamento telefono), streaming (Streaming e app), gym (Palestra), taxes (Tasse e imposte) |
| groceries (Spesa) | food (Alimentari), household (Casa e pulizia), dog (Cane)\*, cat (Gatto)\*, otherPet (Altro animale)\* |
| carDaily (Auto: uso quotidiano) | fuel (Carburante), parkingTolls (Parcheggi e pedaggi) |
| transit (Trasporti pubblici) | public (Bus, metro e treni), taxi (Taxi e car sharing) |
| health (Salute) | medicines (Farmaci), visits (Visite ed esami) |
| leisure (Tempo libero) | dining (Ristoranti e bar), fun (Svago), travel (Viaggi), gifts (Regali) |
| personal (Persona) | clothing (Abbigliamento), care (Cura personale) |
| other (Altro) | misc (Varie) |
| extra (Spese extra) | car (Auto), home (Casa), dog (Cane)\*, cat (Gatto)\*, otherPet (Altro animale)\*, medical (Spese mediche), other (Altro) |
| saving (Risparmio) | emergency (Fondo emergenze), investments (Investimenti) |

\* solo se il tipo è in household.pets. Totale: 13 gruppi, 48 categorie possibili (42 + 6 per animali).
Termine generico "Animali" (key `pets` nel file del mondo) con `when: {pets: true}`.
