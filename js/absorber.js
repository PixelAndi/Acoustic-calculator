/*
 * Shared page logic for all absorber calculators (porous, perforated,
 * slotted, microperforated, membrane). Needs core.js (AC) and ui.js (UI).
 */
(function (root) {
  'use strict';
  const { el, fmt, fmtHz } = UI;

  const OCTAVES = {
    63: [50, 63, 80],
    125: [100, 125, 160],
    250: [200, 250, 315],
    500: [400, 500, 630],
    1000: [800, 1000, 1250],
    2000: [1600, 2000, 2500],
    4000: [3150, 4000, 5000],
    8000: [6300, 8000, 10000],
  };

  const COMMON_FIELDS = (opts) => [
    ...(opts.noPanelSize
      ? []
      : [
          { group: 'Panel size' },
          { id: 'pw', label: 'Panel width', unit: 'mm', value: opts.defaultW || 1200, min: 50, max: 10000 },
          { id: 'ph', label: 'Panel height', unit: 'mm', value: opts.defaultH || 600, min: 50, max: 10000, help: 'For the drawing and your shopping list. It does not change the curve.' },
        ]),
    { group: 'Sound', advanced: true },
    {
      id: 'incidence',
      label: 'Incident sound',
      type: 'select',
      value: 'diffuse',
      options: [
        { value: 'diffuse', label: 'All directions (diffuse)' },
        { value: 'normal', label: 'Straight on (normal, 0°)' },
        { value: 'angle', label: 'One angle' },
      ],
    },
    { id: 'angle', label: 'Angle from straight on', unit: '°', value: 45, min: 0, max: 89, showIf: (v) => v.incidence === 'angle' },
    ...(opts.cavityOption
      ? [
          {
            id: 'local',
            label: 'Cavity has partitions (honeycomb or grid)',
            type: 'checkbox',
            value: false,
          },
        ]
      : []),
    { group: 'Air' },
    { id: 'temp', label: 'Air temperature', unit: '°C', value: 20, min: -20, max: 50 },
  ];

  /**
   * opts = { name, fields, build(v, air) → { construction, parts, info, resonance, notes } , cavityOption }
   */
  function init(mount, opts) {
    const inputs = el('div', { class: 'card' });
    const diag = el('div', { class: 'diagram' });
    const derived = el('div', { class: 'derived' });
    const formBox = el('div');
    inputs.append(
      el('h2', {}, 'Your design'),
      diag,
      formBox,
      el('details', { class: 'advanced' }, el('summary', {}, 'Calculated values'), derived)
    );
    const linkBtn = el('button', { class: 'btn', type: 'button' }, 'Copy a link to this design');
    UI.copyLink(linkBtn);

    const verdictBox = el('div', { 'aria-live': 'polite' });
    const meterBox = el('div');
    const kpiBox = el('div');
    const chartBox = el('div');
    const pinBtn = el('button', { class: 'btn', type: 'button' }, 'Compare: keep this curve');
    const clearBtn = el('button', { class: 'btn', type: 'button', hidden: true }, 'Remove kept curves');
    const csvBtn = el('button', { class: 'btn', type: 'button' }, 'Download the numbers (CSV)');
    const roomBtn = el('button', { class: 'btn primary', type: 'button' }, 'Try this panel in my room →');
    const saveMsg = el('div', { class: 'derived', role: 'status' });
    const notesBox = el('div');
    const bandBox = el('div');
    const bandTabs = el('div', { class: 'tabs', role: 'tablist' });
    let bandMode = 'third';
    const mkTab = (id, label) =>
      el(
        'button',
        {
          type: 'button',
          role: 'tab',
          'aria-selected': id === bandMode ? 'true' : 'false',
          onclick: (e) => {
            bandMode = id;
            [...bandTabs.children].forEach((b) => b.setAttribute('aria-selected', 'false'));
            e.currentTarget.setAttribute('aria-selected', 'true');
            renderBands();
          },
        },
        label
      );
    bandTabs.append(mkTab('third', '1/3 octave'), mkTab('octave', 'Octave'));

    // ---- "Add to project" card ----
    const pjLabel = el('input', { type: 'text', id: 'pj-label', maxlength: '80', placeholder: 'For example: Rear wall panels' });
    const pjQ = el('input', { type: 'number', id: 'pj-q', min: '1', step: '1', value: '1', inputmode: 'numeric' });
    const pjBtn = el('button', { class: 'btn primary', type: 'button' }, 'Add to my project');
    const pjMsg = el('div', { class: 'derived', role: 'status' });
    const nextCard = el(
      'div',
      { class: 'card no-print' },
      el('h2', {}, 'What do you want to do next?'),
      el(
        'div',
        { class: 'next-step' },
        el('h3', {}, 'See what it does in a room'),
        el('p', { class: 'derived' }, 'Find out how many of these panels your room needs.'),
        roomBtn
      ),
      el(
        'div',
        { class: 'next-step' },
        el('h3', {}, 'Build it'),
        el('p', { class: 'derived' }, 'Get a printable plan with sizes, a shopping list and steps.'),
        el(
          'div',
          { class: 'pj-row' },
          el('label', { for: 'pj-label' }, 'Name', pjLabel),
          el('label', { for: 'pj-q', class: 'pj-qty' }, 'How many', pjQ),
          pjBtn
        ),
        pjMsg
      ),
      el('div', { class: 'next-step' }, el('h3', {}, 'Share or save the numbers'), el('div', { class: 'btn-row' }, linkBtn, csvBtn), saveMsg)
    );

    const viewBox = el('div', { class: 'panel-view' });
    const topCard = el('div', { class: 'card top-result' }, el('div', {}, verdictBox, meterBox), viewBox);
    const out = el(
      'div',
      {},
      topCard,
      el('div', { class: 'card' }, el('h2', {}, 'How much sound it absorbs, by pitch'), chartBox, el('div', { class: 'btn-row' }, pinBtn, clearBtn), kpiBox, notesBox),
      nextCard,
      el('details', { class: 'card fold-card' }, el('summary', {}, 'Table: absorption coefficient by band'), bandTabs, bandBox)
    );
    mount.classList.add('calc');
    mount.append(inputs, out);

    const pinned = [];
    let last = null;
    let lastVisual = null;

    /** Show a problem at the top, and grey the old result so that nobody reads it as the answer. */
    function problem(text) {
      last = null;
      verdictBox.innerHTML = '';
      verdictBox.append(el('div', { class: 'verdict bad' }, el('h2', {}, 'This design needs a correction'), el('p', {}, text)));
      out.classList.add('stale');
      UI.setSummary('Correction needed');
    }

    function compute(v, ok) {
      if (!ok) return problem('Look for the red message next to a value on this page, and change that value.');
      const a = AC.air(v.temp);
      let b;
      try {
        b = opts.build(v, a);
      } catch (e) {
        return problem(e.message);
      }
      if (b.error) return problem(b.error);
      out.classList.remove('stale');
      const cons = { ...b.construction, localReaction: !!v.local };
      // 2° steps for the all-directions average: fast enough for the sliders, within 0.005 (tested).
      const inc = { mode: v.incidence, angleDeg: v.angle, steps: 45 };
      const alphaAt = (f) => AC.absorption(f, a, cons, inc).alpha;
      const freqs = AC.logFrequencies(50, 10000, 24);
      const curve = freqs.map((f) => [f, alphaAt(f)]);
      const third = {};
      for (const n of AC.THIRD_OCTAVE_NOMINAL) third[n] = AC.thirdOctaveBandMean(alphaAt, n);
      const octave = {};
      for (const o of Object.keys(OCTAVES)) octave[o] = OCTAVES[o].reduce((s, n) => s + third[n], 0) / 3;
      const rt = AC.ratings(third);

      let peak = curve[0];
      for (const p of curve) if (p[1] > peak[1]) peak = p;

      const incLabel = v.incidence === 'normal' ? 'normal incidence' : v.incidence === 'angle' ? `${v.angle}° incidence` : 'diffuse field';
      last = { curve, third, octave, rt, name: `${opts.name} – ${b.short || ''} (${incLabel})`, v, b, peak, incLabel, air: a };

      // Derived values + diagram
      UI.diagram(diag, b.parts, b.diagramOpts || {});
      lastVisual = null;
      if (opts.visual && root.VIS) {
        try {
          lastVisual = opts.visual(v, b);
          VIS[lastVisual[0]](viewBox, lastVisual[1]);
          viewBox.hidden = false;
        } catch (e) {
          viewBox.hidden = true;
        }
      } else viewBox.hidden = true;

      // The answer in plain words
      const words = PLAIN.describeAbsorber(curve);
      verdictBox.innerHTML = '';
      verdictBox.append(el('div', { class: 'verdict' }, el('h2', {}, words.title), el('p', {}, words.text)));
      UI.meters(meterBox, PLAIN.ranges(octave));
      derived.innerHTML = '';
      for (const [label, value] of b.info || []) derived.append(el('div', {}, label + ': ', el('b', {}, value)));
      derived.append(el('div', {}, 'Speed of sound: ', el('b', {}, fmt(a.c, 1) + ' m/s'), ' · Air density: ', el('b', {}, fmt(a.rho, 3) + ' kg/m³')));

      // KPIs
      const k = [
        { label: 'Peak absorption', value: fmt(peak[1]), sub: 'at ' + fmtHz(peak[0]) },
        { label: 'NRC', value: rt.nrc ? fmt(rt.nrc.value) : '–', sub: 'ASTM C423 method' },
        { label: 'αw', value: rt.alphaW ? fmt(rt.alphaW.value) + (rt.alphaW.indicators ? ` (${rt.alphaW.indicators})` : '') : '–', sub: rt.alphaW ? 'Class ' + rt.alphaW.cls + ' · ISO 11654 method' : '' },
        { label: 'SAA', value: rt.saa ? fmt(rt.saa.value) : '–', sub: 'ASTM C423 method' },
      ];
      if (b.resonance) k.splice(1, 0, { label: b.resonance.label, value: fmtHz(b.resonance.f), sub: b.resonance.sub || 'formula estimate' });
      UI.kpis(kpiBox, k);
      UI.setSummary(PLAIN.ranges(octave).map((r) => `${r.label} ${Math.round(r.value * 100)} %`).join(' · '));
      clearBtn.hidden = pinned.length === 0;

      // Chart
      const minY = Math.min(0, ...curve.map((p) => p[1]));
      const series = [
        ...pinned.map((p) => ({ name: p.name, points: p.curve, dash: true })),
        { name: last.name, points: curve, width: 2.5 },
      ];
      UI.chart(chartBox, {
        series,
        legend: true,
        xMin: 50,
        xMax: 10000,
        yMin: minY < 0 ? -0.1 : 0,
        yMax: 1,
        xTicks: [63, 125, 250, 500, 1000, 2000, 4000, 8000],
        xFmt: (x, hover) => (hover ? fmtHz(x) : UI.freqTickFmt(x)),
        yTicks: minY < 0 ? [-0.1, 0, 0.2, 0.4, 0.6, 0.8, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1],
        yFmt: (y, hover) => fmt(y, hover ? 2 : 1),
        xLabel: '← bass  ·  Frequency (Hz)  ·  treble →',
        yLabel: 'Absorption (0 = none, 1 = all)',
        ariaLabel: 'Absorption coefficient against frequency. ' + words.title + '. ' + words.text,
      });

      // Notes
      const n = [];
      for (const L of cons.layers) {
        if (L.type !== 'porous' || !(L.thickness > 0)) continue;
        // X = ρ0 f/σ (Delany & Bazley) or f/σ (Miki); tested range 0.01 ≤ X ≤ 1.0
        const k = L.model === 'miki' ? 1 : a.rho;
        const fLo = (0.01 * L.sigma) / k;
        const fHi = L.sigma / k;
        const parts = [];
        if (fLo > 50) parts.push('below ' + fmtHz(fLo));
        if (fHi < 10000) parts.push('above ' + fmtHz(fHi));
        if (parts.length)
          n.push({
            // Outside 125–4000 Hz this does not change the main result: show it as a background note.
            level: fLo > 125 || fHi < 4000 ? 'warn' : undefined,
            text: `Less accurate ${parts.join(' and ')}: there, the formula for the wool is outside its tested range (0.01 ≤ X ≤ 1.0 for a flow resistivity of ${L.sigma.toLocaleString('en-GB')} Pa·s/m²).`,
          });
        break;
      }
      if (minY < 0)
        n.push({
          level: 'warn',
          text: 'The curve has negative values. This is a known error of the Delany & Bazley model at low frequencies. Real absorption is not negative. Try the Miki model. The ratings use 0 for negative values.',
        });
      for (const x of b.notes || []) n.push(x);
      n.push({
        text:
          'NRC, SAA and αw use the rules of ASTM C423 and ISO 11654. These standards use measured values from a reverberation room. Here the values come from a prediction, so they are only estimates.' +
          (v.incidence !== 'diffuse' ? ' For the best estimate, set "Incident sound" to "All directions" in "More settings".' : ''),
      });
      UI.notes(notesBox, n);
      renderBands();
      remember(v);
    }

    function renderBands() {
      if (!last) return;
      const neg = (x) => ({ text: fmt(x), neg: x < 0 });
      if (bandMode === 'third') {
        UI.table(
          bandBox,
          ['Band (Hz)', 'α'],
          AC.THIRD_OCTAVE_NOMINAL.map((n) => [String(n), neg(last.third[n])]),
          { negClass: true }
        );
      } else {
        const pr = last.rt.practical || {};
        UI.table(
          bandBox,
          ['Octave (Hz)', 'α (mean of 3 bands)', 'αp (ISO 11654)'],
          Object.keys(OCTAVES).map((o) => [o, neg(last.octave[o]), pr[o] !== undefined ? fmt(pr[o]) : '–']),
          { negClass: true }
        );
      }
      bandBox.append(
        el('p', { class: 'help', style: 'font-size:0.8rem;color:var(--muted)' }, 'Each band value is the mean of 7 points in the band. αp is the practical sound absorption coefficient of ISO 11654.')
      );
    }

    pinBtn.addEventListener('click', () => {
      if (!last) return;
      if (pinned.length >= 4) pinned.shift();
      pinned.push({ name: last.name, curve: last.curve });
      f.update();
    });
    clearBtn.addEventListener('click', () => {
      pinned.length = 0;
      f.update();
    });
    csvBtn.addEventListener('click', () => {
      if (!last) return;
      const rows = [];
      rows.push(['# ' + last.name]);
      rows.push(['# Inputs: ' + Object.entries(last.v).map(([k, x]) => `${k}=${x}`).join('; ')]);
      rows.push(['Frequency (Hz)', 'alpha']);
      for (const [fr, al] of last.curve) rows.push([fr.toFixed(1), al.toFixed(4)]);
      rows.push([]);
      rows.push(['1/3-octave band (Hz)', 'alpha (band mean)']);
      for (const nb of AC.THIRD_OCTAVE_NOMINAL) rows.push([nb, last.third[nb].toFixed(4)]);
      UI.downloadCsv(opts.file || 'absorption.csv', [], rows);
    });
    roomBtn.addEventListener('click', () => {
      if (!last) return;
      location.href = 'advisor.html#add=panel';
    });

    /** The latest valid design is always ready for the room pages ("Use my last panel"). */
    function remember(v) {
      const oct = {};
      for (const o of [125, 250, 500, 1000, 2000, 4000]) oct[o] = Math.max(0, last.octave[o]);
      UI.savePanelResult(last.name, oct, v.pw > 0 && v.ph > 0 ? { w: v.pw, h: v.ph } : undefined);
    }

    const allFields = [...opts.fields, ...COMMON_FIELDS(opts)];

    /** Inputs as readable rows (only the inputs that are visible for these values). */
    function inputRows(v) {
      const rows = [];
      for (const fd of allFields) {
        if (!fd.id || (fd.showIf && !fd.showIf(v))) continue;
        let val = v[fd.id];
        if (fd.type === 'select') val = (fd.options.find((o) => o.value === val) || {}).label || val;
        else if (fd.type === 'checkbox') val = val ? 'Yes' : 'No';
        else val = String(val) + (fd.unit ? ' ' + fd.unit : '');
        rows.push([fd.label, val]);
      }
      return rows;
    }

    pjBtn.addEventListener('click', () => {
      if (!last) return;
      const W = last.v.pw || 1200, H = last.v.ph || 600, Q = Math.round(Number(pjQ.value));
      if (!(Q >= 1)) {
        pjMsg.textContent = 'Type a quantity of 1 or more.';
        return;
      }
      const thin = last.curve.filter((_, i) => i % 2 === 0);
      UI.project.addItem({
        type: opts.type,
        page: location.pathname.split('/').pop(),
        hash: location.hash,
        label: pjLabel.value.trim() || opts.name + ' panel',
        model: last.name,
        values: last.v,
        extra: opts.extraState ? opts.extraState() : null,
        extraRows: opts.extraRows ? opts.extraRows() : [],
        visual: lastVisual,
        inputs: [...inputRows(last.v), ...(opts.extraRows ? opts.extraRows() : [])],
        info: last.b.info || [],
        parts: last.b.parts,
        resonance: last.b.resonance ? { label: last.b.resonance.label, f: last.b.resonance.f, sub: last.b.resonance.sub || '' } : null,
        notes: (last.b.notes || []).map((x) => x.text),
        incidence: last.incLabel,
        air: { c: last.air.c, rho: last.air.rho, tempC: last.air.tempC },
        peak: last.peak,
        third: last.third,
        octave: last.octave,
        ratings: {
          nrc: last.rt.nrc ? last.rt.nrc.value : null,
          saa: last.rt.saa ? last.rt.saa.value : null,
          aw: last.rt.alphaW ? last.rt.alphaW.value : null,
          indicators: last.rt.alphaW ? last.rt.alphaW.indicators : '',
          cls: last.rt.alphaW ? last.rt.alphaW.cls : null,
        },
        curve: thin,
        panel: { w: W, h: H, qty: Q },
      });
      const n = UI.project.load().items.length;
      pjMsg.innerHTML = '';
      pjMsg.append(`Added. The project has ${n} design${n === 1 ? '' : 's'}. `, el('a', { href: 'project.html' }, 'Open the project document'), '.');
    });

    let f = null;
    if (opts.editor) {
      const edBox = el('div', { class: 'layer-editor' });
      inputs.insertBefore(edBox, formBox);
      opts.editor(edBox, () => f && f.update());
    }
    f = UI.form(formBox, allFields, compute, { extraState: opts.extraState, onReset: opts.onReset, examples: opts.examples });
    document.addEventListener('themechange', () => f.update());
    return f;
  }

  /** Shared input definitions for a porous layer. */
  const porousModelField = {
    id: 'model',
    label: 'Porous model',
    advanced: true,
    type: 'select',
    value: 'miki',
    options: [
      { value: 'miki', label: 'Miki (1990)' },
      { value: 'db', label: 'Delany & Bazley (1970)' },
    ],
  };
  /*
   * Quick values for people without a data sheet. They come from the Bies & Hansen
   * estimate on the flow resistivity page, σ = 3.18e-9 · ρ^1.53 / d², for glass fibres of
   * 7 µm: 17 kg/m³ → 5 000, 27 kg/m³ → 10 000, 49 kg/m³ → 25 000 (tested in core.test.js).
   */
  const WOOL_QUICK = [
    { label: 'Light', value: 5000 },
    { label: 'Medium', value: 10000 },
    { label: 'Dense', value: 25000 },
  ];
  const sigmaField = (value = 10000) => ({
    id: 'sigma',
    label: 'Wool type (flow resistivity)',
    unit: 'Pa·s/m²',
    value,
    min: 100,
    max: 1000000,
    exclusiveMin: true,
    quick: WOOL_QUICK,
    help: 'Not sure? Keep “Medium”. Rough estimates for glass wool: light ≈ 17 kg/m³, medium ≈ 27 kg/m³, dense ≈ 50 kg/m³. If you have the data sheet, type its value.',
  });

  const cavityFields = [
    { group: 'Behind the panel' },
    { id: 'depth', label: 'Cavity depth (panel to wall)', unit: 'mm', value: 50, min: 1, max: 2000, slider: [10, 400, 5] },
    { id: 'ta', label: 'Wool thickness', unit: 'mm', value: 50, min: 0, max: 2000, slider: [0, 200, 5], help: 'Type 0 for no wool. Without wool, most panels absorb very little.' },
    { id: 'pos', label: 'Where is the wool?', type: 'select', value: 'panel', options: [
      { value: 'panel', label: 'Against the panel' }, { value: 'wall', label: 'Against the wall' }],
      showIf: (v) => v.ta > 0 && v.ta < v.depth },
    { ...sigmaField(10000), showIf: (v) => v.ta > 0 },
    { ...porousModelField, showIf: (v) => v.ta > 0 },
  ];
  function cavity(v) {
    if (v.ta > v.depth) return { error: 'The absorber is thicker than the cavity. Make the absorber thinner or the cavity deeper.' };
    const g = (v.depth - v.ta) / 1000;
    const p = { type: 'porous', thickness: v.ta / 1000, sigma: v.sigma, model: v.model };
    const air = { type: 'air', thickness: g };
    const layers = v.pos === 'wall' ? [p, air] : [air, p];
    const parts = [];
    const pp = { kind: 'porous', label: 'Wool', mm: v.ta };
    const ap = { kind: 'air', label: 'Air', mm: v.depth - v.ta };
    if (v.pos === 'wall') { if (ap.mm > 0) parts.push(ap); if (pp.mm > 0) parts.push(pp); }
    else { if (pp.mm > 0) parts.push(pp); if (ap.mm > 0) parts.push(ap); }
    return { layers, parts };
  }

  root.AbsorberPage = { init, porousModelField, sigmaField, cavityFields, cavity, WOOL_QUICK };
})(this);
