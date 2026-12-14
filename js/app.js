/* App shell: navigation, routing, offline support */
(function (EC) {
  'use strict';
  const $ = EC.$, $$ = EC.$$;

  let navZone;
  function buildNav(z) {
    const nav = $('#nav');
    navZone = z;
    const strip = `<div class="zsw">${EC.ZONES.map(k => `<a href="#/${k}" class="zs zs-${k}${k === z ? ' on' : ''}" title="${EC.CODES[k].name}"><b>${EC.CODES[k].num}</b><span>${EC.CODES[k].short}</span></a>`).join('')}</div>`;
    if (!z) { nav.innerHTML = `<a href="#/" data-r="hub">⌂ All codes</a>${strip}<div class="ng">About</div><a href="#/about" data-r="about">ⓘ Notes & sources</a>`; return; }
    const groups = [];
    EC.modules.filter(m => (m.zone || 'ec2') === z).forEach(m => { let g = groups.find(x => x.name === m.group); if (!g) groups.push(g = { name: m.group, mods: [] }); g.mods.push(m); });
    nav.innerHTML = `<a href="#/" data-r="hub">⌂ All codes</a>${strip}
      <div class="ng">EN ${EC.CODES[z].num} · ${EC.CODES[z].name}</div>
      <a href="#/${z}" data-r="${z}">🏠 Home</a>
      <a href="#/${z}/read" data-r="${z}/read">📖 Read</a>
      ${z === 'ec2' ? `<a href="#/examples" data-r="examples">📘 Worked examples</a>` : ''}
      <a href="#/${z}/missions" data-r="${z}/missions">🕹 Design missions</a>
      <a href="#/${z}/cards" data-r="${z}/cards">🃏 Flashcards</a>
      <a href="#/${z}/library/eq" data-r="${z}/library/eq">∑ Formulas</a>
      <a href="#/${z}/library/fig" data-r="${z}/library/fig">◫ Figures</a>
      <a href="#/${z}/library/tab" data-r="${z}/library/tab">▦ Tables</a>
      ${z === 'ec2' ? `<a href="#/guide" data-r="guide">א מדריך בעברית</a>` : ''}
      ${groups.map(g => `<div class="ng">${g.name}</div>${g.mods.map(m => `<a href="#/calc/${m.id}" data-r="calc/${m.id}">${EC.short(m)}</a>`).join('')}`).join('')}
      <div class="ng">About</div><a href="#/about" data-r="about">ⓘ Notes & sources</a>`;
  }
  function setZone(z) {
    EC.curZone = z || 'ec2';
    if (navZone !== z) buildNav(z);
    const c = z && EC.CODES[z];
    $('.brand span').innerHTML = c ? `EN ${c.num} <small data-notr>${EC.isHe() ? ({ ec0: 'יסודות התכן', ec1: 'עומסים', ec2: 'מבני בטון', ec8: 'רעידות אדמה' })[z] || c.name : c.name}</small>` : `RC Eurocodes <small>EN 1990 · 1991 · 1992 · 1998</small>`;
    document.documentElement.dataset.zone = z || 'hub';
    const zz = z || 'ec2';
    $('#q-mi').href = `#/${zz}/missions`; $('#q-cards').href = `#/${zz}/cards`; $('#q-lib').href = `#/${zz}/library/eq`; $('#q-read').href = `#/${zz}/read`;
  }

  EC.route = () => route();
  function route() {
    const h0 = location.hash.replace(/^#\/?/, '');
    const qi = h0.indexOf('?');
    const h = qi < 0 ? h0 : h0.slice(0, qi);
    const query = {};
    if (qi >= 0) h0.slice(qi + 1).split('&').forEach(kv => { const i = kv.indexOf('='); if (i > 0) query[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); });
    let parts = h.split('/');
    if (EC.stdCleanup) EC.stdCleanup();
    const view = $('#view');
    document.body.classList.remove('nav-open');
    view.scrollTo(0, 0);
    // zone prefix: #/ec8/...  (legacy routes without prefix belong to EC2)
    let z = null;
    if (EC.CODES[parts[0]]) { z = parts[0]; parts = parts.slice(1); }
    const T = t => document.title = t + ' · RC Eurocodes';
    let key = 'hub';
    if (parts[0] === 'calc' && EC.mod(parts[1])) {
      const m = EC.mod(parts[1]); z = m.zone || 'ec2'; setZone(z);
      key = 'calc/' + m.id; EC.store.set('lastcalc', m.id);
      EC.renderCalc(view, m, parts[2] === 'learn' ? 'learn' : 'calc', qi >= 0 ? query : null);
      if (query.mission) key = z + '/missions';
      T(m.title.replace(/<[^>]+>/g, ''));
    }
    else if (parts[0] === 'library') { z = z || 'ec2'; setZone(z); key = z + '/library/' + (parts[1] || 'eq'); EC.pageLibrary(view, parts[1] || 'eq', null, z); T('Library ' + EC.CODES[z].short); }
    else if (parts[0] === 'ref' && parts[1] && parts[2]) { z = z || 'ec2'; setZone(z); key = z + '/library/' + parts[1]; EC.pageLibrary(view, parts[1], decodeURIComponent(parts.slice(2).join('/')), z); }
    else if (parts[0] === 'missions') { z = z || 'ec2'; setZone(z); key = z + '/missions'; EC.pageMissions(view, z); T('Missions ' + EC.CODES[z].short); }
    else if (parts[0] === 'cards') { z = z || 'ec2'; setZone(z); key = z + '/cards'; EC.pageCards(view, z); T('Flashcards ' + EC.CODES[z].short); }
    else if (parts[0] === 'std' && parts[1]) { z = z || 'ec2'; setZone(z); key = z + '/read'; EC.pageStd(view, z, decodeURIComponent(parts[1]), query); T('EN ' + EC.CODES[z].num + ' · ' + decodeURIComponent(parts[1])); }
    else if (parts[0] === 'read') { z = z || 'ec2'; setZone(z); key = z + '/read'; EC.pageRead(view, z, parts[1] ? decodeURIComponent(parts[1]) : null); T('Read ' + EC.CODES[z].short); }
    else if (parts[0] === 'examples') { setZone('ec2'); key = 'examples'; EC.pageExamples(view); T('Worked examples'); }
    else if (parts[0] === 'ex' && parts[1]) { setZone('ec2'); key = 'examples'; const id = decodeURIComponent(parts[1]); EC.pageExample(view, id, parts[2]); const e = EC.exById(id); T(e ? (e.n + ' ' + e.title).replace(/<[^>]+>/g, '') : 'Example'); }
    else if (parts[0] === 'guide') { setZone('ec2'); key = 'guide'; EC.pageGuide(view); T('מדריך'); }
    else if (parts[0] === 'about') { setZone(z); key = 'about'; about(view); T('About'); }
    else if (z) { setZone(z); key = z; EC.pageZone(view, z); T('EN ' + EC.CODES[z].num); }
    else { setZone(null); EC.pageHub(view); document.title = 'RC Eurocodes — EN 1990 · 1991 · 1992 · 1998'; }
    $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === key));
    document.body.dataset.page = key.split('/')[0];
  }

  function about(root) {
    setTimeout(() => EC.stdManageHTML && EC.stdManageHTML().then(h => { const u = document.querySelector('.pdf-man'); if (u) u.innerHTML = h; }));
    root.innerHTML = `<article class="prose"><h1>Notes & sources</h1>
      <h2>Codes in this app</h2><ul>
      <li><b>EN 1992-1-1:2023</b>: formulas, figures and tables extracted from the standard; Hebrew guide for chapters 4–12.</li>
      <li><b>EN 1998-1:2004 with SI 413:2023</b> (Israel): sections 2–5 and Annexes A–B (the RC-relevant parts) plus the Israeli national provisions: the SI 413 spectrum (S<sub>S</sub>, S<sub>1</sub>, Z, F<sub>a</sub>, F<sub>v</sub>), site classes, importance classes and the Annex D values for each settlement.</li>
      <li><b>EN 1990:2002 with SI 412 part 1.1:2023</b>: section 6, Annexes A1 and C, plus the Israeli RC load factors (SI 466-1, Tables 2.1–2.2).</li>
      <li><b>EN 1991-1-1:2002 with SI 412 part 1.2:2023</b>: section 6, Annex A, plus the Israeli national annex tables NA.2–NA.5 and reductions NA.1–NA.2.</li></ul>
      <p>Formulas are typeset in LaTeX (KaTeX) from the printed standards; tap “🖼 Original” to compare with the printed formula.</p>
      <h2>What the EC2 calculators assume</h2><ul>
      <li>Recommended values of the NDPs: γ<sub>C</sub> = 1.5, γ<sub>S</sub> = 1.15, γ<sub>V</sub> = 1.4, k<sub>tc</sub> = 1.0, f<sub>ck,ref</sub> = 40 MPa, k<sub>E</sub> = 9500, k<sub>lb</sub> = 50, k<sub>ls</sub> = 1.2, ν<sub>part</sub> = 3.0.</li>
      <li>Bending design: rectangular block 0.8x at f<sub>cd</sub>; columns: parabola–rectangle with the strain domains of Fig. 8.1.</li></ul>
      <h2>What the EC8 / EC0 / EC1 tools assume</h2><ul>
      <li>Seismic action from SI 413 (3.2.2–3.2.6). In the design spectrum the plateau is taken as S<sub>e</sub>/q, continuous with formula (6.1) (see the note in the spectrum tool).</li>
      <li>EN 1998-1 member rules are the 2004 text; where a tool needs a concrete resistance it uses simple EN 1992 expressions stated in its steps.</li></ul>
      <p class="muted">This is a learning tool. It is not a substitute for verified design software and engineering judgement.</p>
      <h2>Standard PDFs on this device</h2><ul class="pdf-man"><li class="muted">…</li></ul>
      <h2>Tips</h2><ul><li>Drag a value horizontally to scrub it, hold + / − to accelerate, tap the number to type.</li><li>All inputs are remembered per calculator. “Reset” restores the defaults.</li></ul></article>`;
  }

  /* ---------------- offline ---------------- */
  EC.offlineUI = function () {
    const st = $('#offline-status'), btn = $('#dl-all');
    if (!st) return;
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') { st.textContent = 'Offline cache needs the site to be served over https (e.g. GitHub Pages). Opened as a local file, it still works but without offline install.'; if (btn) btn.disabled = true; return; }
    const done = EC.store.get('allcached', 0) === EC.allImageUrls().length;
    st.textContent = done ? '✓ All images are stored on this device — the app works offline.' : 'Core app is cached. Images are cached as you view them, or download everything now.';
    if (btn) btn.onclick = () => EC.cacheAll(true);
  };
  EC.allImageUrls = function () {
    const u = [];
    EC.ZONES.forEach(zz => { const d = EC.DB(zz);
      d.eq.forEach(e => u.push(EC.imgSrc(e.img)));
      d.fig.concat(d.tab).forEach(e => (e.imgs || []).forEach(i => u.push(EC.imgSrc(i.src)))); });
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
      if (EC.store.get('allcached', 0) !== EC.allImageUrls().length && EC.store.get('autoDl', 0) !== EC.allImageUrls().length) { EC.store.set('autoDl', EC.allImageUrls().length); setTimeout(() => EC.cacheAll(false), 2500); }
    }).catch(e => console.warn('SW', e));
    navigator.serviceWorker.addEventListener('message', ev => {
      const d = ev.data || {};
      if (d.type === 'progress') { toast(`Offline download: ${d.done} / ${d.total}`, true); const st = $('#offline-status'); if (st) st.textContent = `Downloading… ${d.done} / ${d.total}`; }
      if (d.type === 'cached') { EC.store.set('allcached', d.failed === 0 ? EC.allImageUrls().length : 0); toast(d.failed ? `Done, ${d.failed} files failed — try again later.` : '✓ Everything is available offline.'); EC.offlineUI(); }
    });
  }

  /* ---------------- boot ---------------- */
  document.addEventListener('DOMContentLoaded', () => {
    $('#menu').addEventListener('click', () => document.body.classList.toggle('nav-open'));
    $('#scrim').addEventListener('click', () => document.body.classList.remove('nav-open'));
    const th = EC.store.get('theme', null); if (th) document.documentElement.dataset.theme = th;
    const barColor = () => { const c = getComputedStyle(document.documentElement).getPropertyValue('--panel').trim(); document.querySelectorAll('meta[name="theme-color"]').forEach(m => { m.setAttribute('content', c); m.removeAttribute('media'); }); };
    barColor(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', barColor);
    const lb = $('#lang'); if (lb) { lb.textContent = EC.isHe() ? 'EN' : 'עב'; lb.addEventListener('click', () => EC.setLang(EC.isHe() ? 'en' : 'he')); }
    $('#theme').addEventListener('click', () => {
      const cur = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
      const nx = cur === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = nx; EC.store.set('theme', nx); barColor();
    });
    window.addEventListener('hashchange', route);
    route();
  });
})(window.EC);
