/* Study pages: hub, code zones, library (formulas / figures / tables), reading, flashcards, Hebrew guide */
(function (EC) {
  'use strict';
  const $ = EC.$, $$ = EC.$$, esc = EC.esc;
  const KIND = { eq: 'Formulas', fig: 'Figures', tab: 'Tables' };
  const key = (base, z) => z === 'ec2' ? base : base + ':' + z;   // EC2 keeps its old progress keys

  const chapterName = (k, z) => { const c = EC.DB(z).chapters.find(x => x.k === k); return c ? c.t.replace(/^\d+\s+/, '').replace(/^— /, '') : k; };
  const mods = z => EC.modules.filter(m => (m.zone || 'ec2') === z);
  const mastered = z => { const b = EC.store.get(key('leitner', z), {}); return Object.values(b).filter(v => v >= 4).length; };
  const readList = z => z === 'ec2' ? mods('ec2').filter(m => m.learn) : ((EC.READ && EC.READ[z]) || []);

  function codeHead(z, sub) {
    const c = EC.CODES[z];
    return `<div class="zone-head zh-${z}"><div class="zh-num">EN ${c.num}</div><div><h1>${c.name}</h1><div class="zh-full">${c.full}${sub ? ' · ' + sub : ''}</div></div></div>`;
  }

  /* ---------------- Hub (all codes) ---------------- */
  EC.pageHub = function (root) {
    const last = EC.store.get('lastcalc', null), lm = last && EC.mod(last);
    const card = z => {
      const c = EC.CODES[z], db = EC.DB(z), n = mods(z).length;
      return `<a class="code-card cc-${z}" href="#/${z}">
        <div class="cc-top"><span class="cc-ico">${c.ico}</span><span class="cc-num">EN ${c.num}</span>${z !== 'ec2' ? '<span class="il-tag">🇮🇱 SI</span>' : ''}</div>
        <div class="cc-name">${c.name}</div>
        <div class="cc-stats"><span><b>${n}</b> tools</span><span><b>${db.eq.length}</b> formulas</span><span><b>${db.fig.length + db.tab.length}</b> fig/tab</span><span><b>${readList(z).length}</b> reads</span></div>
        <div class="cc-prog"><i style="width:${Math.min(100, 100 * mastered(z) / Math.max(1, db.eq.length))}%"></i></div></a>`;
    };
    root.innerHTML = `
      <section class="hub-hero"><h1>Reinforced concrete · Eurocodes</h1><p>Pick a code.</p></section>
      <div class="hub-grid">
        <div class="hub-small">${card('ec0')}${card('ec1')}</div>
        <div class="hub-big">${card('ec2')}${card('ec8')}</div>
      </div>
      ${lm ? `<a class="resume" href="#/calc/${lm.id}">↻ Continue: <b>${EC.short(lm)}</b> <span class="zt zt-${lm.zone || 'ec2'}">${EC.CODES[lm.zone || 'ec2'].short}</span></a>` : ''}
      <details class="card offline"><summary>Offline use</summary><p id="offline-status" class="muted">Checking…</p>
        <div class="row-btns"><button class="btn" id="dl-all">Download everything (~61 MB)</button></div>
        <p class="muted small">iPad: Safari → Share → <b>Add to Home Screen</b>.</p></details>`;
    EC.offlineUI && EC.offlineUI();
  };

  /* ---------------- Zone home ---------------- */
  EC.pageZone = function (root, z) {
    const db = EC.DB(z), ms = mods(z);
    const groups = [];
    ms.forEach(m => { let g = groups.find(x => x.name === m.group); if (!g) groups.push(g = { name: m.group, mods: [] }); g.mods.push(m); });
    const qs = EC.store.get('quizstats', {});
    const doors = [
      { ico: '📖', t: 'Read', h: `#/${z}/read`, n: readList(z).length + (z === 'ec2' ? ' + guide' : '') },
      { ico: '∑', t: 'Formulas', h: `#/${z}/library/eq`, n: db.eq.length },
      { ico: '◫', t: 'Figures', h: `#/${z}/library/fig`, n: db.fig.length },
      { ico: '▦', t: 'Tables', h: `#/${z}/library/tab`, n: db.tab.length },
      { ico: '🃏', t: 'Flashcards', h: `#/${z}/cards`, n: mastered(z) + ' ✓' },
      { ico: '🕹', t: 'Missions', h: `#/${z}/missions`, n: EC.missionCount ? EC.missionCount(z) : '' }
    ];
    if (z === 'ec2') doors.push({ ico: '📘', t: 'Worked examples', h: '#/examples', n: EC.EXAMPLES ? EC.EXAMPLES.length : '' }, { ico: 'א', t: 'מדריך', h: '#/guide', n: 'ch. 4–12' });
    if (z === 'ec8') doors.push({ ico: '📍', t: 'Site lookup', h: '#/calc/il-spectrum', n: (window.IL_SITES || []).length + ' places' });
    root.innerHTML = codeHead(z) + `
      <div class="doors">${doors.map(d => `<a class="door" href="${d.h}"><span class="d-ico">${d.ico}</span><b>${d.t}</b><em>${d.n}</em></a>`).join('')}</div>
      ${groups.map(g => `<section><h2 class="grp">${g.name}</h2><div class="tiles">${g.mods.map(m => {
        const st = qs[m.id]; return `<a class="tile" href="#/calc/${m.id}"><b>${EC.short(m)}</b>${st ? `<em>🎯 ${st.tries} · ${Math.round(100 * st.good / Math.max(1, st.tot))}%</em>` : ''}</a>`;
      }).join('')}</div></section>`).join('')}`;
  };
  // legacy name
  EC.pageHome = root => EC.pageZone(root, 'ec2');

  /* ---------------- Reading ---------------- */
  EC.pageRead = function (root, z, id) {
    const list = readList(z);
    const i = id ? list.findIndex(r => r.id === id) : -1;
    if (i < 0) {
      const notes = z === 'ec2'
        ? `<a class="read-item" href="#/guide"><span class="ri-n">א</span><b>מדריך בעברית — chapters 4–12</b><em>Hebrew guide</em></a>` + list.map((m, k) => `<a class="read-item" href="#/calc/${m.id}/learn"><span class="ri-n">${k + 1}</span><b>${EC.short(m)}</b><em>${m.group}</em></a>`).join('')
        : list.map((r, k) => `<a class="read-item" href="#/${z}/read/${r.id}"><span class="ri-n">${r.ico || k + 1}</span><b>${EC.rT(z, r, 'title')}</b><em>${r.min ? r.min + ' min' : ''}</em></a>`).join('');
      root.innerHTML = codeHead(z, 'Read') + `<div class="std-slot"></div><h2 class="grp">📝 Study notes</h2><div class="read-list">${notes}</div>`;
      if (EC.stdListHTML) EC.stdListHTML(z).then(h => { const sl = $('.std-slot', root); if (sl) sl.innerHTML = h; });
      return;
    }
    const r = list[i], prev = list[i - 1], next = list[i + 1];
    root.innerHTML = `<div class="crumb"><a href="#/${z}">${EC.CODES[z].short}</a> · <a href="#/${z}/read">Read</a></div>
      <article class="prose reading"><h1>${EC.rT(z, r, 'title')}</h1>${r.min ? `<p class="muted small">≈ ${r.min} min read</p>` : ''}${EC.expand(EC.rT(z, r, 'html'))}</article>
      <div class="read-nav">${prev ? `<a class="btn" href="#/${z}/read/${prev.id}">‹ ${EC.rT(z, prev, 'title')}</a>` : '<span></span>'}${next ? `<a class="btn acc" href="#/${z}/read/${next.id}">${EC.rT(z, next, 'title')} ›</a>` : ''}</div>`;
  };

  /* ---------------- Library ---------------- */
  EC.pageLibrary = function (root, kind, openN, z) {
    z = z || 'ec2';
    kind = KIND[kind] ? kind : 'eq';
    const db = EC.DB(z);
    const defCh = z === 'ec2' ? '8' : EC.CODES[z].core[0];
    const st = EC.store.get(key('libfilter', z), { ch: defCh, q: '' });
    const chs = db.chapters.map(c => c.k).filter(k => db[kind].some(e => e.ch === k));
    if (!chs.includes(st.ch) && st.ch !== 'all') st.ch = chs.includes(defCh) ? defCh : chs[0];
    if (openN) { const e = EC.find(kind, openN, z); if (e) st.ch = e.ch; }
    root.innerHTML = `
      <div class="page-head"><div><div class="crumb"><a href="#/${z}">${EC.CODES[z].short}</a> · Library</div><h1>${KIND[kind]} · EN ${EC.CODES[z].num}</h1></div>
        <div class="tabs">${Object.keys(KIND).map(k => `<a href="#/${z}/library/${k}" class="${k === kind ? 'on' : ''}">${KIND[k]} <span class="n">${db[k].length}</span></a>`).join('')}</div></div>
      <div class="lib-bar"><input type="search" placeholder="Search clause, title, symbols…" value="${esc(st.q)}">
        <div class="chips">${['all'].concat(chs).map(c => `<button data-ch="${c}" class="${c === st.ch ? 'on' : ''}${c === 'IL' ? ' il' : ''}" title="${c === 'all' ? 'All' : esc(chapterName(c, z))}">${c === 'all' ? 'All' : c === 'IL' ? '🇮🇱 IL' : c}</button>`).join('')}</div></div>
      <div class="ch-title"></div>
      <div class="lib-grid"></div>`;
    const grid = $('.lib-grid', root), inp = $('input', root);
    function render() {
      EC.store.set(key('libfilter', z), st);
      $$('.chips button', root).forEach(b => b.classList.toggle('on', b.dataset.ch === st.ch));
      $('.ch-title', root).textContent = st.ch === 'all' ? '' : (st.ch === 'IL' ? '' : 'Chapter ' + st.ch + ' — ') + chapterName(st.ch, z);
      const q = st.q.trim().toLowerCase();
      let items = db[kind].filter(e => (st.ch === 'all' || e.ch === st.ch));
      if (q) items = db[kind].filter(e => [e.n, e.cl, e.ct, e.t, e.lead, e.tx, e.tex].join(' ').toLowerCase().includes(q));
      const shown = items.slice(0, 250);
      grid.className = 'lib-grid ' + kind;
      grid.innerHTML = shown.map(e => {
        const src = kind === 'eq' ? e.img : e.imgs[0].src;
        return `<div class="lcard${e.il ? ' il' : ''}" data-ref="${z}:${kind}:${e.n}">
          <div class="lh"><b>${kind === 'eq' ? EC.eqLabel(e.n) : (kind === 'fig' ? 'Fig. ' : 'Tab. ') + String(e.n).replace(/^IL/, 'IL ')}</b>${e.ndp ? '<span class="ndp">NDP</span>' : ''}${e.il ? '<span class="ndp il">IL</span>' : ''}<span class="cl">${e.cl}</span></div>
          <div class="lt">${esc(e.t || e.ct || '')}</div>
          ${kind === 'eq' ? EC.eqHTML(e) : `<div class="paper"><img loading="lazy" src="${EC.imgSrc(src)}" alt=""></div>`}</div>`;
      }).join('') + (items.length > shown.length ? `<p class="muted">… ${items.length - shown.length} more — refine the search.</p>` : '') + (items.length ? '' : '<p class="muted">Nothing found.</p>');
    }
    $$('.chips button', root).forEach(b => b.addEventListener('click', () => { st.ch = b.dataset.ch; st.q = ''; inp.value = ''; render(); }));
    inp.addEventListener('input', () => { st.q = inp.value; render(); });
    render();
    if (openN) EC.showRef(kind, openN, z);
  };

  /* ---------------- Flashcards (Leitner), per code ---------------- */
  EC.pageCards = function (root, z) {
    z = z || 'ec2';
    const db = EC.DB(z), CORE = EC.CODES[z].core;
    const cfg = EC.store.get(key('cardcfg', z), { kinds: ['eq'], chs: CORE.slice(), mode: 'recall' });
    const boxes = EC.store.get(key('leitner', z), {});
    const allCh = db.chapters.map(c => c.k).filter(k => db.eq.some(e => e.ch === k) || db.fig.some(e => e.ch === k) || db.tab.some(e => e.ch === k));
    root.innerHTML = `
      <div class="page-head"><div><div class="crumb"><a href="#/${z}">${EC.CODES[z].short}</a> · Flashcards</div><h1>🃏 Flashcards · EN ${EC.CODES[z].num}</h1></div></div>
      <details class="card cfg"><summary>Deck · <span class="boxes"></span></summary>
        <div class="cfg-row"><b>Deck</b>${Object.keys(KIND).map(k => `<label class="pill"><input type="checkbox" data-kind="${k}" ${cfg.kinds.includes(k) ? 'checked' : ''}> ${KIND[k]}</label>`).join('')}</div>
        <div class="cfg-row"><b>Chapters</b><div class="chips">${allCh.map(c => `<button data-ch="${c}" class="${cfg.chs.includes(c) ? 'on' : ''}" title="${esc(chapterName(c, z))}">${c}</button>`).join('')}</div>
          <button class="btn sm" data-preset="core">Core</button><button class="btn sm" data-preset="all">All</button></div>
        <div class="cfg-row"><b>Mode</b>
          <label class="pill"><input type="radio" name="mode" value="recall" ${cfg.mode === 'recall' ? 'checked' : ''}> Recall: description → formula</label>
          <label class="pill"><input type="radio" name="mode" value="identify" ${cfg.mode === 'identify' ? 'checked' : ''}> Identify: picture → what & where</label></div>
        <button class="btn sm" data-reset>Reset progress</button>
      </details>
      <div class="fc-wrap"><div class="fc"></div></div>`;
    const deck = () => {
      const d = [];
      cfg.kinds.forEach(k => db[k].forEach(e => { if (cfg.chs.includes(e.ch)) d.push({ k, e, key: k + ':' + e.n }); }));
      return d;
    };
    let cur = null, shown = false, last = [];
    function boxesUI() {
      const d = deck(); const cnt = [0, 0, 0, 0, 0, 0];
      d.forEach(c => cnt[boxes[c.key] || 0]++);
      $('.boxes', root).innerHTML = `${d.length} cards · new ${cnt[0]} · ` + [1, 2, 3, 4, 5].map(i => `<span class="bx">${i}:${cnt[i]}</span>`).join(' ');
    }
    function pick() {
      const d = deck(); if (!d.length) return null;
      const w = d.map(c => { const b = boxes[c.key] || 0; return (last.includes(c.key) ? 0.01 : 1) * [3, 8, 4, 2, 1, 0.4][b]; });
      let r = Math.random() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < d.length; i++) { r -= w[i]; if (r <= 0) return d[i]; }
      return d[d.length - 1];
    }
    function show() {
      const fc = $('.fc', root);
      if (!cur) { fc.innerHTML = '<p class="muted">Select at least one deck and chapter.</p>'; return; }
      const e = cur.e, k = cur.k;
      const src = k === 'eq' ? e.img : e.imgs[0].src;
      const lab = EC.itemLabel(k, e.n);
      const desc = `<div class="fc-ctx"><div class="fc-cl">Clause ${e.cl}${e.pa ? '(' + e.pa + ')' : ''} — ${esc(e.ct || '')}</div>${k !== 'eq' ? `<div class="fc-t">${esc(e.t)}</div>` : ''}${e.lead ? `<p class="fc-lead">“${esc(e.lead)}”</p>` : ''}</div>`;
      const pic = k === 'eq' ? EC.eqHTML(e, '', true) : `<div class="paper big"><img src="${EC.imgSrc(src)}"></div>`;
      const box = boxes[cur.key] || 0;
      if (cfg.mode === 'recall') {
        fc.innerHTML = `<div class="fc-head">${lab} · box ${box || 'new'}</div>${desc}
          ${shown ? pic : `<div class="fc-q">${k === 'eq' ? 'Write it from memory, then reveal.' : 'Recall the content, then reveal.'}</div>`}`;
      } else {
        fc.innerHTML = `<div class="fc-head">${shown ? lab : 'What is this, and where in the code?'} · box ${box || 'new'}</div>${pic}${shown ? desc : ''}`;
      }
      fc.innerHTML += shown ? `<div class="fc-btns"><button class="btn bad" data-g="0">Again</button><button class="btn" data-g="1">Hard</button><button class="btn good" data-g="2">Good</button><button class="btn acc" data-g="3">Easy</button></div>`
                            : `<div class="fc-btns"><button class="btn acc big" data-show>Reveal</button></div>`;
    }
    function next() { cur = pick(); shown = false; if (cur) { last.push(cur.key); if (last.length > 6) last.shift(); } show(); boxesUI(); }
    const save = () => EC.store.set(key('cardcfg', z), cfg);
    root.addEventListener('click', ev => {
      const t = ev.target;
      if (t.closest('[data-show]')) { shown = true; show(); return; }
      const g = t.closest('[data-g]');
      if (g) { const b = boxes[cur.key] || 0, gr = +g.dataset.g; boxes[cur.key] = gr === 0 ? 1 : gr === 1 ? Math.max(1, b) : Math.min(5, b + gr - 1); EC.store.set(key('leitner', z), boxes); next(); return; }
      const ch = t.closest('.cfg [data-ch]');
      if (ch) { const c = ch.dataset.ch; cfg.chs = cfg.chs.includes(c) ? cfg.chs.filter(x => x !== c) : cfg.chs.concat(c); ch.classList.toggle('on'); save(); next(); return; }
      const pr = t.closest('[data-preset]');
      if (pr) { cfg.chs = pr.dataset.preset === 'core' ? CORE.slice() : allCh.slice(); $$('.cfg [data-ch]', root).forEach(b => b.classList.toggle('on', cfg.chs.includes(b.dataset.ch))); save(); next(); return; }
      if (t.closest('[data-reset]') && confirm('Reset flashcard progress for this code?')) { Object.keys(boxes).forEach(k => delete boxes[k]); EC.store.set(key('leitner', z), boxes); next(); }
    });
    root.addEventListener('change', ev => {
      const t = ev.target;
      if (t.dataset.kind) { cfg.kinds = $$('[data-kind]', root).filter(x => x.checked).map(x => x.dataset.kind); }
      if (t.name === 'mode') cfg.mode = t.value;
      save(); next();
    });
    next();
  };

  /* ---------------- Hebrew guide ---------------- */
  EC.pageGuide = function (root) {
    root.innerHTML = `<iframe class="guide" src="assets/hebrew-guide.html" title="Hebrew guide"></iframe>`;
  };
})(window.EC);
