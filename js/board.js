/*
 * board.js – The game board shown on the big screen.
 *
 *  - A grid of category titles and point tiles.
 *  - Clicking a tile opens the question full screen and starts the timer.
 *  - Used tiles turn grey; clicking a grey tile asks to un-use it.
 *  - The scoreboard at the bottom has +/- buttons and editable scores.
 *  - Scores and used tiles are saved after every change (see storage.js),
 *    so refreshing the page by accident loses nothing.
 */

window.App = window.App || {};

App.Board = (function () {
  const t = function (k, v) { return App.t(k, v); };
  const $ = function (id) { return document.getElementById(id); };

  let game = null;        // the game being played
  let play = null;        // { used: [[bool]], scores: [number], lastPoints }
  let current = null;     // { c, q } of the open question, or null

  // Timer state
  let timerId = null;     // the setInterval id while counting
  let remaining = 0;      // seconds left
  let paused = false;

  function init() {
    $('board-home').addEventListener('click', goHome);
    $('board-reset').addEventListener('click', resetGame);
    $('board-fullscreen').addEventListener('click', toggleFullscreen);
    $('board-end').addEventListener('click', endGame);

    $('q-show-answer').addEventListener('click', toggleAnswer);
    $('q-pause').addEventListener('click', togglePause);
    $('q-restart').addEventListener('click', restartTimer);
    $('q-close').addEventListener('click', closeQuestion);
    // Click the question picture to show it full screen; click again to shrink.
    $('q-image').addEventListener('click', function () { $('q-image').classList.toggle('zoomed'); });

    $('final-back').addEventListener('click', function () { $('final-overlay').classList.add('hidden'); });
    $('final-home').addEventListener('click', goHome);

    // Keyboard shortcut: Escape closes the question.
    document.addEventListener('keydown', function (e) {
      if (App.currentScreen !== 'board') return;
      if (e.key !== 'Escape' || !current) return;
      // Escape first shrinks a zoomed picture, then closes the question.
      if ($('q-image').classList.contains('zoomed')) $('q-image').classList.remove('zoomed');
      else closeQuestion();
    });
  }

  /**
   * Start playing a game (by id). Warns first if some fields are empty.
   * resuming = true when we come back after a page refresh (no warning then).
   */
  async function open(gameId, resuming) {
    const g = App.Storage.getGame(gameId);
    if (!g) return false;

    const empty = App.Editor.findEmpty(g);
    if (empty.length > 0 && !resuming) {
      // Show at most 12 lines so the popup stays readable.
      let list = empty.slice(0, 12).map(function (s) { return '• ' + s; }).join('\n');
      if (empty.length > 12) list += '\n…';
      if (!(await App.confirmBox(t('playAnyway', { list: list })))) return;
    }

    game = g;
    play = App.Storage.loadPlayState(game);
    // Load this game's pictures into memory first, so tiles and questions
    // can show them instantly.
    await App.Images.preload(game);
    current = null;
    App.Sounds.enabled = game.soundOn;
    $('question-overlay').classList.add('hidden');
    $('final-overlay').classList.add('hidden');
    // Remember which game is on screen, so a refresh comes straight back here.
    // (sessionStorage is like localStorage but forgotten when the tab closes.)
    sessionStorage.setItem('quizboard.activeGame', game.id);
    App.showScreen('board');
    render();
    return true;
  }

  /** Leave the board and go to the Home screen. */
  function goHome() {
    stopTimer();
    current = null;
    sessionStorage.removeItem('quizboard.activeGame');
    $('question-overlay').classList.add('hidden');
    $('final-overlay').classList.add('hidden');
    App.Home.open();
  }

  function save() {
    App.Storage.savePlayState(game.id, play);
  }

  // ---------- Drawing ----------

  function render() {
    if (!game) return;
    $('board-title').textContent = game.name;
    renderGrid();
    renderScores();
    if (current) fillQuestion();          // keeps the overlay's texts in the right language
    if (!$('final-overlay').classList.contains('hidden')) renderFinal();
  }

  function renderGrid() {
    const grid = $('board-grid');
    grid.innerHTML = '';
    // Tell the CSS how many columns/rows to draw.
    grid.style.setProperty('--cols', game.categories.length);
    grid.style.setProperty('--rows', game.points.length);

    // Category pictures go under or beside the title (a setting in the editor).
    const pos = game.catImagePos === 'beside' ? 'beside' : 'below';
    const hasCatImages = game.categories.some(function (cat) { return App.Images.cached(cat.image); });
    grid.className = 'board-grid pos-' + pos + (hasCatImages ? ' has-cat-images' : '');

    // The grid fills row by row: first all titles, then each row of points.
    // "col-N" lets a theme give each column its own color (see Daylight).
    game.categories.forEach(function (cat, c) {
      const head = App.el('div', { className: 'cat-title col-' + (c % 8) + ' pos-' + pos });
      const src = App.Images.cached(cat.image);
      if (src) head.append(App.el('img', { className: 'cat-image', src: src, alt: '' }));
      head.append(App.el('span', { className: 'cat-name', dir: 'auto' }, cat.title));
      grid.append(head);
    });
    game.points.forEach(function (points, q) {
      game.categories.forEach(function (cat, c) {
        const used = play.used[c][q];
        const tile = App.el('button', {
          type: 'button',
          className: 'tile col-' + (c % 8) + (used ? ' used' : ''),
          onclick: function () { tileClicked(c, q); },
        }, points);
        grid.append(tile);
      });
    });
  }

  /** Draw the team cards in the bottom bar AND in the question overlay. */
  function renderScores() {
    [$('scoreboard'), $('q-scoreboard')].forEach(function (board) {
      board.innerHTML = '';
      board.style.setProperty('--teams', game.teams.length);
      game.teams.forEach(function (name, i) {
        const score = play.scores[i];
        board.append(App.el('div', { className: 'team', dataset: { team: i } }, [
          App.el('div', { className: 'team-name', dir: 'auto' }, name),
          App.el('button', { className: 'score-btn minus', type: 'button', title: t('minusTitle'), onclick: function () { changeScore(i, -1); } }, '−'),
          App.el('div', { className: 'team-score' + (score < 0 ? ' negative' : ''), title: t('scoreTitle'), onclick: function () { editScore(i); } }, score),
          App.el('button', { className: 'score-btn plus', type: 'button', title: t('plusTitle'), onclick: function () { changeScore(i, +1); } }, '+'),
        ]));
      });
    });
  }

  // ---------- Tiles and questions ----------

  async function tileClicked(c, q) {
    if (play.used[c][q]) {
      // A used tile: offer to make it available again (in case of a mistake).
      if (await App.confirmBox(t('unuseTile'))) {
        play.used[c][q] = false;
        save();
        renderGrid();
      }
      return;
    }
    openQuestion(c, q);
  }

  function openQuestion(c, q) {
    current = { c: c, q: q };
    play.used[c][q] = true;                 // it greys out once you close it
    play.lastPoints = game.points[q];       // the +/- buttons use these points
    save();

    fillQuestion();
    $('q-answer').classList.add('hidden');
    $('q-show-answer').textContent = t('showAnswer');
    $('question-overlay').classList.remove('hidden');
    App.Sounds.play('open');
    startTimer();
  }

  /** Put the question's texts into the overlay. */
  function fillQuestion() {
    const cat = game.categories[current.c];
    const q = cat.questions[current.q];
    $('q-category').textContent = cat.title;
    $('q-points').textContent = game.points[current.q] + ' ' + t('pointsShort');
    // Small category picture next to the category name
    const catSrc = App.Images.cached(cat.image);
    $('q-cat-image').classList.toggle('hidden', !catSrc);
    if (catSrc) $('q-cat-image').src = catSrc;

    // The question's own picture (if any)
    const imgSrc = App.Images.cached(q.image);
    const image = $('q-image');
    image.classList.toggle('hidden', !imgSrc);
    image.classList.remove('zoomed');
    if (imgSrc) image.src = imgSrc;

    const text = $('q-text');
    // A picture-only question has no text, and that's fine.
    text.textContent = q.text || (imgSrc ? '' : t('noQuestion'));
    text.classList.toggle('hidden', !q.text && !!imgSrc);
    text.classList.toggle('long', (q.text || '').length > 90);
    text.classList.toggle('with-image', !!imgSrc);
    $('q-answer').textContent = q.answer || t('noAnswer');
    $('q-show-answer').textContent = $('q-answer').classList.contains('hidden') ? t('showAnswer') : t('hideAnswer');
    $('q-pause').textContent = paused ? t('resume') : t('pause');
    if (game.timerOn && remaining === 0) $('q-timer').textContent = t('timesUp');
  }

  function toggleAnswer() {
    const answer = $('q-answer');
    const show = answer.classList.contains('hidden');
    answer.classList.toggle('hidden', !show);
    $('q-show-answer').textContent = show ? t('hideAnswer') : t('showAnswer');
    // Showing the answer stops the clock – the round is over.
    if (show) pauseTimer(true);
  }

  function closeQuestion() {
    stopTimer();
    current = null;
    $('question-overlay').classList.add('hidden');
    renderGrid();
  }

  // ---------- Timer ----------

  function startTimer() {
    stopTimer();
    const timerEl = $('q-timer');
    const showTimer = game.timerOn;
    // With the timer turned off, hide the clock and its buttons.
    timerEl.classList.toggle('hidden', !showTimer);
    $('q-pause').classList.toggle('hidden', !showTimer);
    $('q-restart').classList.toggle('hidden', !showTimer);
    if (!showTimer) return;

    remaining = game.timerSeconds;
    paused = false;
    $('q-pause').textContent = t('pause');
    drawTimer();
    timerId = setInterval(tick, 1000);
  }

  /** Runs once per second while the timer is going. */
  function tick() {
    if (paused) return;
    remaining--;
    if (remaining > 0 && remaining <= 5) App.Sounds.play('tick');
    if (remaining <= 0) {
      remaining = 0;
      stopTimer();
      App.Sounds.play('timesUp');
    }
    drawTimer();
  }

  function drawTimer() {
    const el = $('q-timer');
    el.classList.toggle('warning', remaining > 0 && remaining <= 5 && !paused);
    el.classList.toggle('done', remaining === 0);
    el.classList.toggle('paused', paused);
    el.textContent = remaining === 0 ? t('timesUp') : remaining;
  }

  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
  }

  function pauseTimer(forcePause) {
    if (!game.timerOn || remaining === 0) return;
    paused = forcePause === true ? true : !paused;
    $('q-pause').textContent = paused ? t('resume') : t('pause');
    drawTimer();
  }

  function togglePause() { pauseTimer(false); }

  function restartTimer() { startTimer(); }

  // ---------- Scores ----------

  /** direction: +1 (correct) or -1 (wrong). Uses the current question's points. */
  function changeScore(team, direction) {
    const points = play.lastPoints || game.points[0];
    play.scores[team] += direction * points;
    save();
    renderScores();
    App.Sounds.play(direction > 0 ? 'correct' : 'wrong');
    // Little color flash on the team's card(s)
    document.querySelectorAll('.team[data-team="' + team + '"]').forEach(function (card) {
      card.classList.add(direction > 0 ? 'flash-plus' : 'flash-minus');
    });
  }

  async function editScore(team) {
    const value = await App.promptBox(t('editScore', { name: game.teams[team] }), play.scores[team], 'number');
    if (value === null) return;               // cancelled
    const n = parseInt(value, 10);
    if (isNaN(n)) return;
    play.scores[team] = n;                    // negative numbers are fine
    save();
    renderScores();
  }

  // ---------- Toolbar actions ----------

  async function resetGame() {
    if (!(await App.confirmBox(t('resetConfirm')))) return;
    App.Storage.clearPlayState(game.id);
    play = App.Storage.freshPlayState(game);
    render();
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  }

  function endGame() {
    stopTimer();
    current = null;
    $('question-overlay').classList.add('hidden');
    renderFinal();
    $('final-overlay').classList.remove('hidden');
    App.Sounds.play('winner');
  }

  /** Final scores, highest first. Everyone sharing the top score is a winner. */
  function renderFinal() {
    const list = $('final-list');
    list.innerHTML = '';
    const ranking = game.teams.map(function (name, i) { return { name: name, score: play.scores[i] }; });
    ranking.sort(function (a, b) { return b.score - a.score; });
    const best = ranking[0].score;
    const winners = ranking.filter(function (r) { return r.score === best; }).length;

    ranking.forEach(function (r) {
      const isWinner = r.score === best;
      list.append(App.el('li', { className: isWinner ? 'winner' : '' }, [
        App.el('span', null, [
          isWinner ? '🏆 ' : '',
          App.el('span', { dir: 'auto' }, r.name),
          isWinner ? App.el('span', { className: 'winner-label' }, winners > 1 ? t('tie') : t('winner')) : null,
        ]),
        App.el('span', { className: 'final-score' }, r.score),
      ]));
    });
  }

  return { init: init, open: open, render: render };
})();
