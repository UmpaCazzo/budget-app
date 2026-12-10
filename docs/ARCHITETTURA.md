# ARCHITETTURA
Stato: confermata in B1; temi, gioco e classifica integrati il 2026-12-10; Piano in B3.

## Principi
- Costo zero, nessun server proprio: sito statico + dati sul dispositivo
- Funziona offline (service worker); installabile su telefono e PC
- I dati di un utente non lasciano mai il suo dispositivo, salvo il backup che fa lui e, solo se entra in una lega, la scheda della classifica (nessun importo)

## Componenti
- **Hosting**: GitHub Pages, repo pubblico UmpaCazzo/budget-app, ramo main, cartella root → https://umpacazzo.github.io/budget-app/. Ospita solo il codice.
- **Schermate**: Mese · Piano · Movimenti · Fondi · Analisi · Import · Impostazioni (backup, Conti, Categorie, Tema, Nucleo familiare, Classifica (2)); Benvenuto (primo avvio); Progressi (nascosta, dal Mese)
- **Logica**: piano (planMath.js: calcoli puri senza database, testabili; plan.js: archivi) · generatore scadenze · budget e riporti · fondi · regole · analisi · backup · lettore file · temi (nomi a tema) · gioco (voto, XP, obiettivi, traguardi, messaggi, quiz)
- **Dati**: IndexedDB, schema in MODELLO-DATI.md, MODELLO-TEMI.md, MODELLO-GIOCO.md
- **Fuori dal dispositivo**: Firebase gratuito, solo per la classifica (Fase 2)

## Tecnologia
- HTML, CSS, JavaScript moderno a moduli; nessuna build
- IndexedDB con wrapper proprio (js/db/db.js), nessuna libreria
- Librerie solo gratuite e leggere, caricate in locale: lettore CSV, lettore XLSX (fase 2), grafici (fase 2), SDK Firebase (fase 2, caricato solo per chi entra in una lega)

## Struttura cartelle
```
/index.html  /manifest.json  /sw.js  /.nojekyll
/css/app.css
/icons/             icone app (192, 512, maskable)
/js/app.js          avvio e navigazione (router su #/schermata)
/js/db/schema.js    archivi, indici, migrazioni
/js/db/db.js        apertura, CRUD, scritture atomiche, export/import backup
/js/logic/          conti, categorie, scadenze, budget, fondi, analisi, import
/js/logic/game/     score, xp, goals, achievements, messages, quiz (T2)
/js/themes/         themes.js (categoryLabel, categoryPath; da B3) + un file per mondo: none, financeBro, motori, fantasy, baddies (T1)
/js/net/league.js   classifica su Firebase (T3)
/js/ui/screens.js   elenco schermate (hidden = fuori dalla barra)
/js/ui/components/  componenti comuni (moduli: text, money, date, number, checkbox, select)
/js/ui/<schermata>/ una cartella per schermata
/lib/               librerie esterne
/docs/              copia dei file di riferimento
```

## Convenzioni
- File di codice ≤ ~300 righe; un modulo = una responsabilità
- Nomi in inglese nel codice, testi dell'interfaccia in italiano
- Da B3 i nomi delle categorie si mostrano solo con categoryLabel(): nome reale fino a T1, poi nome a tema. Testi a tema solo nei file dei mondi
- Versione unica del database; migrazioni in js/db/schema.js
- Service worker cache-first: a ogni rilascio aumentare CACHE_VERSION e aggiornare APP_FILES in sw.js
- Interfaccia essenziale e funzionale fino a B12; rifinitura completa in B13; stile solo nel CSS

## Dove sta cosa / multi-dispositivo
- Documenti: KB del progetto = fonte principale; copia in /docs del repo
- Codice: repository GitHub; Claude ci lavora in cloud, quindi si può lavorare da qualsiasi PC o dal telefono, senza il PC di casa
- PC di casa: facoltativo, clone del repo
