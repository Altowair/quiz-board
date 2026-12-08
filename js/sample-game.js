/*
 * sample-game.js – An example game so you can try the app right away.
 *
 * It is added to your saved games the first time you open the app.
 * After that you can edit it, duplicate it or delete it like any other
 * game. (If you delete it, it won't come back.)
 *
 * It mixes English and Arabic on purpose, to show that both display
 * correctly on the same board.
 */

window.App = window.App || {};

App.installSampleGame = function () {
  const FLAG = 'quizboard.sampleInstalled';
  if (localStorage.getItem(FLAG)) return;   // already added once

  // A tiny helper so each question is one short line below.
  function q(text, answer) { return { text: text, answer: answer }; }

  const game = {
    id: App.Storage.newId(),
    name: 'Sample game – لعبة تجريبية',
    points: [100, 200, 300, 400, 500],
    teams: ['Falcons', 'الصقور', 'Tigers'],
    timerOn: true,
    timerSeconds: 30,
    soundOn: true,
    categories: [
      {
        title: 'Science',
        questions: [
          q('What planet is known as the Red Planet?', 'Mars'),
          q('What gas do plants absorb from the air?', 'Carbon dioxide (CO₂)'),
          q('How many bones are in the adult human body?', '206'),
          q('What is the chemical symbol for gold?', 'Au'),
          q('What is the speed of light, approximately, in km per second?', 'About 300,000 km/s'),
        ],
      },
      {
        title: 'عواصم عربية',
        questions: [
          q('ما هي عاصمة مصر؟', 'القاهرة'),
          q('ما هي عاصمة المملكة العربية السعودية؟', 'الرياض'),
          q('ما هي عاصمة المغرب؟', 'الرباط'),
          q('ما هي عاصمة سلطنة عُمان؟', 'مسقط'),
          q('ما هي عاصمة موريتانيا؟', 'نواكشوط'),
        ],
      },
      {
        title: 'Geography',
        questions: [
          q('What is the largest ocean on Earth?', 'The Pacific Ocean'),
          q('On which continent is the Sahara Desert?', 'Africa'),
          q('What is the longest river in the world?', 'The Nile (some measurements say the Amazon)'),
          q('Which country has the most people?', 'India'),
          q('What is the smallest country in the world?', 'Vatican City'),
        ],
      },
      {
        title: 'Animals – الحيوانات',
        questions: [
          q('What is the largest animal on Earth?', 'The blue whale'),
          q('ما هو الحيوان الملقب بسفينة الصحراء؟', 'الجمل'),
          q('How many legs does a spider have?', '8'),
          q('ما اسم صغير الأسد؟', 'الشبل'),
          q('Which bird is the fastest in a dive?', 'The peregrine falcon'),
        ],
      },
      {
        title: 'Mixed – منوعات',
        questions: [
          q('How many days are in a leap year?', '366'),
          q('كم عدد ألوان قوس قزح؟', 'سبعة ألوان'),
          q('In which city is the Eiffel Tower?', 'Paris'),
          q('ما هي أطول سورة في القرآن الكريم؟', 'سورة البقرة'),
          q('Who painted the Mona Lisa?', 'Leonardo da Vinci'),
        ],
      },
    ],
  };

  App.Storage.saveGame(game);
  localStorage.setItem(FLAG, 'yes');
};
