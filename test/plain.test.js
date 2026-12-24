'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../js/plain.js');
const AC = require('../js/core.js');

const curveOf = (fn) => AC.logFrequencies(50, 10000, 24).map((f) => [f, fn(f)]);

test('ranges: means of the octave bands, negative values count as 0', () => {
  const r = P.ranges({ 63: -0.1, 125: 0.2, 250: 0.4, 500: 0.6, 1000: 0.8, 2000: 1, 4000: 1.1, 8000: 1.1 });
  assert.ok(Math.abs(r[0].value - 0.1) < 1e-12);
  assert.ok(Math.abs(r[1].value - 0.7) < 1e-12);
  assert.equal(r[2].value, 1);
  assert.deepEqual(r.map((x) => x.word), ['very little', 'good', 'very good']);
});

test('describeAbsorber: resonator, broadband absorber, weak absorber', () => {
  const peak = P.describeAbsorber(curveOf((f) => 0.97 * Math.exp(-Math.pow(Math.log2(f / 367) / 0.6, 2))));
  assert.match(peak.title, /near 3[67]0 Hz/);
  assert.match(peak.text, /between \d+ Hz and \d+ Hz/);
  const wide = P.describeAbsorber(curveOf((f) => Math.min(0.95, f / 800)));
  assert.match(wide.title, /from (390|400|410) Hz and up/);
  const weak = P.describeAbsorber(curveOf((f) => 0.3 * Math.min(1, f / 5000)));
  assert.match(weak.title, /only a little/);
  assert.match(weak.text, /30 %/);
});

test('describeRoom: each verdict follows from the numbers', () => {
  const t = { goal: 0.5, lo: 0.4, hi: 0.6 };
  assert.equal(P.describeRoom({ ...t, now: 1.0 }).level, 'bad');
  assert.match(P.describeRoom({ ...t, now: 1.0 }).text, /about 2 times as long/);
  assert.equal(P.describeRoom({ ...t, now: 0.7 }).level, 'warn');
  assert.equal(P.describeRoom({ ...t, now: 0.6 }).level, 'good'); // the limit is allowed
  assert.equal(P.describeRoom({ ...t, now: 0.5 }).needs, false);
  assert.match(P.describeRoom({ ...t, now: 0.5, bassNow: 0.9, bassHi: 0.6 }).title, /deep sounds stay too long/);
  assert.match(P.describeRoom({ ...t, now: 0.3 }).title, /very quiet/);
  // only a maximum: a short time is never "too quiet"
  assert.equal(P.describeRoom({ now: 0.2, goal: 0.6, lo: null, hi: 0.6 }).level, 'good');
});

test('panelCount gives whole panels and never too little area', () => {
  assert.equal(P.panelCount(8.64, 0.72), 12);
  assert.equal(P.panelCount(8.65, 0.72), 13);
  assert.equal(P.panelCount(0.1, 0.72), 1);
});
