/*
 * editor.js – The Game editor.
 *
 * How it works:
 *  - When you open a game we make a "draft" copy of it. All typing changes
 *    the draft only. Nothing is saved until you press Save.
 *  - render() builds the whole form from the draft.
 *  - Typing in a box updates the draft directly (without rebuilding the
 *    form, so you don't lose your cursor position).
 *  - Changing the number of categories/questions/teams resizes the draft
 *    (keeping what you already wrote) and rebuilds the form.
 */

window.App = window.App || {};

App.Editor = (function () {
  const t = function (k, v) { return App.t(k, v); };
  const L = App.Storage.LIMITS;

  let draft = null;        // the game being edited
  let savedJson = '';      // the game as last saved (to detect unsaved changes)
  let original = null;     // sizes when the editor was opened
  let isNew = false;       // true if the game has never been saved

  function init() {
    document.getElementById('editor-back').addEventListener('click', goBack);
    document.getElementById('editor-save').addEventListener('click', function () { save(false); });
    document.getElementById('editor-play').addEventListener('click', function () { save(true); });
  }

  /** Open the editor for a game. */
  function open(game, newGame) {
    draft = JSON.parse(JSON.stringify(game));      // deep copy
    if (!draft.catImagePos) draft.catImagePos = 'below';   // games made before pictures existed
    savedJson = newGame ? '' : JSON.stringify(draft);   // compare against the draft, defaults included
    isNew = !!newGame;
    original = sizesOf(game);
    App.showScreen('editor');
    render();
  }

  function sizesOf(game) {
    return { cats: game.categories.length, qs: game.points.length, teams: game.teams.length };
  }

  // ---------- Building the form ----------

  function render() {
    if (!draft) return;
    const body = document.getElementById('editor-body');
    body.innerHTML = '';

    // --- Game name ---
    body.append(App.el('div', { className: 'panel' }, [
      field(t('gameName'), textInput(draft.name, function (v) { draft.name = v; }, 'input-big', false)),
    ]));

    // --- Empty-field summary (filled by updateEmptySummary) ---
    body.append(App.el('div', { id: 'empty-summary', className: 'empty-summary' }));

    // --- Settings ---
    const settings = App.el('div', { className: 'panel' }, [App.el('h2', null, t('settings'))]);

    settings.append(App.el('div', { className: 'row' }, [
      field(t('numCategories'), numberSelect(L.minCategories, L.maxCategories, draft.categories.length, resizeCategories)),
      field(t('numQuestions'), numberSelect(L.minQuestions, L.maxQuestions, draft.points.length, resizeQuestions)),
    ]));

    // Point values: one small number box per row of the board
    const pointsRow = App.el('div', { className: 'points-row' });
    draft.points.forEach(function (p, i) {
      const input = App.el('input', { type: 'number', value: p, step: 50, lang: 'en' });
      input.addEventListener('input', function () {
        draft.points[i] = parseInt(input.value, 10) || 0;
        // Update the point labels next to each question
        document.querySelectorAll('.q-pts-' + i).forEach(function (el) { el.textContent = draft.points[i]; });
      });
      pointsRow.append(input);
    });
    settings.append(field(t('pointValues'), pointsRow));

    // Timer
    const secondsInput = App.el('input', { type: 'number', lang: 'en', min: 5, max: 600, value: draft.timerSeconds, disabled: !draft.timerOn });
    secondsInput.addEventListener('input', function () {
      draft.timerSeconds = Math.max(1, parseInt(secondsInput.value, 10) || 30);
    });
    settings.append(App.el('div', { className: 'row' }, [
      field(t('timer'), checkbox(t('timerOn'), draft.timerOn, function (on) {
        draft.timerOn = on;
        secondsInput.disabled = !on;
      })),
      field(t('timerSeconds'), secondsInput),
      field(t('sound'), checkbox(t('soundOn'), draft.soundOn, function (on) { draft.soundOn = on; })),
    ]));

    // Where category pictures go on the board: under or beside the title
    const posSelect = App.el('select');
    [['below', t('posBelow')], ['beside', t('posBeside')]].forEach(function (opt) {
      posSelect.append(App.el('option', { value: opt[0], selected: draft.catImagePos === opt[0] }, opt[1]));
    });
    posSelect.addEventListener('change', function () { draft.catImagePos = posSelect.value; });
    settings.append(field(t('catImagePos'), posSelect));
    body.append(settings);

    // --- Teams ---
    const teamsPanel = App.el('div', { className: 'panel' }, [App.el('h2', null, t('teams'))]);
    teamsPanel.append(field(t('numTeams'), numberSelect(L.minTeams, L.maxTeams, draft.teams.length, resizeTeams)));
    const teamsRow = App.el('div', { className: 'teams-row' });
    draft.teams.forEach(function (name, i) {
      teamsRow.append(textInput(name, function (v) { draft.teams[i] = v; }, '', false, t('teamN', { n: i + 1 })));
    });
    teamsPanel.append(teamsRow);
    body.append(teamsPanel);

    // --- Categories and questions ---
    const catsPanel = App.el('div', { className: 'panel' }, [App.el('h2', null, t('categories'))]);
    draft.categories.forEach(function (cat, c) {
      const block = App.el('div', { className: 'category-block' });
      block.append(App.el('div', { className: 'category-head' }, [
        App.el('span', { className: 'cat-num' }, t('categoryN', { n: c + 1 })),
        textInput(cat.title, function (v) { cat.title = v; }, 'input-big', true, t('categoryTitle')),
        // A small picture that represents the category (optional)
        imagePicker(function () { return cat.image; }, function (id) { cat.image = id; }, 500, 'cat'),
      ]));
      block.append(App.el('div', { className: 'question-row question-labels' }, [
        App.el('span'), App.el('span', null, t('question')), App.el('span', null, t('answer')), App.el('span', null, t('picture')),
      ]));
      cat.questions.forEach(function (q, i) {
        const questionBox = textArea(q.text, function (v) { q.text = v; }, t('question'));
        // A question with a picture but no text is fine (e.g. "Whose flag is this?")
        questionBox.hasImage = function () { return !!q.image; };
        block.append(App.el('div', { className: 'question-row' }, [
          App.el('span', { className: 'q-pts q-pts-' + i }, draft.points[i]),
          questionBox,
          textArea(q.answer, function (v) { q.answer = v; }, t('answer')),
          imagePicker(function () { return q.image; }, function (id) { q.image = id; updateEmptySummary(); }, 1600, 'question'),
        ]));
      });
      catsPanel.append(block);
    });
    body.append(catsPanel);

    updateEmptySummary();
  }

  // ---------- Small builders for form controls ----------

  /**
   * A picture chooser: shows "Add picture", or a thumbnail with a ✕ to
   * remove it. You can also drag a picture file onto it.
   *  getId()   – returns the current picture id (or null)
   *  setId(id) – stores a new id (or null to remove)
   *  maxSize   – longest side in pixels after shrinking
   *  kind      – 'cat' or 'question' (only changes the size a little)
   */
  function imagePicker(getId, setId, maxSize, kind) {
    const wrap = App.el('div', { className: 'img-picker ' + kind, title: t('addPictureHint') });
    // A hidden file box; our nicer button "clicks" it for us.
    const fileInput = App.el('input', { type: 'file', accept: 'image/*', className: 'hidden' });

    function draw() {
      wrap.innerHTML = '';
      wrap.append(fileInput);
      const id = getId();
      if (id) {
        const img = App.el('img', { className: 'img-thumb', alt: '', title: t('changePicture'), onclick: function () { fileInput.click(); } });
        App.Images.get(id).then(function (src) { if (src) img.src = src; });
        const remove = App.el('button', { type: 'button', className: 'img-remove', title: t('removePicture'), onclick: function () { setId(null); draw(); } }, '✕');
        wrap.append(img, remove);
      } else {
        wrap.append(App.el('button', { type: 'button', className: 'btn btn-small btn-ghost img-add', onclick: function () { fileInput.click(); } }, t('addPicture')));
      }
    }

    async function useFile(file) {
      if (!file) return;
      try {
        const id = await App.Images.importFile(file, maxSize);
        setId(id);
        draw();
      } catch (err) {
        App.alertBox(err.message === 'quota' ? t('storageFull') : t('pictureError'));
      }
    }

    fileInput.addEventListener('change', function () {
      useFile(fileInput.files[0]);
      fileInput.value = '';   // so choosing the same file again still works
    });
    // Drag and drop
    wrap.addEventListener('dragover', function (e) { e.preventDefault(); wrap.classList.add('drag'); });
    wrap.addEventListener('dragleave', function () { wrap.classList.remove('drag'); });
    wrap.addEventListener('drop', function (e) {
      e.preventDefault();
      wrap.classList.remove('drag');
      useFile(e.dataTransfer.files[0]);
    });

    draw();
    return wrap;
  }

  function field(labelText, control) {
    return App.el('div', { className: 'field' }, [
      App.el('span', { className: 'field-label' }, labelText),
      control,
    ]);
  }

  /**
   * A one-line text box. dir="auto" makes Arabic type right-to-left.
   * checkEmpty = true adds it to the "empty fields" check.
   */
  function textInput(value, onChange, className, checkEmpty, placeholder) {
    const input = App.el('input', { type: 'text', value: value || '', dir: 'auto', className: className || '', placeholder: placeholder || '' });
    input.addEventListener('input', function () {
      onChange(input.value);
      if (checkEmpty) updateEmptySummary();
    });
    if (checkEmpty) input.dataset.required = 'yes';
    return input;
  }

  /** A multi-line text box (questions and answers can be longer). */
  function textArea(value, onChange, placeholder) {
    const area = App.el('textarea', { value: value || '', dir: 'auto', rows: 2, placeholder: placeholder || '' });
    area.dataset.required = 'yes';
    area.addEventListener('input', function () {
      onChange(area.value);
      updateEmptySummary();
    });
    return area;
  }

  function checkbox(labelText, checked, onChange) {
    const box = App.el('input', { type: 'checkbox', checked: checked });
    box.addEventListener('change', function () { onChange(box.checked); });
    return App.el('label', { className: 'check' }, [box, labelText]);
  }

  /** A dropdown with the numbers min..max. */
  function numberSelect(min, max, current, onChange) {
    const select = App.el('select', { className: 'btn btn-secondary' });
    for (let n = min; n <= max; n++) {
      select.append(App.el('option', { value: n, selected: n === current }, n));
    }
    select.addEventListener('change', function () { onChange(parseInt(select.value, 10)); });
    return select;
  }

  // ---------- Resizing (keeps what you already typed) ----------

  function resizeCategories(n) {
    while (draft.categories.length < n) draft.categories.push(App.Storage.makeEmptyCategory(draft.points.length));
    draft.categories.length = n;
    render();
  }

  function resizeQuestions(n) {
    while (draft.points.length < n) {
      // Continue the pattern: next value = last value + 100
      const last = draft.points[draft.points.length - 1] || 0;
      draft.points.push(last + 100);
    }
    draft.points.length = n;
    draft.categories.forEach(function (cat) {
      while (cat.questions.length < n) cat.questions.push({ text: '', answer: '' });
      cat.questions.length = n;
    });
    render();
  }

  function resizeTeams(n) {
    while (draft.teams.length < n) draft.teams.push(t('teamN', { n: draft.teams.length + 1 }));
    draft.teams.length = n;
    render();
  }

  // ---------- Empty-field check ----------

  /** Returns a list of human-readable descriptions of empty fields. */
  function findEmpty(game) {
    const list = [];
    game.categories.forEach(function (cat, c) {
      if (!cat.title.trim()) list.push(t('emptyCategory', { c: c + 1 }));
      cat.questions.forEach(function (q, i) {
        const missing = [];
        // A picture counts as a question too.
        if (!q.text.trim() && !q.image) missing.push(t('question'));
        if (!q.answer.trim()) missing.push(t('answer'));
        if (missing.length) {
          list.push(t('emptyQuestion', { c: c + 1, p: game.points[i], what: missing.join(' + ') }));
        }
      });
    });
    return list;
  }

  function updateEmptySummary() {
    // Outline every empty required box in red
    document.querySelectorAll('#editor-body [data-required]').forEach(function (el) {
      const filledByPicture = el.hasImage && el.hasImage();
      el.classList.toggle('is-empty', !el.value.trim() && !filledByPicture);
    });

    const box = document.getElementById('empty-summary');
    if (!box) return;
    const empty = findEmpty(draft);
    box.innerHTML = '';
    if (empty.length === 0) {
      box.className = 'empty-summary ok';
      box.textContent = t('allFilled');
    } else {
      box.className = 'empty-summary warn';
      box.append(t('emptyCount', { n: empty.length }));
      const ul = App.el('ul');
      empty.forEach(function (text) { ul.append(App.el('li', null, text)); });
      box.append(ul);
    }
  }

  // ---------- Saving / leaving ----------

  function hasUnsavedChanges() {
    return JSON.stringify(draft) !== savedJson;
  }

  async function save(thenPlay) {
    // If the board size or number of teams changed, old scores no longer fit.
    const now = sizesOf(draft);
    const changed = now.cats !== original.cats || now.qs !== original.qs || now.teams !== original.teams;
    if (!isNew && changed && App.Storage.hasProgress(draft.id)) {
      if (!(await App.confirmBox(t('structureChanged')))) return;
      App.Storage.clearPlayState(draft.id);
    }

    App.Storage.saveGame(draft);
    savedJson = JSON.stringify(draft);
    // Delete pictures that were replaced or removed (keep the ones still in the editor).
    App.Images.cleanup(App.Images.idsOf(draft));
    original = now;
    isNew = false;

    if (thenPlay) {
      App.Board.open(draft.id);
    } else {
      flashSaved();
    }
  }

  function flashSaved() {
    const btn = document.getElementById('editor-save');
    btn.textContent = t('saved');
    setTimeout(function () { btn.textContent = t('save'); }, 1500);
  }

  async function goBack() {
    if (hasUnsavedChanges() && !(await App.confirmBox(t('unsavedChanges')))) return;
    draft = null;
    App.Images.cleanup();   // forget pictures added but never saved
    App.Home.open();
  }

  return { init: init, open: open, render: render, findEmpty: findEmpty };
})();
