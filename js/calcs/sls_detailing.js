/* SLS (cracking, deflection) + detailing & other cases */
(function (EC) {
  'use strict';
  const f = EC.f, A = EC.area, P = EC.P;

  /* ================= Crack width ================= */
  EC.register({
    id: 'crack-width', group: 'Serviceability', title: 'Crack width — refined method (9.2.3)',
    desc: 'w<sub>k,cal</sub> = k<sub>w</sub>·k<sub>1/r</sub>·s<sub>r,m,cal</sub>·(ε<sub>sm</sub> − ε<sub>cm</sub>) for a rectangular section in bending, plus minimum reinforcement (9.2.2).',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      P.num('phc', 'Creep coefficient (long-term section)', 'φ(t,t<sub>0</sub>)', '', 0, 4, 0.1, 2.0, { ref: '[[eq:9.1]]', fixed: true }),
      { section: 'Section' },
      P.num('b', 'Width', 'b', 'mm', 150, 1500, 10, 300, { quiz: [250, 400] }),
      P.num('h', 'Height', 'h', 'mm', 150, 1500, 10, 600, { quiz: [450, 800] }),
      P.num('c', 'Clear cover to main bar', 'c', 'mm', 15, 80, 1, 40, { quiz: [30, 50] }),
      P.bar('phi', 'Bars', 20),
      P.num('n', 'Number of bars', 'n', '', 1, 14, 1, 4, { quiz: [3, 6] }),
      { section: 'Loading & limits' },
      P.num('Mqp', 'Quasi-permanent moment', 'M<sub>qp</sub>', 'kNm', 0, 1500, 1, 130, { quiz: [80, 220], px: 4 }),
      { k: 'kt', type: 'select', label: 'Load duration k<sub>t</sub>', options: [{ v: 0.4, t: '0.4 long-term' }, { v: 0.6, t: '0.6 short-term' }], v: 0.4, quiz: false },
      { k: 'kb', type: 'select', label: 'Bond k<sub>b</sub>', options: [{ v: 0.9, t: '0.9 good' }, { v: 1.2, t: '1.2 poor' }], v: 0.9, ref: '[[eq:9.18]]', quiz: false },
      { k: 'wlim', type: 'select', label: 'w<sub>lim,cal</sub> basis (Tables 9.1/9.2)', options: [{ v: 0.3, t: '0.30 durability (×k<sub>surf</sub>)' }, { v: 0.4, t: '0.40 appearance' }, { v: 0.2, t: '0.20 strict' }], v: 0.3, ref: '[[tab:9.2]]', quiz: false },
      P.num('cdur', 'c<sub>min,dur</sub> (for k<sub>surf</sub>)', 'c<sub>min,dur</sub>', 'mm', 10, 60, 5, 25, { fixed: true })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const Es = s.Es, kw = 1.7;
      const d = p.h - p.c - p.phi / 2, ay = p.c + p.phi / 2;
      const As = p.n * A(p.phi);
      const Eceff = 1.05 * c.Ecm / (1 + p.phc);
      const aeL = Es / Eceff, ae = Es / c.Ecm;
      const cr = EC.cracked(p.b, d, As, aeL);
      const M = p.Mqp * 1e6;
      const Mcr = c.fctm * p.b * p.h * p.h / 6;
      const cracked = M > Mcr;
      const ss = aeL * M * (d - cr.x) / cr.I;
      const hce = Math.min(ay + 5 * p.phi, 10 * p.phi, 3.5 * ay, p.h - cr.x, p.h / 2);
      const Ace = p.b * hce, rho = As / Ace;
      const fct = c.fctm;
      const de1 = (ss - p.kt * fct / rho * (1 + ae * rho)) / Es, de2 = (1 - p.kt) * ss / Es;
      const de = Math.max(de1, de2);
      const kfl = (p.h - hce) / p.h;
      const sr0 = 1.5 * p.c + kfl * p.kb * p.phi / (7.2 * rho);
      const srmax = 1.3 * (p.h - cr.x) / kw;
      const sr = Math.min(sr0, srmax);
      const k1r = (p.h - cr.x) / (p.h - ay - cr.x);
      const wk = cracked ? kw * k1r * sr * de : 0;
      const ksurf = p.wlim === 0.3 ? EC.clamp((p.c) / (10 + p.cdur), 1, 1.5) : 1;
      const wlim = p.wlim * ksurf;
      const kh = EC.clamp(0.8 - 0.6 * (Math.min(p.b, p.h) / 1000 - 0.3), 0.5, 0.8);
      const AsMin = 0.2 * kh * fct * p.b * p.h / s.fyk;
      const steps = [
        { h: 'Long-term modulus & modular ratio', eq: '9.1', html: `E<sub>c,eff</sub> = 1.05E<sub>cm</sub>/(1 + φ) = ${f(Eceff, 0)} MPa → α<sub>e,L</sub> = E<sub>s</sub>/E<sub>c,eff</sub> = ${f(aeL, 2)}` },
        { h: 'Cracking moment', html: `M<sub>cr</sub> = f<sub>ctm</sub>bh²/6 = ${f(Mcr / 1e6, 1)} kNm → ${cracked ? 'M<sub>qp</sub> &gt; M<sub>cr</sub>: section cracked' : '<b>uncracked</b> under M<sub>qp</sub> (w = 0)'}` },
        { h: 'Cracked elastic section', html: `bx²/2 = α<sub>e</sub>A<sub>s</sub>(d − x) → x = <b>${f(cr.x, 1)} mm</b>; I<sub>cr</sub> = ${f(cr.I / 1e6, 0)}·10⁶ mm⁴<br>σ<sub>s</sub> = α<sub>e</sub>M(d − x)/I<sub>cr</sub> = <b>${f(ss, 1)} MPa</b>` },
        { h: 'Effective tension area', refs: '[[fig:9.3]]', html: `a<sub>y</sub> = c + φ/2 = ${f(ay, 1)}; h<sub>c,eff</sub> = min{a<sub>y</sub> + 5φ; 10φ; 3.5a<sub>y</sub>; h − x; h/2} = min{${f(ay + 5 * p.phi, 0)}; ${10 * p.phi}; ${f(3.5 * ay, 0)}; ${f(p.h - cr.x, 0)}; ${p.h / 2}} = <b>${f(hce, 1)} mm</b><br>ρ<sub>p,eff</sub> = A<sub>s</sub>/(b·h<sub>c,eff</sub>) = ${f(rho * 100, 3)}% ${EC.eq('9.12')}` },
        { h: 'Mean strain difference', eq: '9.11', html: `(σ<sub>s</sub> − k<sub>t</sub>f<sub>ct,eff</sub>/ρ<sub>p,eff</sub>·(1 + α<sub>e</sub>ρ<sub>p,eff</sub>))/E<sub>s</sub> = ${f(de1 * 1000, 4)}‰ ≥ (1 − k<sub>t</sub>)σ<sub>s</sub>/E<sub>s</sub> = ${f(de2 * 1000, 4)}‰ → <b>${f(de * 1000, 4)}‰</b> (α<sub>e</sub> = E<sub>s</sub>/E<sub>cm</sub> = ${f(ae, 2)})` },
        { h: 'Crack spacing', eq: ['9.16', '9.15'], html: `k<sub>fl</sub> = (h − h<sub>c,eff</sub>)/h = ${f(kfl, 3)}; s<sub>r,m,cal</sub> = 1.5c + k<sub>fl</sub>k<sub>b</sub>φ/(7.2ρ<sub>p,eff</sub>) = ${f(sr0, 1)} ≤ 1.3(h − x)/k<sub>w</sub> = ${f(srmax, 1)} → <b>${f(sr, 1)} mm</b>` },
        { h: 'Curvature factor', eq: '9.9', html: `k<sub>1/r</sub> = (h − x)/(h − a<sub>y</sub> − x) = <b>${f(k1r, 3)}</b>` },
        { h: 'Crack width', eq: '9.8', html: `w<sub>k,cal</sub> = k<sub>w</sub>k<sub>1/r</sub>s<sub>r,m,cal</sub>(ε<sub>sm</sub> − ε<sub>cm</sub>) = 1.7·${f(k1r, 3)}·${f(sr, 1)}·${f(de * 1000, 4)}e-3 = <b>${f(wk, 3)} mm</b><br>limit: ${p.wlim}${p.wlim === 0.3 ? `·k<sub>surf</sub> (k<sub>surf</sub> = c<sub>act</sub>/(10 + c<sub>min,dur</sub>) = ${f(ksurf, 2)})` : ''} = <b>${f(wlim, 3)} mm</b>` },
        { h: 'Minimum reinforcement to avoid yielding at cracking', eq: ['9.5', '9.2'], html: `k<sub>h</sub> = 0.8 − 0.6(min{b;h} − 0.3) = ${f(kh, 3)}; A<sub>s,min</sub> = 0.2k<sub>h</sub>f<sub>ct,eff</sub>A<sub>c</sub>/f<sub>yk</sub> = <b>${f(AsMin, 0)} mm²</b>` }
      ];
      // drawing
      const sv = EC.drawBending({ b: p.b, h: p.h, x: cr.x, xsb: null, layers: [{ y: d, n: p.n, phi: p.phi, edge: p.c + p.phi / 2 }] });
      const S = EC.svg; const ww = Math.min(1, wk / Math.max(wlim, 1e-6) / 1.5);
      const gauge = S.wrap(560, 70, `<rect class="gauge" x="20" y="20" width="500" height="18" rx="9"/><rect class="gauge-f ${wk <= wlim ? 'ok' : 'bad'}" x="20" y="20" width="${500 * ww}" height="18" rx="9"/><line class="vl" x1="${20 + 500 / 1.5}" y1="12" x2="${20 + 500 / 1.5}" y2="46"/><text class="sm" x="${20 + 500 / 1.5 + 4}" y="58">w<tspan class="sub">lim</tspan> = ${f(wlim, 2)}</text><text class="sm" x="22" y="58">w<tspan class="sub">k</tspan> = ${f(wk, 3)} mm</text>`);
      return {
        svg: `<div>${sv}${gauge}</div>`, steps,
        out: [
          { l: 'x (cracked)', v: cr.x, u: 'mm', dp: 1, q: 1 },
          { l: 'σ<sub>s</sub>', v: ss, u: 'MPa', dp: 1, q: 1 },
          { l: 'h<sub>c,eff</sub>', v: hce, u: 'mm', dp: 1, q: 1 },
          { l: 's<sub>r,m,cal</sub>', v: sr, u: 'mm', dp: 1, q: 1 },
          { l: 'w<sub>k,cal</sub>', v: wk, u: 'mm', dp: 3, q: 1, big: 1, tol: 0.05 },
          { l: 'A<sub>s,min</sub> (9.2.2)', v: AsMin, u: 'mm²', dp: 0 }
        ],
        checks: [{ l: 'w<sub>k,cal</sub> ≤ w<sub>lim,cal</sub>', u: wk / wlim }, { l: 'A<sub>s</sub> ≥ A<sub>s,min</sub> (9.2.2)', u: AsMin / As }, { l: 'σ<sub>s</sub> ≤ 0.8f<sub>yk</sub> (quasi-perm. as proxy)', u: ss / (0.8 * s.fyk) }],
        notes: ['Simplified alternatives (bar diameter / spacing limits) are in Annex S: [[eq:S.6]] [[eq:S.7]].']
      };
    },
    learn: `<h2>Crack control (9.2)</h2><ol><li>Choose w<sub>lim,cal</sub> from appearance or durability:{{tab:9.1}}{{tab:9.2}}</li>
<li>Minimum reinforcement so that steel does not yield when the first crack forms:{{eq:9.2}}{{eq:9.5}}</li>
<li>Refined width:{{eq:9.8}}{{eq:9.9}}{{eq:9.11}}{{eq:9.12}}{{fig:9.3}}{{eq:9.15}}{{eq:9.16}}{{eq:9.18}}</li></ol>
<div class="tip">Levers you control: smaller bars at closer spacing (φ/ρ term), lower σ<sub>s</sub> (more steel), smaller cover (1.5c term — but durability!). Try them here and watch w<sub>k</sub>.</div>`
  });

  /* ================= Span/depth ================= */
  EC.register({
    id: 'deflection-ld', group: 'Serviceability', title: 'Deflection — span/effective depth (9.3.2)',
    desc: 'Interpolate Table 9.3 and apply the flat-slab / two-way factors and the deflection-limit modification.',
    params: [
      { k: 'sys', type: 'select', label: 'Structural system', options: [{ v: 1, t: 'Simply supported' }, { v: 2, t: 'End span' }, { v: 3, t: 'Interior span' }, { v: 4, t: 'Cantilever' }], v: 2, ref: '[[tab:9.3]]' },
      { k: 'type', type: 'select', label: 'Member type', options: [{ v: 'beam', t: 'beam / 1-way slab' }, { v: 'flat', t: 'flat slab (eq 9.21)' }, { v: 'twoway', t: '2-way slab on walls (eq 9.22)' }], v: 'beam', quiz: false },
      P.num('om', 'ω<sub>r</sub> = A<sub>s,req</sub>f<sub>yd</sub>/(bdf<sub>cd</sub>)', 'ω<sub>r</sub>', '', 0.05, 0.4, 0.005, 0.15, { quiz: [0.1, 0.3] }),
      P.num('ll', 'Live / total characteristic load', 'LL/TL', '%', 10, 80, 1, 40, { quiz: [30, 60] }),
      P.num('lmax', 'Longer span', 'l<sub>max</sub>', 'm', 2, 15, 0.1, 7.0, { quiz: [5, 9] }),
      P.num('lmin', 'Shorter span', 'l<sub>min</sub>', 'm', 2, 15, 0.1, 6.0, { when: p => p.type !== 'beam', quiz: [4, 7] }),
      P.num('d', 'Effective depth', 'd', 'mm', 100, 1500, 5, 220, { quiz: [180, 300] }),
      P.num('a', 'Deflection limit l/a', 'a', '', 150, 500, 10, 250, { quiz: [250, 250] })
    ],
    quizFix(p) { if (p.lmin > p.lmax) { const t = p.lmin; p.lmin = p.lmax; p.lmax = t; } },
    compute(p) {
      const t = EC.ldTable(p.sys, p.om, p.ll);
      const lmin = Math.min(p.lmin, p.lmax), lmax = Math.max(p.lmin, p.lmax);
      let k = 1, eqn = null, span = p.lmax;
      if (p.type === 'flat') { k = Math.pow(1 / (1 + Math.pow(lmin / lmax, 4)), 0.25); eqn = '9.21'; span = lmax; }
      if (p.type === 'twoway') { k = Math.pow(1 / (1 - 0.65 * lmin / lmax), 0.25); eqn = '9.22'; span = lmin; }
      const ka = 250 / p.a;
      const lim = t.value * k * ka;
      const act = span * 1000 / p.d;
      const dreq = span * 1000 / lim;
      const steps = [
        { h: 'Table 9.3 (bilinear interpolation)', refs: '[[tab:9.3]]', html: `system ${p.sys}, ω<sub>r</sub> = ${p.om} (clamped ${f(t.clampedOmega, 3)}), LL/TL = ${p.ll}% (clamped ${t.clampedLL}%) → (l/d)<sub>0</sub> = <b>${f(t.value, 2)}</b>` },
        eqn ? { h: p.type === 'flat' ? 'Flat slab factor (slenderness l<sub>max</sub>/d)' : 'Two-way slab factor (slenderness l<sub>min</sub>/d)', eq: eqn, html: `l<sub>min</sub>/l<sub>max</sub> = ${f(lmin / lmax, 3)} → factor = <b>${f(k, 3)}</b>` } : null,
        { h: 'Other deflection limit', html: `×250/a = ×${f(ka, 3)}` },
        { h: 'Result', html: `(l/d)<sub>lim</sub> = <b>${f(lim, 2)}</b>; actual ${f(span, 2)} m / ${p.d} mm = <b>${f(act, 2)}</b> → d<sub>req</sub> = <b>${f(dreq, 0)} mm</b>` }
      ].filter(Boolean);
      // plot table curves
      const series = [0.3, 0.2, 0.1].map((om, i) => ({ pts: [30, 35, 40, 45, 50, 55, 60].map(ll => [ll, EC.ldTable(p.sys, om, ll).value]), cls: 's' + (i + 1), label: 'ω<sub>r</sub> = ' + om }));
      const svg = EC.plot({ xr: [25, 65], yr: [0, 36], xl: 'LL/TL [%]', yl: '(l/d)<sub>0</sub>', series, marks: [{ x: EC.clamp(p.ll, 30, 60), y: t.value, t: f(t.value, 1) }] });
      return {
        svg, steps,
        out: [{ l: '(l/d)<sub>0</sub> Table 9.3', v: t.value, u: '', dp: 2, q: 1, tol: 0.03 }, { l: 'factor', v: k, u: '', dp: 3 }, { l: '(l/d)<sub>lim</sub>', v: lim, u: '', dp: 2, q: 1, big: 1, tol: 0.03 }, { l: 'd<sub>req</sub>', v: dreq, u: 'mm', dp: 0, q: 1, tol: 0.03 }],
        checks: [{ l: 'l/d ≤ (l/d)<sub>lim</sub>', u: act / lim }]
      };
    },
    learn: `<h2>Indirect deflection control</h2>{{tab:9.3}}{{eq:9.21}}{{eq:9.22}}<p>For other support conditions multiply by the cube root of the ratio of elastic deflections (simply supported vs actual) — 9.3.2(3). For explicit calculation see 9.3.3:</p>{{eq:9.23}}{{eq:9.25}}{{eq:9.26}}{{eq:9.27}}`
  });

  /* ================= Anchorage & laps ================= */
  const T111 = { fck: [20, 25, 30, 35, 40, 45, 50, 60], rows: { 12: [47, 42, 38, 36, 33, 31, 30, 27], 14: [50, 44, 41, 38, 35, 33, 31, 29], 16: [52, 46, 42, 39, 37, 35, 33, 30], 20: [56, 50, 46, 42, 40, 37, 35, 32], 25: [60, 54, 49, 46, 43, 40, 38, 35], 28: [63, 56, 51, 47, 44, 42, 40, 36], 32: [65, 58, 53, 49, 46, 44, 41, 38] } };
  EC.register({
    id: 'anchorage', group: 'Detailing', title: 'Anchorage & lap length (11.4, 11.5)',
    desc: 'Design anchorage length l<sub>bd</sub> of straight bars from Formula (11.3), the Table 11.1 shortcut, and lap length l<sub>sd</sub> = k<sub>ls</sub>·l<sub>bd</sub>.',
    params: [
      P.cls(), P.bar('phi', 'Bar diameter', 16),
      P.num('ssd', 'Steel stress to anchor', 'σ<sub>sd</sub>', 'MPa', 50, 520, 5, 435, { quiz: [250, 435] }),
      P.num('cx', 'Side cover', 'c<sub>x</sub>', 'mm', 10, 150, 1, 35, { ref: '[[fig:11.3]]', quiz: [25, 50] }),
      P.num('cy', 'Bottom/top cover', 'c<sub>y</sub>', 'mm', 10, 150, 1, 35, { quiz: [25, 50] }),
      P.num('cs', 'Clear spacing between bars', 'c<sub>s</sub>', 'mm', 10, 400, 1, 80, { quiz: [40, 150] }),
      { k: 'kcp', type: 'select', label: 'Casting position k<sub>cp</sub>', options: [{ v: 1.0, t: '1.0 good bond' }, { v: 1.2, t: '1.2 poor bond / slipform' }, { v: 1.4, t: '1.4 under bentonite' }], v: 1.0, ref: '[[fig:11.4]]', quiz: false },
      { k: 'klb', type: 'select', label: 'Design situation k<sub>lb</sub>', options: [{ v: 50, t: '50 persistent/transient' }, { v: 35, t: '35 accidental' }], v: 50, quiz: false },
      P.num('kls', 'Lap factor', 'k<sub>ls</sub>', '', 1.0, 1.5, 0.05, 1.2, { ref: '[[tab:11.3]]', fixed: true })
    ],
    compute(p) {
      const c = EC.concrete(EC.fckOf(p.cls));
      const cd = Math.min(0.5 * p.cs, p.cx, p.cy, 3.75 * p.phi);
      const r = EC.lbd({ klb: p.klb, kcp: p.kcp, phi: p.phi, ssd: p.ssd, fck: c.fck, cd });
      const lsd = Math.max(p.kls * r.l, 15 * p.phi);
      // table 11.1 applicability
      const tabOk = p.phi <= 32 && cd >= 1.5 * p.phi && p.ssd === 435 && p.kcp === 1.0 && p.klb === 50;
      const row = T111.rows[p.phi <= 12 ? 12 : p.phi];
      let tv = null;
      if (row) { const i = T111.fck.findIndex(x => x === c.fck); if (i >= 0) tv = row[i]; }
      const steps = [
        { h: 'Effective cover/spacing', refs: '[[fig:11.3]]', html: `c<sub>d</sub> = min{0.5c<sub>s</sub>; c<sub>x</sub>; c<sub>y</sub>; 3.75φ} = min{${0.5 * p.cs}; ${p.cx}; ${p.cy}; ${3.75 * p.phi}} = <b>${f(cd, 1)} mm</b>` },
        { h: 'Design anchorage length', eq: '11.3', html: `l<sub>bd</sub> = k<sub>lb</sub>k<sub>cp</sub>φ(σ<sub>sd</sub>/435)<sup>3/2</sup>(25/f<sub>ck</sub>)<sup>1/2</sup>(φ/20)<sup>1/3</sup>(1.5φ/c<sub>d</sub>)<sup>1/2</sup><br>= ${p.klb}·${p.kcp}·${p.phi}·${f(r.t1, 3)}·${f(r.t2, 3)}·${f(r.t3, 3)}·${f(r.t4, 3)} = ${f(r.raw, 0)} mm ≥ 10φ → <b>${f(r.l, 0)} mm</b> (= ${f(r.l / p.phi, 1)}φ)<br><span class="muted">limits: φ/20 ≥ 0.6, 25/f<sub>ck</sub> ≥ 0.3, c<sub>d</sub> ≤ 3.75φ</span>` },
        { h: 'Table 11.1 shortcut', refs: '[[tab:11.1]]', html: tv ? `l<sub>bd</sub>/φ = ${tv} → ${tv * p.phi} mm ${tabOk ? '(conditions met: c<sub>d</sub> ≥ 1.5φ, σ<sub>sd</sub> = 435, good bond)' : '<span class="muted">(not applicable for the current inputs — conditions: c<sub>d</sub> ≥ 1.5φ, σ<sub>sd</sub> = 435 MPa, good bond)</span>'}` : 'No tabulated value for this f<sub>ck</sub>/φ.' },
        { h: 'Lap length', refs: '[[tab:11.3]]', html: `l<sub>sd</sub> = k<sub>ls</sub>·l<sub>bd</sub> ≥ 15φ = ${p.kls}·${f(r.l, 0)} = <b>${f(lsd, 0)} mm</b>` }
      ];
      const S = EC.svg, sc = Math.min(500 / Math.max(lsd, 1), 0.5);
      let g = `<rect class="conc" x="20" y="20" width="560" height="110"/>`;
      g += `<line class="barline" x1="40" y1="60" x2="${40 + r.l * sc}" y2="60" style="stroke-width:${Math.max(2, p.phi * 0.25)}"/>` + S.t(40, 52, 'l<tspan class="sub">bd</tspan> = ' + f(r.l, 0) + ' mm', 'class="sm"');
      g += `<line class="barline" x1="40" y1="100" x2="${40 + lsd * sc}" y2="100" style="stroke-width:${Math.max(2, p.phi * 0.25)}"/><line class="barline b2" x1="40" y1="${100 + Math.max(4, p.phi * 0.3)}" x2="${40 + lsd * sc}" y2="${100 + Math.max(4, p.phi * 0.3)}" style="stroke-width:${Math.max(2, p.phi * 0.25)}"/>` + S.t(40, 92, 'lap l<tspan class="sub">sd</tspan> = ' + f(lsd, 0) + ' mm', 'class="sm"');
      return {
        svg: S.wrap(600, 150, g), steps,
        out: [{ l: 'c<sub>d</sub>', v: cd, u: 'mm', dp: 1, q: 1 }, { l: 'l<sub>bd</sub>', v: r.l, u: 'mm', dp: 0, q: 1, big: 1 }, { l: 'l<sub>bd</sub>/φ', v: r.l / p.phi, u: '', dp: 1 }, { l: 'l<sub>sd</sub>', v: lsd, u: 'mm', dp: 0, q: 1, big: 1 }],
        checks: [{ l: 'Table 11.1 applicable', ok: true, txt: tabOk ? 'yes' : 'no' }],
        notes: ['Confinement (links crossing the splitting plane, transverse pressure) may increase c<sub>d</sub> to c<sub>d,conf</sub> ≤ 6φ: [[eq:11.4]] [[eq:11.5]]. Compression bars ending ≥ 5φ from a free surface may be shortened by 15φ (≥ 10φ).']
      };
    },
    learn: `<h2>Anchorage (11.4)</h2>{{fig:11.2}}{{fig:11.3}}{{eq:11.3}}{{tab:11.1}}{{fig:11.4}}<h2>Laps (11.5)</h2>{{tab:11.3}}{{fig:11.10}}{{fig:11.11}}{{fig:11.12}}
<div class="tip">The 2023 formula depends directly on the steel stress (power 1.5): anchoring a bar at 50% of f<sub>yd</sub> needs only ≈ 35% of the full length. Use σ<sub>sd</sub> = f<sub>yd</sub>A<sub>s,req</sub>/A<sub>s,prov</sub>.</div>`
  });

  /* ================= Partially loaded areas ================= */
  EC.register({
    id: 'bearing', group: 'Other cases', title: 'Partially loaded area / bearing (8.6)',
    desc: 'Concentrated force on a concrete surface: σ<sub>Rdu</sub> = f<sub>cd</sub>√(A<sub>c1</sub>/A<sub>c0</sub>) ≤ ν<sub>part</sub>f<sub>cd</sub>.',
    params: [
      P.cls(),
      P.num('a0', 'Loaded area a<sub>0</sub>', 'a<sub>0</sub>', 'mm', 50, 1000, 5, 200, { quiz: [150, 300] }),
      P.num('b0', 'Loaded area b<sub>0</sub>', 'b<sub>0</sub>', 'mm', 50, 1000, 5, 300, { quiz: [150, 400] }),
      P.num('ea', 'Eccentricity e<sub>a</sub>', 'e<sub>a</sub>', 'mm', 0, 300, 1, 0, { ref: '[[fig:8.33]]', quiz: [0, 30] }),
      P.num('eb', 'Eccentricity e<sub>b</sub>', 'e<sub>b</sub>', 'mm', 0, 300, 1, 0, { quiz: [0, 0] }),
      P.num('a1', 'Distribution area a<sub>1</sub>', 'a<sub>1</sub>', 'mm', 50, 3000, 5, 500, { ref: '[[fig:8.32]]', quiz: [300, 700] }),
      P.num('b1', 'Distribution area b<sub>1</sub>', 'b<sub>1</sub>', 'mm', 50, 3000, 5, 700, { quiz: [300, 900] }),
      P.num('FEd', 'Design force', 'F<sub>Ed</sub>', 'kN', 10, 10000, 10, 1500, { quiz: [500, 2500], px: 3 })
    ],
    compute(p) {
      const c = EC.concrete(EC.fckOf(p.cls));
      const a0 = Math.max(1, p.a0 - 2 * p.ea), b0 = Math.max(1, p.b0 - 2 * p.eb);
      const Ac0 = a0 * b0, Ac1 = Math.max(p.a1 * p.b1, Ac0);
      const sR = Math.min(c.fcd * Math.sqrt(Ac1 / Ac0), 3.0 * c.fcd);
      const FRd = sR * Ac0 / 1e3;
      const sEd = p.FEd * 1e3 / Ac0;
      const steps = [
        { h: 'Loaded area', eq: ['8.127', '8.128'], html: `A<sub>c0</sub> = ${p.ea || p.eb ? '(a<sub>0</sub> − 2e<sub>a</sub>)(b<sub>0</sub> − 2e<sub>b</sub>)' : 'a<sub>0</sub>b<sub>0</sub>'} = ${f(a0, 0)}·${f(b0, 0)} = <b>${f(Ac0, 0)} mm²</b>` },
        { h: 'Contributing area (geometrically similar, centred, within the member — Fig. 8.32)', eq: '8.129', html: `A<sub>c1</sub> = a<sub>1</sub>b<sub>1</sub> = <b>${f(Ac1, 0)} mm²</b>` },
        { h: 'Resistance', eq: '8.126', html: `σ<sub>Rdu</sub> = f<sub>cd</sub>√(A<sub>c1</sub>/A<sub>c0</sub>) = ${f(c.fcd, 2)}·√${f(Ac1 / Ac0, 3)} ≤ 3.0f<sub>cd</sub> = <b>${f(sR, 2)} MPa</b> → F<sub>Rdu</sub> = <b>${f(FRd, 0)} kN</b>` },
        { h: 'Transverse (splitting) tension', refs: '[[fig:8.30]] [[eq:8.123]] [[eq:8.124]]', html: 'Provide reinforcement for the bursting force from the strut-and-tie model of 8.5.5.' }
      ];
      const S = EC.svg, sc = 200 / Math.max(p.a1, p.b1, p.a0, p.b0);
      let g = `<rect class="cz" x="${150 - p.b1 * sc / 2}" y="${120 - p.a1 * sc / 2}" width="${p.b1 * sc}" height="${p.a1 * sc}"/>`;
      g += `<rect class="col" x="${150 - p.b0 * sc / 2}" y="${120 - p.a0 * sc / 2}" width="${p.b0 * sc}" height="${p.a0 * sc}"/>`;
      g += S.t(300, 60, 'A<tspan class="sub">c0</tspan> (loaded) dark, A<tspan class="sub">c1</tspan> light', 'class="sm"') + S.t(300, 90, 'σ<tspan class="sub">Ed</tspan> = ' + f(sEd, 1) + ' MPa', 'class="sm"') + S.t(300, 115, 'σ<tspan class="sub">Rdu</tspan> = ' + f(sR, 1) + ' MPa', 'class="sm"');
      return { svg: S.wrap(560, 240, g), steps, out: [{ l: 'A<sub>c0</sub>', v: Ac0, u: 'mm²', dp: 0, q: 1 }, { l: 'σ<sub>Rdu</sub>', v: sR, u: 'MPa', dp: 2, q: 1, big: 1 }, { l: 'F<sub>Rdu</sub>', v: FRd, u: 'kN', dp: 0, q: 1 }], checks: [{ l: 'F<sub>Ed</sub> ≤ F<sub>Rdu</sub>', u: p.FEd / FRd }] };
    },
    learn: `<h2>Partially loaded areas (8.6)</h2>{{eq:8.126}}{{fig:8.32}}{{fig:8.33}}{{eq:8.128}}<h2>Spreading of concentrated forces</h2>{{fig:8.30}}{{eq:8.123}}{{eq:8.124}}`
  });

  /* ================= Interface shear ================= */
  const ROUGH = { 'very smooth': [0.01, 0.5], smooth: [0.08, 0.6], rough: [0.15, 0.7], 'very rough': [0.19, 0.9], keyed: [0.37, 0.9] };
  EC.register({
    id: 'interface', group: 'Other cases', title: 'Shear at interfaces — concrete cast at different times (8.2.6)',
    desc: 'Precast + topping, construction joints: τ<sub>Edi</sub> = β<sub>new</sub>V<sub>Ed</sub>/(z·b<sub>i</sub>) ≤ τ<sub>Rdi</sub>.',
    params: [
      P.cls(), P.fyk(),
      { k: 'rough', type: 'select', label: 'Surface roughness (Table 8.2)', options: Object.keys(ROUGH), v: 'rough', ref: '[[tab:8.2]]' },
      P.num('VEd', 'Shear force', 'V<sub>Ed</sub>', 'kN', 0, 3000, 5, 250, { quiz: [100, 400] }),
      P.num('beta', 'Ratio of force in new concrete', 'β<sub>new</sub>', '', 0, 1, 0.05, 1.0, { quiz: [1, 1] }),
      P.num('z', 'Lever arm', 'z', 'mm', 100, 1500, 5, 450, { quiz: [300, 600] }),
      P.num('bi', 'Interface width', 'b<sub>i</sub>', 'mm', 100, 2000, 10, 300, { quiz: [200, 500] }),
      P.num('sn', 'Normal compressive stress across interface', 'σ<sub>n</sub>', 'MPa', 0, 5, 0.05, 0, { quiz: [0, 0.5] }),
      P.bar('phi', 'Interface links', 8),
      P.num('legs', 'Legs crossing', 'n', '', 1, 6, 1, 2, { quiz: [2, 2] }),
      P.num('s', 'Spacing', 's', 'mm', 50, 500, 5, 200, { quiz: [100, 300] }),
      P.num('alpha', 'Link angle to interface', 'α', '°', 45, 90, 5, 90, { quiz: [90, 90] })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const [cv1, mu] = ROUGH[p.rough];
      const tEdi = p.beta * p.VEd * 1e3 / (p.z * p.bi);
      const rho = p.legs * A(p.phi) / (p.bi * p.s);
      const al = p.alpha * Math.PI / 180;
      const t1 = cv1 * Math.sqrt(c.fck) / 1.5, t2 = mu * p.sn, t3 = rho * s.fyd * (mu * Math.sin(al) + Math.cos(al));
      const cap = 0.30 * c.fcd + rho * s.fyd * Math.cos(al);
      const tR = Math.min(t1 + t2 + t3, cap);
      const steps = [
        { h: 'Interface shear stress', eq: '8.75', html: `τ<sub>Edi</sub> = β<sub>new</sub>V<sub>Ed</sub>/(z b<sub>i</sub>) = ${p.beta}·${p.VEd}·10³/(${p.z}·${p.bi}) = <b>${f(tEdi, 3)} MPa</b>` },
        { h: 'Resistance', eq: '8.76', refs: '[[tab:8.2]]', html: `c<sub>v1</sub> = ${cv1}, μ<sub>v</sub> = ${mu}; ρ<sub>i</sub> = ${f(rho * 100, 3)}%<br>τ<sub>Rdi</sub> = c<sub>v1</sub>√f<sub>ck</sub>/γ<sub>C</sub> + μ<sub>v</sub>σ<sub>n</sub> + ρ<sub>i</sub>f<sub>yd</sub>(μ<sub>v</sub>sinα + cosα) = ${f(t1, 3)} + ${f(t2, 3)} + ${f(t3, 3)} ≤ 0.30f<sub>cd</sub> + ρ<sub>i</sub>f<sub>yd</sub>cosα = ${f(cap, 3)} → <b>${f(tR, 3)} MPa</b>` }
      ];
      const S = EC.svg; let g = '';
      const items = [['cohesion', t1, 'c'], ['friction', t2, 's'], ['reinforcement', t3, 'm'], ['τ<tspan class="sub">Edi</tspan>', tEdi, 'e']];
      const mx = Math.max(t1 + t2 + t3, tEdi, 0.1) * 1.1;
      let x = 120; items.slice(0, 3).forEach(it => { const w = it[1] / mx * 400; g += `<rect class="hb ${it[2]}" x="${x}" y="30" width="${w}" height="26"/>`; if (w > 40) g += S.t(x + 4, 48, it[0], 'class="sm inv"'); x += w; });
      g += S.t(112, 48, 'τ<tspan class="sub">Rdi</tspan>', 'text-anchor="end"');
      g += `<rect class="hb e" x="120" y="70" width="${tEdi / mx * 400}" height="26"/>` + S.t(112, 88, 'τ<tspan class="sub">Edi</tspan>', 'text-anchor="end"');
      g += `<line class="vl" x1="${120 + cap / mx * 400}" y1="20" x2="${120 + cap / mx * 400}" y2="106"/>` + S.t(124 + cap / mx * 400, 118, 'upper limit', 'class="sm"');
      return { svg: S.wrap(600, 130, g), steps, out: [{ l: 'τ<sub>Edi</sub>', v: tEdi, u: 'MPa', dp: 3, q: 1 }, { l: 'τ<sub>Rdi</sub>', v: tR, u: 'MPa', dp: 3, q: 1, big: 1 }], checks: [{ l: 'τ<sub>Edi</sub> ≤ τ<sub>Rdi</sub>', u: tEdi / tR }], notes: ['With tension across the interface c<sub>v1</sub> = 0. Alternative for dowel action: [[eq:8.77]].'] };
    },
    learn: `<h2>Interface shear (8.2.6)</h2>{{fig:8.14}}{{fig:8.15}}{{eq:8.75}}{{eq:8.76}}{{tab:8.2}}{{eq:8.77}}`
  });
})(window.EC);
