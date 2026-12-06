/* Columns & walls: imperfections, slenderness (Annex O), nominal curvature, N–M interaction */
(function (EC) {
  'use strict';
  const f = EC.f, A = EC.area, P = EC.P;

  /* generic slender-member engine. g = {b,h,layers,c,s, NEd(kN), M01,M02 (kNm), l (m), k0, braced, phi} */
  function slender(g) {
    const { c, s } = g;
    const N = Math.abs(g.NEd) * 1e3;
    const Ac = g.b * g.h, As = g.layers.reduce((a, L) => a + L.As, 0);
    const omega = As * s.fyd / (Ac * c.fcd), n = N / (Ac * c.fcd);
    const i = g.h / Math.sqrt(12), l0 = g.k0 * g.l * 1000, lam = l0 / i;
    let M02 = g.M02, M01 = g.M01;
    if (Math.abs(M01) > Math.abs(M02)) { const t = M01; M01 = M02; M02 = t; }
    const sgn = M02 < 0 ? -1 : 1; M02 *= sgn; M01 *= sgn; // M02 ≥ 0
    const rm = (!g.braced || Math.abs(M02) * 1e6 < 0.05 * N * g.h) ? 1 : M01 / M02;
    const Aa = 1 / (1 + 0.2 * g.phi), Bb = Math.sqrt(1 + 2 * omega), Cc = 1.7 - rm;
    const lamLim = 20 * Aa * Bb * Cc / Math.sqrt(Math.max(n, 1e-6));
    const ah = EC.clamp(2 / Math.sqrt(g.l), 0.4, 1.0);
    const thetai = ah / 200;
    const ei = g.braced ? l0 / 400 : thetai * l0 / 2;
    const Cm = g.braced ? Math.max(0.4, 0.6 + 0.4 * rm) : 1;
    const M0Ed = (g.braced ? Cm * M02 : M02) + N * ei / 1e6;
    const e0 = Math.max(g.h / 30, 20), Mmin = N * e0 / 1e6;
    const slenderMember = lam > lamLim;
    const r = { N, Ac, As, omega, n, i, l0, lam, rm, Aa, Bb, Cc, lamLim, ah, thetai, ei, Cm, M0Ed, e0, Mmin, M01, M02, slender: slenderMember };
    if (slenderMember) {
      const ys = g.layers.map(L => L.y);
      const dprime = Math.min(...ys), d = g.h - dprime;
      const Iss = g.layers.reduce((a, L) => a + L.As * Math.pow(L.y - g.h / 2, 2), 0);
      const is = Math.sqrt(Iss / As);
      const sideBars = g.layers.length > 2;
      const ddp = sideBars ? g.h / 2 + is : d - dprime;
      const r0inv = 2 * s.eyd / ddp;
      const nu = 1 + omega, nbal = 0.4;
      const kr = Math.min(1, Math.max(0, (nu - n) / (nu - nbal)));
      const beta = 0.35 + c.fck / 200 - lam / 150;
      const kphi = Math.max(1, 1 + beta * g.phi);
      const rinv = kr * kphi * r0inv;
      const c1r = g.braced ? 8 : 10;
      const e2 = rinv * l0 * l0 / c1r;
      const M2 = N * e2 / 1e6;
      const MEd = Math.max(M0Ed + M2, M02, Math.abs(M01 - 0.5 * M2 - 2 * N * ei / 1e6), Mmin);
      Object.assign(r, { dprime, d, is, ddp, r0inv, nu, kr, beta, kphi, rinv, c1r, e2, M2, MEd, sideBars });
    } else {
      r.M2 = 0; // (O.13) with M2 = 0
      r.MEd = Math.max(M0Ed, M02, Math.abs(M01 - 2 * N * ei / 1e6), Mmin);
    }
    r.pts = EC.interaction({ b: g.b, h: g.h, layers: g.layers }, c, s);
    // replace pure compression with (8.3)
    const NRd0 = (Ac - As) * c.fcd + As * s.fyd;
    r.NRd0 = NRd0;
    r.MRd = EC.MRdAtN(r.pts, N);
    r.util = r.MRd == null ? 9.99 : (r.MRd <= 0 ? 9.99 : r.MEd * 1e6 / r.MRd);
    if (N > NRd0) r.util = Math.max(r.util, N / NRd0);
    return r;
  }
  EC.slender = slender;

  function slenderSteps(r, g, extra) {
    const st = [];
    st.push({ h: 'Section and axial force ratios', html: `A<sub>c</sub> = ${f(r.Ac, 0)} mm², A<sub>s</sub> = ${f(r.As, 0)} mm² (${f(r.As / r.Ac * 100, 2)}%)<br>n = N<sub>Ed</sub>/(A<sub>c</sub>f<sub>cd</sub>) = <b>${f(r.n, 3)}</b>; ω = A<sub>s</sub>f<sub>yd</sub>/(A<sub>c</sub>f<sub>cd</sub>) = <b>${f(r.omega, 3)}</b>` });
    st.push({ h: 'Slenderness', eq: 'O.8', refs: '[[eq:O.9]] [[eq:O.10]]', html: `l<sub>0</sub> = ${g.k0}·${g.l} m = ${f(r.l0, 0)} mm; i = h/√12 = ${f(r.i, 1)} mm → λ = l<sub>0</sub>/i = <b>${f(r.lam, 1)}</b>` });
    st.push({ h: 'Slenderness limit', eq: 'O.12', html: `r<sub>m</sub> = ${g.braced ? (r.rm === 1 && r.M01 / (r.M02 || 1) !== 1 ? '1 (|M<sub>02</sub>| &lt; 0.05N<sub>Ed</sub>h)' : 'M<sub>01</sub>/M<sub>02</sub> = ' + f(r.rm, 3)) : '1.0 (unbraced)'}<br>A = 1/(1 + 0.2φ<sub>eff</sub>) = ${f(r.Aa, 3)}; B = √(1 + 2ω) = ${f(r.Bb, 3)}; C = 1.7 − r<sub>m</sub> = ${f(r.Cc, 3)}<br>λ<sub>lim</sub> = 20·A·B·C/√n = <b>${f(r.lamLim, 1)}</b> → ${r.slender ? '<b>slender</b>: second-order effects needed' : 'short: second-order effects may be ignored'}` });
    st.push({ h: 'Geometric imperfection', eq: g.braced ? '7.5' : ['7.1', '7.2', '7.5'], html: g.braced ? `braced member: e<sub>i</sub> = l<sub>0</sub>/400 = <b>${f(r.ei, 1)} mm</b> (7.2.1.2(5))` : `α<sub>h</sub> = 2/√l = ${f(r.ah, 3)}; θ<sub>i</sub> = α<sub>h</sub>/200 = ${f(r.thetai * 1000, 3)}‰; e<sub>i</sub> = θ<sub>i</sub>l<sub>0</sub>/2 = <b>${f(r.ei, 1)} mm</b>` });
    st.push({ h: 'First-order design moment', eq: g.braced ? ['O.14', 'O.15', 'O.16'] : [], html: `${g.braced ? `C<sub>m</sub> = 0.6 + 0.4r<sub>m</sub> ≥ 0.4 = ${f(r.Cm, 3)};` : ''} M<sub>0Ed</sub> = ${g.braced ? 'C<sub>m</sub>M<sub>02</sub>' : 'M<sub>02</sub>'} + N<sub>Ed</sub>e<sub>i</sub> = <b>${f(r.M0Ed, 1)} kNm</b>; minimum M<sub>Ed,min</sub> = N<sub>Ed</sub>·max{h/30; 20 mm} = ${f(r.Mmin, 1)} kNm ${EC.eq('8.1')}` });
    if (r.slender) {
      st.push({ h: 'Nominal curvature', eq: ['O.19', 'O.21', 'O.22'], html: `d − d′ = ${r.sideBars ? 'h/2 + i<sub>s</sub> = ' : ''}${f(r.ddp, 0)} mm ${r.sideBars ? EC.eq('O.20') : ''}; 1/r<sub>0</sub> = 2ε<sub>yd</sub>/(d − d′) = ${f(r.r0inv * 1e6, 3)}·10⁻⁶ /mm<br>k<sub>r</sub> = (n<sub>u</sub> − n)/(n<sub>u</sub> − n<sub>bal</sub>) ≤ 1 = (${f(r.nu, 3)} − ${f(r.n, 3)})/(${f(r.nu, 3)} − 0.4) = <b>${f(r.kr, 3)}</b><br>β = 0.35 + f<sub>ck</sub>/200 − λ/150 = ${f(r.beta, 3)}; k<sub>φ</sub> = 1 + βφ<sub>eff</sub> ≥ 1 = <b>${f(r.kphi, 3)}</b><br>1/r = k<sub>r</sub>k<sub>φ</sub>/r<sub>0</sub> = ${f(r.rinv * 1e6, 3)}·10⁻⁶ /mm` });
      st.push({ h: 'Second-order moment', eq: ['O.18', 'O.17', 'O.13'], html: `e<sub>2</sub> = (1/r)l<sub>0</sub>²/c<sub>1/r</sub> = ${f(r.rinv * 1e6, 3)}e-6·${f(r.l0, 0)}²/${r.c1r} = <b>${f(r.e2, 1)} mm</b>; M<sub>2</sub> = N<sub>Ed</sub>e<sub>2</sub> = <b>${f(r.M2, 1)} kNm</b><br>M<sub>Ed</sub> = max{M<sub>0Ed</sub> + M<sub>2</sub>; M<sub>02</sub>; |M<sub>01</sub> − 0.5M<sub>2</sub> − 2N<sub>Ed</sub>e<sub>i</sub>|; M<sub>Ed,min</sub>} = <b>${f(r.MEd, 1)} kNm</b>` });
    } else st.push({ h: 'Design moment (short member, M<sub>2</sub> = 0)', eq: 'O.13', html: `M<sub>Ed</sub> = max{M<sub>0Ed</sub>; M<sub>02</sub>; |M<sub>01</sub> − 2N<sub>Ed</sub>e<sub>i</sub>|; M<sub>Ed,min</sub>} = max{${f(r.M0Ed, 1)}; ${f(r.M02, 1)}; ${f(Math.abs(r.M01 - 2 * r.N * r.ei / 1e6), 1)}; ${f(r.Mmin, 1)}} = <b>${f(r.MEd, 1)} kNm</b>` });
    st.push({ h: 'Section resistance — N–M interaction (parabola–rectangle, strain compatibility)', eq: ['8.4', '8.3'], refs: '[[fig:8.1]]', html: `N<sub>Rd,0</sub> = A<sub>c</sub>f<sub>cd</sub> + A<sub>s</sub>f<sub>yd</sub> = ${f(r.NRd0 / 1e3, 0)} kN; at N<sub>Ed</sub> = ${f(r.N / 1e3, 0)} kN: <b>M<sub>Rd</sub> = ${r.MRd == null ? '— (N outside diagram)' : f(r.MRd / 1e6, 1) + ' kNm'}</b>` });
    return st.concat(extra || []);
  }

  function nmPlot(r, title) {
    const pts = r.pts.map(p => [p.M / 1e6, p.N / 1e3]);
    const mirror = pts.map(p => [-p[0], p[1]]).reverse();
    const Mmax = Math.max(...pts.map(p => p[0]), r.MEd) * 1.15;
    const Nmin = Math.min(...pts.map(p => p[1])) * 1.1, Nmax = Math.max(...pts.map(p => p[1]), r.N / 1e3) * 1.08;
    return EC.plot({ w: 420, h: 330, xr: [-Mmax, Mmax], yr: [Nmin, Nmax], xl: 'M [kNm]', yl: 'N [kN] (compression +)', xt: 4, yt: 6,
      series: [{ pts: pts.concat(mirror), cls: 's1', label: title || 'N<sub>Rd</sub>–M<sub>Rd</sub>' }],
      marks: [{ x: r.MEd, y: r.N / 1e3, t: 'design', cls: r.util <= 1 ? 'good' : 'bad' }].concat(r.M2 ? [{ x: r.M0Ed, y: r.N / 1e3, cls: 'b', r: 3.5 }] : []) });
  }

  function sectionDraw(b, h, bars, phiw, cc) {
    const S = EC.svg, sc = Math.min(260 / h, 220 / b), ox = 30 + (240 - b * sc) / 2, oy = 30;
    let g = `<rect class="conc" x="${ox}" y="${oy}" width="${b * sc}" height="${h * sc}"/>`;
    g += `<rect class="link-r" x="${ox + cc * sc}" y="${oy + cc * sc}" width="${(b - 2 * cc) * sc}" height="${(h - 2 * cc) * sc}" rx="4"/>`;
    bars.forEach(br => { g += S.bar(ox + br.x * sc, oy + br.y * sc, br.phi / 2 * sc); });
    g += S.dimH(ox, ox + b * sc, oy - 10, 'b = ' + b) + S.dimV(ox - 12, oy, oy + h * sc, 'h = ' + h, true);
    g += `<text class="sm" x="${ox + b * sc + 8}" y="${oy + 12}">M ↻ about b-axis</text>`;
    return S.wrap(300, 30 + h * sc + 20, g);
  }

  /* ================= Column ================= */
  function colLayers(p) {
    const dp = p.c + p.phiw + p.phi / 2;
    const layers = [{ y: dp, As: p.nb * A(p.phi) }, { y: p.h - dp, As: p.nb * A(p.phi) }];
    const bars = [];
    for (let i = 0; i < p.nb; i++) { const x = p.nb === 1 ? p.b / 2 : dp + i * (p.b - 2 * dp) / (p.nb - 1); bars.push({ x, y: dp, phi: p.phi }, { x, y: p.h - dp, phi: p.phi }); }
    for (let j = 1; j <= p.ns; j++) { const y = dp + j * (p.h - 2 * dp) / (p.ns + 1); layers.push({ y, As: 2 * A(p.phi) }); bars.push({ x: dp, y, phi: p.phi }, { x: p.b - dp, y, phi: p.phi }); }
    return { layers, bars, dp };
  }
  EC.register({
    id: 'column', group: 'Columns & walls', title: 'Column — slenderness, 2nd order & N–M interaction',
    desc: 'Rectangular column in uniaxial bending: imperfections (7.2.1.2), λ<sub>lim</sub> and nominal curvature (Annex O), resistance from the full interaction diagram.',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      { section: 'Section (h in the bending plane)' },
      P.num('b', 'Width', 'b', 'mm', 200, 1200, 10, 400, { quiz: [300, 500] }),
      P.num('h', 'Depth (bending plane)', 'h', 'mm', 200, 1500, 10, 400, { quiz: [300, 600] }),
      P.num('c', 'Cover to links', 'c', 'mm', 20, 60, 5, 30, { fixed: true }),
      P.bar('phiw', 'Link', 8, 'φ<sub>w</sub>'),
      P.bar('phi', 'Longitudinal bars', 20),
      P.num('nb', 'Bars on each face ⊥ h', 'n<sub>b</sub>', '', 2, 8, 1, 3, { quiz: [2, 4] }),
      P.num('ns', 'Intermediate bars per side face', 'n<sub>s</sub>', '', 0, 6, 1, 0, { quiz: [0, 1] }),
      { section: 'Actions (ULS)' },
      P.num('NEd', 'Axial compression', 'N<sub>Ed</sub>', 'kN', 0, 15000, 10, 1800, { quiz: [800, 3500], px: 3 }),
      P.num('M02', 'Larger end moment', 'M<sub>02</sub>', 'kNm', -1000, 1000, 1, 60, { quiz: [20, 150] }),
      P.num('M01', 'Smaller end moment (− for double curvature)', 'M<sub>01</sub>', 'kNm', -1000, 1000, 1, 20, { quiz: [-50, 50] }),
      { section: 'Buckling' },
      P.num('l', 'Clear height', 'l', 'm', 1, 15, 0.05, 4.0, { quiz: [3, 7] }),
      P.num('k0', 'Effective length factor l<sub>0</sub>/l', 'l<sub>0</sub>/l', '', 0.5, 2.5, 0.05, 1.0, { ref: '[[eq:O.9]]', quiz: [0.7, 1.0] }),
      { k: 'braced', type: 'select', label: 'Frame', options: [{ v: 1, t: 'braced' }, { v: 0, t: 'unbraced' }], v: 1, quiz: false },
      P.num('phc', 'Effective creep ratio', 'φ<sub>eff,b</sub>', '', 0, 3, 0.1, 1.0, { ref: '[[eq:7.27]]', quiz: [0.8, 1.6] })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const L = colLayers(p);
      const g = { b: p.b, h: p.h, layers: L.layers, c, s, NEd: p.NEd, M01: p.M01, M02: p.M02, l: p.l, k0: p.k0, braced: !!p.braced, phi: p.phc };
      const r = slender(g);
      // required reinforcement by scaling bar areas
      let lo = 0.0, hi = 20, req = null;
      const util = k => slender(Object.assign({}, g, { layers: L.layers.map(x => ({ y: x.y, As: x.As * k })) })).util;
      if (util(hi) <= 1) { for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (util(m) > 1) lo = m; else hi = m; } req = hi * r.As; }
      const AsMin = Math.max(0.1 * r.N / s.fyd, 0.002 * r.Ac);
      const AsReq = req == null ? null : Math.max(req, AsMin);
      const scl = Math.min(20 * p.phi, p.b, p.h, 300);
      const steps = slenderSteps(r, p, [
        { h: 'Required longitudinal reinforcement (same layout, scaled)', html: AsReq == null ? 'Section too small even with 20× the bars — enlarge it.' : `A<sub>s,req</sub> = <b>${f(req, 0)} mm²</b> (${f(req / r.Ac * 100, 2)}%); A<sub>s,min</sub> = max{0.1N<sub>Ed</sub>/f<sub>yd</sub>; 0.002A<sub>c</sub>} = ${f(AsMin, 0)} mm² ${EC.tab('12.3')}` },
        { h: 'Links (Table 12.3)', refs: '[[tab:12.3]]', html: `φ<sub>w</sub> ≥ φ<sub>l,max</sub>/4 = ${f(p.phi / 4, 1)} mm; spacing ≤ min{20φ<sub>l</sub>; b; h; 300} = <b>${f(scl, 0)} mm</b>, reduced ×0.6 = ${f(0.6 * scl, 0)} mm near beams/slabs and at laps` }
      ]);
      const svg = `<div class="twofig">${sectionDraw(p.b, p.h, L.bars, p.phiw, p.c + p.phiw / 2)}${nmPlot(r)}</div>`;
      return {
        svg, steps,
        out: [
          { l: 'λ', v: r.lam, u: '', dp: 1, q: 1 },
          { l: 'λ<sub>lim</sub>', v: r.lamLim, u: '', dp: 1, q: 1 },
          { l: 'e<sub>i</sub>', v: r.ei, u: 'mm', dp: 1, q: 1 },
          { l: 'M<sub>2</sub>', v: r.M2, u: 'kNm', dp: 1, q: 1, tol: 0.05 },
          { l: 'M<sub>Ed</sub>', v: r.MEd, u: 'kNm', dp: 1, q: 1, big: 1, tol: 0.05 },
          { l: 'M<sub>Rd</sub>(N<sub>Ed</sub>)', v: r.MRd == null ? null : r.MRd / 1e6, u: 'kNm', dp: 1, big: 1 },
          { l: 'A<sub>s,req</sub>', v: AsReq, u: 'mm²', dp: 0 },
          { l: 'A<sub>s,prov</sub>', v: r.As, u: 'mm²', dp: 0 }
        ],
        checks: [
          { l: 'N–M interaction', u: r.util },
          { l: 'A<sub>s</sub> ≥ A<sub>s,min</sub>', u: AsMin / r.As, ref: '[[tab:12.3]]' },
          { l: 'A<sub>s</sub> ≤ 4% A<sub>c</sub> (practical; 8% at laps)', u: r.As / (0.04 * r.Ac) },
          { l: 'φ<sub>l</sub> ≥ 12 mm', ok: p.phi >= 12, txt: '⌀' + p.phi }
        ],
        notes: ['Biaxial bending: check each direction separately, then the interaction [[eq:8.2]] with a<sub>N</sub> = 1.0 at N/N<sub>Rd,0</sub> = 0.1, 1.5 at 0.7, 2.0 at 1.0. Slenderness may be checked separately in each plane (O.6(2)).']
      };
    },
    learn: `<h2>Column design flow</h2><ol>
<li><b>Imperfections</b> (7.2.1.2): θ<sub>i</sub> = α<sub>h</sub>α<sub>m</sub>/200; for isolated members e<sub>i</sub> = θ<sub>i</sub>l<sub>0</sub>/2, or simply l<sub>0</sub>/400 for braced columns and walls.{{eq:7.1}}{{eq:7.2}}{{eq:7.5}}{{fig:7.1}}</li>
<li><b>Effective length</b> from end restraints (Annex O.5):{{eq:O.8}}{{eq:O.9}}{{eq:O.10}}</li>
<li><b>Slenderness limit</b> — below it second-order effects can be ignored:{{eq:O.12}}</li>
<li><b>First-order moment</b> for braced members (equivalent constant moment):{{eq:O.14}}{{eq:O.15}}{{eq:O.16}}{{fig:O.1}}</li>
<li><b>Nominal curvature</b>:{{eq:O.19}}{{eq:O.21}}{{eq:O.22}}{{eq:O.18}}{{eq:O.17}}</li>
<li><b>Design moment</b>:{{eq:O.13}}<p>and never less than M<sub>Ed,min</sub> = N<sub>Ed</sub>·max{h/30; 20 mm}:</p>{{eq:8.1}}</li>
<li><b>Resistance</b> — strain planes of Figure 8.1 give the N–M diagram; pure compression {{eq:8.3}}{{fig:8.1}}</li>
<li>Biaxial check {{eq:8.2}} and detailing {{tab:12.3}}</li></ol>
<div class="tip">Play: increase l with everything else fixed and watch λ cross λ<sub>lim</sub>, M<sub>2</sub> appear, and the design point walk out of the diagram. Then change M<sub>01</sub> to negative (double curvature): C<sub>m</sub> drops and λ<sub>lim</sub> rises.</div>`
  });

  /* ================= Wall ================= */
  EC.register({
    id: 'wall', group: 'Columns & walls', title: 'Wall — vertical load & out-of-plane bending (per metre)',
    desc: 'A 1 m strip of a braced wall designed as a slender compression member, plus minimum reinforcement of Table 12.4.',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      { section: 'Wall' },
      P.num('t', 'Thickness', 't', 'mm', 120, 500, 5, 200, { quiz: [180, 300] }),
      P.num('c', 'Cover', 'c', 'mm', 20, 60, 5, 30, { fixed: true }),
      P.bar('phi', 'Vertical bars (each face)', 12),
      P.num('s', 'Spacing of vertical bars', 's', 'mm', 100, 400, 5, 200, { quiz: [150, 250] }),
      P.bar('phih', 'Horizontal bars (each face)', 8, 'φ<sub>h</sub>'),
      P.num('sh', 'Spacing of horizontal bars', 's<sub>h</sub>', 'mm', 100, 400, 5, 250, { fixed: true }),
      { section: 'Actions per metre' },
      P.num('NEd', 'Axial compression', 'n<sub>Ed</sub>', 'kN/m', 0, 8000, 10, 900, { quiz: [400, 1800], px: 3 }),
      P.num('M02', 'Out-of-plane end moment', 'm<sub>02</sub>', 'kNm/m', -300, 300, 1, 12, { quiz: [5, 30] }),
      P.num('M01', 'Other end moment', 'm<sub>01</sub>', 'kNm/m', -300, 300, 1, 0, { quiz: [-10, 10] }),
      P.num('l', 'Storey height', 'l', 'm', 2, 10, 0.05, 3.2, { quiz: [2.8, 4.5] }),
      P.num('k0', 'l<sub>0</sub>/l (1.0 pinned, 0.85 continuous)', 'l<sub>0</sub>/l', '', 0.5, 2.0, 0.05, 1.0, { quiz: [0.85, 1.0] }),
      P.num('phi_', 'Effective creep ratio', 'φ<sub>eff,b</sub>', '', 0, 3, 0.1, 1.0, { fixed: true }),
      { k: 'inplane', type: 'select', label: 'In-plane shear / normal stresses designed by 8.5 / Annex G?', options: [{ v: 0, t: 'no' }, { v: 1, t: 'yes' }], v: 0, ref: '[[tab:12.4]]', quiz: false }
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const dp = p.c + p.phih + p.phi / 2;
      const Af = A(p.phi) * 1000 / p.s;
      const layers = [{ y: dp, As: Af }, { y: p.t - dp, As: Af }];
      const g = { b: 1000, h: p.t, layers, c, s, NEd: p.NEd, M01: p.M01, M02: p.M02, l: p.l, k0: p.k0, braced: true, phi: p.phi_ };
      const r = slender(g);
      const Ac = 1000 * p.t;
      const AvMin = p.inplane ? 0.25 * Ac * c.fctm / s.fyk : 0.001 * Ac;
      const AhMin = p.inplane ? AvMin : 0.25 * AvMin;
      const Ah = A(p.phih) * 1000 / p.sh;
      const svmax = Math.min(3 * p.t, 400);
      const steps = slenderSteps(r, Object.assign({}, p, { braced: 1, phi: p.phi_ }), [
        { h: 'Minimum reinforcement (Table 12.4)', refs: '[[tab:12.4]]', html: `${p.inplane ? 'Wall with in-plane actions: each face, both directions ≥ 0.25A<sub>c</sub>f<sub>ctm</sub>/f<sub>yk</sub>' : 'Compression + out-of-plane bending: vertical ≥ 0.001A<sub>c</sub> per face, horizontal ≥ ¼ of the vertical'}<br>A<sub>sv,min</sub> = <b>${f(AvMin, 0)} mm²/m</b> per face (provided ${f(Af, 0)}); A<sub>sh,min</sub> = <b>${f(AhMin, 0)} mm²/m</b> per face (provided ${f(Ah, 0)})<br>spacing: vertical ≤ min{3t; 400} = ${svmax} mm, horizontal ≤ 400 mm` }
      ]);
      const bars = []; for (let x = p.s / 2; x < 1000; x += p.s) bars.push({ x, y: dp, phi: p.phi }, { x, y: p.t - dp, phi: p.phi });
      const S = EC.svg; const sc = 0.5; let gg = `<rect class="conc" x="20" y="40" width="${1000 * sc}" height="${p.t * sc}"/>`;
      bars.forEach(br => gg += S.bar(20 + br.x * sc, 40 + br.y * sc, br.phi / 2 * sc));
      gg += S.dimH(20, 520, 30, '1000 mm strip') + S.dimV(530, 40, 40 + p.t * sc, 't = ' + p.t);
      const svg = `<div class="twofig">${S.wrap(600, 60 + p.t * sc + 20, gg)}${nmPlot(r, 'n<sub>Rd</sub>–m<sub>Rd</sub> per metre')}</div>`;
      return {
        svg, steps,
        out: [
          { l: 'λ', v: r.lam, u: '', dp: 1, q: 1 },
          { l: 'λ<sub>lim</sub>', v: r.lamLim, u: '', dp: 1, q: 1 },
          { l: 'm<sub>Ed</sub>', v: r.MEd, u: 'kNm/m', dp: 1, q: 1, big: 1, tol: 0.05 },
          { l: 'm<sub>Rd</sub>(n<sub>Ed</sub>)', v: r.MRd == null ? null : r.MRd / 1e6, u: 'kNm/m', dp: 1, big: 1 },
          { l: 'A<sub>sv,min</sub> per face', v: AvMin, u: 'mm²/m', dp: 0, q: 1 }
        ],
        checks: [
          { l: 'n–m interaction', u: r.util },
          { l: 'Vertical ≥ minimum', u: AvMin / Af },
          { l: 'Horizontal ≥ minimum', u: AhMin / Ah },
          { l: 'Vertical spacing ≤ min{3t; 400}', u: p.s / svmax }
        ],
        notes: ['Where vertical bars are utilised in compression and lie outside the horizontal bars, provide ≥ 4 links/m² unless mesh or φ ≤ 16 with cover &gt; 2φ (12.7(3)). Plain or lightly reinforced walls → Clause 14 ([[fig:14.1]]).']
      };
    },
    learn: `<h2>Walls (12.7)</h2><p>A wall is a column with b ≥ 4h. Design a 1 m strip as a braced slender compression member (same Annex O method), with e<sub>i</sub> = l<sub>0</sub>/400.</p>{{tab:12.4}}<p>Plain/lightly reinforced walls are covered by Clause 14:</p>{{fig:14.1}}{{tab:14.1}}`
  });
})(window.EC);
