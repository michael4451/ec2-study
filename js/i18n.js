/* Hebrew mode.
   - EC.T(html): translates a calculator field (exact match first, then phrase-by-phrase outside tags; <sub>/<sup> untouched).
   - A DOM pass translates the remaining interface text (exact strings, then phrases) as pages render.
   - Long texts (Learn pages, reading notes, missions) have full Hebrew versions in js/he/*.js. */
(function (EC) {
  'use strict';
  const HE = EC.HE = EC.HE || {};
  ['dict', 'phr', 'learn', 'read', 'mis'].forEach(k => { HE[k] = HE[k] || {}; });
  let lang = 'en';
  try { lang = JSON.parse(localStorage.getItem('ec2app:lang')) || 'en'; } catch (e) {}
  EC.lang = lang;
  EC.isHe = () => EC.lang === 'he';
  EC.setLang = l => { try { localStorage.setItem('ec2app:lang', JSON.stringify(l)); } catch (e) {} location.reload(); };

  const norm = s => String(s).replace(/\s+/g, ' ').trim();
  const HEB = /[֐-׿]/;
  let rx = null;
  function buildRx() {
    const P = HE._P = Object.assign({}, HE.uiPhr || {}, HE.phr);
    const keys = Object.keys(P).filter(k => P[k] != null).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    rx = keys.length ? new RegExp('(?<![A-Za-z\\u0590-\\u05FF])(' + keys.join('|') + ')(?![A-Za-z])', 'g') : /$^/;
  }
  const phrase = t => { if (!rx) buildRx(); return t.replace(rx, m => HE._P[m]); };
  let dictN = null;   // normalised-key dictionary
  const dict = k => { if (!dictN) { dictN = {}; for (const key in HE.dict) dictN[norm(key)] = HE.dict[key]; } return dictN[k]; };

  const cache = new Map();
  EC.T = function (s) {
    if (lang !== 'he' || s == null || s === '') return s;
    s = String(s);
    const hit = dict(norm(s));
    if (hit != null) return /<(option|title)/.test(hit) ? hit : String(hit).replace(/\((\d+(?:\.\d+)*(?:\(\d+\))?[a-z]?)\)/g, '<span dir="ltr">($1)</span>');
    if (cache.has(s)) return cache.get(s);
    let depth = 0;
    const out = s.replace(/(<[^>]+>)|([^<]+)/g, (m, tag, txt) => {
      if (tag) { if (/^<(sub|sup)\b/i.test(tag)) depth++; else if (/^<\/(sub|sup)>/i.test(tag)) depth = Math.max(0, depth - 1); return tag; }
      return depth ? txt : txt.replace(/\[\[[^\]]+\]\]|\{\{[^}]+\}\}|([^\[{]+)/g, (mm, plain) => plain ? phrase(plain) : mm);
    });
    const fin = HEB.test(out) ? out.replace(/\((\d+(?:\.\d+)*(?:\(\d+\))?[a-z]?)\)/g, '<span dir="ltr">($1)</span>') : out;
    if (cache.size > 5000) cache.clear();
    cache.set(s, fin);
    return fin;
  };
  // mission and reading texts
  EC.mT = (ms, f) => (lang === 'he' && HE.mis[ms.id] && HE.mis[ms.id][f]) || ms[f];
  EC.rT = (z, r, f) => (lang === 'he' && HE.read[z + ':' + r.id] && HE.read[z + ':' + r.id][f]) || r[f];

  if (lang !== 'he') return;
  document.documentElement.lang = 'he';
  document.documentElement.dir = 'rtl';

  /* ---- DOM pass for interface text ---- */
  const done = new WeakMap();
  const SKIP = 'svg, .katex, .notr, script, style, textarea, code, sub, sup, .eqi, .pg, [data-notr]';
  function trText(n) {
    const v = n.nodeValue;
    if (!v || done.get(n) === v || !/[A-Za-z]{2}/.test(v) || HEB.test(v)) return;
    const p = n.parentElement;
    if (!p || p.closest(SKIP)) { done.set(n, v); return; }
    const k = norm(v);
    let o = dict(k);
    if (o != null) o = v.replace(k, String(o).replace(/<[^>]+>/g, ''));
    else o = phrase(v).replace(/^(\s*[\d.–-]+) min(\s*)$/, '$1 דק׳$2').replace(/^(\s*\d+) p(\s*)$/, '$1 עמ׳$2');
    done.set(n, o);
    if (o !== v) n.nodeValue = o;
  }
  function trAttrs(el) {
    for (const a of ['title', 'placeholder', 'aria-label']) {
      const v = el.getAttribute && el.getAttribute(a);
      if (v && /[A-Za-z]{2}/.test(v) && !HEB.test(v)) { const d = dict(norm(v)); const o = d != null ? String(d).replace(/<[^>]+>/g, '') : phrase(v); if (o !== v) el.setAttribute(a, o); }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { trText(root); return; }
    if (root.nodeType !== 1) return;
    trAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trAttrs(n); }
  }
  const mo = new MutationObserver(muts => {
    for (const m of muts) {
      if (m.type === 'characterData') trText(m.target);
      else if (m.type === 'attributes') trAttrs(m.target);
      else m.addedNodes.forEach(walk);
    }
  });
  const start = () => { walk(document.body); mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title', 'placeholder'] }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start);
  const tObs = new MutationObserver(() => { const t = document.title, o = phrase(t); if (o !== t) document.title = o; });
  document.addEventListener('DOMContentLoaded', () => { const te = document.querySelector('title'); if (te) tObs.observe(te, { childList: true }); });
})(window.EC = window.EC || {});
