/**
 * A second copy of the save, in IndexedDB: if the browser ever clears the first one (localStorage), the voyage comes
 * back from here at the next visit. Best effort: if IndexedDB is missing or refuses, nothing breaks.
 */
const DB = 'kaelith';
const STORE = 'save';

function open(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      let blocked = false;
      req.onblocked = () => {
        blocked = true;
        resolve(null);
      };
      req.onsuccess = () => blocked ? req.result.close() : resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/** Writes the copy; resolves once IndexedDB has really kept it (or refused), so a reload cannot cut it short. */
export async function backupWrite(key: string, value: string): Promise<void> {
  const db = await open();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = tx.onerror = tx.onabort = () => resolve();
    } catch {
      resolve();
    }
  }).finally(() => db.close());
}

export async function backupRead(key: string): Promise<string | null> {
  const db = await open();
  if (!db) return null;
  return new Promise<string | null>((resolve) => {
    try {
      const req = db.transaction(STORE).objectStore(STORE).get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  }).finally(() => db.close());
}
