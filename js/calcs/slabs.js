/* Slabs: one-way slab, Wood–Armer two-way moments, punching */
(function (EC) {
  'use strict';
  const f = EC.f, A = EC.area, P = EC.P;
  const SYS = [
    { v: 1, t: 'Simply supported', a: 1 / 8, b: 0.5 },
    { v: 2, t: 'End span (continuous)', a: 1 / 11, b: 0.6 },
    { v: 3, t: 'Interior span', a: 1 / 16, b: 0.5 },
    { v: 4, t: 'Cantilever', a: 1 / 2, b: 1.0 }
  ];

  /* ================= One-way slab ================= */
  EC.register({
    id: 'slab-oneway', group: 'Slabs', title: 'One-way slab — bending, shear, deflection',
    desc: 'A 1 m strip: loads → M<sub>Ed</sub>, V<sub>Ed</sub> → bars φ@s, shear without links (8.2.2) and span/depth check (Table 9.3).',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      P.num('Dl', 'Aggregate D<sub>lower</sub>', 'D', 'mm', 8, 32, 1, 16, { quiz: [16, 16] }),
      { section: 'Geometry' },
      { k: 'sys', type: 'select', label: 'Structural system', options: SYS.map(s => ({ v: s.v, t: s.t })), v: 3, ref: '[[tab:9.3]]' },
      P.num('L', 'Span', 'L', 'm', 1.0, 12, 0.05, 4.2, { quiz: [3, 7] }),
      P.num('h', 'Slab thickness', 'h', 'mm', 100, 500, 5, 200, { quiz: [160, 260] }),
      P.num('c', 'Cover', 'c<sub>nom</sub>', 'mm', 15, 60, 5, 25, { fixed: true }),
      { section: 'Loads (characteristic)' },
      P.num('g2', 'Superimposed dead load (finishes)', 'g<sub>k,2</sub>', 'kN/m²', 0, 15, 0.1, 1.5, { quiz: [1, 3] }),
      P.num('q', 'Imposed load', 'q<sub>k</sub>', 'kN/m²', 0, 25, 0.1, 3.0, { quiz: [2, 5] }),
      P.num('gG', 'γ<sub>G</sub>', 'γ<sub>G</sub>', '', 1.0, 1.5, 0.05, 1.35, { fixed: true }),
      P.num('gQ', 'γ<sub>Q</sub>', 'γ<sub>Q</sub>', '', 1.0, 1.6, 0.05, 1.5, { fixed: true }),
      { section: 'Reinforcement (main)' },
      P.bar('phi', 'Bar', 12),
      P.num('s', 'Spacing', 's', 'mm', 75, 400, 5, 150, { quiz: [100, 250] })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const sys = SYS.find(x => x.v === p.sys);
      const g1 = 25 * p.h / 1000;
      const w = p.gG * (g1 + p.g2) + p.gQ * p.q;
      const MEd = sys.a * w * p.L * p.L, VEd = sys.b * w * p.L;
      const d = p.h - p.c - p.phi / 2, b = 1000;
      const r = EC.designRect(MEd * 1e6, b, d, 30, c, s, 0.45);
      const Mcr = c.fctm * b * p.h * p.h / 6, AsMin = Mcr / (s.fyk * 0.9 * d);
      const AsReq = Math.max(r.As1, AsMin);
      const AsProv = A(p.phi) * 1000 / p.s;
      const cap = EC.capacityBlock({ b, h: p.h, layers: [{ y: d, As: AsProv }] }, c, s);
      const smax = Math.min(3 * p.h, 400);
      // shear
      const ddg = EC.ddg(p.Dl, c.fck), z = 0.9 * d;
      const tEd = VEd * 1e3 / (b * z), tMin = EC.tauRdcMin(c.fck, s.fyd, ddg, d);
      const rho = AsProv / (b * d);
      const tRc = Math.max(EC.tauRdc(rho, c.fck, ddg, d), tMin);
      // deflection
      const omega = r.As1 * s.fyd / (b * d * c.fcd);
      const llpct = 100 * p.q / (g1 + p.g2 + p.q);
      const lt = EC.ldTable(p.sys, omega, llpct);
      const ld = p.L * 1000 / d;
      const steps = [
        { h: 'Loads per m²', html: `self-weight g<sub>k,1</sub> = 25·h = ${f(g1, 2)} kN/m²; total characteristic g<sub>k</sub> = ${f(g1 + p.g2, 2)}, q<sub>k</sub> = ${p.q}<br>ULS (EN 1990 6.10): w<sub>Ed</sub> = ${p.gG}·${f(g1 + p.g2, 2)} + ${p.gQ}·${p.q} = <b>${f(w, 2)} kN/m²</b>` },
        { h: 'Internal forces (per m strip)', html: `M<sub>Ed</sub> ≈ ${sys.v === 1 ? 'wL²/8' : sys.v === 2 ? 'wL²/11' : sys.v === 3 ? 'wL²/16' : 'wL²/2'} = <b>${f(MEd, 1)} kNm/m</b>; V<sub>Ed</sub> ≈ ${sys.b}wL = <b>${f(VEd, 1)} kN/m</b> <span class="muted">(coefficients approximate — use your analysis for real design)</span>` },
        { h: 'Bending', eq: ['8.4'], html: `d = h − c − φ/2 = ${f(d, 1)} mm; μ = ${f(r.mu, 4)}, ω = ${f(r.omega, 4)}, z = ${f(r.z, 1)} mm<br>A<sub>s,req</sub> = M<sub>Ed</sub>/(z f<sub>yd</sub>) = ${f(r.As1, 0)} mm²/m; A<sub>s,min</sub> = ${f(AsMin, 0)} mm²/m ${EC.eq('12.1')} → <b>${f(AsReq, 0)} mm²/m</b>` },
        { h: 'Bars provided', html: `⌀${p.phi}@${p.s} → A<sub>s,prov</sub> = ${f(AsProv, 0)} mm²/m → M<sub>Rd</sub> = <b>${f(cap.M / 1e6, 1)} kNm/m</b>; s<sub>max</sub> = min{3h; 400} = ${smax} mm ${EC.tab('12.2')}<br>Secondary (distribution) reinforcement ≥ 20% A<sub>s</sub> = ${f(0.2 * AsProv, 0)} mm²/m` },
        { h: 'Shear without shear reinforcement', eq: ['8.20', '8.27'], html: `τ<sub>Ed</sub> = V<sub>Ed</sub>/(b·0.9d) = ${f(tEd, 3)} MPa; τ<sub>Rdc,min</sub> = ${f(tMin, 3)}; ρ<sub>l</sub> = ${f(rho * 100, 3)}%, d<sub>dg</sub> = ${ddg} → τ<sub>Rd,c</sub> = <b>${f(tRc, 3)} MPa</b>` },
        { h: 'Deflection by span/depth (9.3.2)', refs: '[[tab:9.3]]', html: `ω<sub>r</sub> = A<sub>s,req</sub>f<sub>yd</sub>/(b d f<sub>cd</sub>) = ${f(omega, 3)}${omega < 0.1 ? ' (&lt;0.1 → use 0.1 column, conservative)' : omega > 0.3 ? ' (&gt;0.3 → 0.3 column)' : ''}; LL/TL = ${f(llpct, 0)}%<br>Interpolated limit (l/d)<sub>lim</sub> = <b>${f(lt.value, 1)}</b>; actual l/d = ${f(p.L * 1000, 0)}/${f(d, 0)} = <b>${f(ld, 1)}</b>` }
      ];
      // drawing: strip section
      const nb = Math.round(1000 / p.s);
      const svg = EC.drawBending({ b: 1000, h: p.h, x: cap.x, xsb: cap.xsb, layers: [{ y: d, n: nb, phi: p.phi, edge: p.s / 2 }],
        strain: { top: c.ecu, bot: c.ecu * (cap.x - p.h) / cap.x, marks: [{ y: d, e: c.ecu * (cap.x - d) / cap.x }] },
        forces: { Fc: cap.Fc, yc: cap.yc, T: cap.layers.map(L => ({ y: L.y, F: L.F })) } });
      return {
        svg, steps,
        out: [
          { l: 'w<sub>Ed</sub>', v: w, u: 'kN/m²', dp: 2, q: 1 },
          { l: 'M<sub>Ed</sub>', v: MEd, u: 'kNm/m', dp: 1, q: 1 },
          { l: 'A<sub>s,req</sub>', v: AsReq, u: 'mm²/m', dp: 0, q: 1, big: 1 },
          { l: 'A<sub>s,prov</sub>', v: AsProv, u: 'mm²/m', dp: 0 },
          { l: 'τ<sub>Rd,c</sub>', v: tRc, u: 'MPa', dp: 3, q: 1 },
          { l: '(l/d)<sub>lim</sub>', v: lt.value, u: '', dp: 1, q: 1, tol: 0.05 },
          { l: 'l/d actual', v: ld, u: '', dp: 1 }
        ],
        checks: [
          { l: 'M<sub>Ed</sub> ≤ M<sub>Rd</sub>', u: MEd / (cap.M / 1e6) },
          { l: 'A<sub>s</sub> ≥ A<sub>s,min</sub>', u: AsMin / AsProv },
          { l: 's ≤ s<sub>max</sub>', u: p.s / smax },
          { l: 'Shear τ<sub>Ed</sub> ≤ τ<sub>Rd,c</sub>', u: tEd / tRc },
          { l: 'Deflection l/d ≤ (l/d)<sub>lim</sub>', u: ld / lt.value }
        ],
        notes: ['Table 9.3 assumes ψ<sub>2</sub> = 0.3 and l/250. For other limits multiply by 250/a; for flat slabs and two-way slabs see factors [[eq:9.21]] and [[eq:9.22]].']
      };
    },
    learn: `<h2>Slab design sequence</h2><ol><li>Choose h from span/depth (Table 9.3) — this usually governs.{{tab:9.3}}</li>
<li>Loads → M<sub>Ed</sub>, V<sub>Ed</sub> per metre.</li><li>Bending exactly as for beams with b = 1000 mm.</li>
<li>Detailing (Table 12.2): A<sub>s,min</sub> per 12.2, s<sub>max</sub> = min{3h; 400}, secondary ≥ 20%, bottom bars at supports ≥ 25%.{{tab:12.2}}</li>
<li>Shear: slabs normally need τ<sub>Ed</sub> ≤ τ<sub>Rd,c</sub> (no links; minimum links may be omitted where transverse redistribution is possible, 12.4.2(3)).{{eq:8.27}}</li></ol>
<h2>Span/depth modifications</h2>{{eq:9.21}}{{eq:9.22}}<p>The limit refers to ω<sub>r</sub> = A<sub>s,req</sub>f<sub>yd</sub>/(b d f<sub>cd</sub>) at mid span and LL/TL (live/total characteristic load).</p>
<div class="tip">Rule of thumb from the table: a simply supported slab with ω<sub>r</sub> ≈ 0.1 and 30% live load → l/d ≈ 17; interior span ≈ 26.</div>`
  });

  /* ================= Wood–Armer (8.1.3) ================= */
  EC.register({
    id: 'wood-armer', group: 'Slabs', title: 'Two-way slab moments — m<sub>x</sub>, m<sub>y</sub>, m<sub>xy</sub> (8.1.3)',
    desc: 'Design moments for orthogonal reinforcement from FE plate results, including twisting moment.',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      P.num('h', 'Slab thickness', 'h', 'mm', 120, 600, 5, 240, { quiz: [200, 300] }),
      P.num('c', 'Cover', 'c', 'mm', 15, 50, 5, 25, { fixed: true }),
      P.bar('phi', 'Bar size (both layers)', 12),
      { section: 'Plate moments from analysis' },
      P.num('mx', 'm<sub>Ed,x</sub> (+ sagging)', 'm<sub>x</sub>', 'kNm/m', -200, 200, 1, 45, { quiz: [-30, 80] }),
      P.num('my', 'm<sub>Ed,y</sub> (+ sagging)', 'm<sub>y</sub>', 'kNm/m', -200, 200, 1, 20, { quiz: [-30, 60] }),
      P.num('mxy', 'Twisting moment m<sub>Ed,xy</sub>', 'm<sub>xy</sub>', 'kNm/m', -100, 100, 1, 12, { quiz: [-25, 25] })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const dx = p.h - p.c - p.phi / 2, dy = dx - p.phi;
      const a = Math.abs(p.mxy);
      const mRx = Math.max(0, p.mx + a), mRy = Math.max(0, p.my + a), mRxT = Math.max(0, -p.mx + a), mRyT = Math.max(0, -p.my + a);
      const lim = 0.07 * dy * dy * c.fcd / 1e3; // kNm/m
      const As = (m, d) => m <= 0 ? 0 : EC.designRect(m * 1e6, 1000, d, 30, c, s, 0.45).As1;
      const Abx = As(mRx, dx), Aby = As(mRy, dy), Atx = As(mRxT, dx), Aty = As(mRyT, dy);
      const steps = [
        { h: 'Validity of the simplified rule', html: `|m<sub>Ed,xy</sub>| = ${a} ≤ 0.07d²f<sub>cd</sub> = 0.07·${f(dy, 0)}²·${f(c.fcd, 1)} = <b>${f(lim, 1)} kNm/m</b>? ${a <= lim ? 'yes' : 'no → use Annex G.4(1)–(2)'}` },
        { h: 'Bottom reinforcement', eq: ['8.5', '8.6'], html: `m<sub>Rdx</sub> ≥ m<sub>Edx</sub> + |m<sub>Edxy</sub>| = ${p.mx} + ${a} = <b>${f(mRx, 1)}</b>; m<sub>Rdy</sub> ≥ ${p.my} + ${a} = <b>${f(mRy, 1)}</b> kNm/m` },
        { h: 'Top reinforcement', eq: ['8.7', '8.8'], html: `m′<sub>Rdx</sub> ≥ −m<sub>Edx</sub> + |m<sub>Edxy</sub>| = <b>${f(mRxT, 1)}</b>; m′<sub>Rdy</sub> ≥ <b>${f(mRyT, 1)}</b> kNm/m (negative results → 0)` },
        { h: 'Required areas', html: `d<sub>x</sub> = ${f(dx, 0)}, d<sub>y</sub> = ${f(dy, 0)} mm (y layer inside x) → bottom x: <b>${f(Abx, 0)}</b>, bottom y: <b>${f(Aby, 0)}</b>, top x: <b>${f(Atx, 0)}</b>, top y: <b>${f(Aty, 0)}</b> mm²/m` }
      ];
      const S = EC.svg; let g = '';
      const items = [['bottom x', mRx, Abx], ['bottom y', mRy, Aby], ['top x', mRxT, Atx], ['top y', mRyT, Aty]];
      const mx = Math.max(10, ...items.map(i => i[1]));
      items.forEach((it, i) => { const w = it[1] / mx * 300; g += S.t(100, 40 + i * 40, it[0], 'text-anchor="end"') + `<rect class="hb ${i < 2 ? 's' : 'c'}" x="110" y="${26 + i * 40}" width="${w}" height="20"/>` + S.t(118 + w, 41 + i * 40, f(it[1], 1) + ' kNm/m → ' + f(it[2], 0) + ' mm²/m', 'class="sm"'); });
      // little element
      g += `<g transform="translate(470,60)"><rect class="conc" x="0" y="0" width="90" height="90"/><text class="sm" x="45" y="50" text-anchor="middle">m<tspan class="sub">xy</tspan>=${p.mxy}</text><line class="arrow c" x1="100" y1="45" x2="125" y2="45" marker-end="url(#ah2)"/><text class="sm" x="98" y="38">x</text><line class="arrow c" x1="45" y1="100" x2="45" y2="125" marker-end="url(#ah2)"/><text class="sm" x="50" y="122">y</text></g>`;
      g = `<defs><marker id="ah2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" class="ahd"/></marker></defs>` + g;
      return {
        svg: S.wrap(600, 200, g), steps,
        out: [{ l: 'm<sub>Rdx</sub> bottom', v: mRx, u: 'kNm/m', dp: 1, q: 1 }, { l: 'm<sub>Rdy</sub> bottom', v: mRy, u: 'kNm/m', dp: 1, q: 1 }, { l: 'm′<sub>Rdx</sub> top', v: mRxT, u: 'kNm/m', dp: 1, q: 1 }, { l: 'm′<sub>Rdy</sub> top', v: mRyT, u: 'kNm/m', dp: 1, q: 1 }],
        checks: [{ l: 'Simplified method valid (|m<sub>xy</sub>| ≤ 0.07d²f<sub>cd</sub>)', u: a / lim }]
      };
    },
    learn: `<h2>Bending in slabs (8.1.3)</h2><p>FE plate analysis gives m<sub>x</sub>, m<sub>y</sub> and the twisting moment m<sub>xy</sub>. For orthogonal reinforcement and small twisting moments, the simplified Wood–Armer rule adds |m<sub>xy</sub>| to each direction:</p>{{eq:8.5}}{{eq:8.6}}{{eq:8.7}}{{eq:8.8}}<p>Valid when |m<sub>Edxy</sub>| ≤ 0.07d²f<sub>cd</sub>; otherwise Annex G.4.</p>{{tab:G.2}}{{tab:G.3}}`
  });

  /* ================= Punching ================= */
  EC.register({
    id: 'punching', group: 'Slabs', title: 'Punching shear (8.4)',
    desc: 'Flat-slab punching at internal, edge and corner columns — control perimeter b<sub>0.5</sub> at 0.5d<sub>v</sub>, k<sub>pb</sub>, β<sub>e</sub>, and stud/link design with η<sub>c</sub>, η<sub>s</sub>.',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      P.num('Dl', 'Aggregate D<sub>lower</sub>', 'D', 'mm', 8, 32, 1, 16, { quiz: [16, 22] }),
      { section: 'Slab & column' },
      P.num('h', 'Slab thickness', 'h', 'mm', 150, 600, 5, 260, { quiz: [220, 320] }),
      P.num('c', 'Top cover', 'c', 'mm', 15, 50, 5, 25, { fixed: true }),
      P.bar('phi', 'Top bars (both directions)', 16),
      P.num('sb', 'Top bar spacing', 's', 'mm', 75, 300, 5, 125, { quiz: [100, 200] }),
      { k: 'col', type: 'select', label: 'Column position', options: [{ v: 'int', t: 'Internal' }, { v: 'edge', t: 'Edge' }, { v: 'corner', t: 'Corner' }, { v: 'circ', t: 'Internal circular' }], v: 'int', ref: '[[fig:8.18]]', quiz: false },
      P.num('c1', 'Column c<sub>1</sub> (⊥ to edge) / diameter', 'c<sub>1</sub>', 'mm', 200, 1500, 10, 400, { quiz: [300, 600] }),
      P.num('c2', 'Column c<sub>2</sub>', 'c<sub>2</sub>', 'mm', 200, 1500, 10, 400, { when: p => p.col !== 'circ', quiz: [300, 600] }),
      { section: 'Action' },
      P.num('VEd', 'Support reaction', 'V<sub>Ed</sub>', 'kN', 50, 5000, 10, 900, { quiz: [400, 1400], px: 3 }),
      { k: 'be', type: 'select', label: 'β<sub>e</sub> (Table 8.3)', options: [{ v: 0, t: 'approx. by position' }, { v: 1.05, t: '1.05' }, { v: 1.10, t: '1.10' }, { v: 1.15, t: '1.15' }, { v: 1.4, t: '1.40' }, { v: 1.5, t: '1.50' }], v: 0, ref: '[[tab:8.3]]', quiz: false },
      { section: 'Punching reinforcement' },
      { k: 'sys', type: 'select', label: 'System', options: [{ v: 'studs', t: 'Double-headed studs' }, { v: 'links', t: 'Links / stirrups' }], v: 'studs', quiz: false },
      P.bar('phiw', 'Stud / leg diameter', 12, 'φ<sub>w</sub>'),
      P.num('sr', 'Radial spacing', 's<sub>r</sub>', 'mm', 50, 300, 5, 160, { quiz: [120, 180] }),
      P.num('nrail', 'Number of studs per perimeter', 'n', '', 4, 40, 1, 12, { quiz: [8, 20] }),
      P.num('cv', 'Cover to reinforcement end (c<sub>v</sub>)', 'c<sub>v</sub>', 'mm', 15, 60, 5, 30, { ref: '[[fig:8.23]]', fixed: true })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const ddg = EC.ddg(p.Dl, c.fck);
      const dx = p.h - p.c - p.phi / 2, dy = dx - p.phi, dv = (dx + dy) / 2;
      const rx = A(p.phi) / (p.sb * dx), ry = A(p.phi) / (p.sb * dy), rho = Math.sqrt(rx * ry);
      const L3 = 3 * dv;
      const c1 = p.c1, c2 = p.col === 'circ' ? p.c1 : p.c2;
      const c1l = Math.min(c1, L3), c2l = Math.min(c2, L3);
      let b0, b05, beA;
      if (p.col === 'int') { b0 = 2 * (c1l + c2l); b05 = b0 + Math.PI * dv; beA = 1.15; }
      else if (p.col === 'edge') { b0 = 2 * c1l + c2l; b05 = b0 + Math.PI * dv / 2; beA = 1.4; }
      else if (p.col === 'corner') { b0 = c1l + c2l; b05 = b0 + Math.PI * dv / 4; beA = 1.5; }
      else { b0 = Math.PI * c1; b05 = Math.PI * (c1 + dv); beA = 1.15; }
      const be = p.be || beA;
      const kpb = EC.clamp(3.6 * Math.sqrt(Math.max(0, 1 - b0 / b05)), 1, 2.5);
      const V = p.VEd * 1e3;
      const tEd = be * V / (b05 * dv);
      const tMin = EC.tauRdcMin(c.fck, s.fyd, ddg, dv);
      const tRc0 = 0.6 / 1.4 * kpb * Math.pow(100 * rho * c.fck * ddg / dv, 1 / 3);
      const tCap = 0.5 / 1.4 * Math.sqrt(c.fck);
      const tRc = Math.min(tRc0, tCap);
      const need = tEd > tRc;
      const fywd = s.fyd;
      const etac = tRc / tEd;
      const dmax = (p.sys === 'studs' ? 16 : 11) * Math.sqrt(dv / 200);
      const phiEff = Math.min(p.phiw, dmax);
      const etas = Math.min(0.8, dv / (150 * phiEff) + Math.sqrt(15 * ddg / dv) * Math.pow(1 / (Math.min(etac, 1) * kpb), 1.5));
      const st = b05 / p.nrail; // average tangential spacing on the first control perimeter
      const rhow = A(phiEff) / (p.sr * st);
      const tRcs = Math.max(Math.min(etac, 1) * tRc + etas * rhow * fywd, rhow * fywd);
      const rhoReq = need ? Math.min((tEd - etac * tRc) / (etas * fywd), tEd / fywd) : 0;
      const etasys = Math.max(1, (p.sys === 'studs' ? 0.70 : 0.50) + 0.63 * Math.pow(b0 / dv, 0.25));
      const tRmax = etasys * tRc;
      const dvout = (dx + dy) / 2 - p.cv;
      const b05out = b05 * Math.pow(dv / dvout / Math.min(1, etac), 2);
      // radius of outer perimeter for drawing
      const k = p.col === 'int' ? 2 * Math.PI : p.col === 'edge' ? Math.PI : p.col === 'corner' ? Math.PI / 2 : 2 * Math.PI;
      const rOut = (b05out - b0) / k; // distance from column face
      const steps = [
        { h: 'Shear-resisting effective depth', eq: '8.91', refs: '[[fig:8.17]]', html: `d<sub>x</sub> = ${f(dx, 0)}, d<sub>y</sub> = ${f(dy, 0)} → d<sub>v</sub> = (d<sub>vx</sub> + d<sub>vy</sub>)/2 = <b>${f(dv, 1)} mm</b>` },
        { h: 'Perimeters (b<sub>0.5</sub> at 0.5d<sub>v</sub> from the face)', refs: '[[fig:8.18]] [[fig:8.19]]', html: `straight segments ≤ 3d<sub>v</sub> = ${f(L3, 0)} mm${c1 > L3 || c2 > L3 ? ' (limited!)' : ''}<br>b<sub>0</sub> = <b>${f(b0, 0)} mm</b>, b<sub>0.5</sub> = <b>${f(b05, 0)} mm</b>` },
        { h: 'Shear stress', eq: '8.92', refs: '[[tab:8.3]]', html: `β<sub>e</sub> = ${be}${p.be ? '' : ' (approximate, ' + p.col + ')'}; τ<sub>Ed</sub> = β<sub>e</sub>V<sub>Ed</sub>/(b<sub>0.5</sub>d<sub>v</sub>) = ${be}·${p.VEd}·10³/(${f(b05, 0)}·${f(dv, 1)}) = <b>${f(tEd, 3)} MPa</b>` },
        { h: 'Level 1', eq: '8.20', html: `τ<sub>Rdc,min</sub> = ${f(tMin, 3)} MPa ${tEd <= tMin ? '≥ τ<sub>Ed</sub> → no detailed check needed' : '&lt; τ<sub>Ed</sub>'}` },
        { h: 'Resistance without punching reinforcement', eq: ['8.95', '8.96', '8.94'], html: `ρ<sub>l</sub> = √(ρ<sub>x</sub>ρ<sub>y</sub>) = √(${f(rx * 100, 3)}%·${f(ry * 100, 3)}%) = ${f(rho * 100, 3)}%<br>k<sub>pb</sub> = 3.6√(1 − b<sub>0</sub>/b<sub>0.5</sub>) = ${f(3.6 * Math.sqrt(Math.max(0, 1 - b0 / b05)), 3)} → [1; 2.5] → <b>${f(kpb, 3)}</b><br>τ<sub>Rd,c</sub> = (0.6/γ<sub>V</sub>)k<sub>pb</sub>(100ρ<sub>l</sub>f<sub>ck</sub>d<sub>dg</sub>/d<sub>v</sub>)<sup>1/3</sup> = ${f(tRc0, 3)} ≤ (0.5/γ<sub>V</sub>)√f<sub>ck</sub> = ${f(tCap, 3)} → <b>${f(tRc, 3)} MPa</b><br>V<sub>Rd,c</sub> = τ<sub>Rd,c</sub>b<sub>0.5</sub>d<sub>v</sub>/β<sub>e</sub> = <b>${f(tRc * b05 * dv / be / 1000, 0)} kN</b>` }
      ];
      if (need) {
        steps.push({ h: 'With punching reinforcement', eq: ['8.105', '8.106', '8.107', '8.104'], html: `η<sub>c</sub> = τ<sub>Rd,c</sub>/τ<sub>Ed</sub> = ${f(etac, 3)}; φ<sub>w,max</sub> = ${p.sys === 'studs' ? 16 : 11}√(d/200) = ${f(dmax, 1)} mm${p.phiw > dmax ? ' (bar counted as φ' + f(dmax, 1) + ')' : ''} ${EC.eq(p.sys === 'studs' ? '12.9' : '12.8')}<br>η<sub>s</sub> = d<sub>v</sub>/(150φ<sub>w</sub>) + (15d<sub>dg</sub>/d<sub>v</sub>)<sup>½</sup>(1/(η<sub>c</sub>k<sub>pb</sub>))<sup>3/2</sup> ≤ 0.8 = <b>${f(etas, 3)}</b><br>s<sub>t</sub> = b<sub>0.5</sub>/n = ${f(st, 0)} mm; ρ<sub>w</sub> = A<sub>sw</sub>/(s<sub>r</sub>s<sub>t</sub>) = ${f(A(phiEff), 0)}/(${p.sr}·${f(st, 0)}) = ${f(rhow * 100, 3)}%<br>ρ<sub>w,req</sub> = ${f(rhoReq * 100, 3)}%<br>τ<sub>Rd,cs</sub> = η<sub>c</sub>τ<sub>Rd,c</sub> + η<sub>s</sub>ρ<sub>w</sub>f<sub>ywd</sub> ≥ ρ<sub>w</sub>f<sub>ywd</sub> = <b>${f(tRcs, 3)} MPa</b>` });
        steps.push({ h: 'Maximum resistance', eq: [p.sys === 'studs' ? '8.110' : '8.111', '8.109'], html: `η<sub>sys</sub> = ${p.sys === 'studs' ? '0.70' : '0.50'} + 0.63(b<sub>0</sub>/d<sub>v</sub>)<sup>1/4</sup> ≥ 1.0 = ${f(etasys, 3)} → τ<sub>Rd,max</sub> = <b>${f(tRmax, 3)} MPa</b>` });
        steps.push({ h: 'Outer perimeter (where reinforcement is no longer needed)', eq: ['8.108', '8.112'], html: `d<sub>v,out</sub> = (d<sub>x</sub>+d<sub>y</sub>)/2 − c<sub>v</sub> = ${f(dvout, 0)} mm; b<sub>0.5,out</sub> = b<sub>0.5</sub>(d<sub>v</sub>/(d<sub>v,out</sub>η<sub>c</sub>))² = <b>${f(b05out, 0)} mm</b> → its distance from the column face ≈ ${f(rOut, 0)} mm; reinforcement must extend to ≥ ${f(rOut - 0.5 * dvout, 0)} mm (12.5.1(2))` });
        steps.push({ h: 'Detailing (12.5.1, Fig. 12.7)', refs: '[[fig:12.7]]', html: `first row 0.3d<sub>v</sub> … 0.5d<sub>v</sub> = ${f(0.3 * dv, 0)}–${f(0.5 * dv, 0)} mm from face; s<sub>r</sub> ≤ 0.75d<sub>v</sub> = ${f(0.75 * dv, 0)} mm; tangential ≤ 0.75d<sub>v</sub> on the first perimeter, ≤ 1.5d<sub>v</sub> within 2d<sub>v</sub>` });
      }
      // drawing (plan)
      const S = EC.svg; let g = '';
      const W = 600, H = 330, cx = p.col === 'int' || p.col === 'circ' ? 300 : p.col === 'edge' ? 300 : 120, cy = p.col === 'int' || p.col === 'circ' ? 165 : 40;
      const R = Math.max(rOut, dv * 2.5) + Math.max(c1, c2) / 2;
      const sc = Math.min(140 / R, 0.4);
      const ccx = cx, ccy = p.col === 'int' || p.col === 'circ' ? cy : cy + c1 * sc / 2;
      const ccxc = p.col === 'corner' ? cx + c2 * sc / 2 : cx;
      const w1 = c2 * sc, h1 = c1 * sc;
      const roundRect = (off, cls) => {
        const o = off * sc;
        if (p.col === 'circ') return `<circle class="${cls}" cx="${ccxc}" cy="${ccy}" r="${c1 * sc / 2 + o}"/>`;
        const x0 = ccxc - w1 / 2, y0 = ccy - h1 / 2;
        return `<rect class="${cls}" x="${x0 - o}" y="${y0 - o}" width="${w1 + 2 * o}" height="${h1 + 2 * o}" rx="${o}" ry="${o}"/>`;
      };
      g += `<rect class="slab" x="10" y="${p.col === 'int' || p.col === 'circ' ? 10 : cy}" width="${p.col === 'corner' ? W - 10 - cx + 10 : W - 20}" height="${H - 20 - (p.col === 'int' || p.col === 'circ' ? 0 : cy - 10)}" ${p.col === 'corner' ? `transform="translate(${cx - 10},0)"` : ''}/>`;
      if (need) g += roundRect(Math.max(rOut, 0), 'outp');
      g += roundRect(0.5 * dv, 'ctrl');
      if (need) { // studs rails
        const rows = Math.max(1, Math.ceil((rOut - 0.5 * dvout - 0.4 * dv) / p.sr) + 1);
        for (let k2 = 0; k2 < rows; k2++) {
          const off = 0.4 * dv + k2 * p.sr;
          const per = p.col === 'circ' ? 2 * Math.PI * (c1 / 2 + off) : 0;
          const n = p.nrail;
          for (let i = 0; i < n; i++) {
            const ang = (i / n) * 2 * Math.PI;
            let x, y;
            if (p.col === 'circ') { x = ccxc + Math.cos(ang) * (c1 / 2 + off) * sc; y = ccy + Math.sin(ang) * (c1 / 2 + off) * sc; }
            else { const hw = w1 / 2 + off * sc, hh = h1 / 2 + off * sc; const t = Math.max(Math.abs(Math.cos(ang)) / hw, Math.abs(Math.sin(ang)) / hh); x = ccxc + Math.cos(ang) / t; y = ccy + Math.sin(ang) / t; }
            if ((p.col === 'edge' && y < cy) || (p.col === 'corner' && (y < cy || x < cx))) continue;
            g += `<circle class="stud" cx="${x}" cy="${y}" r="3"/>`;
          }
        }
      }
      g += roundRect(0, 'col');
      g += S.t(20, H - 8, `b<tspan class="sub">0.5</tspan> = ${f(b05, 0)} mm (dashed)` + (need ? `   outer perimeter b<tspan class="sub">0.5,out</tspan> = ${f(b05out, 0)} mm` : ''), 'class="sm"');
      if (p.col !== 'int' && p.col !== 'circ') g += `<line class="edge" x1="${p.col === 'corner' ? cx : 10}" y1="${cy}" x2="${W - 10}" y2="${cy}"/>` + (p.col === 'corner' ? `<line class="edge" x1="${cx}" y1="${cy}" x2="${cx}" y2="${H - 10}"/>` : '');
      return {
        svg: S.wrap(W, H, g), steps,
        out: [
          { l: 'd<sub>v</sub>', v: dv, u: 'mm', dp: 1, q: 1 },
          { l: 'b<sub>0.5</sub>', v: b05, u: 'mm', dp: 0, q: 1 },
          { l: 'k<sub>pb</sub>', v: kpb, u: '', dp: 3, q: 1 },
          { l: 'τ<sub>Ed</sub>', v: tEd, u: 'MPa', dp: 3, q: 1 },
          { l: 'τ<sub>Rd,c</sub>', v: tRc, u: 'MPa', dp: 3, q: 1, big: 1 },
          { l: 'Punching reinforcement?', v: need ? 'required' : 'not required' },
          { l: 'τ<sub>Rd,cs</sub>', v: need ? tRcs : null, u: 'MPa', dp: 3 },
          { l: 'τ<sub>Rd,max</sub>', v: tRmax, u: 'MPa', dp: 3 }
        ],
        checks: [
          { l: 'Without reinforcement τ<sub>Ed</sub> ≤ τ<sub>Rd,c</sub>', u: tEd / tRc, ok: true, txt: 'η = ' + f(tEd / tRc, 2) + (need ? ' → reinforce' : '') },
          { l: 'With reinforcement τ<sub>Ed</sub> ≤ τ<sub>Rd,cs</sub>', u: need ? tEd / tRcs : 0 },
          { l: 'Crushing τ<sub>Ed</sub> ≤ τ<sub>Rd,max</sub>', u: tEd / tRmax },
          { l: 's<sub>r</sub> ≤ 0.75d<sub>v</sub>', u: p.sr / (0.75 * dv) },
          { l: 'First-perimeter tangential spacing ≤ 0.75d<sub>v</sub>', u: (2 * Math.PI * 0.4 * dv + b0) / p.nrail / (0.75 * dv) }
        ],
        notes: ['Approximate β<sub>e</sub> values are allowed only for braced flat slabs with adjacent spans differing ≤ 25% (8.4.2(6)). Refined: β<sub>e</sub> = 1 + 1.1e<sub>b</sub>/b<sub>b</sub> ≥ 1.05 with the eccentricity of the support force. Refinement of d<sub>v</sub> by a<sub>pd</sub> (inflection distance ≈ 0.22L) can increase τ<sub>Rd,c</sub>: [[eq:8.97]] [[eq:8.98]].']
      };
    },
    learn: `<h2>Procedure (8.4.1)</h2><ol><li>d<sub>v</sub> from the support to the mean level of the top bars.{{fig:8.17}}{{eq:8.91}}</li>
<li>Control perimeter b<sub>0.5</sub> at 0.5d<sub>v</sub> from the support face (straight parts ≤ 3d<sub>v</sub>); b<sub>0</sub> along the support.{{fig:8.18}}{{fig:8.19}}</li>
<li>Shear stress with the concentration factor β<sub>e</sub>:{{eq:8.92}}{{tab:8.3}}</li>
<li>Resistance without reinforcement — note the <b>shear-gradient factor k<sub>pb</sub></b> which rewards small columns relative to d<sub>v</sub>:{{eq:8.94}}{{eq:8.95}}{{eq:8.96}}{{fig:8.22}}</li>
<li>Refinement through a<sub>pd</sub> (distance to contraflexure ≈ 0.22L):{{eq:8.97}}{{eq:8.98}}</li>
<li>With studs/links: concrete contribution reduced by η<sub>c</sub>, steel efficiency η<sub>s</sub>:{{eq:8.104}}{{eq:8.105}}{{eq:8.106}}{{eq:8.107}}</li>
<li>Crushing limit:{{eq:8.109}}{{eq:8.110}}{{eq:8.111}}</li>
<li>Extent of the reinforced zone:{{eq:8.108}}{{eq:8.112}}{{fig:8.23}}{{fig:8.24}}</li>
<li>Detailing:{{fig:12.6}}{{fig:12.7}}{{eq:12.7}}{{eq:12.8}}{{eq:12.9}}</li>
<li>Integrity reinforcement against progressive collapse (12.5.2):{{eq:12.10}}</li></ol>
<div class="tip">Key differences from the 2004 edition: perimeter at 0.5d<sub>v</sub> (not 2d), stresses instead of v<sub>Rd,c</sub> = C<sub>Rd,c</sub>k(100ρf<sub>ck</sub>)<sup>1/3</sup>, aggregate size via d<sub>dg</sub>, and the k<sub>pb</sub> factor.</div>`
  });
})(window.EC);
