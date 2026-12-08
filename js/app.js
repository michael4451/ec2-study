/* App shell: navigation, routing, offline support */
(function (EC) {
  'use strict';
  const $ = EC.$, $$ = EC.$$;

  function buildNav() {
    const nav = $('#nav');
    const groups = [];
    EC.modules.forEach(m => { let g = groups.find(x => x.name === m.group); if (!g) groups.push(g = { name: m.group, mods: [] }); g.mods.push(m); });
    nav.innerHTML = `<a href="#/" data-r="home">🏠 Home</a>
      <div class="ng">Study</div>
      <a href="#/examples" data-r="examples">📘 Worked examples</a>
      <a href="#/missions" data-r="missions">🕹 Design missions</a>
      <a href="#/cards" data-r="cards">🃏 Flashcards</a>
      <a href="#/library/eq" data-r="library/eq">∑ Formulas</a>
      <a href="#/library/fig" data-r="library/fig">◫ Figures</a>
      <a href="#/library/tab" data-r="library/tab">▦ Tables</a>
      <a href="#/guide" data-r="guide">א מדריך בעברית</a>
      ${groups.map(g => `<div class="ng">${g.name}</div>${g.mods.map(m => `<a href="#/calc/${m.id}" data-r="calc/${m.id}">${m.title}</a>`).join('')}`).join('')}
      <div class="ng">About</div><a href="#/about" data-r="about">ⓘ Notes & sources</a>`;
  }

  function route() {
    const h0 = location.hash.replace(/^#\/?/, '');
    const qi = h0.indexOf('?');
    const h = qi < 0 ? h0 : h0.slice(0, qi);
    const query = {};
    if (qi >= 0) h0.slice(qi + 1).split('&').forEach(kv => { const i = kv.indexOf('='); if (i > 0) query[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
    const parts = h.split('/');
    const view = $('#view');
    document.body.classList.remove('nav-open');
    window.scrollTo(0, 0);
    let key = 'home';
    if (parts[0] === 'calc' && EC.mod(parts[1])) { key = 'calc/' + parts[1]; EC.renderCalc(view, EC.mod(parts[1]), parts[2] === 'learn' ? 'learn' : 'calc', qi >= 0 ? query : null); if (query.mission) key = 'missions'; document.title = EC.mod(parts[1]).title.replace(/<[^>]+>/g, '') + ' · EC2 Study'; }
    else if (parts[0] === 'library') { key = 'library/' + (parts[1] || 'eq'); EC.pageLibrary(view, parts[1] || 'eq'); document.title = 'Library · EC2 Study'; }
    else if (parts[0] === 'ref' && parts[1] && parts[2]) { key = 'library/' + parts[1]; EC.pageLibrary(view, parts[1], decodeURIComponent(parts.slice(2).join('/'))); }
    else if (parts[0] === 'missions') { key = 'missions'; EC.pageMissions(view); document.title = 'Design missions · EC2 Study'; }
    else if (parts[0] === 'examples') { key = 'examples'; EC.pageExamples(view); document.title = 'Worked examples · EC2 Study'; }
    else if (parts[0] === 'ex' && parts[1]) { key = 'examples'; const id = decodeURIComponent(parts[1]); EC.pageExample(view, id, parts[2]); const e = EC.exById(id); document.title = (e ? (e.n + ' ' + e.title).replace(/<[^>]+>/g, '') : 'Example') + ' · EC2 Study'; }
    else if (parts[0] === 'cards') { key = 'cards'; EC.pageCards(view); document.title = 'Flashcards · EC2 Study'; }
    else if (parts[0] === 'guide') { key = 'guide'; EC.pageGuide(view); document.title = 'מדריך · EC2 Study'; }
    else if (parts[0] === 'about') { key = 'about'; about(view); }
    else { EC.pageHome(view); document.title = 'EC2 Study — EN 1992-1-1:2023'; }
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === key));
    document.body.dataset.page = key.split('/')[0];
  }

  function about(root) {
    root.innerHTML = `<article class="prose"><h1>Notes & sources</h1>
      <p>Formulas, figures and tables are images extracted from <b>EN 1992-1-1:2023</b> (your licensed copy) and indexed by clause. The Hebrew guide (chapters 4–12) is included under “מדריך בעברית”; its formula links open the matching entry here.</p>
      <h2>What the calculators assume</h2><ul>
      <li>Recommended values of the NDPs: γ<sub>C</sub> = 1.5, γ<sub>S</sub> = 1.15, γ<sub>V</sub> = 1.4, k<sub>tc</sub> = 1.0, f<sub>ck,ref</sub> = 40 MPa, k<sub>E</sub> = 9500, ν = 0.5 for shear, k<sub>lb</sub> = 50, k<sub>ls</sub> = 1.2, ν<sub>part</sub> = 3.0. Check your National Annex (Israel: SI 1992 / NA) before using any result in practice.</li>
      <li>Steel: bilinear with horizontal top branch, E<sub>s</sub> = 200 GPa.</li>
      <li>Bending design: rectangular block 0.8x at f<sub>cd</sub> (Fig. 8.2 d); columns: parabola–rectangle (8.4) with the strain domains of Fig. 8.1.</li>
      <li>Load-effect coefficients in the slab module (wL²/8, /11, /16) are textbook approximations, for study only.</li></ul>
      <p class="muted">This is a learning tool. It is not a substitute for verified design software and engineering judgement.</p>
      <h2>Tips</h2><ul><li>Drag a value horizontally to scrub it, hold + / − to accelerate, tap the number to type.</li><li>All inputs are remembered per calculator. “Reset” restores the defaults.</li></ul></article>`;
  }

  /* ---------------- offline ---------------- */
  EC.offlineUI = function () {
    const st = $('#offline-status'), btn = $('#dl-all');
    if (!st) return;
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') { st.textContent = 'Offline cache needs the site to be served over https (e.g. GitHub Pages). Opened as a local file, it still works but without offline install.'; if (btn) btn.disabled = true; return; }
    const done = EC.store.get('allcached', false);
    st.textContent = done ? '✓ All images are stored on this device — the app works offline.' : 'Core app is cached. Images are cached as you view them, or download everything now.';
    if (btn) btn.onclick = () => EC.cacheAll(true);
  };
  EC.allImageUrls = function () {
    const db = EC.DB(), u = [];
    db.eq.forEach(e => u.push(EC.imgSrc(e.img)));
    db.fig.concat(db.tab).forEach(e => (e.imgs || []).forEach(i => u.push(EC.imgSrc(i.src))));
    if (EC.examplePageUrls) EC.examplePageUrls().forEach(x => u.push(x));
    return u;
  };
  EC.cacheAll = function (manual) {
    if (!navigator.serviceWorker || !navigator.serviceWorker.controller) { if (manual) toast('Service worker not active yet — reload the page once and try again.'); return; }
    navigator.serviceWorker.controller.postMessage({ type: 'cacheAll', urls: EC.allImageUrls() });
    toast('Downloading images for offline use…');
  };
  function toast(msg, keep) {
    let t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(t._h); if (!keep) t._h = setTimeout(() => t.hidden = true, 3500);
  }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => {
      if (!EC.store.get('allcached', false) && !EC.store.get('autoDl', false)) { EC.store.set('autoDl', true); setTimeout(() => EC.cacheAll(false), 2500); }
    }).catch(e => console.warn('SW', e));
    navigator.serviceWorker.addEventListener('message', ev => {
      const d = ev.data || {};
      if (d.type === 'progress') { toast(`Offline download: ${d.done} / ${d.total}`, true); const st = $('#offline-status'); if (st) st.textContent = `Downloading… ${d.done} / ${d.total}`; }
      if (d.type === 'cached') { EC.store.set('allcached', d.failed === 0); toast(d.failed ? `Done, ${d.failed} files failed — try again later.` : '✓ Everything is available offline.'); EC.offlineUI(); }
    });
  }

  /* ---------------- boot ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    buildNav();
    $('#menu').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
    const th = EC.store.get('theme', null); if (th) document.documentElement.dataset.theme = th;
    $('#theme').addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const nx = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = nx; EC.store.set('theme', nx);
    });
    window.addEventListener('hashchange', route);
    route();
  });
})(window.EC);
