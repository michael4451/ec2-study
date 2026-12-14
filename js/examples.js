/* Worked examples: catalogue, page reader with sliding cover, step-by-step trainer, link to the 2023 calculators */
(function (EC) {
  'use strict';
  const $ = EC.$, $$ = EC.$$, esc = EC.esc, store = EC.store;

  const pageUrl = (book, p) => `assets/we/${book}/p${String(p).padStart(3, '0')}.webp`;
  EC.examplePageUrls = () => { const u = []; Object.values(EC.BOOKS).forEach(b => { for (let p = 1; p <= b.pages; p++) u.push(pageUrl(b.key, p)); }); return u; };
  const printed = (book, p) => p - EC.BOOKS[book].off; // book B printed page numbers
  const pr = (book, p) => EC.BOOKS[book].off ? `p. ${printed(book, p)}` : `p. ${p}`;
  const strip = s => String(s || '').replace(/<[^>]+>/g, '');

  const prog = id => store.get('ex:' + id, { i: 0, res: {}, ans: {} });
  const saveProg = (id, s) => store.set('ex:' + id, s);
  function status(e) {
    if (!e.steps) return null;
    const s = prog(e.id), n = e.steps.length, done = Object.keys(s.res).length;
    const ok = Object.values(s.res).filter(r => r === 'ok').length;
    return { n, done, ok };
  }
  const calcHref = e => {
    if (!e.calc) return null;
    const q = Object.entries(e.preset || {}).map(([k, v]) => k + '=' + encodeURIComponent(v));
    q.push('from=' + encodeURIComponent(e.id));
    return `#/calc/${e.calc}?${q.join('&')}`;
  };

  /* ---------------- catalogue ---------------- */
  EC.pageExamples = function (root) {
    const st = store.get('exfilter', { book: 'all', tag: 'all', q: '', tr: false });
    const tags = Object.keys(EC.EX_TAGS).filter(t => EC.EXAMPLES.some(e => e.tags.includes(t)));
    const nTr = EC.EXAMPLES.filter(e => e.steps).length;
    root.innerHTML = `
      <div class="page-head"><div><div class="crumb">Study</div><h1>Worked examples</h1>
        <p class="sub">${EC.EXAMPLES.length} examples from the two books in your <i>Worked Examples</i> folder, every page included. ${nTr} of them have an interactive step-by-step trainer.
        The books follow <b>EN 1992-1-1:2004</b>; each trainer ends with what changes in the 2023 edition and opens the matching calculator with the same data.</p></div></div>
      <section class="card howto"><h3>How to study an example</h3><ol>
        <li><b>✍️ Trainer</b>: read the data, work out each step on paper and type your numbers in. ✓ unlocks the next step. If you get stuck, “Show answer” shows the book's working.</li>
        <li><b>📖 Book pages</b>: the original pages. Turn on <b>Cover</b> and drag the sheet down line by line, so you see the question before the solution.</li>
        <li><b>⚖️ 2023</b>: what the second-generation code does differently. Open the calculator and compare the numbers.</li></ol></section>
      <div class="lib-bar ex-bar"><input type="search" placeholder="Search title, clause, number…" value="${esc(st.q)}">
        <div class="chips bk">${['all', 'A', 'B'].map(b => `<button data-book="${b}" class="${st.book === b ? 'on' : ''}">${b === 'all' ? 'Both books' : b === 'A' ? 'EC2 Worked Examples' : 'Concrete Buildings (JRC)'}</button>`).join('')}
          <button data-tr="1" class="${st.tr ? 'on' : ''}">✍️ with trainer</button></div>
        <div class="chips tg">${['all'].concat(tags).map(t => `<button data-tag="${t}" class="${st.tag === t ? 'on' : ''}">${t === 'all' ? 'All topics' : EC.EX_TAGS[t]}</button>`).join('')}</div></div>
      <div class="ex-list"></div>`;
    const list = $('.ex-list', root), inp = $('input', root);
    function render() {
      store.set('exfilter', st);
      const q = st.q.trim().toLowerCase();
      const L = EC.EXAMPLES.filter(e => (st.book === 'all' || e.book === st.book) && (st.tag === 'all' || e.tags.includes(st.tag)) && (!st.tr || e.steps) &&
        (!q || strip(e.title + ' ' + e.clause + ' ' + e.n + ' ' + e.sec + ' ' + (e.given || '')).toLowerCase().includes(q)));
      let html = '', lastB = '', lastS = '';
      L.forEach(e => {
        if (e.book !== lastB) { if (lastS) html += '</div>'; lastB = e.book; lastS = ''; const B = EC.BOOKS[e.book]; html += `<h2 class="grp">${B.title}<small>${B.sub}</small></h2>`; }
        if (e.sec !== lastS) { if (lastS) html += '</div>'; lastS = e.sec; html += `<h3 class="ex-sec">${esc(e.sec)}</h3><div class="tiles ex-tiles">`; }
        const s = status(e);
        html += `<a class="tile ex-tile" href="#/ex/${encodeURIComponent(e.id)}">
          <div class="ex-top"><span class="ex-n">${e.book === 'A' ? 'Ex. ' : '§ '}${esc(e.n)}</span><span class="ex-cl">${esc(e.clause)}</span></div>
          <b>${e.title}</b>
          <div class="ex-badges">${e.steps ? `<span class="pill">✍️ ${e.steps.length} steps</span>` : ''}${e.calc ? '<span class="pill">⚖️ 2023 calc</span>' : ''}<span class="pill ghost">📖 ${e.p[1] - e.p[0] + 1} p.</span></div>
          ${s && s.done ? `<div class="ex-prog"><i style="width:${100 * s.done / s.n}%"></i></div><em>${s.done}/${s.n} steps · ${s.ok} right first time</em>` : ''}</a>`;
      });
      if (lastS) html += '</div>';
      list.innerHTML = html || '<p class="muted">No example matches.</p>';
    }
    inp.addEventListener('input', () => { st.q = inp.value; render(); });
    root.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.book) { st.book = b.dataset.book; $$('.bk [data-book]', root).forEach(x => x.classList.toggle('on', x === b)); }
      else if (b.dataset.tr) { st.tr = !st.tr; b.classList.toggle('on', st.tr); }
      else if (b.dataset.tag) { st.tag = b.dataset.tag; $$('.tg button', root).forEach(x => x.classList.toggle('on', x === b)); }
      render();
    });
    render();
  };

  /* ---------------- one example ---------------- */
  EC.pageExample = function (root, id, tab) {
    const e = EC.exById(id);
    if (!e) { root.innerHTML = '<p>Example not found. <a href="#/examples">Back to the list</a></p>'; return; }
    const B = EC.BOOKS[e.book];
    const idx = EC.EXAMPLES.indexOf(e), prev = EC.EXAMPLES[idx - 1], next = EC.EXAMPLES[idx + 1];
    const has23 = !!(e.v23 || e.calc);
    tab = tab || (e.steps ? 'train' : 'pages');
    root.innerHTML = `
      <div class="page-head ex-head"><div>
        <div class="crumb"><a href="#/examples">Worked examples</a> · ${esc(B.title)} · ${esc(e.sec)}</div>
        <h1>${e.book === 'A' ? 'Example ' : '§ '}${esc(e.n)} — ${e.title}</h1>
        <p class="sub">${esc(e.clause)} · book ${pr(e.book, e.p[0])}${e.p[1] > e.p[0] ? '–' + printed(e.book, e.p[1]) : ''} · <span class="pill ghost">EN 1992-1-1:2004</span></p></div>
        <div class="tabs">
          ${e.steps ? '<button data-tab="train">✍️ Trainer</button>' : ''}
          <button data-tab="pages">📖 Book pages</button>
          ${has23 ? '<button data-tab="v23">⚖️ 2023</button>' : ''}
        </div></div>
      <div class="ex-nav">${prev ? `<a class="btn sm" href="#/ex/${encodeURIComponent(prev.id)}">‹ ${esc(prev.n)}</a>` : '<span></span>'}
        <a class="btn sm ghost" href="#/examples">All examples</a>
        ${next ? `<a class="btn sm" href="#/ex/${encodeURIComponent(next.id)}">${esc(next.n)} ›</a>` : '<span></span>'}</div>
      <div data-pane="train" hidden></div>
      <div data-pane="pages" hidden></div>
      <div data-pane="v23" hidden></div>`;
    const panes = { train: $('[data-pane=train]', root), pages: $('[data-pane=pages]', root), v23: $('[data-pane=v23]', root) };
    let pagesBuilt = false, reader = null;
    function show(t, page) {
      if (t === 'train' && !e.steps) t = 'pages';
      if (t === 'v23' && !has23) t = 'pages';
      Object.entries(panes).forEach(([k, el]) => el.hidden = k !== t);
      $$('.tabs [data-tab]', root).forEach(b => b.classList.toggle('on', b.dataset.tab === t));
      if (t === 'pages') { if (!pagesBuilt) { reader = buildPages(panes.pages, e); pagesBuilt = true; } if (page) reader.goTo(page); }
      history.replaceState(null, '', `#/ex/${encodeURIComponent(e.id)}/${t}`);
    }
    $$('.tabs [data-tab]', root).forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));
    if (e.steps) buildTrainer(panes.train, e, p => show('pages', p));
    if (has23) build23(panes.v23, e);
    show(tab);
  };

  /* ---------------- book page reader with cover ---------------- */
  function buildPages(root, e) {
    const B = EC.BOOKS[e.book];
    const ps = store.get('expages:' + e.id, { a: e.p[0], b: e.p[1], z: 100, cover: false, cy: 0 });
    root.innerHTML = `
      <div class="card rd-bar">
        <div class="row-btns">
          <button class="btn sm" data-a="more-prev">＋ page before</button>
          <span class="rd-zoom"><button class="btn sm" data-a="zo">−</button><span class="z"></span><button class="btn sm" data-a="zi">＋</button></span>
          <label class="tog"><input type="checkbox" class="cov"> 🙈 Cover the solution</label>
          <button class="btn sm acc cv" data-a="rev">Reveal ▼</button><button class="btn sm cv" data-a="hide">▲ Hide</button>
        </div>
        <div class="hint">Cover mode: drag the sheet's handle, or tap “Reveal”, to uncover the page a few lines at a time. Pinch or use −/＋ to zoom.</div>
      </div>
      <div class="rd-wrap"><div class="rd-pages"></div><div class="rd-cover" hidden><div class="rd-handle">⇕ drag to reveal</div></div></div>
      <div class="row-btns rd-end"><button class="btn sm" data-a="more-next">＋ page after</button></div>`;
    const wrap = $('.rd-wrap', root), pages = $('.rd-pages', root), cover = $('.rd-cover', root), cov = $('.cov', root);
    function save() { store.set('expages:' + e.id, ps); }
    function renderPages() {
      pages.innerHTML = '';
      for (let p = ps.a; p <= ps.b; p++) {
        const f = document.createElement('figure'); f.className = 'rd-pg'; f.dataset.p = p;
        f.innerHTML = `<img loading="lazy" alt="page ${p}" src="${pageUrl(e.book, p)}"><figcaption>${esc(B.title)} · ${pr(e.book, p)}${B.off ? ` (PDF ${p})` : ''}</figcaption>`;
        pages.appendChild(f);
      }
      $('[data-a=more-prev]', root).disabled = ps.a <= 1;
      $('[data-a=more-next]', root).disabled = ps.b >= B.pages;
      zoom();
    }
    function zoom() { pages.style.width = ps.z + '%'; $('.z', root).textContent = ps.z + '%'; }
    function setCover(y) {
      const H = pages.offsetHeight;
      ps.cy = Math.max(0, Math.min(H, y));
      cover.style.top = ps.cy + 'px';
      save();
    }
    function coverMode(on) {
      ps.cover = on; cov.checked = on; cover.hidden = !on;
      $$('.cv', root).forEach(b => b.hidden = !on);
      if (on) setCover(ps.cy || 0);
      save();
    }
    root.addEventListener('click', ev => {
      const b = ev.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'more-prev' && ps.a > 1) { ps.a--; renderPages(); }
      if (a === 'more-next' && ps.b < B.pages) { ps.b++; renderPages(); }
      if (a === 'zi') { ps.z = Math.min(250, ps.z + 25); zoom(); }
      if (a === 'zo') { ps.z = Math.max(50, ps.z - 25); zoom(); }
      if (a === 'rev') { setCover(ps.cy + Math.max(60, window.innerHeight * 0.12)); const r = cover.getBoundingClientRect(); if (r.top > window.innerHeight - 80) document.getElementById('view').scrollBy({ top: r.top - window.innerHeight * 0.6, behavior: 'smooth' }); }
      if (a === 'hide') setCover(ps.cy - Math.max(60, window.innerHeight * 0.12));
      save();
    });
    cov.addEventListener('change', () => coverMode(cov.checked));
    // drag the cover handle
    const handle = $('.rd-handle', root);
    handle.addEventListener('pointerdown', ev => {
      ev.preventDefault(); handle.setPointerCapture(ev.pointerId);
      const y0 = ev.clientY, c0 = ps.cy;
      const mv = m => setCover(c0 + (m.clientY - y0));
      const up = () => { handle.removeEventListener('pointermove', mv); handle.removeEventListener('pointerup', up); handle.removeEventListener('pointercancel', up); };
      handle.addEventListener('pointermove', mv); handle.addEventListener('pointerup', up); handle.addEventListener('pointercancel', up);
    });
    renderPages();
    coverMode(!!ps.cover);
    return {
      goTo(p) {
        if (p < ps.a) { ps.a = p; renderPages(); }
        if (p > ps.b) { ps.b = p; renderPages(); }
        const f = $(`.rd-pg[data-p="${p}"]`, root);
        if (f) setTimeout(() => f.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        save();
      }
    };
  }

  /* ---------------- trainer ---------------- */
  const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  function fmt(v) {
    if (v === 0) return '0';
    const a = Math.abs(v);
    if (a >= 1e5 || a < 1e-3) { const ex = Math.floor(Math.log10(a)); const m = v / Math.pow(10, ex); return `${+m.toFixed(3)}·10${String(ex).split('').map(c => SUP[c]).join('')}`; }
    return String(+v.toPrecision(6));
  }
  function decimals(v) { const s = String(v); if (/e/i.test(s)) return null; const i = s.indexOf('.'); return i < 0 ? 0 : s.length - i - 1; }
  function parse(s) {
    s = String(s || '').trim().replace(/\s/g, '').replace(',', '.').replace(/[·x×]10\^?/i, 'e').replace(/%$/, '');
    const v = parseFloat(s); return isFinite(v) ? v : NaN;
  }
  function correct(ans, a) {
    const v = parse(ans); if (!isFinite(v)) return false;
    const tol = a.tol != null ? a.tol : 0.02, dp = decimals(a.v);
    const lim = Math.max(tol * Math.abs(a.v), dp == null ? 0 : 0.5 * Math.pow(10, -dp) + 1e-12);
    return Math.abs(v - a.v) <= lim;
  }

  function buildTrainer(root, e, openPage) {
    let s = prog(e.id);
    const n = e.steps.length;
    root.innerHTML = `
      <div class="tr-wrap">
        <div class="card tr-given"><h3>Data of the example</h3><div class="prose">${e.given || ''}</div>
          <div class="row-btns"><button class="btn sm" data-pg="${e.p[0]}">📖 Open the book page</button><button class="btn sm ghost" data-a="reset">↺ Start over</button><label class="tog"><input type="checkbox" class="all"> show all steps</label></div></div>
        <div class="tr-bar"><div class="ex-prog"><i></i></div><span class="tr-count"></span></div>
        <ol class="tr-steps"></ol>
        <div class="card tr-done" hidden></div>
      </div>`;
    const ol = $('.tr-steps', root), all = $('.all', root);
    all.checked = store.get('ex:all', false);
    function save() { saveProg(e.id, s); }
    function render() {
      const cur = Math.min(s.i, n);
      ol.innerHTML = e.steps.map((st, k) => {
        const r = s.res[k], open = all.checked || k <= cur, isCur = k === cur && !r;
        return `<li class="card tr-step ${r ? 'r-' + r : ''} ${isCur ? 'cur' : ''} ${open ? '' : 'locked'}" data-k="${k}">
          <div class="tr-h"><span class="tr-i">${k + 1}/${n}</span><b>${st.t}</b>${r === 'ok' ? '<span class="pill good">✓ right</span>' : r === 'rev' ? '<span class="pill warn">shown</span>' : ''}</div>
          ${open ? `<div class="tr-q">${st.q}</div>
          <div class="tr-ans">${st.a.map((a, j) => {
            const key = k + ':' + j, val = s.ans[key] != null ? s.ans[key] : '';
            const ok = r && val !== '' ? correct(val, a) : null;
            return `<label class="tr-a"><span class="tr-s">${a.s} =</span><input inputmode="decimal" autocomplete="off" data-key="${key}" value="${esc(val)}" ${r ? 'readonly' : ''}><span class="tr-u">${a.u}</span>
              <span class="qmark ${r ? (ok ? 'good' : 'bad') : ''}">${r ? (ok ? '✓' : '→ ' + fmt(a.v)) : ''}</span></label>`;
          }).join('')}</div>
          ${r ? `<div class="tr-w"><b>Working (book):</b> ${st.w || ''}</div>` : ''}
          <div class="row-btns">${r ? '' : '<button class="btn sm acc" data-a="check">Check</button><button class="btn sm" data-a="show">Show answer</button>'}
            ${st.p ? `<button class="btn sm ghost" data-pg="${st.p}">📖 ${pr(e.book, st.p)}</button>` : ''}</div>
          <div class="tr-msg"></div>` : '<div class="muted small">🔒 Solve the previous step first (or tick “show all steps”).</div>'}
        </li>`;
      }).join('');
      const done = Object.keys(s.res).length, ok = Object.values(s.res).filter(x => x === 'ok').length;
      $('.ex-prog i', root).style.width = (100 * done / n) + '%';
      $('.tr-count', root).textContent = `${done}/${n} steps · ${ok} right first time`;
      const fin = $('.tr-done', root);
      fin.hidden = done < n;
      if (done >= n) {
        const href = calcHref(e);
        fin.innerHTML = `<h3>${ok === n ? '🎉 All steps right first time!' : `Done: ${ok} of ${n} steps right first time`}</h3>
          ${e.v23 ? `<div class="prose"><p><b>EN 1992-1-1:2023:</b> ${e.v23}</p></div>` : ''}
          <div class="row-btns">${href ? `<a class="btn acc" href="${href}">⚖️ Redo this case with EN 1992-1-1:2023 →</a>` : ''}<button class="btn" data-a="reset">↺ Try again</button><a class="btn ghost" href="#/examples">All examples</a></div>`;
      }
      const c = $('.tr-step.cur input', root); if (c && document.activeElement && document.activeElement.tagName !== 'INPUT' && !render.first) { /* don't steal focus on first paint */ }
      render.first = false;
    }
    render.first = true;
    root.addEventListener('input', ev => { const i = ev.target.closest('input[data-key]'); if (i) { s.ans[i.dataset.key] = i.value; save(); } });
    root.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.matches('input[data-key]')) { const li = ev.target.closest('.tr-step'); const b = li && $('[data-a=check]', li); if (b) b.click(); } });
    all.addEventListener('change', () => { store.set('ex:all', all.checked); render(); });
    root.addEventListener('click', ev => {
      const pg = ev.target.closest('[data-pg]'); if (pg) { openPage(+pg.dataset.pg); return; }
      const b = ev.target.closest('[data-a]'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'reset') { s = { i: 0, res: {}, ans: {} }; save(); render(); document.getElementById('view').scrollTo({ top: 0, behavior: 'smooth' }); return; }
      const li = b.closest('.tr-step'); if (!li) return;
      const k = +li.dataset.k, st = e.steps[k];
      if (a === 'check') {
        const vals = st.a.map((x, j) => s.ans[k + ':' + j]);
        const good = st.a.map((x, j) => correct(vals[j], x));
        if (good.every(Boolean)) { s.res[k] = 'ok'; advance(k); }
        else {
          const tries = (li._tries = (li._tries || 0) + 1);
          $$('input[data-key]', li).forEach((inp, j) => inp.classList.toggle('bad', !good[j] && vals[j] != null && vals[j] !== ''));
          $('.tr-msg', li).innerHTML = `<span class="bad">${good.filter(Boolean).length}/${st.a.length} correct.</span> ${tries >= 2 ? 'Tip: open the book page, or “Show answer”.' : 'Check units and rounding (±2 %).'}`;
        }
      }
      if (a === 'show') { s.res[k] = 'rev'; st.a.forEach((x, j) => { if (!s.ans[k + ':' + j]) s.ans[k + ':' + j] = ''; }); advance(k); }
    });
    function advance(k) {
      save();
      if (k >= s.i) s.i = k + 1;
      save(); render();
      const nx = $(`.tr-step[data-k="${k + 1}"]`, root) || $('.tr-done', root);
      if (nx && !nx.hidden) setTimeout(() => { nx.scrollIntoView({ behavior: 'smooth', block: 'center' }); const i = $('input[data-key]', nx); if (i && !i.readOnly) i.focus({ preventScroll: true }); }, 80);
      const st = store.get('exstats', {}); st[e.id] = { done: Object.keys(s.res).length, n: e.steps.length, ok: Object.values(s.res).filter(x => x === 'ok').length }; store.set('exstats', st);
    }
    render();
  }

  /* ---------------- 2023 comparison ---------------- */
  function build23(root, e) {
    const href = calcHref(e), m = e.calc && EC.mod(e.calc);
    root.innerHTML = `<div class="card prose">
      <h3>The same topic in EN 1992-1-1:2023</h3>
      <p>${e.v23 || 'This example follows the first-generation code (EN 1992-1-1:2004). Open the related calculator to see how the second-generation code (2023) handles the same element, and use the Learn tab there for the new formulas.'}</p>
      ${m ? `<p>Related calculator: <b>${m.title}</b>.${e.preset ? ' It opens with the example\'s data already filled in. Some values are approximated where the two codes use different inputs.' : ''}</p>
      <div class="row-btns"><a class="btn acc" href="${href}">⚖️ Open “${strip(m.title)}” →</a></div>` : ''}
      <p class="muted small">Differences you will typically see: f<sub>cd</sub> without α<sub>cc</sub> (η<sub>cc</sub>k<sub>tc</sub> instead), shear and punching resistances that depend on the aggregate size d<sub>dg</sub>, ν = 0.5 for the strut check, cover by Exposure Resistance Classes, and new anchorage and crack-width formulas.</p></div>`;
  }
})(window.EC);
