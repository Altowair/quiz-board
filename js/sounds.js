/*
 * sounds.js – Sound effects generated in code with the Web Audio API.
 * No sound files needed.
 *
 * The basic idea: an "oscillator" makes a pure tone at a frequency (Hz),
 * and a "gain" node controls its volume over time (fade in/out), which
 * turns a constant beep into a short, pleasant note.
 *
 * Use it like:  App.Sounds.play('correct')
 * Sounds: open, tick, timesUp, correct, wrong, winner
 */

window.App = window.App || {};

App.Sounds = (function () {
  let ctx = null;   // the AudioContext, created on first use

  /**
   * Browsers only allow audio after the user has clicked something.
   * We create the AudioContext the first time a sound is played
   * (which is always after a click).
   */
  function getContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  /**
   * Play one note.
   * @param freq     frequency in Hz (440 = the note A)
   * @param start    seconds from now
   * @param duration seconds
   * @param type     'sine' | 'square' | 'triangle' | 'sawtooth'
   * @param volume   0..1
   * @param freqEnd  optional: slide to this frequency (for "whoosh" effects)
   */
  function note(freq, start, duration, type, volume, freqEnd) {
    const ac = getContext();
    if (!ac) return;
    const t0 = ac.currentTime + start;

    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + duration);

    // Volume envelope: quick fade in, then fade out (avoids clicking noises)
    const v = volume === undefined ? 0.3 : volume;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(v, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  // Each sound is a small recipe of notes.
  const recipes = {
    // Rising "whoosh" + bright chime when a question opens
    open: function () {
      note(300, 0, 0.25, 'triangle', 0.25, 900);
      note(880, 0.2, 0.25, 'sine', 0.25);
      note(1320, 0.3, 0.35, 'sine', 0.2);
    },

    // Short wooden "tock" for the last 5 seconds
    tick: function () {
      note(1000, 0, 0.08, 'square', 0.15);
    },

    // Low buzzer when time is up
    timesUp: function () {
      note(150, 0, 0.9, 'sawtooth', 0.25);
      note(155, 0, 0.9, 'square', 0.12);
    },

    // Happy rising arpeggio (C - E - G)
    correct: function () {
      note(523, 0, 0.15, 'triangle', 0.3);
      note(659, 0.1, 0.15, 'triangle', 0.3);
      note(784, 0.2, 0.3, 'triangle', 0.3);
    },

    // Two falling "uh-oh" notes
    wrong: function () {
      note(330, 0, 0.25, 'sawtooth', 0.18, 300);
      note(247, 0.22, 0.45, 'sawtooth', 0.18, 200);
    },

    // Little fanfare for the winner
    winner: function () {
      const melody = [
        [523, 0.00, 0.15], [523, 0.15, 0.15], [523, 0.30, 0.15],
        [659, 0.45, 0.45], [587, 0.90, 0.15], [659, 1.05, 0.15], [784, 1.20, 0.9],
      ];
      melody.forEach(function (m) {
        note(m[0], m[1], m[2], 'triangle', 0.3);
        note(m[0] / 2, m[1], m[2], 'sine', 0.15);   // lower octave for a fuller sound
      });
    },
  };

  return {
    enabled: true,   // set from the game's "Sound on/off" setting
    play: function (name) {
      if (!this.enabled || !recipes[name]) return;
      try { recipes[name](); } catch (err) { console.warn('Sound failed', err); }
    },
  };
})();
