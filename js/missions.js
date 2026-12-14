/* Design missions: goal-seeking puzzles on top of the calculators.
   A mission locks most inputs, leaves 1–2 controls free, and asks for the lightest / largest / exact design.
   The optimum is found automatically by scanning the free parameters with the calculator itself. */
(function (EC) {
  'use strict';
  const $ = EC.$, $$ = EC.$$, esc = EC.esc;
  const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').trim();

  /* ---------------- mission data ----------------
     goal.type: 'min' | 'max' (of free param goal.k) | 'minout' (minimise an output) | 'target' (drive an output to a value) | 'band' (utilisation of check goal.i within [lo, hi])
     cond: 'all' (every check passes) or a list of: index (check passes) | {i, u:true} (η ≤ 1 even for info checks) | {out, le|ge: number | 'other output label'} */
  const M = [];
  const mi = o => M.push(o);
  const BASE = { cls: 'C30/37', fyk: 500 };

  // ---- beams
  mi({ id: 'bb-min-h', calc: 'beam-bending', lvl: 1, title: 'Shallowest beam for 4⌀20',
    story: 'A 300 mm wide beam must carry M<sub>Ed</sub> with exactly <b>4⌀20</b> bottom bars. Architects want it as shallow as possible. Find the <b>smallest height h</b> that still passes every check.',
    fix: Object.assign({}, BASE, { b: 300, c: 30, phiw: 8, phi: 20, n: 4, nl: 1, xi: 0.45 }), vary: { MEd: [180, 360] }, start: { h: 900 }, free: ['h'],
    goal: { type: 'min', k: 'h' }, cond: 'all',
    hint: 'Drag h down and watch the stress block and the strain diagram. When the lever arm z gets too short, M<sub>Rd</sub> drops below M<sub>Ed</sub>, or x/d passes the ductility limit.',
    learn: 'M<sub>Rd</sub> ≈ A<sub>s</sub>f<sub>yd</sub>·z and z ≈ d − 0.4x. With a fixed amount of steel, depth is the cheapest way to gain resistance. Below the optimum, either the steel stops yielding (x/d too high, compression steel needed) or M<sub>Rd</sub> &lt; M<sub>Ed</sub>.' });
  mi({ id: 'bb-bars', calc: 'beam-bending', lvl: 2, title: 'Lightest bar arrangement',
    story: 'Section 300 × 550 is fixed. Choose the <b>bar diameter and number of bars</b> so that the beam passes all checks with the <b>least steel area A<sub>s,prov</sub></b>.',
    fix: Object.assign({}, BASE, { b: 300, h: 550, c: 30, phiw: 8, nl: 1, xi: 0.45 }), vary: { MEd: [200, 380] }, start: { phi: 32, n: 6 }, free: ['phi', 'n'], opts: { phi: [12, 14, 16, 20, 25, 28, 32] },
    goal: { type: 'minout', out: 'As,prov' }, cond: 'all',
    hint: 'Start from A<sub>s,req</sub> in Key results. Then look for a combination n·π⌀²/4 just above it. Watch the clear-spacing check: too many big bars do not fit in one layer.',
    learn: 'A good arrangement sits just above A<sub>s,req</sub> and still respects the minimum clear spacing (11.2) and A<sub>s,min</sub>. Many small bars also help crack control, but they must fit in the width.' });
  mi({ id: 'bb-xlim', calc: 'beam-bending', lvl: 2, title: 'Reach the ductility limit x/d = 0.45',
    story: 'For this 300 × 600 section, find the design moment at which the neutral axis depth reaches <b>x/d = 0.45</b>, the usual ductility limit. Above it, compression steel is needed.',
    fix: Object.assign({}, BASE, { b: 300, h: 600, c: 30, phiw: 8, phi: 25, n: 5, nl: 1, xi: 0.45 }), vary: { b: [250, 400] }, start: { MEd: 150 }, free: ['MEd'],
    goal: { type: 'target', out: 'x/d (design)', v: 0.45, tol: 0.006 }, cond: [],
    hint: 'Increase M<sub>Ed</sub> and watch the compression block grow and the steel strain shrink. x/d = 0.45 corresponds to μ ≈ 0.30 for the 0.8x block.',
    learn: 'μ = M<sub>Ed</sub>/(bd²f<sub>cd</sub>) = 0.8ξ(1 − 0.4ξ). At ξ = 0.45 this gives μ<sub>lim</sub> ≈ 0.295, so M<sub>lim</sub> ≈ 0.295·b·d²·f<sub>cd</sub>.' });
  mi({ id: 'bb-band', calc: 'beam-bending', lvl: 3, title: 'Efficient beam: 90–100 % utilised',
    story: 'Use <b>height and number of ⌀20 bars</b> together so that the bending check is between <b>η = 0.90 and 1.00</b> and every other check passes.',
    fix: Object.assign({}, BASE, { b: 300, c: 30, phiw: 8, phi: 20, nl: 1, xi: 0.45 }), vary: { MEd: [220, 420] }, start: { h: 1000, n: 8 }, free: ['h', 'n'],
    goal: { type: 'band', i: 0, lo: 0.9, hi: 1.0 }, cond: 'all',
    hint: 'First pick n so that A<sub>s</sub> is close to A<sub>s,req</sub>, then fine-tune h. Each bar is a big jump in η, while h changes it gradually.',
    learn: 'In practice, the depth comes from deflection or architecture and the steel is then fitted. Two free variables usually give many good answers, so that is a design space rather than one solution.' });
  mi({ id: 'tb-max', calc: 't-beam', lvl: 1, title: 'How strong is this T-beam?',
    story: 'The T-beam is fixed, including its reinforcement. Find the <b>largest M<sub>Ed</sub></b> it can carry.',
    fix: Object.assign({}, BASE, { bw: 300, h: 650, hf: 180, bi: 1700, l0: 6.8, c: 30, phiw: 10, phi: 25 }), vary: { n: [3, 6] }, start: { MEd: 200 }, free: ['MEd'],
    goal: { type: 'max', k: 'MEd' }, cond: [0],
    hint: 'Raise M<sub>Ed</sub> until η reaches 1. With a wide flange, the compression block stays inside the flange, so the resistance depends almost only on the steel.',
    learn: 'With the block inside the flange, M<sub>Rd</sub> = A<sub>s</sub>f<sub>yd</sub>(d − 0.4x) and x is tiny, so z ≈ 0.95d or more. The flange is very efficient in sagging.' });
  mi({ id: 'bs-maxs', calc: 'beam-shear', lvl: 1, title: 'Widest link spacing',
    story: 'Links are ⌀8 with two legs. Find the <b>largest spacing s</b> that passes all shear checks.',
    fix: Object.assign({}, BASE, { Dl: 16, bw: 300, d: 540, phil: 20, nl: 4, MEd: 0, NEd: 0, cot: 2.5, cotmin: 2.5, phiw: 8, legs: 2 }), vary: { VEd: [180, 380] }, start: { s: 100 }, free: ['s'],
    goal: { type: 'max', k: 's' }, cond: 'all',
    hint: 'Two checks compete: link yielding (needs small s) and the maximum spacing 0.75d. A minimum link ratio also applies.',
    learn: 'τ<sub>Rd,sy</sub> = ρ<sub>w</sub>f<sub>ywd</sub>cotθ with ρ<sub>w</sub> = A<sub>sw</sub>/(b<sub>w</sub>s): halving s doubles the resistance. Above a certain shear, the strut (τ<sub>Rd,max</sub>) governs, and no amount of links helps.' });
  mi({ id: 'bs-nolinks', calc: 'beam-shear', lvl: 1, title: 'How much shear without links?',
    story: 'Find the <b>largest V<sub>Ed</sub></b> this beam can carry <b>without shear reinforcement</b> (τ<sub>Ed</sub> ≤ τ<sub>Rd,c</sub>).',
    fix: Object.assign({}, BASE, { Dl: 16, bw: 300, d: 540, phil: 20, MEd: 0, NEd: 0, cot: 2.5, cotmin: 2.5, phiw: 8, legs: 2, s: 200 }), vary: { nl: [2, 6] }, start: { VEd: 400 }, free: ['VEd'],
    goal: { type: 'max', k: 'VEd' }, cond: [{ i: 0, u: true }],
    hint: 'τ<sub>Rd,c</sub> grows only with the cube root of ρ<sub>l</sub>·f<sub>ck</sub>·d<sub>dg</sub>/d, so more longitudinal bars help a little.',
    learn: 'V<sub>Rd,c</sub> = τ<sub>Rd,c</sub>·b<sub>w</sub>·z with τ<sub>Rd,c</sub> = (0.66/γ<sub>V</sub>)(100ρ<sub>l</sub>f<sub>ck</sub>d<sub>dg</sub>/d)<sup>1/3</sup> ≥ τ<sub>Rdc,min</sub>.' });
  mi({ id: 'bs-d', calc: 'beam-shear', lvl: 2, title: 'Deep enough to skip the links',
    story: 'V<sub>Ed</sub> is given. Find the <b>smallest effective depth d</b> for which the beam needs <b>no shear links</b>.',
    fix: Object.assign({}, BASE, { Dl: 16, bw: 300, phil: 20, nl: 4, MEd: 0, NEd: 0, cot: 2.5, cotmin: 2.5, phiw: 8, legs: 2, s: 200 }), vary: { VEd: [70, 120] }, start: { d: 250 }, free: ['d'],
    goal: { type: 'min', k: 'd' }, cond: [{ i: 0, u: true }],
    hint: 'A deeper section lowers τ<sub>Ed</sub> = V/(b<sub>w</sub>z), but the size effect (d<sub>dg</sub>/d)<sup>1/3</sup> and the smaller ρ<sub>l</sub> work against you.',
    learn: 'Because of the size effect, deeper members have a lower shear strength per unit area, so you need more depth than simple proportion suggests.' });
  // ---- slabs
  mi({ id: 'sl-min-h', calc: 'slab-oneway', lvl: 1, title: 'Thinnest one-way slab',
    story: 'Bars ⌀12 at 150 mm are fixed. Find the <b>thinnest slab h</b> that passes bending, shear, minimum steel and <b>deflection (l/d)</b>.',
    fix: Object.assign({}, BASE, { Dl: 16, sys: 1, c: 25, g2: 1.5, q: 3, gG: 1.35, gQ: 1.5, phi: 12, s: 150 }), vary: { L: [3.5, 6] }, start: { h: 350 }, free: ['h'],
    goal: { type: 'min', k: 'h' }, cond: 'all',
    hint: 'For slabs, deflection (l/d) usually governs before bending. Watch the l/d check bar.',
    learn: 'The limiting l/d (Table 9.3) depends on the system and on ρ. A thinner slab has a higher ρ (same steel) and so a lower l/d limit, which is a double penalty.' });
  mi({ id: 'sl-max-s', calc: 'slab-oneway', lvl: 1, title: 'Widest bar spacing in the slab',
    story: 'The slab (end span) is 220 mm thick with ⌀10 bars. Find the <b>largest bar spacing s</b> that still passes everything.',
    fix: Object.assign({}, BASE, { Dl: 16, sys: 2, h: 220, c: 25, g2: 1.5, q: 3, gG: 1.35, gQ: 1.5, phi: 10 }), vary: { L: [3, 3.9] }, start: { s: 100 }, free: ['s'],
    goal: { type: 'max', k: 's' }, cond: 'all',
    hint: 'Bending, A<sub>s,min</sub>, the maximum spacing rule and deflection all depend on s. Find the one that governs.',
    learn: 'Maximum bar spacing in slabs (12.3) limits s regardless of strength. Wide spacing also makes cracks wider.' });
  mi({ id: 'sl-span', calc: 'slab-oneway', lvl: 2, title: 'Longest span for a 180 mm slab',
    story: 'h = 180 mm with ⌀12/150. Find the <b>longest span L</b> that passes all checks.',
    fix: Object.assign({}, BASE, { Dl: 16, h: 180, c: 25, g2: 1.5, q: 3, gG: 1.35, gQ: 1.5, phi: 12, s: 150 }), vary: { sys: [1, 3] }, start: { L: 2.5 }, free: ['L'],
    goal: { type: 'max', k: 'L' }, cond: 'all',
    hint: 'Moments grow with L², but the l/d limit is linear in L. Which governs here?',
    learn: 'Continuity (end or interior span) raises the allowed span a lot, through both smaller moments and a higher l/d factor.' });
  mi({ id: 'pu-h', calc: 'punching', lvl: 1, title: 'Flat slab without punching reinforcement',
    story: 'Internal column 400 × 400. Find the <b>thinnest slab h</b> that resists punching <b>without studs</b> (τ<sub>Ed</sub> ≤ τ<sub>Rd,c</sub>).',
    fix: Object.assign({}, BASE, { Dl: 16, c: 25, phi: 16, sb: 125, col: 'int', c1: 400, c2: 400, be: 0, sys: 'studs', phiw: 10, sr: 150, nrail: 12, cv: 30 }), vary: { VEd: [450, 900] }, start: { h: 450 }, free: ['h'],
    goal: { type: 'min', k: 'h' }, cond: [{ i: 0, u: true }],
    hint: 'A thicker slab increases d<sub>v</sub>: the control perimeter b<sub>0.5</sub> gets longer and τ<sub>Ed</sub> = βV/(b<sub>0.5</sub>d<sub>v</sub>) falls. k<sub>pb</sub> changes too, so watch the plan drawing.',
    learn: 'τ<sub>Rd,c</sub> = 0.6/γ<sub>V</sub>·k<sub>pb</sub>(100ρf<sub>ck</sub>d<sub>dg</sub>/d<sub>v</sub>)<sup>1/3</sup>. Thickness is the most effective way to avoid shear reinforcement in flat slabs.' });
  mi({ id: 'pu-col', calc: 'punching', lvl: 2, title: 'Smallest square column for no studs',
    story: 'Slab h = 260 mm. Find the <b>smallest square column</b> (c<sub>2</sub> follows c<sub>1</sub>) for which no punching reinforcement is needed.',
    fix: Object.assign({}, BASE, { Dl: 16, h: 260, c: 25, phi: 16, sb: 125, col: 'int', be: 0, sys: 'studs', phiw: 10, sr: 150, nrail: 12, cv: 30 }), vary: { VEd: [470, 640] }, start: { c1: 1000 }, free: ['c1'], tie: { c2: 'c1' },
    goal: { type: 'min', k: 'c1' }, cond: [{ i: 0, u: true }],
    hint: 'A larger column lengthens the perimeter, but it also lowers k<sub>pb</sub> (less shear-gradient benefit). The gain is less than proportional.',
    learn: 'k<sub>pb</sub> = 3.6√(1 − b<sub>0</sub>/b<sub>0.5</sub>), limited to 1.0–2.5. Small columns get a strength bonus from the steep shear gradient around them.' });
  mi({ id: 'pu-sr', calc: 'punching', lvl: 2, title: 'Stud rails: widest radial spacing',
    story: 'Punching reinforcement is needed. With ⌀10 studs on 16 rails, find the <b>largest radial spacing s<sub>r</sub></b> that satisfies all checks with reinforcement.',
    fix: Object.assign({}, BASE, { Dl: 16, h: 260, c: 25, phi: 16, sb: 125, col: 'int', c1: 400, c2: 400, be: 0, sys: 'studs', phiw: 10, nrail: 16, cv: 30 }), vary: { VEd: [750, 900] }, start: { sr: 60 }, free: ['sr'],
    goal: { type: 'max', k: 'sr' }, cond: [1, 2, 3, 4],
    hint: 'The detailing limit s<sub>r</sub> ≤ 0.75d<sub>v</sub> and the resistance τ<sub>Rd,cs</sub> (which needs a dense stud layout) both limit s<sub>r</sub>.',
    learn: 'η<sub>s</sub> is proportional to ρ<sub>w</sub> ∝ A<sub>sw</sub>/(s<sub>r</sub>·s<sub>t</sub>), so the spacing directly scales the steel contribution.' });
  // ---- columns & walls
  mi({ id: 'co-min-b', calc: 'column', lvl: 2, title: 'Smallest square column',
    story: 'Find the <b>smallest square column</b> (h follows b) with 3⌀20 per face that passes the N–M interaction and the reinforcement limits.',
    fix: Object.assign({}, BASE, { c: 30, phiw: 8, phi: 20, nb: 3, ns: 0, M02: 60, M01: 20, l: 4, k0: 1, braced: 1, phc: 1 }), vary: { NEd: [1200, 2600] }, start: { b: 700 }, free: ['b'], tie: { h: 'b' }, scan: { b: [200, 800] },
    goal: { type: 'min', k: 'b' }, cond: 'all',
    hint: 'Watch the design point move relative to the N–M curve. A smaller section increases the slenderness, so second-order moments grow too.',
    learn: 'Slender columns lose capacity twice: the resistance curve shrinks, and M<sub>Ed</sub> grows through M<sub>2</sub> = N·e<sub>2</sub> (Annex O).' });
  mi({ id: 'co-maxN', calc: 'column', lvl: 1, title: 'Maximum axial load',
    story: 'The 400 × 400 column is fixed. Find the <b>largest N<sub>Ed</sub></b> it can carry with the given end moments.',
    fix: Object.assign({}, BASE, { b: 400, h: 400, c: 30, phiw: 8, phi: 20, nb: 3, ns: 0, M02: 60, M01: 20, k0: 1, braced: 1, phc: 1 }), vary: { l: [3, 6] }, start: { NEd: 500 }, free: ['NEd'], scan: { NEd: [1000, 6000, 100] },
    goal: { type: 'max', k: 'NEd', tolSteps: 5 }, cond: [0],
    hint: 'Push N<sub>Ed</sub> up and watch the design point climb towards the top of the N–M diagram.',
    learn: 'Near the top of the diagram, a small extra moment costs a lot of axial capacity. Imperfections and second-order effects (e<sub>i</sub>, e<sub>2</sub>) matter most here.' });
  mi({ id: 'co-short', calc: 'column', lvl: 2, title: 'Tallest column that is still short',
    story: 'Find the <b>largest clear height l</b> for which the column is still not slender (λ ≤ λ<sub>lim</sub>, so second-order effects can be ignored).',
    fix: Object.assign({}, BASE, { b: 400, h: 400, c: 30, phiw: 8, phi: 20, nb: 3, ns: 0, M02: 60, M01: 20, k0: 1, braced: 1, phc: 1 }), vary: { NEd: [900, 2600] }, start: { l: 9 }, free: ['l'], scan: { l: [1, 12, 0.25] },
    goal: { type: 'max', k: 'l' }, cond: [{ out: 'λ', le: 'λlim' }],
    hint: 'λ = l<sub>0</sub>/i grows linearly with l. λ<sub>lim</sub> = 20ABC/√n depends on the axial load ratio n.',
    learn: 'A higher axial load (larger n) lowers λ<sub>lim</sub>, so heavily loaded columns become "slender" at smaller heights.' });
  mi({ id: 'wa-t', calc: 'wall', lvl: 1, title: 'Thinnest wall',
    story: 'Find the <b>thinnest wall t</b> that passes all checks for the given load per metre.',
    fix: { cls: 'C30/37', fyk: 500 }, vary: { NEd: [600, 1600] }, start: { t: 400 }, free: ['t'],
    goal: { type: 'min', k: 't' }, cond: 'all',
    hint: 'Thin walls are slender: watch λ against λ<sub>lim</sub> and the second-order moment.',
    learn: 'Walls are usually governed by slenderness and minimum reinforcement, not by the section strength.' });
  // ---- foundations
  mi({ id: 'pf-B', calc: 'pad-footing', lvl: 1, title: 'Smallest square footing (bearing)',
    story: 'Find the <b>smallest square footing</b> (L follows B) for which the soil pressure is acceptable and the footing stays in full contact.',
    fix: Object.assign({}, BASE, { Dl: 20, cx: 400, cy: 400, h: 800, c: 50, NEd: 2400, phi: 16, s: 150 }), vary: { Nk: [1300, 2400], qa: [250, 450] }, start: { B: 4.5 }, free: ['B'], tie: { L: 'B' },
    goal: { type: 'min', k: 'B' }, cond: [0, 6],
    hint: 'The pressure includes the eccentricity e = M/N: watch the trapezoidal pressure diagram, and keep e ≤ B/6.',
    learn: 'q<sub>max</sub> = N/(BL)·(1 + 6e/B). The area needed is driven by the characteristic loads and the allowable pressure, not by ULS.' });
  mi({ id: 'pf-h', calc: 'pad-footing', lvl: 2, title: 'Thinnest footing',
    story: 'The plan size is fixed. Find the <b>smallest thickness h</b> that passes bending, shear and punching <b>without shear reinforcement</b>.',
    fix: Object.assign({}, BASE, { Dl: 20, cx: 400, cy: 400, B: 2.6, L: 2.6, c: 50, MEd: 120, Nk: 1750, qa: 350, phi: 16, s: 150 }), vary: { NEd: [1800, 2800] }, start: { h: 1200 }, free: ['h'],
    goal: { type: 'min', k: 'h' }, cond: 'all',
    hint: 'In footings, punching or one-way shear usually sets the thickness. Look at which bar reaches 1 first.',
    learn: 'Footings are designed thick enough to avoid shear reinforcement. EN 1992-1-1:2023 lets you deduct the soil reaction inside the control perimeter.' });
  // ---- SLS & detailing
  mi({ id: 'cw-n', calc: 'crack-width', lvl: 1, title: 'Bars for 0.3 mm cracks',
    story: 'With ⌀16 bars, find the <b>smallest number of bars</b> that keeps w<sub>k,cal</sub> within the limit and passes the other checks.',
    fix: Object.assign({}, BASE, { phc: 2, b: 300, h: 600, c: 40, phi: 16, kt: 0.4, kb: 0.9, wlim: 0.3, cdur: 25 }), vary: { Mqp: [90, 180] }, start: { n: 12 }, free: ['n'],
    goal: { type: 'min', k: 'n' }, cond: 'all',
    hint: 'Fewer bars mean a higher steel stress σ<sub>s</sub> and a wider crack spacing. Both make cracks wider.',
    learn: 'w<sub>k</sub> ∝ s<sub>r</sub>·σ<sub>s</sub>/E<sub>s</sub>. Crack control often needs more steel than ULS.' });
  mi({ id: 'cw-M', calc: 'crack-width', lvl: 1, title: 'Moment for a 0.3 mm crack',
    story: 'The reinforcement is 4⌀20. Find the <b>largest quasi-permanent moment M<sub>qp</sub></b> that keeps cracks within the limit.',
    fix: Object.assign({}, BASE, { phc: 2, b: 300, h: 600, c: 40, phi: 20, n: 4, kt: 0.4, kb: 0.9, wlim: 0.3, cdur: 25 }), vary: { c: [30, 50] }, start: { Mqp: 60 }, free: ['Mqp'],
    goal: { type: 'max', k: 'Mqp' }, cond: [0],
    hint: 'w<sub>k</sub> grows almost linearly with M through σ<sub>s</sub>. Cover adds to the crack spacing.',
    learn: 'A larger cover increases s<sub>r</sub> = 1.5c + …, so durability cover and crack width pull in opposite directions.' });
  mi({ id: 'de-d', calc: 'deflection-ld', lvl: 1, title: 'Minimum effective depth for deflection',
    story: 'Find the <b>smallest effective depth d</b> that satisfies the span/depth limit (Table 9.3).',
    fix: {}, vary: { lmax: [5, 9] }, start: { d: 600 }, free: ['d'],
    goal: { type: 'min', k: 'd' }, cond: 'all',
    hint: 'd<sub>req</sub> is shown in Key results, but try to find it by dragging first!',
    learn: 'Limiting l/d values are deemed to satisfy the deflection limits (span/250, span/500) without a calculation.' });
  mi({ id: 'an-c', calc: 'anchorage', lvl: 2, title: 'Cover that shortens the anchorage',
    story: '⌀20 bar in C30/37 with the design stress σ<sub>sd</sub> given. Find the <b>smallest cover</b> (side cover follows bottom cover) that gives <b>l<sub>bd</sub> ≤ 700 mm</b>.',
    fix: { cls: 'C30/37', phi: 20, cs: 150, kcp: 1, klb: 50, kls: 1.2 }, vary: { ssd: [330, 435] }, start: { cy: 120 }, free: ['cy'], scan: { cy: [20, 150] }, tie: { cx: 'cy' },
    goal: { type: 'min', k: 'cy' }, cond: [{ out: 'lbd', le: 700 }],
    hint: 'l<sub>bd</sub> ∝ (1.5φ/c<sub>d</sub>)<sup>1/2</sup>: more confinement means shorter anchorage, up to the limits on c<sub>d</sub>.',
    learn: 'EN 1992-1-1:2023 (11.3): l<sub>bd</sub> = k<sub>lb</sub>k<sub>cp</sub>φ(σ<sub>sd</sub>/435)<sup>nσ</sup>(25/f<sub>ck</sub>)<sup>1/2</sup>(φ/20)<sup>1/3</sup>(1.5φ/c<sub>d</sub>)<sup>1/2</sup>.' });
  mi({ id: 'be-a1', calc: 'bearing', lvl: 2, title: 'Spread the load: distribution area',
    story: 'A bearing plate presses on concrete. Find the <b>smallest square distribution area a<sub>1</sub> = b<sub>1</sub></b> that resists F<sub>Ed</sub>.',
    fix: { cls: 'C30/37', a0: 200, b0: 200, ea: 0, eb: 0 }, vary: { FEd: [1300, 2200] }, start: { a1: 2000 }, free: ['a1'], tie: { b1: 'a1' },
    goal: { type: 'min', k: 'a1' }, cond: [0],
    hint: 'σ<sub>Rdu</sub> grows with √(A<sub>c1</sub>/A<sub>c0</sub>), but is capped at ν<sub>part</sub>·f<sub>cd</sub>.',
    learn: 'Partially loaded areas gain strength from the surrounding concrete (8.6), up to a factor of 3 on f<sub>cd</sub>.' });
  mi({ id: 'in-s', calc: 'interface', lvl: 2, title: 'Interface links: widest spacing',
    story: 'Precast beam with a cast-in-place topping. Find the <b>largest link spacing s</b> that makes the interface shear check pass.',
    fix: {}, vary: { VEd: [120, 260] }, start: { s: 60 }, free: ['s'],
    goal: { type: 'max', k: 's' }, cond: [0],
    hint: 'Links crossing the joint add a friction-clamping term ρf<sub>yd</sub>(μ sinα + cosα).',
    learn: 'τ<sub>Rdi</sub> = c<sub>v1</sub>√f<sub>ck</sub>/γ<sub>C</sub> + μ<sub>v</sub>σ<sub>n</sub> + ρ<sub>i</sub>f<sub>yd</sub>(μ<sub>v</sub> sinα + cosα) ≤ ν f<sub>cd</sub>.' });

  EC.MISSIONS = M;
  EC.missionById = id => M.find(x => x.id === id);

  /* ---------------- engine helpers ---------------- */
  const dec = st => { const s = String(st); return s.includes('.') ? s.split('.')[1].length : 0; };
  const snap = (v, p) => { v = Math.round(v / p.step) * p.step; v = Math.min(p.max, Math.max(p.min, v)); return +v.toFixed(dec(p.step)); };
  const prm = (m, k) => m.params.find(p => p.k === k);
  const outVal = (r, label) => { const o = (r.out || []).find(o => strip(o.l) === label) || (r.out || []).find(o => strip(o.l).startsWith(label)); return o && typeof o.v === 'number' ? o.v : NaN; };
  const passes = c => (c.ok != null ? c.ok : c.u <= 1.0001);
  function condItems(ms, r) {
    const cs = r.checks || [];
    if (ms.cond === 'all') return cs.map((c, i) => ({ l: strip(EC.T(c.l)), ok: passes(c), u: c.u }));
    return ms.cond.map(c => {
      if (typeof c === 'number') { const k = cs[c]; return k ? { l: strip(EC.T(k.l)), ok: passes(k), u: k.u } : { l: '?', ok: false }; }
      if (c.i != null) { const k = cs[c.i]; return k ? { l: strip(EC.T(k.l)), ok: k.u <= 1.0001, u: k.u } : { l: '?', ok: false }; }
      const a = outVal(r, c.out), lim = c.le != null ? c.le : c.ge;
      const b = typeof lim === 'number' ? lim : outVal(r, lim);
      const ok = c.le != null ? a <= b + 1e-9 : a >= b - 1e-9;
      return { l: `${c.out} ${c.le != null ? '≤' : '≥'} ${typeof lim === 'number' ? lim : lim}  (${EC.f(a, 1)} vs ${EC.f(b, 1)})`, ok };
    });
  }
  const feasible = (ms, r) => condItems(ms, r).every(x => x.ok);
  function applyTie(ms, s) { Object.entries(ms.tie || {}).forEach(([k, src]) => { s[k] = s[src]; }); }
  function values(m, ms, k) {
    const p = prm(m, k);
    if (p.type === 'select') { const all = p.options.map(o => typeof o === 'object' ? o.v : o); return ms.opts && ms.opts[k] ? all.filter(v => ms.opts[k].includes(v)) : all; }
    const sc = ms.scan && ms.scan[k], lo = sc ? sc[0] : p.min, hi = sc ? sc[1] : p.max;
    let st = sc && sc[2] ? sc[2] : p.step; while ((hi - lo) / st > 400) st *= 2;
    const r = []; for (let v = lo; v <= hi + 1e-9; v += st) r.push(+v.toFixed(Math.max(dec(p.step), dec(st))));
    return r;
  }
  function measure(m, ms, r, s) {
    const g = ms.goal;
    if (g.type === 'min' || g.type === 'max') return s[g.k];
    if (g.type === 'minout' || g.type === 'target') return outVal(r, g.out);
    if (g.type === 'band') { const c = (r.checks || [])[g.i]; return c ? c.u : NaN; }
  }
  /* exhaustive search over the free parameters for the best feasible design */
  function solve(m, ms, base) {
    const lists = ms.free.map(k => values(m, ms, k));
    let best = null, n = 0;
    const g = ms.goal;
    const score = v => g.type === 'min' || g.type === 'minout' ? v : g.type === 'max' ? -v : g.type === 'target' ? Math.abs(v - g.v) : (v >= g.lo && v <= g.hi ? -v : Infinity);
    (function rec(i, s) {
      if (n > 6000) return;
      if (i === lists.length) {
        n++; applyTie(ms, s);
        let r; try { r = m.compute(Object.assign({}, s)); } catch (e) { return; }
        if (!feasible(ms, r)) return;
        const v = measure(m, ms, r, s); if (!isFinite(v)) return;
        const sc = score(v);
        if (!isFinite(sc)) return;
        if (!best || sc < best.sc - 1e-12) best = { sc, v, s: Object.fromEntries(ms.free.map(k => [k, s[k]])) };
        return;
      }
      lists[i].forEach(v => { s[ms.free[i]] = v; rec(i + 1, s); });
    })(0, Object.assign({}, base));
    // refine a coarse scan of a single numeric parameter at its native step
    if (best && ms.free.length === 1) {
      const k = ms.free[0], p = prm(m, k), L = lists[0], st = L.length > 1 ? L[1] - L[0] : 0;
      if (p.type !== 'select' && st > p.step * 1.5) {
        for (let v = best.s[k] - st; v <= best.s[k] + st + 1e-9; v += p.step) {
          const x = snap(v, p), s = Object.assign({}, base, { [k]: x }); applyTie(ms, s);
          let r; try { r = m.compute(Object.assign({}, s)); } catch (e) { continue; }
          if (!feasible(ms, r)) continue;
          const mv = measure(m, ms, r, s); if (!isFinite(mv)) continue; const sc = score(mv);
          if (isFinite(sc) && sc < best.sc - 1e-12) best = { sc, v: mv, s: { [k]: x } };
        }
      }
    }
    return best;
  }
  function judge(m, ms, r, s, best) {
    const items = condItems(ms, r), ok = items.every(x => x.ok), g = ms.goal, v = measure(m, ms, r, s);
    if (!ok) return { ok: false, safe: false, items, v };
    if (!best) return { ok: true, safe: true, items, v };
    if (g.type === 'min' || g.type === 'max') {
      const p = prm(m, g.k), tol = (g.tolSteps || 0) * p.step + 1e-9;
      return { ok: g.type === 'min' ? v <= best.v + tol : v >= best.v - tol, safe: true, items, v };
    }
    if (g.type === 'minout') return { ok: v <= best.v * 1.0001 + 1e-9, safe: true, items, v };
    if (g.type === 'target') return { ok: Math.abs(v - g.v) <= Math.max(g.tol, best.sc + 1e-9), safe: true, items, v };
    if (g.type === 'band') return { ok: v >= g.lo - 1e-9 && v <= g.hi + 1e-9, safe: true, items, v };
  }
  const goalText = (m, ms) => {
    const g = ms.goal, lab = k => strip(EC.T((prm(m, k) || {}).label || k));
    if (EC.isHe && EC.isHe()) {
      if (g.type === 'min') return `מזער את <b>${lab(g.k)}</b> כשכל תנאי ✓`;
      if (g.type === 'max') return `הגדל את <b>${lab(g.k)}</b> כשכל תנאי ✓`;
      if (g.type === 'minout') return `מזער את <b dir="ltr">${g.out}</b> כשכל תנאי ✓`;
      if (g.type === 'target') return `הבא את <b dir="ltr">${g.out}</b> ל-<b>${g.v}</b> (±${g.tol})`;
      if (g.type === 'band') return `הבא את הניצול η של בדיקה ${g.i + 1} (ראה בדיקות) לתחום <b>${g.lo}</b>–<b>${g.hi}</b>, כשכל הבדיקות ✓`;
    }
    if (g.type === 'min') return `Minimise <b>${lab(g.k)}</b> while every condition is ✓`;
    if (g.type === 'max') return `Maximise <b>${lab(g.k)}</b> while every condition is ✓`;
    if (g.type === 'minout') return `Minimise <b>${g.out}</b> while every condition is ✓`;
    if (g.type === 'target') return `Bring <b>${g.out}</b> to <b>${g.v}</b> (±${g.tol})`;
    if (g.type === 'band') return `Bring the utilisation η of check ${g.i + 1} (see Checks) between <b>${g.lo}</b> and <b>${g.hi}</b>, with all checks ✓`;
  };

  /* ---------------- attach to a calculator page ----------------
     ctx: {root, m, state, controls, plist, qb, refresh(), recompute()} */
  EC.missionStart = function (ctx, ms) {
    const { root, m, state, controls, plist, qb } = ctx;
    const stats = () => EC.store.get('missions', {});
    let best = null, tries = 0, hints = 0, solved = false, shown = false;

    // layout: free controls on top, the rest locked
    $('.params-head .row-btns', root).hidden = true;
    $('.hint', root).innerHTML = '🎯 <b>Mission mode</b>: only the highlighted controls can be moved.';
    const lock = document.createElement('div'); lock.className = 'psec'; lock.textContent = '🔒 Fixed data (your controls are in the mission panel)';
    const freeEls = ms.free.map(k => controls.find(c => c.dataset.k === k)).filter(Boolean);
    plist.prepend(lock);
    controls.forEach(c => { const f = ms.free.includes(c.dataset.k); c.classList.toggle('free', f); c.classList.toggle('locked', !f); if (!f) c.inert = true; });

    function newVariant(first) {
      const dflt = {}; m.params.forEach(p => { if (!p.section) dflt[p.k] = p.v; });
      Object.assign(state, dflt, ms.fix || {});
      Object.entries(ms.vary || {}).forEach(([k, [a, b]]) => { const p = prm(m, k); if (!p) return; if (p.type === 'select') { const opts = p.options.map(o => typeof o === 'object' ? o.v : o).filter(v => v >= a && v <= b); state[k] = opts[Math.floor(Math.random() * opts.length)]; } else state[k] = snap(a + Math.random() * (b - a), p); });
      Object.assign(state, ms.start || {});
      applyTie(ms, state);
      best = solve(m, ms, state);
      if (best && ms.goal.type !== 'target' && ms.goal.type !== 'band') {
        // make sure the start is not already the answer
        const j = judge(m, ms, m.compute(Object.assign({}, state)), state, best); if (j.ok && !first) { /* rare: accept */ }
      }
      tries = 0; hints = 0; solved = false; shown = false;
      controls.forEach(c => c._refresh());
      drawBar(); ctx.recompute();
    }
    function vary() {
      return Object.keys(ms.vary || {}).map(k => { const p = prm(m, k); const v = state[k]; const o = p.type === 'select' ? (p.options.find(o => (typeof o === 'object' ? o.v : o) == v) || {}).t || v : v; return `${strip(EC.T(p.label))} = <b>${o}${p.unit ? ' ' + p.unit : ''}</b>`; }).join(' · ');
    }
    function drawBar() {
      const st = stats()[ms.id];
      qb.hidden = false; qb.classList.add('mission');
      qb.innerHTML = `<div class="mi-head"><b>🎯 ${EC.isHe() ? 'משימה' : 'Mission'} · ${EC.mT(ms, 'title')}</b> <span class="mi-lvl">${'●'.repeat(ms.lvl)}${'○'.repeat(3 - ms.lvl)}</span>${st && st.stars ? `<span class="mi-stars">${'★'.repeat(st.stars)}${'☆'.repeat(3 - st.stars)}</span>` : ''}</div>
        <div class="mi-story">${EC.mT(ms, 'story')}</div>
        ${ms.vary ? `<div class="mi-case">${EC.isHe() ? 'המקרה הזה:' : 'This case:'} ${vary()}</div>` : ''}
        <div class="mi-goal">${EC.isHe() ? 'מטרה:' : 'Goal:'} ${goalText(m, ms)}</div>
        <div class="mi-ctl plist"></div>
        <div class="mi-live"></div>
        <div class="row-btns"><button class="btn sm acc" data-mi="submit">✔ Submit</button><button class="btn sm" data-mi="hint">💡 Hint</button><button class="btn sm" data-mi="new">🔀 New case</button><button class="btn sm" data-mi="solve">👁 Show solution</button><a class="btn sm" href="#/${m.zone || 'ec2'}/missions">✕ Missions</a></div>
        <div class="mi-msg"></div>`;
      $('.mi-ctl', qb).append(...freeEls);
      if (!best) $('.mi-msg', qb).innerHTML = '<span class="bad">No feasible solution in this case. Tap “New case”.</span>';
    }
    function live(r) {
      const box = $('.mi-live', qb); if (!box) return;
      const items = condItems(ms, r), g = ms.goal;
      let gauge = '';
      if (g.type === 'target') {
        const v = outVal(r, g.out), lo = g.v * 0.5, hi = g.v * 1.5, pos = x => Math.max(0, Math.min(100, (x - lo) / (hi - lo) * 100));
        gauge = `<div class="mi-gauge"><div class="mi-band" style="left:${pos(g.v - g.tol)}%;width:${pos(g.v + g.tol) - pos(g.v - g.tol)}%"></div><i style="left:${pos(v)}%"></i></div><div class="small">${g.out} = <b>${EC.f(v, 3)}</b> → target ${g.v}</div>`;
      }
      if (g.type === 'band') {
        const c = (r.checks || [])[g.i], u = c ? c.u : 0, pos = x => Math.max(0, Math.min(100, x / 1.3 * 100));
        gauge = `<div class="mi-gauge"><div class="mi-band" style="left:${pos(g.lo)}%;width:${pos(g.hi) - pos(g.lo)}%"></div><i style="left:${pos(u)}%"></i></div><div class="small">${c ? strip(EC.T(c.l)) : ''}: η = <b>${EC.f(u, 2)}</b> → target ${g.lo}–${g.hi}</div>`;
      }
      const cur = ms.free.map(k => { const p = prm(m, k); const v = state[k]; const t = p.type === 'select' ? ((p.options.find(o => (typeof o === 'object' ? o.v : o) == v) || {}).t || v) : v + (p.unit ? ' ' + p.unit : ''); return `${p.sym || strip(EC.T(p.label))} = <b>${t}</b>`; }).join(' · ');
      box.innerHTML = `${gauge}<div class="mi-now">Now: ${cur}</div>
        <div class="mi-conds">${items.map(x => `<span class="mi-c ${x.ok ? 'ok' : 'bad'}">${x.ok ? '✓' : '✗'} ${esc(x.l)}${x.u != null && isFinite(x.u) ? ` <small>η ${EC.f(x.u, 2)}</small>` : ''}</span>`).join('')}</div>`;
    }
    qb.onclick = ev => {
      const b = ev.target.closest('[data-mi]'); if (!b) return;
      const a = b.dataset.mi, msg = $('.mi-msg', qb);
      if (a === 'new') { newVariant(); return; }
      if (a === 'hint') { hints++; msg.innerHTML = `💡 ${EC.mT(ms, 'hint')}${hints >= 2 && best && (ms.goal.type === 'min' || ms.goal.type === 'max') ? `<br>💡 The answer lies between <b>${EC.f(best.v * 0.85, 0)}</b> and <b>${EC.f(best.v * 1.15, 0)}</b>.` : ''}`; return; }
      if (a === 'solve') {
        if (!best) return; Object.assign(state, best.s); applyTie(ms, state); controls.forEach(c => c._refresh()); ctx.recompute(); shown = true;
        msg.innerHTML = `<b>Solution:</b> ${ms.free.map(k => `${strip(EC.T(prm(m, k).label))} = <b>${best.s[k]}</b>`).join(', ')}. ${EC.mT(ms, 'learn')}`;
        return;
      }
      if (a === 'submit') {
        tries++;
        const r = m.compute(Object.assign({}, state)), j = judge(m, ms, r, state, best);
        if (!j.safe) { msg.innerHTML = `<span class="bad">${EC.isHe() ? '✗ עדיין לא: נכשל — ' : '✗ Not yet: '}${j.items.filter(x => !x.ok).map(x => esc(x.l)).join(', ')}${EC.isHe() ? '' : ' fails.'}</span>`; return; }
        if (!j.ok) {
          const g = ms.goal;
          msg.innerHTML = g.type === 'target' ? '<span class="warn">Close, but not on target yet. Keep adjusting.</span>'
            : g.type === 'band' ? '<span class="warn">Safe, but not in the target band yet.</span>'
            : `<span class="warn">✓ Safe, but not optimal. You can still go ${g.type === 'min' || g.type === 'minout' ? 'lower' : 'higher'}.</span>`;
          return;
        }
        const stars = shown ? 0 : tries === 1 && hints === 0 ? 3 : tries <= 3 && hints <= 1 ? 2 : 1;
        const all = stats(); const prev = all[ms.id] || { stars: 0, done: 0 };
        all[ms.id] = { stars: Math.max(prev.stars, stars), done: prev.done + 1 }; EC.store.set('missions', all);
        solved = true;
        msg.innerHTML = `<div class="mi-win">${shown ? '✓ Correct (solution was shown, no stars).' : `🎉 Mission complete! ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`}</div><p>${EC.mT(ms, 'learn')}</p>
          <div class="row-btns"><button class="btn sm acc" data-mi="new">🔀 Try another case</button>${nextLink()}</div>`;
      }
    };
    function nextLink() { const i = M.indexOf(ms), n = M[i + 1]; return n ? `<a class="btn sm" href="#/calc/${n.calc}?mission=${n.id}">Next mission ›</a>` : ''; }
    newVariant(true);
    if (window.innerWidth < 1000) setTimeout(() => qb.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    return {
      onUpdate: live,
      tie() { if (!ms.tie) return; applyTie(ms, state); controls.forEach(c => { if (ms.tie[c.dataset.k]) c._refresh(); }); }
    };
  };

  /* ---------------- missions page ---------------- */
  EC.addMission = o => M.push(o);
  EC.pageMissions = function (root, z) {
    z = z || 'ec2';
    const st = EC.store.get('missions', {});
    const groups = [];
    const list = M.filter(ms => { const mod = EC.mod(ms.calc); return mod && (mod.zone || 'ec2') === z; });
    list.forEach(ms => { const mod = EC.mod(ms.calc); let g = groups.find(x => x.name === mod.group); if (!g) groups.push(g = { name: mod.group, list: [] }); g.list.push(ms); });
    const total = list.length, stars = list.reduce((a, ms) => a + ((st[ms.id] && st[ms.id].stars) || 0), 0);
    root.innerHTML = `
      <div class="page-head"><div><div class="crumb"><a href="#/${z}">${EC.CODES[z].short}</a> · Missions</div><h1>🕹 Design missions</h1>
        <p class="sub">Drag the free controls until the design is lightest / largest / exact, then submit. <b>${stars} / ${3 * total} ★</b></p></div></div>
      ${total ? '' : '<p class="muted">No missions for this code yet.</p>'}
      ${groups.map(g => `<section><h2 class="grp">${g.name}</h2><div class="tiles">${g.list.map(ms => {
        const s = st[ms.id]; return `<a class="tile mi-tile" href="#/calc/${ms.calc}?mission=${ms.id}"><div class="ex-top"><span class="ex-n">${'●'.repeat(ms.lvl)}${'○'.repeat(3 - ms.lvl)}</span><span class="mi-stars">${s ? '★'.repeat(s.stars) + '☆'.repeat(3 - s.stars) : '☆☆☆'}</span></div>
          <b>${EC.mT(ms, 'title')}</b><em class="mi-calc">${EC.short(EC.mod(ms.calc))}</em></a>`;
      }).join('')}</div></section>`).join('')}`;
  };
  EC.missionCount = z => M.filter(ms => { const mod = EC.mod(ms.calc); return mod && (mod.zone || 'ec2') === z; }).length;
})(window.EC);
