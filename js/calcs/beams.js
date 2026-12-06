/* Beams: bending (rectangular), T-beam, shear */
(function (EC) {
  'use strict';
  const f = EC.f, A = EC.area, P = EC.P;

  const xiOpts = [{ v: 0.45, t: '0.45 (ductile, good practice)' }, { v: 0.617, t: 'ε<sub>s</sub> = ε<sub>yd</sub> (B500)' }, { v: 0.35, t: '0.35 (redistribution / high ductility)' }];
  const smin = (phi, Dup) => Math.max(phi, (Dup || 20) + 5, 20);

  function tensionLayers(p, h) {
    // one or two layers of n bars φ; returns {layers, d (centroid), d1}
    const d1 = h - p.c - p.phiw - p.phi / 2;
    if (p.nl === 2) {
      const gap = Math.max(p.phi, 25);
      const dL2 = d1 - p.phi - gap;
      const As1 = p.n * A(p.phi), As2 = p.n2t * A(p.phi);
      const d = (As1 * d1 + As2 * dL2) / (As1 + As2);
      return { d, d1, layers: [{ y: d1, As: As1, n: p.n, phi: p.phi }, { y: dL2, As: As2, n: p.n2t, phi: p.phi }], As: As1 + As2 };
    }
    return { d: d1, d1, layers: [{ y: d1, As: p.n * A(p.phi), n: p.n, phi: p.phi }], As: p.n * A(p.phi) };
  }

  /* ================= Rectangular beam bending ================= */
  EC.register({
    id: 'beam-bending', group: 'Beams', title: 'Beam — bending (rectangular)',
    desc: 'Required tension (and compression) reinforcement for M<sub>Ed</sub>, then the resistance M<sub>Rd</sub> of the bars you choose — rectangular stress block of Figure 8.2 d.',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      { section: 'Section' },
      P.num('b', 'Width', 'b', 'mm', 150, 1200, 10, 300, { quiz: [200, 500] }),
      P.num('h', 'Height', 'h', 'mm', 200, 1600, 10, 600, { quiz: [350, 900] }),
      P.num('c', 'Cover to links', 'c<sub>nom</sub>', 'mm', 15, 75, 5, 30, { quiz: [25, 40] }),
      P.bar('phiw', 'Link diameter', 8, 'φ<sub>w</sub>'),
      { section: 'Action' },
      P.num('MEd', 'Design moment', 'M<sub>Ed</sub>', 'kNm', 0, 2500, 5, 260, { quiz: [80, 500], px: 4 }),
      { section: 'Reinforcement provided' },
      P.bar('phi', 'Tension bars', 20),
      P.num('n', 'Number of bars (layer 1)', 'n', '', 1, 14, 1, 4, { quiz: [3, 5] }),
      { k: 'nl', type: 'select', label: 'Tension layers', options: [{ v: 1, t: '1 layer' }, { v: 2, t: '2 layers' }], v: 1, quiz: false },
      P.num('n2t', 'Number of bars (layer 2)', 'n<sub>2</sub>', '', 1, 10, 1, 2, { when: p => p.nl === 2, fixed: true }),
      P.bar('phic', 'Compression bars', 12, 'φ\''),
      P.num('nc', 'Number of compression bars', 'n\'', '', 0, 10, 1, 2, { quiz: [2, 2] }),
      { k: 'xi', type: 'select', label: 'Limit x<sub>u</sub>/d', options: xiOpts, v: 0.45, quiz: false, ref: '[[eq:7.16]]' }
    ],
    quizFix(p) { p.nl = 1; },
    compute(p) {
      const { c, s } = EC.mats(p);
      const T = tensionLayers(p, p.h), d = T.d;
      const d2 = p.c + p.phiw + p.phic / 2;
      const M = p.MEd * 1e6;
      const r = EC.designRect(M, p.b, d, d2, c, s, p.xi);
      const Mcr = c.fctm * p.b * p.h * p.h / 6;
      const AsMin = Mcr / (s.fyk * 0.9 * d);
      const AsReq = Math.max(r.As1, AsMin);
      const Asc = p.nc * A(p.phic);
      const layers = T.layers.concat(p.nc ? [{ y: d2, As: Asc, n: p.nc, phi: p.phic }] : []);
      const cap = EC.capacityBlock({ b: p.b, h: p.h, layers }, c, s);
      const MRd = cap.M / 1e6;
      const es1 = c.ecu * (T.d1 - cap.x) / cap.x;
      const clear = (p.b - 2 * (p.c + p.phiw) - p.n * p.phi) / Math.max(1, p.n - 1);
      const AsMax = 0.04 * p.b * p.h;
      const steps = [
        { h: 'Design strengths', eq: ['5.3', '5.11'], html: `f<sub>cd</sub> = ${f(c.fcd, 2)} MPa (η<sub>cc</sub> = ${f(c.etacc, 3)}), f<sub>yd</sub> = ${f(s.fyd, 1)} MPa` },
        { h: 'Effective depth', html: `d = h − c − φ<sub>w</sub> − φ/2 = ${p.h} − ${p.c} − ${p.phiw} − ${p.phi / 2} = ${f(T.d1, 1)} mm${p.nl === 2 ? ` (layer 1); centroid of both layers → <b>d = ${f(d, 1)} mm</b>` : ''}` },
        { h: 'Rectangular block (Fig. 8.2 d): F<sub>c</sub> = 0.8x·b·f<sub>cd</sub>, z = d − 0.4x', refs: '[[fig:8.2]]', html: `μ = M<sub>Ed</sub>/(b·d²·f<sub>cd</sub>) = ${f(p.MEd, 1)}·10⁶/(${p.b}·${f(d, 1)}²·${f(c.fcd, 2)}) = <b>${f(r.mu, 4)}</b>; μ<sub>lim</sub> = 0.8ξ<sub>lim</sub>(1−0.4ξ<sub>lim</sub>) = ${f(r.muLim, 4)} (ξ<sub>lim</sub> = ${p.xi})` }
      ];
      if (!r.doubly) {
        steps.push({ h: 'Singly reinforced (μ ≤ μ<sub>lim</sub>)', html: `ω = 1 − √(1 − 2μ) = ${f(r.omega, 4)}; ξ = x/d = ω/0.8 = ${f(r.xi, 3)} → x = ${f(r.x, 1)} mm<br>z = d − 0.4x = ${f(r.z, 1)} mm (= ${f(r.z / d, 3)}d)<br>A<sub>s,req</sub> = M<sub>Ed</sub>/(z·f<sub>yd</sub>) = <b>${f(r.As1, 0)} mm²</b>` });
      } else {
        steps.push({ h: 'Doubly reinforced (μ &gt; μ<sub>lim</sub>)', html: `Fix x = ξ<sub>lim</sub>·d = ${f(r.x, 1)} mm; M<sub>lim</sub> = μ<sub>lim</sub>·b·d²·f<sub>cd</sub> = ${f(r.Mlim / 1e6, 1)} kNm<br>ε<sub>s2</sub> = ε<sub>cu</sub>(x − d<sub>2</sub>)/x = ${f(r.es2 * 1000, 2)}‰ → σ<sub>s2</sub> = ${f(r.ss2, 0)} MPa (net of concrete ${f(r.ss2 - c.fcd, 0)})<br>A<sub>s2,req</sub> = (M<sub>Ed</sub> − M<sub>lim</sub>)/(σ<sub>s2,net</sub>(d − d<sub>2</sub>)) = <b>${f(r.As2, 0)} mm²</b><br>A<sub>s1,req</sub> = (M<sub>lim</sub>/z + A<sub>s2</sub>σ<sub>s2,net</sub>)/f<sub>yd</sub> = <b>${f(r.As1, 0)} mm²</b>` });
      }
      steps.push({ h: 'Minimum reinforcement (12.2(2))', eq: '12.1', refs: '[[tab:12.1]]', html: `M<sub>cr</sub> = f<sub>ctm</sub>·b·h²/6 = ${f(Mcr / 1e6, 1)} kNm; with A<sub>s,min</sub> at f<sub>yk</sub> and z ≈ 0.9d: A<sub>s,min</sub> = M<sub>cr</sub>/(f<sub>yk</sub>·0.9d) = <b>${f(AsMin, 0)} mm²</b> (= ${f(AsMin / (p.b * d) * 100, 3)}% of bd)` });
      steps.push({ h: 'Provided reinforcement', html: `${p.n}⌀${p.phi}${p.nl === 2 ? ' + ' + p.n2t + '⌀' + p.phi : ''} → A<sub>s,prov</sub> = <b>${f(T.As, 0)} mm²</b>${p.nc ? `; compression ${p.nc}⌀${p.phic} = ${f(Asc, 0)} mm²` : ''}` });
      steps.push({ h: 'Resistance of the provided section (strain compatibility, block)', eq: '8.4', html: `Equilibrium solved for x = <b>${f(cap.x, 1)} mm</b> (x/d = ${f(cap.x / d, 3)}); F<sub>c</sub> = ${f(cap.Fc / 1000, 0)} kN<br>${cap.layers.map(L => `layer at y = ${f(L.y, 0)}: ε = ${f(L.eps * 1000, 2)}‰, σ = ${f(L.sigma, 0)} MPa`).join('<br>')}<br><b>M<sub>Rd</sub> = ${f(MRd, 1)} kNm</b>` });
      steps.push({ h: 'Bar spacing (11.2)', html: `clear spacing = (b − 2(c+φ<sub>w</sub>) − nφ)/(n − 1) = ${f(clear, 0)} mm; required ≥ max{φ; D<sub>upper</sub>+5; 20} = ${smin(p.phi)} mm (D<sub>upper</sub> = 20)` });

      const svg = EC.drawBending({
        b: p.b, h: p.h, x: cap.x, xsb: cap.xsb,
        layers: T.layers.map(L => ({ y: L.y, n: L.n, phi: L.phi, edge: p.c + p.phiw + L.phi / 2 })).concat(p.nc ? [{ y: d2, n: p.nc, phi: p.phic, edge: p.c + p.phiw + p.phic / 2, cls: 'rb c' }] : []),
        strain: { top: c.ecu, bot: c.ecu * (cap.x - p.h) / cap.x, marks: cap.layers.map(L => ({ y: L.y, e: L.eps })) },
        forces: { Fc: cap.Fc, yc: cap.yc, T: cap.layers.map(L => ({ y: L.y, F: L.F })) }
      });
      return {
        svg, steps,
        out: [
          { l: 'd', v: d, u: 'mm', dp: 0 },
          { l: 'μ', v: r.mu, u: '', dp: 3, q: 1 },
          { l: 'x/d (design)', v: r.xi, u: '', dp: 3, q: 1 },
          { l: 'A<sub>s,req</sub>', v: AsReq, u: 'mm²', dp: 0, q: 1, big: 1 },
          { l: 'A<sub>s2,req</sub> (compression)', v: r.As2, u: 'mm²', dp: 0 },
          { l: 'A<sub>s,min</sub>', v: AsMin, u: 'mm²', dp: 0, q: 1 },
          { l: 'A<sub>s,prov</sub>', v: T.As, u: 'mm²', dp: 0 },
          { l: 'M<sub>Rd</sub>', v: MRd, u: 'kNm', dp: 1, big: 1 }
        ],
        checks: [
          { l: 'Bending M<sub>Ed</sub> ≤ M<sub>Rd</sub>', u: p.MEd / MRd },
          { l: 'A<sub>s,prov</sub> ≥ A<sub>s,min</sub>', u: AsMin / T.As, ref: '[[eq:12.1]]' },
          { l: 'Compression steel provided if needed', ok: !r.doubly || Asc >= r.As2, txt: r.doubly ? `need ${f(r.As2, 0)} mm²` : 'not needed' },
          { l: 'Tension steel yields (ε<sub>s</sub> ≥ ε<sub>yd</sub>)', ok: es1 >= s.eyd, txt: `ε<sub>s</sub> = ${f(es1 * 1000, 2)}‰` },
          { l: 'Clear bar spacing', ok: clear >= smin(p.phi), txt: f(clear, 0) + ' mm' },
          { l: 'A<sub>s</sub> ≤ 4% A<sub>c</sub> (practical)', u: (T.As + Asc) / AsMax }
        ],
        notes: r.doubly ? ['μ exceeded μ<sub>lim</sub>: either increase h (most economical), raise the concrete class, or provide compression steel as computed.'] : []
      };
    },
    learn: `<h2>Assumptions (8.1.1)</h2><p>Plane sections remain plane; concrete tension ignored; concrete stresses from 8.1.2; steel from Figure 5.2; ε<sub>cu</sub> = 3.5‰.</p>{{fig:8.1}}{{fig:8.2}}
<h2>Design procedure — rectangular section</h2><ol>
<li>Design strengths f<sub>cd</sub> (5.3), f<sub>yd</sub> (5.11).</li>
<li>Effective depth d = h − c<sub>nom</sub> − φ<sub>w</sub> − φ/2.</li>
<li>Block: F<sub>c</sub> = 0.8x·b·f<sub>cd</sub> acting at 0.4x. Moment about the steel: M = 0.8x·b·f<sub>cd</sub>(d − 0.4x).</li>
<li>Non-dimensional: <b>μ = M<sub>Ed</sub>/(b d² f<sub>cd</sub>)</b> → <b>ω = 1 − √(1 − 2μ)</b>, ξ = ω/0.8, z = d(1 − ω/2).</li>
<li><b>A<sub>s</sub> = ω·b·d·f<sub>cd</sub>/f<sub>yd</sub> = M<sub>Ed</sub>/(z f<sub>yd</sub>)</b>.</li>
<li>Ductility: keep x/d small. If redistribution is used, x<sub>u</sub>/d is linked to δ by {{eq:7.16}}</li>
<li>If μ &gt; μ<sub>lim</sub> → compression steel or a deeper section.</li>
<li>Minimum reinforcement: the yield moment with A<sub>s,min</sub> must exceed the cracking moment:{{eq:12.1}}{{tab:12.1}}</li></ol>
<h2>Check of a given section</h2><p>Guess x, compute strains ε = ε<sub>cu</sub>(x − y)/x, stresses σ = E<sub>s</sub>ε ≤ f<sub>yd</sub>, iterate until ΣF = 0, then M<sub>Rd</sub> = ΣF·lever arms. The app does exactly this — drag M<sub>Ed</sub> or the bars and watch the neutral axis move.</p>
<div class="tip">Typical numbers to remember: μ<sub>lim</sub> (ξ=0.45) = 0.295; z ≈ 0.9d for ordinary beams; ω<sub>r</sub> = A<sub>s</sub>f<sub>yd</sub>/(b d f<sub>cd</sub>) is also used in Table 9.3 for deflection.</div>`
  });

  /* ================= T-beam bending ================= */
  EC.register({
    id: 't-beam', group: 'Beams', title: 'T-beam — effective width & bending',
    desc: 'Effective flange width b<sub>eff</sub> (7.2.3) and design of a flanged section for sagging moment.',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      { section: 'Geometry' },
      P.num('bw', 'Web width', 'b<sub>w</sub>', 'mm', 150, 800, 10, 300, { quiz: [250, 400] }),
      P.num('h', 'Total height', 'h', 'mm', 300, 1500, 10, 650, { quiz: [450, 900] }),
      P.num('hf', 'Flange (slab) thickness', 'h<sub>f</sub>', 'mm', 80, 400, 5, 180, { quiz: [150, 250] }),
      P.num('bi', 'Flange outstand each side (half clear span between webs)', 'b<sub>i</sub>', 'mm', 0, 4000, 50, 1700, { ref: '[[fig:7.3]]', quiz: [800, 2500] }),
      P.num('l0', 'Distance between zero moments', 'l<sub>0b</sub>', 'm', 1, 25, 0.1, 6.8, { ref: '[[fig:7.2]]', quiz: [4, 10] }),
      P.num('c', 'Cover to links', 'c<sub>nom</sub>', 'mm', 15, 75, 5, 30, { fixed: true }),
      P.bar('phiw', 'Link diameter', 10, 'φ<sub>w</sub>'),
      { section: 'Action & bars' },
      P.num('MEd', 'Design sagging moment', 'M<sub>Ed</sub>', 'kNm', 0, 4000, 10, 600, { quiz: [300, 1200], px: 4 }),
      P.bar('phi', 'Tension bars', 25),
      P.num('n', 'Number of bars', 'n', '', 1, 14, 1, 5, { quiz: [4, 6] })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const l0 = p.l0 * 1000;
      const beffi = Math.min(0.2 * p.bi + 0.1 * l0, 0.2 * l0, p.bi);
      const beff = Math.min(2 * beffi + p.bw, 2 * p.bi + p.bw);
      const d = p.h - p.c - p.phiw - p.phi / 2;
      const M = p.MEd * 1e6;
      const Mf = beff * p.hf * c.fcd * (d - p.hf / 2); // block depth = hf
      let As, x, case_;
      const steps = [
        { h: 'Effective width of each outstand', eq: '7.12', refs: '[[fig:7.3]]', html: `b<sub>eff,i</sub> = min{0.2b<sub>i</sub> + 0.1l<sub>0b</sub>; 0.2l<sub>0b</sub>; b<sub>i</sub>} = min{${f(0.2 * p.bi + 0.1 * l0, 0)}; ${f(0.2 * l0, 0)}; ${p.bi}} = <b>${f(beffi, 0)} mm</b>` },
        { h: 'Effective flange width', eq: '7.11', html: `b<sub>eff</sub> = Σb<sub>eff,i</sub> + b<sub>w</sub> = 2·${f(beffi, 0)} + ${p.bw} = <b>${f(beff, 0)} mm</b>` },
        { h: 'Flange capacity (block depth = h<sub>f</sub>)', html: `d = ${f(d, 1)} mm; M<sub>f</sub> = b<sub>eff</sub>·h<sub>f</sub>·f<sub>cd</sub>(d − h<sub>f</sub>/2) = <b>${f(Mf / 1e6, 1)} kNm</b>` }
      ];
      if (M <= Mf) {
        const r = EC.designRect(M, beff, d, 50, c, s, 0.617);
        As = r.As1; x = r.x; case_ = 'block inside flange';
        steps.push({ h: 'M<sub>Ed</sub> ≤ M<sub>f</sub> → neutral axis in flange: design as rectangle b<sub>eff</sub>×h', html: `μ = ${f(r.mu, 4)}, ω = ${f(r.omega, 4)}, x = ${f(r.x, 1)} mm (0.8x = ${f(0.8 * r.x, 1)} ≤ h<sub>f</sub>)<br>A<sub>s,req</sub> = M<sub>Ed</sub>/(z f<sub>yd</sub>) = <b>${f(As, 0)} mm²</b>` });
      } else {
        const Ff = (beff - p.bw) * p.hf * c.fcd, Mf2 = Ff * (d - p.hf / 2);
        const r = EC.designRect(M - Mf2, p.bw, d, 50, c, s, 0.617);
        As = Ff / s.fyd + r.As1; x = r.x; case_ = 'block in web';
        steps.push({ h: 'M<sub>Ed</sub> &gt; M<sub>f</sub> → split: overhangs + web', html: `Overhang force F<sub>f</sub> = (b<sub>eff</sub> − b<sub>w</sub>)h<sub>f</sub>f<sub>cd</sub> = ${f(Ff / 1000, 0)} kN, M<sub>f2</sub> = F<sub>f</sub>(d − h<sub>f</sub>/2) = ${f(Mf2 / 1e6, 1)} kNm<br>Web: M<sub>w</sub> = ${f((M - Mf2) / 1e6, 1)} kNm → μ<sub>w</sub> = ${f(r.mu, 4)}${r.doubly ? ' (&gt; μ<sub>lim</sub>! deepen the web)' : ''}, A<sub>s,w</sub> = ${f(r.As1, 0)} mm²<br>A<sub>s,req</sub> = F<sub>f</sub>/f<sub>yd</sub> + A<sub>s,w</sub> = <b>${f(As, 0)} mm²</b>` });
      }
      const Mcr = (() => { // uncracked T cracking moment
        const Af = beff * p.hf, Aw = p.bw * (p.h - p.hf), yt = (Af * p.hf / 2 + Aw * (p.hf + (p.h - p.hf) / 2)) / (Af + Aw);
        const I = beff * Math.pow(p.hf, 3) / 12 + Af * Math.pow(yt - p.hf / 2, 2) + p.bw * Math.pow(p.h - p.hf, 3) / 12 + Aw * Math.pow(p.hf + (p.h - p.hf) / 2 - yt, 2);
        return c.fctm * I / (p.h - yt);
      })();
      const AsMin = Mcr / (s.fyk * 0.9 * d);
      steps.push({ h: 'Minimum reinforcement', eq: '12.1', html: `M<sub>cr</sub> (uncracked T, f<sub>ctm</sub> at soffit) = ${f(Mcr / 1e6, 1)} kNm → A<sub>s,min</sub> ≈ M<sub>cr</sub>/(f<sub>yk</sub>·0.9d) = <b>${f(AsMin, 0)} mm²</b>` });
      const Asp = p.n * A(p.phi);
      const cap = EC.capacityBlock({ b: beff, bw: p.bw, hf: p.hf, h: p.h, layers: [{ y: d, As: Asp }] }, c, s);
      steps.push({ h: 'Resistance with provided bars', html: `${p.n}⌀${p.phi} = ${f(Asp, 0)} mm² → x = ${f(cap.x, 1)} mm, <b>M<sub>Rd</sub> = ${f(cap.M / 1e6, 1)} kNm</b>` });
      const sc = 1; // drawing in true proportion of b_eff but clamp
      const svg = EC.drawBending({ b: beff, bw: p.bw, hf: p.hf, h: p.h, x: cap.x, xsb: cap.xsb,
        layers: [{ y: d, n: p.n, phi: p.phi, w: p.bw, edge: p.c + p.phiw + p.phi / 2 }],
        strain: { top: c.ecu, bot: c.ecu * (cap.x - p.h) / cap.x, marks: [{ y: d, e: c.ecu * (cap.x - d) / cap.x }] },
        forces: { Fc: cap.Fc, yc: cap.yc, T: cap.layers.map(L => ({ y: L.y, F: L.F })) } });
      return {
        svg, steps,
        out: [
          { l: 'b<sub>eff,i</sub>', v: beffi, u: 'mm', dp: 0, q: 1 },
          { l: 'b<sub>eff</sub>', v: beff, u: 'mm', dp: 0, q: 1 },
          { l: 'M<sub>f</sub> (flange)', v: Mf / 1e6, u: 'kNm', dp: 1, q: 1 },
          { l: 'Case', v: case_ },
          { l: 'A<sub>s,req</sub>', v: Math.max(As, AsMin), u: 'mm²', dp: 0, q: 1, big: 1 },
          { l: 'M<sub>Rd</sub> (provided)', v: cap.M / 1e6, u: 'kNm', dp: 1, big: 1 }
        ],
        checks: [{ l: 'M<sub>Ed</sub> ≤ M<sub>Rd</sub>', u: p.MEd / (cap.M / 1e6) }, { l: 'A<sub>s,prov</sub> ≥ A<sub>s,min</sub>', u: AsMin / Asp }],
        notes: ['Flange-to-web shear (8.2.5) must also be verified: τ<sub>Ed</sub> = ΔF<sub>d</sub>/(h<sub>f</sub>Δx) with 1 ≤ cotθ<sub>f</sub> ≤ 3.0 in compression flanges — see [[eq:8.65]] and [[eq:8.69]].']
      };
    },
    learn: `<h2>Effective width (7.2.3)</h2><p>Shear lag makes the flange far from the web less effective. The code gives an effective width over which uniform stress may be assumed:</p>{{fig:7.2}}{{fig:7.3}}{{eq:7.11}}{{eq:7.12}}
<p>l<sub>0b</sub> is the distance between points of zero moment (Figure 7.2): ≈ 0.85L for end spans, 0.70L for interior spans, 0.15(L1+L2) over supports, 2L<sub>cant</sub> for cantilevers.</p>
<h2>Bending of a flanged section</h2><ol><li>Compute M<sub>f</sub> = b<sub>eff</sub>h<sub>f</sub>f<sub>cd</sub>(d − h<sub>f</sub>/2).</li><li>If M<sub>Ed</sub> ≤ M<sub>f</sub>: rectangle of width b<sub>eff</sub>.</li><li>Otherwise: overhangs carry F<sub>f</sub> = (b<sub>eff</sub> − b<sub>w</sub>)h<sub>f</sub>f<sub>cd</sub>; the web carries the rest as a rectangle b<sub>w</sub>.</li></ol>
<h2>Shear between web and flange (8.2.5)</h2>{{fig:8.13}}{{eq:8.65}}{{eq:8.69}}{{eq:8.70}}`
  });

  /* ================= Shear in beams ================= */
  EC.register({
    id: 'beam-shear', group: 'Beams', title: 'Beam — shear (8.2)',
    desc: 'Three-level check of the 2023 code: τ<sub>Ed</sub> ≤ τ<sub>Rdc,min</sub> → τ<sub>Rd,c</sub> (no links) → link design with variable θ.',
    params: [
      { section: 'Materials' }, P.cls(), P.fyk(),
      P.num('Dl', 'Max aggregate size (D<sub>lower</sub>)', 'D', 'mm', 8, 32, 1, 16, { ref: '[[eq:8.20]]', quiz: [16, 22] }),
      { section: 'Section' },
      P.num('bw', 'Web width', 'b<sub>w</sub>', 'mm', 150, 1000, 10, 300, { quiz: [200, 450] }),
      P.num('d', 'Effective depth', 'd', 'mm', 150, 1500, 5, 540, { quiz: [350, 800] }),
      P.bar('phil', 'Longitudinal tension bars', 20, 'φ<sub>l</sub>'),
      P.num('nl', 'Number of tension bars (anchored beyond section)', 'n<sub>l</sub>', '', 1, 12, 1, 4, { ref: '[[fig:8.7]]', quiz: [2, 6] }),
      { section: 'Actions' },
      P.num('VEd', 'Design shear', 'V<sub>Ed</sub>', 'kN', 0, 3000, 5, 280, { quiz: [80, 450], px: 4 }),
      P.num('MEd', 'Concurrent moment (for a<sub>cs</sub>)', 'M<sub>Ed</sub>', 'kNm', 0, 3000, 5, 0, { ref: '[[eq:8.30]]', help: '0 = ignore the refinement (a<sub>cs</sub> = 4d → d used)', quiz: [0, 0] }),
      P.num('NEd', 'Axial force (+ tension, − compression)', 'N<sub>Ed</sub>', 'kN', -2000, 1000, 10, 0, { ref: '[[eq:8.31]]', quiz: [0, 0] }),
      { section: 'Shear reinforcement' },
      P.num('cot', 'Strut inclination', 'cotθ', '', 1.0, 3.0, 0.05, 2.5, { ref: '[[eq:8.41]]', quiz: [1.5, 2.5] }),
      { k: 'cotmin', type: 'select', label: 'cotθ<sub>min</sub> (8.2.3(4))', options: [{ v: 2.5, t: '2.5 normal' }, { v: 3.0, t: '3.0 σ<sub>c</sub> ≥ 3 MPa' }, { v: 2.0, t: '2.0 class A links' }], v: 2.5, quiz: false },
      P.bar('phiw', 'Link diameter', 8, 'φ<sub>w</sub>'),
      P.num('legs', 'Number of legs', 'n<sub>w</sub>', '', 2, 6, 1, 2, { quiz: [2, 2] }),
      P.num('s', 'Link spacing', 's', 'mm', 50, 450, 5, 200, { quiz: [100, 300] })
    ],
    compute(p) {
      const { c, s } = EC.mats(p);
      const fywd = s.fyd, ddg = EC.ddg(p.Dl, c.fck);
      const z = 0.9 * p.d;
      const V = Math.max(1e-6, p.VEd * 1e3);
      const tEd = V / (p.bw * z);
      const tMin = EC.tauRdcMin(c.fck, s.fyd, ddg, p.d);
      const Asl = p.nl * A(p.phil), rho = Asl / (p.bw * p.d);
      const acs = p.MEd > 0 ? Math.max(p.MEd * 1e6 / V, p.d) : 4 * p.d;
      const av = acs < 4 * p.d ? Math.sqrt(acs / 4 * p.d) : p.d;
      const kvp = p.NEd !== 0 ? Math.max(0.1, 1 + (p.NEd * 1e3) / V * p.d / (3 * acs)) : 1;
      const deff = av * kvp;
      const tRc0 = EC.tauRdc(rho, c.fck, ddg, deff);
      const tRc = Math.max(tRc0, tMin);
      const nu = 0.5;
      const cot = Math.min(p.cot, p.cotmin), tan = 1 / cot;
      const tRmax = nu * c.fcd / (cot + tan);
      const rhoReq = tEd > tRc ? tEd / (fywd * cot) : 0;
      const rhoMin = 0.08 * Math.sqrt(c.fck) / s.fyk;
      const Asw = p.legs * A(p.phiw);
      const rhoProv = Asw / (p.bw * p.s);
      const tRsy = rhoProv * fywd * cot;
      const tRd = Math.min(tRsy, tRmax);
      const sReq = rhoReq > 0 ? Asw / (p.bw * Math.max(rhoReq, rhoMin)) : Asw / (p.bw * rhoMin);
      const slmax = 0.75 * p.d, strmax = Math.min(0.75 * p.d, 600);
      const NVd = V * cot;
      const needLinks = tEd > tRc;
      const cotOpt = Math.sqrt(Math.max(0, nu * c.fcd / (rhoProv * fywd) - 1));
      const steps = [
        { h: 'Shear stress', eq: '8.18', html: `z = 0.9d = ${f(z, 0)} mm; τ<sub>Ed</sub> = V<sub>Ed</sub>/(b<sub>w</sub>z) = ${f(p.VEd, 0)}·10³/(${p.bw}·${f(z, 0)}) = <b>${f(tEd, 3)} MPa</b>` },
        { h: 'Level 1 — minimum resistance', eq: '8.20', html: `d<sub>dg</sub> = 16 + D<sub>lower</sub> ≤ 40 = ${f(ddg, 0)} mm<br>τ<sub>Rdc,min</sub> = (11/γ<sub>V</sub>)√(f<sub>ck</sub>/f<sub>yd</sub> · d<sub>dg</sub>/d) = (11/1.4)√(${c.fck}/${f(s.fyd, 0)}·${f(ddg, 0)}/${p.d}) = <b>${f(tMin, 3)} MPa</b> → ${tEd <= tMin ? 'τ<sub>Ed</sub> ≤ τ<sub>Rdc,min</sub>: <b>no further check needed</b>' : 'exceeded → detailed check'}` },
        { h: 'Level 2 — resistance without shear reinforcement', eq: ['8.27', '8.28'], html: `ρ<sub>l</sub> = A<sub>sl</sub>/(b<sub>w</sub>d) = ${f(Asl, 0)}/(${p.bw}·${p.d}) = ${f(rho * 100, 3)}%` +
          (acs < 4 * p.d ? `<br>a<sub>cs</sub> = |M<sub>Ed</sub>/V<sub>Ed</sub>| = ${f(acs, 0)} mm &lt; 4d → a<sub>v</sub> = √(a<sub>cs</sub>/4 · d) = <b>${f(av, 0)} mm</b> replaces d ${EC.eq('8.29')}` : '') +
          (kvp !== 1 ? `<br>k<sub>vp</sub> = 1 + N<sub>Ed</sub>/|V<sub>Ed</sub>| · d/(3a<sub>cs</sub>) = <b>${f(kvp, 3)}</b> ${EC.eq('8.31')}` : '') +
          `<br>τ<sub>Rd,c</sub> = (0.66/γ<sub>V</sub>)(100ρ<sub>l</sub>f<sub>ck</sub>d<sub>dg</sub>/d)<sup>1/3</sup> = (0.66/1.4)(100·${f(rho, 5)}·${c.fck}·${f(ddg, 0)}/${f(deff, 0)})<sup>1/3</sup> = ${f(tRc0, 3)} ≥ τ<sub>Rdc,min</sub> → <b>${f(tRc, 3)} MPa</b><br>V<sub>Rd,c</sub> = τ<sub>Rd,c</sub>·b<sub>w</sub>·z = <b>${f(tRc * p.bw * z / 1000, 1)} kN</b>` }
      ];
      if (needLinks) {
        steps.push({ h: 'Level 3 — required shear reinforcement', eq: ['8.42', '8.43'], html: `cotθ = ${f(cot, 2)} (1 ≤ cotθ ≤ cotθ<sub>min</sub> = ${p.cotmin})<br>ρ<sub>w,req</sub> = τ<sub>Ed</sub>/(f<sub>ywd</sub>cotθ) = ${f(tEd, 3)}/(${f(fywd, 0)}·${f(cot, 2)}) = <b>${f(rhoReq * 100, 4)}%</b><br>(A<sub>sw</sub>/s)<sub>req</sub> = ρ<sub>w</sub>b<sub>w</sub> = <b>${f(Math.max(rhoReq, rhoMin) * p.bw, 3)} mm²/mm</b> → with ${p.legs}⌀${p.phiw}: s ≤ <b>${f(sReq, 0)} mm</b>` });
        steps.push({ h: 'Compression field (strut) check, ν = 0.5', eq: ['8.44'], html: `σ<sub>cd</sub> = τ<sub>Ed</sub>(cotθ + tanθ) = ${f(tEd * (cot + tan), 2)} MPa ≤ νf<sub>cd</sub> = ${f(nu * c.fcd, 2)} MPa → τ<sub>Rd,max</sub> = νf<sub>cd</sub>/(cotθ + tanθ) = <b>${f(tRmax, 3)} MPa</b>` });
      }
      steps.push({ h: 'Provided links', eq: ['8.42'], html: `${p.legs}⌀${p.phiw} @ ${p.s}: ρ<sub>w</sub> = ${f(Asw, 0)}/(${p.bw}·${p.s}) = ${f(rhoProv * 100, 4)}% → τ<sub>Rd,sy</sub> = ρ<sub>w</sub>f<sub>ywd</sub>cotθ = ${f(tRsy, 3)} MPa; τ<sub>Rd</sub> = min(τ<sub>Rd,sy</sub>; τ<sub>Rd,max</sub>) = <b>${f(tRd, 3)} MPa</b> → V<sub>Rd</sub> = ${f(tRd * p.bw * z / 1000, 0)} kN<br>Optimum angle for these links: cotθ = √(νf<sub>cd</sub>/(ρ<sub>w</sub>f<sub>ywd</sub>) − 1) = ${f(cotOpt, 2)} (limited to [1; ${p.cotmin}])` });
      steps.push({ h: 'Minimum links & spacing', eq: '12.4', refs: '[[tab:12.1]]', html: `ρ<sub>w,min</sub> = 0.08√f<sub>ck</sub>/f<sub>yk</sub> = ${f(rhoMin * 100, 4)}%; s<sub>l,max</sub> = 0.75d(1 + cotα) = ${f(slmax, 0)} mm; s<sub>tr,max</sub> = 0.75d ≤ 600 = ${f(strmax, 0)} mm` });
      steps.push({ h: 'Additional longitudinal tension from shear', eq: ['8.50', '8.51'], html: `N<sub>Vd</sub> = |V<sub>Ed</sub>|cotθ = ${f(NVd / 1000, 0)} kN → chord force F<sub>td</sub> = M<sub>Ed</sub>/z + N<sub>Vd</sub>/2 (+N<sub>Ed</sub>/2): <b>+${f(NVd / 2000, 0)} kN</b> in the tension chord (equivalently shift the M diagram by a<sub>l</sub> = z(cotθ − cotα)/2 = ${f(z * cot / 2, 0)} mm ${EC.eq('12.5')})` });

      // drawing: elevation with struts and links + stress bars
      const S = EC.svg; let g = '';
      const L = 520, H0 = 150, ox = 30, oy = 20, hh = 110;
      g += `<rect class="conc" x="${ox}" y="${oy}" width="${L}" height="${hh}"/>`;
      const scl = hh / (p.d / 0.92);
      const sp = p.s * scl;
      for (let x = ox + 15; x < ox + L - 5; x += Math.max(sp, 6)) g += `<line class="link" x1="${x}" y1="${oy + 8}" x2="${x}" y2="${oy + hh - 8}"/>`;
      const dx = hh * 0.8 * cot;
      for (let x = ox - dx; x < ox + L; x += 34) { const x1 = Math.max(ox, x), y1 = oy + hh - 12 - (x1 - x) / cot; const x2 = Math.min(ox + L, x + dx), y2 = oy + hh - 12 - (x2 - x) / cot; if (x2 > x1) g += `<line class="strut" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
      g += `<line class="rbl" x1="${ox}" y1="${oy + hh - 10}" x2="${ox + L}" y2="${oy + hh - 10}"/>`;
      g += S.t(ox, oy + hh + 18, `θ = ${f(Math.atan(1 / cot) * 180 / Math.PI, 1)}°   links ${p.legs}⌀${p.phiw}@${p.s}`, 'class="sm"');
      // bars chart
      const items = [['τ<sub>Ed</sub>', tEd, 'e'], ['τ<sub>Rdc,min</sub>', tMin, 'c'], ['τ<sub>Rd,c</sub>', tRc, 'c'], ['τ<sub>Rd,sy</sub>', tRsy, 's'], ['τ<sub>Rd,max</sub>', tRmax, 'm']];
      const mx = Math.max(...items.map(i => i[1])) * 1.1, by = oy + hh + 34;
      items.forEach((it, i) => { const w = it[1] / mx * 380; g += `<rect class="hb ${it[2]}" x="${ox + 90}" y="${by + i * 22}" width="${w}" height="15"/>` + S.t(ox + 84, by + i * 22 + 12, it[0], 'text-anchor="end" class="sm"') + S.t(ox + 96 + w, by + i * 22 + 12, f(it[1], 2) + ' MPa', 'class="sm"'); });
      g += `<line class="vl" x1="${ox + 90 + tEd / mx * 380}" y1="${by - 4}" x2="${ox + 90 + tEd / mx * 380}" y2="${by + 112}"/>`;
      return {
        svg: S.wrap(600, by + 120, g), steps,
        out: [
          { l: 'τ<sub>Ed</sub>', v: tEd, u: 'MPa', dp: 3, q: 1 },
          { l: 'τ<sub>Rdc,min</sub>', v: tMin, u: 'MPa', dp: 3, q: 1 },
          { l: 'τ<sub>Rd,c</sub>', v: tRc, u: 'MPa', dp: 3, q: 1 },
          { l: 'V<sub>Rd,c</sub>', v: tRc * p.bw * z / 1000, u: 'kN', dp: 1 },
          { l: 'Links needed?', v: needLinks ? 'yes — design' : 'no (min. links in beams)' },
          { l: 'ρ<sub>w,req</sub>', v: Math.max(rhoReq, needLinks ? rhoMin : 0) * 100, u: '%', dp: 4, q: 1 },
          { l: 's<sub>max</sub> for chosen links', v: Math.min(sReq, slmax), u: 'mm', dp: 0, q: 1, big: 1, tol: 0.05 },
          { l: 'V<sub>Rd</sub> (provided)', v: (needLinks ? tRd : Math.max(tRc, tRd)) * p.bw * z / 1000, u: 'kN', dp: 0, big: 1 }
        ],
        checks: [
          { l: 'τ<sub>Ed</sub> ≤ τ<sub>Rd,c</sub> (no links needed)', u: tEd / tRc, ok: true, txt: tEd <= tRc ? 'η = ' + f(tEd / tRc, 2) : 'links required' },
          { l: 'Links: τ<sub>Ed</sub> ≤ τ<sub>Rd,sy</sub>', u: needLinks ? tEd / tRsy : 0 },
          { l: 'Strut: τ<sub>Ed</sub> ≤ τ<sub>Rd,max</sub>', u: tEd / tRmax },
          { l: 'ρ<sub>w</sub> ≥ ρ<sub>w,min</sub>', u: rhoMin / rhoProv, ref: '[[eq:12.4]]' },
          { l: 's ≤ s<sub>l,max</sub> = 0.75d', u: p.s / slmax },
          { l: 'cotθ within limits', ok: p.cot <= p.cotmin, txt: p.cot > p.cotmin ? 'capped at ' + p.cotmin : 'ok' }
        ],
        notes: [ (p.d > 500 ? 'd &gt; 500 mm: in statically determinate linear members minimum shear reinforcement is mandatory (8.2.1(2)). ' : '') + 'Sections closer than d to the support face need no detailed check (8.2.2(1), [[fig:8.6]]).']
      };
    },
    learn: `<h2>The 2023 shear philosophy</h2><p>Shear is now checked in <b>stresses</b>, τ = V/(b<sub>w</sub>z), with z = 0.9d, in three levels (8.2.1(1)):</p>
<ol><li><b>τ<sub>Ed</sub> ≤ τ<sub>Rdc,min</sub></b> → nothing more to check.{{eq:8.18}}{{eq:8.20}}</li>
<li><b>τ<sub>Ed</sub> ≤ τ<sub>Rd,c</sub></b> → no calculated shear reinforcement. The new formula (critical shear crack theory) uses d<sub>dg</sub> = 16 + D<sub>lower</sub> (≤ 40) for crack roughness:{{eq:8.27}}{{eq:8.28}}{{fig:8.7}}
<p>Refinements: shear slenderness a<sub>cs</sub> = |M/V| ≥ d; if a<sub>cs</sub> &lt; 4d use a<sub>v</sub>; axial force through k<sub>vp</sub>:</p>{{eq:8.29}}{{eq:8.30}}{{eq:8.31}}</li>
<li><b>Otherwise design links</b> — variable-angle truss with 1 ≤ cotθ ≤ cotθ<sub>min</sub> (2.5 normally):{{fig:8.9}}{{eq:8.41}}{{eq:8.42}}{{eq:8.43}}{{eq:8.44}}
<p>With ν = 0.5 (8.2.3(6)). For maximum resistance choose cotθ = √(νf<sub>cd</sub>/(ρ<sub>w</sub>f<sub>ywd</sub>) − 1).</p></li></ol>
<h2>Longitudinal force from shear</h2>{{eq:8.50}}{{eq:8.51}}{{eq:12.5}}
<h2>Detailing</h2>{{eq:12.4}}{{tab:12.1}}
<div class="tip">Exam-style shortcut: V<sub>Rd,s</sub> = (A<sub>sw</sub>/s)·z·f<sub>ywd</sub>·cotθ — the same as τ<sub>Rd,sy</sub>·b<sub>w</sub>z. With cotθ = 2.5, z = 0.9d.</div>`
  });
})(window.EC);
