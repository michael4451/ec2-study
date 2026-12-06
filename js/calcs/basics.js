/* Basics: shared parameter builders, plot helper, Materials, Cover */
(function (EC) {
  'use strict';
  const f = EC.f;

  /* ---------- shared parameter builders ---------- */
  EC.P = {
    cls: (v) => ({ k: 'cls', type: 'select', label: 'Concrete class', options: EC.CLASSES, v: v || 'C30/37', ref: '[[tab:5.1]]' }),
    fyk: (v) => ({ k: 'fyk', type: 'select', label: 'Reinforcing steel', options: Object.entries(EC.STEELS).map(([t, v]) => ({ t, v })), v: v || 500, ref: '[[tab:5.4]]', quiz: false }),
    bar: (k, label, v, sym) => ({ k, type: 'select', label, sym: sym || 'φ', options: EC.BARS.map(b => ({ v: b, t: '⌀' + b })), v, chipsMax: 0 }),
    num: (k, label, sym, unit, min, max, step, v, extra) => Object.assign({ k, label, sym, unit, min, max, step, v }, extra || {})
  };
  EC.mats = p => ({ c: EC.concrete(EC.fckOf(p.cls), { ktc: p.ktc, kE: p.kE, gC: p.gC }), s: EC.steel(p.fyk, { gS: p.gS }) });

  /* ---------- simple x-y plot ---------- */
  EC.plot = function (o) {
    const W = o.w || 600, H = o.h || 300, L = 56, R = 18, T = 16, B = 40;
    const [x0, x1] = o.xr, [y0, y1] = o.yr;
    const X = x => L + (x - x0) / (x1 - x0) * (W - L - R), Y = y => H - B - (y - y0) / (y1 - y0) * (H - T - B);
    let g = '';
    const ticks = (a, b, n) => { const st = niceStep((b - a) / n); const r = []; for (let v = Math.ceil(a / st) * st; v <= b + 1e-9; v += st) r.push(+v.toFixed(10)); return r; };
    ticks(x0, x1, o.xt || 6).forEach(v => { g += `<line class="grid" x1="${X(v)}" y1="${T}" x2="${X(v)}" y2="${H - B}"/><text class="tk" x="${X(v)}" y="${H - B + 15}" text-anchor="middle">${o.xf ? o.xf(v) : v}</text>`; });
    ticks(y0, y1, o.yt || 5).forEach(v => { g += `<line class="grid" x1="${L}" y1="${Y(v)}" x2="${W - R}" y2="${Y(v)}"/><text class="tk" x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${o.yf ? o.yf(v) : v}</text>`; });
    if (x0 < 0 && x1 > 0) g += `<line class="ax" x1="${X(0)}" y1="${T}" x2="${X(0)}" y2="${H - B}"/>`;
    if (y0 < 0 && y1 > 0) g += `<line class="ax" x1="${L}" y1="${Y(0)}" x2="${W - R}" y2="${Y(0)}"/>`;
    (o.series || []).forEach(s => {
      const d = s.pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ',' + Y(p[1]).toFixed(1)).join(' ');
      g += `<path class="ser ${s.cls || ''}" d="${d}${s.close ? ' Z' : ''}"/>`;
    });
    (o.marks || []).forEach(m => { g += `<circle class="mk ${m.cls || ''}" cx="${X(m.x)}" cy="${Y(m.y)}" r="${m.r || 5}"/>` + (m.t ? `<text class="sm" x="${X(m.x) + 8}" y="${Y(m.y) - 8}">${m.t}</text>` : ''); });
    (o.vlines || []).forEach(v => { g += `<line class="vl" x1="${X(v.x)}" y1="${T}" x2="${X(v.x)}" y2="${H - B}"/><text class="sm" x="${X(v.x) + 4}" y="${T + 12}">${v.t || ''}</text>`; });
    let lg = ''; (o.series || []).filter(s => s.label).forEach((s, i) => { lg += `<g transform="translate(${L + 12},${T + 8 + i * 17})"><line class="ser ${s.cls || ''}" x1="0" y1="0" x2="22" y2="0"/><text class="sm" x="28" y="4">${s.label}</text></g>`; });
    g += `<text class="cap" x="${(L + W - R) / 2}" y="${H - 6}" text-anchor="middle">${o.xl || ''}</text><text class="cap" transform="translate(14,${(T + H - B) / 2}) rotate(-90)" text-anchor="middle">${o.yl || ''}</text>`;
    return EC.svgFix(`<svg class="dg plot" viewBox="0 0 ${W} ${H}">${g}${lg}</svg>`);
  };
  function niceStep(r) { const p = Math.pow(10, Math.floor(Math.log10(r))); const n = r / p; return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p; }

  /* ================= Materials ================= */
  EC.register({
    id: 'materials', group: 'Basics', title: 'Materials — concrete & steel',
    desc: 'Design strengths, modulus and stress–strain relations (5.1, 5.2, 8.1.2). Change the class and watch the curves.',
    params: [
      EC.P.cls(),
      { k: 'ktc', type: 'select', label: 'k<sub>tc</sub> (load duration / age)', options: [{ v: 1.0, t: '1.00 (t<sub>ref</sub>≤28 d)' }, { v: 0.85, t: '0.85 (other)' }], v: 1.0, ref: '[[eq:5.3]]' },
      EC.P.num('kE', 'k<sub>E</sub> aggregate factor', 'k<sub>E</sub>', '', 5000, 13000, 250, 9500, { ref: '[[eq:5.1]]', help: '9 500 for quartzite aggregate (5.1.4)' }),
      EC.P.num('gC', 'Partial factor concrete', 'γ<sub>C</sub>', '', 1.0, 1.8, 0.05, 1.5, { ref: '[[tab:4.3]]' }),
      EC.P.fyk(),
      EC.P.num('gS', 'Partial factor steel', 'γ<sub>S</sub>', '', 1.0, 1.3, 0.05, 1.15, { ref: '[[tab:4.3]]' })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      // curves
      const pr = [], nl = [], blk = [];
      for (let e = 0; e <= 3.5001; e += 0.05) pr.push([e, EC.sigmaPR(e / 1000, c.fcd)]);
      for (let e = 0; e <= c.ecu1 * 1000 + 1e-9; e += 0.05) nl.push([e, Math.max(0, EC.sigmaNL(e / 1000, c))]);
      const svg = EC.plot({ xr: [0, 4], yr: [0, Math.ceil(c.fcm / 10) * 10 + 5], xl: 'strain ε<sub>c</sub> [‰]', yl: 'stress σ<sub>c</sub> [MPa]',
        series: [{ pts: nl, cls: 's2', label: 'Formula (5.6) non-linear, mean (analysis)' }, { pts: pr, cls: 's1', label: 'Formula (8.4) parabola–rectangle, design' }, { pts: [[0, 0], [0, c.fcd], [3.5, c.fcd], [3.5, 0]], cls: 's3 dash', label: 'f<tspan class="sub">cd</tspan> level / εcu = 3.5‰' }],
        marks: [{ x: c.ec1 * 1000, y: c.fcm, t: 'ε<tspan class="sub">c1</tspan>, f<tspan class="sub">cm</tspan>' }, { x: 2, y: c.fcd, t: 'ε<tspan class="sub">c2</tspan>=2‰', cls: 'b' }] });
      const steps = [
        { h: 'Mean compressive strength', html: `f<sub>cm</sub> = f<sub>ck</sub> + 8 = ${c.fck} + 8 = <b>${c.fcm} MPa</b> ${EC.tab('5.1')}` },
        { h: 'Mean tensile strength', html: `f<sub>ctm</sub> = ${c.fck <= 50 ? '0.3·f<sub>ck</sub><sup>2/3</sup>' : '1.1·f<sub>ck</sub><sup>1/3</sup>'} = <b>${f(c.fctm, 2)} MPa</b>; f<sub>ctk,0.05</sub> = 0.7·f<sub>ctm</sub> = ${f(c.fctk05, 2)} MPa ${EC.tab('5.1')}` },
        { h: 'Modulus of elasticity', eq: '5.1', html: `E<sub>cm</sub> = k<sub>E</sub>·f<sub>cm</sub><sup>1/3</sup> = ${p.kE}·${c.fcm}<sup>1/3</sup> = <b>${f(c.Ecm, 0)} MPa</b>` },
        { h: 'Brittleness factor η<sub>cc</sub>', eq: '5.4', html: `η<sub>cc</sub> = (f<sub>ck,ref</sub>/f<sub>ck</sub>)<sup>1/3</sup> = (40/${c.fck})<sup>1/3</sup> ≤ 1.0 → <b>${f(c.etacc, 3)}</b>` },
        { h: 'Design compressive strength', eq: '5.3', html: `f<sub>cd</sub> = η<sub>cc</sub>·k<sub>tc</sub>·f<sub>ck</sub>/γ<sub>C</sub> = ${f(c.etacc, 3)}·${p.ktc}·${c.fck}/${p.gC} = <b>${f(c.fcd, 2)} MPa</b>` },
        { h: 'Design tensile strength', eq: '5.5', html: `f<sub>ctd</sub> = k<sub>tt</sub>·f<sub>ctk,0.05</sub>/γ<sub>C</sub> = ${c.ktt}·${f(c.fctk05, 2)}/${p.gC} = <b>${f(c.fctd, 2)} MPa</b>` },
        { h: 'Strain at peak & ultimate strain (analysis curve)', eq: ['5.9', '5.10'], html: `ε<sub>c1</sub> = 0.7·f<sub>cm</sub><sup>1/3</sup> ≤ 2.8‰ → <b>${f(c.ec1 * 1000, 2)}‰</b>; ε<sub>cu1</sub> = <b>${f(c.ecu1 * 1000, 2)}‰</b>` },
        { h: 'Design curve for sections (8.1.2)', eq: '8.4', html: `Parabola–rectangle with ε<sub>c2</sub> = 2.0‰, ε<sub>cu</sub> = 3.5‰, or rectangular block x<sub>sb</sub> = 0.8x<sub>u</sub> at f<sub>cd</sub> ${EC.fig('8.2')}` },
        { h: 'Steel design yield strength', eq: '5.11', html: `f<sub>yd</sub> = f<sub>yk</sub>/γ<sub>S</sub> = ${p.fyk}/${p.gS} = <b>${f(s.fyd, 1)} MPa</b>; ε<sub>yd</sub> = f<sub>yd</sub>/E<sub>s</sub> = <b>${f(s.eyd * 1000, 3)}‰</b> (E<sub>s</sub> = 200 GPa) ${EC.fig('5.2')}` }
      ];
      return {
        svg, steps,
        out: [
          { l: 'f<sub>cd</sub>', v: c.fcd, u: 'MPa', dp: 2, q: 1, big: 1 },
          { l: 'η<sub>cc</sub>', v: c.etacc, u: '', dp: 3, q: 1 },
          { l: 'f<sub>ctm</sub>', v: c.fctm, u: 'MPa', dp: 2, q: 1 },
          { l: 'f<sub>ctd</sub>', v: c.fctd, u: 'MPa', dp: 2, q: 1 },
          { l: 'E<sub>cm</sub>', v: c.Ecm, u: 'MPa', dp: 0, q: 1 },
          { l: 'f<sub>yd</sub>', v: s.fyd, u: 'MPa', dp: 1, q: 1 },
          { l: 'ε<sub>yd</sub>', v: s.eyd * 1000, u: '‰', dp: 3 }
        ],
        checks: [{ l: 'η<sub>cc</sub> reduction active (f<sub>ck</sub> &gt; 40)', ok: true, txt: c.fck > 40 ? 'yes' : 'no (η<sub>cc</sub>=1)' }],
        notes: ['Unlike EN 1992-1-1:2004 (α<sub>cc</sub>, λ, η varying with class), the 2023 edition puts the high-strength brittleness into η<sub>cc</sub> [[eq:5.4]] and keeps ε<sub>c2</sub> = 2‰, ε<sub>cu</sub> = 3.5‰ and the 0.8x block for all classes.']
      };
    },
    learn: `<h2>Why this matters</h2><p>Every design check starts with the design strengths. In the 2023 code:</p>
<ol><li><b>Table 5.1</b> gives f<sub>ck</sub>, f<sub>cm</sub> = f<sub>ck</sub>+8, f<sub>ctm</sub> and the fractiles.{{tab:5.1}}</li>
<li><b>Modulus</b> — indicative: {{eq:5.1}}</li>
<li><b>Design compressive strength</b> — f<sub>cd</sub> includes η<sub>cc</sub> (brittleness of high strength concrete) and k<sub>tc</sub> (age / sustained load):{{eq:5.3}}{{eq:5.4}}</li>
<li><b>Design tensile strength</b>:{{eq:5.5}}</li>
<li><b>Partial factors</b> (persistent/transient): γ<sub>C</sub> = 1.5, γ<sub>S</sub> = 1.15, γ<sub>V</sub> = 1.4 (shear/punching without links).{{tab:4.3}}</li></ol>
<h2>Stress–strain</h2><p>For <b>structural analysis</b> (non-linear): {{eq:5.6}}{{eq:5.7}}{{eq:5.8}}{{fig:5.1}}</p>
<p>For <b>cross-section design</b> (8.1.2): parabola–rectangle with ε<sub>c2</sub> = 2‰, ε<sub>cu</sub> = 3.5‰, or the rectangular block of depth 0.8x<sub>u</sub> at f<sub>cd</sub>:{{eq:8.4}}{{fig:8.2}}</p>
<h2>Reinforcing steel</h2>{{eq:5.11}}{{fig:5.2}}{{tab:5.4}}{{tab:5.5}}
<div class="tip">Memory hook: <b>fcd = ηcc·ktc·fck/1.5</b>, <b>fyd = fyk/1.15</b>, <b>ηcc = (40/fck)^⅓ ≤ 1</b>. For C30/37: fcd = 20.0 MPa; for C50/60: ηcc = 0.928 → fcd = 30.9 MPa.</div>`
  });

  /* ================= Cover ================= */
  const T63 = { // ERC → [XC1 50,100, XC2 50,100, XC3 50,100, XC4 50,100]
    'XRC 0,5': [10, 10, 10, 10, 10, 10, 10, 10], 'XRC 1': [10, 10, 10, 10, 10, 15, 10, 15], 'XRC 2': [10, 15, 10, 15, 15, 25, 15, 25],
    'XRC 3': [10, 15, 15, 20, 20, 30, 20, 30], 'XRC 4': [10, 20, 15, 25, 25, 35, 25, 40], 'XRC 5': [15, 25, 20, 30, 25, 45, 30, 45],
    'XRC 6': [15, 25, 25, 35, 35, 55, 40, 55], 'XRC 7': [15, 30, 25, 40, 40, 60, 45, 60]
  };
  const T64 = { // ERC → [XS1/XD1 50,100, XS2/XD2 50,100, XS3/XD3 50,100]
    'XRDS 0,5': [20, 20, 20, 30, 30, 40], 'XRDS 1': [20, 25, 25, 35, 35, 45], 'XRDS 1,5': [25, 30, 30, 40, 40, 50], 'XRDS 2': [25, 30, 35, 45, 45, 55],
    'XRDS 3': [30, 35, 40, 50, 55, 65], 'XRDS 4': [30, 40, 50, 60, 60, 80], 'XRDS 5': [35, 45, 60, 70, 70, null], 'XRDS 6': [40, 50, 65, 80, null, null],
    'XRDS 8': [45, 55, 75, null, null, null], 'XRDS 10': [50, 65, 80, null, null, null]
  };
  EC.register({
    id: 'cover', group: 'Basics', title: 'Concrete cover',
    desc: 'Nominal cover c<sub>nom</sub> = c<sub>min</sub> + Δc<sub>dev</sub> with durability (Tables 6.3/6.4) and bond (Table 6.5) requirements.',
    params: [
      { k: 'xc', type: 'select', label: 'Exposure — carbonation', options: ['none', 'XC1', 'XC2', 'XC3', 'XC4'], v: 'XC3', ref: '[[tab:6.1]]' },
      { k: 'erc', type: 'select', label: 'ERC (carbonation)', options: Object.keys(T63), v: 'XRC 3', ref: '[[tab:6.3]]', when: p => p.xc !== 'none' },
      { k: 'xs', type: 'select', label: 'Exposure — chlorides', options: ['none', 'XS1', 'XS2', 'XS3', 'XD1', 'XD2', 'XD3'], v: 'none' },
      { k: 'ercd', type: 'select', label: 'ERC (chlorides)', options: Object.keys(T64), v: 'XRDS 2', ref: '[[tab:6.4]]', when: p => p.xs !== 'none' },
      { k: 'life', type: 'select', label: 'Design service life', options: [{ v: 50, t: '50 years' }, { v: 100, t: '100 years' }], v: 50 },
      EC.P.bar('phi', 'Largest bar (main or link layer)', 16),
      { k: 'dup', type: 'select', label: 'D<sub>upper</sub> &gt; 32 mm?', options: [{ v: 0, t: 'no' }, { v: 1, t: 'yes (+5 mm)' }], v: 0, ref: '[[tab:6.5]]' },
      EC.P.num('sumdc', 'Σ adjustments Δc (life ≤30 y, special curing, abrasion…)', 'ΣΔc', 'mm', -15, 20, 5, 0, { ref: '[[eq:6.2]]' }),
      { k: 'dev', type: 'select', label: 'Δc<sub>dev</sub> (Table 6.7)', options: [{ v: 10, t: '10 — tolerance class 1' }, { v: 5, t: '5 — class 2 / QA' }, { v: 0, t: '0 — measured' }, { v: 40, t: '40 — against prepared ground' }, { v: 75, t: '75 — directly against soil' }], v: 10, ref: '[[tab:6.7]]' }
    ],
    compute(p) {
      const col = { XC1: 0, XC2: 2, XC3: 4, XC4: 6 }[p.xc];
      const li = p.life === 100 ? 1 : 0;
      const cC = p.xc === 'none' ? 0 : T63[p.erc][col + li];
      const cS = p.xs === 'none' ? 0 : (T64[p.ercd][{ XS1: 0, XD1: 0, XS2: 2, XD2: 2, XS3: 4, XD3: 4 }[p.xs] + li]);
      const steps = [];
      if (p.xc !== 'none') steps.push({ h: 'Durability cover — carbonation', refs: '[[tab:6.3]]', html: `${p.xc}, ${p.erc}, ${p.life} y → c<sub>min,dur</sub> = <b>${cC} mm</b>` });
      if (p.xs !== 'none') steps.push({ h: 'Durability cover — chlorides', refs: '[[tab:6.4]]', html: cS == null ? 'Combination not permitted (—) in Table 6.4: choose a better ERC.' : `${p.xs}, ${p.ercd}, ${p.life} y → c<sub>min,dur</sub> = <b>${cS} mm</b>` });
      const cdur = Math.max(cC, cS || 0);
      const cb = p.phi + (p.dup ? 5 : 0);
      steps.push({ h: 'Bond requirement', refs: '[[tab:6.5]]', html: `c<sub>min,b</sub> = φ${p.dup ? ' + 5' : ''} = <b>${cb} mm</b>` });
      const cmin = Math.max(cdur + p.sumdc, cb, 10);
      steps.push({ h: 'Minimum cover', eq: '6.2', html: `c<sub>min</sub> = max{c<sub>min,dur</sub> + ΣΔc; c<sub>min,b</sub>; 10} = max{${cdur} + ${p.sumdc}; ${cb}; 10} = <b>${cmin} mm</b>` });
      const cnom = cmin + p.dev;
      steps.push({ h: 'Nominal cover', eq: '6.1', html: `c<sub>nom</sub> = c<sub>min</sub> + Δc<sub>dev</sub> = ${cmin} + ${p.dev} = <b>${cnom} mm</b>` });
      // drawing
      const S = EC.svg; let g = '';
      g += `<rect class="conc" x="40" y="30" width="300" height="200"/>`;
      g += `<rect class="cov" x="40" y="${230 - cnom * 1.6}" width="300" height="${cnom * 1.6}"/>`;
      const r = p.phi * 0.8;
      for (let i = 0; i < 5; i++) g += S.bar(80 + i * 55, 230 - cnom * 1.6 - r, r);
      g += S.dimV(360, 230 - cnom * 1.6, 230, 'c<tspan class="sub">nom</tspan> = ' + cnom + ' mm');
      g += S.dimV(420, 230 - cmin * 1.6, 230, 'c<tspan class="sub">min</tspan> = ' + cmin);
      g += S.t(60, 22, 'cover measured to the outermost bar surface (incl. links)', 'class="sm"');
      return {
        svg: S.wrap(560, 260, g), steps,
        out: [{ l: 'c<sub>min,dur</sub>', v: cdur, u: 'mm', dp: 0, q: 1 }, { l: 'c<sub>min</sub>', v: cmin, u: 'mm', dp: 0, q: 1 }, { l: 'c<sub>nom</sub>', v: cnom, u: 'mm', dp: 0, q: 1, big: 1 }],
        checks: [{ l: 'Chloride table cell allowed', ok: cS !== null, txt: cS === null ? 'not allowed' : 'ok' }],
        notes: ['Exposure Resistance Classes (ERC) are new in 2023: the concrete is specified by its tested carbonation (XRC) or chloride (XRDS) resistance, and the cover follows from it. Adjustments ΣΔc include −5 mm for ≤30 years design life (6.5.2.2(2)).']
      };
    },
    learn: `<h2>Procedure (6.5)</h2><ol>
<li>Select the exposure class (Table 6.1) and the <b>Exposure Resistance Class</b> of the concrete.{{tab:6.1}}</li>
<li>Read c<sub>min,dur</sub> from Table 6.3 (carbonation) or 6.4 (chlorides).{{tab:6.3}}{{tab:6.4}}</li>
<li>Bond: c<sub>min,b</sub> = φ (bundles: φ<sub>b</sub>), +5 mm when D<sub>upper</sub> &gt; 32 mm.{{tab:6.5}}</li>
<li>Combine: {{eq:6.2}}</li><li>Add the execution allowance: {{eq:6.1}}{{tab:6.7}}</li></ol>
<div class="tip">Remember: cast against prepared ground (blinding) → Δc<sub>dev</sub> = 40 mm; directly against soil → 75 mm.</div>`
  });
})(window.EC);
