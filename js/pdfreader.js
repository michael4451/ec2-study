/* PDF reader: the standards themselves, one chapter at a time, with a quick section jump.
   The PDFs are loaded once per device from the user's own files and kept in IndexedDB (never uploaded). */
(function (EC) {
  'use strict';
  const $ = EC.$, $$ = EC.$$, esc = EC.esc;
  const TOC = () => window.PDF_TOC || {};
  const SLOTS = { ec0: 'EN 1990 (IL)', ec1: 'EN 1991-1-1 (IL)', ec2: 'EN 1992-1-1', ec2il: 'EN 1992 Israeli introduction', ec8: 'EN 1998-1 (IL)' };
  const abs = p => new URL(p, document.baseURI).href;

  /* ---------- storage ---------- */
  let dbp = null;
  const idb = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open('ecpdf', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = (mode, fn) => idb().then(db => new Promise((res, rej) => { const t = db.transaction('f', mode); const q = fn(t.objectStore('f')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  const put = (k, v) => tx('readwrite', s => s.put(v, k));
  const get = k => tx('readonly', s => s.get(k));
  const del = k => tx('readwrite', s => s.delete(k));
  let have = null;   // Set of loaded slots
  EC.pdfSlots = async () => { if (!have) { try { have = new Set(await tx('readonly', s => s.getAllKeys())); } catch (e) { have = new Set(); } } return have; };

  /* ---------- pdf.js ---------- */
  let libp = null;
  const lib = () => libp || (libp = import(abs('vendor/pdfjs/pdf.min.mjs')).then(L => { L.GlobalWorkerOptions.workerSrc = abs('vendor/pdfjs/pdf.worker.min.mjs'); return L; }));
  const docs = {};
  async function openData(data) {
    const L = await lib();
    return L.getDocument({ data, standardFontDataUrl: abs('vendor/pdfjs/standard_fonts/'), isEvalSupported: false }).promise;
  }
  async function doc(slot) {
    if (!docs[slot]) docs[slot] = get(slot).then(b => { if (!b) throw new Error('not loaded'); return b.arrayBuffer(); }).then(buf => openData(new Uint8Array(buf)));
    return docs[slot];
  }

  /* identify a picked file by its page count, store it */
  async function addFiles(files, onMsg) {
    const T = TOC(), byPages = {};
    Object.keys(SLOTS).forEach(s => { if (T[s]) byPages[T[s].pages] = s; });
    const done = [], bad = [];
    for (const f of files) {
      try {
        onMsg && onMsg('Reading ' + f.name + '…');
        const buf = await f.arrayBuffer();
        const d = await openData(new Uint8Array(buf.slice(0)));
        const slot = byPages[d.numPages];
        d.destroy();
        if (!slot) { bad.push(f.name); continue; }
        await put(slot, new Blob([buf], { type: 'application/pdf' }));
        delete docs[slot];
        (await EC.pdfSlots()).add(slot);
        done.push(SLOTS[slot]);
      } catch (e) { console.error(e); bad.push(f.name); }
    }
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    return { done, bad };
  }

  /* chapters of a zone, with the slot (file) each one lives in */
  EC.stdChapters = z => {
    const T = TOC(); const out = [];
    if (z === 'ec2' && T.ec2il) T.ec2il.chapters.forEach(c => out.push(Object.assign({ slot: 'ec2il' }, c)));
    if (T[z]) T[z].chapters.forEach(c => out.push(Object.assign({ slot: z }, c)));
    return out;
  };
  // PDF page of a library item (EC2 stores PDF pages; the others printed EN pages; IL items by clause)
  const ILPAGE = { ec1: { 'eq:NA.1': 52, 'eq:NA.2': 52, 'tab:NA.2': 51, 'tab:NA.3': 53, 'tab:NA.4': 53, 'tab:NA.5': 53 } };
  EC.stdPage = (e, z, kind) => {
    const T = TOC()[z]; if (!T) return null;
    const fix = ILPAGE[z] && kind && ILPAGE[z][kind + ':' + e.n];
    if (fix) return { slot: z, page: fix };
    if (e.p) return { slot: z, page: +e.p + (T.off || 0) };
    const il = T.chapters.find(c => c.k === 'IL');
    const s = il && (il.secs.find(s => s[0] === e.cl) || il.secs.find(s => e.cl && String(e.cl).startsWith(s[0])));
    return s ? { slot: z, page: s[2] } : null;
  };
  EC.stdHref = (z, slot, page) => { const ch = EC.stdChapters(z).find(c => c.slot === slot && page >= c.p0 && page <= c.p1); return ch ? `#/${z}/std/${ch.k}?p=${page}` : null; };

  /* ---------- "load your PDFs" card ---------- */
  EC.stdLoadCard = function (z, after) {
    const id = 'pdfpick' + Math.random().toString(36).slice(2, 7);
    setTimeout(() => {
      const inp = document.getElementById(id); if (!inp) return;
      const msg = inp.closest('.pdf-load').querySelector('.pl-msg');
      inp.addEventListener('change', async () => {
        const r = await addFiles([...inp.files], t => msg.textContent = t);
        msg.innerHTML = (r.done.length ? '✓ ' + r.done.join(', ') : '') + (r.bad.length ? `<br><span class="bad">${EC.isHe && EC.isHe() ? 'לא זוהה' : 'Not recognised'}: ${esc(r.bad.join(', '))}</span>` : '');
        if (r.done.length && after) after();
      });
    });
    return `<div class="pdf-load card"><b>📄 Read the standard itself</b>
      <p class="muted small">${EC.isHe && EC.isHe()
        ? `בחר את קובץ ה-PDF מ-Files (גם OneDrive עובד). ${z === 'ec2' ? 'EN-1992-1-1.pdf והמבוא הישראלי. ' : z ? '<span dir="ltr">' + esc(SLOTS[z]) + '</span>. ' : 'אפשר לבחור את כולם בבת אחת. '}הקבצים נשמרים רק במכשיר הזה ועובדים גם בלי רשת.`
        : `Pick the PDF${z ? '' : 's'} from Files (OneDrive works). ${z === 'ec2' ? 'EN-1992-1-1.pdf and the Israeli introduction. ' : z ? esc(SLOTS[z]) + '. ' : 'You can select all of them at once. '}They stay on this device only and work offline.`}</p>
      <label class="btn acc">Choose PDF files<input id="${id}" type="file" accept="application/pdf" multiple hidden></label><div class="pl-msg small"></div></div>`;
  };

  /* ---------- chapter list (inside the Read page) ---------- */
  EC.stdListHTML = async function (z) {
    const s = await EC.pdfSlots(), chs = EC.stdChapters(z);
    if (!chs.length) return '';
    const need = [...new Set(chs.map(c => c.slot))].filter(x => !s.has(x));
    const rows = chs.filter(c => s.has(c.slot)).map(c => `<a class="read-item" href="#/${z}/std/${encodeURIComponent(c.k)}"><span class="ri-n">${c.k === 'IL' ? '🇮🇱' : esc(c.k)}</span><b>${esc(c.t.replace(/^Annex [A-Z]\d? — /, ''))}</b><em>${c.p1 - c.p0 + 1} p</em></a>`).join('');
    return `<h2 class="grp">📄 The standard</h2>${rows ? `<div class="read-list">${rows}</div>` : ''}${need.length ? EC.stdLoadCard(need.length === 1 ? need[0] : z, () => EC.route && EC.route()) : ''}`;
  };

  /* ---------- the chapter reader ---------- */
  let cleanup = null;
  EC.pageStd = async function (root, z, k, q) {
    if (cleanup) { cleanup(); cleanup = null; }
    const chs = EC.stdChapters(z), i = chs.findIndex(c => c.k === k), c = chs[i];
    if (!c) { root.innerHTML = '<p class="muted">Chapter not found.</p>'; return; }
    const s = await EC.pdfSlots();
    const prev = chs[i - 1], next = chs[i + 1];
    root.innerHTML = `<div class="std-bar">
        <a class="btn sm ghost" href="#/${z}/read" title="Back">‹</a>
        <div class="std-t"><b>${c.k === 'IL' ? '' : esc(c.k) + ' · '}${esc(c.t.replace(/^Annex [A-Z]\d? — /, c.k.length < 3 && /[A-Z]/.test(c.k) ? 'Annex ' + c.k + ' — ' : ''))}</b><span class="muted small std-pg"></span></div>
        ${c.secs.length ? '<button class="btn sm" data-sec>§ Sections</button>' : ''}
        <button class="btn sm" data-z="-1">−</button><button class="btn sm" data-z="1">+</button>
      </div>
      <div class="std-secs" hidden>${c.secs.map(x => `<button data-go="${x[2]}"><span class="sn">${esc(x[0])}</span><span dir="auto">${esc(x[1])}</span></button>`).join('')}</div>
      <div class="std-wrap"><div class="std-pages"></div></div>
      <div class="read-nav">${prev ? `<a class="btn" href="#/${z}/std/${encodeURIComponent(prev.k)}">‹ ${esc(prev.k === 'IL' ? 'IL' : prev.k)}</a>` : '<span></span>'}${next ? `<a class="btn acc" href="#/${z}/std/${encodeURIComponent(next.k)}">${esc(next.k)} ›</a>` : ''}</div>`;
    if (!s.has(c.slot)) { $('.std-pages', root).innerHTML = EC.stdLoadCard(c.slot, () => EC.pageStd(root, z, k, q)); return; }
    const box = $('.std-pages', root), secs = $('.std-secs', root), pgLab = $('.std-pg', root);
    let d;
    try { d = await doc(c.slot); } catch (e) { box.innerHTML = '<p class="bad">Could not open the PDF. Load it again.</p>' + EC.stdLoadCard(c.slot); return; }
    const p1v = (await d.getPage(c.p0)).getViewport({ scale: 1 });
    let zoom = EC.store.get('stdzoom', 1);
    const pages = [];
    for (let p = c.p0; p <= c.p1; p++) {
      const el = document.createElement('div');
      el.className = 'pg'; el.dataset.p = p;
      el.style.aspectRatio = `${p1v.width} / ${p1v.height}`;
      el.innerHTML = `<span class="pg-n">${p}</span>`;
      box.appendChild(el); pages.push(el);
    }
    const applyZoom = () => { box.style.width = (100 * zoom) + '%'; pages.forEach(el => { el._w = 0; }); vis.forEach(render); };
    const vis = new Set();
    let busy = Promise.resolve();
    function render(el) {
      busy = busy.then(async () => {
        if (!vis.has(el)) return;
        const w = Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1));
        if (el._w === w) return;
        const page = await d.getPage(+el.dataset.p);
        const v0 = page.getViewport({ scale: 1 }), vp = page.getViewport({ scale: w / v0.width });
        const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
        await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
        if (!vis.has(el)) return;
        const old = el.querySelector('canvas'); if (old) old.remove();
        el.prepend(cv); el._w = w; page.cleanup();
      }).catch(e => console.error(e));
    }
    const io = new IntersectionObserver(ents => ents.forEach(en => {
      const el = en.target;
      if (en.isIntersecting) { vis.add(el); render(el); }
      else { vis.delete(el); const cv = el.querySelector('canvas'); if (cv) { cv.width = cv.height = 0; cv.remove(); } el._w = 0; }
    }), { root: document.getElementById('view'), rootMargin: '1200px 0px' });
    pages.forEach(el => io.observe(el));
    // page indicator
    const io2 = new IntersectionObserver(ents => ents.forEach(en => { if (en.isIntersecting) pgLab.textContent = `p. ${+en.target.dataset.p - c.p0 + 1} / ${pages.length}`; }), { root: document.getElementById('view'), rootMargin: '-45% 0px -50% 0px' });
    pages.forEach(el => io2.observe(el));
    applyZoom();
    const goPage = p => { const el = pages[p - c.p0]; if (el) { const sc = document.getElementById('view'); sc.scrollTo(0, el.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 60); } };
    root.addEventListener('click', ev => {
      const t = ev.target;
      if (t.closest('[data-sec]')) { secs.hidden = !secs.hidden; return; }
      const g = t.closest('[data-go]'); if (g) { secs.hidden = true; goPage(+g.dataset.go); return; }
      const zb = t.closest('[data-z]'); if (zb) { zoom = Math.max(1, Math.min(2.5, Math.round((zoom + 0.25 * zb.dataset.z) * 100) / 100)); EC.store.set('stdzoom', zoom); applyZoom(); }
    });
    if (q && q.p) setTimeout(() => goPage(+q.p), 50);
    else if (q && q.s) { const x = c.secs.find(x => x[0] === q.s); if (x) setTimeout(() => goPage(x[2]), 50); }
    const onR = () => { pages.forEach(el => el._w = 0); vis.forEach(render); };
    window.addEventListener('resize', onR);
    cleanup = () => { io.disconnect(); io2.disconnect(); window.removeEventListener('resize', onR); pages.forEach(el => { const cv = el.querySelector('canvas'); if (cv) cv.width = cv.height = 0; }); };
  };
  EC.stdCleanup = () => { if (cleanup) { cleanup(); cleanup = null; } };

  /* ---------- manage stored PDFs (About page) ---------- */
  EC.stdManageHTML = async function () {
    const s = await EC.pdfSlots();
    return Object.keys(SLOTS).map(k => `<li>${s.has(k) ? '✓' : '—'} ${esc(SLOTS[k])}${s.has(k) ? ` <button class="btn sm" data-pdfdel="${k}">Remove</button>` : ''}</li>`).join('');
  };
  document.addEventListener('click', async ev => {
    const b = ev.target.closest('[data-pdfdel]'); if (!b) return;
    if (!confirm('Remove this PDF from the device?')) return;
    await del(b.dataset.pdfdel); (await EC.pdfSlots()).delete(b.dataset.pdfdel); delete docs[b.dataset.pdfdel]; b.parentElement.firstChild.textContent = '— '; b.remove();
  });
})(window.EC);
