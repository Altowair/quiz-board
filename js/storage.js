/*
 * storage.js – Saving and loading games in the browser.
 *
 * We use localStorage: a small key/value store that every browser has.
 * It only stores text, so we convert our objects to text with
 * JSON.stringify() and back with JSON.parse().
 *
 * Two kinds of data are saved:
 *  1. Games (the questions you wrote)  -> key "quizboard.games"
 *  2. Play state (scores + used tiles)  -> key "quizboard.play.<gameId>"
 *     Kept separate so a refresh during a game doesn't lose anything,
 *     and so "Reset game" can clear it without touching your questions.
 *
 * Note: localStorage belongs to this browser on this computer. Games will
 * not appear in a different browser or on another computer.
 */

window.App = window.App || {};

App.Storage = (function () {
  const GAMES_KEY = 'quizboard.games';
  const PLAY_PREFIX = 'quizboard.play.';

  // Limits from the requirements
  const LIMITS = {
    minCategories: 2, maxCategories: 8,
    minQuestions: 3, maxQuestions: 6,
    minTeams: 2, maxTeams: 6,
  };

  /** Make a unique id like "g_lq3x9a_4f2k". */
  function newId() {
    return 'g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  }

  /** Read all games (an array). Returns [] if nothing is saved yet. */
  function loadAll() {
    try {
      const raw = localStorage.getItem(GAMES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch (err) {
      console.error('Could not read saved games', err);
      return [];
    }
  }

  /** Write the whole array of games. */
  function saveAll(games) {
    localStorage.setItem(GAMES_KEY, JSON.stringify(games));
  }

  /** Find one game by id (or undefined). */
  function getGame(id) {
    return loadAll().find(function (g) { return g.id === id; });
  }

  /** Add a new game or replace an existing one with the same id. */
  function saveGame(game) {
    const games = loadAll();
    const index = games.findIndex(function (g) { return g.id === game.id; });
    game.updatedAt = Date.now();
    if (index >= 0) games[index] = game;
    else games.push(game);
    saveAll(games);
  }

  function deleteGame(id) {
    saveAll(loadAll().filter(function (g) { return g.id !== id; }));
    clearPlayState(id);
  }

  /** Copy a game under a new id and name. Returns the copy. */
  function duplicateGame(id, newName) {
    const original = getGame(id);
    if (!original) return null;
    // A quick way to deep-copy plain data: turn it into text and back.
    const copy = JSON.parse(JSON.stringify(original));
    copy.id = newId();
    copy.name = newName;
    saveGame(copy);
    return copy;
  }

  /**
   * Build an empty game with default settings.
   * Point values default to 100, 200, 300...
   */
  function createEmptyGame(name) {
    const numCats = 5, numQs = 5;
    const game = {
      id: newId(),
      name: name || '',
      points: [],
      categories: [],
      teams: ['Team 1', 'Team 2', 'Team 3'],
      timerOn: true,
      timerSeconds: 30,
      soundOn: true,
      catImagePos: 'below',   // category pictures: 'below' or 'beside' the title
    };
    for (let q = 0; q < numQs; q++) game.points.push((q + 1) * 100);
    for (let c = 0; c < numCats; c++) {
      game.categories.push(makeEmptyCategory(numQs));
    }
    return game;
  }

  function makeEmptyCategory(numQs) {
    const cat = { title: '', image: null, questions: [] };
    for (let q = 0; q < numQs; q++) cat.questions.push({ text: '', answer: '', image: null });
    return cat;
  }

  // ---------- Play state (scores and used tiles) ----------

  /**
   * Load the play state for a game. If there is none yet (or the board
   * size no longer matches), a fresh one is created.
   */
  function loadPlayState(game) {
    let state = null;
    try {
      state = JSON.parse(localStorage.getItem(PLAY_PREFIX + game.id));
    } catch (err) { state = null; }

    const fresh = freshPlayState(game);
    if (!state || !Array.isArray(state.used) || !Array.isArray(state.scores)) return fresh;

    // Make sure the saved state still fits the game (sizes may have changed).
    const fits = state.used.length === game.categories.length &&
      state.used.every(function (col) { return col.length === game.points.length; }) &&
      state.scores.length === game.teams.length;
    return fits ? state : fresh;
  }

  function freshPlayState(game) {
    return {
      // used[categoryIndex][questionIndex] = true when the question was played
      used: game.categories.map(function () {
        return game.points.map(function () { return false; });
      }),
      scores: game.teams.map(function () { return 0; }),
      lastPoints: 0,   // points of the most recently opened question
    };
  }

  function savePlayState(gameId, state) {
    localStorage.setItem(PLAY_PREFIX + gameId, JSON.stringify(state));
  }

  function clearPlayState(gameId) {
    localStorage.removeItem(PLAY_PREFIX + gameId);
  }

  /** True if the game has any score or used tile saved. */
  function hasProgress(gameId) {
    try {
      const s = JSON.parse(localStorage.getItem(PLAY_PREFIX + gameId));
      if (!s) return false;
      return s.scores.some(function (x) { return x !== 0; }) ||
        s.used.some(function (col) { return col.some(Boolean); });
    } catch (err) { return false; }
  }

  // Only these functions are visible to the rest of the app.
  return {
    LIMITS: LIMITS,
    newId: newId,
    loadAll: loadAll,
    getGame: getGame,
    saveGame: saveGame,
    deleteGame: deleteGame,
    duplicateGame: duplicateGame,
    createEmptyGame: createEmptyGame,
    makeEmptyCategory: makeEmptyCategory,
    loadPlayState: loadPlayState,
    freshPlayState: freshPlayState,
    savePlayState: savePlayState,
    clearPlayState: clearPlayState,
    hasProgress: hasProgress,
  };
})();
