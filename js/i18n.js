/*
 * i18n.js – Interface language (English / Arabic).
 *
 * "i18n" is a common short name for "internationalization"
 * (i + 18 letters + n).
 *
 * How it works:
 *  - STRINGS holds every interface label in both languages.
 *  - t('key') returns the label in the current language.
 *  - Elements in index.html with data-i18n="key" are filled automatically
 *    by applyLanguage().
 *  - {name}-style placeholders are replaced: t('deleteConfirm', {name: 'X'}).
 *
 * Only the *interface* is translated here. Text you type yourself
 * (questions, team names...) is shown exactly as you typed it.
 */

// One global object that every other file adds to. This keeps our code
// from creating lots of separate global variables.
window.App = window.App || {};

App.STRINGS = {
  en: {
    appTitle: 'Quiz Board',
    otherLanguage: 'العربية',
    myGames: 'My games',
    createGame: '+ Create new game',
    noGames: 'No games yet. Click "Create new game" to start.',
    play: '▶ Play',
    edit: '✎ Edit',
    duplicate: '⧉ Duplicate',
    delete: '🗑 Delete',
    copyOf: '{name} (copy)',
    deleteConfirm: 'Delete the game "{name}"? This cannot be undone.',
    untitled: 'Untitled game',
    gameInfo: '{cats} categories × {qs} questions · {teams} teams',
    inProgress: 'in progress',
    ok: 'OK',
    cancel: 'Cancel',
    // Export / import
    exportGame: '⬇ Export',
    exportAll: '⬇ Export all',
    importGames: '⬆ Import',
    noGamesToExport: 'There are no games to export.',
    exportPassword: 'Optional: choose a password to protect this file.\nWithout it, nobody can open the file. If you forget it, the file cannot be recovered.\n\nLeave empty to save without a password.',
    repeatPassword: 'Type the same password again:',
    passwordMismatch: "The two passwords didn't match. Please try again.",
    enterPassword: 'This file is protected. Enter its password:',
    wrongPassword: 'Wrong password. Please try again.',
    notQuizFile: "This file isn't a Quiz Board export.",
    importDone: 'Imported {n} game(s) ✓',
    theme: 'Theme',
    theme_modern: '✦ Modern',
    theme_ramadan: '☾ Ramadan',
    theme_daylight: '☀ Daylight',

    // Pictures
    picture: 'Picture',
    addPicture: '🖼 Add picture',
    changePicture: 'Click to choose a different picture (or drop one here)',
    addPictureHint: 'Choose a picture, or drag one here',
    removePicture: 'Remove picture',
    pictureError: 'That file could not be read as a picture. Try a JPG or PNG.',
    storageFull: 'There is not enough storage space for this picture. Try removing some pictures or games.',
    catImagePos: 'Category pictures',
    posBelow: 'Under the title',
    posBeside: 'Beside the title',
    imageOnly: '(picture)',

    // Editor
    back: '← Back',
    editGame: 'Edit game',
    save: 'Save',
    saveAndPlay: 'Save & play',
    saved: 'Saved ✓',
    gameName: 'Game name',
    settings: 'Settings',
    numCategories: 'Number of categories (2-8)',
    numQuestions: 'Questions per category (3-6)',
    pointValues: 'Point values',
    teams: 'Teams',
    numTeams: 'Number of teams (2-6)',
    teamN: 'Team {n}',
    timer: 'Timer',
    timerOn: 'Use a countdown timer',
    timerSeconds: 'Seconds per question',
    sound: 'Sound',
    soundOn: 'Sound effects on',
    categories: 'Categories & questions',
    categoryN: 'Category {n}',
    categoryTitle: 'Category title',
    question: 'Question',
    answer: 'Answer',
    allFilled: 'All categories and questions are filled in ✓',
    emptyCount: '{n} empty field(s) – highlighted in red below:',
    emptyCategory: 'Category {c}: title',
    emptyQuestion: 'Category {c}, {p} points: {what}',
    playAnyway: 'Some fields are still empty:\n\n{list}\n\nPlay anyway?',
    unsavedChanges: 'You have unsaved changes. Leave without saving?',
    structureChanged: 'You changed the board size or teams. The current scores and used tiles of this game will be reset. Continue?',

    // Board
    home: '⌂ Home',
    resetGame: '↺ Reset game',
    resetConfirm: 'Start over? All scores go back to 0 and all tiles become available again.',
    fullscreen: '⛶ Full screen',
    endGame: '🏁 End game',
    showAnswer: 'Show answer',
    hideAnswer: 'Hide answer',
    pause: '❚❚ Pause',
    resume: '▶ Resume',
    restartTimer: '↻ Restart timer',
    closeToBoard: 'Close ✕',
    timesUp: "Time's up!",
    noQuestion: '(no question written)',
    noAnswer: '(no answer written)',
    editScore: 'New score for {name}:',
    finalScores: 'Final scores',
    winner: 'Winner!',
    tie: "It's a tie!",
    backToBoard: 'Back to board',
    pointsShort: 'pts',
    unuseTile: 'Mark this question as NOT used again?',
    plusTitle: 'Add the current question points',
    minusTitle: 'Subtract the current question points',
    scoreTitle: 'Click to type a score',
  },

  ar: {
    appTitle: 'لوحة المسابقة',
    otherLanguage: 'English',
    myGames: 'ألعابي',
    createGame: '+ إنشاء لعبة جديدة',
    noGames: 'لا توجد ألعاب بعد. اضغط "إنشاء لعبة جديدة" للبدء.',
    play: '▶ ابدأ اللعب',
    edit: '✎ تعديل',
    duplicate: '⧉ نسخ',
    delete: '🗑 حذف',
    copyOf: '{name} (نسخة)',
    deleteConfirm: 'هل تريد حذف اللعبة "{name}"؟ لا يمكن التراجع عن ذلك.',
    untitled: 'لعبة بدون اسم',
    gameInfo: '{cats} فئات × {qs} أسئلة · {teams} فرق',
    inProgress: 'قيد اللعب',
    ok: 'موافق',
    cancel: 'إلغاء',
    exportGame: '⬇ تصدير',
    exportAll: '⬇ تصدير الكل',
    importGames: '⬆ استيراد',
    noGamesToExport: 'لا توجد ألعاب للتصدير.',
    exportPassword: 'اختياري: اختر كلمة مرور لحماية هذا الملف.\nبدونها لا يمكن لأحد فتح الملف. إذا نسيتها فلا يمكن استرجاع الملف.\n\nاتركها فارغة للحفظ بدون كلمة مرور.',
    repeatPassword: 'اكتب كلمة المرور نفسها مرة أخرى:',
    passwordMismatch: 'كلمتا المرور غير متطابقتين. حاول مرة أخرى.',
    enterPassword: 'هذا الملف محمي. أدخل كلمة المرور:',
    wrongPassword: 'كلمة المرور غير صحيحة. حاول مرة أخرى.',
    notQuizFile: 'هذا الملف ليس ملف تصدير من لوحة المسابقة.',
    importDone: 'تم استيراد {n} لعبة ✓',
    theme: 'المظهر',
    theme_modern: '✦ عصري',
    theme_ramadan: '☾ رمضاني',
    theme_daylight: '☀ نهاري',

    picture: 'صورة',
    addPicture: '🖼 إضافة صورة',
    changePicture: 'اضغط لاختيار صورة أخرى (أو اسحبها هنا)',
    addPictureHint: 'اختر صورة، أو اسحبها إلى هنا',
    removePicture: 'حذف الصورة',
    pictureError: 'تعذّرت قراءة هذا الملف كصورة. جرّب صورة JPG أو PNG.',
    storageFull: 'لا توجد مساحة تخزين كافية لهذه الصورة. جرّب حذف بعض الصور أو الألعاب.',
    catImagePos: 'صور الفئات',
    posBelow: 'تحت العنوان',
    posBeside: 'بجانب العنوان',
    imageOnly: '(صورة)',

    back: '→ رجوع',
    editGame: 'تعديل اللعبة',
    save: 'حفظ',
    saveAndPlay: 'حفظ وابدأ',
    saved: 'تم الحفظ ✓',
    gameName: 'اسم اللعبة',
    settings: 'الإعدادات',
    numCategories: 'عدد الفئات (2-8)',
    numQuestions: 'عدد الأسئلة في كل فئة (3-6)',
    pointValues: 'قيم النقاط',
    teams: 'الفرق',
    numTeams: 'عدد الفرق (2-6)',
    teamN: 'الفريق {n}',
    timer: 'المؤقت',
    timerOn: 'استخدام مؤقت تنازلي',
    timerSeconds: 'الثواني لكل سؤال',
    sound: 'الصوت',
    soundOn: 'تشغيل المؤثرات الصوتية',
    categories: 'الفئات والأسئلة',
    categoryN: 'الفئة {n}',
    categoryTitle: 'عنوان الفئة',
    question: 'السؤال',
    answer: 'الإجابة',
    allFilled: 'جميع الفئات والأسئلة مكتملة ✓',
    emptyCount: '{n} حقل فارغ – مميزة باللون الأحمر بالأسفل:',
    emptyCategory: 'الفئة {c}: العنوان',
    emptyQuestion: 'الفئة {c}، {p} نقطة: {what}',
    playAnyway: 'بعض الحقول ما زالت فارغة:\n\n{list}\n\nهل تريد اللعب على أي حال؟',
    unsavedChanges: 'لديك تغييرات غير محفوظة. هل تريد الخروج دون حفظ؟',
    structureChanged: 'لقد غيّرت حجم اللوحة أو الفرق. سيتم تصفير النقاط والأسئلة المستخدمة لهذه اللعبة. هل تريد المتابعة؟',

    home: '⌂ الرئيسية',
    resetGame: '↺ إعادة اللعبة',
    resetConfirm: 'البدء من جديد؟ ستعود كل النقاط إلى 0 وتصبح كل الأسئلة متاحة.',
    fullscreen: '⛶ ملء الشاشة',
    endGame: '🏁 إنهاء اللعبة',
    showAnswer: 'إظهار الإجابة',
    hideAnswer: 'إخفاء الإجابة',
    pause: '❚❚ إيقاف مؤقت',
    resume: '▶ استئناف',
    restartTimer: '↻ إعادة المؤقت',
    closeToBoard: 'إغلاق ✕',
    timesUp: 'انتهى الوقت!',
    noQuestion: '(لم يُكتب سؤال)',
    noAnswer: '(لم تُكتب إجابة)',
    editScore: 'النقاط الجديدة لـ {name}:',
    finalScores: 'النتائج النهائية',
    winner: 'الفائز!',
    tie: 'تعادل!',
    backToBoard: 'العودة إلى اللوحة',
    pointsShort: 'نقطة',
    unuseTile: 'هل تريد إعادة هذا السؤال كغير مستخدم؟',
    plusTitle: 'إضافة نقاط السؤال الحالي',
    minusTitle: 'خصم نقاط السؤال الحالي',
    scoreTitle: 'اضغط لكتابة النقاط',
  },
};

