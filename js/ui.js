/*
 * Acoustic Calculator – shared user-interface helpers (no dependencies).
 * Exposes the global "UI".
 */
(function (root) {
  'use strict';

  /* Menu: plain name first, technical name second. Also used by the home page. */
  const NAV = [
    { href: 'advisor.html', label: 'Fix my room' },
    {
      label: 'Panels',
      items: [
        { href: 'panels.html', label: 'See all panel types', desc: 'Pictures, and which one does what' },
        { href: 'porous.html', label: 'Wool and foam panels', desc: 'Porous absorber' },
        { href: 'perforated.html', label: 'Panels with holes', desc: 'Perforated panel' },
        { href: 'slotted.html', label: 'Slat walls and grooved panels', desc: 'Slotted panel' },
        { href: 'microperforated.html', label: 'Panels with tiny holes', desc: 'Microperforated panel (MPP)' },
        { href: 'membrane.html', label: 'Bass panels', desc: 'Membrane absorber' },
        { href: 'multilayer.html', label: 'Build your own layers', desc: 'Multilayer and broadband' },
        { href: 'clouds.html', label: 'Ceiling clouds and baffles', desc: 'Hanging absorbers' },
        { href: 'diffuser.html', label: 'Diffusers', desc: 'QRD, PRD and skyline' },
        { href: 'helmholtz-resonator.html', label: 'Bass box', desc: 'Helmholtz resonator' },
      ],
    },
    {
      label: 'Room and sound tools',
      items: [
        { href: 'reverberation.html', label: 'Echo time', desc: 'Reverberation time before and after' },
        { href: 'room-modes.html', label: 'Room resonances', desc: 'Room modes: where bass booms' },
        { href: 'ratings.html', label: 'Compare products', desc: 'NRC, SAA and αw ratings' },
        { href: 'resonance.html', label: 'Tune a panel to a pitch', desc: 'Resonance and cavity depth' },
        { href: 'flow-resistivity.html', label: 'Wool data', desc: 'Flow resistivity' },
        { href: 'sound-in-air.html', label: 'Wavelength', desc: 'Sound in air' },
      ],
    },
    {
      label: 'Learn',
      items: [
        { href: 'learn.html', label: 'Learn acoustics', desc: 'The basics, with pictures' },
        { href: 'references.html', label: 'Sources', desc: 'Papers, standards and books' },
      ],
    },
    { href: 'project.html', label: 'My project', project: true },
  ];

  const el = (tag, attrs = {}, ...children) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'html') e.innerHTML = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat()) {
      if (c === null || c === undefined || c === false) continue;
      e.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return e;
  };

  /* ---------------- theme + header ---------------- */
  function storageGet(k) {
    try {
      return localStorage.getItem(k);
    } catch (_) {
      return null;
    }
  }
  function storageSet(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch (_) {
      /* storage blocked: ignore */
    }
  }
  const savedTheme = storageGet('ac-theme');
  if (savedTheme) document.documentElement.setAttribute('data-theme', savedTheme);

  function header() {
    const here = location.pathname.split('/').pop() || 'index.html';
    const link = (p) =>
      el('a', { href: p.href, 'aria-current': p.href === here ? 'page' : null }, el('span', { class: 'nav-label' }, p.label), p.desc ? el('small', {}, p.desc) : null);

    // Groups open one at a time. On phones every group is open and the menu button shows all.
    const groups = [];
    const closeGroups = (except) => {
      for (const g of groups) if (g !== except) g.set(false);
    };
    const nav = el(
      'nav',
      { class: 'site-nav', id: 'site-nav', 'aria-label': 'Main' },
      NAV.map((p, i) => {
        if (!p.items) {
          const a = link(p);
          if (p.project) a.append(projectBadge);
          return a;
        }
        const inside = p.items.some((x) => x.href === here);
        const list = el('div', { class: 'nav-list', id: 'nav-group-' + i }, p.items.map(link));
        const btn = el('button', { type: 'button', class: 'nav-group-btn' + (inside ? ' here' : ''), 'aria-expanded': 'false', 'aria-controls': 'nav-group-' + i }, p.label);
        const box = el('div', { class: 'nav-group' }, btn, list);
        const g = {
          set(open) {
            box.classList.toggle('open', open);
            btn.setAttribute('aria-expanded', String(open));
          },
        };
        groups.push(g);
        btn.addEventListener('click', () => {
          const open = !box.classList.contains('open');
          closeGroups(g);
          g.set(open);
        });
        return box;
      })
    );
    const toggle = el(
      'button',
      {
        class: 'nav-toggle',
        type: 'button',
        'aria-controls': 'site-nav',
        'aria-expanded': 'false',
        onclick: () => setMenu(!nav.classList.contains('open')),
      },
      'Menu'
    );
    const setMenu = (open) => {
      nav.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Close' : 'Menu';
    };
    document.addEventListener('click', (e) => {
      if (!nav.contains(e.target)) closeGroups();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      closeGroups();
      if (nav.classList.contains('open')) {
        setMenu(false);
        toggle.focus();
      }
    });

    const isDark = () =>
      (document.documentElement.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark';
    const theme = el(
      'button',
      {
        class: 'theme-toggle',
        type: 'button',
        onclick: () => {
          const next = isDark() ? 'light' : 'dark';
          document.documentElement.setAttribute('data-theme', next);
          storageSet('ac-theme', next);
          theme.textContent = isDark() ? 'Light mode' : 'Dark mode';
          document.dispatchEvent(new Event('themechange'));
        },
      },
      isDark() ? 'Light mode' : 'Dark mode'
    );
    const h = el(
      'header',
      { class: 'site-header' },
      el('div', { class: 'inner' }, el('a', { class: 'brand', href: 'index.html' }, 'Acoustic ', el('span', {}, 'Calculator')), toggle, nav, theme)
    );
    const main = document.querySelector('main');
    if (main && !main.id) main.id = 'main';
    document.body.prepend(main ? el('a', { class: 'skip-link', href: '#' + main.id, onclick: (e) => { e.preventDefault(); main.tabIndex = -1; main.focus(); } }, 'Skip to the content') : '', h);
    const foot = el(
      'footer',
      { class: 'site-footer' },
      'The results are calculated estimates, not measurements. Each page tells you its limits. ',
      el('a', { href: 'references.html' }, 'Sources'),
      ' · Everything stays in your browser: nothing is sent to a server.'
    );
    document.body.append(foot);
    document.head.append(
      el('link', {
        rel: 'icon',
        href: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%231f6f5c'/%3E%3Cg stroke='%23fff' stroke-width='3' stroke-linecap='round'%3E%3Cpath d='M8 13v6M13 9v14M18 6v20M23 11v10'/%3E%3C/g%3E%3C/svg%3E",
      })
    );
    updateProjectBadge();
  }

  /* Number of designs in the project, shown in the menu. */
  const projectBadge = el('span', { class: 'nav-badge', hidden: true });
  function updateProjectBadge() {
    const n = project.load().items.length;
    projectBadge.textContent = String(n);
    projectBadge.hidden = n === 0;
    projectBadge.setAttribute('aria-label', n + ' saved');
  }

  /* ---------------- number formatting ---------------- */
  function fmt(v, digits = 2) {
    if (v === null || v === undefined || !Number.isFinite(v)) return '–';
    return v.toLocaleString('en-GB', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }
  function fmtSig(v, sig = 3) {
    if (!Number.isFinite(v)) return '–';
    if (v === 0) return '0';
    const d = Math.max(0, sig - 1 - Math.floor(Math.log10(Math.abs(v))));
    return fmt(v, Math.min(d, 6));
  }
  function fmtHz(f) {
    if (f >= 1000) return (f / 1000).toLocaleString('en-GB', { maximumFractionDigits: 2 }) + ' kHz';
    return Math.round(f).toLocaleString('en-GB') + ' Hz';
  }

  /* ---------------- URL state ---------------- */
  function readUrlState() {
    const out = {};
    const h = location.hash.replace(/^#/, '');
    if (!h) return out;
    for (const part of h.split('&')) {
      const [k, v] = part.split('=');
      if (k) out[decodeURIComponent(k)] = decodeURIComponent(v || '');
    }
    return out;
  }
  function writeUrlState(values) {
    const s = Object.entries(values)
      .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(typeof v === 'boolean' ? (v ? 1 : 0) : v))
      .join('&');
    try {
      history.replaceState(null, '', '#' + s);
    } catch (_) {
      /* ignore */
    }
  }

  /* ---------------- form builder ---------------- */
  /* Room sizes can be shown in metres or feet. All values stay in metres. */
  const FT = 3.28084;
  let feet = storageGet('ac-feet') === '1';
  const ROOM_KEY = 'ac-room-size';
  const ADVANCED_LABEL = 'More settings';

  /**
   * fields: [{ group, advanced } | { id, label, unit, value, min, max, step, type, options, help, showIf,
   *            slider: [min, max, step], quick: [{ label, value }], advanced }]
   *   type: number (default) | select | tiles (large choices; 'primary' = how many show first) | checkbox
   *   advanced: put the field (or the whole group) in the closed "More settings" part
   *   a field with unit 'm' can also be shown in feet, and room sizes L, W, H are remembered between pages
   * opts: { urlState, extraState, onReset, examples: [{ label, values }] }
   * Returns { values(), set({id: v}), setValue(id, v), update(), row(id) }.
   */
  function form(container, fields, onChange, opts = {}) {
    const url = opts.urlState === false ? {} : readUrlState();
    let room = {};
    try {
      room = JSON.parse(storageGet(ROOM_KEY)) || {};
    } catch (_) {
      /* ignore */
    }
    const inputs = {};
    const rows = {};
    const sync = {}; // sync[id]() copies the value to the slider, tiles and quick buttons
    const defs = fields.filter((f) => f.id);
    const isLength = (f) => f.unit === 'm' && !f.type;
    const isRoom = (f) => isLength(f) && ['L', 'W', 'H'].includes(f.id);
    const shown = (f, x) => (feet && isLength(f) ? +(x * FT).toFixed(1) : x);
    const metric = {}; // exact value in metres of the length fields

    if (opts.examples && opts.examples.length) {
      container.append(
        el(
          'div',
          { class: 'examples' },
          el('span', {}, 'Start from an example:'),
          opts.examples.map((x) => el('button', { type: 'button', class: 'chip', onclick: () => set({ ...defaults(), ...x.values }) }, x.label))
        )
      );
    }

    const advBody = el('div');
    const advBox = el('details', { class: 'advanced' }, el('summary', {}, ADVANCED_LABEL), advBody);
    let fs = null;
    let advFs = null; // for single advanced fields in a normal group
    let groupAdvanced = false;
    for (const f of fields) {
      if (f.group) {
        // A group with only the air temperature is never needed for a first result.
        const next = fields.slice(fields.indexOf(f) + 1);
        const own = next.slice(0, next.some((x) => x.group) ? next.findIndex((x) => x.group) : next.length);
        groupAdvanced = !!f.advanced || own.every((x) => x.id === 'temp');
        fs = el('fieldset', {}, el('legend', {}, f.group));
        (groupAdvanced ? advBody : container).append(fs);
        continue;
      }
      if (!fs) {
        fs = el('fieldset');
        container.append(fs);
      }
      let parent = fs;
      if (f.advanced && !groupAdvanced) {
        if (!advFs) {
          advFs = el('fieldset');
          advBody.prepend(advFs);
        }
        parent = advFs;
      }
      const id = 'f-' + f.id;
      let input;
      let row;
      let init = f.value;
      if (isRoom(f) && Number.isFinite(room[f.id])) init = room[f.id];
      if (url[f.id] !== undefined) init = url[f.id];
      const label = () => el('label', { for: id }, f.label);
      const labelBox = () => el('div', { class: 'label-box' }, label(), helpButton(f.label));
      if (f.type === 'select' || f.type === 'tiles') {
        input = el('select', { id }, f.options.map((o) => el('option', { value: o.value }, o.label)));
        input.value = String(init);
        if (input.selectedIndex < 0) input.value = String(f.value);
        if (f.type === 'select') row = el('div', { class: 'field' }, labelBox(), input);
        else {
          input.hidden = true;
          const radios = f.options.map((o) => {
            const r = el('input', { type: 'radio', name: id, value: o.value });
            r.addEventListener('change', () => {
              input.value = o.value;
              input.dispatchEvent(new Event('change'));
            });
            return { r, box: el('label', { class: 'tile' }, r, el('span', { class: 'tile-title' }, o.label), o.desc ? el('small', {}, o.desc) : null) };
          });
          const more = f.primary && f.options.length > f.primary ? el('button', { type: 'button', class: 'chip', 'aria-expanded': 'false' }, 'Show more') : null;
          const tiles = el('div', { class: 'tiles', role: 'radiogroup', 'aria-label': f.label }, radios.map((x) => x.box));
          const showAll = () => {
            radios.forEach((x) => (x.box.hidden = false));
            if (more) more.hidden = true;
          };
          if (more) {
            radios.slice(f.primary).forEach((x) => (x.box.hidden = true));
            more.addEventListener('click', () => {
              showAll();
              radios[f.primary].r.focus();
            });
          }
          sync[f.id] = () => {
            const i = f.options.findIndex((o) => o.value === input.value);
            if (more && i >= f.primary) showAll();
            radios.forEach((x) => (x.r.checked = x.r.value === input.value));
          };
          row = el('div', { class: 'field full' }, input, tiles, more);
        }
      } else if (f.type === 'checkbox') {
        input = el('input', { id, type: 'checkbox' });
        input.checked = init === true || init === '1' || init === 'true';
        row = el('div', { class: 'field check' }, input, labelBox());
      } else {
        input = el('input', { id, type: 'number', inputmode: 'decimal', step: 'any' });
        input.value = init;
        const unit = f.unit ? el('span', { class: 'unit' }, f.unit) : null;
        const wrap = el('div', { class: 'input-wrap' + (f.unit ? ' has-unit' : '') }, input, unit);
        row = el('div', { class: 'field' }, labelBox(), wrap);
        let range = null;
        if (f.slider) {
          const [a, b, s] = f.slider;
          range = el('input', { type: 'range', class: 'slider', min: a, max: b, step: s, 'aria-label': f.label + ', slider' });
          range.addEventListener('input', () => {
            if (isLength(f)) metric[f.id] = Number(range.value);
            input.value = shown(f, Number(range.value));
            input.dispatchEvent(new Event('change'));
          });
          row.append(range);
        }
        let quick = [];
        if (f.quick) {
          quick = f.quick.map((q) => ({
            q,
            b: el('button', { type: 'button', class: 'chip', onclick: () => set({ [f.id]: q.value }) }, q.label),
          }));
          row.append(el('div', { class: 'quick' }, quick.map((x) => x.b)));
        }
        if (isLength(f)) {
          metric[f.id] = Number(init);
          input.addEventListener('input', () => (metric[f.id] = input.value === '' ? NaN : Number(input.value) / (feet ? FT : 1)));
        }
        sync[f.id] = () => {
          const x = isLength(f) ? metric[f.id] : Number(input.value);
          if (unit && isLength(f)) unit.textContent = feet ? 'ft' : 'm';
          if (range && document.activeElement !== range && Number.isFinite(x)) range.value = x;
          quick.forEach((k) => k.b.setAttribute('aria-pressed', String(k.q.value === x)));
        };
        if (isLength(f)) input.value = shown(f, metric[f.id]);
      }
      if (f.help) row.append(el('div', { class: 'help' }, f.help));
      parent.append(row);
      inputs[f.id] = input;
      rows[f.id] = row;
      input.addEventListener('input', update);
      input.addEventListener('change', update);
    }
    if (advBody.childNodes.length) {
      // Open it if a link brings a value that is different from the start value.
      const advIds = defs.filter((f) => advBody.contains(rows[f.id]));
      advBox.open = advIds.some((f) => url[f.id] !== undefined && String(url[f.id]) !== String(f.type === 'checkbox' ? (f.value ? 1 : 0) : f.value));
      container.append(advBox);
    }

    const lengths = defs.filter(isLength);
    if (lengths.length) {
      const unitBtn = el('button', { type: 'button', class: 'chip' });
      const label = () => (unitBtn.textContent = feet ? 'Use metres' : 'Use feet');
      unitBtn.addEventListener('click', () => {
        feet = !feet;
        storageSet('ac-feet', feet ? '1' : '0');
        for (const f of lengths) if (Number.isFinite(metric[f.id])) inputs[f.id].value = shown(f, metric[f.id]);
        label();
        update();
      });
      label();
      rows[lengths[lengths.length - 1].id].after(unitBtn);
    }

    function defaults() {
      return Object.fromEntries(defs.map((f) => [f.id, f.value]));
    }
    function set(values) {
      for (const [id, x] of Object.entries(values)) {
        const f = defs.find((d) => d.id === id);
        if (!f) continue;
        if (f.type === 'checkbox') inputs[id].checked = !!x;
        else {
          if (isLength(f)) metric[id] = Number(x);
          inputs[id].value = shown(f, x);
        }
      }
      update();
    }
    if (opts.reset !== false) {
      container.append(
        el(
          'button',
          {
            type: 'button',
            class: 'link-btn reset-btn',
            onclick: () => {
              if (opts.onReset) opts.onReset();
              set(defaults());
            },
          },
          'Start again with the first values'
        )
      );
    }

    function rawValues() {
      const v = {};
      for (const f of defs) {
        const i = inputs[f.id];
        if (f.type === 'select' || f.type === 'tiles') v[f.id] = i.value;
        else if (f.type === 'checkbox') v[f.id] = i.checked;
        else if (isLength(f)) v[f.id] = i.value === '' ? NaN : +metric[f.id].toFixed(4);
        else v[f.id] = i.value === '' ? NaN : Number(i.value);
      }
      return v;
    }

    function validate(v) {
      let ok = true;
      for (const f of defs) {
        const row = rows[f.id];
        const visible = !f.showIf || f.showIf(v);
        row.style.display = visible ? '' : 'none';
        const old = row.querySelector('.err');
        if (old) old.remove();
        row.classList.remove('invalid');
        inputs[f.id].removeAttribute('aria-invalid');
        if (!visible || f.type) continue;
        const x = v[f.id];
        const lim = (y) => fmtPlain(shown(f, y)) + (f.unit ? ' ' + (isLength(f) && feet ? 'ft' : f.unit) : '');
        let msg = null;
        if (!Number.isFinite(x)) msg = 'Type a number here.';
        else if (f.min !== undefined && (f.exclusiveMin ? x <= f.min : x < f.min))
          msg = f.exclusiveMin ? `This must be more than ${lim(f.min)}.` : `The smallest value is ${lim(f.min)}.`;
        else if (f.max !== undefined && x > f.max) msg = `The largest value is ${lim(f.max)}.`;
        if (msg) {
          ok = false;
          row.classList.add('invalid');
          inputs[f.id].setAttribute('aria-invalid', 'true');
          row.append(el('div', { class: 'err', role: 'alert' }, msg));
          if (advBody.contains(row)) advBox.open = true;
        }
      }
      return ok;
    }

    function update() {
      const v = rawValues();
      const ok = validate(v);
      for (const id in sync) sync[id]();
      if (ok && defs.some(isRoom)) storageSet(ROOM_KEY, JSON.stringify({ L: v.L, W: v.W, H: v.H }));
      if (opts.urlState !== false) writeUrlState(opts.extraState ? { ...v, ...opts.extraState() } : v);
      if (!ok) setSummary('Check the values in red');
      onChange(v, ok);
    }

    update();
    return { values: rawValues, update, set, setValue: (id, x) => set({ [id]: x }), row: (id) => rows[id] };
  }
  const fmtPlain = (x) => x.toLocaleString('en-GB', { maximumFractionDigits: 4 });

  // A link with values that is opened on the same page changes only the hash: load it.
  window.addEventListener('hashchange', () => {
    if (location.hash.includes('=')) location.reload();
  });

  /* ---------------- "?" explanations ---------------- */
  let tip = null;
  let tipOwner = null;
  function closeTip() {
    if (tip) tip.remove();
    if (tipOwner) tipOwner.setAttribute('aria-expanded', 'false');
    tip = tipOwner = null;
  }
  /** A small "?" button if the glossary explains this label, else null. */
  function helpButton(label) {
    const g = root.GLOSSARY && root.GLOSSARY.find(label);
    if (!g) return null;
    const b = el('button', { type: 'button', class: 'help-btn no-print', 'aria-label': 'What is this? ' + g.title, 'aria-expanded': 'false' }, '?');
    b.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const again = tipOwner === b;
      closeTip();
      if (again) return;
      tipOwner = b;
      b.setAttribute('aria-expanded', 'true');
      tip = el('div', { class: 'tip', role: 'status' }, el('b', {}, g.title), el('p', {}, g.text));
      document.body.append(tip);
      const r = b.getBoundingClientRect();
      const w = tip.offsetWidth;
      const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), document.documentElement.clientWidth - w - 8);
      const below = r.bottom + 8 + tip.offsetHeight < window.innerHeight;
      tip.style.left = left + window.scrollX + 'px';
      tip.style.top = (below ? r.bottom + 8 : r.top - 8 - tip.offsetHeight) + window.scrollY + 'px';
    });
    return b;
  }
  document.addEventListener('click', (e) => {
    if (tip && !tip.contains(e.target)) closeTip();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && tip) {
      const o = tipOwner;
      closeTip();
      if (o) o.focus();
    }
  });

  /* ---------------- chart ---------------- */
  const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  const SVGNS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs = {}) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      // CSS variables do not work in SVG presentation attributes: use inline style.
      if ((k === 'stroke' || k === 'fill') && typeof v === 'string' && v.startsWith('var(')) e.style.setProperty(k, v);
      else e.setAttribute(k, v);
    }
    return e;
  };

  /**
   * Line chart with log or linear x axis.
   * opts: { series:[{name, points:[[x,y]], color, dash}], xLog, xMin, xMax, yMin, yMax,
   *         xLabel, yLabel, xTicks, yTicks, yFmt, xFmt, stems }
   */
  function chart(container, opts) {
    chartRegistry.set(container, opts);
    container.innerHTML = '';
    container.classList.add('chart');
    // Draw at the real width (300–720 px) so that the text keeps its size on phones.
    const cw = container.clientWidth || 720;
    const W = Math.round(Math.min(720, Math.max(300, cw)));
    const H = Math.round(Math.min(opts.height || 360, Math.max(opts.height ? opts.height * 0.7 : 230, W * 0.62)));
    container.dataset.drawnWidth = String(W);
    const m = { l: W < 480 ? 44 : 52, r: W < 480 ? 8 : 14, t: 12, b: 44 };
    const pw = W - m.l - m.r;
    const ph = H - m.t - m.b;
    const xLog = opts.xLog !== false;
    const tx = (x) =>
      m.l + (xLog ? Math.log(x / opts.xMin) / Math.log(opts.xMax / opts.xMin) : (x - opts.xMin) / (opts.xMax - opts.xMin)) * pw;
    const ty = (y) => m.t + (1 - (y - opts.yMin) / (opts.yMax - opts.yMin)) * ph;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opts.ariaLabel || 'Chart' });
    const yTicks = opts.yTicks || [];
    for (const y of yTicks) {
      svg.append(sv('line', { class: 'gridline', x1: m.l, x2: m.l + pw, y1: ty(y), y2: ty(y) }));
      const t = sv('text', { x: m.l - 6, y: ty(y) + 4, 'text-anchor': 'end' });
      t.textContent = opts.yFmt ? opts.yFmt(y) : y;
      svg.append(t);
    }
    let lastLabelX = -Infinity;
    for (const x of opts.xTicks || []) {
      svg.append(sv('line', { class: 'gridline', x1: tx(x), x2: tx(x), y1: m.t, y2: m.t + ph }));
      // Leave out a label if it is too close to the previous label (narrow screens).
      if (tx(x) - lastLabelX < 30) continue;
      lastLabelX = tx(x);
      const t = sv('text', { x: tx(x), y: m.t + ph + 16, 'text-anchor': 'middle' });
      t.textContent = opts.xFmt ? opts.xFmt(x) : x;
      svg.append(t);
    }
    svg.append(sv('line', { class: 'axis', x1: m.l, x2: m.l + pw, y1: m.t + ph, y2: m.t + ph }));
    svg.append(sv('line', { class: 'axis', x1: m.l, x2: m.l, y1: m.t, y2: m.t + ph }));
    const xt = sv('text', { class: 'axis-title', x: m.l + pw / 2, y: H - 6, 'text-anchor': 'middle' });
    xt.textContent = opts.xLabel || '';
    svg.append(xt);
    const yt = sv('text', { class: 'axis-title', x: 14, y: m.t + ph / 2, 'text-anchor': 'middle', transform: `rotate(-90 14 ${m.t + ph / 2})` });
    yt.textContent = opts.yLabel || '';
    svg.append(yt);

    const clipId = 'clip' + Math.random().toString(36).slice(2);
    const defs = sv('defs');
    const cp = sv('clipPath', { id: clipId });
    cp.append(sv('rect', { x: m.l, y: m.t - 2, width: pw, height: ph + 4 }));
    defs.append(cp);
    svg.append(defs);
    const g = sv('g', { 'clip-path': `url(#${clipId})` });
    svg.append(g);

    opts.series.forEach((s, i) => {
      const color = s.color || `var(--series-${(i % 5) + 1})`;
      if (opts.stems || s.stems) {
        for (const [x, y] of s.points) {
          g.append(sv('line', { x1: tx(x), x2: tx(x), y1: ty(opts.yMin), y2: ty(y), stroke: color, 'stroke-width': s.width || 2 }));
        }
        return;
      }
      if (s.markers) {
        for (const [x, y] of s.points) g.append(sv('circle', { cx: tx(x), cy: ty(y), r: 3.5, fill: color }));
      }
      const d = s.points
        .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y))
        .map(([x, y], j) => `${j ? 'L' : 'M'}${tx(x).toFixed(1)},${ty(y).toFixed(1)}`)
        .join('');
      const p = sv('path', { class: 'series', d, stroke: color });
      if (s.dash) p.setAttribute('stroke-dasharray', '6 4');
      if (s.width) p.setAttribute('stroke-width', s.width);
      g.append(p);
    });

    // Legend
    if (opts.series.length > 1 || opts.legend) {
      const lg = el('div', { class: 'legend' });
      opts.series.forEach((s, i) => {
        const color = s.color || `var(--series-${(i % 5) + 1})`;
        lg.append(el('span', {}, el('i', { class: s.dash ? 'dash' : '', style: `border-top-color:${color}` }), s.name));
      });
      container.append(lg);
    }
    container.append(svg);

    // Hover read-out
    if (!opts.stems && opts.series.length) {
      const tip = el('div', { class: 'chart-tip' });
      container.append(tip);
      const hl = sv('line', { class: 'hover-line', y1: m.t, y2: m.t + ph, x1: 0, x2: 0, visibility: 'hidden' });
      svg.append(hl);
      const move = (ev) => {
        const r = svg.getBoundingClientRect();
        const px = ((ev.clientX - r.left) / r.width) * W;
        if (px < m.l || px > m.l + pw) {
          tip.style.display = 'none';
          hl.setAttribute('visibility', 'hidden');
          return;
        }
        const frac = (px - m.l) / pw;
        const x = xLog ? opts.xMin * Math.pow(opts.xMax / opts.xMin, frac) : opts.xMin + frac * (opts.xMax - opts.xMin);
        const lines = [];
        opts.series.forEach((s) => {
          let best = null;
          for (const pt of s.points) if (!best || Math.abs(Math.log(pt[0] / x)) < Math.abs(Math.log(best[0] / x))) best = pt;
          if (best) lines.push(`${s.name}: ${opts.yFmt ? opts.yFmt(best[1], true) : fmt(best[1])}`);
        });
        hl.setAttribute('x1', px);
        hl.setAttribute('x2', px);
        hl.setAttribute('visibility', 'visible');
        tip.innerHTML = '';
        tip.append(el('div', {}, el('b', {}, opts.xFmt ? opts.xFmt(x, true) : fmtHz(x))));
        lines.forEach((l) => tip.append(el('div', {}, l)));
        tip.style.display = 'block';
        const cr = container.getBoundingClientRect();
        let left = ev.clientX - cr.left + 12;
        if (left + tip.offsetWidth > cr.width) left = ev.clientX - cr.left - tip.offsetWidth - 12;
        tip.style.left = Math.max(0, left) + 'px';
        tip.style.top = ev.clientY - cr.top - 10 + 'px';
      };
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerdown', move);
      svg.addEventListener('pointerleave', () => {
        tip.style.display = 'none';
        hl.setAttribute('visibility', 'hidden');
      });
    }
  }

  /* ---------- cross-section diagram ---------- */
  function diagram(container, parts, dopts = {}) {
    // parts: list from the ROOM side to the WALL: {kind:'facing'|'porous'|'air'|'membrane', label, mm}
    container.innerHTML = '';
    const W = 360;
    const H = 150;
    const total = parts.reduce((s, p) => s + Math.max(p.mm, 1), 0) || 1;
    const avail = W - 84;
    let x = 46;
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Cross-section of the construction');
    const mk = (tag, a) => {
      const e = sv(tag, a);
      svg.append(e);
      return e;
    };
    const txt = (x0, y0, s, anchor = 'middle') => {
      const t = mk('text', { x: x0, y: y0, 'text-anchor': anchor });
      t.textContent = s;
    };
    // sound arrow
    mk('line', { x1: 6, y1: 40, x2: 38, y2: 40, stroke: 'var(--muted)', 'stroke-width': 2 });
    mk('path', { d: 'M38,36 L44,40 L38,44 Z', fill: 'var(--muted)' });
    txt(4, 30, 'Sound', 'start');
    const minW = 10;
    for (const p of parts) {
      let w = (Math.max(p.mm, 1) / total) * avail;
      if (p.kind === 'facing' || p.kind === 'membrane') w = Math.max(minW, Math.min(w, 18));
      else w = Math.max(w, 18);
      let fill;
      if (p.kind === 'porous') fill = 'var(--porous)';
      else if (p.kind === 'air') fill = 'none';
      else fill = 'var(--panel)';
      mk('rect', {
        x,
        y: 20,
        width: w,
        height: 90,
        fill,
        stroke: 'var(--border)',
        'stroke-dasharray': p.kind === 'air' ? '3 3' : '',
      });
      if (p.kind === 'facing') {
        // draw openings
        for (let yy = 30; yy < 105; yy += 16) mk('rect', { x, y: yy, width: w, height: 5, fill: 'var(--surface)' });
      }
      txt(x + w / 2, 124, p.mm >= 10 ? Math.round(p.mm) + ' mm' : (+p.mm.toFixed(2)) + ' mm');
      const lab = mk('text', { x: x + w / 2, y: 142, 'text-anchor': 'middle' });
      lab.textContent = p.label;
      x += w;
    }
    if (dopts.open) {
      txt(x + 4, 66, 'Open', 'start');
      txt(x + 4, 80, '(air)', 'start');
    } else {
      mk('rect', { x, y: 10, width: 14, height: 110, fill: 'var(--muted)' });
      txt(x + 7, 8, 'Wall');
    }
    container.append(svg);
  }


  /* Redraw charts when the width changes (phone rotation, window resize). */
  const chartRegistry = new Map();
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      for (const [c, o] of chartRegistry) {
        if (!c.isConnected) {
          chartRegistry.delete(c);
          continue;
        }
        const w = Math.round(Math.min(720, Math.max(300, c.clientWidth)));
        if (String(w) !== c.dataset.drawnWidth) chart(c, o);
      }
    }, 150);
  });

  const FREQ_TICKS = [31.5, 63, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const freqTickFmt = (f) => (f >= 1000 ? f / 1000 + 'k' : String(f));

  /* ---------------- table / csv / notes ---------------- */
  function table(container, headers, rows, opts = {}) {
    container.innerHTML = '';
    const stack = opts.stack !== undefined ? opts.stack : headers.length > 4;
    const t = el(
      'table',
      { class: 'data' + (stack ? ' stack' : '') },
      el('thead', {}, el('tr', {}, headers.map((h) => el('th', { scope: 'col' }, h)))),
      el(
        'tbody',
        {},
        rows.map((r) =>
          el(
            'tr',
            {},
            r.map((c, i) => {
              const cls = opts.negClass && typeof c === 'object' && c && c.neg ? 'neg' : null;
              return el(i === 0 ? 'th' : 'td', { scope: i === 0 ? 'row' : null, class: cls, 'data-label': headers[i] }, c && typeof c === 'object' ? c.text : c);
            })
          )
        )
      )
    );
    container.append(el('div', { class: 'table-wrap' }, t));
  }

  function downloadCsv(filename, headers, rows) {
    const esc = (v) => {
      const s = String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const csv = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = el('a', { href: URL.createObjectURL(blob), download: filename });
    document.body.append(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 0);
  }

  /** Errors and warnings are always visible. Several background notes are folded. */
  function notes(container, list) {
    const wasOpen = !!container.querySelector('details[open]');
    container.innerHTML = '';
    if (!list.length) return;
    const li = (n) => el('li', { class: n.level || '', role: n.level === 'error' ? 'alert' : null }, n.text);
    const main = list.filter((n) => n.level);
    const info = list.filter((n) => !n.level);
    if (main.length) container.append(el('ul', { class: 'notes' }, main.map(li)));
    if (!info.length) return;
    const ul = el('ul', { class: 'notes' }, info.map(li));
    if (list.length === 1) container.append(ul);
    else container.append(el('details', { class: 'more-notes', open: wasOpen }, el('summary', {}, `Good to know (${info.length})`), ul));
  }

  function kpis(container, items) {
    container.innerHTML = '';
    container.classList.add('kpis');
    for (const k of items) {
      container.append(
        el(
          'div',
          { class: 'kpi' },
          el('div', { class: 'label' }, k.label, helpButton(k.label)),
          el('div', { class: 'value' }, k.value),
          k.sub ? el('div', { class: 'sub' }, k.sub) : null
        )
      );
    }
    // The first result also shows in the bar at the bottom of phone screens.
    if (items.length && container.closest('.calc')) setSummary(`${items[0].label}: ${items[0].value}`);
  }

  /** Horizontal bars, 0…1: [{ label, desc, value, word }] */
  function meters(container, items) {
    container.innerHTML = '';
    container.classList.add('meters');
    for (const m of items) {
      const pct = Math.round(m.value * 100);
      container.append(
        el(
          'div',
          { class: 'meter' },
          el('div', { class: 'meter-head' }, el('b', {}, m.label), el('span', {}, `${m.word} · ${pct} %`)),
          el('div', { class: 'meter-track', role: 'img', 'aria-label': `${m.label}: ${pct} % absorbed, ${m.word}` }, el('div', { class: 'meter-fill', style: `width:${pct}%` })),
          el('small', {}, m.desc)
        )
      );
    }
  }

  function copyLink(btn) {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        const t = btn.textContent;
        btn.textContent = 'Link copied';
        setTimeout(() => (btn.textContent = t), 1500);
      } catch (_) {
        prompt('Copy this link:', location.href);
      }
    });
  }

  /* Shared panel results for the reverberation page */
  function savePanelResult(name, octaveAlpha, size) {
    storageSet('ac-last-panel', JSON.stringify({ name, octaveAlpha, size, saved: new Date().toISOString() }));
  }
  function loadPanelResult() {
    try {
      return JSON.parse(storageGet('ac-last-panel'));
    } catch (_) {
      return null;
    }
  }

  /* Project document store (in this browser only) */
  const PROJECT_KEY = 'ac-project';
  const emptyProject = () => ({ name: '', room: '', author: '', date: new Date().toISOString().slice(0, 10), notes: '', items: [] });
  const project = {
    load() {
      try {
        const p = JSON.parse(storageGet(PROJECT_KEY));
        if (p && Array.isArray(p.items)) return { ...emptyProject(), ...p };
      } catch (_) {
        /* ignore */
      }
      return emptyProject();
    },
    save(p) {
      storageSet(PROJECT_KEY, JSON.stringify(p));
    },
    addItem(item) {
      const p = project.load();
      item.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      item.savedAt = new Date().toISOString();
      p.items.push(item);
      project.save(p);
      updateProjectBadge();
      return item;
    },
    empty: emptyProject,
  };

  /*
   * Phones: a bar at the bottom shows the main result while the person changes
   * the inputs, with one button that jumps between the inputs and the results.
   */
  const summaryText = el('span', { class: 'mini-text' });
  function setSummary(text) {
    summaryText.textContent = text;
  }
  function miniBar() {
    const calc = document.querySelector('.calc');
    if (!calc || calc.children.length < 2) return;
    const inputs = calc.children[0];
    const results = calc.children[1];
    const btn = el('button', { type: 'button' });
    let toResults = true;
    btn.addEventListener('click', () => {
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      (toResults ? results : inputs).scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    });
    const bar = el('div', { class: 'mini-bar no-print' }, summaryText, btn);
    const update = () => {
      toResults = results.getBoundingClientRect().top > window.innerHeight * 0.5;
      btn.textContent = toResults ? 'See result ↓' : 'Change values ↑';
    };
    window.addEventListener('scroll', update, { passive: true });
    document.body.append(bar);
    update();
  }

  /* Calculator pages: put each chapter of the long text in a part that opens on click. */
  const CHAPTERS = {
    'How to use': 'How to use this page',
    Description: 'What it is and how it works',
    Method: 'Formulas and method',
    Limits: 'When not to trust the result',
  };
  function foldText() {
    if (!document.querySelector('.calc')) return;
    for (const sec of document.querySelectorAll('section.doc')) {
      const heads = [...sec.querySelectorAll(':scope > h2')];
      if (!heads.length) continue;
      sec.classList.add('folded');
      sec.prepend(el('h2', {}, 'More about this page'));
      for (const h of heads) {
        const body = el('div', { class: 'fold-body' });
        const d = el('details', { class: 'fold' }, el('summary', {}, CHAPTERS[h.textContent.trim()] || h.textContent), body);
        let n = h.nextSibling;
        h.replaceWith(d);
        while (n && !(n.nodeType === 1 && n.tagName === 'H2')) {
          const next = n.nextSibling;
          body.append(n);
          n = next;
        }
      }
    }
  }

  /** Open every closed part around an element, then scroll to it. */
  function reveal(target) {
    for (let p = target.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true;
    target.scrollIntoView({ block: 'center' });
    target.classList.add('flash');
    setTimeout(() => target.classList.remove('flash'), 2000);
  }
  // Source numbers [1]: go to the source, but keep the inputs that are in the page address.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="#ref-"]');
    const target = a && document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    reveal(target);
  });
  // Paper has no closed parts.
  window.addEventListener('beforeprint', () => document.querySelectorAll('details.fold').forEach((d) => (d.open = true)));

  document.addEventListener('DOMContentLoaded', header);
  document.addEventListener('DOMContentLoaded', miniBar);
  document.addEventListener('DOMContentLoaded', foldText);

  root.UI = {
    el,
    fmt,
    fmtSig,
    fmtHz,
    form,
    chart,
    FREQ_TICKS,
    freqTickFmt,
    table,
    downloadCsv,
    notes,
    kpis,
    meters,
    helpButton,
    setSummary,
    reveal,
    NAV,
    feet: () => feet,
    copyLink,
    savePanelResult,
    project,
    readUrlState,
    loadPanelResult,
    cssVar,
    diagram,
  };
})(this);
