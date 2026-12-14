/* UI framework: interactive parameter controls, formula references, calculator page, challenge mode. */
(function (EC) {
  'use strict';
  EC.modules = [];
  EC.register = m => EC.modules.push(m);
  EC.mod = id => EC.modules.find(m => m.id === id);
  // short labels for menus, lists and tiles (the group heading gives the context)
  const SHORT = {
    materials: 'Materials', cover: 'Cover', 'beam-bending': 'Bending', 't-beam': 'T-beam', 'beam-shear': 'Shear',
    'slab-oneway': 'One-way slab', 'wood-armer': 'Two-way slab', punching: 'Punching', column: 'Column', wall: 'Wall',
    'pad-footing': 'Pad footing', 'crack-width': 'Crack width', 'deflection-ld': 'Deflection', anchorage: 'Anchorage & laps',
    bearing: 'Bearing', interface: 'Interfaces', combos: 'Combinations', 'floor-loads': 'Floor loads',
    'il-spectrum': 'Spectrum', 'behaviour-q': 'Behaviour factor q', 'lateral-force': 'Lateral force', scwb: 'Strong column',
    'beam-capshear': 'Beam shear', 'col-confine': 'Column confinement', 'ductile-wall': 'Ductile wall', drift: 'Drift & P-Δ', 'il-rules': 'Israeli rules'
  };
  EC.short = m => m.short || SHORT[m.id] || String(m.title).split(' — ')[0].replace(/\s*\([^)]*\)\s*$/, '');

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  EC.$ = $; EC.$$ = $$;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  EC.esc = esc;

  /* ---------------- codes (zones) and their data: formulas / figures / tables ---------------- */
  EC.CODES = {
    ec0: { k: 'ec0', num: '1990', short: 'EC0', name: 'Basis of design', full: 'EN 1990:2002 + SI 412-1.1:2023', ico: '⚖', core: ['IL', '6', 'A1'] },
    ec1: { k: 'ec1', num: '1991', short: 'EC1', name: 'Actions on structures', full: 'EN 1991-1-1:2002 + SI 412-1.2:2023', ico: '⬇', core: ['IL', '6'] },
    ec2: { k: 'ec2', num: '1992', short: 'EC2', name: 'Concrete structures', full: 'EN 1992-1-1:2023 + SI 466-1:2026', ico: '🧱', core: ['5', '6', '7', '8', '9', '11', '12'] },
    ec8: { k: 'ec8', num: '1998', short: 'EC8', name: 'Earthquake resistance', full: 'EN 1998-1:2004 + SI 413:2023', ico: '〰', core: ['IL', '3', '4', '5'] }
  };
  EC.ZONES = ['ec0', 'ec1', 'ec2', 'ec8'];
  EC.curZone = 'ec2';
  const emptyDB = { eq: [], fig: [], tab: [], chapters: [] };
  EC.DB = function (z) {
    z = z || EC.curZone || 'ec2';
    if (z === 'ec2') return window.EC2 || emptyDB;
    return (window.EC_DATA && window.EC_DATA[z]) || emptyDB;
  };
  EC.find = function (kind, n, z) { return (EC.DB(z)[kind] || []).find(e => e.n === String(n)); };
  EC.imgSrc = p => 'assets/' + p;
  const KIND = { eq: 'Formula', fig: 'Figure', tab: 'Table' };
  EC.KIND = KIND;
  // "(IL3.1)" style labels for national items
  EC.eqLabel = n => '(' + String(n).replace(/^IL-?/, 'IL ') + ')';
  EC.itemLabel = (kind, n) => kind === 'eq' ? EC.eqLabel(n) : KIND[kind] + ' ' + String(n).replace(/^IL/, 'IL ');

  // inline chip, e.g. EC.eq('8.27') → clickable "(8.27)"; z = code ('ec2', 'ec8', …), default: the current zone
  EC.ref = (kind, n, label, z) => {
    z = z || EC.curZone || 'ec2';
    const pre = z !== (EC.curZone || 'ec2') ? EC.CODES[z].short + ' ' : '';
    return `<button class="chip chip-${kind}" data-ref="${z}:${kind}:${n}">${label || (kind === 'eq' ? '(' + pre + String(n).replace(/^IL-?/, 'IL ') + ')' : pre + EC.itemLabel(kind, n))}</button>`;
  };
  EC.eq = (n, z) => EC.ref('eq', n, null, z);
  EC.fig = (n, z) => EC.ref('fig', n, null, z);
  EC.tab = (n, z) => EC.ref('tab', n, null, z);
  // "ec8:5.15" → ['ec8','5.15']; "8.27" → [zone,'8.27']
  EC.splitZ = (s, z) => { const m = /^(ec\d):(.+)$/.exec(String(s)); return m ? [m[1], m[2]] : [z || EC.curZone || 'ec2', String(s)]; };

  // LaTeX rendering of a formula (KaTeX), with a button that reveals the original image
  const texCache = new Map();
  EC.texHTML = function (e) {
    const t = e.tex || (window.EC_TEX && window.EC_TEX[e.n]);
    if (!t || !window.katex) return null;
    if (!texCache.has(e)) { let h = null; try { h = katex.renderToString(t, { displayMode: true, throwOnError: false, strict: 'ignore', output: 'html' }); } catch (err) { h = null; } texCache.set(e, h); }
    return texCache.get(e);
  };
  EC.eqHTML = function (e, imgStyle, big) {
    const tx = EC.texHTML(e), img = `<div class="paper${big ? ' big' : ''}"><img loading="lazy" src="${EC.imgSrc(e.img)}" alt="Formula ${e.n}"${imgStyle ? ` style="${imgStyle}"` : ''}></div>`;
    if (!tx) return img;
    return `<div class="eqx"><div class="eqtex">${tx}</div><button class="eq-img-btn" data-eqimg title="Show the formula as printed in the standard">🖼 Original</button><div class="eq-orig" hidden>${img}</div></div>`;
  };

  // block image for learning pages: {{eq:8.27}} {{fig:8.2}} {{tab:9.3}} {{ec8:eq:5.15}}
  EC.block = function (kind, n, compact, z) {
    z = z || EC.curZone || 'ec2';
    const e = EC.find(kind, n, z);
    if (!e) return `<div class="miss">${KIND[kind]} ${esc(n)} not found</div>`;
    const src = kind === 'eq' ? e.img : (e.imgs && e.imgs[0] && e.imgs[0].src);
    const w = kind === 'eq' ? Math.min(e.w * 0.75, 640) : null;
    const pre = z !== (EC.curZone || 'ec2') ? EC.CODES[z].short + ' ' : '';
    const cap = kind === 'eq' ? `${pre}Formula ${EC.eqLabel(e.n)} · ${e.cl} ${esc(e.ct || '')}` : `${pre}${EC.itemLabel(kind, e.n)} — ${esc(e.t || '')} · ${e.cl}`;
    return `<figure class="blk blk-${kind}${compact ? ' compact' : ''}" data-ref="${z}:${kind}:${n}">
      ${kind === 'eq' ? EC.eqHTML(e, `width:${w}px`) : `<div class="paper"><img loading="lazy" src="${EC.imgSrc(src)}" alt="${KIND[kind]} ${e.n}"></div>`}
      <figcaption>${cap}</figcaption></figure>`;
  };
  EC.expand = html => String(html).replace(/\{\{(?:(ec\d):)?(eq|fig|tab):([^}]+)\}\}/g, (m, z, k, n) => EC.block(k, n.trim(), false, z))
                                   .replace(/\[\[(?:(ec\d):)?(eq|fig|tab):([^\]]+)\]\]/g, (m, z, k, n) => EC.ref(k, n.trim(), null, z));

  /* ---------------- modal viewer for references ---------------- */
  EC.showRef = function (kind, n, z) {
    z = z || EC.curZone || 'ec2';
    const e = EC.find(kind, n, z);
    if (!e) return;
    const list = EC.DB(z)[kind];
    const idx = list.indexOf(e);
    const imgs = kind === 'eq' ? [{ src: e.img }] : (e.imgs || []);
    const m = $('#modal');
    m.innerHTML = `<div class="modal-card" role="dialog">
      <div class="modal-head">
        <div><div class="mk"><span class="zt zt-${z}">${EC.CODES[z].short}</span> ${EC.itemLabel(kind, e.n)}${e.ndp ? ' <span class="ndp">NDP</span>' : ''}${e.il ? ' <span class="ndp il">IL</span>' : ''}</div>
        <div class="mt">${esc(e.t || e.ct || '')}</div>
        <div class="mm">Clause ${e.cl}${e.pa ? '(' + e.pa + ')' : ''} · ${esc(e.ct || '')}${e.p ? ' · p. ' + e.p : ''}</div></div>
        <button class="x" data-close>✕</button></div>
      ${e.lead ? `<p class="lead">${esc(e.lead)}</p>` : ''}
      <div class="modal-imgs">${kind === 'eq' ? EC.eqHTML(e, '', true) : imgs.map(i => `<div class="paper"><img src="${EC.imgSrc(i.src)}"></div>`).join('')}</div>
      <div class="modal-std"></div>
      <div class="modal-nav">
        <button class="btn" data-go="${idx - 1}" ${idx <= 0 ? 'disabled' : ''}>‹ Prev</button>
        <span class="muted">${idx + 1} / ${list.length}</span>
        <button class="btn" data-go="${idx + 1}" ${idx >= list.length - 1 ? 'disabled' : ''}>Next ›</button>
      </div></div>`;
    m.hidden = false;
    const sp = EC.stdPage && EC.stdPage(e, z, kind);
    if (sp) EC.pdfSlots().then(s => { const h = s.has(sp.slot) && EC.stdHref(z, sp.slot, sp.page); const box = $('.modal-std', m); if (h && box) box.innerHTML = `<a class="btn sm" href="${h}">📄 Show in the standard (p. ${sp.page})</a>`; });
    m.onclick = ev => {
      if (ev.target.closest('.modal-std a')) { m.hidden = true; return; }
      if (ev.target === m || ev.target.closest('[data-close]')) { m.hidden = true; return; }
      const g = ev.target.closest('[data-go]');
      if (g) { const t = list[+g.dataset.go]; if (t) EC.showRef(kind, t.n, z); }
    };
  };
  EC.parseRef = s => { const p = String(s).split(':'); return p.length >= 3 && EC.CODES[p[0]] ? [p[1], p.slice(2).join(':'), p[0]] : [p[0], p.slice(1).join(':'), null]; };
  document.addEventListener('click', ev => {
    const ib = ev.target.closest('[data-eqimg]');
    if (ib) { ev.stopPropagation(); const o = ib.nextElementSibling; o.hidden = !o.hidden; ib.textContent = o.hidden ? '🖼 Original' : '✕ Hide original'; ib.classList.toggle('on', !o.hidden); return; }
    const r = ev.target.closest('[data-ref]');
    if (r && !r.closest('.modal-card')) { const [k, n, z] = EC.parseRef(r.dataset.ref); EC.showRef(k, n, z); }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') $('#modal').hidden = true; });

  /* ---------------- parameter controls ---------------- */
  const decimals = st => { const s = String(st); return s.includes('.') ? s.split('.')[1].length : 0; };
  const snap = (v, p) => { const d = decimals(p.step); v = Math.round(v / p.step) * p.step; v = EC.clamp(v, p.min, p.max); return +v.toFixed(d); };

  function numControl(p, state, onChange) {
    const el = document.createElement('div');
    el.className = 'prm';
    el.innerHTML = `<div class="prm-top"><span class="lab">${EC.T(p.label)}</span>${p.sym ? `<span class="sym">${p.sym}</span>` : ''}${p.ref ? EC.expand(p.ref) : ''}</div>
      <div class="prm-ctl">
        <button class="pm" data-d="-1" aria-label="decrease">−</button>
        <div class="val" title="Drag left/right, tap to type"><span class="num"></span><span class="unit">${p.unit || ''}</span><span class="grip">⇆</span></div>
        <button class="pm" data-d="1" aria-label="increase">+</button>
      </div>
      <input type="range" min="${p.min}" max="${p.max}" step="${p.step}">
      ${p.help ? `<div class="help">${p.help}</div>` : ''}`;
    const num = $('.num', el), range = $('input', el), val = $('.val', el);
    const show = () => { num.textContent = (+state[p.k]).toFixed(decimals(p.step)); range.value = state[p.k]; };
    const set = v => { v = snap(v, p); if (v !== state[p.k]) { state[p.k] = v; show(); onChange(p.k); } };
    show();
    el._refresh = show;
    range.addEventListener('input', () => set(+range.value));
    // press-and-hold steppers with acceleration
    $$('.pm', el).forEach(b => {
      let t1, t2, n = 0;
      const stop = () => { clearTimeout(t1); clearInterval(t2); n = 0; b.classList.remove('held'); };
      b.addEventListener('pointerdown', ev => {
        ev.preventDefault(); b.classList.add('held');
        const d = +b.dataset.d; set(state[p.k] + d * p.step);
        t1 = setTimeout(() => { t2 = setInterval(() => { n++; const mult = n > 30 ? 10 : n > 12 ? 4 : 1; set(state[p.k] + d * p.step * mult); }, 70); }, 380);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(e => b.addEventListener(e, stop));
    });
    // drag-to-scrub on the value
    let sx = null, v0 = 0, moved = false;
    val.addEventListener('pointerdown', ev => { sx = ev.clientX; v0 = state[p.k]; moved = false; val.setPointerCapture(ev.pointerId); val.classList.add('scrub'); });
    val.addEventListener('pointermove', ev => {
      if (sx == null) return;
      const dx = ev.clientX - sx;
      if (Math.abs(dx) > 4) moved = true;
      if (!moved) return;
      const px = p.px || 7; // pixels per step
      const steps = Math.sign(dx) * Math.pow(Math.abs(dx) / px, 1.25);
      set(v0 + Math.round(steps) * p.step);
    });
    const end = ev => {
      if (sx == null) return; sx = null; val.classList.remove('scrub');
      if (!moved) edit();
    };
    val.addEventListener('pointerup', end); val.addEventListener('pointercancel', () => { sx = null; val.classList.remove('scrub'); });
    val.addEventListener('wheel', ev => { ev.preventDefault(); set(state[p.k] - Math.sign(ev.deltaY) * p.step); }, { passive: false });
    function edit() {
      const inp = document.createElement('input');
      inp.type = 'number'; inp.inputMode = 'decimal'; inp.step = 'any'; inp.value = state[p.k]; inp.className = 'edit';
      num.replaceWith(inp); inp.focus(); inp.select();
      const done = () => { const v = parseFloat(inp.value); inp.replaceWith(num); if (isFinite(v)) set(v); else show(); };
      inp.addEventListener('blur', done); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); });
    }
    return el;
  }

  function selControl(p, state, onChange) {
    const el = document.createElement('div');
    el.className = 'prm sel';
    const opts = p.options.map(o => (typeof o === 'object' ? o : { v: o, t: String(o) }));
    const chips = opts.length <= (p.chipsMax || 5);
    el.innerHTML = `<div class="prm-top"><span class="lab">${EC.T(p.label)}</span>${p.sym ? `<span class="sym">${p.sym}</span>` : ''}${p.ref ? EC.expand(p.ref) : ''}</div>
      ${chips ? `<div class="seg">${opts.map(o => `<button data-v="${esc(o.v)}">${EC.T(o.t)}</button>`).join('')}</div>`
              : `<div class="prm-ctl"><button class="pm" data-d="-1">‹</button><select>${opts.map(o => `<option value="${esc(o.v)}">${EC.T(o.t)}</option>`).join('')}</select><button class="pm" data-d="1">›</button></div>`}
      ${p.help ? `<div class="help">${p.help}</div>` : ''}`;
    const vals = opts.map(o => String(o.v));
    const cast = v => (typeof opts[0].v === 'number' ? +v : v);
    const show = () => {
      if (chips) $$('.seg button', el).forEach(b => b.classList.toggle('on', b.dataset.v === String(state[p.k])));
      else $('select', el).value = String(state[p.k]);
    };
    const set = v => { v = cast(v); if (v !== state[p.k]) { state[p.k] = v; show(); onChange(p.k); } };
    if (chips) $$('.seg button', el).forEach(b => b.addEventListener('click', () => set(b.dataset.v)));
    else {
      $('select', el).addEventListener('change', e => set(e.target.value));
      $$('.pm', el).forEach(b => b.addEventListener('click', () => {
        const i = vals.indexOf(String(state[p.k])) + +b.dataset.d;
        if (i >= 0 && i < vals.length) set(vals[i]);
      }));
    }
    show(); el._refresh = show;
    return el;
  }

  /* searchable list control (e.g. Israeli settlements). state value = index into p.list() */
  function searchControl(p, state, onChange) {
    const el = document.createElement('div');
    el.className = 'prm sel';
    el.innerHTML = `<div class="prm-top"><span class="lab">${EC.T(p.label)}</span>${p.ref ? EC.expand(p.ref) : ''}</div>
      <div class="site-pick"><input type="search" dir="auto" autocomplete="off"><div class="site-list" hidden></div></div>
      <div class="help"></div>`;
    const inp = $('input', el), lst = $('.site-list', el), help = $('.help', el);
    const L = () => p.list();
    const show = () => { const r = L()[state[p.k]]; inp.value = r ? r[0] : ''; help.innerHTML = r && p.info ? p.info(r) : ''; };
    const norm = s => String(s).replace(/[\s\-'"׳״()]/g, '');
    inp.addEventListener('input', () => {
      const q = norm(inp.value); if (!q) { lst.hidden = true; return; }
      const hits = []; L().forEach((r, i) => { if (hits.length < 40 && norm(r[0]).includes(q)) hits.push(i); });
      lst.innerHTML = hits.map(i => `<button data-i="${i}"><span>${esc(L()[i][0])}</span>${p.info ? `<small>${p.info(L()[i], true)}</small>` : ''}</button>`).join('') || '<div class="muted small" style="padding:8px">—</div>';
      lst.hidden = false;
    });
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('blur', () => setTimeout(() => { lst.hidden = true; show(); }, 200));
    lst.addEventListener('mousedown', e => e.preventDefault());
    lst.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (!b) return; state[p.k] = +b.dataset.i; lst.hidden = true; inp.blur(); show(); onChange(p.k); });
    show(); el._refresh = show;
    return el;
  }

  /* ---------------- calculator page ---------------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('ec2app:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('ec2app:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  EC.store = store;

  const defaults = m => { const s = {}; m.params.forEach(p => { if (!p.section) s[p.k] = p.v; }); return s; };

  EC.renderCalc = function (root, m, tab, preset) {
    const mz = m.zone || 'ec2';
    let state = Object.assign(defaults(m), store.get('state:' + m.id, {}));
    let fromEx = null, mission = null, mctl = null;
    if (preset && preset.mission && EC.missionById) { const ms = EC.missionById(preset.mission); if (ms && ms.calc === m.id) mission = ms; preset = null; }
    if (preset) {
      m.params.forEach(p => {
        if (p.section || !(p.k in preset)) return;
        const raw = preset[p.k];
        if (p.type === 'select') { const o = p.options.find(o => String(typeof o === 'object' ? o.v : o) === String(raw)); if (o) state[p.k] = typeof o === 'object' ? o.v : o; }
        else { const v = parseFloat(raw); if (isFinite(v)) state[p.k] = Math.min(p.max, Math.max(p.min, v)); }
      });
      store.set('state:' + m.id, state);
      fromEx = preset.from && EC.exById ? EC.exById(preset.from) : null;
    }
    // drop unknown/invalid saved keys
    m.params.forEach(p => { if (p.section) return; if (p.type === 'select') { if (!p.options.some(o => String(typeof o === 'object' ? o.v : o) === String(state[p.k]))) state[p.k] = p.v; } else if (!isFinite(state[p.k])) state[p.k] = p.v; });
    let quiz = null; // {answers:{}, revealed:false}
    tab = tab || 'calc';
    root.innerHTML = `
      <div class="page-head">
        <div><div class="crumb"><a href="#/${mz}">${EC.CODES[mz].short}</a> · ${EC.T(m.group)}</div><h1>${EC.T(m.title)}</h1><p class="sub">${EC.T(m.desc || '')}</p></div>
        <div class="tabs">
          <button data-tab="calc">Calculate</button>
          <button data-tab="learn">Learn the method</button>
        </div>
      </div>
      ${fromEx ? `<div class="from-ex">📘 Loaded from worked example <a href="#/ex/${encodeURIComponent(fromEx.id)}">${esc(fromEx.n)} — ${fromEx.title}</a>. The book uses EN 1992-1-1:2004; here the same case is recomputed with EN 1992-1-1:2023. Some inputs are approximated where the two codes need different data.</div>` : ''}
      <div class="calc-wrap" data-pane="calc">
        <aside class="params">
          <div class="params-head"><b>Inputs</b>
            <div class="row-btns"><button class="btn sm" data-act="reset">Reset</button><button class="btn sm acc" data-act="quiz">🎯 Challenge</button></div>
          </div>
          <div class="hint">Drag a value ⇆ · hold ± · tap to type</div>
          <div class="plist"></div>
        </aside>
        <section class="out">
          <div class="quizbar" hidden></div>
          <div class="card fig"><div class="svgbox"></div></div>
          <div class="grid2">
            <div class="card"><h3>Key results</h3><div class="results"></div></div>
            <div class="card"><h3>Checks</h3><div class="checks"></div></div>
          </div>
          <div class="card notes-card" hidden><div class="notes"></div></div>
          <div class="card"><h3>Step-by-step <label class="tog"><input type="checkbox" class="showimg"> show formula images</label></h3><ol class="steps"></ol></div>
        </section>
      </div>
      <div class="learn" data-pane="learn" hidden></div>`;
    const plist = $('.plist', root);
    const controls = [];
    m.params.forEach(p => {
      if (p.section) { const h = document.createElement('div'); h.className = 'psec'; h.innerHTML = EC.T(p.section); plist.appendChild(h); return; }
      const c = p.type === 'select' ? selControl(p, state, changed) : p.type === 'search' ? searchControl(p, state, changed) : numControl(p, state, changed);
      c.dataset.k = p.k; controls.push(c); plist.appendChild(c);
    });
    const showImg = $('.showimg', root);
    showImg.checked = store.get('showimg', true);
    showImg.addEventListener('change', () => { store.set('showimg', showImg.checked); update(); });

    function visibility() {
      controls.forEach(c => { const p = m.params.find(q => q.k === c.dataset.k); c.hidden = p.when ? !p.when(state) : false; });
    }
    let raf = 0;
    function changed() { if (mctl) mctl.tie(); else store.set('state:' + m.id, state); if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); }

    function update() {
      visibility();
      let r;
      try { r = m.compute(Object.assign({}, state)); }
      catch (err) { console.error(err); r = { out: [], checks: [], steps: [{ h: 'Error', html: esc(err.message) }] }; }
      $('.svgbox', root).innerHTML = r.svg || '';
      const hide = quiz && !quiz.revealed;
      $('.results', root).innerHTML = (r.out || []).map(o => {
        const isQ = hide && o.q;
        return `<div class="res ${o.st || ''} ${o.big ? 'big' : ''}">
          <span class="rl">${EC.T(o.l)}${o.ref ? ' ' + EC.expand(o.ref) : ''}</span>
          ${isQ ? `<span class="qa"><input inputmode="decimal" data-q="${esc(o.l)}" placeholder="your answer" value="${esc((quiz.answers[o.l]) || '')}"><span class="u">${o.u || ''}</span><span class="qmark"></span></span>`
                : `<span class="rv">${typeof o.v === 'number' ? EC.f(o.v, o.dp) : o.v}<span class="u">${o.u || ''}</span></span>`}
        </div>`;
      }).join('');
      $$('.results input[data-q]', root).forEach(inp => inp.addEventListener('input', () => { quiz.answers[inp.dataset.q] = inp.value; }));
      $('.checks', root).innerHTML = (r.checks || []).map(c => {
        if (hide) return `<div class="chk"><div class="chk-l">${EC.T(c.l)}</div><div class="bar"><i style="width:0"></i></div><div class="chk-v">?</div></div>`;
        const u = c.u; const ok = c.ok != null ? c.ok : u <= 1.0001;
        const pct = Math.min(100, Math.max(0, (u || 0) * 100));
        return `<div class="chk ${ok ? 'ok' : 'bad'}"><div class="chk-l">${EC.T(c.l)}${c.ref ? ' ' + EC.expand(c.ref) : ''}</div>
          <div class="bar"><i style="width:${pct}%"></i>${u != null ? '<b class="one"></b>' : ''}</div>
          <div class="chk-v">${EC.T(c.txt) || (u != null ? 'η = ' + EC.f(u, 2) : '')} ${ok ? '✓' : '✗'}</div></div>`;
      }).join('') || '<p class="muted">—</p>';
      const nc = $('.notes-card', root);
      nc.hidden = !(r.notes && r.notes.length);
      $('.notes', root).innerHTML = (r.notes || []).map(n => `<p>${EC.expand(EC.T(n))}</p>`).join('');
      const si = showImg.checked;
      $('.steps', root).innerHTML = hide ? '<li class="muted">Steps hidden during the challenge — solve it by hand, enter your answers above, then press <b>Check</b> or <b>Reveal</b>.</li>'
        : (r.steps || []).map(s => {
          const eqs = s.eq ? [].concat(s.eq).map(x => EC.splitZ(x, mz)) : [];
          return `<li><div class="st-h">${EC.T(s.h)}${eqs.length ? ' <span class="eqs">' + eqs.map(([z, n]) => EC.eq(n, z)).join(' ') + '</span>' : ''}${s.refs ? ' ' + EC.expand(s.refs) : ''}</div>
            ${si && eqs.length ? `<div class="st-imgs">${eqs.map(([z, n]) => { const e = EC.find('eq', n, z); return e ? `<div class="mini" data-ref="${z}:eq:${n}">${EC.eqHTML(e, `width:${Math.min(e.w * 0.6, 520)}px`)}</div>` : ''; }).join('')}</div>` : ''}
            <div class="st-b">${EC.expand(EC.T(s.html || ''))}</div></li>`;
        }).join('');
      root._last = r;
      if (mctl) mctl.onUpdate(r);
    }

    // quiz / challenge mode
    const qb = $('.quizbar', root);
    function startQuiz() {
      m.params.forEach(p => {
        if (p.section || p.fixed) return;
        if (p.type === 'select') { if (p.quiz !== false) { const o = p.options; const pick = o[Math.floor(Math.random() * o.length)]; state[p.k] = typeof pick === 'object' ? pick.v : pick; } return; }
        const [a, b] = p.quiz || [p.min, p.max];
        state[p.k] = snap(a + Math.random() * (b - a), p);
      });
      if (m.quizFix) m.quizFix(state);
      controls.forEach(c => c._refresh());
      quiz = { answers: {}, revealed: false };
      qb.hidden = false;
      qb.innerHTML = `<b>🎯 Challenge</b> — new random case. Work out the highlighted results by hand (use the Learn tab), type them in, then check.
        <span class="row-btns"><button class="btn sm acc" data-q="check">Check</button><button class="btn sm" data-q="reveal">Reveal</button><button class="btn sm" data-q="new">New case</button><button class="btn sm" data-q="exit">Exit</button></span><div class="qres"></div>`;
      update();
      if (window.innerWidth < 1000) qb.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    qb.addEventListener('click', ev => {
      const b = ev.target.closest('[data-q]'); if (!b) return;
      const a = b.dataset.q;
      if (a === 'new') startQuiz();
      if (a === 'exit') { quiz = null; qb.hidden = true; update(); }
      if (a === 'reveal') { quiz.revealed = true; update(); }
      if (a === 'check') {
        const r = root._last; let good = 0, tot = 0;
        (r.out || []).filter(o => o.q && typeof o.v === 'number').forEach(o => {
          tot++;
          const inp = $(`.results input[data-q="${CSS.escape(o.l)}"]`, root);
          const ans = parseFloat(String(quiz.answers[o.l] || '').replace(',', '.'));
          const tol = o.tol || 0.03;
          const ok = isFinite(ans) && Math.abs(ans - o.v) <= Math.max(tol * Math.abs(o.v), Math.pow(10, -(o.dp || 2)));
          if (ok) good++;
          if (inp) { const mk = inp.parentElement.querySelector('.qmark'); mk.textContent = ok ? '✓' : '✗ ' + EC.f(o.v, o.dp); mk.className = 'qmark ' + (ok ? 'good' : 'bad'); }
        });
        $('.qres', qb).innerHTML = `Score: <b>${good} / ${tot}</b> ${good === tot ? '— excellent! 🎉' : '(tolerance ±3%)'}`;
        const st = store.get('quizstats', {}); st[m.id] = st[m.id] || { tries: 0, good: 0, tot: 0 }; st[m.id].tries++; st[m.id].good += good; st[m.id].tot += tot; store.set('quizstats', st);
      }
    });
    $('.params', root).addEventListener('click', ev => {
      const b = ev.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'reset') { state = Object.assign(state, defaults(m)); controls.forEach(c => c._refresh()); quiz = null; qb.hidden = true; changed(); }
      if (b.dataset.act === 'quiz') startQuiz();
    });

    // tabs
    const learn = $('.learn', root);
    const setTab = t => {
      $$('.tabs button', root).forEach(b => b.classList.toggle('on', b.dataset.tab === t));
      $('[data-pane=calc]', root).hidden = t !== 'calc';
      learn.hidden = t !== 'learn';
      if (t === 'learn' && !learn.innerHTML) learn.innerHTML = `<article class="prose">${EC.expand((EC.isHe && EC.isHe() && EC.HE.learn[m.id]) || m.learn || '<p>No notes.</p>')}</article>`;
    };
    $$('.tabs button', root).forEach(b => b.addEventListener('click', () => { setTab(b.dataset.tab); history.replaceState(null, '', '#/calc/' + m.id + (b.dataset.tab === 'learn' ? '/learn' : '')); }));
    setTab(tab);
    if (mission) mctl = EC.missionStart({ root, m, state, controls, plist, qb, recompute: update }, mission);
    update();
  };

  /* ---------------- SVG helpers ---------------- */
  // allow <sub>/<sup> and <tspan class="sub"> inside SVG text
  EC.svgFix = s => String(s)
    .replace(/<sub>|<tspan class="sub">/g, '<tspan baseline-shift="sub" font-size="75%">').replace(/<\/sub>/g, '</tspan>')
    .replace(/<sup>/g, '<tspan baseline-shift="super" font-size="75%">').replace(/<\/sup>/g, '</tspan>');
  EC.svg = {
    wrap: (w, h, body, cls) => EC.svgFix(`<svg class="dg ${cls || ''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${body}</svg>`),
    t: (x, y, s, o) => `<text x="${x}" y="${y}" ${o || ''}>${s}</text>`,
    line: (x1, y1, x2, y2, c) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${c || 'ln'}"/>`,
    dimH: (x1, x2, y, label) => `<g class="dim"><line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/><line x1="${x1}" y1="${y - 5}" x2="${x1}" y2="${y + 5}"/><line x1="${x2}" y1="${y - 5}" x2="${x2}" y2="${y + 5}"/><text x="${(x1 + x2) / 2}" y="${y - 6}" text-anchor="middle">${label}</text></g>`,
    dimV: (x, y1, y2, label, left) => `<g class="dim"><line x1="${x}" y1="${y1}" x2="${x}" y2="${y2}"/><line x1="${x - 5}" y1="${y1}" x2="${x + 5}" y2="${y1}"/><line x1="${x - 5}" y1="${y2}" x2="${x + 5}" y2="${y2}"/><text x="${left ? x - 8 : x + 8}" y="${(y1 + y2) / 2 + 4}" text-anchor="${left ? 'end' : 'start'}">${label}</text></g>`,
    bar: (x, y, r, cls) => `<circle cx="${x}" cy="${y}" r="${Math.max(r, 2.2)}" class="${cls || 'rb'}"/>`
  };

  /* Standard cross-section + strain + stress drawing for bending modules.
     o: {b,h,bw,hf, layers:[{y,n,phi}], x, xsb, eps:[{y,e}], title} */
  EC.drawBending = function (o) {
    const S = EC.svg, W = 560, H = 300, pad = 34;
    const hh = H - 2 * pad, sc = Math.min(hh / o.h, 200 / Math.max(o.b, 1));
    const bw = o.bw || o.b, ox = 30 + (200 - o.b * sc) / 2 + 10, oy = pad;
    let g = '';
    // concrete outline (T or rect)
    if (o.hf && o.bw && o.bw < o.b) {
      const fx = ox, wx = ox + (o.b - bw) / 2 * sc;
      g += `<path class="conc" d="M${fx},${oy} h${o.b * sc} v${o.hf * sc} h${-(o.b - bw) / 2 * sc} V${oy + o.h * sc} h${-bw * sc} V${oy + o.hf * sc} h${-(o.b - bw) / 2 * sc} Z"/>`;
    } else g += `<rect class="conc" x="${ox}" y="${oy}" width="${o.b * sc}" height="${o.h * sc}"/>`;
    // compression block hatch
    if (o.xsb != null) {
      const bb = o.hf && o.xsb > o.hf ? null : o.b;
      if (bb) g += `<rect class="cz" x="${ox}" y="${oy}" width="${o.b * sc}" height="${Math.min(o.xsb, o.h) * sc}"/>`;
      else { g += `<rect class="cz" x="${ox}" y="${oy}" width="${o.b * sc}" height="${o.hf * sc}"/><rect class="cz" x="${ox + (o.b - bw) / 2 * sc}" y="${oy + o.hf * sc}" width="${bw * sc}" height="${(Math.min(o.xsb, o.h) - o.hf) * sc}"/>`; }
    }
    // bars
    (o.layers || []).forEach(L => {
      const n = Math.max(1, L.n), wid = (L.w || bw) - 2 * (L.edge || 40);
      const x0 = ox + ((o.b - (L.w || bw)) / 2 + (L.edge || 40)) * sc;
      for (let i = 0; i < n; i++) { const xx = n === 1 ? x0 + wid * sc / 2 : x0 + i * wid * sc / (n - 1); g += S.bar(xx, oy + L.y * sc, L.phi / 2 * sc, L.cls); }
    });
    // NA
    if (o.x != null && o.x < o.h) g += `<line class="na" x1="${ox - 12}" y1="${oy + o.x * sc}" x2="${ox + o.b * sc + 12}" y2="${oy + o.x * sc}"/>` + S.t(ox + o.b * sc + 14, oy + o.x * sc + 4, 'NA', 'class="sm"');
    g += S.dimH(ox, ox + o.b * sc, oy - 10, 'b = ' + Math.round(o.b));
    g += S.dimV(ox - 14, oy, oy + o.h * sc, 'h = ' + Math.round(o.h), true);
    // strain diagram
    if (o.strain) {
      const sx = 330, sw = 90, es = o.strain;
      const mx = Math.max(Math.abs(es.top), Math.abs(es.bot), 0.001);
      const k = sw / 2 / mx, cx = sx + sw / 2;
      g += S.line(cx, oy, cx, oy + o.h * sc, 'ax');
      g += `<polygon class="strain" points="${cx},${oy} ${cx + es.top * k},${oy} ${cx + es.bot * k},${oy + o.h * sc} ${cx},${oy + o.h * sc}"/>`;
      g += S.t(cx + es.top * k, oy - 4, (es.top * 1000).toFixed(2) + '‰', 'text-anchor="middle" class="sm"');
      (es.marks || []).forEach(mk => { g += `<circle cx="${cx + mk.e * k}" cy="${oy + mk.y * sc}" r="3" class="mk"/>` + S.t(cx + mk.e * k + (mk.e < 0 ? -6 : 6), oy + mk.y * sc + 4, (mk.e * 1000).toFixed(2) + '‰', `class="sm" text-anchor="${mk.e < 0 ? 'end' : 'start'}"`); });
      g += S.t(cx, H - 6, 'strain ε', 'text-anchor="middle" class="cap"');
    }
    // stress / forces
    if (o.forces) {
      const fx = 470, fo = o.forces;
      if (fo.Fc) { const yy = oy + fo.yc * sc; g += `<rect class="cz" x="${fx}" y="${oy}" width="40" height="${Math.min(o.xsb || 0, o.h) * sc}"/>` + `<line class="arrow c" x1="${fx + 80}" y1="${yy}" x2="${fx + 44}" y2="${yy}" marker-end="url(#ah)"/>` + S.t(fx + 82, yy + 4, 'F<tspan class="sub">c</tspan> ' + Math.round(fo.Fc / 1000) + ' kN', 'class="sm"'); }
      (fo.T || []).forEach(t => { const yy = oy + t.y * sc; g += `<line class="arrow ${t.F < 0 ? 't' : 'c'}" x1="${t.F < 0 ? fx + 4 : fx + 80}" y1="${yy}" x2="${t.F < 0 ? fx + 40 : fx + 44}" y2="${yy}" marker-end="url(#ah)"/>` + S.t(fx + 82, yy + 4, Math.round(Math.abs(t.F) / 1000) + ' kN', 'class="sm"'); });
      g += S.t(fx + 40, H - 6, 'forces', 'text-anchor="middle" class="cap"');
    }
    const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="ahd"/></marker></defs>`;
    return S.wrap(W + 70, H, defs + g);
  };
})(window.EC);

/* shrink LaTeX formulas that are wider than their box (down to 60 %), then allow horizontal scroll */
(function () {
  let pending = false;
  function fit() {
    pending = false;
    document.querySelectorAll('.eqtex').forEach(el => {
      if (!el.offsetParent) return;
      const k = el.querySelector('.katex-display') || el.firstElementChild; if (!k) return;
      k.style.fontSize = '';
      const avail = el.clientWidth - 8, need = k.scrollWidth;
      if (need > avail && avail > 50) k.style.fontSize = Math.max(0.6, avail / need) * 100 + '%';
    });
  }
  const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(fit); } };
  new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('resize', schedule);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
})();
