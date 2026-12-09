// Schema IndexedDB. Una sola versione per l'intero database.
// Per cambiare lo schema: aumentare DB_VERSION e aggiungere una funzione in MIGRATIONS.

export const DB_NAME = 'budget';
export const DB_VERSION = 1;

// Definizione degli archivi alla versione 1.
// indexes: [nome, keyPath, opzioni]
export const STORES_V1 = {
  settings:        { keyPath: 'key', indexes: [] },
  accounts:        { keyPath: 'id', indexes: [] },
  categories:      { keyPath: 'id', indexes: [['parentId', 'parentId']] },
  fixedItems:      { keyPath: 'id', indexes: [['year', 'year']] },
  variableBudgets: { keyPath: 'id', indexes: [
    ['year', 'year'],
    ['yearCategory', ['year', 'categoryId'], { unique: true }],
  ] },
  funds:           { keyPath: 'id', indexes: [] },
  fundPlans:       { keyPath: 'id', indexes: [
    ['year', 'year'],
    ['yearFund', ['year', 'fundId'], { unique: true }],
  ] },
  dues:            { keyPath: 'id', indexes: [
    ['period', 'period'],
    ['sourcePeriod', ['sourceId', 'period'], { unique: true }],
  ] },
  transactions:    { keyPath: 'id', indexes: [
    ['date', 'date'],
    ['categoryDate', ['categoryId', 'date']],
    ['accountDate', ['accountId', 'date']],
    ['fundId', 'fundId'],
    ['importKey', 'importKey'],
    ['importId', 'importId'],
  ] },
  monthCloses:     { keyPath: 'period', indexes: [] },
  bankProfiles:    { keyPath: 'id', indexes: [] },
  rules:           { keyPath: 'id', indexes: [] },
  imports:         { keyPath: 'id', indexes: [] },
};

function createStores(db, stores) {
  for (const [name, def] of Object.entries(stores)) {
    const store = db.createObjectStore(name, { keyPath: def.keyPath });
    for (const [indexName, keyPath, options] of def.indexes) {
      store.createIndex(indexName, keyPath, options || {});
    }
  }
}

// MIGRATIONS[n] porta il database dalla versione n-1 alla versione n.
export const MIGRATIONS = {
  1: (db) => createStores(db, STORES_V1),
};

export const STORE_NAMES = Object.keys(STORES_V1);
