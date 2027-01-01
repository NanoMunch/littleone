// Local storage for Little One: IndexedDB on this device only.
// Stores: "entries" (one record per log entry, keyed by id) and "kv" (settings and sync state).
// Schema changes must be additive: never delete stores or clear data.

import { DEMO } from './demo.js';

const DB_NAME = DEMO ? 'littleone-demo' : 'littleone';
const DB_VERSION = 1;
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('entries')) db.createObjectStore('entries', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => { db.close(); dbPromise = null; };
        db.onclose = () => { dbPromise = null; }; // iOS can drop the connection while the app is in the background
        resolve(db);
      };
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error('The app is open in another window. Close it and try again.'));
    });
    dbPromise.catch(() => { dbPromise = null; }); // so the next try opens it again
  }
  return dbPromise;
}
// Run something against the storage. If the connection has gone stale (seen on iPhones after the app has been in the
// background), open it again and try once more, so a save isn't lost. Every write here can safely be repeated.
async function use(fn) {
  try { return await fn(await openDb()); } catch (e) {
    if (!e || e.name === 'QuotaExceededError' || e.name === 'DataCloneError') throw e;
    try { const old = await dbPromise; if (old) old.close(); } catch { /* already closed */ }
    dbPromise = null; return fn(await openDb());
  }
}

function done(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Save was cancelled'));
  });
}

function result(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getAllEntries() {
  return use((db) => result(db.transaction('entries').objectStore('entries').getAll()));
}

export async function putEntries(list) {
  if (!list.length) return undefined;
  return use((db) => {
    const tx = db.transaction('entries', 'readwrite');
    const store = tx.objectStore('entries');
    for (const e of list) store.put(e);
    return done(tx);
  });
}

export async function kvGet(key) {
  return use((db) => result(db.transaction('kv').objectStore('kv').get(key)));
}

export async function kvSet(key, value) {
  return use((db) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(value, key); return done(tx); });
}

export async function kvDel(key) {
  return use((db) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(key); return done(tx); });
}

// Demo only: empty the demo database so it can be filled again with fresh dates. Refuses on a real log.
export async function clearDemo() {
  if (!DEMO) throw new Error('Not the demo');
  const db = await openDb(); const tx = db.transaction(['entries', 'kv'], 'readwrite');
  tx.objectStore('entries').clear(); tx.objectStore('kv').clear(); await done(tx);
}
