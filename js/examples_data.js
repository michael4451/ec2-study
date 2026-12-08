/* Worked examples catalogue + step-by-step trainers.
   Book A: "EC2 Worked Examples" (rev A 2017, EN 1992-1-1:2004) — 126 pages.
   Book B: JRC report EUR 26566 "Eurocode 2: Background & applications — Design of concrete buildings, worked examples" (2014, EN 1992-1-1:2004) — 186 pages.
   Page numbers below are PDF page numbers (book B printed page = PDF page − 12). */
(function (EC) {
  'use strict';
  const A = (s, v, u, tol) => ({ s, v, u: u || '', tol });

  EC.BOOKS = {
    A: { key: 'A', title: 'EC2 Worked Examples', sub: 'European Concrete Platform / JRC, rev A 2017 · EN 1992-1-1:2004', pages: 126, off: 0 },
    B: { key: 'B', title: 'Design of Concrete Buildings — Worked Examples', sub: 'JRC report EUR 26566 EN (2014) · one 6-storey building designed to EN 1992-1-1:2004', pages: 186, off: 12 }
  };

  /* tags: actions, durability, beam, slab, column, wall, foundation, shear, torsion, stm, sls, detailing, prestress, analysis, geotech, fire, lwac */
  const X = [];
  const ex = o => X.push(o);

  /* ============================ BOOK A ============================ */
  ex({ id: 'A-2.1', book: 'A', sec: '2 · Basis of design', n: '2.1', title: 'ULS combinations of actions — continuous beam', p: [13, 13], tags: ['actions', 'beam'], clause: 'EN 1990 / EC2 2.4' });
  ex({ id: 'A-2.2', book: 'A', sec: '2 · Basis of design', n: '2.2', title: 'ULS combinations of actions — canopy', p: [14, 15], tags: ['actions'], clause: 'EC2 2.4' });
  ex({ id: 'A-2.3', book: 'A', sec: '2 · Basis of design', n: '2.3', title: 'ULS combinations — residential framed building', p: [16, 18], tags: ['actions'], clause: 'EN 1990 (6.10)',
    given: 'Variable actions: imposed load Q<sub>k,es</sub> (ψ<sub>0</sub> = 0.7), snow Q<sub>k,n</sub> (ψ<sub>0</sub> = 0.5), wind F<sub>k,w</sub> (ψ<sub>0</sub> = 0.6). Set B: γ<sub>G</sub> = 1.35 (unfav.) / 1.0 (fav.), γ<sub>Q</sub> = 1.5. Set C: γ<sub>G</sub> = 1.0, γ<sub>Q</sub> = 1.3.',
    steps: [
      { t: 'Wind leading, vertical loads unfavourable (Set B)', q: 'Write 1.35G<sub>k</sub> + 1.5F<sub>k,w</sub> + <i>a</i>·Q<sub>k,n</sub> + <i>b</i>·Q<sub>k,es</sub>. Find the coefficients a and b.', a: [A('a (snow)', 0.75), A('b (imposed)', 1.05)], w: '1.5·(F<sub>k,w</sub> + 0.5Q<sub>k,n</sub> + 0.7Q<sub>k,es</sub>) → a = 1.5·0.5 = 0.75, b = 1.5·0.7 = 1.05', p: 16 },
      { t: 'Snow leading (Set B)', q: '1.35G<sub>k</sub> + 1.5Q<sub>k,n</sub> + <i>a</i>·Q<sub>k,es</sub> + <i>b</i>·F<sub>k,w</sub>', a: [A('a (imposed)', 1.05), A('b (wind)', 0.9)], w: '1.5·0.7 = 1.05 ; 1.5·0.6 = 0.90', p: 16 },
      { t: 'Imposed load leading (Set B)', q: '1.35G<sub>k</sub> + 1.5Q<sub>k,es</sub> + <i>a</i>·Q<sub>k,n</sub> + <i>b</i>·F<sub>k,w</sub>', a: [A('a (snow)', 0.75), A('b (wind)', 0.9)], w: '1.5·0.5 = 0.75 ; 1.5·0.6 = 0.90', p: 16 },
      { t: 'Foundations — Approach 1, Set C, wind leading (unfavourable)', q: '1.0G<sub>k</sub> + 1.3F<sub>k,w</sub> + <i>a</i>·Q<sub>k,n</sub> + <i>b</i>·Q<sub>k,es</sub>', a: [A('a', 0.65), A('b', 0.91)], w: '1.3·0.5 = 0.65 ; 1.3·0.7 = 0.91', p: 17 }
    ],
    v23: 'Combination rules come from EN 1990, not EN 1992. The second-generation EN 1990:2023 keeps the (6.10)/(6.10a,b) structure but uses slightly different notation (γ<sub>G</sub>, γ<sub>Q</sub>, ψ) — check your National Annex.' });
  ex({ id: 'A-2.4', book: 'A', sec: '2 · Basis of design', n: '2.4', title: 'ULS combinations — RC retaining wall (EQU, STR/GEO)', p: [19, 22], tags: ['actions', 'wall', 'geotech'], clause: 'EC2 2.4' });
  ex({ id: 'A-2.5', book: 'A', sec: '2 · Basis of design', n: '2.5', title: 'Retaining wall — sliding, overturning, ground pressure', p: [23, 26], tags: ['actions', 'wall', 'foundation', 'geotech'], clause: 'EC2 2.4',
    given: 'Wall stem 0.30 × 2.50 m, footing 0.50 × 2.50 m (B = 2.50 m), soil above the heel 2.50 × 1.70 m, γ<sub>soil</sub> = 18 kN/m³, concrete 25 kN/m³. Horizontal thrusts S<sub>k,ground</sub> = 26.73 kN/m (retained height 3.00 m, triangular), S<sub>k,surch</sub> = 9.90 kN/m (uniform). Friction coefficient 0.57. EQU factors: 1.1 (unfav. G), 0.9 (fav. G), 1.5 (Q).',
    steps: [
      { t: 'Characteristic weights', q: 'Compute the self-weights per metre run.', a: [A('P<sub>k,wall</sub>', 18.75, 'kN/m'), A('P<sub>k,foot</sub>', 31.25, 'kN/m'), A('G<sub>k,ground</sub>', 76.5, 'kN/m')], w: '0.30·2.50·25 = 18.75 ; 0.50·2.50·25 = 31.25 ; 18·2.50·1.70 = 76.5', p: 23 },
      { t: 'Sliding — destabilising force', q: 'Apply γ = 1.1 to the soil thrust and 1.5 to the surcharge thrust.', a: [A('S<sub>ground</sub>', 29.40, 'kN/m'), A('S<sub>sur</sub>', 14.85, 'kN/m'), A('F<sub>slide</sub>', 44.25, 'kN/m')], w: '1.1·26.73 = 29.40 ; 1.5·9.90 = 14.85 ; sum 44.25', p: 23 },
      { t: 'Sliding — resisting force and safety', q: 'Friction 0.57 on the favourable weights (γ = 0.9).', a: [A('F<sub>stab</sub>', 64.89, 'kN/m'), A('FS = F<sub>stab</sub>/F<sub>slide</sub>', 1.466)], w: '0.9·0.57·(18.75 + 31.25 + 76.5) = 9.62 + 16.03 + 39.24 = 64.89 ; 64.89/44.25 = 1.466', p: 23 },
      { t: 'Overturning moment about the toe', q: 'Soil thrust acts at H/3 = 1.00 m, surcharge thrust at H/2 = 1.50 m.', a: [A('M<sub>S,ground</sub>', 29.40, 'kNm/m'), A('M<sub>S,surch</sub>', 22.28, 'kNm/m'), A('M<sub>rib</sub>', 51.68, 'kNm/m')], w: '1.1·26.73·3.00/3 = 29.40 ; 1.5·9.90·1.50 = 22.28 ; total 51.68', p: 24 },
      { t: 'Stabilising moment and safety', q: 'Lever arms from the toe: stem 0.65 m, footing 1.25 m, soil 1.65 m (γ = 0.9).', a: [A('M<sub>stab</sub>', 159.73, 'kNm/m'), A('FS', 3.09)], w: '0.9·(18.75·0.65 + 31.25·1.25 + 76.5·1.65) = 10.97 + 35.16 + 113.60 = 159.73 ; 159.73/51.68 = 3.09', p: 24 },
      { t: 'Ground pressure — 1st STR/GEO combination', q: 'Moments about the footing centre: soil thrust ×1.35 (36.08), surcharge ×1.5 (22.28), stem 18.75·0.60, soil −76.5·0.40. Vertical loads ×1.0.', a: [A('M<sub>tot</sub>', 39.01, 'kNm/m'), A('P<sub>tot</sub>', 126.5, 'kN/m'), A('e', 0.31, 'm', 0.04), A('σ<sub>max</sub>', 88.05, 'kN/m²')], w: '36.08 + 22.28 + 11.25 − 30.60 = 39.01 ; P = 18.75 + 31.25 + 76.5 = 126.5 ; e = 0.31 m &lt; B/6 = 0.417 ; σ = 126.5/2.5 + 6·39.01/2.5² = 88.05 kN/m²', p: 25 }
    ] });

  ex({ id: 'A-4.1', book: 'A', sec: '4 · Durability', n: '4.1', title: 'Concrete cover — beam in XC1', p: [27, 28], tags: ['durability', 'beam'], clause: 'EC2 4.4', calc: 'cover', preset: { xc: 'XC1', xs: 'none', phi: 20, dup: 0, dev: 10, life: 50 },
    given: 'Exposure XC1, C25/30, bottom bars 5⌀20, stirrups ⌀8, d<sub>g</sub> = 20 mm, 50 years, normal quality control → structural class S4, Δc<sub>dev</sub> = 10 mm.',
    steps: [
      { t: 'Durability minimum cover', q: 'Table 4.4N, S4, XC1:', a: [A('c<sub>min,dur</sub>', 15, 'mm')], w: 'c<sub>min,dur</sub> = 15 mm', p: 27 },
      { t: 'Cover to the stirrups', q: 'c<sub>min</sub> = max(c<sub>min,b</sub>; c<sub>min,dur</sub>; 10 mm), c<sub>nom</sub> = c<sub>min</sub> + Δc<sub>dev</sub>', a: [A('c<sub>min</sub> (links)', 15, 'mm'), A('c<sub>nom</sub> (links)', 25, 'mm')], w: 'max(8; 15; 10) = 15 → 15 + 10 = 25 mm', p: 27 },
      { t: 'Cover to the main bars', q: 'Same procedure with c<sub>min,b</sub> = ⌀20.', a: [A('c<sub>min</sub> (bars)', 20, 'mm'), A('c<sub>nom</sub> (bars)', 30, 'mm')], w: 'max(20; 15; 10) = 20 → 20 + 10 = 30 mm', p: 28 },
      { t: 'Which governs?', q: 'Links outside the bars: cover to the main bars = c<sub>nom,links</sub> + ⌀<sub>w</sub>.', a: [A('actual cover to bars', 33, 'mm')], w: '25 + 8 = 33 mm &gt; 30 mm → the link cover governs', p: 28 }
    ],
    v23: 'EN 1992-1-1:2023 replaces structural classes S1–S6 with <b>Exposure Resistance Classes</b> (ERC, Tables 6.3/6.4). c<sub>min,dur</sub> now depends on the ERC of the concrete and the design service life; the c<sub>min,b</sub> and Δc<sub>dev</sub> logic is unchanged.' });
  ex({ id: 'A-4.2', book: 'A', sec: '4 · Durability', n: '4.2', title: 'Concrete cover — beam near the coast (XS1)', p: [29, 29], tags: ['durability', 'beam'], clause: 'EC2 4.4', calc: 'cover', preset: { xc: 'XC3', xs: 'XS1', phi: 20, dev: 10, life: 50 },
    given: 'Outside a residential building close to the coast: XS1. Bars 5⌀20, stirrups ⌀8, S4, Δc<sub>dev</sub> = 10 mm.',
    steps: [
      { t: 'Minimum strength class', q: 'Table E.1N gives the indicative class for XS1 — the C25/30 initially assumed must be raised. Enter fck of the required class.', a: [A('f<sub>ck</sub>', 30, 'MPa')], w: 'XS1 → C30/37', p: 29 },
      { t: 'Cover', q: 'c<sub>min,dur</sub> (S4, XS1) and the resulting nominal covers.', a: [A('c<sub>min,dur</sub>', 35, 'mm'), A('c<sub>nom</sub> links', 45, 'mm'), A('cover to bars', 53, 'mm')], w: '35 + 10 = 45 mm for links (and for bars); bars then sit at 45 + 8 = 53 mm', p: 29 }
    ] });
  ex({ id: 'A-4.3', book: 'A', sec: '4 · Durability', n: '4.3', title: 'Concrete cover — precast prestressed TT element', p: [30, 32], tags: ['durability', 'prestress'], clause: 'EC2 4.4',
    given: 'XS1, C45/55, special quality control (Δc<sub>dev</sub> = 5 mm), bars ⌀12, links ⌀8, strands ⌀0.5" (12.5 mm).',
    steps: [
      { t: 'Structural class', q: 'Start at S4; Table 4.3N: −1 for strength ≥ C40/50 (XS1), −1 for special quality control.', a: [A('structural class S', 2)], w: 'S4 − 1 − 1 = S2', p: 30 },
      { t: 'Cover to links and bars', q: 'Table 4.4N (S2, XS1).', a: [A('c<sub>min,dur</sub>', 25, 'mm'), A('c<sub>nom</sub> links', 30, 'mm'), A('cover to bars', 38, 'mm')], w: 'max(8; 25; 10) + 5 = 30 mm ; bars 30 + 8 = 38 mm', p: 31 },
      { t: 'Cover to the strands', q: 'Pre-tensioned: c<sub>min,b</sub> = 1.5⌀; Table 4.5N for prestressing steel.', a: [A('c<sub>min,b</sub>', 18.8, 'mm'), A('c<sub>min,dur</sub>', 35, 'mm'), A('c<sub>nom</sub>', 40, 'mm')], w: '1.5·12.5 = 18.8 ; Table 4.5N → 35 ; 35 + 5 = 40 mm', p: 32 }
    ] });

  ex({ id: 'A-6.1', book: 'A', sec: '6 · Ultimate limit states', n: '6.1', title: 'N–M resistance of a rectangular section (C30/37)', p: [33, 34], tags: ['column', 'beam'], clause: 'EC2 6.1', calc: 'column', preset: { cls: 'C30/37', fyk: 450, b: 500, h: 1000, phi: 32, nb: 6, NEd: 5000, M02: 2000, M01: 2000, l: 3 },
    given: 'b = 500, h = 1000, d′ = 50, d = 950 mm; f<sub>yd</sub> = 391 MPa, f<sub>cd</sub> = 17 MPa; A<sub>s1</sub> = A<sub>s2</sub> = 5000 mm². Rectangular block 0.8x.',
    steps: [
      { t: 'Characteristic points of the interaction diagram', q: 'N<sub>Rd1</sub> for x<sub>1</sub> = 113.5 mm and N<sub>Rd2</sub> for x<sub>2</sub> = 608 mm (concrete only: 0.8·b·x·f<sub>cd</sub>).', a: [A('N<sub>Rd1</sub>', 772, 'kN'), A('N<sub>Rd2</sub>', 4134, 'kN')], w: '0.8·500·113.5·17·10⁻³ = 772 ; 0.8·500·608·17·10⁻³ = 4134 kN', p: 33 },
      { t: 'x = d and full compression', q: 'N<sub>Rd3</sub> (x = d, compression steel yielding) and N<sub>Rd4</sub> (whole section, both layers).', a: [A('N<sub>Rd3</sub>', 8415, 'kN'), A('N<sub>Rd4</sub>', 12410, 'kN')], w: '0.8·500·950·17 + 5000·391 = 6460 + 1955 = 8415 ; 500·1000·17 + 10000·391 = 8500 + 3910 = 12410 kN', p: 33 },
      { t: 'N<sub>Ed</sub> = 5000 kN — neutral axis', q: 'Equilibrium gives x² + 66.91x − 488970 = 0. Solve it.', a: [A('x', 666, 'mm')], w: 'x = −33.46 + √(33.46² + 488970) = 666 mm', p: 34 },
      { t: 'Tension steel stress and moment resistance', q: 'σ<sub>s</sub> = 0.0035·E<sub>s</sub>·(d − x)/x, then M<sub>Rd</sub> about the centroid.', a: [A('σ<sub>s</sub>', 297, 'MPa', 0.03), A('M<sub>Rd</sub>', 2606, 'kNm'), A('e = M/N', 0.52, 'm')], w: '0.0035·200000·(950 − 666)/666 = 297 MPa ; M<sub>Rd</sub> = 5000·391·450 + 5000·297·450 + 0.8·666·500·17·(500 − 0.4·666) = 2606 kNm', p: 34 }
    ],
    v23: 'Same plane-section method (EN 1992-1-1:2023, 8.1). Note f<sub>cd</sub> = η<sub>cc</sub>k<sub>tc</sub>f<sub>ck</sub>/γ<sub>C</sub>: for C30/37 with k<sub>tc</sub> = 1 it is 20 MPa, not 17 (α<sub>cc</sub> = 0.85 is gone) — the 2023 diagram is noticeably larger.' });
  ex({ id: 'A-6.2', book: 'A', sec: '6 · Ultimate limit states', n: '6.2', title: 'N–M resistance — high-strength concrete C90/105', p: [35, 35], tags: ['column'], clause: 'EC2 6.1', calc: 'column', preset: { cls: 'C90/105', fyk: 450, b: 500, h: 1000, phi: 32, nb: 6, NEd: 5000, M02: 2000, M01: 2000, l: 3 } });
  ex({ id: 'A-6.3', book: 'A', sec: '6 · Ultimate limit states', n: '6.3', title: 'V<sub>Rd,c</sub> of a prestressed beam without links', p: [36, 36], tags: ['shear', 'prestress', 'beam'], clause: 'EC2 6.2.2',
    given: 'b<sub>w</sub> = 100, h = 200, d = 175 mm, C40, σ<sub>cp</sub> = 5.0 MPa, no reinforcement. f<sub>ctk,0.05</sub> = 2.5 MPa.',
    steps: [
      { t: 'Design tensile strength', q: 'f<sub>ctd</sub> = α<sub>ct</sub>f<sub>ctk,0.05</sub>/γ<sub>C</sub>', a: [A('f<sub>ctd</sub>', 1.66, 'MPa', 0.03)], w: '2.5/1.5 = 1.66 MPa', p: 36 },
      { t: 'Cracked in bending (6.2.a, lower bound)', q: 'V<sub>Rd,c</sub> = (v<sub>min</sub> + k<sub>1</sub>σ<sub>cp</sub>)b<sub>w</sub>d with v<sub>min</sub> = 0.626, k<sub>1</sub> = 0.15', a: [A('V<sub>Rd,c</sub>', 24.08, 'kN')], w: '(0.626 + 0.15·5.0)·100·175 = 24.08 kN', p: 36 },
      { t: 'Uncracked in bending (6.4)', q: 'V<sub>Rd,c</sub> = (I·b<sub>w</sub>/S)·√(f<sub>ctd</sub>² + α<sub>l</sub>σ<sub>cp</sub>f<sub>ctd</sub>) with α<sub>l</sub> = 1', a: [A('I', 66.67e6, 'mm⁴'), A('S', 500e3, 'mm³'), A('V<sub>Rd,c</sub>', 44.33, 'kN')], w: 'I = 100·200³/12 ; S = 100·100·50 ; 13333·√(1.66² + 1.66·5) = 44.33 kN', p: 36 }
    ] });
  ex({ id: 'A-6.4', book: 'A', sec: '6 · Ultimate limit states', n: '6.4', title: 'Shear resistance with vertical links (θ from V<sub>Rd,s</sub> = V<sub>Rd,max</sub>)', p: [37, 38], tags: ['shear', 'beam'], clause: 'EC2 6.2.3', calc: 'beam-shear', preset: { cls: 'C30/37', fyk: 450, bw: 200, d: 750, VEd: 600, phiw: 12, legs: 2, s: 170 },
    given: 'Part 1: b<sub>w</sub> = 150, d = 550, z = 500 mm, links ⌀12 two legs (A<sub>sw</sub> = 226 mm²) at s = 150, f<sub>ywd</sub> = 391 MPa. Part 2: b<sub>w</sub> = 200, z = 675 mm, design links for V<sub>Ed</sub>.',
    steps: [
      { t: 'a) C30/37 (f<sub>cd</sub> = 17, ν = 0.616) — strut angle', q: 'sin²θ = A<sub>sw</sub>f<sub>ywd</sub>/(b<sub>w</sub>·s·ν·f<sub>cd</sub>)', a: [A('sin²θ', 0.375, '', 0.03), A('cotθ', 1.29, '', 0.03)], w: '226·391/(150·150·0.616·17) = 0.375 → θ = 37.8°, cotθ = 1.29', p: 37 },
      { t: 'a) Resistance', q: 'V<sub>Rd,s</sub> = (A<sub>sw</sub>/s)·z·f<sub>ywd</sub>·cotθ', a: [A('V<sub>Rd,s</sub>', 380, 'kN')], w: '226/150·500·391·1.29·10⁻³ = 380 kN', p: 37 },
      { t: 'b) C60/75 (f<sub>cd</sub> = 34, ν = 0.532)', q: 'Repeat.', a: [A('cotθ', 1.90, '', 0.03), A('V<sub>Rd,s</sub>', 560, 'kN', 0.03)], w: 'sin²θ = 0.2171 → cotθ = 1.90 → 560 kN', p: 37 },
      { t: 'c) C90/105 (f<sub>cd</sub> = 51, ν = 0.512)', q: 'Repeat.', a: [A('cotθ', 2.38, '', 0.03), A('V<sub>Rd,s</sub>', 701, 'kN', 0.03)], w: 'sin²θ = 0.1504 → cotθ = 2.38 → 701 kN', p: 37 },
      { t: 'Design: V<sub>Ed</sub> = 600 kN, C30/37, b<sub>w</sub> = 200, z = 675', q: 'θ = ½·arcsin[2V<sub>Ed</sub>/(νf<sub>cd</sub>b<sub>w</sub>z)], then A<sub>sw</sub>/s and the additional tension ΔF<sub>td</sub> = 0.5V<sub>Ed</sub>cotθ.', a: [A('θ', 29.0, '°'), A('cotθ', 1.80, ''), A('A<sub>sw</sub>/s', 1.263, 'mm²/mm', 0.03), A('ΔF<sub>td</sub>', 540, 'kN')], w: '½·arcsin(1 200 000/(0.616·17·200·675)) = 29.0° ; 600000/(675·391·1.80) = 1.263 → ⌀12/170 two legs ; 0.5·600·1.80 = 540 kN', p: 38 }
    ],
    v23: 'In EN 1992-1-1:2023 links are designed with τ<sub>Ed</sub> = V<sub>Ed</sub>/(b<sub>w</sub>z) and cotθ limited by the concrete crushing check using <b>ν = 0.5</b> (8.2.3), and cotθ ≤ 2.5 (or 3.0 with axial compression). There is no f<sub>ck</sub>-dependent ν anymore. Example 6.4b in the book repeats this with S500 (f<sub>yd</sub> = 435).' });
  ex({ id: 'A-6.4b', book: 'A', sec: '6 · Ultimate limit states', n: '6.4b', title: 'Same as 6.4 with steel S500C (f<sub>yd</sub> = 435 MPa)', p: [39, 40], tags: ['shear', 'beam'], clause: 'EC2 6.2.3', calc: 'beam-shear', preset: { cls: 'C30/37', fyk: 500, bw: 200, d: 750, VEd: 600, phiw: 12, legs: 2, s: 190 },
    given: 'As 6.4 but f<sub>ywd</sub> = 435 MPa.',
    steps: [
      { t: 'a) C30/37', q: 'sin²θ, cotθ and V<sub>Rd,s</sub> for b<sub>w</sub> = 150, s = 150, A<sub>sw</sub> = 226, z = 500.', a: [A('sin²θ', 0.417, '', 0.03), A('cotθ', 1.18, '', 0.03), A('V<sub>Rd,s</sub>', 387, 'kN', 0.03)], w: '226·435/(150·150·0.616·17) = 0.417 → cotθ = 1.18 → 226/150·500·435·1.18 = 387 kN', p: 39 },
      { t: 'Design for V<sub>Ed</sub> = 600 kN (b<sub>w</sub> = 200, z = 675)', q: 'θ is the same as in 6.4 (it depends on concrete only); compute A<sub>sw</sub>/s.', a: [A('A<sub>sw</sub>/s', 1.135, 'mm²/mm', 0.03)], w: '600000/(675·435·1.80) = 1.135 → ⌀12/190 two legs', p: 39 }
    ] });
  ex({ id: 'A-6.5', book: 'A', sec: '6 · Ultimate limit states', n: '6.5', title: 'Shear resistance with inclined links (α = 45°)', p: [41, 41], tags: ['shear', 'beam'], clause: 'EC2 6.2.3',
    given: 'b<sub>w</sub> = 150, h = 800, d = 750, z = 675 mm; C30/37 (f<sub>cd</sub> = 17, ν = 0.616); inclined links 45°, ⌀10 two legs (A<sub>sw</sub> = 157 mm²) at 150 mm, f<sub>yd</sub> = 391 MPa.',
    steps: [
      { t: 'Ductility (max. effective links) check', q: 'A<sub>sw</sub>f<sub>ywd</sub>/(b<sub>w</sub>s) ≤ 0.5·α<sub>cw</sub>νf<sub>cd</sub>/sinα', a: [A('left side', 2.72, 'MPa'), A('right side', 7.40, 'MPa')], w: '157·391/(150·150) = 2.72 &lt; 0.5·0.616·17/0.707 = 7.40 ✓', p: 41 },
      { t: 'Strut angle for simultaneous failure', q: 'cotθ = √[b<sub>w</sub>sνf<sub>cd</sub>/(A<sub>sw</sub>f<sub>ywd</sub>sinα) − 1]', a: [A('cotθ', 2.10, '', 0.03)], w: '√(150·150·0.616·17/(157·391·0.707) − 1) = 2.10', p: 41 },
      { t: 'Resistance and additional tension', q: 'V<sub>Rd,s</sub> = (A<sub>sw</sub>/s)z f<sub>ywd</sub>(cotθ + cotα)sinα ; ΔF<sub>td</sub> = 0.5V(cotθ − cotα)', a: [A('V<sub>Rd,s</sub>', 605.4, 'kN'), A('ΔF<sub>td</sub>', 333, 'kN')], w: '157/150·675·391·3.10·0.707 = 605.4 kN ; 0.5·605.4·(2.10 − 1.0) = 333 kN', p: 41 }
    ] });
  ex({ id: 'A-6.6', book: 'A', sec: '6 · Ultimate limit states', n: '6.6', title: 'Hollow section under shear + torsion', p: [42, 43], tags: ['torsion', 'shear', 'beam'], clause: 'EC2 6.3',
    given: 'Box 1500 × 1000 mm, d = 1450, webs 200 mm, flanges 150 mm. C30/37, f<sub>yk</sub> = 500. V<sub>Ed</sub> = 1300 kN, T<sub>Ed</sub> = 700 kNm. z (web length) = 1350 mm.',
    steps: [
      { t: 'Design strengths', q: 'f<sub>cd</sub> = 0.85·30/1.5, ν = 0.7(1 − f<sub>ck</sub>/250) (book\'s value), νf<sub>cd</sub>, f<sub>yd</sub>.', a: [A('f<sub>cd</sub>', 17.0, 'MPa'), A('ν', 0.616), A('νf<sub>cd</sub>', 10.5, 'MPa'), A('f<sub>yd</sub>', 435, 'MPa')], w: '17.0 ; 0.616 ; 10.5 ; 435 MPa', p: 42 },
      { t: 'Thin-walled geometry', q: 'Perimeter u<sub>k</sub> and enclosed area A<sub>k</sub> of the centre-line.', a: [A('u<sub>k</sub>', 4300, 'mm'), A('A<sub>k</sub>', 1.08e6, 'mm²')], w: '2(1500 − 150) + 2(1000 − 200) = 4300 ; 1350·800 = 1 080 000', p: 42 },
      { t: 'Shear in one web', q: 'V*<sub>Ed</sub> = V<sub>Ed</sub>/2 + T<sub>Ed</sub>·z/(2A<sub>k</sub>); check V<sub>Rd,max</sub> = t·z·νf<sub>cd</sub>·sinθcosθ with cotθ = 1.', a: [A('V*<sub>Ed</sub>', 1087, 'kN'), A('V<sub>Rd,max</sub>', 1417, 'kN')], w: '650 + 700·10⁶·1350/(2·1.08·10⁶)·10⁻³ = 1087 kN ; 200·1350·10.5·0.5 = 1417 kN ✓', p: 42 },
      { t: 'Strut angle', q: 'θ = ½·arcsin[2V*<sub>Ed</sub>/(νf<sub>cd</sub>tz)]', a: [A('θ', 25.03, '°'), A('cotθ', 2.14)], w: '½·arcsin(2·1 087 000/(10.5·200·1350)) = 25.0° → cotθ = 2.14', p: 43 },
      { t: 'Links', q: 'Webs: V*/(z f<sub>yd</sub>cotθ). Flanges (torsion only): T/(2A<sub>k</sub>f<sub>yd</sub>cotθ).', a: [A('(A<sub>sw</sub>/s) web', 0.865, 'mm²/mm', 0.03), A('(A<sub>sw</sub>/s) flange', 0.348, 'mm²/mm', 0.03)], w: '1 087 000/(1350·435·2.14) = 0.865 ; 700·10⁶/(2·1.08·10⁶·435·2.14) = 0.348', p: 43 },
      { t: 'Longitudinal steel', q: 'Torsion: T u<sub>k</sub> cotθ/(2A<sub>k</sub>f<sub>yd</sub>); shear: V cotθ/(2f<sub>yd</sub>).', a: [A('A<sub>sl</sub> torsion', 6855, 'mm²', 0.03), A('A<sub>sl</sub> shear', 3198, 'mm²', 0.03)], w: '700·10⁶·4300·2.14/(2·1.08·10⁶·435) = 6855 ; 1 300 000·2.14/(2·435) = 3198 mm²', p: 43 }
    ],
    v23: 'Torsion in EN 1992-1-1:2023 (8.3) uses the same thin-walled truss model; the crushing check uses ν = 0.5 and f<sub>cd</sub> without α<sub>cc</sub>.' });
  ex({ id: 'A-6.7', book: 'A', sec: '6 · Ultimate limit states', n: '6.7', title: 'Shear–torsion interaction diagrams', p: [44, 46], tags: ['torsion', 'shear', 'beam'], clause: 'EC2 6.3',
    given: 'Solid section b = 300, h = 500 mm, z = 400 mm, C30/37 (f<sub>cd</sub> = 17, νf<sub>cd</sub> = 10.5), f<sub>yd</sub> = 391, θ = 26.56° (cotθ = 2). For cracking: f<sub>ctd</sub> = 1.3 MPa, ρ = 1%, d = 450.',
    steps: [
      { t: 'Effective thin-walled section', q: 'A = bh, u = 2(b + h), t = A/u, A<sub>k</sub> = (h − t)(b − t).', a: [A('t', 94, 'mm'), A('A<sub>k</sub>', 83636, 'mm²', 0.03)], w: '150000/1600 = 94 ; (500 − 94)(300 − 94) = 83636 mm²', p: 44 },
      { t: 'Crushing limits', q: 'V<sub>Rd,max</sub> = νf<sub>cd</sub>b<sub>w</sub>z/(cotθ + tanθ) ; T<sub>Rd,max</sub> = 2νf<sub>cd</sub>A<sub>k</sub>t·sinθcosθ', a: [A('V<sub>Rd,max</sub>', 504, 'kN'), A('T<sub>Rd,max</sub>', 66, 'kNm', 0.03)], w: '10.5·300·400/2.5 = 504 kN ; 2·10.5·83636·94·0.447·0.894 = 66 kNm', p: 44 },
      { t: 'Cracking limits (lightly stressed section)', q: 'T<sub>Rd,c</sub> = f<sub>ctd</sub>·2tA<sub>k</sub> ; V<sub>Rd,c</sub> = 0.12k(100ρf<sub>ck</sub>)<sup>1/3</sup>b<sub>w</sub>d', a: [A('T<sub>Rd,c</sub>', 20.4, 'kNm', 0.03), A('k', 1.63), A('V<sub>Rd,c</sub>', 82.0, 'kN', 0.03)], w: '1.3·2·94·83636 = 20.4 kNm ; k = 1 + √(200/500) = 1.63 (book uses h) ; 0.12·1.63·30<sup>1/3</sup>·300·450 = 82.0 kN', p: 45 },
      { t: 'Minimum links', q: 'ρ<sub>w,min</sub> = 0.08√f<sub>ck</sub>/f<sub>yk</sub> ; s<sub>max</sub> = 0.75d', a: [A('ρ<sub>w,min</sub>', 0.00097, '', 0.05), A('s<sub>max</sub>', 337, 'mm', 0.01)], w: '0.08·√30/450 = 0.00097 ; 0.75·450 = 337 mm (torsion also: ≤ u/8 = 200 mm)', p: 46 }
    ] });
  ex({ id: 'A-6.8', book: 'A', sec: '6 · Ultimate limit states', n: '6.8', title: 'Wall beam (strut-and-tie)', p: [47, 49], tags: ['stm', 'beam', 'wall'], clause: 'EC2 6.5' });
  ex({ id: 'A-6.9', book: 'A', sec: '6 · Ultimate limit states', n: '6.9', title: 'Thick short corbel, a<sub>c</sub> &lt; h<sub>c</sub>/2 (STM)', p: [50, 52], tags: ['stm'], clause: 'EC2 6.5 / J.3' });
  ex({ id: 'A-6.10', book: 'A', sec: '6 · Ultimate limit states', n: '6.10', title: 'Thick cantilever, a<sub>c</sub> &gt; h<sub>c</sub>/2 (STM)', p: [53, 55], tags: ['stm'], clause: 'EC2 6.5' });
  ex({ id: 'A-6.11', book: 'A', sec: '6 · Ultimate limit states', n: '6.11', title: 'Gerber (half-joint) beam (STM)', p: [56, 59], tags: ['stm', 'beam'], clause: 'EC2 6.5' });
  ex({ id: 'A-6.12', book: 'A', sec: '6 · Ultimate limit states', n: '6.12', title: 'Pile cap (STM)', p: [60, 63], tags: ['stm', 'foundation'], clause: 'EC2 6.5' });
  ex({ id: 'A-6.13', book: 'A', sec: '6 · Ultimate limit states', n: '6.13', title: 'Variable-depth beam (STM)', p: [64, 69], tags: ['stm', 'beam'], clause: 'EC2 6.5' });
  ex({ id: 'A-6.14', book: 'A', sec: '6 · Ultimate limit states', n: '6.14', title: '3500 kN concentrated load — spreading (STM)', p: [70, 71], tags: ['stm'], clause: 'EC2 6.5 / 6.7' });
  ex({ id: 'A-6.15', book: 'A', sec: '6 · Ultimate limit states', n: '6.15', title: 'Post-tensioned slab — full design (SLS + ULS)', p: [72, 98], tags: ['slab', 'prestress', 'sls'], clause: 'EC2 5.10, 6.1, 6.2, 7.2–7.4' });
  ex({ id: 'A-7.1', book: 'A', sec: '7 · Serviceability', n: '7.1', title: 'Service stresses in a rectangular section', p: [99, 102], tags: ['sls', 'beam', 'column'], clause: 'EC2 7.2' });
  ex({ id: 'A-7.2', book: 'A', sec: '7 · Serviceability', n: '7.2', title: 'Minimum reinforcement of a box section', p: [103, 105], tags: ['sls', 'beam'], clause: 'EC2 7.3.2' });
  ex({ id: 'A-7.3', book: 'A', sec: '7 · Serviceability', n: '7.3', title: 'Crack width of a beam section', p: [106, 107], tags: ['sls', 'beam'], clause: 'EC2 7.3.4', calc: 'crack-width', preset: { cls: 'C30/37', b: 400, h: 600, c: 40, phi: 25, n: 6, Mqp: 300, kt: 0.6 },
    given: 'b = 400, h = 600, d = 548, d′ = 46, c = 40 mm; A<sub>s</sub> = 2712 mm² (6⌀24), A<sub>s</sub>′ = 452 mm² (4⌀12); M = 300 kNm; α<sub>e</sub> = 15; f<sub>ct,eff</sub> = 2.9 MPa; short-term k<sub>t</sub> = 0.6.',
    steps: [
      { t: 'Cracked neutral axis', q: 'Book\'s quadratic: y<sub>n</sub>² + 237.4y<sub>n</sub> − 113026 = 0', a: [A('y<sub>n</sub>', 237.8, 'mm')], w: 'y<sub>n</sub> = −118.7 + √(118.7² + 113026) = 237.8 mm', p: 107 },
      { t: 'Cracked inertia and steel stress', q: 'I* = by<sub>n</sub>³/3 + α<sub>e</sub>[A<sub>s</sub>(d − y)² + A<sub>s</sub>′(d′ − y)²] ; σ<sub>s</sub> = α<sub>e</sub>M(d − y)/I*', a: [A('I*', 5.96e9, 'mm⁴'), A('σ<sub>s</sub>', 234, 'MPa')], w: 'I* = 5.96·10⁹ mm⁴ ; 15·300·10⁶·(548 − 237.8)/5.96·10⁹ = 234 MPa', p: 107 },
      { t: 'Effective height factor', q: 'Smallest of 2.5(1 − d/h), (1 − y/h)/3, 0.5 (as a fraction of h).', a: [A('factor', 0.2012, '', 0.01)], w: 'min(0.2175; 0.2012; 0.5) = 0.2012', p: 107 },
      { t: 'Crack width', q: 'Book\'s form of (7.8)–(7.11): σ<sub>s,cr</sub> = 57.08 MPa, ρ<sub>eff</sub> = 0.0113/0.2012.', a: [A('w<sub>k</sub>', 0.184, 'mm', 0.04)], w: 'w<sub>k</sub> = 0.184 mm', p: 107 }
    ],
    v23: 'EN 1992-1-1:2023 (9.2.3): w<sub>k,cal</sub> = k<sub>w</sub>·k<sub>1/r</sub>·s<sub>r,m,cal</sub>·(ε<sub>sm</sub> − ε<sub>cm</sub>) with k<sub>w</sub> = 1.7 and a <b>mean</b> crack spacing s<sub>r,m,cal</sub> = 1.5c + k<sub>fl</sub>k<sub>b</sub>φ/(7.2ρ<sub>p,eff</sub>). Open the calculator to compare with the 2004 value.' });
  ex({ id: 'A-7.4', book: 'A', sec: '7 · Serviceability', n: '7.4', title: 'Design formulas for the cracking limit state', p: [108, 110], tags: ['sls'], clause: 'EC2 7.4' });
  ex({ id: 'A-7.5', book: 'A', sec: '7 · Serviceability', n: '7.5', title: 'Application of the approximate method', p: [111, 115], tags: ['sls'], clause: 'EC2 7.4' });
  ex({ id: 'A-7.6', book: 'A', sec: '7 · Serviceability', n: '7.6', title: 'Limit state of deformation', p: [116, 120], tags: ['sls', 'beam', 'slab'], clause: 'EC2 7.4', calc: 'deflection-ld' });
  ex({ id: 'A-11.1', book: 'A', sec: '11 · Lightweight concrete', n: '11.1', title: 'Lightweight aggregate concrete — properties', p: [121, 122], tags: ['lwac'], clause: 'EC2 11.3' });
  ex({ id: 'A-11.2', book: 'A', sec: '11 · Lightweight concrete', n: '11.2', title: 'Lightweight concrete — design checks', p: [123, 126], tags: ['lwac'], clause: 'EC2 11.3–11.6' });

  /* ============================ BOOK B ============================ */
  const B1 = '1 · Conceptual & preliminary design', B2 = '2 · Structural analysis', B3 = '3 · Limit state design', B4 = '4 · Detailing', B5 = '5 · Geotechnics (EN 1997)', B6 = '6 · Fire (EN 1992-1-2)';
  ex({ id: 'B-1.2', book: 'B', sec: B1, n: '1.1–1.2', title: 'The building: general data and slab geometry', p: [15, 20], tags: ['analysis'], clause: '—' });
  ex({ id: 'B-1.3', book: 'B', sec: B1, n: '1.3', title: 'Actions: densities, imposed loads, wind, snow', p: [21, 24], tags: ['actions'], clause: 'EN 1991' });
  ex({ id: 'B-1.4', book: 'B', sec: B1, n: '1.4', title: 'Materials: exposure classes, cover, bar diameters', p: [24, 29], tags: ['durability'], clause: 'EC2 4.4, 7.3', calc: 'cover' });
  ex({ id: 'B-1.5', book: 'B', sec: B1, n: '1.5', title: 'Slab depth from slenderness (deflection)', p: [30, 34], tags: ['slab', 'sls'], clause: 'EC2 7.4.2', calc: 'deflection-ld',
    given: 'C25/30, B500. Spans 6.00 × 7.125 m. K = 1.3 (end span, slab on beams), 1.2 (flat slab, using the longer span). Reference ratio (l/d)<sub>0</sub> = 20 (book\'s Table 1.5.1 for C25/30), shape factor κ<sub>s</sub> = 1.0 for solid slabs.',
    steps: [
      { t: 'Reference reinforcement ratio', q: 'ρ<sub>0</sub> = √f<sub>ck</sub>·10⁻³', a: [A('ρ<sub>0</sub>', 0.5, '%')], w: '√25·10⁻³ = 0.005 = 0.50 %', p: 32 },
      { t: 'Normalised spans', q: 'l<sub>n</sub> = l<sub>ef</sub>/K for the slab on beams (l<sub>ef</sub> = 6.0 m, K = 1.3) and the flat slab (l<sub>ef</sub> = 7.125 m, K = 1.2).', a: [A('l<sub>n</sub> slab on beams', 4.62, 'm'), A('l<sub>n</sub> flat slab', 5.94, 'm')], w: '6.0/1.3 = 4.62 ; 7.125/1.2 = 5.94 m', p: 33 },
      { t: 'First-trial effective depth', q: 'd<sub>min</sub> = l<sub>n</sub>/[(l/d)<sub>0</sub>·κ<sub>s</sub>]', a: [A('d<sub>min</sub> slab on beams', 0.23, 'm', 0.03), A('d<sub>min</sub> flat slab', 0.30, 'm', 0.03)], w: '4.62/20 = 0.23 m ; 5.94/20 = 0.30 m — then iterate with the real self-weight (Table 1.5.5): final d ≈ 0.17 / 0.23 m', p: 33 }
    ],
    v23: 'EN 1992-1-1:2023 gives tabulated limiting l/d values (Table 9.3) as a function of the system, reinforcement ratio and type of member — try the deflection calculator.' });
  ex({ id: 'B-2.1', book: 'B', sec: B2, n: '2.1–2.2', title: 'FE model, load cases and combinations', p: [37, 44], tags: ['analysis', 'actions'], clause: 'EC2 5' });
  ex({ id: 'B-2.3', book: 'B', sec: B2, n: '2.3', title: 'Internal forces: column B2, wall B1, beams, punching', p: [44, 60], tags: ['analysis'], clause: 'EC2 5' });
  ex({ id: 'B-3.1', book: 'B', sec: B3, n: '3.1', title: 'Introduction: alternative floor systems, materials', p: [63, 65], tags: ['slab'], clause: '—' });
  ex({ id: 'B-3.2.1a', book: 'B', sec: B3, n: '3.2.1.1–3', title: 'T-beam: effective width and bending reinforcement', p: [65, 70], tags: ['beam'], clause: 'EC2 5.3.2.1, 6.1', calc: 't-beam', preset: { cls: 'C25/30', fyk: 500, bw: 250, h: 420, hf: 180, bi: 2875, l0: 6.06, c: 30, MEd: 89.3, phi: 14, n: 4 },
    given: 'Beam axis 2: b<sub>w</sub> = 250 mm, slab h<sub>f</sub> = 180 mm, span l = 7.125 m, b<sub>1</sub> = b<sub>2</sub> = 2875 mm, d = 372 mm. C25/30 (f<sub>cd</sub> = 25/1.5), B500 (f<sub>yd</sub> = 435). M<sub>Ed</sub> = 89.3 kNm (span), 132.9 kNm (support face).',
    steps: [
      { t: 'Effective width at mid-span (l<sub>0</sub> = 0.85l)', q: 'b<sub>eff,i</sub> = 0.2b<sub>i</sub> + 0.1l<sub>0</sub> ≤ 0.2l<sub>0</sub> ; b<sub>eff</sub> = Σb<sub>eff,i</sub> + b<sub>w</sub>', a: [A('b<sub>eff,1</sub>', 1181, 'mm'), A('b<sub>eff</sub>', 2611, 'mm')], w: '0.2·2875 + 0.1·0.85·7125 = 1181 ; 2·1181 + 250 = 2611 mm', p: 66 },
      { t: 'Effective width at the support (l<sub>0</sub> = 0.30l)', q: 'Same with l<sub>0</sub> = 0.30·7125.', a: [A('b<sub>eff</sub> support', 1828, 'mm')], w: '0.2·2875 + 0.1·0.3·7125 = 789 ; 2·789 + 250 = 1828 mm', p: 66 },
      { t: 'Mid-span bending (flange in compression)', q: 'K = M<sub>Ed</sub>/(bd²f<sub>cd</sub>) ≤ 0.295 ; z/d = 0.5(1 + √(1 − 2K)) ; A<sub>s</sub> = M<sub>Ed</sub>/(f<sub>yd</sub>z)', a: [A('K', 0.0148, '', 0.03), A('z/d', 0.9925, '', 0.005), A('A<sub>s</sub>', 556, 'mm²')], w: '89.3·10⁶/(2611·372²·16.67) = 0.0148 ; z/d = 0.9925 ; 89.3·10⁶/(435·372·0.9925) = 556 mm² → 4⌀14', p: 70 },
      { t: 'Support bending (web in compression, b = 250)', q: 'Same procedure with b = b<sub>w</sub> and M<sub>Ed</sub> = 132.9 kNm.', a: [A('K', 0.230, '', 0.02), A('z/d', 0.867, '', 0.01), A('A<sub>s</sub>', 947, 'mm²')], w: '132.9·10⁶/(250·372²·16.67) = 0.230 ; z/d = 0.867 ; A<sub>s</sub> = 947 mm² → 7⌀14 spread over b<sub>eff</sub>', p: 70 }
    ],
    v23: 'EN 1992-1-1:2023: b<sub>eff</sub> by (7.12) is unchanged in principle. f<sub>cd</sub> = η<sub>cc</sub>k<sub>tc</sub>f<sub>ck</sub>/γ<sub>C</sub> → 16.7 MPa for C25/30 with k<sub>tc</sub> = 1 (the book already uses α<sub>cc</sub> = 1). The calculator opens with the book\'s data.' });
  ex({ id: 'B-3.2.1b', book: 'B', sec: B3, n: '3.2.1.4', title: 'T-beam: shear links and web–flange shear', p: [71, 76], tags: ['beam', 'shear'], clause: 'EC2 6.2.2, 6.2.3, 6.2.4', calc: 'beam-shear', preset: { cls: 'C25/30', fyk: 500, bw: 250, d: 372, phil: 12, nl: 5, VEd: 115.5, phiw: 6, legs: 2, s: 175 },
    given: 'b<sub>w</sub> = 250, d = 372 mm, C25/30, B500; V<sub>Ed</sub> = 129.9 kN at support A (shear diagram reaches zero 3.36 m from A); A<sub>sl</sub> = 565 mm²; b<sub>eff</sub> = 2611 mm, h<sub>f</sub> = 180 mm; f<sub>ctk,0.05</sub> = 1.8 MPa.',
    steps: [
      { t: 'Shear at d from the support', q: 'Linear reduction: V<sub>Ed,red</sub> = V<sub>Ed</sub>·(3.36 − d)/3.36', a: [A('V<sub>Ed,red</sub>', 115.52, 'kN')], w: '129.9·(3.36 − 0.372)/3.36 = 115.52 kN', p: 71 },
      { t: 'Resistance without links (6.2)', q: 'V<sub>Rd,c</sub> = C<sub>Rd,c</sub>k(100ρ<sub>l</sub>f<sub>ck</sub>)<sup>1/3</sup>b<sub>w</sub>d', a: [A('k', 1.73), A('ρ<sub>l</sub>', 0.61, '%', 0.03), A('V<sub>Rd,c</sub>', 47.9, 'kN')], w: 'k = 1 + √(200/372) = 1.73 ; ρ = 565/(250·372) = 0.61 % ; 0.12·1.73·(100·0.0061·25)<sup>1/3</sup>·250·372 = 47.9 kN &lt; 115.5 → links needed', p: 71 },
      { t: 'Links with cotθ = 2.5', q: 'A<sub>sw</sub>/s = V<sub>Ed</sub>/(0.9d·f<sub>ywd</sub>·cotθ); minimum ρ<sub>w,min</sub>b<sub>w</sub> = 0.08√f<sub>ck</sub>/f<sub>yk</sub>·b<sub>w</sub>', a: [A('A<sub>sw</sub>/s', 317, 'mm²/m'), A('(A<sub>sw</sub>/s)<sub>min</sub>', 200, 'mm²/m'), A('s<sub>l,max</sub>', 279, 'mm')], w: '115520/(0.9·372·435·2.5) = 317 mm²/m → ⌀6/175 two legs (323) ; 0.08·5/500·250 = 0.2 mm²/mm = 200 mm²/m ; 0.75·372 = 279 mm', p: 72 },
      { t: 'Strut crushing', q: 'ν = 0.6(1 − f<sub>ck</sub>/250) ; V<sub>Rd,max</sub> = b<sub>w</sub>zνf<sub>cd</sub>/(cotθ + tanθ)', a: [A('ν', 0.54), A('V<sub>Rd,max</sub>', 259.8, 'kN')], w: '0.6·0.9 = 0.54 ; 0.25·0.9·0.372·0.54·16.67/(2.5 + 0.4) = 259.8 kN ✓', p: 72 },
      { t: 'Web–flange shear at support A', q: 'v<sub>Ed</sub> = ΔF<sub>d</sub>/(h<sub>f</sub>Δx) = ½(b<sub>eff</sub> − b<sub>w</sub>)/b<sub>eff</sub>·V<sub>Ed</sub>/(zh<sub>f</sub>); compare with k·f<sub>ctd</sub> = 0.4·1.2', a: [A('v<sub>Ed</sub>', 0.87, 'MPa'), A('0.4f<sub>ctd</sub>', 0.48, 'MPa')], w: '0.452·115520/(0.9·372·180) = 0.87 &gt; 0.48 → transverse steel needed', p: 74 },
      { t: 'Transverse steel in the flange', q: 'A<sub>st</sub>/s = ½(b<sub>eff</sub> − b<sub>w</sub>)/b<sub>eff</sub>·V<sub>Ed</sub>/(z f<sub>yd</sub> cotθ<sub>f</sub>), cotθ<sub>f</sub> = 2.0', a: [A('A<sub>st</sub>/s', 0.18, 'mm²/mm', 0.04)], w: '0.452·115520/(0.9·372·435·2.0) = 0.18 mm²/mm → ⌀8/250 (0.20)', p: 75 }
    ],
    v23: 'EN 1992-1-1:2023 (8.2): τ<sub>Rd,c</sub> = 0.66/γ<sub>V</sub>·(100ρ<sub>l</sub>f<sub>ck</sub>d<sub>dg</sub>/d)<sup>1/3</sup> — aggregate size enters through d<sub>dg</sub>; links use ν = 0.5 for crushing. The beam-shear calculator opens with this beam.' });
  ex({ id: 'B-3.2.1c', book: 'B', sec: B3, n: '3.2.1.5', title: 'Two-way slab on beams — bending reinforcement', p: [76, 79], tags: ['slab'], clause: 'EC2 6.1, 9.3', calc: 'slab-oneway', preset: { cls: 'C25/30', fyk: 500, h: 180, L: 6, g2: 3, q: 2, c: 30 },
    given: 'Slab 180 mm, d = 143 mm, C25/30, B500. G<sub>1</sub> = 4.5, G<sub>2</sub> = 3.0, Q = 2.0 kN/m² (book uses γ<sub>G</sub> = 1.3). Hogging moment over axis 2: 49.18 kNm/m.',
    steps: [
      { t: 'Design load', q: 'L<sub>Ed</sub> = 1.3(G<sub>1</sub> + G<sub>2</sub>) + 1.5Q', a: [A('L<sub>Ed</sub>', 12.75, 'kN/m²')], w: '1.3·7.5 + 1.5·2.0 = 9.75 + 3.0 = 12.75 kN/m²', p: 76 },
      { t: 'Minimum ratio', q: 'ρ<sub>min</sub> = 0.26f<sub>ctm</sub>/f<sub>yk</sub> (f<sub>ctm</sub> = 2.6)', a: [A('ρ<sub>min</sub>', 0.135, '%', 0.05)], w: '0.26·2.6/500 = 0.14 %', p: 77 },
      { t: 'Support moment 49.18 kNm/m', q: 'K, z/d, A<sub>s</sub> per metre and ρ.', a: [A('K', 0.144, '', 0.02), A('z/d', 0.922, '', 0.01), A('A<sub>s</sub>', 856, 'mm²/m'), A('ρ', 0.60, '%', 0.03)], w: '49.18·10⁶/(1000·143²·16.67) = 0.144 ; 0.922 ; 49.18·10⁶/(435·143·0.922) = 856 mm²/m ; 0.60 %', p: 77 },
      { t: 'Mid-span 1–2, M = 18.32 kNm/m', q: 'Repeat.', a: [A('A<sub>s</sub>', 303, 'mm²/m'), A('ρ', 0.21, '%', 0.05)], w: 'K = 0.0538, z/d = 0.972 → 303 mm²/m (0.21 %)', p: 77 }
    ] });
  ex({ id: 'B-3.2.2a', book: 'B', sec: B3, n: '3.2.2.1–2', title: 'Flat slab — loads and bending reinforcement', p: [80, 82], tags: ['slab'], clause: 'EC2 6.1, 9.4', calc: 'slab-oneway' });
  ex({ id: 'B-3.2.2b', book: 'B', sec: B3, n: '3.2.2.3', title: 'Punching shear at column B2', p: [82, 87], tags: ['slab', 'shear'], clause: 'EC2 6.4', calc: 'punching', preset: { cls: 'C25/30', fyk: 500, h: 210, c: 30, phi: 16, col: 'int', c1: 500, c2: 500, VEd: 705 },
    given: 'Flat slab h = 210 mm, column 500 × 500 mm (internal), V<sub>Ed</sub> = 705 kN, β = 1.15. d<sub>y</sub> = 172, d<sub>z</sub> = 156 mm, ρ<sub>l</sub> = 0.83 % both ways, C25/30, B500.',
    steps: [
      { t: 'Effective depth', q: 'd = (d<sub>y</sub> + d<sub>z</sub>)/2', a: [A('d', 164, 'mm')], w: '(172 + 156)/2 = 164 mm', p: 83 },
      { t: 'Column face (u<sub>0</sub>)', q: 'v<sub>Rd,max</sub> = 0.4νf<sub>cd</sub>, ν = 0.6(1 − f<sub>ck</sub>/250) ; v<sub>Ed,0</sub> = βV<sub>Ed</sub>/(u<sub>0</sub>d)', a: [A('v<sub>Rd,max</sub>', 3.6, 'MPa'), A('v<sub>Ed,0</sub>', 2.47, 'MPa')], w: '0.4·0.54·16.67 = 3.6 ; 1.15·705000/(4·500·164) = 2.47 MPa ✓', p: 84 },
      { t: 'Basic control perimeter at 2d', q: 'u<sub>1</sub> = 4c + 2π·2d ; v<sub>Ed</sub> = βV<sub>Ed</sub>/(u<sub>1</sub>d)', a: [A('u<sub>1</sub>', 4061, 'mm'), A('v<sub>Ed</sub>', 1.22, 'MPa')], w: '2000 + 4π·164 = 4061 mm ; 1.15·705000/(4061·164) = 1.22 MPa', p: 84 },
      { t: 'Resistance without shear reinforcement', q: 'v<sub>Rd,c</sub> = 0.12k(100ρf<sub>ck</sub>)<sup>1/3</sup> ≥ v<sub>min</sub> = 0.035k<sup>3/2</sup>√f<sub>ck</sub> (k ≤ 2)', a: [A('k', 2.0), A('v<sub>Rd,c</sub>', 0.66, 'MPa'), A('v<sub>min</sub>', 0.49, 'MPa', 0.03)], w: 'k = 1 + √(200/164) = 2.10 → 2.0 ; 0.12·2·(100·0.0083·25)<sup>1/3</sup> = 0.66 ; 0.035·2<sup>1.5</sup>·5 = 0.49 → 1.22 &gt; 0.66: reinforcement required', p: 85 },
      { t: 'Shear reinforcement per perimeter', q: 'f<sub>ywd,ef</sub> = 250 + 0.25d ; s<sub>r</sub> = 0.75d ; A<sub>sw</sub> = (v<sub>Ed</sub> − 0.75v<sub>Rd,c</sub>)u<sub>1</sub>s<sub>r</sub>/(1.5f<sub>ywd,ef</sub>)', a: [A('f<sub>ywd,ef</sub>', 291, 'MPa'), A('s<sub>r</sub>', 123, 'mm'), A('A<sub>sw</sub>', 830, 'mm²', 0.03)], w: '250 + 41 = 291 ; 0.75·164 = 123 ; (1.22 − 0.495)·4061·123/(1.5·291) = 830 mm² per perimeter', p: 86 },
      { t: 'Outer perimeter', q: 'u<sub>out</sub> = βV<sub>Ed</sub>/(v<sub>Rd,c</sub>d) ; distance a = (u<sub>out</sub> − 4c)/(2π)', a: [A('u<sub>out</sub>', 7490, 'mm'), A('a', 874, 'mm', 0.03)], w: '1.15·705000/(0.66·164) = 7490 mm ; (7490 − 2000)/2π = 874 mm = 5.33d → last stud row ≤ 5.33d − 1.5d = 3.83d', p: 86 }
    ],
    v23: 'EN 1992-1-1:2023 (8.4) is a different model: control perimeter b<sub>0.5</sub> at <b>0.5d<sub>v</sub></b>, τ<sub>Rd,c</sub> = 0.6/γ<sub>V</sub>·k<sub>pb</sub>(100ρf<sub>ck</sub>d<sub>dg</sub>/d<sub>v</sub>)<sup>1/3</sup> with the shear-gradient factor k<sub>pb</sub>, and reinforcement checks with η<sub>c</sub>, η<sub>s</sub>, η<sub>sys</sub>. Open the punching calculator with the same column to compare.' });
  ex({ id: 'B-3.2.2c', book: 'B', sec: B3, n: '3.2.2.4', title: 'Column B2 — slenderness, nominal curvature, reinforcement', p: [87, 96], tags: ['column'], clause: 'EC2 5.8', calc: 'column', preset: { cls: 'C30/37', fyk: 500, b: 500, h: 500, c: 30, phi: 20, nb: 3, NEd: 4384, M02: 42, M01: 42, l: 4, k0: 0.78, braced: 1 },
    given: 'Column 500 × 500 mm, storey height l = 4.0 m, C30/37 (E<sub>cm</sub> = 33 GPa), beams 6.0 m wide × 0.21 m slab strip, span 7.125 m, C25/30 (E<sub>cm</sub> = 31 GPa). N<sub>Ed</sub> = 4384 kN, M<sub>Ed</sub> = 42 kNm. Braced.',
    steps: [
      { t: 'Column stiffness', q: 'I = h⁴/12 ; (EI/l)<sub>col</sub>', a: [A('I', 0.0052, 'm⁴', 0.02), A('(EI/l)<sub>col</sub>', 43.0, 'MNm')], w: '0.5⁴/12 = 0.0052 m⁴ ; 33000·0.0052/4 = 43.0 MNm', p: 90 },
      { t: 'Beam stiffness and restraint', q: '(EI/l)<sub>beam</sub> with I = 6.0·0.21³/12 ; k = (EI/l)<sub>col</sub>/(2·2·(EI/l)<sub>beam</sub>) (book\'s simplification)', a: [A('(EI/l)<sub>beam</sub>', 20.15, 'MNm'), A('k<sub>1</sub> = k<sub>2</sub>', 0.53)], w: '31000·0.00463/7.125 = 20.15 ; 43.0/(4·20.15) = 0.53', p: 91 },
      { t: 'Effective length (braced) and slenderness', q: 'l<sub>0</sub> = 0.5l·√[(1 + k<sub>1</sub>/(0.45 + k<sub>1</sub>))(1 + k<sub>2</sub>/(0.45 + k<sub>2</sub>))] ; λ = 3.46l<sub>0</sub>/h', a: [A('l<sub>0</sub>', 3.1, 'm', 0.02), A('λ', 21.5, '', 0.06)], w: '0.5·4·(1 + 0.53/0.98) = 3.1 m ; 3.46·3.1/0.5 = 21.5 (the book prints 22.5 — an arithmetic slip; both are accepted here)', p: 91 },
      { t: 'Limit slenderness', q: 'n = N<sub>Ed</sub>/(A<sub>c</sub>f<sub>cd</sub>) ; λ<sub>lim</sub> = 20ABC/√n with A = 0.7, B = 1.1, C = 0.7', a: [A('n', 0.88, '', 0.02), A('λ<sub>lim</sub>', 11.5, '', 0.02)], w: '4384000/(500²·20) = 0.88 ; 20·0.7·1.1·0.7/√0.88 = 11.5 &lt; λ → second-order effects needed', p: 91 },
      { t: 'Curvature factors', q: 'K<sub>φ</sub> = 1 + βφ<sub>ef</sub> with β = 0.35 + f<sub>ck</sub>/200 − λ/150, φ<sub>ef</sub> = 0.4 ; K<sub>r</sub> = (n<sub>u</sub> − n)/(n<sub>u</sub> − n<sub>bal</sub>), n<sub>u</sub> = 1 + ω, ω = 0.03·435/20', a: [A('K<sub>φ</sub>', 1.14, '', 0.02), A('n<sub>u</sub>', 1.65, '', 0.02), A('K<sub>r</sub>', 0.62, '', 0.03)], w: 'β = 0.35 + 0.15 − 22.1/150 = 0.353 → K<sub>φ</sub> = 1.14 ; n<sub>u</sub> = 1.65 ; K<sub>r</sub> = (1.65 − 0.88)/(1.65 − 0.4) = 0.62', p: 93 },
      { t: 'Total design moment (book values)', q: 'M<sub>tot</sub> = N<sub>Ed</sub>(e<sub>0</sub> + e<sub>i</sub> + e<sub>2</sub>) with e<sub>0</sub> = 25 mm, e<sub>i</sub> = 10 mm, e<sub>2</sub> = 14 mm (book)', a: [A('M<sub>tot</sub>', 214.8, 'kNm')], w: '4384·(25 + 10 + 14)·10⁻³ = 214.8 kNm. <br><i>Teaching note:</i> with (5.34) 1/r<sub>0</sub> = ε<sub>yd</sub>/(0.45d) the curvature term gives e<sub>2</sub> ≈ 7.7 mm; the book\'s 14 mm corresponds to 0.25d. Check it yourself!', p: 94 },
      { t: 'Reinforcement from the interaction chart', q: 'μ = M/(bh²f<sub>cd</sub>), ν = N/(bhf<sub>cd</sub>); chart (d<sub>1</sub>/h = 0.10) gives ω<sub>tot</sub> = 0.20 → A<sub>s,tot</sub> = ω·bh·f<sub>cd</sub>/f<sub>yd</sub>', a: [A('μ', 0.086, '', 0.03), A('A<sub>s,tot</sub>', 2299, 'mm²'), A('A<sub>s,min</sub>', 1008, 'mm²')], w: '214.82·10⁶/(500³·20) = 0.086 ; 0.20·500²·20/435 = 2299 mm² → 8⌀20 (2513) ; 0.10·4384000/435 = 1008 mm²', p: 94 }
    ],
    v23: 'In EN 1992-1-1:2023 the nominal-curvature method moved to <b>Annex O</b> (1/r = k<sub>r</sub>k<sub>φ</sub>·2ε<sub>yd</sub>/(d − d′), e<sub>2</sub> = (1/r)l<sub>0</sub>²/c) and the imperfection e<sub>i</sub> = l<sub>0</sub>/400 for braced members. The column calculator opens with column B2.' });
  ex({ id: 'B-3.2.2d', book: 'B', sec: B3, n: '3.2.2.5', title: 'Shear walls — bracing and global second-order effects', p: [96, 98], tags: ['wall', 'column'], clause: 'EC2 5.8.3.3', calc: 'wall',
    given: 'Two walls 0.25 × 2.0 m plus a central core (I = 0.497 m⁴). Wall: M = 66.59 kNm, N = 2392.6 kN. Six storeys, L = 19 m, E<sub>cm</sub> = 33 GPa, γ<sub>cE</sub> = 1.2. Storey load 4553 kN.',
    steps: [
      { t: 'Wall inertia and share', q: 'I<sub>x</sub> = 0.25·2.0³/12 ; share = I<sub>wall</sub>/ΣI', a: [A('I<sub>x</sub>', 0.167, 'm⁴', 0.02), A('share', 0.20, '', 0.03)], w: '0.167 m⁴ ; 0.167/(2·0.167 + 0.497) = 0.20', p: 96 },
      { t: 'Is the wall cracked?', q: 'σ<sub>N</sub> = N/A and σ<sub>M</sub> = M/W (W = bh²/6)', a: [A('σ<sub>N</sub>', 4.78, 'MPa'), A('σ<sub>M</sub>', 0.40, 'MPa', 0.03)], w: '2.392/0.5 = 4.78 ; 0.06659/0.1667 = 0.40 → uncracked → k<sub>1</sub> = 2·0.31 = 0.62', p: 97 },
      { t: 'Global second-order criterion (5.18)', q: 'F<sub>V,Ed</sub> ≤ k<sub>1</sub>·n<sub>s</sub>/(n<sub>s</sub> + 1.6)·ΣE<sub>cd</sub>I<sub>c</sub>/L²', a: [A('limit', 30961, 'kN', 0.02), A('F<sub>V,Ed</sub>', 27318, 'kN')], w: '0.62·6/7.6·(33000/1.2)·0.83/19² = 30.96 MN ; 6·4553 = 27318 kN &lt; 30961 → ignore global 2nd order', p: 97 }
    ] });
  ex({ id: 'B-3.2.3', book: 'B', sec: B3, n: '3.2.3', title: 'Slab with embedded lighting elements (ribbed)', p: [98, 104], tags: ['slab', 'shear'], clause: 'EC2 5.3.1, 6.1, 6.2' });
  ex({ id: 'B-3.3.1', book: 'B', sec: B3, n: '3.3.1', title: 'SLS deflection by span/depth ratios', p: [104, 108], tags: ['slab', 'sls'], clause: 'EC2 7.4.2', calc: 'deflection-ld',
    given: 'Slab on beams, end span, K = 1.3, C25/30, ρ = 0.44 %, l = 6.0 m, d = 144 mm. M<sub>Ek,qp</sub> = 20.5 kNm/m, M<sub>Ed</sub> = 36.95 kNm/m, f<sub>yd</sub> = 435.',
    steps: [
      { t: 'Basic limit (7.16a)', q: 'l/d = K[11 + 1.5√f<sub>ck</sub>ρ<sub>0</sub>/ρ + 3.2√f<sub>ck</sub>(ρ<sub>0</sub>/ρ − 1)<sup>3/2</sup>]', a: [A('l/d', 26.4, '', 0.02)], w: '1.3·[11 + 8.52 + 0.81] = 26.4', p: 106 },
      { t: 'Correct for the real steel stress', q: 'σ<sub>s</sub> ≈ (M<sub>qp</sub>/M<sub>Ed</sub>)·f<sub>yd</sub> ; multiply by 310/σ<sub>s</sub>', a: [A('σ<sub>s</sub>', 241, 'MPa'), A('allowed l/d', 33.9, '', 0.02)], w: '20.5/36.95·435 = 241 MPa ; 26.4·310/241 = 33.9', p: 106 },
      { t: 'Actual slenderness and required steel', q: 'Clear span (6000 − 100 − 125)/144 ; extra steel = actual/allowed − 1', a: [A('actual l/d', 40.1, '', 0.02), A('extra steel', 18, '%', 0.1)], w: '5775/144 = 40.1 &gt; 33.9 → +18 % steel (ρ ≈ 0.52 %) or a refined calculation', p: 107 }
    ],
    v23: 'EN 1992-1-1:2023 (9.3.2): limiting L/d from Table 9.3 (interpolated in ρ), times factors for σ<sub>s</sub>, flanged sections and long spans — try it in the calculator.' });
  ex({ id: 'B-3.3.2', book: 'B', sec: B3, n: '3.3.2', title: 'SLS crack width (EN 1992-1-1:2004 method)', p: [108, 112], tags: ['slab', 'sls'], clause: 'EC2 7.3.4', calc: 'crack-width',
    given: 'Ribbed slab. Support: topping 50 mm acts in tension, A<sub>s</sub> = 1256 mm²/m (⌀20), c = 19 mm, σ<sub>s,qp</sub> = 0.597·0.73·435. Mid-span: rib b = 120 mm, h − d = 33 mm, A<sub>s</sub> = 226 mm² (⌀12), c = 29 mm, σ<sub>s,qp</sub> = 0.597·1.04·435. k<sub>t</sub> = 0.4, f<sub>ctm</sub> = 2.6, α<sub>e</sub> = 7, k<sub>1</sub> = 0.8.',
    steps: [
      { t: 'Support — ρ<sub>p,eff</sub> and s<sub>r,max</sub> (pure tension, k<sub>2</sub> = 1.0)', q: 's<sub>r,max</sub> = 3.4c + 0.425k<sub>1</sub>k<sub>2</sub>φ/ρ<sub>p,eff</sub>', a: [A('σ<sub>s</sub>', 190.2, 'MPa', 0.03), A('ρ<sub>p,eff</sub>', 2.51, '%'), A('s<sub>r,max</sub>', 335.3, 'mm')], w: '0.597·0.73·435 = 190 ; 1256/(1000·50) = 2.51 % ; 3.4·19 + 0.8·1.0·0.425·20/0.0251 = 335.3 mm', p: 111 },
      { t: 'Support — strain difference and w<sub>k</sub>', q: 'ε<sub>sm</sub> − ε<sub>cm</sub> = [σ<sub>s</sub> − k<sub>t</sub>f<sub>ct,eff</sub>(1 + α<sub>e</sub>ρ)/ρ]/E<sub>s</sub> ≥ 0.6σ<sub>s</sub>/E<sub>s</sub>', a: [A('ε<sub>sm</sub> − ε<sub>cm</sub>', 0.71e-3, '', 0.03), A('w<sub>k</sub>', 0.24, 'mm', 0.03)], w: '(190.2 − 0.4·2.6·1.176/0.0251)/200000 = 0.71·10⁻³ ; 335.3·0.71·10⁻³ = 0.24 mm &lt; 0.30 ✓', p: 111 },
      { t: 'Mid-span (bending, k<sub>2</sub> = 0.5)', q: 'h<sub>c,eff</sub> = 2.5(h − d) ; ρ = A<sub>s</sub>/(b·h<sub>c,eff</sub>) ; s<sub>r,max</sub> ; ε ; w<sub>k</sub>', a: [A('h<sub>c,eff</sub>', 82.5, 'mm'), A('ρ<sub>p,eff</sub>', 2.28, '%'), A('s<sub>r,max</sub>', 188.1, 'mm'), A('w<sub>k</sub>', 0.20, 'mm', 0.04)], w: '2.5·33 = 82.5 ; 226/(120·82.5) = 2.28 % ; 3.4·29 + 0.8·0.5·0.425·12/0.0228 = 188.1 ; ε = 1.09·10⁻³ ; w<sub>k</sub> = 0.20 mm ✓', p: 111 }
    ],
    v23: 'EN 1992-1-1:2023 (9.2.3) uses a mean spacing s<sub>r,m,cal</sub> and k<sub>w</sub> = 1.7, and the bond/geometry factors k<sub>fl</sub>, k<sub>b</sub>, k<sub>1/r</sub> — the crack-width calculator shows the new method.' });
  ex({ id: 'B-4.1', book: 'B', sec: B4, n: '4.1', title: 'Anchorage and lap lengths (tables)', p: [115, 119], tags: ['detailing'], clause: 'EC2 8.4, 8.7', calc: 'anchorage', preset: { cls: 'C25/30', phi: 16, ssd: 435, cx: 30, cy: 30, kcp: 1 },
    given: 'C25/30 (f<sub>ctk,0.05</sub> = 1.8 MPa), B500 (f<sub>yd</sub> = 435), good bond (η<sub>1</sub> = 1), ⌀16 (η<sub>2</sub> = 1). Table 4.1.3: l<sub>bd</sub> (beams/slabs, tension, good) = 561 mm.',
    steps: [
      { t: 'Ultimate bond stress', q: 'f<sub>bd</sub> = 2.25η<sub>1</sub>η<sub>2</sub>f<sub>ctd</sub>', a: [A('f<sub>ctd</sub>', 1.2, 'MPa'), A('f<sub>bd</sub>', 2.7, 'MPa')], w: '1.8/1.5 = 1.2 ; 2.25·1.2 = 2.7 MPa', p: 115 },
      { t: 'Basic required length', q: 'l<sub>b,rqd</sub> = (φ/4)(σ<sub>sd</sub>/f<sub>bd</sub>) with σ<sub>sd</sub> = 435 MPa', a: [A('l<sub>b,rqd</sub>', 644, 'mm', 0.01)], w: '16/4·435/2.7 = 644 mm (the compression column of Table 4.1.2 shows 646)', p: 116 },
      { t: 'Minimum anchorage', q: 'l<sub>b,min</sub> = max(0.3l<sub>b,rqd</sub>; 10φ; 100) in tension, max(0.6l<sub>b,rqd</sub>; 10φ; 100) in compression', a: [A('l<sub>b,min</sub> tension', 193, 'mm', 0.02), A('l<sub>b,min</sub> compression', 387, 'mm', 0.02)], w: '0.3·644 = 193 ; 0.6·644 = 387 mm', p: 116 },
      { t: 'Lap lengths from l<sub>bd</sub> = 561 mm', q: 'l<sub>0</sub> = α<sub>6</sub>l<sub>bd</sub>, α<sub>6</sub> = 1.0 / 1.15 / 1.4 / 1.5 for ρ<sub>1</sub> &lt; 25 / 33 / 50 / &gt; 50 %', a: [A('l<sub>0</sub> (33 %)', 645, 'mm', 0.01), A('l<sub>0</sub> (50 %)', 785, 'mm', 0.01), A('l<sub>0</sub> (&gt;50 %)', 841, 'mm', 0.01)], w: '561·1.15 = 645 ; 561·1.4 = 785 ; 561·1.5 = 841 mm (Table 4.1.6)', p: 117 }
    ],
    v23: 'EN 1992-1-1:2023 (11.4.2) has a single direct formula l<sub>bd</sub> = k<sub>lb</sub>k<sub>cp</sub>φ(σ<sub>sd</sub>/435)<sup>nσ</sup>(25/f<sub>ck</sub>)<sup>1/2</sup>(φ/20)<sup>1/3</sup>(1.5φ/c<sub>d</sub>)<sup>1/2</sup> and laps l<sub>sd</sub> = k<sub>ls</sub>l<sub>bd</sub> (k<sub>ls</sub> = 1.2) — no α<sub>1</sub>…α<sub>6</sub> anymore. The anchorage calculator opens with ⌀16 in C25/30.' });
  ex({ id: 'B-4.2.1', book: 'B', sec: B4, n: '4.2.1', title: 'Footing B2 — tie force, reinforcement, anchorage', p: [119, 125], tags: ['foundation', 'detailing'], clause: 'EC2 9.8.2', calc: 'pad-footing', preset: { cls: 'C25/30', fyk: 500, cx: 500, cy: 500, B: 2, L: 2, h: 800, c: 40, NEd: 5780, MEd: 0, Nk: 4130, qa: 1500, phi: 16 },
    given: 'Footing 2.0 × 2.0 × 0.80 m, column a = 500 mm, C25/30, B500, c<sub>nom</sub> = 40 mm, ⌀16. Max N<sub>Ed</sub> = 5780.18 kN (eccentricities ≈ 0). l<sub>bd</sub> = 500 mm (Table 4.1.2).',
    steps: [
      { t: 'Soil pressure', q: 'σ<sub>Ed</sub> = N<sub>Ed</sub>/(B′L′) ; net σ′<sub>Ed</sub> = σ<sub>Ed</sub> − 1.35·25·h', a: [A('σ<sub>Ed</sub>', 1445, 'kN/m²'), A('σ′<sub>Ed</sub>', 1418, 'kN/m²')], w: '5780.18/4 = 1445 ; 1445 − 1.35·25·0.80 = 1418 kN/m²', p: 121 },
      { t: 'Geometry of the tie model (9.8.2.2)', q: 'd = h − c − 1.5φ ; z<sub>i</sub> = 0.9d ; e = 0.15a', a: [A('d', 736, 'mm'), A('z<sub>i</sub>', 662, 'mm'), A('e', 75, 'mm')], w: '800 − 40 − 24 = 736 ; 0.9·736 = 662 ; 0.15·500 = 75 mm', p: 122 },
      { t: 'Maximum tie force', q: 'F<sub>s</sub>(x) = R(x)·z<sub>e</sub>/z<sub>i</sub>, R = σ′b x, z<sub>e</sub> = b/2 − 0.35a − x/2; maximum at x = b/2 − 0.35a', a: [A('x', 0.825, 'm'), A('F<sub>s,max</sub>', 1457.9, 'kN'), A('A<sub>s</sub>', 3353, 'mm²', 0.01)], w: 'F<sub>s</sub> = 2836x(0.825 − 0.5x)/0.662 → 1457.9 kN at x = 0.825 m ; 1457.9·10³/435 = 3353 mm² → 17⌀16', p: 122 },
      { t: 'Anchorage at the first crack (x<sub>min</sub> = h/2)', q: 'F<sub>s</sub>(0.40) and the needed l<sub>b</sub> = F<sub>s</sub>/(A<sub>s</sub>f<sub>yd</sub>)·l<sub>bd</sub>', a: [A('F<sub>s</sub>(x<sub>min</sub>)', 1071.0, 'kN'), A('l<sub>b</sub>', 360, 'mm')], w: '2836·0.4·(0.825 − 0.2)/0.662 = 1071 kN ; 1071/1485.7·500 = 360 mm ; 360 + 40 = 400 ≤ x<sub>min</sub> = 400 ✓ straight bars suffice', p: 122 }
    ],
    v23: 'The 2023 code keeps the strut-and-tie approach for footings (and adds punching with the 0.5d<sub>v</sub> perimeter and soil-pressure deduction, 8.4). The pad-footing calculator opens with footing B2.' });
  ex({ id: 'B-4.2.2', book: 'B', sec: B4, n: '4.2.2', title: 'Detailing of beams (axis 2 and axis B)', p: [126, 132], tags: ['beam', 'detailing'], clause: 'EC2 9.2' });
  ex({ id: 'B-4.2.3', book: 'B', sec: B4, n: '4.2.3', title: 'Detailing of slabs', p: [133, 134], tags: ['slab', 'detailing'], clause: 'EC2 9.3' });
  ex({ id: 'B-4.2.4', book: 'B', sec: B4, n: '4.2.4', title: 'Detailing of columns', p: [135, 140], tags: ['column', 'detailing'], clause: 'EC2 9.5' });
  ex({ id: 'B-5.1', book: 'B', sec: B5, n: '5.1–5.3', title: 'Geotechnical data and the three design approaches', p: [143, 149], tags: ['geotech', 'foundation', 'actions'], clause: 'EN 1997-1' });
  ex({ id: 'B-5.4', book: 'B', sec: B5, n: '5.4', title: 'Foundation of column B2 — bearing and sliding', p: [150, 151], tags: ['geotech', 'foundation'], clause: 'EN 1997-1' });
  ex({ id: 'B-5.5', book: 'B', sec: B5, n: '5.5', title: 'Settlements (SLS)', p: [152, 156], tags: ['geotech', 'foundation'], clause: 'EN 1997-1/2' });
  ex({ id: 'B-6.2', book: 'B', sec: B6, n: '6.1–6.2', title: 'Fire: material properties and members', p: [159, 168], tags: ['fire'], clause: 'EN 1992-1-2' });
  ex({ id: 'B-6.3', book: 'B', sec: B6, n: '6.3', title: 'Fire: tabulated data (column, beam, slab)', p: [169, 174], tags: ['fire'], clause: 'EN 1992-1-2 §5' });
  ex({ id: 'B-6.4', book: 'B', sec: B6, n: '6.4–6.6', title: 'Fire: simplified calculation methods', p: [174, 182], tags: ['fire'], clause: 'EN 1992-1-2 §4' });

  EC.EXAMPLES = X;
  EC.exById = id => X.find(e => e.id === id);
  EC.EX_TAGS = { beam: 'Beams', slab: 'Slabs', column: 'Columns', wall: 'Walls', foundation: 'Foundations', shear: 'Shear & punching', torsion: 'Torsion', stm: 'Strut-and-tie', sls: 'Serviceability', detailing: 'Detailing', durability: 'Durability / cover', actions: 'Actions & combinations', prestress: 'Prestressed', analysis: 'Analysis', geotech: 'Geotechnics', fire: 'Fire', lwac: 'Lightweight concrete' };
})(window.EC);
