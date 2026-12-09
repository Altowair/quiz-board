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
 *  It stays on your computer: nothing is uploaded anywhere.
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

    // Collect the pictures these games use.
    const images = {};
    for (const game of games) {
      for (const id of App.Images.idsOf(game)) {
        const data = await App.Images.get(id);
        if (data) images[id] = data;
      }
    }
    const pkg = { format: FORMAT, version: VERSION, exportedAt: new Date().toISOString(), games: games, images: images };
    download(JSON.stringify(pkg), safeFileName(fileBaseName) + '.quizboard.json');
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

  return { exportGames: exportGames, importFile: importFile };
})();
