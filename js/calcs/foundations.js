/* Foundations: pad footing */
(function (EC) {
  'use strict';
  const f = EC.f, A = EC.area, P = EC.P;

  EC.register({
    id: 'pad-footing', group: 'Foundations', title: 'Pad footing — bearing, bending, shear, punching',
    desc: 'Rectangular pad under a rectangular column with axial load and a moment about one axis. Bottom mesh in both directions.',
    params: [
      { section: 'Materials' }, P.cls('C30/37'), P.fyk(),
      P.num('Dl', 'Aggregate D<sub>lower</sub>', 'D', 'mm', 8, 32, 1, 20, { quiz: [16, 22] }),
      { section: 'Geometry' },
      P.num('cx', 'Column c<sub>x</sub>', 'c<sub>x</sub>', 'mm', 200, 1200, 10, 400, { quiz: [300, 600] }),
      P.num('cy', 'Column c<sub>y</sub>', 'c<sub>y</sub>', 'mm', 200, 1200, 10, 400, { quiz: [300, 600] }),
      P.num('B', 'Footing B (along x, moment direction)', 'B', 'm', 0.8, 8, 0.05, 2.6, { quiz: [1.8, 3.5] }),
      P.num('L', 'Footing L (along y)', 'L', 'm', 0.8, 8, 0.05, 2.6, { quiz: [1.8, 3.5] }),
      P.num('h', 'Thickness', 'h', 'mm', 250, 1500, 10, 800, { quiz: [450, 800] }),
      P.num('c', 'Bottom cover (blinding → 40+)', 'c<sub>nom</sub>', 'mm', 30, 100, 5, 50, { ref: '[[tab:6.7]]', fixed: true }),
      { section: 'Actions' },
      P.num('NEd', 'ULS axial load', 'N<sub>Ed</sub>', 'kN', 100, 15000, 10, 2400, { quiz: [1200, 3500], px: 3 }),
      P.num('MEd', 'ULS moment about y (→ eccentricity along x)', 'M<sub>Ed</sub>', 'kNm', 0, 3000, 5, 120, { quiz: [0, 250] }),
      P.num('Nk', 'SLS (characteristic) axial load', 'N<sub>k</sub>', 'kN', 100, 12000, 10, 1750, { quiz: [900, 2600] }),
      P.num('qa', 'Allowable / design bearing pressure', 'q<sub>adm</sub>', 'kPa', 50, 1500, 10, 350, { quiz: [250, 500] }),
      { section: 'Bottom reinforcement (both directions)' },
      P.bar('phi', 'Bar', 16),
      P.num('s', 'Spacing', 's', 'mm', 75, 350, 5, 150, { quiz: [125, 225] })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const B = p.B * 1000, L = p.L * 1000; // mm
      const N = p.NEd * 1e3, M = p.MEd * 1e6;
      const e = M / N;
      const Af = B * L;
      let qmax, qmin, kern = e <= B / 6;
      if (kern) { qmax = N / Af * (1 + 6 * e / B); qmin = N / Af * (1 - 6 * e / B); }
      else { qmax = 2 * N / (3 * L * (B / 2 - e)); qmin = 0; }
      const q = x => { // pressure at x measured from centre (+ towards qmax)
        if (kern) return qmin + (qmax - qmin) * (x + B / 2) / B;
        const lc = 3 * (B / 2 - e); const xx = x - (B / 2 - lc); return xx < 0 ? 0 : qmax * xx / lc;
      };
      const integ = (a, b, fn) => { const n = 200, h = (b - a) / n; let sacc = 0; for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * h; sacc += fn(x) * h; } return sacc; };
      // SLS bearing
      const Wf = 25e-6 * B * L * p.h / 1000 * 1e3; // kN → N:  25 kN/m³ · volume
      const Wf_kN = 25 * p.B * p.L * p.h / 1000;
      const qsls = (p.Nk + Wf_kN) * 1e3 / Af * (1 + 6 * Math.min(e, B / 6) / B) * 1e3; // kPa
      // bending x (per mm width, on qmax side)
      const dx = p.h - p.c - p.phi / 2, dy = dx - p.phi, dv = (dx + dy) / 2;
      const xf = p.cx / 2;
      const mx = integ(xf, B / 2, x => q(x) * (x - xf)); // N·mm per mm
      const qavg = N / Af;
      const ay = (L - p.cy) / 2;
      const my = qavg * ay * ay / 2;
      const des = (m, d) => EC.designRect(m * 1000, 1000, d, 50, c, s, 0.45);
      const rX = des(mx, dx), rY = des(my, dy);
      const Mcr = c.fctm * 1000 * p.h * p.h / 6;
      const AsMinX = Mcr / (s.fyk * 0.9 * dx), AsMinY = Mcr / (s.fyk * 0.9 * dy);
      const AsProv = A(p.phi) * 1000 / p.s;
      const capX = EC.capacityBlock({ b: 1000, h: p.h, layers: [{ y: dx, As: AsProv }] }, c, s);
      const capY = EC.capacityBlock({ b: 1000, h: p.h, layers: [{ y: dy, As: AsProv }] }, c, s);
      // one-way shear at d from face (x direction, critical side)
      const ddg = EC.ddg(p.Dl, c.fck);
      const xs = xf + dx;
      const v = xs < B / 2 ? integ(xs, B / 2, q) : 0; // N per mm
      const mvs = xs < B / 2 ? integ(xs, B / 2, x => q(x) * (x - xs)) : 0;
      const acs = Math.max(v > 0 ? mvs / v : dx, dx);
      const av = acs < 4 * dx ? Math.sqrt(acs / 4 * dx) : dx;
      const tEd1 = v / (0.9 * dx);
      const rhoX = AsProv / (1000 * dx), rhoY = AsProv / (1000 * dy);
      const tMin1 = EC.tauRdcMin(c.fck, s.fyd, ddg, dx);
      const tRc1 = Math.max(EC.tauRdc(rhoX, c.fck, ddg, av), tMin1);
      // punching
      const b0 = 2 * (Math.min(p.cx, 3 * dv) + Math.min(p.cy, 3 * dv));
      const b05 = b0 + Math.PI * dv;
      const r67 = 0.67 * dv;
      const Aded = p.cx * p.cy + 2 * (p.cx + p.cy) * r67 + Math.PI * r67 * r67;
      const Vred = Math.max(0, N - qavg * Aded);
      const bb = Math.sqrt((p.cx + dv) * (p.cy + dv));
      const be = Math.max(1.05, 1 + 1.1 * e / bb);
      const tEdp = be * Vred / (b05 * dv);
      const kpb = EC.clamp(3.6 * Math.sqrt(1 - b0 / b05), 1, 2.5);
      const rho = Math.sqrt(rhoX * rhoY);
      const tRcp = Math.min(0.6 / 1.4 * kpb * Math.pow(100 * rho * c.fck * ddg / dv, 1 / 3), 0.5 / 1.4 * Math.sqrt(c.fck));
      const steps = [
        { h: 'Soil pressure (ULS, rigid footing)', html: `e = M<sub>Ed</sub>/N<sub>Ed</sub> = ${f(e, 0)} mm ${kern ? '≤ B/6 = ' + f(B / 6, 0) + ' (full contact)' : '&gt; B/6 → partial contact (triangle)'}<br>q<sub>max</sub> = ${f(qmax * 1e3, 0)} kPa, q<sub>min</sub> = ${f(qmin * 1e3, 0)} kPa, average q = N/(BL) = ${f(qavg * 1e3, 0)} kPa` },
        { h: 'Bearing (SLS / geotechnical value)', html: `self-weight W<sub>f</sub> = 25·B·L·h = ${f(Wf_kN, 0)} kN; q<sub>max,k</sub> ≈ (N<sub>k</sub> + W<sub>f</sub>)/(BL)·(1 + 6e/B) = <b>${f(qsls, 0)} kPa</b> vs q<sub>adm</sub> = ${p.qa} kPa <span class="muted">(EN 1997)</span>` },
        { h: 'Bending at the column face', refs: '[[fig:12.9]]', html: `x-direction: m<sub>Ed,x</sub> = ∫q(x)(x − c<sub>x</sub>/2)dx = <b>${f(mx / 1e3, 1)} kNm/m</b> (critical side); d<sub>x</sub> = ${f(dx, 0)} → A<sub>s,x</sub> = ${f(rX.As1, 0)} mm²/m (min ${f(AsMinX, 0)})<br>y-direction: m<sub>Ed,y</sub> = q<sub>avg</sub>a<sub>y</sub>²/2 = <b>${f(my / 1e3, 1)} kNm/m</b>; d<sub>y</sub> = ${f(dy, 0)} → A<sub>s,y</sub> = ${f(rY.As1, 0)} mm²/m (min ${f(AsMinY, 0)})<br>Provided ⌀${p.phi}@${p.s} = ${f(AsProv, 0)} mm²/m → m<sub>Rd,x</sub> = ${f(capX.M / 1e6, 1)}, m<sub>Rd,y</sub> = ${f(capY.M / 1e6, 1)} kNm/m` },
        { h: 'One-way shear at d from the face', eq: ['8.29', '8.30', '8.27'], html: `v<sub>Ed</sub> = ${f(v, 1)} N/mm (kN/m) → τ<sub>Ed</sub> = v/(0.9d) = ${f(tEd1, 3)} MPa<br>a<sub>cs</sub> = M/V at the section = ${f(acs, 0)} mm${acs < 4 * dx ? ` &lt; 4d → a<sub>v</sub> = √(a<sub>cs</sub>d/4) = ${f(av, 0)} mm` : ''}<br>τ<sub>Rd,c</sub> = (0.66/1.4)(100·${f(rhoX, 5)}·${c.fck}·${ddg}/${f(av, 0)})<sup>1/3</sup> ≥ ${f(tMin1, 3)} = <b>${f(tRc1, 3)} MPa</b>` },
        { h: 'Punching — reduced shear force', eq: '8.92', html: `d<sub>v</sub> = ${f(dv, 0)} mm; soil reaction deducted within 0.67d<sub>v</sub> = ${f(r67, 0)} mm of the face (8.4.2(6)) over A = ${f(Aded / 1e6, 3)} m²<br>V<sub>Ed,red</sub> = N<sub>Ed</sub> − q<sub>avg</sub>A = ${f(Vred / 1e3, 0)} kN; β<sub>e</sub> = 1 + 1.1e/b<sub>b</sub> = ${f(be, 3)} (b<sub>b</sub> = ${f(bb, 0)}) ${EC.tab('8.3')}<br>b<sub>0.5</sub> = ${f(b05, 0)} mm → τ<sub>Ed</sub> = <b>${f(tEdp, 3)} MPa</b>` },
        { h: 'Punching resistance', eq: ['8.96', '8.94'], html: `k<sub>pb</sub> = ${f(kpb, 3)}, ρ<sub>l</sub> = ${f(rho * 100, 3)}% → τ<sub>Rd,c</sub> = <b>${f(tRcp, 3)} MPa</b> <span class="muted">(conservative: d<sub>v</sub> not replaced by a<sub>pd</sub> ${EC.eq('8.97')})</span>` },
        { h: 'Detailing (12.8)', html: 'Anchor bottom bars fully beyond the critical section (bend up or hook at the ends when the overhang is short). Column starter bars need l<sub>bd</sub> within h. Horizontal strength under the column may be taken as 1.25f<sub>cd</sub> (12.8(3)).' }
      ];
      // drawing: elevation + pressure + plan
      const S = EC.svg; let g = '';
      const sc = Math.min(520 / B, 0.2), ox = 40 + (520 - B * sc) / 2, oy = 70, hh = p.h * sc;
      g += `<rect class="conc" x="${ox}" y="${oy}" width="${B * sc}" height="${hh}"/>`;
      g += `<rect class="conc colm" x="${ox + (B - p.cx) / 2 * sc}" y="${oy - 55}" width="${p.cx * sc}" height="55"/>`;
      g += `<line class="rbl" x1="${ox + 6}" y1="${oy + hh - p.c * sc}" x2="${ox + B * sc - 6}" y2="${oy + hh - p.c * sc}"/>`;
      // pressure diagram
      const pts = []; const qm = Math.max(qmax, 1e-9);
      for (let i = 0; i <= 40; i++) { const x = -B / 2 + i * B / 40; pts.push([ox + (x + B / 2) * sc, oy + hh + 8 + q(x) / qm * 60]); }
      g += `<polygon class="press" points="${ox},${oy + hh + 8} ${pts.map(p2 => p2.join(',')).join(' ')} ${ox + B * sc},${oy + hh + 8}"/>`;
      g += S.t(ox + B * sc + 6, oy + hh + 20 + 60 * (q(B / 2) / qm) - 10, f(qmax * 1e3, 0) + ' kPa', 'class="sm"');
      // critical sections
      const xFace = ox + (B / 2 + xf) * sc, xD = ox + (B / 2 + xs) * sc, x05 = ox + (B / 2 + xf + 0.5 * dv) * sc;
      g += `<line class="crit f" x1="${xFace}" y1="${oy - 10}" x2="${xFace}" y2="${oy + hh + 70}"/><line class="crit s" x1="${xD}" y1="${oy - 10}" x2="${xD}" y2="${oy + hh + 70}"/><line class="crit p" x1="${x05}" y1="${oy - 10}" x2="${x05}" y2="${oy + hh + 70}"/>`;
      g += S.t(xFace + 3, oy - 14, 'face (M)', 'class="sm"') + S.t(xD + 3, oy - 26, 'd (V)', 'class="sm"') + S.t(x05 + 3, oy - 38, '0.5d<tspan class="sub">v</tspan> (punching)', 'class="sm"');
      g += S.dimH(ox, ox + B * sc, oy + hh + 92, 'B = ' + p.B + ' m');
      return {
        svg: S.wrap(620, oy + hh + 105, g), steps,
        out: [
          { l: 'q<sub>max</sub> (ULS)', v: qmax * 1e3, u: 'kPa', dp: 0, q: 1 },
          { l: 'm<sub>Ed,x</sub>', v: mx / 1e3, u: 'kNm/m', dp: 1, q: 1, tol: 0.04 },
          { l: 'A<sub>s,x,req</sub>', v: Math.max(rX.As1, AsMinX), u: 'mm²/m', dp: 0, q: 1, big: 1, tol: 0.04 },
          { l: 'A<sub>s,y,req</sub>', v: Math.max(rY.As1, AsMinY), u: 'mm²/m', dp: 0, q: 1, tol: 0.04 },
          { l: 'τ<sub>Ed</sub> punching', v: tEdp, u: 'MPa', dp: 3, q: 1, tol: 0.04 },
          { l: 'τ<sub>Rd,c</sub> punching', v: tRcp, u: 'MPa', dp: 3, big: 1 }
        ],
        checks: [
          { l: 'Bearing q<sub>k,max</sub> ≤ q<sub>adm</sub>', u: qsls / p.qa },
          { l: 'Bending x', u: (mx / 1e3) / (capX.M / 1e6) },
          { l: 'Bending y', u: (my / 1e3) / (capY.M / 1e6) },
          { l: 'Minimum reinforcement', u: Math.max(AsMinX, AsMinY) / AsProv },
          { l: 'One-way shear', u: tEd1 / tRc1 },
          { l: 'Punching (no shear reinforcement)', u: tEdp / tRcp },
          { l: 'Full contact (e ≤ B/6)', ok: kern, txt: kern ? 'yes' : 'no' }
        ]
      };
    },
    learn: `<h2>Footing design steps</h2><ol>
<li><b>Size B×L</b> for bearing (EN 1997) with characteristic loads including self-weight.</li>
<li><b>ULS soil pressure</b> (net of self-weight, which does not bend the footing).</li>
<li><b>Bending</b> at the column face, per metre, in both directions; the outer layer has the larger d. Account for the concentrated compression zone under the column (12.8(3)):{{fig:12.9}}</li>
<li><b>One-way shear</b> at d from the face — short shear spans benefit strongly from a<sub>v</sub>:{{eq:8.29}}{{eq:8.30}}{{eq:8.27}}</li>
<li><b>Punching</b> at b<sub>0.5</sub> (0.5d<sub>v</sub>); the soil reaction within 0.67d<sub>v</sub> of the face may be deducted (no shear reinforcement):{{eq:8.92}}{{eq:8.94}}{{tab:8.3}}<p>For footings a<sub>p</sub> is small, so the refinement with a<sub>pd</sub> often helps a lot:</p>{{eq:8.97}}</li>
<li><b>Detailing</b>: anchorage of main bars (Clause 11) and pile caps:{{fig:12.8}}</li></ol>`
  });
})(window.EC);
