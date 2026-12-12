/* EN 1990 (combinations, Israeli SI 466-1 factors) + EN 1991-1-1 (self-weight, Israeli imposed loads) */
(function (EC) {
  'use strict';
  const f = EC.f, P = EC.P, S = EC.svg;

  /* ---------- ψ factors (EN 1990 Table A1.1; roofs H per Israeli NA) ---------- */
  const PSI = {
    A: { t: 'A residential', p: [0.7, 0.5, 0.3] }, B: { t: 'B offices', p: [0.7, 0.5, 0.3] },
    C: { t: 'C congregation', p: [0.7, 0.7, 0.6] }, D: { t: 'D shopping', p: [0.7, 0.7, 0.6] },
    E: { t: 'E storage', p: [1.0, 0.9, 0.8] }, F: { t: 'F vehicles ≤ 30 kN', p: [0.7, 0.7, 0.6] },
    G: { t: 'G vehicles 30–160 kN', p: [0.7, 0.5, 0.3] }, H: { t: 'H roofs', p: [0.7, 0.2, 0] }
  };
  const PSIW = [0.6, 0.2, 0];
  EC.PSI = PSI;

  function combos(p) {
    const [p0, p1, p2] = PSI[p.cat].p, [w0, w1, w2] = PSIW;
    const G = p.Gk, Q = p.Qk, W = p.Wk, E = p.AEd;
    const L = [];
    const add = (grp, name, fG, fQ, fW, fE, note) => L.push({ grp, name, fG, fQ, fW, fE: fE || 0, v: fG * G + fQ * Q + fW * W + (fE || 0) * E, note });
    if (p.meth === 'IL') {
      add('ULS', '1 · G + Q', 1.4, 1.6, 0);
      add('ULS', '2 · G + Q (favourable)', 1.2, 0, 0);
      add('ULS', '3 · G + W', 1.4, 0, 1.4);
      add('ULS', '4 · G + W (favourable)', 1.2, 0, 1.2);
      add('ULS', '5 · G + Q + W', 1.4, 1.4, 0.6);
      if (p.cat === 'A') add('ULS', '6 · G + Q + W (residential)', 1.4, 1.4, 1.2);
      else add('ULS', '11 · G + Q + W (non-residential)', 1.4, 1.2, 1.2);
    } else if (p.meth === '610') {
      add('ULS', '6.10 · Q leading', 1.35, 1.5, 1.5 * w0);
      add('ULS', '6.10 · W leading', 1.35, 1.5 * p0, 1.5);
      add('ULS', '6.10 · G favourable, W leading', 1.0, 0, 1.5);
    } else {
      add('ULS', '6.10a · ψ0 for all variables', 1.35, 1.5 * p0, 1.5 * w0);
      add('ULS', '6.10b · Q leading (ξ = 0.85)', 0.85 * 1.35, 1.5, 1.5 * w0);
      add('ULS', '6.10b · W leading', 0.85 * 1.35, 1.5 * p0, 1.5);
      add('ULS', '6.10 · G favourable, W leading', 1.0, 0, 1.5);
    }
    add('Seismic', p.meth === 'IL' ? '7 · 1.0G + k<sub>q</sub>Q + 1.0E' : '6.12b · G + ψ2Q + A<sub>Ed</sub>', 1.0, p.meth === 'IL' ? p.kq : p2, 0, 1.0);
    add('Seismic', p.meth === 'IL' ? '7 · 1.0G + k<sub>q</sub>Q − 1.0E' : '6.12b · G + ψ2Q − A<sub>Ed</sub>', 1.0, p.meth === 'IL' ? p.kq : p2, 0, -1.0);
    add('SLS', 'Characteristic · G + Q + ψ0W', 1, 1, w0);
    add('SLS', 'Frequent · G + ψ1Q', 1, p1, 0);
    add('SLS', 'Quasi-permanent · G + ψ2Q', 1, p2, 0);
    return L;
  }
  EC.register({
    zone: 'ec0', id: 'combos', group: 'Combinations', title: 'Load combinations — EN 1990 vs Israeli RC factors',
    desc: 'All ULS / seismic / SLS combinations for one load effect, with the governing one highlighted.',
    params: [
      { k: 'meth', type: 'select', label: 'ULS factors', options: [{ v: 'IL', t: 'Israel RC (SI 466-1 T.2.1)' }, { v: '610', t: 'EN 6.10' }, { v: '610ab', t: 'EN 6.10a/b' }], v: 'IL', ref: '[[tab:IL2.1]]' },
      { k: 'cat', type: 'select', label: 'Imposed load category (ψ)', options: Object.entries(PSI).map(([v, o]) => ({ v, t: o.t })), v: 'A', ref: '[[tab:A1.1]]' },
      { section: 'Characteristic load effects (same sign = same direction)' },
      P.num('Gk', 'Permanent', 'G<sub>k</sub>', 'kNm', 0, 2000, 1, 120, { quiz: [50, 300] }),
      P.num('Qk', 'Imposed', 'Q<sub>k</sub>', 'kNm', 0, 2000, 1, 60, { quiz: [20, 150] }),
      P.num('Wk', 'Wind', 'W<sub>k</sub>', 'kNm', -1000, 1000, 1, 30, { quiz: [0, 100] }),
      P.num('AEd', 'Seismic', 'A<sub>Ed</sub>', 'kNm', 0, 2000, 1, 90, { quiz: [0, 200] }),
      P.num('kq', 'k<sub>q</sub> (SI 413, per building use)', 'k<sub>q</sub>', '', 0, 1, 0.05, 0.3, { when: s => s.meth === 'IL', quiz: false })
    ],
    compute(p) {
      const L = combos(p);
      const uls = L.filter(c => c.grp !== 'SLS');
      const gov = uls.reduce((a, c) => Math.abs(c.v) > Math.abs(a.v) ? c : a, uls[0]);
      const mx = Math.max(...L.map(c => Math.abs(c.v)), 1);
      const rowH = 24, W = 560, H = L.length * rowH + 20;
      let g = '';
      L.forEach((c, i) => {
        const y = 10 + i * rowH, w = Math.abs(c.v) / mx * 250;
        g += `<text class="sm" x="268" y="${y + 15}" text-anchor="end">${c.name.replace(/ · /, ' ')}</text><rect x="276" y="${y + 3}" width="${w}" height="16" rx="3" class="${c === gov ? 'fill-ok' : c.grp === 'SLS' ? 'fill-b' : c.grp === 'Seismic' ? 'fill-c' : 'fill-a'}"/><text class="sm" x="${280 + w}" y="${y + 15}">${f(c.v, 1)}</text>`;
      });
      const fmt = c => `${f(c.fG, 2)}G${c.fQ ? ' + ' + f(c.fQ, 2) + 'Q' : ''}${c.fW ? ' ' + (c.fW < 0 ? '−' : '+') + ' ' + f(Math.abs(c.fW), 2) + 'W' : ''}${c.fE ? (c.fE < 0 ? ' − E' : ' + E') : ''}`;
      const groups = ['ULS', 'Seismic', 'SLS'];
      return {
        svg: S.wrap(W, H, g),
        steps: groups.map(gr => ({ h: gr === 'ULS' ? (p.meth === 'IL' ? 'ULS — SI 466-1 Table 2.1 (applies to RC in Israel, A1.3.3)' : 'ULS — EN 1990 ' + (p.meth === '610' ? '(6.10)' : '(6.10a)/(6.10b)')) : gr === 'Seismic' ? 'Seismic design situation' : 'SLS combinations', eq: gr === 'ULS' && p.meth !== 'IL' ? (p.meth === '610' ? '6.10' : ['6.10a', '6.10b']) : gr === 'Seismic' ? '6.12b' : gr === 'SLS' ? ['6.14b', '6.15b', '6.16b'] : null, html: L.filter(c => c.grp === gr).map(c => `${c.name}: ${fmt(c)} = <b>${f(c.v, 1)}</b>`).join('<br>') }))
          .concat([{ h: 'ψ factors', refs: '[[tab:A1.1]]', html: `${PSI[p.cat].t}: ψ<sub>0</sub> = ${PSI[p.cat].p[0]}, ψ<sub>1</sub> = ${PSI[p.cat].p[1]}, ψ<sub>2</sub> = ${PSI[p.cat].p[2]}; wind: 0.6 / 0.2 / 0` }]),
        out: [{ l: 'Governing ULS', v: gov.name, u: '' }, { l: 'E<sub>d</sub> (governing)', v: gov.v, u: 'kNm', dp: 1, q: 1, big: 1 }].concat(L.filter(c => c.grp === 'SLS').map(c => ({ l: c.name.split(' · ')[0], v: c.v, u: 'kNm', dp: 1, q: 1 }))),
        checks: [],
        notes: p.meth === 'IL' ? ['Israeli NA: for reinforced concrete the factors of SI 466-1 Tables 2.1–2.2 replace EN 1990 Set B. Table 2.2 adds recommended combinations with snow and cranes: [[tab:IL2.2]]'] : ['Israeli NA for other materials: Set B per (6.10) only, γ<sub>G</sub> = 1.35 / 1.0, γ<sub>Q</sub> = 1.5.']
      };
    },
    learn: `<h2>Combinations in one picture</h2><p>A combination is a recipe: one variable action leads at its characteristic value, the others accompany at ψ<sub>0</sub>Q<sub>k</sub>. Partial factors cover uncertainty in the loads and the model.</p>{{eq:6.10}}
      <h2>Israel: RC uses SI 466-1</h2><p>Section A1.3.3 of the Israeli national part says that for reinforced concrete the ULS factors come from SI 466-1 Tables 2.1 and 2.2, not from EN 1990 Table A1.2(B). The familiar 1.4G + 1.6Q therefore remains the basic RC combination.</p>{{tab:IL2.1}}
      <h2>Serviceability</h2>{{eq:6.14b}}{{eq:6.15b}}{{eq:6.16b}}<p>Quasi-permanent is used for long-term effects (creep, crack width in RC); frequent for reversible limits; characteristic for irreversible ones.</p>
      <h2>Seismic</h2>{{eq:6.12b}}`
  });

  /* ---------- Imposed & permanent floor loads (EN 1991-1-1 + Israeli NA) ---------- */
  const CATN = { A: 'residential', B: 'offices', C1: 'with tables', C2: 'fixed seats', C3: 'free movement of people', C4: 'physical activities', C5: 'crowds', D1: 'retail', D2: 'department stores' };
  const NA2 = [['A1', 1.5, 2], ['A2', 1.5, 2], ['A3', 2, 3], ['A4', 3.5, 2], ['A5', 2.5, 3], ['A6', 3, 3], ['A7', 3.5, 2], ['B1', 2, 3], ['B2', 3, 3],
    ['C1-1', 2, 4], ['C1-2', 2, 4], ['C1-3', 3, 4], ['C1-4', 3, 4], ['C1-5', 2, 4], ['C1-6', 3, 4], ['C1-7', 3, 4], ['C1-8', 4, 4], ['C1-9', 2, 4], ['C1-10', 3, 4], ['C1-11', 2, 4],
    ['C2-1', 4, 5], ['C2-2', 4, 5], ['C3-1', 4, 5], ['C3-2', 4, 5], ['C3-3', 5, 5], ['C3-4', 4, 5], ['C4-1', 5, 5], ['C5-1', 5, 5], ['C5-2', 7.5, 4.5], ['C5-3', 5, 3.6], ['D1', 4, 3.6], ['D2', 5, 3.6]];
  const NOTE = { A1: 'dwelling rooms', A4: 'stairs', A5: 'balconies', A6: 'balconies', A7: 'balconies', 'C3-2': 'shelter floors' };
  const catOf = k => k.replace(/-\d+$/, '').replace(/^([AB])\d$/, '$1');
  EC.register({
    zone: 'ec1', id: 'floor-loads', group: 'Loads', title: 'Floor loads — self-weight + Israeli imposed loads',
    desc: 'g<sub>k</sub> from the build-up, q<sub>k</sub>/Q<sub>k</sub> from Table NA.2, reductions α<sub>A</sub> / α<sub>n</sub>.',
    params: [
      { section: 'Permanent' },
      P.num('h', 'Slab thickness', 'h', 'mm', 100, 500, 5, 200, { quiz: [150, 300] }),
      P.num('gc', 'Reinforced concrete density', 'γ', 'kN/m³', 24, 26, 0.5, 25, { quiz: false, ref: '[[tab:A.1]]' }),
      P.num('fin', 'Finishes, fill, ceiling', 'g<sub>fin</sub>', 'kN/m²', 0, 6, 0.1, 2.0, { quiz: [1, 3] }),
      { k: 'part', type: 'select', label: 'Movable partitions (self-weight per m)', options: [{ v: 0, t: 'None' }, { v: 0.5, t: '≤ 1.0 kN/m → 0.5' }, { v: 0.8, t: '≤ 2.0 kN/m → 0.8' }, { v: 1.2, t: '≤ 3.0 kN/m → 1.2' }], v: 0.8 },
      { section: 'Imposed (SI 412-1.2 NA)' },
      { k: 'sub', type: 'select', label: 'Subcategory (Table NA.2)', options: NA2.map(r => ({ v: r[0], t: `${r[0]} · ${NOTE[r[0]] || CATN[catOf(r[0])] || ''} · ${r[1]} kN/m²` })), v: 'A1', ref: '[[tab:NA.2]]' },
      { k: 'mem', type: 'select', label: 'Member', options: [{ v: 'slab', t: 'Floor / beam (α<sub>A</sub>)' }, { v: 'col', t: 'Column / wall (α<sub>n</sub>)' }], v: 'slab' },
      P.num('A', 'Loaded area', 'A', 'm²', 1, 500, 1, 30, { when: s => s.mem === 'slab', quiz: [10, 120], ref: '[[eq:NA.1]]' }),
      P.num('n', 'Storeys above the member', 'n', '', 1, 30, 1, 4, { when: s => s.mem === 'col', quiz: [2, 12], ref: '[[eq:NA.2]]' }),
      P.num('L', 'Span (one-way strip)', 'L', 'm', 2, 12, 0.1, 6, { quiz: [4, 8] })
    ],
    compute(p) {
      const r = NA2.find(x => x[0] === p.sub) || NA2[0];
      const gs = p.gc * p.h / 1000, gk = gs + p.fin;
      const qa = r[1] + (p.sub[0] === 'A' || p.sub[0] === 'B' ? p.part : 0);
      const cat = p.sub[0];
      const okRed = 'ABCD'.includes(cat);
      const aA = Math.max(0.75, 1 - p.A / 1000);
      const an = p.n <= 5 ? 1.1 - p.n / 10 : p.n <= 10 ? 0.6 : 0.5;
      const alpha = !okRed ? 1 : p.mem === 'slab' ? aA : Math.min(1, an);
      const qk = r[1] * alpha + (p.sub[0] === 'A' || p.sub[0] === 'B' ? p.part : 0);
      const wIL = 1.4 * gk + 1.6 * qk, wEN = 1.35 * gk + 1.5 * qk;
      const M = wIL * p.L * p.L / 8;
      const tot = gk + qk, sc = 300 / Math.max(tot, wIL, 1);
      const bar = (x, parts, lab) => { let y = 280, g = ''; parts.forEach(([v, c, t]) => { const h = v * sc; y -= h; g += `<rect x="${x}" y="${y}" width="70" height="${h}" class="${c}"/>${h > 14 ? `<text class="sm inv" x="${x + 35}" y="${y + h / 2 + 4}" text-anchor="middle">${t}</text>` : ''}`; }); return g + `<text class="sm" x="${x + 35}" y="298" text-anchor="middle">${lab}</text><text class="sm" x="${x + 35}" y="${y - 6}" text-anchor="middle">${f(parts.reduce((a, b) => a + b[0], 0), 2)}</text>`; };
      const g = bar(60, [[gs, 'fill-a', 'slab'], [p.fin, 'fill-b', 'fin.'], [qk, 'fill-c', 'q']], 'g<tspan class="sub">k</tspan> + q<tspan class="sub">k</tspan>') + bar(200, [[1.4 * gk, 'fill-a', '1.4g'], [1.6 * qk, 'fill-c', '1.6q']], 'IL ULS') + bar(340, [[1.35 * gk, 'fill-a', '1.35g'], [1.5 * qk, 'fill-c', '1.5q']], 'EN 6.10') + `<line class="ln" x1="40" y1="280" x2="440" y2="280"/><text class="sm" x="460" y="40">kN/m²</text>`;
      return {
        svg: S.wrap(560, 310, g),
        steps: [
          { h: 'Self-weight', refs: '[[tab:A.1]]', html: `g<sub>slab</sub> = γ·h = ${p.gc}·${p.h / 1000} = <b>${f(gs, 2)} kN/m²</b>; + finishes ${p.fin} → g<sub>k</sub> = <b>${f(gk, 2)} kN/m²</b>` },
          { h: 'Imposed load (Israeli NA)', refs: '[[tab:NA.2]]', html: `${r[0]} (${NOTE[r[0]] || CATN[catOf(r[0])] || ''}): q<sub>k</sub> = <b>${r[1]} kN/m²</b>, Q<sub>k</sub> = <b>${r[2]} kN</b> (local checks, separately)` },
          { h: 'Reduction', eq: p.mem === 'slab' ? 'NA.1' : 'NA.2', html: !okRed ? 'No reduction for this category.' : p.mem === 'slab' ? `α<sub>A</sub> = 1 − A/1000 = 1 − ${p.A}/1000 ≥ 0.75 → <b>${f(aA, 3)}</b>` : `α<sub>n</sub> = ${p.n <= 5 ? `1.1 − n/10 = ${f(an, 2)}` : p.n <= 10 ? '0.6 (5 &lt; n ≤ 10)' : '0.5 (n &gt; 10)'} → <b>${f(Math.min(1, an), 2)}</b>. α<sub>A</sub> and α<sub>n</sub> may not be combined.` },
          { h: 'Partitions', html: p.part && (cat === 'A' || cat === 'B') ? `Uniform allowance for movable partitions q = ${p.part} kN/m² added to q<sub>k</sub> (6.3.1.2(8))` : 'Not applied.' },
          { h: 'Design load', html: `Israel RC: 1.4g<sub>k</sub> + 1.6q<sub>k</sub> = <b>${f(wIL, 2)} kN/m²</b> · EN 6.10: 1.35g<sub>k</sub> + 1.5q<sub>k</sub> = ${f(wEN, 2)} kN/m²<br>One-way strip, simply supported: M<sub>Ed</sub> = wL²/8 = <b>${f(M, 1)} kNm/m</b>` }
        ],
        out: [{ l: 'g<sub>k</sub>', v: gk, u: 'kN/m²', dp: 2, q: 1 }, { l: 'q<sub>k</sub> (reduced)', v: qk, u: 'kN/m²', dp: 2, q: 1 }, { l: 'α', v: alpha, dp: 3, q: 1 }, { l: 'w<sub>Ed</sub> (IL)', v: wIL, u: 'kN/m²', dp: 2, q: 1, big: 1 }, { l: 'M<sub>Ed</sub>', v: M, u: 'kNm/m', dp: 1, q: 1 }],
        checks: [],
        notes: ['Next: design the slab with this M<sub>Ed</sub> in the EC2 zone → <a href="#/calc/slab-oneway">one-way slab</a>.']
      };
    },
    learn: `<h2>Permanent loads</h2><p>Self-weight comes from nominal densities ({{tab:A.1}}). Finishes, screeds and fills are permanent too; movable partitions are treated as a uniform imposed load.</p>
      <h2>Imposed loads in Israel</h2><p>The Israeli national annex splits the EN categories into subcategories with their own q<sub>k</sub> (uniform) and Q<sub>k</sub> (concentrated, for local effects).</p>{{tab:NA.2}}
      <h2>Reductions</h2>{{eq:NA.1}}{{eq:NA.2}}<p>Large areas and many storeys are unlikely to be fully loaded at the same time.</p>`
  });
})(window.EC);
