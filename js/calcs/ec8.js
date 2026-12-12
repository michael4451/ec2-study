/* EN 1998-1 + SI 413 (Israel): seismic action, analysis and RC member design (DCM / DCH) */
(function (EC) {
  'use strict';
  const f = EC.f, P = EC.P, S = EC.svg;
  const Z8 = 'ec8';
  const reg = m => EC.register(Object.assign({ zone: Z8 }, m));
  const cls = () => Object.assign(P.cls(), { ref: '[[ec2:tab:5.1]]' });
  const fyk = () => Object.assign(P.fyk(), { ref: '' });
  const mat = p => { const fck = EC.fckOf(p.cls); return { fck, fcd: fck / 1.5, fyd: p.fyk / 1.15, esy: p.fyk / 1.15 / 200000, fctm: fck <= 50 ? 0.3 * Math.pow(fck, 2 / 3) : 2.12 * Math.log(1 + (fck + 8) / 10) }; };

  /* ================= SI 413 seismic action ================= */
  const SITES = () => window.IL_SITES || [];
  const FA = { A: [0.8, 0.8, 0.8, 0.8, 0.8], B: [1, 1, 1, 1, 1], C: [1.2, 1.2, 1.1, 1.0, 1.0], D: [1.6, 1.4, 1.2, 1.1, 1.0], E: [2.5, 1.7, 1.2, 0.9, 0.9] };
  const FV = { A: [0.8, 0.8, 0.8, 0.8, 0.8], B: [1, 1, 1, 1, 1], C: [1.7, 1.6, 1.5, 1.4, 1.3], D: [2.4, 2.0, 1.8, 1.6, 1.5], E: [3.5, 3.2, 2.8, 2.4, 2.4] };
  const lin = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]); return ys[ys.length - 1]; };
  const IMP = { 1: { t: 'א (I) — essential', g: 1.4, haz: 2, div: 1.4, nu: 0.4 }, 2: { t: 'ב (II) — important', g: 1.2, haz: 1, div: 1.2, nu: 0.4 }, 3: { t: 'ג (III) — ordinary', g: 1.0, haz: 0, div: 1, nu: 0.5 } };
  EC.IL = {
    Fa: (s, SS) => lin([0.25, 0.5, 0.75, 1.0, 1.25], FA[s], SS),
    Fv: (s, S1) => lin([0.1, 0.2, 0.3, 0.4, 0.5], FV[s], S1),
    IMP,
    // one hazard level, γI = 1 → functions Se(T), Sd(T) in g
    set(Z, SS, S1, soil, xi, TD, q, beta) {
      const Fa = EC.IL.Fa(soil, SS), Fv = EC.IL.Fv(soil, S1);
      const SDS = Fa * SS, SD1 = Fv * S1, TB = 0.2 * SD1 / SDS, TC = SD1 / SDS;
      const eta = Math.max(0.55, Math.sqrt(10 / (5 + xi)));
      const Se = T => T <= TB ? Z * Fa * (1 + T / TB * (eta * SS / Z - 1)) : T <= TC ? SS * Fa * eta : T <= TD ? S1 * Fv * eta / T : S1 * Fv * eta * TD / (T * T);
      const Sd = T => T <= TB ? Z * Fa * (2 / 3 + T / TB * (eta * SS / (q * Z) - 2 / 3)) : T <= TC ? Se(T) / q : Math.max(Se(T) / q, beta * Z);
      return { Z, SS, S1, Fa, Fv, SDS, SD1, TB, TC, TD, eta, Se, Sd, PGA: Fa * Z };
    },
    // full action for parameters p (site or manual, soil, importance…)
    action(p) {
      const imp = IMP[p.imp], row = SITES()[p.site];
      const man = p.src === 'manual' || !row;
      const v10 = man ? [p.Z, p.SS, p.S1] : row.slice(1, 4);
      const vH = man ? v10 : row.slice(1 + 3 * imp.haz, 4 + 3 * imp.haz);
      const a = EC.IL.set(v10[0], v10[1], v10[2], p.soil, p.xi, p.TD, p.q, 0.2);
      const b = EC.IL.set(vH[0], vH[1], vH[2], p.soil, p.xi, p.TD, p.q, 0.2);
      const g = imp.g, div = imp.div, twoSets = imp.haz > 0 && !man;
      return {
        a, b, g, div, twoSets, imp, name: man ? 'manual input' : row[0],
        Se: T => g * Math.max(a.Se(T), twoSets ? b.Se(T) / div : 0),
        Sd: T => g * Math.max(a.Sd(T), twoSets ? b.Sd(T) / div : 0),
        gov: !twoSets || a.SDS >= b.SDS / div ? a : b
      };
    }
  };
  const telAviv = Math.max(0, SITES().findIndex(r => r[0] === 'תל אביב-יפו'));
  const siteInfo = (r, short) => short ? `Z ${r[1]} · S<sub>S</sub> ${r[2]} · S<sub>1</sub> ${r[3]}` : `10%/50y: Z = ${r[1]}, S<sub>S</sub> = ${r[2]}, S<sub>1</sub> = ${r[3]} · 2%/50y: S<sub>S</sub> = ${r[8]}`;
  const actionParams = (withQ) => [
    { section: 'Site (SI 413 Annex D)' },
    { k: 'src', type: 'select', label: 'Seismic data', options: [{ v: 'site', t: 'Settlement' }, { v: 'manual', t: 'Manual' }], v: 'site', quiz: false },
    { k: 'site', type: 'search', label: 'Settlement (type in Hebrew)', list: SITES, info: siteInfo, v: telAviv, min: 0, max: Math.max(0, SITES().length - 1), step: 1, quiz: [0, Math.max(0, SITES().length - 1)], when: s => s.src === 'site', ref: '[[tab:IL3.1]]' },
    P.num('Z', 'Zone factor (PGA on rock, 10%/50y)', 'Z', 'g', 0.02, 0.4, 0.005, 0.1, { when: s => s.src === 'manual', quiz: false }),
    P.num('SS', 'Short-period acceleration on rock', 'S<sub>S</sub>', 'g', 0.05, 1.5, 0.01, 0.25, { when: s => s.src === 'manual', quiz: false }),
    P.num('S1', '1-second acceleration on rock', 'S<sub>1</sub>', 'g', 0.02, 0.8, 0.01, 0.06, { when: s => s.src === 'manual', quiz: false }),
    { k: 'soil', type: 'select', label: 'Site class', options: ['A', 'B', 'C', 'D', 'E'], v: 'C', ref: '[[tab:IL3.1]]', help: 'No soil data → use E. Class F needs a site-specific study.' },
    { k: 'imp', type: 'select', label: 'Importance class (γ<sub>I</sub>)', options: [1, 2, 3].map(v => ({ v, t: IMP[v].t.split(' — ')[0] + ' γ<sub>I</sub>=' + IMP[v].g })), v: 3, ref: '[[tab:IL4.3]]' },
    P.num('xi', 'Viscous damping', 'ξ', '%', 1, 20, 0.5, 5, { ref: '[[eq:IL4]]', quiz: false }),
    P.num('TD', 'T<sub>D</sub> (Annex G map)', 'T<sub>D</sub>', 's', 1, 8, 0.1, 4, { quiz: false, help: 'Read T<sub>D</sub> from the SI 413 Annex G map for the site.' })
  ].concat(withQ ? [P.num('q', 'Behaviour factor', 'q', '', 1, 6, 0.1, 3.9, { quiz: [1.5, 4.5] })] : []);

  function spectrumPlot(A, p, T1, opts) {
    const Tmax = Math.max(4, Math.min(8, p.TD + 1));
    const se = [], sd = [];
    for (let T = 0; T <= Tmax + 1e-9; T += Tmax / 240) { se.push([T, A.Se(T)]); sd.push([T, A.Sd(T)]); }
    const ymax = Math.max(0.2, Math.ceil(A.Se(A.gov.TB) * 1.15 * 10) / 10);
    const series = [{ pts: se, cls: 's1', label: 'S<tspan class="sub">e</tspan>(T) elastic' }, { pts: sd, cls: 's2', label: 'S<tspan class="sub">d</tspan>(T) design (q = ' + p.q + ')' }];
    if (A.twoSets && opts && opts.both) { const a = []; for (let T = 0; T <= Tmax; T += Tmax / 160) a.push([T, A.g * A.a.Se(T)]); series.push({ pts: a, cls: 's3 dash', label: '10%/50y × γ<tspan class="sub">I</tspan>' }); }
    return EC.plot({ xr: [0, Tmax], yr: [0, ymax], xl: 'period T [s]', yl: 'spectral acceleration [g]', series,
      vlines: [{ x: A.gov.TB, t: 'T<tspan class="sub">B</tspan>' }, { x: A.gov.TC, t: 'T<tspan class="sub">C</tspan>' }].concat(p.TD < Tmax ? [{ x: p.TD, t: 'T<tspan class="sub">D</tspan>' }] : []),
      marks: T1 != null ? [{ x: T1, y: A.Sd(T1), t: 'S<tspan class="sub">d</tspan>(T<tspan class="sub">1</tspan>) = ' + f(A.Sd(T1), 3) + 'g', cls: 'b' }, { x: T1, y: A.Se(T1), r: 4 }] : [] });
  }

  /* ---------- 1. Israeli response spectrum ---------- */
  reg({
    id: 'il-spectrum', group: 'Seismic action', title: 'Israeli response spectrum (SI 413)',
    desc: 'Settlement → Z, S<sub>S</sub>, S<sub>1</sub> → F<sub>a</sub>, F<sub>v</sub> → elastic and design spectra.',
    params: actionParams(true).concat([{ section: 'Structure' }, P.num('T1', 'Fundamental period', 'T<sub>1</sub>', 's', 0.05, 4, 0.01, 0.6, { quiz: [0.2, 1.5] })]),
    compute(p) {
      const A = EC.IL.action(p), a = A.a, G = A.gov;
      const steps = [
        { h: 'Site values', refs: '[[tab:IL3.1]]', html: `${A.name}: Z = <b>${a.Z}</b>, S<sub>S</sub> = <b>${a.SS}</b>, S<sub>1</sub> = <b>${a.S1}</b> (10%/50y)` + (A.twoSets ? `<br>Class ${A.imp.t.split(' ')[0]}: also ${A.imp.haz === 2 ? '2%' : '5%'}/50y: Z = ${A.b.Z}, S<sub>S</sub> = ${A.b.SS}, S<sub>1</sub> = ${A.b.S1}, divided by ${A.div}; the larger spectrum governs.` : '') },
        { h: 'Site coefficients', refs: '[[tab:IL3.2]] [[tab:IL3.3]]', html: `Site class ${p.soil}: F<sub>a</sub> = <b>${f(a.Fa, 3)}</b> (S<sub>S</sub> = ${a.SS}), F<sub>v</sub> = <b>${f(a.Fv, 3)}</b> (S<sub>1</sub> = ${a.S1})` },
        { h: 'Design spectral accelerations', eq: ['IL1', 'IL2'], html: `S<sub>DS</sub> = F<sub>a</sub>S<sub>S</sub> = <b>${f(a.SDS, 3)}g</b>; S<sub>D1</sub> = F<sub>v</sub>S<sub>1</sub> = <b>${f(a.SD1, 3)}g</b>` },
        { h: 'Corner periods', eq: ['IL-TB', 'IL-TC'], html: `T<sub>B</sub> = 0.2S<sub>D1</sub>/S<sub>DS</sub> = <b>${f(a.TB, 3)} s</b>; T<sub>C</sub> = S<sub>D1</sub>/S<sub>DS</sub> = <b>${f(a.TC, 3)} s</b>; T<sub>D</sub> = ${p.TD} s (map)` },
        { h: 'Damping correction', eq: 'IL4', html: `η = √(10/(5 + ξ)) = √(10/${5 + p.xi}) = <b>${f(a.eta, 3)}</b> ≥ 0.55` },
        { h: 'Elastic spectrum', eq: ['IL3.1', 'IL3.2', 'IL3.3', 'IL3.4'], html: `Plateau S<sub>e</sub> = S<sub>S</sub>F<sub>a</sub>ηγ<sub>I</sub> = ${a.SS}·${f(a.Fa, 2)}·${f(a.eta, 3)}·${A.g} = <b>${f(A.Se(a.TB), 3)}g</b>` + (A.twoSets ? ` (envelope with the ${A.imp.haz === 2 ? '2%' : '5%'}/50y set)` : '') + `<br>At T<sub>1</sub> = ${p.T1} s: S<sub>e</sub>(T<sub>1</sub>) = <b>${f(A.Se(p.T1), 3)}g</b>` },
        { h: 'Peak ground acceleration', eq: 'IL5', html: `PGA = F<sub>a</sub>·Z·γ<sub>I</sub> = <b>${f(a.PGA * A.g, 3)}g</b>` },
        { h: 'Design spectrum', eq: ['IL6.1', 'IL6.2', 'IL6.3', 'IL6.4'], html: `S<sub>d</sub>(T<sub>1</sub>) = <b>${f(A.Sd(p.T1), 3)}g</b> (q = ${p.q}); lower bound β·Z·γ<sub>I</sub> = 0.2·${a.Z}·${A.g} = ${f(0.2 * a.Z * A.g, 3)}g` }
      ];
      return {
        svg: spectrumPlot(A, p, p.T1, { both: true }), steps,
        out: [
          { l: 'F<sub>a</sub>', v: a.Fa, dp: 3, q: 1 }, { l: 'F<sub>v</sub>', v: a.Fv, dp: 3, q: 1 },
          { l: 'S<sub>DS</sub>', v: a.SDS, u: 'g', dp: 3, q: 1 }, { l: 'S<sub>D1</sub>', v: a.SD1, u: 'g', dp: 3, q: 1 },
          { l: 'T<sub>B</sub>', v: a.TB, u: 's', dp: 3, q: 1 }, { l: 'T<sub>C</sub>', v: a.TC, u: 's', dp: 3, q: 1 },
          { l: 'PGA', v: a.PGA * A.g, u: 'g', dp: 3, q: 1 },
          { l: 'S<sub>e</sub>(T<sub>1</sub>)', v: A.Se(p.T1), u: 'g', dp: 3, q: 1 },
          { l: 'S<sub>d</sub>(T<sub>1</sub>)', v: A.Sd(p.T1), u: 'g', dp: 3, q: 1, big: 1 }
        ],
        checks: [{ l: 'Site class F needs a site study', ok: true, txt: 'A–E' }, { l: 'η ≥ 0.55', u: 0.55 / a.eta }],
        notes: ['Formula (6.2) prints S<sub>e</sub>·γ<sub>I</sub>/q. S<sub>e</sub> already contains γ<sub>I</sub>, so the tool uses S<sub>e</sub>/q, which is continuous with (6.1) at T<sub>B</sub>.', 'Buildings over 50 m without thick perimeter walls: use ξ ≤ 3% (3.2.4).']
      };
    },
    learn: `<h2>Where the Israeli spectrum comes from</h2>
      <p>SI 413 replaces the EN 1998-1 spectrum shapes (Type 1/Type 2 with a<sub>g</sub>, S, T<sub>B</sub>, T<sub>C</sub>, T<sub>D</sub>) with a uniform-hazard approach similar to ASCE 7. Each settlement in Annex D has three numbers for each hazard level: the zone factor <b>Z</b> (PGA on rock), <b>S<sub>S</sub></b> (spectral acceleration on rock at short period) and <b>S<sub>1</sub></b> (at 1 s).</p>
      <h2>Soil</h2><p>The site class (A–E by v<sub>s,30</sub>) gives two amplification factors: F<sub>a</sub> for the short-period plateau and F<sub>v</sub> for the velocity branch. Soft soils amplify weak shaking more than strong shaking, so the factors decrease as S<sub>S</sub>, S<sub>1</sub> grow. {{tab:IL3.2}} {{tab:IL3.3}}</p>
      <h2>Shape</h2><p>S<sub>DS</sub> = F<sub>a</sub>S<sub>S</sub> and S<sub>D1</sub> = F<sub>v</sub>S<sub>1</sub>. The corner periods follow from them: T<sub>C</sub> = S<sub>D1</sub>/S<sub>DS</sub> and T<sub>B</sub> = 0.2T<sub>C</sub>. {{eq:IL3.1}} {{eq:IL3.2}} {{eq:IL3.3}} {{eq:IL3.4}}</p>
      <h2>Importance</h2><p>γ<sub>I</sub> multiplies the whole spectrum. Classes א and ב must also be checked against a rarer event (2% or 5% in 50 years) divided by 1.4 or 1.2; the worse governs. {{tab:IL4.3}}</p>
      <h2>Design spectrum</h2><p>For linear analysis the elastic spectrum is divided by q, with the 2/3 start at T = 0 and a floor of 0.2Z·γ<sub>I</sub>. {{eq:IL6.1}} {{eq:IL6.4}}</p>`
  });

  /* ---------- 2. Behaviour factor ---------- */
  const SYS = {
    frame: { t: 'Frame / frame-equivalent dual', m: 3.0, h: 4.5, au: true, kw: false },
    dualw: { t: 'Wall-equivalent dual', m: 3.0, h: 4.5, au: true, kw: false },
    coupled: { t: 'Coupled walls', m: 3.0, h: 4.5, au: true, kw: true },
    wall: { t: 'Uncoupled walls', m: 3.0, h: 4.0, au: true, kw: true },
    tors: { t: 'Torsionally flexible', m: 2.0, h: 3.0, au: false, kw: false },
    pend: { t: 'Inverted pendulum', m: 1.5, h: 2.0, au: false, kw: false }
  };
  const AU = [{ v: 1.1, t: '1.1 one-storey frame' }, { v: 1.2, t: '1.2 multi-storey one-bay frame / coupled or wall-eq. dual' }, { v: 1.3, t: '1.3 multi-storey multi-bay frame / frame-eq. dual' }, { v: 1.0, t: '1.0 two uncoupled walls per direction' }, { v: 1.15, t: '1.1–1.2 other uncoupled walls (mean)' }];
  function qOf(p) {
    const s = SYS[p.sys];
    // Table 5.1: DCM frame/dual/coupled 3.0αu/α1, uncoupled walls 3.0; DCH 4.5αu/α1, uncoupled walls 4.0αu/α1
    const useAu = s.au && !(p.dc === 'M' && p.sys === 'wall');
    const au = useAu ? p.au : 1;
    const base = p.dc === 'H' ? s.h : s.m;
    const q0r = base * au;
    const q0 = q0r * (p.reg ? 1 : 0.8);
    const a0 = p.hwlw;
    const kw = s.kw ? EC.clamp((1 + a0) / 3, 0.5, 1) : 1;
    const q = Math.max(1.5, q0 * kw);
    const muPhi0 = p.T1 >= p.TC ? 2 * q0 - 1 : 1 + 2 * (q0 - 1) * p.TC / p.T1;
    const muPhi = muPhi0 * (p.steel === 'B' ? 1.5 : 1);
    return { s, au, useAu, base, q0r, q0, kw, q, a0, muPhi0, muPhi };
  }
  EC.ec8q = qOf;
  reg({
    id: 'behaviour-q', group: 'Analysis', title: 'Behaviour factor q & curvature ductility',
    desc: 'q = q<sub>0</sub>k<sub>w</sub> ≥ 1.5 for RC systems (Table 5.1), and the μ<sub>φ</sub> the critical regions must deliver.',
    params: [
      { k: 'dc', type: 'select', label: 'Ductility class', options: [{ v: 'M', t: 'DCM' }, { v: 'H', t: 'DCH' }], v: 'M' },
      { k: 'sys', type: 'select', label: 'Structural system', options: Object.entries(SYS).map(([v, o]) => ({ v, t: o.t })), v: 'frame', ref: '[[tab:5.1]]' },
      { k: 'au', type: 'select', label: 'α<sub>u</sub>/α<sub>1</sub>', options: AU, v: 1.3, when: s => SYS[s.sys].au },
      { k: 'reg', type: 'select', label: 'Regular in elevation', options: [{ v: 1, t: 'Yes' }, { v: 0, t: 'No (×0.8)' }], v: 1, ref: '[[tab:4.1]]' },
      P.num('hwlw', 'Prevailing wall aspect ratio Σh<sub>w</sub>/Σl<sub>w</sub>', 'α<sub>0</sub>', '', 0.5, 6, 0.1, 3, { when: s => SYS[s.sys].kw, ref: '[[eq:5.3]]' }),
      { section: 'Ductility demand' },
      P.num('T1', 'Fundamental period', 'T<sub>1</sub>', 's', 0.05, 3, 0.01, 0.6, { quiz: [0.2, 1.2] }),
      P.num('TC', 'Corner period', 'T<sub>C</sub>', 's', 0.2, 1.5, 0.01, 0.5, { quiz: [0.3, 0.8] }),
      { k: 'steel', type: 'select', label: 'Steel ductility class in critical regions', options: [{ v: 'C', t: 'Class C' }, { v: 'B', t: 'Class B (×1.5)' }], v: 'C' }
    ],
    compute(p) {
      const r = qOf(p);
      const W = 560, H = 190, sc = 440 / 7;
      const bar = (y, v, lab, cls) => `<rect x="100" y="${y}" width="${v * sc}" height="26" rx="5" class="${cls}"/><text x="92" y="${y + 18}" text-anchor="end">${lab}</text><text x="${106 + v * sc}" y="${y + 18}">${f(v, 2)}</text>`;
      const svg = S.wrap(W, H, `${bar(20, r.q0, 'q<sub>0</sub>', 'fill-a')}${bar(60, r.kw, 'k<sub>w</sub>', 'fill-b')}${bar(100, r.q, 'q', 'fill-ok')}${bar(140, Math.min(r.muPhi, 7), 'μ<sub>φ</sub>', 'fill-c')}<line class="vl" x1="${100 + 1.5 * sc}" y1="12" x2="${100 + 1.5 * sc}" y2="130"/><text class="sm" x="${104 + 1.5 * sc}" y="12">1.5</text>`);
      const steps = [
        { h: 'Basic value', refs: '[[tab:5.1]]', html: `${r.s.t}, DC${p.dc}: q<sub>0</sub> = ${r.base}${r.useAu ? '·α<sub>u</sub>/α<sub>1</sub> = ' + r.base + '·' + r.au + ' = ' + f(r.q0r, 2) : ''}${p.reg ? '' : ' → ×0.8 (irregular in elevation)'} → <b>q<sub>0</sub> = ${f(r.q0, 2)}</b>` },
        { h: 'Failure-mode factor', eq: ['5.2', '5.3'], html: SYS[p.sys].kw ? `α<sub>0</sub> = ${p.hwlw} → k<sub>w</sub> = (1 + α<sub>0</sub>)/3 = ${f((1 + p.hwlw) / 3, 3)} within [0.5; 1] → <b>${f(r.kw, 3)}</b>` : 'Frame-type systems: k<sub>w</sub> = <b>1.0</b>' },
        { h: 'Behaviour factor', eq: '5.1', html: `q = q<sub>0</sub>k<sub>w</sub> = ${f(r.q0, 2)}·${f(r.kw, 3)} = ${f(r.q0 * r.kw, 2)} ≥ 1.5 → <b>q = ${f(r.q, 2)}</b>` },
        { h: 'Curvature ductility factor', eq: p.T1 >= p.TC ? '5.4' : '5.5', html: `${p.T1 >= p.TC ? `T<sub>1</sub> ≥ T<sub>C</sub>: μ<sub>φ</sub> = 2q<sub>0</sub> − 1` : `T<sub>1</sub> &lt; T<sub>C</sub>: μ<sub>φ</sub> = 1 + 2(q<sub>0</sub> − 1)T<sub>C</sub>/T<sub>1</sub>`} = <b>${f(r.muPhi0, 2)}</b>${p.steel === 'B' ? ` × 1.5 (class B steel) = <b>${f(r.muPhi, 2)}</b>` : ''}` }
      ];
      return {
        svg, steps,
        out: [{ l: 'q<sub>0</sub>', v: r.q0, dp: 2, q: 1 }, { l: 'k<sub>w</sub>', v: r.kw, dp: 3, q: 1 }, { l: 'q', v: r.q, dp: 2, q: 1, big: 1 }, { l: 'μ<sub>φ</sub>', v: r.muPhi, dp: 2, q: 1 }],
        checks: [{ l: 'q ≥ 1.5', u: 1.5 / Math.max(r.q, 1e-6) }, { l: 'DCM and DCH are both allowed in Israel (NA)', ok: true, txt: 'DC' + p.dc }],
        notes: ['μ<sub>φ</sub> feeds the confinement of columns [[eq:5.15]] and walls [[eq:5.20]].']
      };
    },
    learn: `<h2>What q means</h2><p>q reduces the elastic forces to design forces because a ductile structure can dissipate energy in plastic hinges. It is not free: the larger q, the more ductility (μ<sub>φ</sub>) the critical regions must deliver, which costs confinement and detailing.</p>
      {{tab:5.1}}
      <h2>Overstrength α<sub>u</sub>/α<sub>1</sub></h2><p>α<sub>1</sub> is the load multiplier at the first hinge, α<sub>u</sub> at the mechanism. Redundant frames reach the mechanism much later, so they earn a larger q.</p>
      <h2>Walls: k<sub>w</sub></h2><p>Squat walls fail in shear, which is brittle; k<sub>w</sub> = (1 + α<sub>0</sub>)/3 penalises low aspect ratios. {{eq:5.2}}</p>
      <h2>From q to μ<sub>φ</sub></h2><p>The equal-displacement rule (long periods) gives μ<sub>δ</sub> = q and μ<sub>φ</sub> ≈ 2q<sub>0</sub> − 1. In the short-period range the equal-energy rule requires more. {{eq:5.4}} {{eq:5.5}}</p>`
  });

  /* ---------- 3. Lateral force method ---------- */
  reg({
    id: 'lateral-force', group: 'Analysis', title: 'Lateral force method',
    desc: 'T<sub>1</sub> = C<sub>t</sub>H<sup>3/4</sup> → F<sub>b</sub> = S<sub>d</sub>(T<sub>1</sub>)·m·λ → storey forces, plus accidental torsion δ.',
    params: actionParams(true).concat([
      { section: 'Building' },
      P.num('n', 'Number of storeys', 'n', '', 1, 20, 1, 6, { quiz: [3, 12] }),
      P.num('hs', 'Storey height', 'h<sub>s</sub>', 'm', 2.5, 5, 0.05, 3.0, { quiz: [2.8, 3.6] }),
      P.num('ms', 'Seismic mass per storey', 'm<sub>i</sub>', 't', 50, 3000, 10, 400, { quiz: [200, 900] }),
      { k: 'Ct', type: 'select', label: 'C<sub>t</sub>', options: [{ v: 0.075, t: '0.075 RC frames' }, { v: 0.05, t: '0.050 walls / other' }], v: 0.075, ref: '[[eq:4.6]]' },
      P.num('xL', 'Element position from centre', 'x/L<sub>e</sub>', '', 0, 0.5, 0.01, 0.4, { ref: '[[eq:4.12]]', quiz: false })
    ]),
    compute(p) {
      const A = EC.IL.action(p), G = A.gov;
      const H = p.n * p.hs, T1 = p.Ct * Math.pow(H, 0.75);
      const Tlim = Math.min(4 * G.TC, 2.0);
      const lam = T1 <= 2 * G.TC && p.n > 2 ? 0.85 : 1.0;
      const Sd = A.Sd(T1), m = p.n * p.ms;
      const Fb = Sd * 9.81 * m * lam;
      const zs = [], Fi = []; let sz = 0;
      for (let i = 1; i <= p.n; i++) { zs.push(i * p.hs); sz += i * p.hs * p.ms; }
      zs.forEach(z => Fi.push(Fb * z * p.ms / sz));
      const delta = 1 + 0.6 * p.xL;
      // drawing: elevation + force arrows
      const W = 560, Hh = 320, bh = 270, sc = bh / H, fx = Math.max(...Fi);
      let g = `<rect class="conc" x="150" y="${300 - bh}" width="120" height="${bh}"/><line class="ln" x1="110" y1="300" x2="310" y2="300"/>`;
      zs.forEach((z, i) => { const y = 300 - z * sc; g += `<line class="ln" x1="150" y1="${y}" x2="270" y2="${y}"/><line class="arr" x1="${270 + 8 + 200 * Fi[i] / fx}" y1="${y}" x2="278" y2="${y}" marker-end="url(#ah)"/><text class="sm" x="${284 + 200 * Fi[i] / fx}" y="${y + 4}">${f(Fi[i], 0)} kN</text>`; });
      g += `<text x="140" y="${300 - bh / 2}" text-anchor="end">H = ${f(H, 1)} m</text><text x="210" y="318" text-anchor="middle">F<sub>b</sub> = ${f(Fb, 0)} kN</text>`;
      const svg = S.wrap(W, Hh, `<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" class="ahd"/></marker></defs>${g}`);
      const steps = [
        { h: 'Fundamental period', eq: '4.6', html: `H = ${p.n}·${p.hs} = ${f(H, 2)} m; T<sub>1</sub> = C<sub>t</sub>H<sup>3/4</sup> = ${p.Ct}·${f(H, 2)}<sup>0.75</sup> = <b>${f(T1, 3)} s</b>` },
        { h: 'Applicability', refs: '[[tab:4.1]]', html: `T<sub>1</sub> ≤ min(4T<sub>C</sub>; 2.0 s) = ${f(Tlim, 2)} s → ${T1 <= Tlim ? 'OK' : '<b>not satisfied: use modal analysis</b>'}; the building must also be regular in elevation.` },
        { h: 'Design spectrum ordinate', html: `${A.name}, class ${p.soil}: T<sub>B</sub> = ${f(G.TB, 3)} s, T<sub>C</sub> = ${f(G.TC, 3)} s → S<sub>d</sub>(T<sub>1</sub>) = <b>${f(Sd, 4)}g</b>` },
        { h: 'Base shear', eq: '4.5', html: `λ = ${lam} (${lam < 1 ? 'T<sub>1</sub> ≤ 2T<sub>C</sub> and more than 2 storeys' : 'otherwise'}); m = ${p.n}·${p.ms} = ${m} t<br>F<sub>b</sub> = S<sub>d</sub>(T<sub>1</sub>)·g·m·λ = ${f(Sd, 4)}·9.81·${m}·${lam} = <b>${f(Fb, 0)} kN</b> (${f(100 * Fb / (9.81 * m), 2)}% of the weight)` },
        { h: 'Storey forces (linear mode)', eq: '4.11', html: `F<sub>i</sub> = F<sub>b</sub>·z<sub>i</sub>m<sub>i</sub>/Σz<sub>j</sub>m<sub>j</sub>: top storey F<sub>${p.n}</sub> = <b>${f(Fi[p.n - 1], 0)} kN</b>; first storey F<sub>1</sub> = ${f(Fi[0], 0)} kN` },
        { h: 'Accidental torsion', eq: ['4.3', '4.12'], html: `e<sub>ai</sub> = ±0.05L<sub>i</sub>. Simplified: δ = 1 + 0.6x/L<sub>e</sub> = 1 + 0.6·${p.xL} = <b>${f(delta, 3)}</b> on the element forces.` }
      ];
      return {
        svg, steps,
        out: [{ l: 'T<sub>1</sub>', v: T1, u: 's', dp: 3, q: 1 }, { l: 'S<sub>d</sub>(T<sub>1</sub>)', v: Sd, u: 'g', dp: 4, q: 1 }, { l: 'λ', v: lam, dp: 2 }, { l: 'F<sub>b</sub>', v: Fb, u: 'kN', dp: 0, q: 1, big: 1 }, { l: 'F<sub>top</sub>', v: Fi[p.n - 1], u: 'kN', dp: 0, q: 1 }, { l: 'δ', v: delta, dp: 3, q: 1 }],
        checks: [{ l: 'T<sub>1</sub> ≤ min(4T<sub>C</sub>; 2 s)', u: T1 / Tlim }],
        notes: ['The Israeli NA: transfer structures are generally not allowed (4.5); see the Israeli rules tool.']
      };
    },
    learn: `<h2>When the method applies</h2><p>The lateral force method assumes the response is dominated by the first mode. It is allowed for buildings regular in elevation with T<sub>1</sub> ≤ min(4T<sub>C</sub>; 2 s). {{tab:4.1}}</p>
      <h2>Base shear</h2>{{eq:4.5}}<p>λ = 0.85 accounts for the effective modal mass being less than the total mass in buildings with 3 or more storeys and T<sub>1</sub> ≤ 2T<sub>C</sub>.</p>
      <h2>Period</h2>{{eq:4.6}}<p>The empirical formula is a first estimate; Rayleigh's method or a modal analysis gives a better value.</p>
      <h2>Distribution</h2>{{eq:4.11}}<p>Forces grow linearly with height (inverted triangle).</p>
      <h2>Accidental torsion</h2>{{eq:4.3}}{{eq:4.12}}`
  });

  /* ---------- 4. Strong column / weak beam ---------- */
  reg({
    id: 'scwb', group: 'Members', title: 'Strong column – weak beam (4.29)',
    desc: 'ΣM<sub>Rc</sub> ≥ 1.3ΣM<sub>Rb</sub> at every beam–column joint of frames.',
    params: [
      P.num('Mca', 'Column above: M<sub>Rc</sub>', 'M<sub>Rc,a</sub>', 'kNm', 0, 2000, 5, 320, { quiz: [150, 600] }),
      P.num('Mcb', 'Column below: M<sub>Rc</sub>', 'M<sub>Rc,b</sub>', 'kNm', 0, 2000, 5, 360, { quiz: [150, 600] }),
      P.num('Mbl', 'Beam left: M<sub>Rb</sub> (hogging)', 'M<sub>Rb,l</sub>', 'kNm', 0, 2000, 5, 280, { quiz: [150, 500] }),
      P.num('Mbr', 'Beam right: M<sub>Rb</sub> (sagging)', 'M<sub>Rb,r</sub>', 'kNm', 0, 2000, 5, 190, { quiz: [100, 400] })
    ],
    compute(p) {
      const sc = p.Mca + p.Mcb, sb = p.Mbl + p.Mbr, ratio = sc / Math.max(1e-6, 1.3 * sb);
      const k = v => 18 + 60 * v / Math.max(sc, sb, 1);
      const g = `<rect class="conc" x="250" y="20" width="60" height="280"/><rect class="conc" x="40" y="130" width="480" height="60"/>
        <circle class="mom ${ratio >= 1 ? 'ok' : 'bad'}" cx="280" cy="160" r="26"/>
        <path class="arr2" d="M ${280 - k(p.Mca)} 70 A ${k(p.Mca)} ${k(p.Mca)} 0 0 1 ${280 + k(p.Mca)} 70"/><text x="330" y="60">M<sub>Rc,a</sub> = ${p.Mca}</text>
        <path class="arr2" d="M ${280 - k(p.Mcb)} 250 A ${k(p.Mcb)} ${k(p.Mcb)} 0 0 0 ${280 + k(p.Mcb)} 250"/><text x="330" y="275">M<sub>Rc,b</sub> = ${p.Mcb}</text>
        <path class="arr3" d="M 120 ${160 - k(p.Mbl)} A ${k(p.Mbl)} ${k(p.Mbl)} 0 0 0 120 ${160 + k(p.Mbl)}"/><text x="40" y="120">M<sub>Rb,l</sub> = ${p.Mbl}</text>
        <path class="arr3" d="M 440 ${160 - k(p.Mbr)} A ${k(p.Mbr)} ${k(p.Mbr)} 0 0 1 440 ${160 + k(p.Mbr)}"/><text x="420" y="120">M<sub>Rb,r</sub> = ${p.Mbr}</text>
        <text x="280" y="318" text-anchor="middle">ΣM<sub>Rc</sub>/ΣM<sub>Rb</sub> = ${f(sc / Math.max(sb, 1e-6), 2)} (needs ≥ 1.30)</text>`;
      return {
        svg: S.wrap(560, 330, g),
        steps: [
          { h: 'Sum of column capacities', html: `ΣM<sub>Rc</sub> = ${p.Mca} + ${p.Mcb} = <b>${sc} kNm</b> (with the axial force of the seismic situation)` },
          { h: 'Sum of beam capacities', html: `ΣM<sub>Rb</sub> = ${p.Mbl} + ${p.Mbr} = <b>${sb} kNm</b> (incl. slab bars within the effective width, 5.4.3.1.1)` },
          { h: 'Capacity design rule', eq: '4.29', html: `ΣM<sub>Rc</sub> ≥ 1.3ΣM<sub>Rb</sub> → ${sc} ≥ ${f(1.3 * sb, 0)} → <b>${ratio >= 1 ? 'OK' : 'NOT OK'}</b>` },
          { h: 'If the rule is not met', html: 'Increase column size/steel, or reduce beam steel (beams must still carry the gravity and seismic combination). Top storey joints and single-storey frames are exempt (4.4.2.3(6)).' }
        ],
        out: [{ l: 'ΣM<sub>Rc</sub>', v: sc, u: 'kNm', dp: 0 }, { l: '1.3ΣM<sub>Rb</sub>', v: 1.3 * sb, u: 'kNm', dp: 0, q: 1 }, { l: 'ΣM<sub>Rc</sub>/ΣM<sub>Rb</sub>', v: sc / Math.max(sb, 1e-6), dp: 2, q: 1, big: 1 }],
        checks: [{ l: 'ΣM<sub>Rc</sub> ≥ 1.3ΣM<sub>Rb</sub>', u: 1 / Math.max(ratio, 1e-6) }]
      };
    },
    learn: `<h2>Why</h2><p>A storey mechanism (soft storey, hinges at both ends of all columns of one storey) needs very little energy and leads to collapse. Making columns 30% stronger than the beams pushes the hinges into the beams, so the whole frame takes part in dissipating energy (beam-sway mechanism).</p>{{eq:4.29}}
      <p>The check is done in both directions of the seismic action (positive and negative), with the beam moments acting in the same rotational sense. In DCM and DCH it applies to all primary seismic frames of 2 or more storeys.</p>`
  });

  /* ---------- 5. Beam capacity-design shear ---------- */
  reg({
    id: 'beam-capshear', group: 'Members', title: 'Beam — capacity design shear & critical region',
    desc: 'V<sub>Ed</sub> from the beam flexural capacities (5.4.2.2) + hoop spacing in l<sub>cr</sub> (5.4.3.1.2).',
    params: [
      { k: 'dc', type: 'select', label: 'Ductility class', options: [{ v: 'M', t: 'DCM γ<sub>Rd</sub>=1.0' }, { v: 'H', t: 'DCH γ<sub>Rd</sub>=1.2' }], v: 'M' },
      P.num('lcl', 'Clear span', 'l<sub>cl</sub>', 'm', 2, 12, 0.1, 6, { quiz: [4, 8] }),
      P.num('w', 'Gravity load in seismic combination g + ψ<sub>2</sub>q', 'w', 'kN/m', 0, 150, 1, 40, { quiz: [20, 70] }),
      P.num('Mm', 'Hogging capacity at ends', 'M<sub>Rb</sub><sup>−</sup>', 'kNm', 10, 1500, 5, 260, { quiz: [150, 450] }),
      P.num('Mp', 'Sagging capacity at ends', 'M<sub>Rb</sub><sup>+</sup>', 'kNm', 10, 1500, 5, 170, { quiz: [80, 300] }),
      P.num('rc', 'Joint ratio ΣM<sub>Rc</sub>/ΣM<sub>Rb</sub>', 'ΣM<sub>Rc</sub>/ΣM<sub>Rb</sub>', '', 0.5, 3, 0.05, 1.4, { ref: '[[eq:5.8]]', quiz: false }),
      { section: 'Section & links' },
      P.num('hw', 'Beam depth', 'h<sub>w</sub>', 'mm', 300, 1200, 10, 550, { quiz: [450, 700] }),
      P.num('bw', 'Beam width', 'b<sub>w</sub>', 'mm', 200, 800, 10, 300, { quiz: false }),
      P.bar('dbL', 'Longitudinal bars', 20, 'd<sub>bL</sub>'),
      P.bar('dbw', 'Hoops', 8, 'd<sub>bw</sub>'),
      P.num('nl', 'Hoop legs', 'n', '', 2, 6, 1, 2, { quiz: false }),
      P.num('s', 'Hoop spacing in l<sub>cr</sub>', 's', 'mm', 50, 300, 5, 125, { quiz: [75, 200] }),
      fyk()
    ],
    compute(p) {
      const gR = p.dc === 'H' ? 1.2 : 1.0, fac = Math.min(1, p.rc);
      const VG = p.w * p.lcl / 2, VM = gR * fac * (p.Mm + p.Mp) / p.lcl;
      const Vmax = VG + VM, Vmin = VG - VM, zeta = Vmin / Vmax;
      const d = p.hw - 30 - p.dbw - p.dbL / 2, z = 0.9 * d;
      const Asw = p.nl * Math.PI * p.dbw * p.dbw / 4, fywd = p.fyk / 1.15;
      const VRs = Asw / p.s * z * fywd * 1.0 / 1000;
      const smax = Math.min(p.hw / 4, 24 * p.dbw, p.dc === 'H' ? 175 : 225, (p.dc === 'H' ? 6 : 8) * p.dbL);
      const lcr = (p.dc === 'H' ? 1.5 : 1.0) * p.hw;
      const X = x => 40 + x / p.lcl * 480, Y = v => 150 - v / Math.max(Vmax, 1) * 110;
      let g = `<line class="ax" x1="40" y1="150" x2="520" y2="150"/>`;
      g += `<path class="ser s1" d="M${X(0)},${Y(Vmax)} L${X(p.lcl)},${Y(Vmax - p.w * p.lcl)}"/><path class="ser s2" d="M${X(0)},${Y(-Vmin)} L${X(p.lcl)},${Y(-Vmin - p.w * p.lcl)}"/>`;
      g += `<rect class="zone8" x="${X(0)}" y="20" width="${lcr / 1000 / p.lcl * 480}" height="260"/><rect class="zone8" x="${X(p.lcl) - lcr / 1000 / p.lcl * 480}" y="20" width="${lcr / 1000 / p.lcl * 480}" height="260"/>`;
      g += `<text class="sm" x="${X(0) + 4}" y="${Y(Vmax) - 6}">V<sub>max</sub> = ${f(Vmax, 0)} kN</text><text class="sm" x="${X(0) + 4}" y="${Y(-Vmin) + 14}">${f(-Vmin, 0)}</text><text class="sm" x="${X(0) + 4}" y="296">l<sub>cr</sub> = ${f(lcr, 0)} mm</text>`;
      const svg = S.wrap(560, 310, g);
      return {
        svg,
        steps: [
          { h: 'Gravity shear', html: `V<sub>G</sub> = w·l<sub>cl</sub>/2 = ${p.w}·${p.lcl}/2 = <b>${f(VG, 1)} kN</b>` },
          { h: 'Shear from end capacities', eq: '5.8', html: `M<sub>i,d</sub> = γ<sub>Rd</sub>M<sub>Rb,i</sub>·min(1; ΣM<sub>Rc</sub>/ΣM<sub>Rb</sub>) → ΔV = γ<sub>Rd</sub>·${f(fac, 2)}·(${p.Mm} + ${p.Mp})/${p.lcl} = <b>${f(VM, 1)} kN</b> (γ<sub>Rd</sub> = ${gR})` },
          { h: 'Design shear envelope', html: `V<sub>Ed,max</sub> = ${f(VG, 1)} + ${f(VM, 1)} = <b>${f(Vmax, 1)} kN</b>; V<sub>Ed,min</sub> = ${f(Vmin, 1)} kN; ζ = V<sub>min</sub>/V<sub>max</sub> = ${f(zeta, 2)}` + (p.dc === 'H' && zeta < -0.5 ? '<br>DCH with ζ &lt; −0.5: inclined bars needed if V<sub>max</sub> exceeds (2 + ζ)f<sub>ctd</sub>b<sub>w</sub>d (5.5.3.1.2).' : '') },
          { h: 'Critical region', html: `l<sub>cr</sub> = ${p.dc === 'H' ? '1.5' : '1.0'}h<sub>w</sub> = <b>${f(lcr, 0)} mm</b> from the column face` },
          { h: 'Hoop spacing', eq: '5.13', html: `s ≤ min{h<sub>w</sub>/4; 24d<sub>bw</sub>; ${p.dc === 'H' ? 175 : 225}; ${p.dc === 'H' ? 6 : 8}d<sub>bL</sub>} = min{${f(p.hw / 4, 0)}; ${24 * p.dbw}; ${p.dc === 'H' ? 175 : 225}; ${(p.dc === 'H' ? 6 : 8) * p.dbL}} = <b>${f(smax, 0)} mm</b>; first hoop ≤ 50 mm from the face` },
          { h: 'Shear resistance of the links', refs: '[[ec2:eq:8.42]]', html: `With cotθ = 1 in the critical region: V<sub>Rd,s</sub> = A<sub>sw</sub>/s·z·f<sub>ywd</sub> = ${f(Asw, 0)}/${p.s}·${f(z, 0)}·${f(fywd, 0)} = <b>${f(VRs, 0)} kN</b>` }
        ],
        out: [{ l: 'V<sub>G</sub>', v: VG, u: 'kN', dp: 1 }, { l: 'V<sub>Ed,max</sub>', v: Vmax, u: 'kN', dp: 1, q: 1, big: 1 }, { l: 'ζ', v: zeta, dp: 2, q: 1 }, { l: 'l<sub>cr</sub>', v: lcr, u: 'mm', dp: 0, q: 1 }, { l: 's<sub>max</sub>', v: smax, u: 'mm', dp: 0, q: 1 }, { l: 'V<sub>Rd,s</sub>', v: VRs, u: 'kN', dp: 0, q: 1 }],
        checks: [{ l: 'V<sub>Ed,max</sub> ≤ V<sub>Rd,s</sub>', u: Vmax / VRs }, { l: 's ≤ s<sub>max</sub> in l<sub>cr</sub>', u: p.s / smax }, { l: 'd<sub>bw</sub> ≥ 6 mm', u: 6 / p.dbw }]
      };
    },
    learn: `<h2>Capacity design for shear</h2><p>Shear failure is brittle, so beams must never fail in shear before they yield in bending. Instead of the analysis shear, EC8 uses the shear that exists when both ends have formed plastic hinges, plus gravity. The overstrength factor γ<sub>Rd</sub> covers steel strain hardening and the actual yield strength.</p>{{eq:5.8}}
      <p>If the columns are weaker than the beams (ratio &lt; 1), the hinges form in the columns and the beam end moments are limited by them.</p>
      <h2>Critical regions</h2><p>Within l<sub>cr</sub> the hoops prevent bar buckling and confine the compression zone: {{eq:5.13}}</p>`
  });

  /* ---------- 6. Column confinement ---------- */
  function colSection(p, r) {
    const W = 560, H = 320, sc = 260 / Math.max(p.bc, p.hc), ox = 40 + (260 - p.bc * sc) / 2, oy = 30 + (260 - p.hc * sc) / 2;
    const cc = (p.c + p.dbw / 2) * sc;
    let g = `<rect class="conc" x="${ox}" y="${oy}" width="${p.bc * sc}" height="${p.hc * sc}"/>`;
    g += `<rect class="core" x="${ox + cc}" y="${oy + cc}" width="${r.b0 * sc}" height="${r.h0 * sc}"/>`;
    // confined core (parabolas)
    g += `<rect class="hoop" x="${ox + cc}" y="${oy + cc}" width="${r.b0 * sc}" height="${r.h0 * sc}" rx="4"/>`;
    for (let i = 1; i < p.nx - 1; i++) { const x = ox + cc + i * r.b0 / (p.nx - 1) * sc; g += `<line class="hoop" x1="${x}" y1="${oy + cc}" x2="${x}" y2="${oy + cc + r.h0 * sc}"/>`; }
    for (let j = 1; j < p.ny - 1; j++) { const y = oy + cc + j * r.h0 / (p.ny - 1) * sc; g += `<line class="hoop" x1="${ox + cc}" y1="${y}" x2="${ox + cc + r.b0 * sc}" y2="${y}"/>`; }
    const rb = p.dbL / 2 * sc;
    for (let i = 0; i < p.nx; i++) for (let j = 0; j < p.ny; j++) { if (i > 0 && i < p.nx - 1 && j > 0 && j < p.ny - 1) continue; g += S.bar(ox + cc + i * r.b0 / (p.nx - 1) * sc, oy + cc + j * r.h0 / (p.ny - 1) * sc, rb); }
    g += S.dimH(ox, ox + p.bc * sc, oy - 10, 'b<sub>c</sub> = ' + p.bc) + S.dimV(ox - 12, oy, oy + p.hc * sc, 'h<sub>c</sub> = ' + p.hc, true);
    // gauge αω vs required
    const gx = 420, gh = 230, mx = Math.max(0.3, r.aw * 1.2, r.req * 1.2), Yg = v => 290 - v / mx * gh;
    g += `<rect class="gauge" x="${gx}" y="${290 - gh}" width="40" height="${gh}"/><rect class="gauge-f ${r.aw >= r.req ? 'ok' : 'bad'}" x="${gx}" y="${Yg(r.aw)}" width="40" height="${290 - Yg(r.aw)}"/>`;
    g += `<line class="vl" x1="${gx - 8}" y1="${Yg(r.req)}" x2="${gx + 48}" y2="${Yg(r.req)}"/><text class="sm" x="${gx - 12}" y="${Yg(r.req) + 4}" text-anchor="end">required ${f(r.req, 3)}</text><text class="sm" x="${gx + 52}" y="${Yg(r.aw) + 4}">αω<tspan class="sub">wd</tspan> = ${f(r.aw, 3)}</text>`;
    g += `<text class="sm" x="${gx}" y="310">ν<tspan class="sub">d</tspan> = ${f(r.nud, 3)} · μ<tspan class="sub">φ</tspan> = ${f(r.mu, 2)}</text>`;
    return S.wrap(W, H + 10, g);
  }
  reg({
    id: 'col-confine', group: 'Members', title: 'Column — confinement of critical regions',
    desc: 'αω<sub>wd</sub> ≥ 30μ<sub>φ</sub>ν<sub>d</sub>ε<sub>sy,d</sub>b<sub>c</sub>/b<sub>0</sub> − 0.035 (5.15), hoop spacing, l<sub>cr</sub>, ν<sub>d</sub> (DCM).',
    params: [
      { section: 'Materials' }, cls(), fyk(),
      { section: 'Section' },
      P.num('bc', 'Width', 'b<sub>c</sub>', 'mm', 250, 1200, 10, 500, { quiz: [400, 700] }),
      P.num('hc', 'Depth', 'h<sub>c</sub>', 'mm', 250, 1200, 10, 500, { quiz: [400, 700] }),
      P.num('c', 'Cover to hoop', 'c', 'mm', 20, 60, 1, 30, { quiz: false }),
      P.bar('dbL', 'Longitudinal bars', 20, 'd<sub>bL</sub>'),
      P.num('nx', 'Bars along b (incl. corners)', 'n<sub>x</sub>', '', 2, 8, 1, 4, { quiz: [3, 5] }),
      P.num('ny', 'Bars along h (incl. corners)', 'n<sub>y</sub>', '', 2, 8, 1, 4, { quiz: [3, 5] }),
      P.bar('dbw', 'Hoops & ties (every bar tied)', 10, 'd<sub>bw</sub>'),
      P.num('s', 'Hoop spacing', 's', 'mm', 50, 250, 5, 100, { quiz: [75, 150] }),
      { section: 'Demand' },
      P.num('NEd', 'Axial force (seismic combination)', 'N<sub>Ed</sub>', 'kN', 0, 15000, 50, 2000, { quiz: [1200, 4000] }),
      P.num('q0', 'Basic behaviour factor', 'q<sub>0</sub>', '', 1.5, 6, 0.1, 3.9, { quiz: [3, 4.5] }),
      P.num('T1', 'T<sub>1</sub>', 'T<sub>1</sub>', 's', 0.05, 3, 0.01, 0.7, { quiz: false }),
      P.num('TC', 'T<sub>C</sub>', 'T<sub>C</sub>', 's', 0.2, 1.5, 0.01, 0.5, { quiz: false }),
      P.num('lcl', 'Clear height', 'l<sub>cl</sub>', 'm', 2, 6, 0.05, 2.8, { quiz: false })
    ],
    compute(p) {
      const M = mat(p);
      const b0 = p.bc - 2 * p.c - p.dbw, h0 = p.hc - 2 * p.c - p.dbw;
      const bi = b0 / (p.nx - 1), hi = h0 / (p.ny - 1);
      const sumb2 = 2 * (p.nx - 1) * bi * bi + 2 * (p.ny - 1) * hi * hi;
      const an = 1 - sumb2 / (6 * b0 * h0), as = (1 - p.s / (2 * b0)) * (1 - p.s / (2 * h0)), al = an * as;
      const Ab = Math.PI * p.dbw * p.dbw / 4;
      const vol = Ab * (p.nx * h0 + p.ny * b0);
      const wwd = vol / (b0 * h0 * p.s) * M.fyd / M.fcd;
      const nud = p.NEd * 1000 / (p.bc * p.hc * M.fcd);
      const mu = p.T1 >= p.TC ? 2 * p.q0 - 1 : 1 + 2 * (p.q0 - 1) * p.TC / p.T1;
      const req = Math.max(0, 30 * mu * nud * M.esy * p.bc / b0 - 0.035);
      const aw = al * wwd;
      const smax = Math.min(b0 / 2, 175, 8 * p.dbL);
      const lcr = Math.max(p.hc, p.lcl * 1000 / 6, 450);
      const nb = 2 * p.nx + 2 * p.ny - 4, rho = nb * Math.PI * p.dbL * p.dbL / 4 / (p.bc * p.hc);
      const r = { b0, h0, aw, req, nud, mu };
      return {
        svg: colSection(p, r),
        steps: [
          { h: 'Design strengths', html: `f<sub>cd</sub> = f<sub>ck</sub>/1.5 = ${f(M.fcd, 2)} MPa; f<sub>yd</sub> = ${f(M.fyd, 0)} MPa; ε<sub>sy,d</sub> = f<sub>yd</sub>/E<sub>s</sub> = ${f(M.esy * 1000, 3)}‰` },
          { h: 'Normalised axial force', html: `ν<sub>d</sub> = N<sub>Ed</sub>/(A<sub>c</sub>f<sub>cd</sub>) = ${p.NEd}·10³/(${p.bc}·${p.hc}·${f(M.fcd, 2)}) = <b>${f(nud, 3)}</b> ≤ 0.65 (DCM, 5.4.3.2.1(3))` },
          { h: 'Curvature ductility', eq: p.T1 >= p.TC ? '5.4' : '5.5', html: `μ<sub>φ</sub> = <b>${f(mu, 2)}</b> (q<sub>0</sub> = ${p.q0})` },
          { h: 'Confined core', html: `b<sub>0</sub> = b<sub>c</sub> − 2c − d<sub>bw</sub> = ${f(b0, 0)} mm; h<sub>0</sub> = ${f(h0, 0)} mm; tied bar spacing b<sub>i</sub> = ${f(bi, 0)}, h<sub>i</sub> = ${f(hi, 0)} mm` },
          { h: 'Confinement effectiveness', eq: ['5.16a', '5.17a'], html: `α<sub>n</sub> = 1 − Σb<sub>i</sub>²/(6b<sub>0</sub>h<sub>0</sub>) = <b>${f(an, 3)}</b>; α<sub>s</sub> = (1 − s/2b<sub>0</sub>)(1 − s/2h<sub>0</sub>) = <b>${f(as, 3)}</b> → α = ${f(al, 3)}` },
          { h: 'Mechanical volumetric ratio', html: `ω<sub>wd</sub> = (V<sub>hoops</sub>/V<sub>core</sub>)·f<sub>yd</sub>/f<sub>cd</sub> = ${f(vol, 0)}/(${f(b0, 0)}·${f(h0, 0)}·${p.s})·${f(M.fyd / M.fcd, 2)} = <b>${f(wwd, 3)}</b>` },
          { h: 'Confinement requirement', eq: '5.15', html: `30μ<sub>φ</sub>ν<sub>d</sub>ε<sub>sy,d</sub>b<sub>c</sub>/b<sub>0</sub> − 0.035 = 30·${f(mu, 2)}·${f(nud, 3)}·${f(M.esy, 5)}·${f(p.bc / b0, 3)} − 0.035 = <b>${f(req, 3)}</b> ≤ αω<sub>wd</sub> = <b>${f(aw, 3)}</b>` },
          { h: 'Hoop spacing (DCM)', eq: '5.18', html: `s ≤ min{b<sub>0</sub>/2; 175; 8d<sub>bL</sub>} = min{${f(b0 / 2, 0)}; 175; ${8 * p.dbL}} = <b>${f(smax, 0)} mm</b>; tied bars ≤ 200 mm apart` },
          { h: 'Critical region length', eq: '5.14', html: `l<sub>cr</sub> = max{h<sub>c</sub>; l<sub>cl</sub>/6; 450} = max{${Math.max(p.bc, p.hc)}; ${f(p.lcl * 1000 / 6, 0)}; 450} = <b>${f(lcr, 0)} mm</b> at both ends` },
          { h: 'Longitudinal steel', html: `${nb}⌀${p.dbL}: ρ<sub>l</sub> = <b>${f(rho * 100, 2)}%</b> within 1–4% (5.4.3.2.2(1))` }
        ],
        out: [{ l: 'ν<sub>d</sub>', v: nud, dp: 3, q: 1 }, { l: 'μ<sub>φ</sub>', v: mu, dp: 2, q: 1 }, { l: 'α', v: al, dp: 3, q: 1 }, { l: 'ω<sub>wd</sub>', v: wwd, dp: 3, q: 1 }, { l: 'αω<sub>wd</sub> required', v: req, dp: 3, q: 1, big: 1 }, { l: 's<sub>max</sub>', v: smax, u: 'mm', dp: 0, q: 1 }, { l: 'l<sub>cr</sub>', v: lcr, u: 'mm', dp: 0, q: 1 }, { l: 'ρ<sub>l</sub>', v: rho * 100, u: '%', dp: 2 }],
        checks: [
          { l: 'αω<sub>wd</sub> ≥ requirement (5.15)', u: req / Math.max(aw, 1e-6) },
          { l: 'ω<sub>wd</sub> ≥ 0.08 at the column base', u: 0.08 / wwd },
          { l: 'ν<sub>d</sub> ≤ 0.65 (DCM)', u: nud / 0.65 },
          { l: 's ≤ s<sub>max</sub>', u: p.s / smax },
          { l: 'Tied bar spacing ≤ 200 mm', u: Math.max(bi, hi) / 200 },
          { l: '1% ≤ ρ<sub>l</sub> ≤ 4%', u: Math.max(0.01 / rho, rho / 0.04) }
        ]
      };
    },
    learn: `<h2>Why confine</h2><p>When the cover spalls in a plastic hinge, the axial load must be carried by the core alone. Closely spaced hoops and ties create a triaxial stress state that raises the ultimate strain of the core concrete (ε<sub>cu2,c</sub> = 0.0035 + 0.1αω<sub>wd</sub>), giving the curvature ductility μ<sub>φ</sub> the design assumed.</p>
      {{eq:5.15}}
      <p>The demand grows with μ<sub>φ</sub> (from q<sub>0</sub>), with the axial load ν<sub>d</sub>, and with the ratio of gross to core width (spalling). Effectiveness α accounts for arching between tied bars and between hoop layers:</p>{{eq:5.16a}}{{eq:5.17a}}
      <h2>Detailing</h2>{{eq:5.18}}{{eq:5.14}}<p>Every corner bar and every other bar (DCM: no bar farther than 200 mm from a tied one) must be held by a hoop corner or a cross-tie.</p>`
  });

  /* ---------- 7. Ductile wall ---------- */
  reg({
    id: 'ductile-wall', group: 'Members', title: 'Ductile wall — critical height & boundary elements',
    desc: 'h<sub>cr</sub> (5.19), x<sub>u</sub> (5.21), confined boundary length l<sub>c</sub>, web thickness, shear magnification.',
    params: [
      { section: 'Materials' }, cls(), fyk(),
      { k: 'dc', type: 'select', label: 'Ductility class', options: [{ v: 'M', t: 'DCM' }, { v: 'H', t: 'DCH' }], v: 'M' },
      { section: 'Geometry' },
      P.num('lw', 'Wall length', 'l<sub>w</sub>', 'm', 1.5, 10, 0.05, 4, { quiz: [3, 6] }),
      P.num('bw', 'Web thickness', 'b<sub>w</sub>', 'mm', 150, 600, 5, 300, { quiz: [200, 350] }),
      P.num('ns', 'Storeys', 'n', '', 2, 30, 1, 8, { quiz: [5, 15] }),
      P.num('hs', 'Storey height', 'h<sub>s</sub>', 'm', 2.5, 5, 0.05, 3, { quiz: false }),
      P.num('c', 'Cover to hoop', 'c', 'mm', 20, 50, 1, 25, { quiz: false }),
      P.bar('dbw', 'Boundary hoops', 8, 'd<sub>bw</sub>'),
      P.num('rv', 'Web vertical steel ratio', 'ρ<sub>v</sub>', '%', 0.2, 2, 0.05, 0.4, { quiz: false }),
      { section: 'Demand' },
      P.num('NEd', 'Axial force at base', 'N<sub>Ed</sub>', 'kN', 0, 20000, 50, 3500, { quiz: [2000, 6000] }),
      P.num('VEd0', 'Shear from analysis', "V'<sub>Ed</sub>", 'kN', 50, 10000, 10, 900, { quiz: [500, 1500] }),
      P.num('q0', 'Basic behaviour factor', 'q<sub>0</sub>', '', 1.5, 5, 0.1, 3.0, { quiz: false }),
      P.num('T1', 'T<sub>1</sub>', 'T<sub>1</sub>', 's', 0.05, 3, 0.01, 0.6, { quiz: false }),
      P.num('TC', 'T<sub>C</sub>', 'T<sub>C</sub>', 's', 0.2, 1.5, 0.01, 0.5, { quiz: false })
    ],
    compute(p) {
      const M = mat(p), lw = p.lw * 1000, hw = p.ns * p.hs * 1000, hs = p.hs * 1000;
      const hcr0 = Math.max(lw, hw / 6), hcrMax = Math.min(2 * lw, p.ns <= 6 ? hs : 2 * hs), hcr = Math.min(hcr0, hcrMax);
      const nud = p.NEd * 1000 / (lw * p.bw * M.fcd);
      const wv = p.rv / 100 * M.fyd / M.fcd;
      const mu = p.T1 >= p.TC ? 2 * p.q0 - 1 : 1 + 2 * (p.q0 - 1) * p.TC / p.T1;
      const b0 = p.bw - 2 * p.c - p.dbw;
      const req = Math.max(0, 30 * mu * (nud + wv) * M.esy * p.bw / b0 - 0.035);
      const aw = Math.max(req, 0.08 * 0.5);
      const xu = (nud + wv) * lw * p.bw / b0;
      const ecu = 0.0035 + 0.1 * aw;
      const lc = Math.max(xu * (1 - 0.0035 / ecu), 0.15 * lw, 1.5 * p.bw);
      const bwmin = Math.max(150, hs / 20);
      const bwb = Math.max(200, lc <= Math.max(2 * p.bw, 0.2 * lw) ? hs / 15 : hs / 10);
      const VEd = (p.dc === 'H' ? 1.5 : 1.5) * p.VEd0;
      // drawing: plan + elevation
      const sc = 480 / lw, y0 = 40, t = Math.max(10, p.bw * sc);
      let g = `<rect class="conc" x="40" y="${y0}" width="${lw * sc}" height="${t}"/>`;
      g += `<rect class="zone8" x="40" y="${y0}" width="${lc * sc}" height="${t}"/><rect class="zone8" x="${40 + (lw - lc) * sc}" y="${y0}" width="${lc * sc}" height="${t}"/>`;
      g += `<line class="vl" x1="${40 + xu * sc}" y1="${y0 - 10}" x2="${40 + xu * sc}" y2="${y0 + t + 10}"/><text class="sm" x="${42 + xu * sc}" y="${y0 - 14}">x<tspan class="sub">u</tspan> = ${f(xu, 0)}</text>`;
      g += S.dimH(40, 40 + lc * sc, y0 + t + 22, 'l<sub>c</sub> = ' + f(lc, 0)) + `<text class="sm" x="${40 + lw * sc}" y="${y0 - 14}" text-anchor="end">l<tspan class="sub">w</tspan> = ${f(lw, 0)} mm</text>`;
      const esc2 = 200 / hw, ex = 260, ey = 300;
      g += `<rect class="conc" x="${ex}" y="${ey - hw * esc2}" width="${Math.max(20, lw * esc2 * 1.0)}" height="${hw * esc2}"/><rect class="zone8" x="${ex}" y="${ey - hcr * esc2}" width="${Math.max(20, lw * esc2)}" height="${hcr * esc2}"/>`;
      g += `<text class="sm" x="${ex - 6}" y="${ey - hcr * esc2 / 2}" text-anchor="end">h<tspan class="sub">cr</tspan> = ${f(hcr / 1000, 2)} m</text><line class="ln" x1="${ex - 40}" y1="${ey}" x2="${ex + 120}" y2="${ey}"/>`;
      return {
        svg: S.wrap(560, 320, g),
        steps: [
          { h: 'Critical height', eq: '5.19a', html: `h<sub>cr</sub> = max{l<sub>w</sub>; h<sub>w</sub>/6} = max{${f(lw, 0)}; ${f(hw / 6, 0)}} = ${f(hcr0, 0)} ≤ ${p.ns <= 6 ? 'min{2l<sub>w</sub>; h<sub>s</sub>} (n ≤ 6)' : 'min{2l<sub>w</sub>; 2h<sub>s</sub>} (n ≥ 7)'} = ${f(hcrMax, 0)} → <b>${f(hcr, 0)} mm</b>` },
          { h: 'Normalised axial force', html: `ν<sub>d</sub> = N<sub>Ed</sub>/(l<sub>w</sub>b<sub>w</sub>f<sub>cd</sub>) = <b>${f(nud, 3)}</b> ≤ ${p.dc === 'H' ? '0.35' : '0.40'}; ω<sub>v</sub> = ρ<sub>v</sub>f<sub>yd,v</sub>/f<sub>cd</sub> = ${f(wv, 3)}` },
          { h: 'Curvature ductility', eq: p.T1 >= p.TC ? '5.4' : '5.5', html: `μ<sub>φ</sub> = <b>${f(mu, 2)}</b> (q<sub>0</sub> replaced by q<sub>0</sub>M<sub>Ed</sub>/M<sub>Rd</sub> if you have them)` },
          { h: 'Confinement of boundary elements', eq: '5.20', html: `αω<sub>wd</sub> ≥ 30μ<sub>φ</sub>(ν<sub>d</sub> + ω<sub>v</sub>)ε<sub>sy,d</sub>b<sub>c</sub>/b<sub>0</sub> − 0.035 = <b>${f(req, 3)}</b> (b<sub>0</sub> = ${f(b0, 0)} mm)` },
          { h: 'Neutral axis at ultimate', eq: '5.21', html: `x<sub>u</sub> = (ν<sub>d</sub> + ω<sub>v</sub>)l<sub>w</sub>b<sub>c</sub>/b<sub>0</sub> = <b>${f(xu, 0)} mm</b>` },
          { h: 'Confined length', html: `ε<sub>cu2,c</sub> = 0.0035 + 0.1αω<sub>wd</sub> = ${f(ecu * 1000, 2)}‰; l<sub>c</sub> = max{x<sub>u</sub>(1 − ε<sub>cu2</sub>/ε<sub>cu2,c</sub>); 0.15l<sub>w</sub>; 1.5b<sub>w</sub>} = <b>${f(lc, 0)} mm</b>` },
          { h: 'Thickness', eq: '5.7', refs: '[[fig:5.10]]', html: `Web: b<sub>w0</sub> ≥ max{150; h<sub>s</sub>/20} = <b>${f(bwmin, 0)} mm</b>. Boundary elements: ≥ 200 mm and ≥ h<sub>s</sub>/${lc <= Math.max(2 * p.bw, 0.2 * lw) ? 15 : 10} = <b>${f(bwb, 0)} mm</b>` },
          { h: 'Design shear', html: p.dc === 'M' ? `DCM: V<sub>Ed</sub> = 1.5V'<sub>Ed</sub> = <b>${f(VEd, 0)} kN</b> (5.4.2.4(7))` : `DCH: V<sub>Ed</sub> = εV'<sub>Ed</sub> with ε from [[eq:5.25]] (≥ 1.5). Shown with ε = 1.5: <b>${f(VEd, 0)} kN</b>` }
        ],
        out: [{ l: 'h<sub>cr</sub>', v: hcr, u: 'mm', dp: 0, q: 1 }, { l: 'ν<sub>d</sub>', v: nud, dp: 3, q: 1 }, { l: 'x<sub>u</sub>', v: xu, u: 'mm', dp: 0, q: 1 }, { l: 'αω<sub>wd</sub> required', v: req, dp: 3, q: 1 }, { l: 'l<sub>c</sub>', v: lc, u: 'mm', dp: 0, q: 1, big: 1 }, { l: 'V<sub>Ed</sub>', v: VEd, u: 'kN', dp: 0, q: 1 }],
        checks: [
          { l: `ν<sub>d</sub> ≤ ${p.dc === 'H' ? '0.35' : '0.40'}`, u: nud / (p.dc === 'H' ? 0.35 : 0.4) },
          { l: 'b<sub>w</sub> ≥ max{150; h<sub>s</sub>/20}', u: bwmin / p.bw },
          { l: 'Boundary element thickness', u: bwb / p.bw }
        ]
      };
    },
    learn: `<h2>One plastic hinge, at the base</h2><p>A ductile wall is designed to yield only at its base. Above the critical height the design moment follows a shifted envelope so that the wall stays elastic there.</p>{{eq:5.19a}}{{fig:5.3}}
      <h2>Boundary elements</h2><p>Where the compressive strain exceeds 0.35%, the wall ends must be confined like columns: {{eq:5.20}} {{eq:5.21}}</p>
      <h2>Shear</h2><p>Higher modes and flexural overstrength raise the shear above the analysis value: in DCM it is multiplied by 1.5; in DCH by ε {{eq:5.25}}.</p>`
  });

  /* ---------- 8. Drift & P-Δ ---------- */
  reg({
    id: 'drift', group: 'Checks', title: 'Interstorey drift & P-Δ (θ)',
    desc: 'd<sub>r</sub>ν ≤ 0.005–0.010h (4.31–4.33, ν per the Israeli NA) and θ = P<sub>tot</sub>d<sub>r</sub>/(V<sub>tot</sub>h) (4.28).',
    params: [
      P.num('det', 'Elastic displacement, top of storey', 'd<sub>e,top</sub>', 'mm', 0, 200, 0.5, 18, { quiz: [8, 30] }),
      P.num('deb', 'Elastic displacement, bottom of storey', 'd<sub>e,bot</sub>', 'mm', 0, 200, 0.5, 12, { quiz: [3, 8] }),
      P.num('qd', 'Displacement behaviour factor', 'q<sub>d</sub>', '', 1, 6, 0.1, 3.9, { quiz: [2, 4.5] }),
      P.num('h', 'Storey height', 'h', 'm', 2.5, 6, 0.05, 3, { quiz: false }),
      { k: 'imp', type: 'select', label: 'Importance class (→ ν)', options: [1, 2, 3].map(v => ({ v, t: IMP[v].t.split(' — ')[0] + ' ν=' + IMP[v].nu })), v: 3 },
      { k: 'lim', type: 'select', label: 'Non-structural elements', options: [{ v: 0.005, t: 'Brittle, attached 0.005h' }, { v: 0.0075, t: 'Ductile 0.0075h' }, { v: 0.010, t: 'Not interfering 0.010h' }], v: 0.005, ref: '[[eq:4.31]]' },
      { section: 'P-Δ' },
      P.num('Ptot', 'Gravity load at and above the storey', 'P<sub>tot</sub>', 'kN', 100, 200000, 100, 30000, { quiz: [10000, 50000] }),
      P.num('Vtot', 'Storey seismic shear', 'V<sub>tot</sub>', 'kN', 50, 50000, 50, 2500, { quiz: [1000, 5000] })
    ],
    compute(p) {
      const nu = IMP[p.imp].nu;
      const dr = p.qd * (p.det - p.deb), lim = p.lim * p.h * 1000;
      const theta = p.Ptot * dr / (p.Vtot * p.h * 1000);
      const amp = theta <= 0.1 ? 1 : 1 / (1 - theta);
      const sx = 4, x0 = 200, y0 = 290, H = 230;
      const dt = Math.min(140, p.qd * p.det * sx), db = Math.min(140, p.qd * p.deb * sx);
      let g = `<line class="ln" x1="${x0 - 60}" y1="${y0 + 40}" x2="${x0 + 260}" y2="${y0 + 40}"/>`;
      g += `<path class="conc-out dash" d="M${x0},${y0} L${x0},${y0 - H} L${x0 + 120},${y0 - H} L${x0 + 120},${y0}"/>`;
      g += `<path class="ser s1" d="M${x0 + db},${y0} C${x0 + db},${y0 - H / 2} ${x0 + dt},${y0 - H / 2} ${x0 + dt},${y0 - H} L${x0 + 120 + dt},${y0 - H} C${x0 + 120 + dt},${y0 - H / 2} ${x0 + 120 + db},${y0 - H / 2} ${x0 + 120 + db},${y0}"/>`;
      g += `<text x="${x0 + 130 + dt}" y="${y0 - H - 8}">d<sub>r</sub> = ${f(dr, 1)} mm</text><text x="${x0 - 10}" y="${y0 - H / 2}" text-anchor="end">h = ${p.h} m</text>`;
      g += `<text x="${x0 + 60}" y="${y0 + 30}" text-anchor="middle">θ = ${f(theta, 3)}</text>`;
      return {
        svg: S.wrap(560, 340, g),
        steps: [
          { h: 'Design displacements', eq: '4.23', html: `d<sub>s</sub> = q<sub>d</sub>d<sub>e</sub>: top ${f(p.qd * p.det, 1)} mm, bottom ${f(p.qd * p.deb, 1)} mm` },
          { h: 'Interstorey drift', html: `d<sub>r</sub> = ${f(p.qd * p.det, 1)} − ${f(p.qd * p.deb, 1)} = <b>${f(dr, 1)} mm</b>` },
          { h: 'Damage limitation', eq: ['4.31', '4.32', '4.33'], html: `ν = ${nu} (Israeli NA, class ${IMP[p.imp].t.split(' ')[0]}) → d<sub>r</sub>ν = ${f(dr * nu, 2)} mm ≤ ${p.lim}h = <b>${f(lim, 1)} mm</b>` },
          { h: 'Second-order sensitivity', eq: '4.28', html: `θ = P<sub>tot</sub>d<sub>r</sub>/(V<sub>tot</sub>h) = ${p.Ptot}·${f(dr, 1)}/(${p.Vtot}·${p.h * 1000}) = <b>${f(theta, 3)}</b> → ${theta <= 0.1 ? 'ignore P-Δ' : theta <= 0.2 ? `amplify the seismic effects by 1/(1 − θ) = <b>${f(amp, 3)}</b>` : theta <= 0.3 ? 'exact second-order analysis needed' : '<b>not allowed (θ &gt; 0.3)</b>'}` }
        ],
        out: [{ l: 'd<sub>r</sub>', v: dr, u: 'mm', dp: 1, q: 1 }, { l: 'd<sub>r</sub>ν', v: dr * nu, u: 'mm', dp: 2, q: 1, big: 1 }, { l: 'limit', v: lim, u: 'mm', dp: 1 }, { l: 'θ', v: theta, dp: 3, q: 1 }, { l: '1/(1 − θ)', v: amp, dp: 3 }],
        checks: [{ l: 'd<sub>r</sub>ν ≤ limit', u: dr * nu / lim }, { l: 'θ ≤ 0.10 (no P-Δ)', u: theta / 0.1, ok: theta <= 0.3 }, { l: 'θ ≤ 0.30', u: theta / 0.3 }]
      };
    },
    learn: `<h2>Damage limitation</h2><p>The no-collapse earthquake is divided by ν to get the frequent earthquake for which non-structural elements must remain usable. The Israeli NA sets ν = 0.4 for importance classes א and ב and 0.5 for ג (the damage limitation earthquake uses a 95-year return period).</p>{{eq:4.31}}
      <h2>P-Δ</h2><p>θ compares the overturning moment from gravity acting on the drift to the storey shear moment. {{eq:4.28}}</p>`
  });

  /* ---------- 9. Israeli rules quick check ---------- */
  reg({
    id: 'il-rules', group: 'Israeli rules', title: 'Israeli NA rules: tie beams, transfer floors, faults',
    desc: 'Quick checks of the SI 413 national provisions that change RC layout.',
    params: [
      P.num('n', 'Storeys above ground', 'n', '', 1, 40, 1, 6, { quiz: [2, 15] }),
      P.num('Z', 'Zone factor', 'Z', 'g', 0.02, 0.4, 0.005, 0.1, { quiz: [0.05, 0.2] }),
      { k: 'tr', type: 'select', label: 'Transfer structure (columns/walls not continuous)', options: [{ v: 0, t: 'No' }, { v: 1, t: 'Yes' }], v: 0 },
      P.num('hw', 'Tie beam depth', 'h<sub>w</sub>', 'm', 0.2, 1, 0.05, 0.5, { quiz: false }),
      P.num('bt', 'Tie beam width', 'b<sub>w</sub>', 'm', 0.15, 0.6, 0.05, 0.25, { quiz: false }),
      P.num('rs', 'Tie beam steel ratio', 'ρ<sub>s</sub>', '%', 0.1, 2, 0.05, 0.4, { quiz: false }),
      { k: 'soil', type: 'select', label: 'Ground near an active fault', options: [{ v: 'rock', t: 'Class A/B or rock ≤ 30 m deep' }, { v: 'other', t: 'Other' }], v: 'rock' },
      P.num('df', 'Distance to the active fault trace', 'd<sub>f</sub>', 'm', 0, 500, 5, 150, { quiz: false })
    ],
    compute(p) {
      const hmin = p.n <= 3 ? 0.4 : 0.5, bmin = 0.25;
      const trAllowed = p.Z <= 0.075 ? p.n <= 12 : p.n <= 8;
      const dmin = p.soil === 'rock' ? 15 : 100;
      return {
        svg: '',
        steps: [
          { h: 'Tie beams between footings', html: `${p.n <= 3 ? 'Up to 3 storeys' : '4 storeys or more'}: h<sub>w</sub> ≥ <b>${hmin} m</b>, b<sub>w</sub> ≥ <b>${bmin} m</b>, ρ<sub>s</sub> ≥ <b>0.4%</b>. A slab connecting the footings: t ≥ 0.20 m with ρ ≥ 0.2%.` },
          { h: 'Transfer structures (4.5)', html: p.tr ? `Not allowed, except: Z ≤ 0.075 up to 12 storeys, or Z &gt; 0.075 up to 8 storeys (+ 2 top penthouse floors). Here Z = ${p.Z}, ${p.n} storeys → <b>${trAllowed ? 'allowed' : 'NOT allowed'}</b>. If allowed: multiply shear and punching design forces of the transfer elements by an extra <b>1.5</b>.` : 'No transfer structure.' },
          { h: 'Active faults', html: `No building within <b>${dmin} m</b> of an active fault trace (${p.soil === 'rock' ? 'A/B ground or rock up to 30 m deep' : 'other ground'}): ${p.df} m → ${p.df >= dmin ? 'OK' : '<b>not allowed</b>'}` }
        ],
        out: [{ l: 'h<sub>w,min</sub>', v: hmin, u: 'm', dp: 2 }, { l: 'b<sub>w,min</sub>', v: bmin, u: 'm', dp: 2 }, { l: 'fault setback', v: dmin, u: 'm', dp: 0 }],
        checks: [
          { l: 'Tie beam depth', u: hmin / p.hw }, { l: 'Tie beam width', u: bmin / p.bt }, { l: 'Tie beam ρ<sub>s</sub> ≥ 0.4%', u: 0.4 / p.rs },
          { l: 'Transfer structure allowed', ok: !p.tr || trAllowed, txt: p.tr ? (trAllowed ? 'allowed ×1.5' : 'no') : '—' },
          { l: 'Fault setback', u: p.df > 0 ? dmin / p.df : 99 }
        ]
      };
    },
    learn: `<p>These are national additions of SI 413 that are not in EN 1998-1. Read the full list in the Israeli chapter of the reading section.</p>`
  });
})(window.EC);
