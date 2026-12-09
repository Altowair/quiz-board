/*
 * images.js – Storing the pictures you add to questions and categories.
 *
 * Why not localStorage? It only holds about 5 MB, and a few photos would
 * fill it. Instead we use IndexedDB, a bigger database built into every
 * browser (it also works when index.html is opened straight from a file).
 * If IndexedDB is unavailable for some reason, we fall back to localStorage.
 *
 * How pictures are linked to games:
 *  - Each picture gets an id like "img_lq3x9a_4f2k" and is stored once.
 *  - The game only stores that id (question.image / category.image).
 *  - Pictures are never changed after being stored. When you replace one,
 *    the new picture gets a new id. That makes "Duplicate game" easy: the
 *    copy simply points to the same pictures.
 *  - cleanup() deletes pictures that no saved game uses any more.
 *
 * Pictures are shrunk when you add them (see importFile), so a big photo
 * from a phone becomes a much smaller file.
 */

window.App = window.App || {};

App.Images = (function () {
  const DB_NAME = 'quizboard-images';
  const STORE = 'images';
  const LS_PREFIX = 'quizboard.img.';   // used only by the fallback

  const cache = new Map();   // id -> picture data, kept in memory for speed
  let dbPromise = null;

  // ---------- Low-level storage (IndexedDB, or localStorage fallback) ----------

  /** Open the database once. Resolves to the db, or null if not available. */
  function openDb() {
    if (!dbPromise) {
      dbPromise = new Promise(function (resolve) {
        try {
          const request = indexedDB.open(DB_NAME, 1);
          // Runs the very first time: create the table ("object store").
          request.onupgradeneeded = function () { request.result.createObjectStore(STORE); };
          request.onsuccess = function () { resolve(request.result); };
          request.onerror = function () { resolve(null); };
        } catch (err) {
          resolve(null);
        }
      });
    }
    return dbPromise;
  }

  /** Run one IndexedDB request and wait for its result. */
  function idbRequest(db, mode, makeRequest) {
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(STORE, mode);
      const request = makeRequest(tx.objectStore(STORE));
      tx.oncomplete = function () { resolve(request.result); };
      tx.onerror = function () { reject(tx.error); };
      tx.onabort = function () { reject(tx.error); };
    });
  }

  async function put(id, data) {
    const db = await openDb();
    if (db) return idbRequest(db, 'readwrite', function (s) { return s.put(data, id); });
    try {
      localStorage.setItem(LS_PREFIX + id, data);
    } catch (err) {
      throw new Error('quota');
    }
  }

  async function get(id) {
    if (!id) return null;
    if (cache.has(id)) return cache.get(id);
    const db = await openDb();
    const data = db
      ? await idbRequest(db, 'readonly', function (s) { return s.get(id); })
      : localStorage.getItem(LS_PREFIX + id);
    if (data) cache.set(id, data);
    return data || null;
  }

  async function remove(id) {
    cache.delete(id);
    const db = await openDb();
    if (db) return idbRequest(db, 'readwrite', function (s) { return s.delete(id); });
    localStorage.removeItem(LS_PREFIX + id);
  }

  async function allIds() {
    const db = await openDb();
    if (db) return idbRequest(db, 'readonly', function (s) { return s.getAllKeys(); });
    return Object.keys(localStorage)
      .filter(function (k) { return k.startsWith(LS_PREFIX); })
      .map(function (k) { return k.slice(LS_PREFIX.length); });
  }

  // ---------- Adding a picture ----------

  /**
   * Read a picture file, shrink it so its longest side is at most maxSize
   * pixels, store it, and return its new id.
   * WebP format keeps transparency (nice for category icons) and is small.
   */
  async function importFile(file, maxSize) {
    const data = await shrink(file, maxSize);
    const id = 'img_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    await put(id, data);
    cache.set(id, data);
    return id;
  }

  function shrink(file, maxSize) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/webp', 0.85));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('not-an-image'));
      };
      img.src = url;
    });
  }

  // ---------- Helpers for games ----------

  /** All picture ids used by one game. */
  function idsOf(game) {
    const ids = [];
    game.categories.forEach(function (cat) {
      if (cat.image) ids.push(cat.image);
      cat.questions.forEach(function (q) { if (q.image) ids.push(q.image); });
    });
    return ids;
  }

  /** Load a game's pictures into memory, so the board can draw them instantly. */
  function preload(game) {
    return Promise.all(idsOf(game).map(get)).catch(function (err) {
      console.warn('Some pictures could not be loaded', err);
    });
  }

  /** The picture data if it is already in memory (else null). */
  function cached(id) {
    return (id && cache.get(id)) || null;
  }

  /**
   * Delete stored pictures that no saved game uses.
   * keepIds: extra ids to keep (e.g. pictures in a game still being edited).
   */
  async function cleanup(keepIds) {
    try {
      const used = new Set(keepIds || []);
      App.Storage.loadAll().forEach(function (g) { idsOf(g).forEach(function (id) { used.add(id); }); });
      const stored = await allIds();
      await Promise.all(stored.filter(function (id) { return !used.has(id); }).map(remove));
    } catch (err) {
      console.warn('Picture cleanup failed', err);
    }
  }

  /** Store picture data under a known id (used when importing games). */
  async function save(id, data) {
    await put(id, data);
    cache.set(id, data);
  }

  return {
    importFile: importFile,
    save: save,
    get: get,
    cached: cached,
    preload: preload,
    idsOf: idsOf,
    cleanup: cleanup,
  };
})();
