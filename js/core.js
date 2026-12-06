/* EN 1992-1-1:2023 study app — engineering core.
   Units: N, mm, MPa (N/mm²). Moments in N·mm internally; inputs/outputs in kN, kNm.
   Every function cites the clause / formula it implements. */
window.EC = window.EC || {};
(function (EC) {
  'use strict';

  /* ---------- constants (Table 4.3, persistent & transient) ---------- */
  EC.gamma = { C: 1.5, S: 1.15, V: 1.4 };
  EC.Es = 200000; // 5.2.4

  EC.CLASSES = ['C12/15','C16/20','C20/25','C25/30','C30/37','C35/45','C40/50','C45/55','C50/60','C55/67','C60/75','C70/85','C80/95','C90/105','C100/115'];
  EC.fckOf = cls => parseFloat(String(cls).slice(1));
  EC.BARS = [6, 8, 10, 12, 14, 16, 20, 25, 28, 32, 40];
  EC.STEELS = { 'B500 (fyk 500)': 500, 'B450 (fyk 450)': 450, 'B550 (fyk 550)': 550, 'B600 (fyk 600)': 600, 'B400 (fyk 400)': 400 };

  /* ---------- 5.1 concrete ---------- */
  EC.concrete = function (fck, o) {
    o = o || {};
    const gC = o.gC || EC.gamma.C;
    const ktc = o.ktc != null ? o.ktc : 1.0;     // 5.1.6(1) NDP
    const ktt = o.ktt != null ? o.ktt : 0.8;     // 5.1.6(2) NDP
    const kE = o.kE || 9500;                      // 5.1.4 (quartzite)
    const fcm = fck + 8;                          // Table 5.1
    const fctm = fck <= 50 ? 0.3 * Math.pow(fck, 2 / 3) : 1.1 * Math.pow(fck, 1 / 3);
    const fctk05 = 0.7 * fctm, fctk95 = 1.3 * fctm;
    const Ecm = kE * Math.pow(fcm, 1 / 3);        // (5.1)
    const etacc = Math.min(1, Math.pow(40 / fck, 1 / 3)); // (5.4), fck,ref = 40
    const fcd = etacc * ktc * fck / gC;           // (5.3)
    const fctd = ktt * fctk05 / gC;               // (5.5)
    const ec1 = Math.min(0.7 * Math.pow(fcm, 1 / 3), 2.8) / 1000;              // (5.9)
    const ecu1 = Math.min(2.8 + 14 * Math.pow(Math.max(0, 1 - fcm / 108), 4), 3.5) / 1000; // (5.10)
    return { fck, fcm, fctm, fctk05, fctk95, Ecm, etacc, fcd, fctd, ec1, ecu1, ktc, ktt, kE, gC, ec2: 0.002, ecu: 0.0035 };
  };

  /* ---------- 5.2 reinforcing steel ---------- */
  EC.steel = function (fyk, o) {
    o = o || {};
    const gS = o.gS || EC.gamma.S;
    const fyd = fyk / gS;                          // (5.11)
    return { fyk, fyd, Es: EC.Es, eyd: fyd / EC.Es, gS };
  };

  /* ---------- 8.2.1(4) aggregate size parameter ---------- */
  EC.ddg = (Dlower, fck) => Math.min(40, fck <= 60 ? 16 + Dlower : 16 + Dlower * Math.pow(60 / fck, 2));

  EC.area = phi => Math.PI * phi * phi / 4;
  EC.clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- concrete stress-strain ---------- */
  // (8.4) parabola-rectangle, design
  EC.sigmaPR = function (eps, fcd, ec2, ecu) {
    ec2 = ec2 || 0.002; ecu = ecu || 0.0035;
    if (eps <= 0) return 0;
    if (eps < ec2) return fcd * (1 - Math.pow(1 - eps / ec2, 2));
    if (eps <= ecu + 1e-12) return fcd;
    return fcd; // beyond limit handled by caller
  };
  // (5.6)-(5.8) non-linear (Sargin) for structural analysis, mean values
  EC.sigmaNL = function (eps, c) {
    const k = 1.05 * c.Ecm * c.ec1 / c.fcm;
    const eta = eps / c.ec1;
    return c.fcm * (k * eta - eta * eta) / (1 + (k - 2) * eta);
  };

  /* ---------- steel stress, elastic-perfectly plastic (Fig 5.2 horizontal branch) ---------- */
  EC.sigmaS = (eps, s) => EC.clamp(eps * s.Es, -s.fyd, s.fyd);

  /* ---------- 8.1 rectangular stress block (Figure 8.2 d): xsb = 0.8 xu, stress fcd ---------- */
  // Singly/doubly reinforced design of a rectangular section for MEd (N=0).
  // returns required areas (mm²)
  EC.designRect = function (MEd, b, d, d2, c, s, xiLim) {
    const mu = MEd / (b * d * d * c.fcd);
    const muLim = 0.8 * xiLim * (1 - 0.4 * xiLim);
    const r = { mu, muLim, xiLim };
    if (mu <= muLim) {
      r.omega = 1 - Math.sqrt(1 - 2 * mu);
      r.xi = r.omega / 0.8;
      r.x = r.xi * d;
      r.z = d - 0.4 * r.x;
      r.As1 = MEd / (r.z * s.fyd);
      r.As2 = 0;
      r.doubly = false;
      r.es1 = c.ecu * (d - r.x) / r.x;
    } else {
      r.doubly = true;
      r.xi = xiLim; r.x = xiLim * d; r.z = d - 0.4 * r.x;
      const Mlim = muLim * b * d * d * c.fcd;
      r.Mlim = Mlim;
      const es2 = c.ecu * (r.x - d2) / r.x;
      r.es2 = es2;
      r.ss2 = Math.min(s.fyd, es2 * s.Es);
      const net2 = Math.max(1e-6, r.ss2 - c.fcd); // bar displaces block concrete
      r.As2 = (MEd - Mlim) / (net2 * (d - d2));
      r.As1 = (Mlim / r.z + r.As2 * net2) / s.fyd;
      r.es1 = c.ecu * (d - r.x) / r.x;
      r.omega = 0.8 * xiLim;
    }
    return r;
  };

  // Capacity of a rectangular / T section with given bars (rect. block, strain compatibility), N = 0.
  // sec: {b, h, bw?, hf?, layers:[{y (from top), As}]}
  EC.capacityBlock = function (sec, c, s) {
    const bAt = y => (sec.hf && y < sec.hf) ? sec.b : (sec.bw || sec.b);
    const Fc = x => { // block force & lever arm about top
      const a = 0.8 * x;
      if (!sec.hf || a <= sec.hf) { const bb = sec.hf ? sec.b : sec.b; return { F: bb * a * c.fcd, y: a / 2 }; }
      const F1 = sec.b * sec.hf * c.fcd, F2 = (sec.bw) * (a - sec.hf) * c.fcd;
      return { F: F1 + F2, y: (F1 * sec.hf / 2 + F2 * (sec.hf + (a - sec.hf) / 2)) / (F1 + F2) };
    };
    const force = x => {
      const cc = Fc(x); let N = cc.F;
      sec.layers.forEach(L => {
        const e = c.ecu * (x - L.y) / x; // + compression
        let sg = EC.sigmaS(e, s);
        if (L.y < 0.8 * x && sg > 0) sg -= c.fcd; // displaced concrete
        N += sg * L.As;
      });
      return N;
    };
    let lo = 1e-3, hi = sec.h * 1.25;
    for (let i = 0; i < 100; i++) { const m = (lo + hi) / 2; if (force(m) > 0) hi = m; else lo = m; }
    const x = (lo + hi) / 2, cc = Fc(x);
    // moments taken about the concrete compression resultant (tension → positive sagging)
    const layers = sec.layers.map(L => {
      const e = c.ecu * (x - L.y) / x; let sg = EC.sigmaS(e, s);
      const sgNet = (L.y < 0.8 * x && sg > 0) ? sg - c.fcd : sg;
      return { y: L.y, As: L.As, eps: e, sigma: sg, F: sgNet * L.As };
    });
    const M = layers.reduce((a, L) => a + (-L.F) * (L.y - cc.y), 0); // tension positive
    return { x, xsb: 0.8 * x, Fc: cc.F, yc: cc.y, M, layers };
  };

  /* ---------- general fibre section (parabola-rectangle), rectangular b×h ---------- */
  // strain plane defined by x (neutral axis depth from top). Compression +.
  EC.strainAt = function (x, h, y, c) {
    if (x <= h) return c.ecu * (x - y) / x;                      // pivot B (εcu at top)
    const yC = (1 - c.ec2 / c.ecu) * h;                           // pivot C, Fig 8.1
    return c.ec2 * (x - y) / (x - yC);
  };
  EC.fibreNM = function (sec, c, s, x, nStrip) {
    nStrip = nStrip || 80;
    const h = sec.h, b = sec.b, dy = h / nStrip;
    let N = 0, M = 0; // M about mid-depth, + compresses top
    for (let i = 0; i < nStrip; i++) {
      const y = (i + 0.5) * dy;
      const e = EC.strainAt(x, h, y, c);
      if (e > 0) { const f = EC.sigmaPR(e, c.fcd, c.ec2, c.ecu) * b * dy; N += f; M += f * (h / 2 - y); }
    }
    sec.layers.forEach(L => {
      const e = EC.strainAt(x, h, L.y, c);
      let sg = EC.sigmaS(e, s);
      if (e > 0) sg -= EC.sigmaPR(e, c.fcd, c.ec2, c.ecu);
      const f = sg * L.As; N += f; M += f * (h / 2 - L.y);
    });
    return { N, M };
  };
  // Interaction curve (M ≥ 0 side, bending compresses top). Returns array sorted by N ascending.
  EC.interaction = function (sec, c, s) {
    const pts = [];
    const AsTot = sec.layers.reduce((a, L) => a + L.As, 0);
    // pure tension
    let Mt = sec.layers.reduce((a, L) => a + (-s.fyd * L.As) * (sec.h / 2 - L.y), 0);
    pts.push({ N: -s.fyd * AsTot, M: Mt, x: 0 });
    const xs = [];
    for (let i = 0; i <= 60; i++) xs.push(sec.h * (0.01 + Math.pow(i / 60, 1.6) * 1.0));
    for (let i = 1; i <= 25; i++) xs.push(sec.h * (1 + Math.pow(i / 25, 2) * 40));
    xs.forEach(x => { const r = EC.fibreNM(sec, c, s, x); pts.push({ N: r.N, M: r.M, x }); });
    // pure compression (8.3)  (uniform εc2)
    const Nc = sec.b * sec.h * c.fcd + sec.layers.reduce((a, L) => a + L.As * (Math.min(s.fyd, c.ec2 * s.Es) - c.fcd), 0);
    const Mc = sec.layers.reduce((a, L) => a + L.As * (Math.min(s.fyd, c.ec2 * s.Es) - c.fcd) * (sec.h / 2 - L.y), 0);
    pts.push({ N: Nc, M: Mc, x: Infinity });
    pts.sort((a, b) => a.N - b.N);
    return pts;
  };
  EC.MRdAtN = function (pts, N) {
    if (N < pts[0].N || N > pts[pts.length - 1].N) return null;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (N >= a.N && N <= b.N) { const t = (N - a.N) / ((b.N - a.N) || 1); return a.M + t * (b.M - a.M); }
    }
    return null;
  };

  /* ---------- cracked elastic section (SLS) ---------- */
  EC.cracked = function (b, d, As, ae, As2, d2) {
    As2 = As2 || 0; d2 = d2 || 0;
    // b x²/2 + (ae-1)As2 (x-d2) = ae As (d-x)
    const A = b / 2, B = (ae - 1) * As2 + ae * As, C = -((ae - 1) * As2 * d2 + ae * As * d);
    const x = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
    const I = b * x * x * x / 3 + ae * As * (d - x) * (d - x) + (ae - 1) * As2 * (x - d2) * (x - d2);
    return { x, I };
  };

  /* ---------- 8.2 shear ---------- */
  EC.tauRdcMin = (fck, fyd, ddg, d, gV) => 11 / (gV || EC.gamma.V) * Math.sqrt(fck / fyd * ddg / d); // (8.20)
  EC.tauRdc = (rho, fck, ddg, d, gV) => 0.66 / (gV || EC.gamma.V) * Math.pow(100 * rho * fck * ddg / d, 1 / 3); // (8.27)

  /* ---------- 11.4.2 anchorage ---------- */
  EC.lbd = function (o) { // (11.3)
    const klb = o.klb || 50, kcp = o.kcp || 1.0, n = o.n || 1.5;
    const t1 = Math.pow(o.ssd / 435, n);
    const t2 = Math.pow(Math.max(25 / o.fck, 0.3), 0.5);   // 25/fck ≥ 0.3 → term ≥ ...
    const t3 = Math.pow(Math.max(o.phi / 20, 0.6), 1 / 3);
    const t4 = Math.pow(1.5 * o.phi / Math.min(o.cd, 3.75 * o.phi), 0.5);
    const l = klb * kcp * o.phi * t1 * t2 * t3 * t4;
    return { l: Math.max(l, 10 * o.phi), raw: l, t1, t2, t3, t4 };
  };

  /* ---------- Table 9.3 interpolation ---------- */
  EC.T93 = { // rows: system → [ωr=0.3:[60,45,30], 0.2:[...], 0.1:[...]]
    1: [[15, 14, 12], [17, 15, 13], [22, 19, 17]],
    2: [[20, 18, 16], [22, 20, 17], [29, 25, 22]],
    3: [[23, 21, 18], [26, 23, 20], [33, 29, 26]],
    4: [[7, 7, 6], [8, 7, 6], [10, 9, 8]]
  };
  EC.ldTable = function (sys, omega, llPct) {
    const rows = EC.T93[sys];
    const om = [0.3, 0.2, 0.1], ll = [60, 45, 30];
    const interp1 = (arr, xs, x) => { // xs descending
      if (x >= xs[0]) return arr[0];
      if (x <= xs[xs.length - 1]) return arr[arr.length - 1];
      for (let i = 0; i < xs.length - 1; i++) if (x <= xs[i] && x >= xs[i + 1]) { const t = (xs[i] - x) / (xs[i] - xs[i + 1]); return arr[i] + t * (arr[i + 1] - arr[i]); }
    };
    const byOm = rows.map(r => interp1(r, ll, llPct));
    return { value: interp1(byOm, om, omega), clampedOmega: EC.clamp(omega, 0.1, 0.3), clampedLL: EC.clamp(llPct, 30, 60) };
  };

  /* ---------- formatting ---------- */
  EC.f = function (v, dp) {
    if (v == null || !isFinite(v)) return '—';
    if (dp == null) { const a = Math.abs(v); dp = a >= 1000 ? 0 : a >= 100 ? 1 : a >= 10 ? 1 : a >= 1 ? 2 : 3; }
    return v.toFixed(dp);
  };
})(window.EC);
