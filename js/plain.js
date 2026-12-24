/*
 * Acoustic Calculator – results in plain words.
 * Pure functions (no DOM): numbers in, simple sentences out. Browser global
 * "PLAIN"; module.exports in Node.js so the wording is tested too.
 */
(function (root, factory) {
  'use strict';
  const lib = factory();
  if (typeof module === 'object' && module.exports) module.exports = lib;
  else root.PLAIN = lib;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Three ranges that everybody can hear. Octave bands (Hz) in each range. */
  const RANGES = [
    { id: 'bass', label: 'Bass', desc: 'rumble, bass guitar, kick drum', bands: [63, 125] },
    { id: 'voice', label: 'Voices', desc: 'speech and most instruments', bands: [250, 500, 1000, 2000] },
    { id: 'treble', label: 'Treble', desc: '“s” sounds, cymbals, clinking', bands: [4000, 8000] },
  ];

  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

  /** Word for an absorption share 0…1. The limits are ours; they are not from a standard. */
  function amountWord(x) {
    if (x < 0.15) return 'very little';
    if (x < 0.35) return 'a little';
    if (x < 0.6) return 'medium';
    if (x < 0.8) return 'good';
    return 'very good';
  }

  /** Bass / voices / treble: mean absorption of the octave bands in each range (0…1). */
  function ranges(octave) {
    return RANGES.map((r) => {
      const value = Math.min(1, Math.max(0, mean(r.bands.map((b) => Math.max(0, octave[b])))));
      return { ...r, value, word: amountWord(value) };
    });
  }

  function pitchWord(f) {
    if (f < 80) return 'very deep bass';
    if (f < 250) return 'bass';
    if (f < 500) return 'the low part of voices';
    if (f < 2000) return 'the middle of voices';
    if (f < 5000) return 'the clear, high part of voices';
    return 'treble';
  }

  /** Two figures are enough for a reader: 0.4983 → 0.5, 7.73 → 7.7. */
  const num2 = (x) => Number(x.toPrecision(2));

  /** Round a frequency to two figures: 367 → 370. */
  function roundHz(f) {
    const p = Math.pow(10, Math.floor(Math.log10(f)) - 1);
    return Math.round(f / p) * p;
  }
  function hz(f) {
    const r = roundHz(f);
    return r >= 1000 ? +(r / 1000).toFixed(1) + ' kHz' : r + ' Hz';
  }

  /** Part of the curve around the peak where at least half of the sound is absorbed. */
  function workingRange(curve) {
    let k = 0;
    curve.forEach((p, i) => { if (p[1] > curve[k][1]) k = i; });
    const peak = { f: curve[k][0], a: curve[k][1] };
    if (peak.a < 0.5) return { peak, lo: null, hi: null };
    let lo = k;
    let hi = k;
    while (lo > 0 && curve[lo - 1][1] >= 0.5) lo--;
    while (hi < curve.length - 1 && curve[hi + 1][1] >= 0.5) hi++;
    return { peak, lo: curve[lo][0], hi: curve[hi][0], openLow: lo === 0, openHigh: hi === curve.length - 1 };
  }

  /** One or two sentences that say what an absorber does. curve = [[Hz, α], …] */
  function describeAbsorber(curve) {
    const w = workingRange(curve);
    const pct = Math.round(Math.max(0, w.peak.a) * 100);
    if (w.lo === null) {
      return {
        title: 'This design absorbs only a little sound',
        text: `At its best, near ${hz(w.peak.f)} (${pitchWord(w.peak.f)}), it absorbs ${pct} % of the sound that hits it.`,
      };
    }
    if (w.openHigh) {
      return {
        title: w.openLow ? 'Absorbs well at all pitches' : `Absorbs well from ${hz(w.lo)} and up`,
        text: w.openLow
          ? 'It absorbs at least half of the sound at every pitch in the chart.'
          : `Above ${hz(w.lo)} (${pitchWord(w.lo)}) it absorbs at least half of the sound that hits it. Below that pitch it absorbs less.`,
      };
    }
    return {
      title: `Absorbs best near ${hz(w.peak.f)}: ${pitchWord(w.peak.f)}`,
      text: `It absorbs at least half of the sound ${w.openLow ? 'up to' : `between ${hz(w.lo)} and`} ${hz(w.hi)}. Outside this range it does much less.`,
    };
  }

  /**
   * Verdict for a room. now / lo / hi in seconds: mean RT60 at 500–1000 Hz and the
   * allowed range (lo = null if the requirement is only a maximum).
   * bassNow / bassHi: RT60 at 125 Hz and its limit (null = no requirement).
   */
  function describeRoom({ now, goal, lo, hi, bassNow = null, bassHi = null }) {
    const s = (x) => `${num2(x)} second${num2(x) === 1 ? '' : 's'}`;
    const eps = 1e-9;
    const bass = bassHi !== null && bassNow > bassHi + eps;
    if (now > hi + eps) {
      const x = now / goal;
      const times = x >= 1.95 ? `about ${x >= 3 ? Math.round(x) : +x.toFixed(1)} times as long as` : 'longer than';
      return {
        level: x >= 1.95 ? 'bad' : 'warn',
        needs: true, bass,
        title: x >= 1.95 ? 'This room echoes a lot' : 'This room echoes a little too much',
        text: `Sound stays in the room for ${s(now)}. That is ${times} the goal of ${s(goal)}.`,
      };
    }
    if (lo !== null && now < lo - eps) {
      return {
        level: 'info', needs: false, bass,
        title: 'This room is already very quiet',
        text: `Sound stays in the room for ${s(now)}, less than the goal of ${s(goal)}. More absorbers can make the room sound dull.` + (bass ? ` Only the deep sounds stay too long: ${s(bassNow)}.` : ''),
      };
    }
    return {
      level: bass ? 'warn' : 'good', needs: false, bass,
      title: bass ? 'Voices are fine, but deep sounds stay too long' : 'This room is already good',
      text: `Sound stays in the room for ${s(now)}. The goal is ${s(goal)}.` + (bass ? ` Deep sounds stay for ${s(bassNow)}, which is too long.` : ' You do not need panels against echo.'),
    };
  }

  /** Whole panels for an area. */
  const panelCount = (area, one) => Math.max(1, Math.ceil(area / one - 1e-9));

  return { RANGES, num2, ranges, amountWord, pitchWord, roundHz, hz, workingRange, describeAbsorber, describeRoom, panelCount };
});
