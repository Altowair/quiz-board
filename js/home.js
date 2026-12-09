/*
 * home.js – The Home screen: a list of your saved games with
 * Play / Edit / Duplicate / Delete buttons, and "Create new game".
 */

window.App = window.App || {};

App.Home = (function () {
  const t = function (k, v) { return App.t(k, v); };

  function init() {
    // Import: our button opens the hidden file chooser.
    const fileInput = document.getElementById('import-file');
    document.getElementById('btn-import').addEventListener('click', function () { fileInput.click(); });
    fileInput.addEventListener('change', function () {
      if (fileInput.files[0]) App.Transfer.importFile(fileInput.files[0]);
      fileInput.value = '';   // so the same file can be chosen again
    });
    document.getElementById('btn-export-all').addEventListener('click', function () {
      App.Transfer.exportGames(App.Storage.loadAll(), 'quiz-games-backup');
    });

    document.getElementById('btn-create').addEventListener('click', function () {
      const game = App.Storage.createEmptyGame('');
      // Give the default teams names in the current language.
      game.teams = game.teams.map(function (_, i) { return t('teamN', { n: i + 1 }); });
      App.Editor.open(game, true);   // true = it's a new, not-yet-saved game
    });
  }

  function open() {
    App.showScreen('home');
    render();
  }

  /** Rebuild the list of games. */
  function render() {
    const list = document.getElementById('game-list');
    list.innerHTML = '';
    const games = App.Storage.loadAll();

    if (games.length === 0) {
      list.append(App.el('li', { className: 'empty-note' }, t('noGames')));
      return;
    }

    // Newest-edited first
    games.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });

    games.forEach(function (game) {
      const info = t('gameInfo', {
        cats: game.categories.length,
        qs: game.points.length,
        teams: game.teams.length,
      });
      const badge = App.Storage.hasProgress(game.id)
        ? App.el('span', { className: 'badge' }, t('inProgress'))
        : null;

      const item = App.el('li', { className: 'game-item' }, [
        App.el('div', { className: 'game-item-text' }, [
          // dir="auto" lets an Arabic or English name show in its own direction
          App.el('div', { className: 'game-name', dir: 'auto' }, game.name || t('untitled')),
          App.el('div', { className: 'game-info' }, [info, ' ', badge]),
        ]),
        App.el('div', { className: 'game-item-buttons' }, [
          App.el('button', { className: 'btn btn-primary', type: 'button', onclick: function () { App.Board.open(game.id); } }, t('play')),
          App.el('button', { className: 'btn btn-secondary', type: 'button', onclick: function () { App.Editor.open(App.Storage.getGame(game.id), false); } }, t('edit')),
          App.el('button', { className: 'btn btn-ghost', type: 'button', onclick: function () { duplicate(game); } }, t('duplicate')),
          App.el('button', { className: 'btn btn-ghost', type: 'button', onclick: function () { App.Transfer.exportGames([App.Storage.getGame(game.id)], game.name || t('untitled')); } }, t('exportGame')),
          App.el('button', { className: 'btn btn-danger', type: 'button', onclick: function () { remove(game); } }, t('delete')),
        ]),
      ]);
      list.append(item);
    });
  }

  function duplicate(game) {
    App.Storage.duplicateGame(game.id, t('copyOf', { name: game.name || t('untitled') }));
    render();
  }

  async function remove(game) {
    const sure = await App.confirmBox(t('deleteConfirm', { name: game.name || t('untitled') }));
    if (sure) {
      App.Storage.deleteGame(game.id);
      App.Images.cleanup();   // delete its pictures (unless another game uses them)
      render();
    }
  }

  return { init: init, open: open, render: render };
})();
