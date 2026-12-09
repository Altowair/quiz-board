/*
 * app.js – Starts the app and holds small shared helpers:
 *   - showScreen(): switch between Home, Editor and Board
 *   - App.confirmBox() / App.promptBox() / App.alertBox(): nice popups
 *   - App.el(): a shortcut for creating HTML elements in JavaScript
 *
 * This file is loaded LAST, so everything else already exists.
 */

window.App = window.App || {};

/**
 * Create an HTML element.
 *   App.el('button', { className: 'btn', onclick: fn }, 'Click me')
 * - props: properties to set (className, textContent, onclick, dir, ...)
 * - children: strings or elements to put inside
 */
App.el = function (tag, props, children) {
  const node = document.createElement(tag);
  if (props) {
    for (const key in props) {
      if (key === 'dataset') Object.assign(node.dataset, props[key]);
      else if (key === 'attrs') {
        for (const a in props.attrs) node.setAttribute(a, props.attrs[a]);
      } else node[key] = props[key];
    }
  }
  // (We check for undefined instead of using "children || []" because the
  //  number 0 is a real value we want to show – e.g. a score of 0.)
  [].concat(children === undefined ? [] : children).forEach(function (child) {
    if (child === null || child === undefined) return;
    node.append(child instanceof Node ? child : String(child));
  });
  return node;
};

// ---------- Screen switching ----------

App.currentScreen = 'home';

/** Show one screen ('home', 'editor' or 'board') and hide the others. */
App.showScreen = function (name) {
  document.querySelectorAll('.screen').forEach(function (s) {
    s.classList.toggle('active', s.id === 'screen-' + name);
  });
  App.currentScreen = name;
  window.scrollTo(0, 0);
};

// ---------- Popups (modal dialogs) ----------
// They return a Promise, so you can write:  if (await App.confirmBox('Sure?')) {...}

App.modal = function (options) {
  const backdrop = document.getElementById('modal');
  const message = document.getElementById('modal-message');
  const input = document.getElementById('modal-input');
  const ok = document.getElementById('modal-ok');
  const cancel = document.getElementById('modal-cancel');

  message.textContent = options.message;
  ok.textContent = App.t('ok');
  cancel.textContent = App.t('cancel');
  cancel.classList.toggle('hidden', !options.showCancel);
  input.classList.toggle('hidden', !options.withInput);
  input.value = options.defaultValue !== undefined ? options.defaultValue : '';
  input.type = options.inputType || 'text';
  input.lang = 'en';   // show 0-9 digits in number boxes, whatever the computer's language
  backdrop.classList.remove('hidden');
  (options.withInput ? input : ok).focus();
  if (options.withInput) input.select();

  return new Promise(function (resolve) {
    function finish(result) {
      backdrop.classList.add('hidden');
      ok.onclick = cancel.onclick = input.onkeydown = null;
      resolve(result);
    }
    ok.onclick = function () { finish(options.withInput ? input.value : true); };
    cancel.onclick = function () { finish(options.withInput ? null : false); };
    input.onkeydown = function (e) {
      if (e.key === 'Enter') ok.onclick();
      if (e.key === 'Escape') cancel.onclick();
    };
  });
};

App.alertBox = function (message) {
  return App.modal({ message: message });
};
App.confirmBox = function (message) {
  return App.modal({ message: message, showCancel: true });
};
App.promptBox = function (message, defaultValue, inputType) {
  return App.modal({ message: message, showCancel: true, withInput: true, defaultValue: defaultValue, inputType: inputType });
};

// ---------- Themes ----------
// Each theme is a block of colors in css/style.css (html[data-theme="..."]).
// The name in this list must match the name used there.
App.THEMES = ['modern', 'ramadan', 'daylight'];

/** Switch to a theme and remember it for next time. */
App.applyTheme = function (name) {
  if (App.THEMES.indexOf(name) < 0) name = App.THEMES[0];
  document.documentElement.dataset.theme = name;
  localStorage.setItem('quizboard.theme', name);
  // Keep every theme dropdown on the page showing the same choice.
  document.querySelectorAll('.theme-select').forEach(function (select) { select.value = name; });
};

/** Fill the theme dropdowns (in the current language) and listen for changes. */
App.fillThemeSelects = function () {
  const current = document.documentElement.dataset.theme;
  document.querySelectorAll('.theme-select').forEach(function (select) {
    select.innerHTML = '';
    App.THEMES.forEach(function (name) {
      // Label keys look like "theme_modern" (see i18n.js)
      select.append(App.el('option', { value: name }, App.t('theme_' + name)));
    });
    select.value = current;
    select.onchange = function () { App.applyTheme(select.value); };
  });
};

// ---------- Start-up ----------

/** When the language changes, redraw whichever screen is visible. */
App.onLanguageChange = function () {
  App.fillThemeSelects();
  if (App.currentScreen === 'home') App.Home.render();
  if (App.currentScreen === 'editor') App.Editor.render();
  if (App.currentScreen === 'board') App.Board.render();
};

document.addEventListener('DOMContentLoaded', function () {
  App.installSampleGame();          // adds the example game the first time
  App.applyLanguage();              // English or Arabic labels + direction
  App.applyTheme(document.documentElement.dataset.theme);
  App.fillThemeSelects();
  App.Images.cleanup();             // remove pictures no game uses any more
  document.getElementById('lang-toggle').addEventListener('click', App.toggleLanguage);

  // If a picture is dropped outside a drop area, don't let the browser
  // leave the app to show the picture.
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  App.Home.init();
  App.Editor.init();
  App.Board.init();

  // If a game was on screen before a refresh, go straight back to it.
  // Otherwise start on the home screen.
  const activeGame = sessionStorage.getItem('quizboard.activeGame');
  if (activeGame && App.Storage.getGame(activeGame)) {
    App.Board.open(activeGame, true);
  } else {
    App.Home.open();
  }
});
