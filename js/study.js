/* Study pages: home, library (formulas / figures / tables), flashcards, Hebrew guide */
(function (EC) {
  'use strict';
  const $ = EC.$, $$ = EC.$$, esc = EC.esc;
  const KIND = { eq: 'Formulas', fig: 'Figures', tab: 'Tables' };
  const CORE = ['5', '6', '7', '8', '9', '11', '12'];

  const chapterName = k => { const c = EC.DB().chapters.find(x => x.k === k); return c ? c.t.replace(/^\S+\s+/, '').replace(/^— /, '') : k; };

  /* ---------------- Home ---------------- */
  EC.pageHome = function (root) {
    const groups = [];
    EC.modules.forEach(m => { let g = groups.find(x => x.name === m.group); if (!g) groups.push(g = { name: m.group, mods: [] }); g.mods.push(m); });
    const qs = EC.store.get('quizstats', {});
    const boxes = EC.store.get('leitner', {});
    const known = Object.values(boxes).filter(b => b >= 4).length;
    const db = EC.DB();
    root.innerHTML = `
      <section class="hero">
        <h1>EN 1992-1-1:2023 — learn by doing</h1>
        <p>Interactive design of reinforced concrete elements to the second-generation Eurocode 2, linked to the actual formulas, figures and tables of the standard.
        Every calculator shows the step-by-step solution with the formula numbers — tap any <span class="chip chip-eq">(8.27)</span> to see the original.</p>
        <div class="stats">
          <div><b>${db.eq.length}</b><span>formulas</span></div><div><b>${db.fig.length}</b><span>figures</span></div><div><b>${db.tab.length}</b><span>tables</span></div>
          <div><b>${known}</b><span>cards mastered</span></div>
        </div>
        <div class="row-btns"><a class="btn acc" href="#/cards">▶ Flashcards</a><a class="btn" href="#/library/eq">Formula library</a><a class="btn" href="#/guide">מדריך בעברית</a></div>
      </section>
      <section class="card ex-home"><h3>🕹 Design missions</h3><p>${EC.MISSIONS ? EC.MISSIONS.length : ''} puzzles: drag the controls to find the shallowest beam, the thinnest slab without punching studs, the smallest footing… The diagrams react live and the app scores you against the true optimum.</p>
        <div class="row-btns"><a class="btn acc" href="#/missions">Play design missions</a></div></section>
      <section class="card ex-home"><h3>📘 Worked examples</h3><p>${EC.EXAMPLES ? EC.EXAMPLES.length : ''} examples from your two books (EC2 Worked Examples, and the JRC <i>Design of Concrete Buildings</i>), every page included. ${EC.EXAMPLES ? EC.EXAMPLES.filter(e => e.steps).length : ''} of them have a step-by-step trainer that checks your numbers, and each one links to the matching 2023 calculator.</p>
        <div class="row-btns"><a class="btn acc" href="#/examples">Open worked examples</a></div></section>
      <section class="howto card"><h3>How to study with this app</h3><ol>
        <li><b>Learn the method</b> tab of a calculator — the procedure with the code's formulas embedded in order.</li>
        <li><b>Calculate</b> — drag values left/right (or hold ±) and watch the section, strains and checks react. Turn on “show formula images” in the steps.</li>
        <li><b>🎯 Challenge</b> — random case, results hidden: solve by hand, type your answers, get scored (±3%).</li>
        <li><b>Flashcards</b> — spaced repetition over all formulas/figures/tables of the chapters you choose.</li></ol></section>
      ${groups.map(g => `<section><h2 class="grp">${g.name}</h2><div class="tiles">${g.mods.map(m => {
        const st = qs[m.id]; return `<a class="tile" href="#/calc/${m.id}"><b>${m.title}</b><span>${m.desc || ''}</span>${st ? `<em>challenges: ${st.tries}, score ${Math.round(100 * st.good / Math.max(1, st.tot))}%</em>` : ''}</a>`;
      }).join('')}</div></section>`).join('')}
      <section class="card offline"><h3>Offline use</h3><p id="offline-status" class="muted">Checking…</p>
        <div class="row-btns"><button class="btn" id="dl-all">Download everything for offline use (~43 MB)</button></div>
        <p class="muted small">On iPad: open the site in Safari → Share → <b>Add to Home Screen</b>. After the first full download everything works without internet.</p></section>`;
    EC.offlineUI && EC.offlineUI();
  };

  /* ---------------- Library ---------------- */
  EC.pageLibrary = function (root, kind, openN) {
    kind = KIND[kind] ? kind : 'eq';
    const db = EC.DB();
    const st = EC.store.get('libfilter', { ch: '8', q: '' });
    const chs = [...new Set(db[kind].map(e => e.ch))];
    if (!chs.includes(st.ch) && st.ch !== 'all') st.ch = chs.includes('8') ? '8' : chs[0];
    if (openN) { const e = EC.find(kind, openN); if (e) st.ch = e.ch; }
    root.innerHTML = `
      <div class="page-head"><div><div class="crumb">Library</div><h1>${KIND[kind]} of EN 1992-1-1</h1><p class="sub">Tap a card to enlarge. Use ‹ › in the viewer to walk through them in order.</p></div>
        <div class="tabs">${Object.keys(KIND).map(k => `<a href="#/library/${k}" class="${k === kind ? 'on' : ''}">${KIND[k]} <span class="n">${db[k].length}</span></a>`).join('')}</div></div>
      <div class="lib-bar"><input type="search" placeholder="Search clause, title, symbols…" value="${esc(st.q)}">
        <div class="chips">${['all'].concat(chs).map(c => `<button data-ch="${c}" class="${c === st.ch ? 'on' : ''}" title="${c === 'all' ? 'All' : esc(chapterName(c))}">${c === 'all' ? 'All' : c}</button>`).join('')}</div></div>
      <div class="ch-title"></div>
      <div class="lib-grid"></div>`;
    const grid = $('.lib-grid', root), inp = $('input', root);
    function render() {
      EC.store.set('libfilter', st);
      $$('.chips button', root).forEach(b => b.classList.toggle('on', b.dataset.ch === st.ch));
      $('.ch-title', root).textContent = st.ch === 'all' ? '' : 'Chapter ' + st.ch + ' — ' + chapterName(st.ch);
      const q = st.q.trim().toLowerCase();
      let items = db[kind].filter(e => (st.ch === 'all' || e.ch === st.ch));
      if (q) items = db[kind].filter(e => [e.n, e.cl, e.ct, e.t, e.lead, e.tx].join(' ').toLowerCase().includes(q));
      const shown = items.slice(0, 250);
      grid.className = 'lib-grid ' + kind;
      grid.innerHTML = shown.map(e => {
        const src = kind === 'eq' ? e.img : e.imgs[0].src;
        return `<div class="lcard" data-ref="${kind}:${e.n}">
          <div class="lh"><b>${kind === 'eq' ? '(' + e.n + ')' : (kind === 'fig' ? 'Fig. ' : 'Tab. ') + e.n}</b>${e.ndp ? '<span class="ndp">NDP</span>' : ''}<span class="cl">${e.cl}</span></div>
          <div class="lt">${esc(e.t || e.ct || '')}</div>
          ${kind === 'eq' ? EC.eqHTML(e) : `<div class="paper"><img loading="lazy" src="${EC.imgSrc(src)}" alt=""></div>`}</div>`;
      }).join('') + (items.length > shown.length ? `<p class="muted">… ${items.length - shown.length} more — refine the search.</p>` : '') + (items.length ? '' : '<p class="muted">Nothing found.</p>');
    }
    $$('.chips button', root).forEach(b => b.addEventListener('click', () => { st.ch = b.dataset.ch; st.q = ''; inp.value = ''; render(); }));
    inp.addEventListener('input', () => { st.q = inp.value; render(); });
    render();
    if (openN) EC.showRef(kind, openN);
  };

  /* ---------------- Flashcards (Leitner) ---------------- */
  EC.pageCards = function (root) {
    const db = EC.DB();
    const cfg = EC.store.get('cardcfg', { kinds: ['eq'], chs: CORE, mode: 'recall' });
    const boxes = EC.store.get('leitner', {});
    const allCh = db.chapters.map(c => c.k).filter(k => db.eq.some(e => e.ch === k) || db.fig.some(e => e.ch === k) || db.tab.some(e => e.ch === k));
    root.innerHTML = `
      <div class="page-head"><div><div class="crumb">Study</div><h1>Flashcards</h1><p class="sub">Spaced repetition (Leitner boxes 1–5). Cards you know move up and come back less often.</p></div></div>
      <div class="card cfg">
        <div class="cfg-row"><b>Deck</b>${Object.keys(KIND).map(k => `<label class="pill"><input type="checkbox" data-kind="${k}" ${cfg.kinds.includes(k) ? 'checked' : ''}> ${KIND[k]}</label>`).join('')}</div>
        <div class="cfg-row"><b>Chapters</b><div class="chips">${allCh.map(c => `<button data-ch="${c}" class="${cfg.chs.includes(c) ? 'on' : ''}" title="${esc(chapterName(c))}">${c}</button>`).join('')}</div>
          <button class="btn sm" data-preset="core">Core (5–12)</button><button class="btn sm" data-preset="uls">ULS only (8)</button></div>
        <div class="cfg-row"><b>Mode</b>
          <label class="pill"><input type="radio" name="mode" value="recall" ${cfg.mode === 'recall' ? 'checked' : ''}> Recall: description → write the formula</label>
          <label class="pill"><input type="radio" name="mode" value="identify" ${cfg.mode === 'identify' ? 'checked' : ''}> Identify: picture → what & where</label></div>
        <div class="boxes"></div>
      </div>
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
      $('.boxes', root).innerHTML = `<span>new <b>${cnt[0]}</b></span>` + [1, 2, 3, 4, 5].map(i => `<span>box ${i} <b>${cnt[i]}</b></span>`).join('') + `<span class="muted">${d.length} cards</span> <button class="btn sm" data-reset>Reset progress</button>`;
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
      const lab = (k === 'eq' ? 'Formula (' : k === 'fig' ? 'Figure ' : 'Table ') + e.n + (k === 'eq' ? ')' : '');
      const desc = `<div class="fc-ctx"><div class="fc-cl">Clause ${e.cl}${e.pa ? '(' + e.pa + ')' : ''} — ${esc(e.ct || '')}</div>${k !== 'eq' ? `<div class="fc-t">${esc(e.t)}</div>` : ''}${e.lead ? `<p class="fc-lead">“${esc(e.lead)}”</p>` : ''}</div>`;
      const pic = k === 'eq' ? EC.eqHTML(e, '', true) : `<div class="paper big"><img src="${EC.imgSrc(src)}"></div>`;
      const box = boxes[cur.key] || 0;
      if (cfg.mode === 'recall') {
        fc.innerHTML = `<div class="fc-head">${lab} · box ${box || 'new'}</div>${desc}
          ${shown ? pic : `<div class="fc-q">${k === 'eq' ? 'Write the formula from memory (paper / Apple Pencil), then reveal.' : 'Sketch / recall the content, then reveal.'}</div>`}`;
      } else {
        fc.innerHTML = `<div class="fc-head">${shown ? lab : 'What is this, and where in the code?'} · box ${box || 'new'}</div>${pic}${shown ? desc : ''}`;
      }
      fc.innerHTML += shown ? `<div class="fc-btns"><button class="btn bad" data-g="0">Again</button><button class="btn" data-g="1">Hard</button><button class="btn good" data-g="2">Good</button><button class="btn acc" data-g="3">Easy</button></div>`
                            : `<div class="fc-btns"><button class="btn acc big" data-show>Reveal</button></div>`;
    }
    function next() { cur = pick(); shown = false; if (cur) { last.push(cur.key); if (last.length > 6) last.shift(); } show(); boxesUI(); }
    root.addEventListener('click', ev => {
      const t = ev.target;
      if (t.closest('[data-show]')) { shown = true; show(); return; }
      const g = t.closest('[data-g]');
      if (g) { const b = boxes[cur.key] || 0, gr = +g.dataset.g; boxes[cur.key] = gr === 0 ? 1 : gr === 1 ? Math.max(1, b) : Math.min(5, b + gr - 1); EC.store.set('leitner', boxes); next(); return; }
      const ch = t.closest('.cfg [data-ch]');
      if (ch) { const c = ch.dataset.ch; cfg.chs = cfg.chs.includes(c) ? cfg.chs.filter(x => x !== c) : cfg.chs.concat(c); ch.classList.toggle('on'); EC.store.set('cardcfg', cfg); next(); return; }
      const pr = t.closest('[data-preset]');
      if (pr) { cfg.chs = pr.dataset.preset === 'core' ? CORE.slice() : ['8']; $$('.cfg [data-ch]', root).forEach(b => b.classList.toggle('on', cfg.chs.includes(b.dataset.ch))); EC.store.set('cardcfg', cfg); next(); return; }
      if (t.closest('[data-reset]') && confirm('Reset all flashcard progress?')) { Object.keys(boxes).forEach(k => delete boxes[k]); EC.store.set('leitner', boxes); next(); }
    });
    root.addEventListener('change', ev => {
      const t = ev.target;
      if (t.dataset.kind) { cfg.kinds = $$('[data-kind]', root).filter(x => x.checked).map(x => x.dataset.kind); }
      if (t.name === 'mode') cfg.mode = t.value;
      EC.store.set('cardcfg', cfg); next();
    });
    next();
  };

  /* ---------------- Hebrew guide ---------------- */
  EC.pageGuide = function (root) {
    root.innerHTML = `<iframe class="guide" src="assets/hebrew-guide.html" title="Hebrew guide"></iframe>`;
  };
})(window.EC);
