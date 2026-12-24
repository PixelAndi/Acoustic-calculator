/*
 * "Fix my room": three questions, one plain answer.
 * Needs core.js (AC), visual.js (VIS), plain.js (PLAIN), ui.js (UI), treatments.js (TREAT).
 */
(function () {
  'use strict';
  const { el, fmt } = UI;
  const $ = (id) => document.getElementById(id);
  const OCTS = TREAT.OCTS;

  /* Assumed mean absorption of a room that was not measured. */
  const PRESETS = {
    bare: { label: 'Empty and hard', desc: 'Bare walls, hard floor, almost no furniture', alpha: [0.05, 0.05, 0.05, 0.05, 0.06, 0.07] },
    hard: { label: 'Some furniture', desc: 'Hard floor, no carpet or thick curtains', alpha: [0.08, 0.08, 0.09, 0.1, 0.1, 0.1] },
    soft: { label: 'Soft and full', desc: 'Carpet, curtains and a sofa', alpha: [0.12, 0.15, 0.2, 0.25, 0.28, 0.3] },
  };

  /* Plain names of the room uses, most common first. The standard is in the small text. */
  const USE_TILES = [
    ['living', 'Living room, bedroom or home office', 'Relax, talk, watch TV'],
    ['video', 'Calls, podcast or voice', 'Clear voice in a microphone'],
    ['music', 'Playing music', 'Practice or rehearsal room'],
    ['studio', 'Mixing or listening', 'Studio, hi-fi room'],
    ['cinema', 'Home cinema', 'Films and games'],
    ['meeting', 'Meeting room or classroom', 'People must understand speech'],
    ['office', 'Shared or open office', 'DIN 18041 B4'],
    ['singleOffice', 'Office for one person', 'DIN 18041 B3'],
    ['lecture', 'Lecture room', 'One person speaks to many'],
    ['inclusive', 'Inclusive classroom', 'Also for people with hearing loss'],
    ['classroomUS', 'Classroom in the USA', 'ANSI/ASA S12.60'],
    ['canteen', 'Canteen', 'DIN 18041 B5'],
    ['sport', 'Sports hall', 'DIN 18041 A5'],
  ];

  /* What each treatment is called in the answer. one = area of one piece (m²). */
  const WALL = { one: 0.72, size: ['120 × 60 cm', '47 × 24 in'] };
  const fabric = (depth) => ['panel', { w: 1200, h: 600, depth, material: 'fabric', face: 'fabric' }];
  const slats = ['panel', { w: 1200, h: 600, depth: 30, material: 'wood', face: 'slats', slots: { pitch: 44, w: 13 } }];
  const felt = ['panel', { w: 1200, h: 600, depth: 12, material: 'dark', face: 'fabric' }];
  const PLAIN_T = {
    por50: { name: 'Wool panels, 5 cm thick', where: 'Fix them flat on the wall.', piece: WALL, draw: fabric(50) },
    por100: { name: 'Thick wool panels, 10 cm', where: 'Fix them flat on the wall.', piece: WALL, draw: fabric(100) },
    bb: { name: 'Wool panels, 5 cm, with a gap', where: 'Leave 10 cm of air between panel and wall.', piece: WALL, draw: fabric(150) },
    cloud: { name: 'Ceiling panels (clouds), 5 cm', where: 'Hang them 30 cm below the ceiling.', piece: WALL, draw: ['cloud', { mode: 'cloud', L: 1200, t: 50, tilt: 0, dHigh: 300 }] },
    membrane: { name: 'Bass panels (closed plywood boxes)', where: 'Put them on the walls near the corners.', piece: WALL, draw: ['panel', { w: 1200, h: 600, depth: 106, material: 'wood', face: 'plain' }] },
    deep: { name: 'Deep wool panels, 10 cm, with a big gap', where: 'Leave 20 cm of air between panel and wall. Corners are a good place.', piece: WALL, draw: fabric(300) },
    perf: { name: 'Wooden panels with holes', where: 'Fix them on the wall, on a 10 cm deep frame with wool.', piece: WALL, draw: ['panel', { w: 1200, h: 600, depth: 112, material: 'wood', face: 'holes', holes: { D: 32, r: 4, pattern: 'square' } }] },
    slatA: { name: 'Wood slat panels with wool behind', where: 'Fix them on 45 mm battens with insulation between the battens.', draw: slats },
    slatD: { name: 'Wood slat panels, straight on the wall', where: 'Glue or screw them on the wall.', draw: slats },
    slatC: { name: 'Rusta wood slat panels', where: 'Fix them on the wall.', piece: { one: 1.175 * 0.36, size: ['117.5 × 36 cm', '46 × 14 in'] }, draw: slats },
    felt: { name: 'Felt tiles or felt panels', where: 'Glue them on the wall.', draw: felt },
    felt50: { name: 'Felt panels with a 5 cm gap', where: 'Fix them on 5 cm spacers.', draw: felt },
    felt100: { name: 'Felt panels with a 10 cm gap', where: 'Fix them on 10 cm spacers, or hang them.', draw: felt },
    peg: { name: 'Pegboard with wool behind', where: 'Fix the board on 5 cm battens and fill the space with wool.', piece: WALL, draw: ['panel', { w: 1200, h: 600, depth: 56, material: 'wood', face: 'holes', holes: { D: 25.4, r: 3.57, pattern: 'square' } }] },
  };
  const isShop = (c) => !!c.t && c.t.group.startsWith('Shop');
  const nameOf = (c) => (c.t ? PLAIN_T[c.t.id].name : c.name);
  // The calculator page opens with the same model and sound field as the advisor, so the numbers agree.
  const pageOf = (t) => t.page && t.page + (t.page.includes('#') ? '&' : '#dHigh=300&use=A&') + 'incidence=diffuse&model=db';

  const area = (m2) => {
    const x = UI.feet() ? m2 * 10.7639 : m2;
    return fmt(x, x < 10 ? 1 : 0) + (UI.feet() ? ' ft²' : ' m²');
  };

  /* ---------- own products ---------- */
  let myProducts = [];
  try {
    myProducts = JSON.parse(localStorage.getItem('ac-products') || '[]');
  } catch (_) {
    myProducts = [];
  }
  const saveProducts = () => {
    try {
      localStorage.setItem('ac-products', JSON.stringify(myProducts));
    } catch (_) {
      /* storage blocked */
    }
  };
  function addLastPanel() {
    const p = UI.loadPanelResult();
    if (!p || !p.octaveAlpha) return null;
    const item = { name: p.name, alpha: OCTS.map((o) => +(p.octaveAlpha[o] ?? 0).toFixed(3)), price: null, calculated: true, size: p.size };
    myProducts = myProducts.filter((x) => !(x.calculated && x.name === item.name));
    myProducts.push(item);
    saveProducts();
    return item;
  }
  // Coming from a panel page with "Try this panel in my room"
  const fromPanel = UI.readUrlState().add === 'panel' ? addLastPanel() : null;

  let form = null;
  let state = null;
  let chosen = null;
  const measured = { 125: 1.2, 250: 1.1, 500: 1.0, 1000: 1.0, 2000: 0.9, 4000: 0.8 };
  const alphaCache = { key: null, map: {} };

  function numberInput(attrs, value, onInput) {
    const i = el('input', { type: 'number', inputmode: 'decimal', step: 'any', ...attrs });
    i.value = value ?? '';
    i.addEventListener('input', () => onInput(i.value));
    return i;
  }

  function buildMeasured() {
    const box = $('rtBox');
    box.append(
      el('p', { class: 'derived' }, 'Type the measured time in seconds for each pitch. A measuring app or a sound level meter gives these values.'),
      el('div', { class: 'band-inputs' }, OCTS.map((o) => el('label', {}, o + ' Hz', numberInput({ min: '0.05', 'aria-label': `Measured time at ${o} Hz in seconds` }, measured[o], (x) => {
        measured[o] = Number(x);
        form.update();
      }))))
    );
  }

  function renderProducts() {
    const box = $('myProducts');
    box.innerHTML = '';
    myProducts.forEach((p, i) => {
      const changed = () => {
        saveProducts();
        form.update();
      };
      const name = el('input', { type: 'text', 'aria-label': 'Product name' });
      name.value = p.name;
      name.addEventListener('input', () => {
        p.name = name.value;
        changed();
      });
      box.append(
        el(
          'div',
          { class: 'product' },
          el('label', {}, 'Name', name),
          el('div', { class: 'band-inputs' }, OCTS.map((o, j) => el('label', {}, o + ' Hz', numberInput({ min: '0', max: '1.5', 'aria-label': `Absorption at ${o} Hz` }, p.alpha[j], (x) => {
            p.alpha[j] = Number(x);
            changed();
          })))),
          el('label', { class: 'price' }, 'Price per m² (if you want to compare costs)', numberInput({ min: '0' }, p.price, (x) => {
            p.price = x === '' ? null : Number(x);
            changed();
          })),
          el('button', { class: 'link-btn', type: 'button', onclick: () => {
            myProducts.splice(i, 1);
            saveProducts();
            renderProducts();
            form.update();
          } }, 'Remove this product')
        )
      );
    });
  }

  /* ---------- calculation ---------- */
  function compute(v, ok) {
    $('rtBox').hidden = v.now !== 'measured';
    const bad = !ok ? 'Look for the red message next to a value, and change that value.' : v.now === 'measured' && OCTS.some((o) => !(measured[o] > 0)) ? 'Type a measured time for each pitch.' : null;
    $('answer').classList.toggle('stale', !!bad);
    if (bad) {
      $('verdict').innerHTML = '';
      $('verdict').append(el('div', { class: 'verdict bad' }, el('h2', {}, 'One value needs a correction'), el('p', {}, bad)));
      UI.setSummary('Correction needed');
      return;
    }
    const a = AC.air(v.temp);
    const V = v.L * v.W * v.H;
    const S = 2 * (v.L * v.W + v.L * v.H + v.W * v.H);
    const wallCeil = 2 * (v.L + v.W) * v.H + v.L * v.W;
    const K = 24 * Math.log(10);
    const Anow = v.now === 'measured' ? OCTS.map((o) => (K * V) / (a.c * measured[o])) : PRESETS[v.now].alpha.map((x) => x * S);
    const Tnow = Anow.map((A) => (K * V) / (a.c * A));
    const tg = AC.targetRT(v.use, V, { h: v.H, c: a.c });
    const Ttar = OCTS.map((o) => tg.T * tg.shape[o]);
    const Atar = Ttar.map((T) => (K * V) / (a.c * T));
    const dA = Atar.map((A, i) => A - Anow[i]);
    // Weight: relative error divided by the allowed relative deviation; bands without a requirement get 0.
    const w = Atar.map((A, b) => (tg.halfWidth[OCTS[b]] ? 1 / Math.pow(A * tg.halfWidth[OCTS[b]], 2) : 0));
    const req = OCTS.map((o) => !!tg.tol[o]);
    const inRange = (T) => OCTS.map((o, b) => req[b] && T[b] >= tg.T * tg.tol[o][0] - 1e-9 && T[b] <= tg.T * tg.tol[o][1] + 1e-9).filter(Boolean).length;

    // Candidate treatments
    const cands = [];
    const ck = String(v.temp);
    if (alphaCache.key !== ck) {
      alphaCache.key = ck;
      alphaCache.map = {};
    }
    for (const t of TREAT.CATALOG) {
      if (t.kind !== 'model') {
        cands.push({ id: t.id, name: t.name, alpha: t.alpha, src: t.kind, t });
        continue;
      }
      if (!alphaCache.map[t.id]) alphaCache.map[t.id] = TREAT.octaveAlpha(t.cons(), a);
      cands.push({ id: t.id, name: t.name, alpha: alphaCache.map[t.id], src: 'model', t });
    }
    myProducts.forEach((p, i) => cands.push({ id: 'my' + i, name: p.name, alpha: p.alpha.map((x) => Math.max(0, Number(x) || 0)), src: p.calculated ? 'calculated' : 'data sheet', price: p.price, own: p }));

    // Solutions: every single treatment and every pair
    const sols = [];
    const evalSol = (list) => {
      const fit = AC.fitTreatmentAreas(dA, list.map((c) => c.alpha), w);
      const Aafter = Anow.map((A, b) => A + list.reduce((s, c, j) => s + fit.areas[j] * c.alpha[b], 0));
      const Tafter = Aafter.map((A) => (K * V) / (a.c * A));
      const dev = Tafter.map((T, b) => (req[b] ? T / Ttar[b] - 1 : 0));
      const total = fit.areas.reduce((s, x) => s + x, 0);
      const cost = list.every((c) => c.price > 0) ? list.reduce((s, c, j) => s + c.price * fit.areas[j], 0) : null;
      return { list, areas: fit.areas, Tafter, maxDev: Math.max(...dev.map(Math.abs)), inTol: inRange(Tafter), nReq: req.filter(Boolean).length, total, cover: total / wallCeil, fits: total / wallCeil <= v.cover / 100 + 1e-9, cost };
    };
    for (let i = 0; i < cands.length; i++) {
      sols.push(evalSol([cands[i]]));
      for (let j = i + 1; j < cands.length; j++) sols.push(evalSol([cands[i], cands[j]]));
    }
    const useful = sols.filter((s) => s.areas.every((x) => x > 0.05));
    useful.sort((p, q) => q.fits - p.fits || q.inTol - p.inTol || p.maxDev - q.maxDev || p.total - q.total);
    const alone = (c) => useful.find((s) => s.list.length === 1 && s.list[0] === c) || null;
    const top = useful.slice(0, 10);
    const perTreatment = cands.map((c) => ({ c, best: alone(c) }));
    const mid = (arr) => (arr[2] + arr[3]) / 2;
    state = { v, a, V, S, wallCeil, Tnow, Ttar, tg, dA, top, useful, cands, Anow, perTreatment, mid, inNow: inRange(Tnow), devNow: Math.max(...Tnow.map((T, b) => (req[b] ? Math.abs(T / Ttar[b] - 1) : 0))) };
    chosen = top[0] || null;

    // The deep band (125 or 250 Hz) that is furthest above its limit; some standards have no limit at 125 Hz.
    const deep = [0, 1].filter((b) => req[b]).map((b) => ({ T: Tnow[b], hi: tg.T * tg.tol[OCTS[b]][1] })).sort((p, q) => q.T / q.hi - p.T / p.hi)[0];
    state.words = PLAIN.describeRoom({
      now: mid(Tnow),
      goal: tg.T,
      lo: tg.maxOnly ? null : tg.T * tg.tol[500][0],
      hi: tg.T * tg.tol[500][1],
      bassNow: deep ? deep.T : null,
      bassHi: deep ? deep.hi : null,
    });
    renderVerdict();
    renderPlan();
    renderNumbers();
  }

  /* ---------- the answer ---------- */
  /** Time bar: the goal is a green zone; "now" and "after" are marks on the same scale. */
  function timeBar(now, after) {
    const { tg } = state;
    const lo = tg.maxOnly ? 0 : tg.T * tg.tol[500][0];
    const hi = tg.T * tg.tol[500][1];
    const max = Math.max(hi * 1.6, state.mid(state.Tnow) * 1.1);
    const pos = (x) => Math.min(100, (100 * x) / max).toFixed(1) + '%';
    const mark = (x, text, cls) => el('div', { class: 'tb-mark ' + cls + (x / max > 0.8 ? ' right' : x / max < 0.2 ? ' left' : ''), style: 'left:' + pos(x) }, el('span', {}, `${text} ${PLAIN.num2(x)} s`));
    const say = `Now ${PLAIN.num2(now)} seconds. Goal ${tg.maxOnly ? 'at most ' + PLAIN.num2(hi) : PLAIN.num2(lo) + ' to ' + PLAIN.num2(hi)} seconds.` + (after ? ` With this solution ${PLAIN.num2(after)} seconds.` : '');
    return el(
      'div',
      { class: 'timebar', role: 'img', 'aria-label': say },
      mark(now, 'Now', 'now'),
      el('div', { class: 'tb-track' }, el('div', { class: 'tb-goal', style: `left:${pos(lo)};width:calc(${pos(hi)} - ${pos(lo)})` }), el('i', { class: 'tb-dot now', style: 'left:' + pos(now) }), after ? el('i', { class: 'tb-dot after', style: 'left:' + pos(after) }) : null),
      after ? mark(after, 'After', 'after') : el('div', { class: 'tb-goal-label', style: `left:${pos((lo + hi) / 2)}` }, 'Goal')
    );
  }

  function renderVerdict() {
    const { words, v, tg, mid, Tnow } = state;
    const box = $('verdict');
    box.innerHTML = '';
    box.append(el('div', { class: 'verdict ' + words.level }, el('h2', {}, words.title), el('p', {}, words.text)), timeBar(mid(Tnow)));
    const small = [];
    if (v.now !== 'measured') small.push('This is an estimate from your answers. A measurement gives a more exact result.');
    if (tg.outOfRange) small.push(tg.outOfRange);
    if (small.length) box.append(el('p', { class: 'derived' }, small.join(' ')));
    UI.setSummary(words.title);
  }

  /** "12 panels of 120 × 60 cm (8.6 m²)" */
  function amount(c, m2) {
    const s = c.own && c.own.size;
    const p = s ? { one: (s.w * s.h) / 1e6, size: [`${s.w / 10} × ${s.h / 10} cm`, `${fmt(s.w / 25.4, 0)} × ${fmt(s.h / 25.4, 0)} in`] } : c.t && PLAIN_T[c.t.id].piece;
    if (!p) return { big: area(m2), small: '' };
    const n = PLAIN.panelCount(m2, p.one);
    return { big: `${n} panel${n === 1 ? '' : 's'}`, small: `each ${p.size[UI.feet() ? 1 : 0]}, together ${area(m2)}` };
  }

  function drawing(c) {
    const d = c.t && PLAIN_T[c.t.id].draw;
    if (!d) return null;
    const box = el('div', { class: 'thumb', 'aria-hidden': 'true' });
    VIS[d[0]](box, d[1]);
    return box;
  }

  function solutionCard(tag, why, sol) {
    const msg = el('div', { class: 'derived', role: 'status' });
    const items = sol.list.map((c, j) => {
      const q = amount(c, sol.areas[j]);
      const t = c.t;
      const pl = t && PLAIN_T[t.id];
      return el(
        'div',
        { class: 'sol-item' },
        drawing(c),
        el(
          'div',
          {},
          el('div', { class: 'sol-qty' }, q.big),
          el('div', { class: 'sol-name' }, nameOf(c)),
          q.small ? el('small', {}, q.small + '. ') : null,
          pl ? el('small', {}, pl.where) : null,
          t && t.page
            ? el('div', {}, el('a', { href: pageOf(t) }, 'How to build this'))
            : t
              ? el('details', { class: 'sol-more' }, el('summary', {}, 'What to look for in the shop'), el('p', {}, t.text), el('p', {}, 'Data: ' + t.source + '.'))
              : null
        )
      );
    });
    return el(
      'article',
      { class: 'solution' },
      el('div', { class: 'sol-tag' }, tag),
      el('p', { class: 'sol-why' }, why),
      items,
      timeBar(state.mid(state.Tnow), state.mid(sol.Tafter)),
      el('p', { class: 'sol-facts' }, leftOver(sol) + ` Covers ${fmt(sol.cover * 100, 0)} % of walls and ceiling.` + (sol.fits ? '' : ' That is a lot: more than you chose as the maximum.') + (sol.cost ? ` Cost about ${fmt(sol.cost, 0)}.` : '')),
      el('button', { class: 'btn primary', type: 'button', onclick: () => {
        addToProject(sol);
        msg.innerHTML = '';
        msg.append('Saved. ', el('a', { href: 'project.html' }, 'Open my project'));
      } }, 'Save this plan'),
      msg
    );
  }

  /** Which pitches are still outside the goal after this solution, in words. */
  const BAND_WORDS = ['bass', 'the lowest part of voices', 'low voices', 'voices', 'clear voices', 'treble'];
  function leftOver(sol) {
    const { tg } = state;
    const long = [];
    const short = [];
    OCTS.forEach((o, b) => {
      const t = tg.tol[o];
      if (!t) return;
      if (sol.Tafter[b] > tg.T * t[1] + 1e-9) long.push(BAND_WORDS[b]);
      else if (sol.Tafter[b] < tg.T * t[0] - 1e-9) short.push(BAND_WORDS[b]);
    });
    if (!long.length && !short.length) return `Reaches the goal at all pitches (now ${state.inNow} of ${sol.nReq}).`;
    const join = (a) => (a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0]);
    const noBass = long.includes('bass') && sol.list.some((c) => c.src === 'class' || (c.src === 'measured' && !(c.alpha[0] > 0)));
    return (
      `Reaches the goal at ${sol.inTol} of ${sol.nReq} pitches (now ${state.inNow}).` +
      (long.length ? ` Still a bit long: ${join(long)}${noBass ? ' (the shop gives no bass data)' : ''}.` : '') +
      (short.length ? ` A bit too short: ${join(short)}.` : '')
    );
  }

  function pickCards() {
    const { useful, cands } = state;
    const cards = [];
    const seen = new Set();
    const add = (tag, why, sol) => {
      if (!sol) return;
      const key = sol.list.map((c) => c.id).join('+');
      if (seen.has(key)) return;
      seen.add(key);
      cards.push(solutionCard(tag, why, sol));
    };
    // Recommend only what makes a clear difference: 20 % closer to the goal, or two more pitches in range. Never fewer pitches.
    const good = useful.filter((s) => s.inTol >= state.inNow && (s.maxDev <= 0.8 * state.devNow || s.inTol >= state.inNow + 2 || s.inTol === s.nReq));
    const alone = (f, from = good) => from.find((s) => s.list.length === 1 && f(s.list[0]));
    const own = cands.filter((c) => c.own);
    for (const c of own.slice(-2)) add(c.src === 'calculated' ? 'Your panel' : 'Your product', 'How much you need if you use only this.', alone((x) => x === c, useful));
    const easy = alone((c) => !c.own && !isShop(c));
    add(easy === good[0] ? (easy && easy.inTol === easy.nReq ? 'Easiest and best' : 'Closest to the goal') : 'Easiest to build', 'Only one type of panel.', easy);
    add('From a shop', 'Ready-made. Based on published data: check the data sheet of the product.', alone((c) => isShop(c) && c.src !== 'model'));
    add('Best result', 'Closest to the goal at all pitches, but more work.', good[0]);
    add('Another choice', 'Not as close to the goal.', good[1]);
    const out = cards.slice(0, own.length ? 4 : 3);
    out.best = good[0] || useful[0];
    return out;
  }

  function renderPlan() {
    const { words, tg, v } = state;
    const cards = pickCards();
    const u = tg.use;
    const box = $('plan');
    const moreOpen = !!box.querySelector('details.furniture[open]');
    box.innerHTML = '';
    const full = cards.length > 0 && cards.best.inTol === cards.best.nReq;
    if (!words.needs && !words.bass) {
      const own = cards.length && fromPanel;
      box.append(
        el('div', { class: 'card' }, el('h2', {}, 'What to do'), el('p', {}, 'You do not need sound panels for echo. If you still hear a problem, look at the tips below: often one hard wall or an empty corner is the cause.'), placeList(u, false)),
        own ? el('div', { class: 'card' }, el('p', {}, 'Your panel is saved, but this room does not need it.')) : ''
      );
      return;
    }
    const F = TREAT.FURNITURE;
    const li = (f) => el('li', {}, el('b', {}, f.name + '. '), f.text + (f.examples ? ' ' + f.examples : ''));
    box.append(
      el(
        'div',
        { class: 'card' },
        el('h2', {}, el('span', { class: 'step-no' }, '1'), words.needs ? 'Start with things you may already have' : 'Do not add more soft things'),
        el('p', {}, words.needs ? 'A thick rug, heavy curtains, a sofa and a full bookshelf all shorten the echo. Try these first.' : 'Rugs, curtains and thin foam absorb voices and treble, not deep sounds. More of them only makes the room dull.'),
        el('details', { class: 'furniture', open: moreOpen }, el('summary', {}, 'What each thing does'), el('ul', {}, F.map(li)), el('p', { class: 'derived' }, 'We do not count furniture in the numbers, because it is different in each home.'))
      ),
      el(
        'div',
        { class: 'card' },
        el('h2', {}, el('span', { class: 'step-no' }, '2'), words.needs ? 'Choose one of these solutions' : 'For the deep sounds: choose one solution'),
        el('p', { class: 'derived' }, !cards.length ? '' : full ? 'Choose one card. You do not need all of them.' : 'No solution reaches the goal at all pitches in this room. These come closest. Choose one card.'),
        !words.needs && v.now !== 'measured' ? el('ul', { class: 'notes' }, el('li', { class: 'warn' }, 'This is a guess about your room. Deep sounds are hard to guess. Measure the room before you build bass panels.')) : null,
        cards.length ? el('div', { class: 'solutions' }, cards) : el('p', {}, 'No panel in our list makes this room clearly better.'),
        el('details', {}, el('summary', {}, 'I want to use another product'), el('p', { class: 'derived' }, 'Type the absorption values from the data sheet of the product (ISO 354 or ASTM C423 test). It then appears as a solution.'),
          el('div', { class: 'btn-row' }, el('button', { class: 'btn', type: 'button', onclick: () => {
            myProducts.push({ name: 'My product', alpha: [0.1, 0.3, 0.6, 0.8, 0.85, 0.85], price: null });
            saveProducts();
            renderProducts();
            form.update();
            $('productCard').hidden = false;
            UI.reveal($('productCard'));
          } }, 'Type a product')))
      ),
      el('div', { class: 'card' }, el('h2', {}, el('span', { class: 'step-no' }, '3'), 'Put them in the right place'), placeList(u, true)),
      el('div', { class: 'card' }, el('h2', {}, el('span', { class: 'step-no' }, '4'), 'Listen again'), el('p', {}, 'Start with half of the panels. Clap your hands and talk in the room. Add the rest if you still hear too much echo.' + (v.now === 'measured' ? ' Then measure again.' : '')))
    );
    $('productCard').hidden = myProducts.length === 0;
  }

  function placeList(u, panels) {
    // Furniture is step 1 already: do not repeat it here.
    const list = u.advice.filter((t) => !panels || !t.startsWith('Use soft furnishings first')).map((t) => t.replace(/^Then add panels/, 'Put panels'));
    if (panels) list.push('Use at least two different surfaces, for example one long wall and one short wall.');
    list.push('If two bare walls face each other, treat at least one of them. This stops the fast “rattling” echo.');
    return el('ul', { class: 'place-list' }, list.map((t) => el('li', {}, t)));
  }

  /* ---------- numbers for people who want them ---------- */
  function renderNumbers() {
    const { v, V, wallCeil, Tnow, tg, dA, mid, cands } = state;
    UI.kpis($('kpis'), [
      { label: 'Volume', value: fmt(V, 1) + ' m³', sub: `walls + ceiling ${fmt(wallCeil, 1)} m²` },
      { label: 'RT60 now (500–1k)', value: fmt(mid(Tnow), 2) + ' s', sub: v.now === 'measured' ? 'measured' : 'from an assumption' },
      { label: tg.maxOnly ? 'Maximum RT60' : 'Target RT60', value: fmt(tg.T, 2) + ' s', sub: tg.source },
      { label: 'Absorption to add (500–1k)', value: fmt(Math.max(0, mid(dA)), 1) + ' m²', sub: 'equivalent absorption area' },
    ]);
    UI.setSummary(state.words.title);
    renderChart();
    renderTables();
    const n = [];
    if (v.now !== 'measured') n.push({ level: 'warn', text: 'The room now is a rough assumption, not a measurement. Measure the RT60 for a reliable result.' });
    if (tg.note) n.push({ text: tg.note });
    if (tg.outOfRange) n.push({ level: 'warn', text: tg.outOfRange });
    const fs = AC.schroederFrequency({ T: mid(Tnow), V });
    if (fs > 125) n.push({ text: `Schroeder frequency ≈ ${fmt(fs, 0)} Hz. Below this frequency, room modes are more important than the RT60. See the room resonances page.` });
    UI.notes($('notes'), n);

    const srcLabel = (c) =>
      c.src === 'model' ? 'Calculated (diffuse field). ' + c.t.assumptions.join('; ') + '.'
      : c.src === 'measured' ? 'Measured: ' + c.t.source + '. ' + c.t.assumptions.join(' ')
      : c.src === 'class' ? 'From published αw: ' + c.t.source + '. ' + c.t.assumptions.join('; ') + '.'
      : c.src === 'data sheet' ? 'Your data sheet values' : 'Your calculated panel';
    UI.table($('catalog'), ['Treatment', ...OCTS.map((o) => String(o)), 'Source and assumptions'], cands.map((c) => [c.name, ...c.alpha.map((x) => fmt(x)), srcLabel(c)]));
  }

  function renderChart() {
    const s = state;
    const lim = (i) => OCTS.map((o) => [o, s.tg.tol[o] ? s.tg.T * s.tg.tol[o][i] : NaN]);
    const series = [
      { name: 'Now', points: OCTS.map((o, b) => [o, s.Tnow[b]]), markers: true },
      { name: 'Goal', points: OCTS.map((o, b) => [o, s.Ttar[b]]), dash: true },
      { name: s.tg.maxOnly ? 'Maximum' : 'Upper limit', points: lim(1), dash: true, color: 'var(--muted)' },
      ...(s.tg.maxOnly ? [] : [{ name: 'Lower limit', points: lim(0), dash: true, color: 'var(--muted)' }]),
    ];
    if (chosen) series.push({ name: 'After: ' + chosen.list.map(nameOf).join(' + '), points: OCTS.map((o, b) => [o, chosen.Tafter[b]]), markers: true, color: 'var(--series-2)' });
    const ymax = Math.max(0.4, ...s.Tnow, ...OCTS.map((o) => (s.tg.tol[o] ? s.tg.T * s.tg.tol[o][1] : 0)));
    const step = ymax > 4 ? 1 : ymax > 2 ? 0.5 : ymax > 1 ? 0.25 : 0.1;
    const top = Math.ceil((ymax * 1.05) / step) * step;
    const ticks = [];
    for (let y = 0; y <= top + 1e-9; y += step) ticks.push(+y.toFixed(2));
    UI.chart($('chart'), {
      series, legend: true, xMin: 100, xMax: 5000, yMin: 0, yMax: top, xTicks: OCTS,
      xFmt: (x, h) => (h ? UI.fmtHz(x) : UI.freqTickFmt(x)), yTicks: ticks, yFmt: (y, h) => fmt(y, 2) + (h ? ' s' : ''),
      xLabel: '← bass  ·  Frequency (Hz)  ·  treble →', yLabel: 'Seconds (RT60)', ariaLabel: 'Reverberation time now, goal and after treatment',
    });
  }

  function renderTables() {
    const s = state;
    const box = $('options');
    box.innerHTML = '';
    if (s.top.length) {
      const tb = el('tbody');
      s.top.forEach((sol, i) => {
        const pick = () => {
          chosen = sol;
          renderChart();
          renderTables();
          UI.reveal($('chart'));
        };
        tb.append(
          el(
            'tr',
            { class: sol === chosen ? 'chosen' : null },
            el('th', { scope: 'row' }, 'Solution ' + (i + 1)),
            el('td', { class: 'wide', 'data-label': 'Treatment' }, sol.list.map((c, j) => el('div', {}, el('b', {}, fmt(sol.areas[j], 1) + ' m²'), ' ', c.name)), sol.cost ? el('div', { class: 'derived' }, 'Cost ≈ ' + fmt(sol.cost, 0)) : null),
            el('td', { 'data-label': 'Coverage' }, fmt(sol.cover * 100, 0) + ' %' + (sol.fits ? '' : ' (too much)')),
            el('td', { 'data-label': 'Bands in range' }, `${sol.inTol} / ${sol.nReq}`),
            sol.Tafter.map((T, b) => el('td', { 'data-label': `RT60 ${OCTS[b]} Hz` }, fmt(T, 2) + ' s')),
            el('td', { 'data-label': 'Chart' }, el('button', { class: 'link-btn', type: 'button', onclick: pick }, 'Show'))
          )
        );
      });
      box.append(el('div', { class: 'table-wrap' }, el('table', { class: 'data stack' }, el('thead', {}, el('tr', {}, ['#', 'Solution', 'Coverage', 'Bands in range', ...OCTS.map((o) => 'RT ' + o), 'Chart'].map((h) => el('th', {}, h)))), tb)));
    }
    const groups = {};
    for (const pt of s.perTreatment) (groups[pt.c.t ? pt.c.t.group : 'My products'] = groups[pt.c.t ? pt.c.t.group : 'My products'] || []).push(pt);
    box.append(el('h3', {}, 'Each treatment alone'), el('p', { class: 'derived' }, 'The area that gives the best result if you use only this treatment.'));
    for (const [g, list] of Object.entries(groups)) {
      const t = el('div', { class: 'wrap-cells' });
      UI.table(t, [g, 'Area needed (alone)', 'Coverage', 'Bands in range', 'RT 500–1k'], list.map(({ c, best: b }) =>
        b ? [c.name, fmt(b.areas[0], 1) + ' m²', fmt(b.cover * 100, 0) + ' %' + (b.fits ? '' : ' (too much)'), `${b.inTol} / ${b.nReq}`, fmt(s.mid(b.Tafter), 2) + ' s'] : [c.name, 'Does not help in the bands that need absorption', '–', '–', '–']));
      box.append(t);
    }
  }

  /* ---------- project document ---------- */
  function addToProject(sol) {
    const s = state;
    const u = s.tg.use;
    const steps = sol.list.map((c, j) => {
      const q = amount(c, sol.areas[j]);
      const p = c.t && PLAIN_T[c.t.id];
      return `Install ${q.big} of: ${nameOf(c)}${q.small ? ` (${q.small})` : ''}.` + (p ? ' ' + p.where : '');
    });
    steps.push(...u.advice, 'Install half of the panels first and listen. After installation, measure the RT60 again and compare it with the target.');
    const pts = (T) => OCTS.map((o, b) => [o, T[b]]);
    const row = (T) => T.map((x) => fmt(x, 2));
    UI.project.addItem({
      custom: true, type: 'room', page: 'advisor.html', hash: location.hash,
      label: 'Room plan: ' + (USE_TILES.find((x) => x[0] === u.id) || [0, u.label])[1],
      model: `${s.v.L} × ${s.v.W} × ${s.v.H} m, V = ${fmt(s.V, 1)} m³, target ${fmt(s.tg.T, 2)} s (${s.tg.source})`,
      visual: null,
      kpis: [
        { label: 'RT60 now (500–1k)', value: fmt(s.mid(s.Tnow), 2) + ' s' },
        { label: 'Target RT60', value: fmt(s.tg.T, 2) + ' s', sub: s.tg.source },
        { label: 'RT60 with plan (500–1k)', value: fmt(s.mid(sol.Tafter), 2) + ' s' },
      ],
      rows: [
        ['Room', `${s.v.L} × ${s.v.W} × ${s.v.H} m`], ['Use', u.label],
        ['Room now', s.v.now === 'measured' ? 'Measured RT60' : 'Assumed: ' + PRESETS[s.v.now].desc.toLowerCase()],
        ...sol.list.map((c, j) => [`Treatment ${j + 1}`, `${fmt(sol.areas[j], 1)} m² – ${c.name}`]),
        ['Coverage of walls and ceiling', fmt(sol.cover * 100, 0) + ' %'],
      ],
      warnings: [{ level: 'NOTE', text: 'This plan is a prediction. Measure the room after the work.' }],
      steps,
      checks: ['RT60 measured after installation: 125 ___ 250 ___ 500 ___ 1k ___ 2k ___ 4k ___ s'],
      chart: { series: [{ name: 'Now', points: pts(s.Tnow) }, { name: 'Target', points: pts(s.Ttar) }, { name: 'With plan', points: pts(sol.Tafter) }], yLabel: 'RT60 (s)', xMin: 100, xMax: 5000 },
      table: { headers: ['Octave (Hz)', ...OCTS.map(String)], rows: [['RT60 now (s)', ...row(s.Tnow)], ['Target (s)', ...row(s.Ttar)], ['With plan (s)', ...row(sol.Tafter)]] },
      inputs: [],
      notes: s.tg.note ? [s.tg.note] : [],
      panel: { w: 0, h: 0, qty: 1 },
      quantities: { area: 0, absorber: [] },
    });
  }

  /* ---------- start ---------- */
  buildMeasured();
  form = UI.form($('form'), [
    { group: '1. What do you use the room for?' },
    { id: 'use', label: 'Room use', type: 'tiles', primary: 6, value: 'living', options: USE_TILES.map(([value, label, desc]) => ({ value, label, desc })) },
    { group: '2. How big is it?' },
    { id: 'L', label: 'Length', unit: 'm', value: 5, min: 1, max: 100, slider: [1.5, 15, 0.1] },
    { id: 'W', label: 'Width', unit: 'm', value: 4, min: 1, max: 100, slider: [1.5, 15, 0.1] },
    { id: 'H', label: 'Height', unit: 'm', value: 2.5, min: 1.5, max: 30, slider: [2, 6, 0.1] },
    { group: '3. What is in it now?' },
    { id: 'now', label: 'The room now', type: 'tiles', value: 'hard', options: [...Object.entries(PRESETS).map(([value, p]) => ({ value, label: p.label, desc: p.desc })), { value: 'measured', label: 'I measured it', desc: 'I know the reverberation time' }] },
    { id: 'cover', label: 'Maximum area for treatment', unit: '%', value: 40, min: 5, max: 100, help: 'The part of the walls and ceiling that you want to cover.', advanced: true },
    { group: 'Air' },
    { id: 'temp', label: 'Air temperature', unit: '°C', value: 20, min: -20, max: 50 },
  ], (v, ok) => compute(v, ok));
  form.row('now').after($('rtBox'));
  renderProducts();
  if (fromPanel) $('fromPanel').append(el('div', { class: 'callout' }, el('b', {}, 'Your panel is in the list. '), 'Answer the three questions to see how many you need.'));

  // For tests: the numbers behind the answer.
  window.ADVISOR = { get state() { return state; } };
})();
