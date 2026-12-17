// Backup JSON (anticipo di B7): nome del file. Il contenuto viene da exportAll() in db.js; il ripristino arriva in B7.

// Nome del file del backup: «budget-backup-aaaa-mm-gg.json».
export const backupFileName = (iso) => `budget-backup-${iso.slice(0, 10)}.json`;
