/*
 * transfer.js – Export games to a file, and import them back.
 *
 * WHY THIS EXISTS
 *  Your games live inside the browser (localStorage + IndexedDB), not in
 *  the project files. That means:
 *   - Publishing the code online does NOT publish your questions.
 *   - But a game you made on one computer/browser/website address is not
 *     visible on another. Export → Import is how you move games around
 *     (and a good way to keep a backup).
 *
 * THE FILE
 *  A ".quizboard.json" file containing the games and their pictures.
 *  If you choose a password, everything inside is encrypted with
 *  AES-GCM (a strong, standard encryption built into the browser) using
 *  a key made from your password. Without the password the file is
 *  unreadable. If you forget the password, the file cannot be recovered!
 */

window.App = window.App || {};

App.Transfer = (function () {
  const t = function (k, v) { return App.t(k, v); };
  const FORMAT = 'quizboard';
  const VERSION = 1;

  // ---------- Export ----------

  /** Export a list of games to a downloaded file. */
  async function exportGames(games, fileBaseName) {
    if (!games.length) return App.alertBox(t('noGamesToExport'));

    const password = await askNewPassword();
    if (password === null) return;               // cancelled

    // Collect the pictures these games use.
    const images = {};
    for (const game of games) {
      for (const id of App.Images.idsOf(game)) {
        const data = await App.Images.get(id);
        if (data) images[id] = data;
      }
    }
    const pkg = { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), games: games, images: images };
    const output = password ? await encrypt(pkg, password) : pkg;

    download(JSON.stringify(output), safeFileName(fileBaseName) + '.quizboard.json');
  }

  /**
   * Ask for an optional password (typed twice to avoid typos).
   * Returns the password, '' for no password, or null if cancelled.
   */
  async function askNewPassword() {
    while (true) {
      const first = await App.promptBox(t('exportPassword'), '', 'password');
      if (first === null || first === '') return first;
      const second = await App.promptBox(t('repeatPassword'), '', 'password');
      if (second === null) return null;
      if (first === second) return first;
      await App.alertBox(t('passwordMismatch'));
    }
  }

  /** Make the browser download some text as a file. */
  function download(text, fileName) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = App.el('a', { href: url, download: fileName });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  /** Remove characters that are not allowed in file names. */
  function safeFileName(name) {
    const cleaned = (name || '').replace(/[\\/:*?"<>|]+/g, '_').trim();
    return cleaned || 'quiz-games';
  }

  // ---------- Import ----------

  /** Read an exported file and add its games. */
  async function importFile(file) {
    let pkg;
    try {
      pkg = JSON.parse(await file.text());
    } catch (err) {
      return App.alertBox(t('notQuizFile'));
    }
    if (!pkg || pkg.format !== FORMAT) return App.alertBox(t('notQuizFile'));

    // Password-protected? Ask until it's right (or the user cancels).
    if (pkg.encrypted) {
      while (true) {
        const password = await App.promptBox(t('enterPassword'), '', 'password');
        if (password === null) return;
        try {
          pkg = await decrypt(pkg, password);
          break;
        } catch (err) {
          await App.alertBox(t('wrongPassword'));
        }
      }
    }

    if (!Array.isArray(pkg.games)) return App.alertBox(t('notQuizFile'));

    // Pictures first, then games (so games never point to a missing picture).
    const images = pkg.images || {};
    for (const id in images) {
      await App.Images.save(id, images[id]);
    }

    let count = 0;
    pkg.games.forEach(function (game) {
      const clean = normalizeGame(game);
      if (!clean) return;
      // Give it a new id if this game already exists here, so nothing is overwritten.
      if (App.Storage.getGame(clean.id)) clean.id = App.Storage.newId();
      App.Storage.saveGame(clean);
      count++;
    });

    App.Home.render();
    App.alertBox(t('importDone', { n: count }));
  }

  /** Check an imported game has the right shape, and fill in missing settings. */
  function normalizeGame(g) {
    if (!g || !Array.isArray(g.categories) || !Array.isArray(g.points) || !Array.isArray(g.teams)) return null;
    return {
      id: typeof g.id === 'string' ? g.id : App.Storage.newId(),
      name: String(g.name || ''),
      points: g.points.map(function (p) { return parseInt(p, 10) || 0; }),
      teams: g.teams.map(String),
      timerOn: g.timerOn !== false,
      timerSeconds: parseInt(g.timerSeconds, 10) || 30,
      soundOn: g.soundOn !== false,
      catImagePos: g.catImagePos === 'beside' ? 'beside' : 'below',
      categories: g.categories.map(function (cat) {
        return {
          title: String(cat.title || ''),
          image: cat.image || null,
          questions: g.points.map(function (_, i) {
            const q = (cat.questions || [])[i] || {};
            return { text: String(q.text || ''), answer: String(q.answer || ''), image: q.image || null };
          }),
        };
      }),
    };
  }

  // ---------- Encryption (Web Crypto API, built into the browser) ----------

  const encoder = new TextEncoder();

  /** Turn a password into an encryption key. PBKDF2 makes guessing slow. */
  async function deriveKey(password, salt) {
    const base = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: salt, iterations: 250000, hash: 'SHA-256' },
      base,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encrypt(obj, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt);
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, encoder.encode(JSON.stringify(obj)));
    return {
      format: FORMAT,
      version: VERSION,
      encrypted: true,
      salt: toBase64(salt),
      iv: toBase64(iv),
      data: toBase64(new Uint8Array(data)),
    };
  }

  /** Throws an error if the password is wrong. */
  async function decrypt(pkg, password) {
    const key = await deriveKey(password, fromBase64(pkg.salt));
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(pkg.iv) }, key, fromBase64(pkg.data));
    return JSON.parse(new TextDecoder().decode(data));
  }

  // Base64 turns bytes into plain text so they can go in a JSON file.
  function toBase64(bytes) {
    let binary = '';
    const CHUNK = 0x8000;   // do it in pieces; very long strings at once crash
    for (let i = 0; i < bytes.length; i += CHUNK) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK));
    }
    return btoa(binary);
  }

  function fromBase64(text) {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  return { exportGames: exportGames, importFile: importFile };
})();