// The current language. Remembered in localStorage between visits.
App.lang = localStorage.getItem('quizboard.lang') || 'en';

/**
 * Translate a key into the current language.
 * @param {string} key   – a key from App.STRINGS
 * @param {object} vars  – optional values for {placeholders}
 */
App.t = function (key, vars) {
  let text = (App.STRINGS[App.lang] && App.STRINGS[App.lang][key]) || App.STRINGS.en[key] || key;
  if (vars) {
    for (const name in vars) {
      text = text.split('{' + name + '}').join(vars[name]);
    }
  }
  return text;
};

/**
 * Apply the current language to the page:
 *  - sets <html lang> and <html dir> (dir="rtl" mirrors the layout for Arabic)
 *  - fills every element that has a data-i18n attribute
 */
App.applyLanguage = function () {
  const html = document.documentElement;
  html.lang = App.lang;
  html.dir = App.lang === 'ar' ? 'rtl' : 'ltr';

  document.querySelectorAll('[data-i18n]').forEach(function (el) {
    el.textContent = App.t(el.dataset.i18n);
  });
  document.getElementById('lang-toggle').textContent = App.t('otherLanguage');
};

/** Switch between English and Arabic and remember the choice. */
App.toggleLanguage = function () {
  App.lang = App.lang === 'en' ? 'ar' : 'en';
  localStorage.setItem('quizboard.lang', App.lang);
  App.applyLanguage();
  // Let the visible screen redraw its dynamic parts in the new language.
  if (App.onLanguageChange) App.onLanguageChange();
};
