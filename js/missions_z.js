/* Design missions for the EN 1998 / EN 1990 / EN 1991 zones */
(function (EC) {
  'use strict';
  const mi = EC.addMission;
  if (!mi) return;
  const MAT = { cls: 'C30/37', fyk: 500 };

  // ---- EN 1998
  mi({ id: 'e8-cc-s', calc: 'col-confine', lvl: 1, title: 'Widest hoop spacing in a critical region',
    story: 'A 500×500 DCM column with 4 tied bars per side. Find the <b>largest hoop spacing s</b> that still passes every check.',
    fix: Object.assign({}, MAT, { bc: 500, hc: 500, c: 30, dbL: 20, nx: 4, ny: 4, dbw: 10, q0: 3.9, T1: 0.7, TC: 0.5, lcl: 2.8 }), vary: { NEd: [1500, 3500] }, start: { s: 60 }, free: ['s'],
    goal: { type: 'max', k: 's' }, cond: 'all',
    hint: 'Two things limit s: the spacing rule min{b<sub>0</sub>/2; 175; 8d<sub>bL</sub>} and the confinement demand, because α<sub>s</sub> and ω<sub>wd</sub> both drop as s grows.',
    learn: 'Confinement depends on the hoop volume per unit length and on how well the hoops arch between layers (α<sub>s</sub>).' });
  mi({ id: 'e8-cc-b', calc: 'col-confine', lvl: 2, title: 'Smallest square column for the axial load',
    story: 'Find the <b>smallest square column</b> (h<sub>c</sub> follows b<sub>c</sub>) that satisfies the ν<sub>d</sub> limit and the confinement rule with ⌀10 hoops at 100 mm.',
    fix: Object.assign({}, MAT, { c: 30, dbL: 20, nx: 4, ny: 4, dbw: 10, s: 100, q0: 3.9, T1: 0.7, TC: 0.5, lcl: 2.8 }), vary: { NEd: [2500, 5500] }, start: { bc: 900 }, free: ['bc'], tie: { hc: 'bc' }, scan: { bc: [300, 1000] },
    goal: { type: 'min', k: 'bc' }, cond: [0, 2],
    hint: 'ν<sub>d</sub> drops with the area, and the demand 30μ<sub>φ</sub>ν<sub>d</sub>ε<sub>sy,d</sub>b<sub>c</sub>/b<sub>0</sub> drops with it.',
    learn: 'High axial load is the enemy of ductility: that is why DCM limits ν<sub>d</sub> to 0.65.' });
  mi({ id: 'e8-wall-bw', calc: 'ductile-wall', lvl: 1, title: 'Thinnest ductile wall',
    story: 'An 8-storey DCM wall, l<sub>w</sub> = 4 m. Find the <b>smallest web thickness b<sub>w</sub></b> that passes all checks.',
    fix: Object.assign({}, MAT, { dc: 'M', lw: 4, ns: 8, hs: 3, c: 25, dbw: 8, rv: 0.4, VEd0: 900, q0: 3, T1: 0.6, TC: 0.5 }), vary: { NEd: [2500, 5000] }, start: { bw: 450 }, free: ['bw'],
    goal: { type: 'min', k: 'bw' }, cond: 'all',
    hint: 'Watch ν<sub>d</sub> (≤ 0.40) and the boundary-element thickness rule (h<sub>s</sub>/15 or h<sub>s</sub>/10).',
    learn: 'Thin walls buckle out of plane in the boundary zones after cyclic yielding; the thickness rules prevent it.' });
  mi({ id: 'e8-drift', calc: 'drift', lvl: 1, title: 'Largest elastic displacement within the drift limit',
    story: 'Find the <b>largest elastic top displacement d<sub>e,top</sub></b> of the storey that still meets the damage limitation (brittle partitions).',
    fix: { qd: 3.9, h: 3, lim: 0.005, Ptot: 30000, Vtot: 2500 }, vary: { deb: [2, 8], imp: [1, 3] }, start: { det: 10 }, free: ['det'], scan: { det: [0, 60] },
    goal: { type: 'max', k: 'det' }, cond: [0],
    hint: 'd<sub>r</sub>ν = q<sub>d</sub>(d<sub>e,top</sub> − d<sub>e,bot</sub>)ν ≤ 0.005h. ν depends on the importance class.',
    learn: 'Damage limitation is often what sizes the lateral system in moderate seismicity.' });
  mi({ id: 'e8-scwb', calc: 'scwb', lvl: 1, title: 'Weakest columns that keep the hinges in the beams',
    story: 'Columns above and below are equal. Find the <b>smallest column capacity M<sub>Rc</sub></b> that satisfies ΣM<sub>Rc</sub> ≥ 1.3ΣM<sub>Rb</sub>.',
    fix: {}, vary: { Mbl: [200, 400], Mbr: [120, 300] }, start: { Mca: 800 }, free: ['Mca'], tie: { Mcb: 'Mca' }, scan: { Mca: [50, 1000] },
    goal: { type: 'min', k: 'Mca' }, cond: [0],
    hint: '2M<sub>Rc</sub> ≥ 1.3(M<sub>Rb,l</sub> + M<sub>Rb,r</sub>).',
    learn: 'This is the capacity-design rule that prevents soft-storey mechanisms.' });
  mi({ id: 'e8-beam-s', calc: 'beam-capshear', lvl: 2, title: 'Hoop spacing for capacity shear',
    story: 'Find the <b>largest hoop spacing s</b> in the critical region of this DCM beam.',
    fix: { dc: 'M', lcl: 6, rc: 1.4, hw: 550, bw: 300, dbL: 20, dbw: 8, nl: 2, fyk: 500, Mp: 170 }, vary: { w: [25, 60], Mm: [180, 400] }, start: { s: 50 }, free: ['s'],
    goal: { type: 'max', k: 's' }, cond: 'all',
    hint: 'V<sub>Ed</sub> comes from the end capacities, not from the analysis. Then the detailing limit min{h<sub>w</sub>/4; 24d<sub>bw</sub>; 225; 8d<sub>bL</sub>} applies too.',
    learn: 'More flexural steel at the ends means more capacity shear: overdesigning the bending steel can make the shear design worse.' });
  mi({ id: 'e8-lf-n', calc: 'lateral-force', lvl: 2, title: 'Tallest frame for the lateral force method',
    story: 'An RC frame building. Find the <b>largest number of storeys</b> for which T<sub>1</sub> ≤ min(4T<sub>C</sub>; 2 s), so the lateral force method may be used.',
    fix: { src: 'site', soil: 'C', imp: 3, xi: 5, TD: 4, q: 3.9, ms: 400, Ct: 0.075, xL: 0.4 }, vary: { hs: [2.8, 3.6] }, start: { n: 3 }, free: ['n'],
    goal: { type: 'max', k: 'n' }, cond: [0],
    hint: 'T<sub>1</sub> = 0.075·H<sup>0.75</sup>; T<sub>C</sub> depends on the site class and the settlement.',
    learn: 'Taller or irregular buildings need modal response spectrum analysis.' });

  // ---- EN 1990
  mi({ id: 'e0-combo', calc: 'combos', lvl: 1, title: 'How much imposed load fits?',
    story: 'With the Israeli RC factors, find the <b>largest imposed load effect Q<sub>k</sub></b> that keeps the governing ULS effect at most 300 kNm.',
    fix: { meth: 'IL', cat: 'A', Wk: 30, AEd: 90, kq: 0.3 }, vary: { Gk: [80, 140] }, start: { Qk: 0 }, free: ['Qk'], scan: { Qk: [0, 300] },
    goal: { type: 'max', k: 'Qk' }, cond: [{ out: 'Ed (governing)', le: 300 }],
    hint: '1.4G + 1.6Q usually governs, but check the wind and seismic rows as Q grows.',
    learn: 'Different combinations govern in different ranges of the load ratios.' });
  // ---- EN 1991
  mi({ id: 'e1-span', calc: 'floor-loads', lvl: 1, title: 'Longest slab strip for a moment budget',
    story: 'Residential floor (A1). Find the <b>longest simply supported span L</b> with M<sub>Ed</sub> ≤ 40 kNm/m.',
    fix: { gc: 25, part: 0.8, sub: 'A1', mem: 'slab', A: 30 }, vary: { h: [160, 240], fin: [1.5, 3] }, start: { L: 3 }, free: ['L'],
    goal: { type: 'max', k: 'L' }, cond: [{ out: 'MEd', le: 40 }],
    hint: 'M = wL²/8 with w = 1.4g<sub>k</sub> + 1.6q<sub>k</sub>.',
    learn: 'Self-weight grows with span (thicker slabs), which is why long spans move to ribbed or post-tensioned systems.' });
})(window.EC);
