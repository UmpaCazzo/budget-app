// Accesso a IndexedDB: apertura con migrazioni e operazioni di base.
// Nessuna libreria esterna: wrapper minimo basato su Promise.

import { DB_NAME, DB_VERSION, MIGRATIONS, STORE_NAMES } from './schema.js';

let dbPromise = null;

function promisify(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transazione annullata'));
  });
}

export function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = req.result;
      const tx = req.transaction;
      for (let v = event.oldVersion + 1; v <= DB_VERSION; v++) {
        MIGRATIONS[v](db, tx);
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      // Se un'altra scheda aggiorna lo schema, chiudiamo e chiediamo di ricaricare.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
        alert('È disponibile una nuova versione dell\'app: ricarica la pagina.');
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Database bloccato: chiudi le altre schede dell\'app.'));
  });
  return dbPromise;
}

export const newId = () => crypto.randomUUID();

export async function get(store, key) {
  const db = await openDb();
  return promisify(db.transaction(store).objectStore(store).get(key));
}

export async function getAll(store) {
  const db = await openDb();
  return promisify(db.transaction(store).objectStore(store).getAll());
}

// query: valore esatto o IDBKeyRange (es. IDBKeyRange.bound(['cat', '2026-01-01'], ['cat', '2026-01-31']))
export async function getAllByIndex(store, index, query) {
  const db = await openDb();
  return promisify(db.transaction(store).objectStore(store).index(index).getAll(query));
}

// Inserisce o aggiorna un record; assegna l'id se manca. Restituisce il record salvato.
export async function put(store, record) {
  const db = await openDb();
  const keyPath = db.transaction(store).objectStore(store).keyPath;
  const rec = keyPath === 'id' && !record.id ? { ...record, id: newId() } : record;
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(rec);
  await txDone(tx);
  return rec;
}

export async function remove(store, key) {
  const db = await openDb();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).delete(key);
  await txDone(tx);
}

// Esegue più scritture in un'unica transazione: o tutte o nessuna.
// fn riceve un oggetto { put(store, rec), remove(store, key), store(name) }.
export async function write(stores, fn) {
  const db = await openDb();
  const tx = db.transaction(stores, 'readwrite');
  const api = {
    put: (s, rec) => {
      const st = tx.objectStore(s);
      st.put(st.keyPath === 'id' && !rec.id ? { ...rec, id: newId() } : rec);
    },
    remove: (s, key) => tx.objectStore(s).delete(key),
    store: (s) => tx.objectStore(s),
  };
  try {
    fn(api);
  } catch (err) {
    tx.abort();
    throw err;
  }
  await txDone(tx);
}

// Impostazioni chiave/valore.
export async function getSetting(key, fallback = null) {
  const rec = await get('settings', key);
  return rec ? rec.value : fallback;
}

export async function setSetting(key, value) {
  await put('settings', { key, value });
}

// Esporta tutto il contenuto (base per il backup JSON).
export async function exportAll() {
  const db = await openDb();
  const tx = db.transaction(STORE_NAMES);
  const data = {};
  await Promise.all(STORE_NAMES.map(async (name) => {
    data[name] = await promisify(tx.objectStore(name).getAll());
  }));
  return { app: 'budget', schemaVersion: db.version, exportedAt: new Date().toISOString(), data };
}

// Sostituisce tutto il contenuto con quello di un backup (base per il ripristino).
export async function importAll(backup) {
  if (!backup || backup.app !== 'budget' || !backup.data) throw new Error('File di backup non valido');
  const db = await openDb();
  if (backup.schemaVersion > db.version) throw new Error('Backup creato con una versione più recente dell\'app');
  const tx = db.transaction(STORE_NAMES, 'readwrite');
  for (const name of STORE_NAMES) {
    const store = tx.objectStore(name);
    store.clear();
    for (const rec of backup.data[name] || []) store.put(rec);
  }
  await txDone(tx);
}
