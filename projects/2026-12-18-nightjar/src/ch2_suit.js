// Stage 2: the tuxedo as real parts on parametric surfaces (rest pose: T-pose, facing -Y, +X = wearer's left).
// Jacket sheet with overlapping fronts, set-in sleeves, creased trousers, peak lapels and collar, bib shirt with
// turn-down collar and French cuffs, bow tie, pockets, buttons, cap-toe shoes. Skin weights come from the body.
import { ss, lerp, clamp, rad, range, pl, cr, add, sub, mul, cross, nrm, readMesh, writeCo, makeGrid, sampleW, towardBone, meshObj, gridFaces } from './ch_util.js';
import { paint } from './c3d.js';
await ba.session.open({path: params.src});
const S = C.scene, arm = D.objects.get('Armature'), body = D.objects.get('Body');
const LM = JSON.parse(fs.read('ck/landmarks.json'));
const src = readMesh(body); src.grid = makeGrid(src.co, src.nv, 0.03); const notes = [];
const TAU = Math.PI * 2, uvOf = (F, T) => { const o = []; for (const f of F) for (const v of f) o.push(T[v]); return o; };
const part = () => ({V: [], F: [], T: []});
const addPart = (M, p) => { const b = M.V.length; for (const v of p.V) M.V.push(v); for (const f of p.F) M.F.push(f.map(i => i + b)); for (const t of (p.T ?? p.V.map(() => [0, 0]))) M.T.push(t); return b; };

// ---------- materials ----------
const TUX = {cols: ['#070506', '#130c0d', '#201617', '#2e2122', '#3f2f2e'], stops: [0.04, 0.26, 0.8, 1.7]};
const SAT = {cols: ['#060405', '#150e0f', '#281b1c', '#3d2c2c', '#574441'], stops: [0.03, 0.2, 0.6, 1.3]};
const SHIRT = {cols: ['#3b2d29', '#a59079', '#e4d2ba', '#f6ecdb'], stops: [0.03, 0.2, 0.7]};
const SHOE = {cols: ['#030203', '#0b0808', '#171112', '#251c1c'], stops: [0.05, 0.4, 1.2]};
const cloth = {coord: 'Generated', brush: 0.07, stroke: 0.14, hatch: 0.07, soft: 0.34};
const M = {
  tux: paint('P_Tux', {...TUX, ...cloth, brushScale: 14, uvScale: [1.4, 0.4, 1.4], planes: {scale: 6, amt: 0.16}, bbox: [0.46, 0.27, 0.66],
    lines: [{at: 0.5, w: 0.0022, gain: 0.5, from: 0.335}, {at: 0.5, w: 0.0022, gain: 0.25, to: 0.335}, {at: 0.29, w: 0.001, gain: 0.66}, {at: 0.71, w: 0.001, gain: 0.66}, {at: 0.085, w: 0.0009, gain: 0.72, from: 0.31, to: 0.70}, {at: 0.915, w: 0.0009, gain: 0.72, from: 0.31, to: 0.70}]}),
  sleeve: paint('P_TuxSleeve', {...TUX, ...cloth, brushScale: 10, planes: {scale: 6, amt: 0.16}, bbox: [0.54, 0.1, 0.1], lines: [{at: 0.32, w: 0.006, gain: 0.66}]}),
  leg: paint('P_TuxLeg', {...TUX, ...cloth, brushScale: 10, uvScale: [1, 1, 0.3], planes: {scale: 6, amt: 0.12}, bbox: [0.19, 0.23, 1.06], lines: [{at: 0.25, w: 0.004, gain: 0.7}]}),
  tuxS: paint('P_TuxS', {...TUX, ...cloth, brushScale: 5}),
  satin: paint('P_Satin', {...SAT, ...cloth, brushScale: 5, brush: 0.3, planes: {scale: 7, amt: 0.15}, bbox: [0.15, 0.1, 0.35], gloss: {rough: 0.32, thresh: 0.55, col: '#3a2c2a', amt: 0.8}}),
  shirt: paint('P_Shirt', {...SHIRT, ...cloth, brushScale: 5, hatch: 0.1, stroke: 0.35, planes: {scale: 14, amt: 0.14}, bbox: [0.2, 0.1, 0.4],
    lines: [0.040, 0.070, 0.100, 0.130, 0.160].flatMap(d => [{at: 0.5 - d, w: 0.0028, gain: 0.9}, {at: 0.5 + d, w: 0.0028, gain: 0.9}])}),
  shirtS: paint('P_ShirtS', {...SHIRT, ...cloth, brushScale: 5, hatch: 0.1, stroke: 0.35}),
  shoe: paint('P_Shoe', {...SHOE, ...cloth, brushScale: 5, brush: 0.2, stroke: 0.2, gloss: {rough: 0.16, thresh: 0.45, col: '#8f7f76', amt: 1}}),
  sole: paint('P_Sole', {...SHOE, ...cloth, brushScale: 5}),
  stud: paint('P_Stud', {...SHOE, ...cloth, brushScale: 5, brush: 0.1, stroke: 0.1, gloss: {rough: 0.2, thresh: 0.5, col: '#9a8a80', amt: 1}}),
  skin: paint('P_Skin', {cols: ['#1a0c0e', '#5a2e2a', '#a85e3a', '#d48f52', '#f0c088'], stops: [0.02, 0.12, 0.42, 1.15], hatch: 0.13, strokeFine: 5, strokeLen: 1.1, stroke: 0.5, brush: 0.4}),
  hairDk: paint('P_HairBase', {cols: ['#070403', '#160a06', '#2c150c', '#4a2512'], stops: [0.04, 0.3, 1.0], brushScale: 14}),
};
body.data.materials.clear(); body.data.materials.append(M.skin);
{ const c = D.objects.get('HairCap'); c.data.materials.clear(); c.data.materials.append(M.hairDk); }

// ---------- jacket torso: rings of a super-ellipse; above the shoulder tip they close in like a bottle neck ----------
const PX = 2.5, sp = t => Math.sign(t) * Math.pow(Math.abs(t), 2 / PX);
const TOR = [   // z, half-width, front y, back y  (front runs straight down from the chest; above it slopes back to the collar)
  [0.86, 0.180, -0.112, 0.134], [0.90, 0.182, -0.114, 0.137], [0.98, 0.180, -0.115, 0.136], [1.06, 0.172, -0.115, 0.126], [1.13, 0.166, -0.116, 0.119],
  [1.19, 0.163, -0.117, 0.117], [1.26, 0.172, -0.121, 0.126], [1.32, 0.185, -0.124, 0.140], [1.38, 0.198, -0.124, 0.150], [1.41, 0.205, -0.122, 0.153],
  [1.44, 0.211, -0.104, 0.153], [1.47, 0.219, -0.082, 0.150], [1.497, 0.226, -0.061, 0.144], [1.510, 0.186, -0.051, 0.138], [1.525, 0.140, -0.044, 0.129], [1.540, 0.094, -0.040, 0.119], [1.552, 0.066, -0.038, 0.108]];
const ring = z => { let a, yf, yb; if (z >= 1.47) [a, yf, yb] = pl(TOR, z); else { a = cr(TOR, z, 1); yf = cr(TOR, z, 2); yb = cr(TOR, z, 3); } return {a, yc: (yf + yb) / 2, b: (yb - yf) / 2}; };
const torP = (th, z, off = 0) => { const t = ring(z); return [(t.a + off) * sp(Math.sin(th)), t.yc - (t.b + off) * sp(Math.cos(th)), z]; };
const thOfX = (x, z) => { const u = clamp(x / ring(z).a, -0.999, 0.999); return Math.asin(Math.sign(u) * Math.pow(Math.abs(u), PX / 2)); };
const frontY = (x, z, off = 0) => { const t = ring(z), u = Math.min(0.9995, Math.abs(x) / (t.a + off)); return t.yc - (t.b + off) * Math.pow(1 - Math.pow(u, PX), 1 / PX); };
const torN = (th, z) => { const e = 0.01, a = torP(th - e, z), b = torP(th + e, z), c = torP(th, z - e), d = torP(th, Math.min(1.55, z + e)); return nrm(cross(sub(b, a), sub(d, c))); };
const ZB = 1.19;                                   // the single button
const edgeX = z => { if (z >= 1.17) return Math.max(-0.018, 0.256 * (z - 1.242)); if (z >= 0.97) return -0.018; const R = 0.07, d = 0.97 - z; return -0.018 + R - Math.sqrt(Math.max(0, R * R - d * d)); };
const lapZ = z => 1 - ss(1.23, 1.27, z);           // where the fronts lie over each other
const Wof = (p, o = {}) => sampleW(src, p, o);
const skirt = z => 0.55 * (1 - ss(0.97, 1.07, z));
// a structured shoulder stays with the collar bone: move most of the upper-arm weight of jacket-body parts there
const yoke = (w, k = params.yoke ?? 0.85) => { const o = {...w}; for (const s of ['_l', '_r']) for (const b of ['upperarm', 'lowerarm']) { const v = o[b + s]; if (!v) continue; o[b + s] = v * (1 - k); o['clavicle' + s] = (o['clavicle' + s] || 0) + v * k; } return o; };
{
  const zs = [0.900, 0.905, 0.915, 0.93, 0.95, 0.97, ...range(0.99, 1.47, 24), 1.485, 1.497, 1.505, 1.513, 1.521, 1.529, 1.537, 1.545, 1.552], Mc = 72, V = [], T = [], F = [], Wt = [];
  for (const z of zs) { const t = ring(z), xe = Math.min(edgeX(z), 0.80 * t.a), th0 = thOfX(xe, z), th1 = TAU - th0, lap = lapZ(z);
    for (let c = 0; c <= Mc; c++) { const th = lerp(th0, th1, c / Mc), p0 = torP(th, z); let off = 0;
      if (Math.cos(th) > 0 && lap > 0) off = (c < Mc / 2 ? 0.0045 * (1 - ss(0, 0.05, p0[0])) : -0.0015 * (1 - ss(0, 0.05, -p0[0]))) * lap;
      if (c < Mc / 2 && Math.cos(th) < 0) off += 0.003 * (1 - ss(0, 0.035, Math.abs(p0[0]))) * (1 - ss(1.08, 1.13, z));          // vent: one side steps over the other
      const p = off ? torP(th, z, off) : p0; V.push(p); T.push([th / TAU, (z - 0.9) / 0.66]); Wt.push(yoke(towardBone(Wof(p), 'pelvis', skirt(z)))); } }
  gridFaces(F, 0, zs.length, Mc + 1);
  const ob = await meshObj('Jacket', V, F, {mat: M.tux, uv: uvOf(F, T), arm, weights: Wt});
  if (params.csmooth ?? true) { const cs = ob.modifiers.new('Cloth', 'CORRECTIVE_SMOOTH'); cs.rest_source = 'ORCO'; cs.factor = 0.5; cs.iterations = 6; cs.use_pin_boundary = true; }
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0035; so.offset = -1; so.use_rim = true;
}

// ---------- sleeves: tubes from inside the armhole to the wrist, flattened toward the cuff ----------
const ARMT = [[0.125, 0.0545], [0.150, 0.054], [0.20, 0.0525], [0.28, 0.0485], [0.36, 0.046], [0.44, 0.0435], [0.54, 0.0410], [0.62, 0.0385], [0.682, 0.0372]];
const armAx = x => { const t = clamp((x - 0.175) / (0.694 - 0.175)); return [lerp(0.066, 0.0595, t) + 0.006 * Math.sin(Math.PI * t), lerp(1.447, 1.450, t)]; };
const armR = (x, ph) => { const r = cr(ARMT, x, 1), fl = ss(0.50, 0.68, x), cap = 1 + (params.cap ?? 0.30) * (1 - ss(0.15, 0.27, x)) * Math.pow(Math.max(0, Math.sin(ph)), 1.5); return [r * lerp(1, 1.11, fl) * Math.cos(ph), r * lerp(1, 0.90, fl) * Math.sin(ph) * cap]; };
const armP = (sg, x, ph, off = 0) => { const [ay, az] = armAx(x), [ry, rz] = armR(x, ph), k = 1 + off / cr(ARMT, x, 1); return [sg * x, ay + ry * k, az + rz * k]; };
const XSL = 0.682;                                  // sleeve end
for (const sg of [1, -1]) {
  const xs = [0.138, 0.150, 0.164, 0.180, 0.198, 0.218, 0.242, ...range(0.27, 0.66, 15), 0.672, XSL], N = 20, V = [], T = [], F = [], Wt = [];
  xs.forEach((x, i) => { for (let k = 0; k < N; k++) { const ph = k / N * TAU; let off = 0;
      if (x > 0.36 && x < 0.52) off = 0.0035 * Math.exp(-(((x - 0.44) / 0.035) ** 2)) * Math.max(0, -Math.sin(ph + 0.6)) * Math.sin((x - 0.36) * 120);      // soft folds inside the elbow
      const p = armP(sg, x, ph, off); V.push(p); T.push([k / N, i / (xs.length - 1)]); Wt.push(towardBone(Wof(p), 'upperarm' + (sg > 0 ? '_l' : '_r'), 0.9 * (1 - ss(0.20, 0.30, x)))); } });
  gridFaces(F, 0, xs.length, N, {closed: true, flip: sg < 0});
  const uv = []; for (let r = 0; r < xs.length - 1; r++) for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N, v0 = r / (xs.length - 1), v1 = (r + 1) / (xs.length - 1); if (sg < 0) uv.push([u0, v0], [u0, v1], [u1, v1], [u1, v0]); else uv.push([u0, v0], [u1, v0], [u1, v1], [u0, v1]); }
  const ob = await meshObj(sg > 0 ? 'Sleeve_L' : 'Sleeve_R', V, F, {mat: M.sleeve, uv, arm, weights: Wt});
  if (params.csmooth ?? true) { const cs = ob.modifiers.new('Cloth', 'CORRECTIVE_SMOOTH'); cs.rest_source = 'ORCO'; cs.factor = 0.5; cs.iterations = 6; cs.use_pin_boundary = true; }
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0035; so.offset = -1; so.use_rim = true;
}

// ---------- trousers: one tube per leg; above the crotch each becomes half of the hips, meeting on the centre seam ----------
const LEGT = [[0.045, 0.118, 0.088, 0.050], [0.12, 0.118, 0.088, 0.051], [0.25, 0.119, 0.084, 0.056], [0.40, 0.118, 0.072, 0.064], [0.54, 0.114, 0.054, 0.072], [0.70, 0.098, 0.040, 0.083], [0.80, 0.093, 0.033, 0.089], [0.873, 0.091, 0.030, 0.0905]];
const HIP = [[0.873, 0.1815, -0.098, 0.128], [0.95, 0.178, -0.103, 0.130], [1.02, 0.168, -0.104, 0.118], [1.10, 0.158, -0.105, 0.104]];
const X0 = 0.0008;
function hipPt(z, ph) { const [a, yf, yb] = pl(HIP, Math.max(0.873, z)), yc = (yf + yb) / 2, b = (yb - yf) / 2, c = [0.45 * a, yc], dx = Math.cos(ph), dy = Math.sin(ph); let lo = 0, hi = 0.5;
  const inside = s => { const x = c[0] + dx * s, y = c[1] + dy * s; return x >= X0 && Math.pow(Math.abs(x) / a, PX) + Math.pow(Math.abs(y - yc) / b, PX) <= 1; };
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (inside(m)) lo = m; else hi = m; } return [c[0] + dx * lo, c[1] + dy * lo]; }
const wrapA = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
function legPt(z, ph) {      // (x, y) for the left leg; ph = -90 deg is the front crease, 0 the outseam
  const cx = cr(LEGT, Math.min(z, 0.873), 1), cy = cr(LEGT, Math.min(z, 0.873), 2), r0 = cr(LEGT, Math.min(z, 0.873), 3);
  const fr = Math.max(0, 1 - Math.abs(wrapA(ph + Math.PI / 2)) / 0.62), bk = Math.max(0, 1 - Math.abs(wrapA(ph - Math.PI / 2)) / 0.62), fade = 1 - ss(0.74, 0.88, z);
  let r = r0 + (0.0065 * fr + 0.0035 * bk) * fade;
  const front = Math.max(0, Math.cos(ph + Math.PI / 2)); r *= 1 + 0.055 * front * Math.exp(-(((z - 0.135) / 0.03) ** 2)) - 0.03 * front * Math.exp(-(((z - 0.19) / 0.03) ** 2));     // the break over the shoe
  const pc = [cx + r * Math.cos(ph), cy + r * Math.sin(ph)], t = ss(0.80, 0.905, z); if (t <= 0) return pc; const pd = hipPt(z, ph); return [lerp(pc[0], pd[0], t), lerp(pc[1], pd[1], t)]; }
for (const sg of [1, -1]) {
  const zs = [0.045, 0.06, 0.08, 0.10, 0.125, 0.15, 0.18, ...range(0.21, 0.81, 20), 0.835, 0.855, 0.873, 0.89, 0.91, 0.94, 0.98, 1.02, 1.06, 1.10], N = 28, V = [], T = [], F = [], Wt = [];
  const ok = i => src.co[i * 3] * sg > -0.004;
  zs.forEach((z, i) => { for (let k = 0; k < N; k++) { const ph = -Math.PI / 2 + k / N * TAU, [x, y] = legPt(z, ph), lift = 0.02 * Math.max(0, Math.cos(ph + Math.PI / 2)) ** 2 * (1 - ss(0.045, 0.22, z));
      const p = [sg * x, y, z + lift]; V.push(p); T.push([k / N, (z - 0.045) / 1.055]); Wt.push(Wof(p, {ok})); } });
  gridFaces(F, 0, zs.length, N, {closed: true, flip: sg < 0});
  const uv = []; for (let r = 0; r < zs.length - 1; r++) for (let k = 0; k < N; k++) { const u0 = k / N, u1 = (k + 1) / N, v0 = T[r * N][1], v1 = T[(r + 1) * N][1]; if (sg < 0) uv.push([u0, v0], [u0, v1], [u1, v1], [u1, v0]); else uv.push([u0, v0], [u1, v0], [u1, v1], [u0, v1]); }
  const ob = await meshObj(sg > 0 ? 'Trousers_L' : 'Trousers_R', V, F, {mat: M.leg, uv, arm, weights: Wt});
  // the pressed creases are real edges: mark the front and back columns sharp
  { const me = ob.data, ne = me.edges.length, ev = new Int32Array(ne * 2); me.edges.foreach_get('vertices', ev); const sh = new Array(ne).fill(false);
    for (let e = 0; e < ne; e++) { const a = ev[e * 2], b = ev[e * 2 + 1], ka = a % N, kb = b % N; if (ka === kb && (ka === 0 || ka === N / 2) && Math.max(a, b) < N * 30) sh[e] = true; }
    me.edges.foreach_set('use_edge_sharp', sh); }
  if (params.csmooth ?? true) { const cs = ob.modifiers.new('Cloth', 'CORRECTIVE_SMOOTH'); cs.rest_source = 'ORCO'; cs.factor = 0.4; cs.iterations = 4; cs.use_pin_boundary = true; }
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.003; so.offset = -1; so.use_rim = true;
}

// ---------- draped pieces on the jacket front ----------
// rows of z, columns between xin(z) and xout(z); off(s, z, x) lifts the piece off the chest
function drape(zs, xin, xout, cols, off) { const p = part(), fl = xout(zs[0] + 1e-4) < xin(zs[0] + 1e-4) || xout(zs[zs.length - 1]) < xin(zs[zs.length - 1]);
  zs.forEach((z, r) => { for (let c = 0; c <= cols; c++) { const s = c / cols, x = lerp(xin(z), xout(z), s); p.V.push([x, frontY(x, z, off(s, z, x)), z]); p.T.push([s, r / (zs.length - 1)]); } });
  gridFaces(p.F, 0, zs.length, cols + 1, {flip: fl}); return p; }
const TIP = [0.141, 1.506], NOTCH = [0.104, 1.487], outerX = z => { const t = clamp((z - ZB) / (1.50 - ZB)); return -0.018 + 0.154 * t + 0.008 * Math.sin(Math.PI * t); };
for (const sg of [1, -1]) {
  const Mx = part(), top = sg > 0 ? 0.0045 : -0.0015;
  const off = (s, z, x) => (0.0015 + 0.0062 * ss(0, 0.3, s) - 0.0015 * ss(0.75, 1, s)) * (0.45 + 0.55 * ss(ZB, 1.27, z)) + top * (1 - ss(0, 0.05, Math.abs(x))) * lapZ(z);
  const gx = z => Math.min(0.8 * ring(z).a, edgeX(z));
  addPart(Mx, drape(range(ZB, NOTCH[1], 12), z => sg * edgeX(z), z => sg * outerX(z), 6, off));                                                                          // body of the lapel
  addPart(Mx, drape(range(NOTCH[1], 1.538, 4), z => sg * gx(z), z => sg * Math.max(gx(z) + 0.002, lerp(NOTCH[0], 0.079, (z - NOTCH[1]) / 0.051)), 4, (s, z, x) => off(0.5 + s * 0.3, z, x)));   // up the gorge to the neck
  addPart(Mx, drape(range(NOTCH[1], TIP[1], 3), z => sg * lerp(NOTCH[0], TIP[0] - 0.002, (z - NOTCH[1]) / (TIP[1] - NOTCH[1])), z => sg * lerp(outerX(NOTCH[1]), TIP[0], (z - NOTCH[1]) / (TIP[1] - NOTCH[1])), 2, (s, z, x) => off(0.8, z, x)));   // the peak
  const ob = await meshObj(sg > 0 ? 'Lapel_L' : 'Lapel_R', Mx.V, Mx.F, {mat: M.satin, uv: uvOf(Mx.F, Mx.T), arm, weights: Mx.V.map(p => yoke(Wof(p)))});
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0028; so.offset = -1; so.use_rim = true;
}
// shirt bib behind the V, with a raised placket
{ const wB = z => Math.min(0.78 * ring(z).a, Math.max(0, edgeX(z)) + 0.04), p = drape(range(1.165, 1.522, 17), z => -wB(z), z => wB(z), 24, (s, z, x) => -0.0065 + 0.0012 * (1 - ss(0.010, 0.013, Math.abs(x))));
  p.T = p.V.map(v => [0.5 + v[0] / 0.3, (v[2] - 1.165) / 0.39]);
  await meshObj('ShirtBib', p.V, p.F, {mat: M.shirt, uv: uvOf(p.F, p.T), arm, weights: p.V.map(q => yoke(Wof(q)))}); }

// ---------- small hard parts ----------
function disc(c, n, r, depth, seg = 12, dome = 0.0008) { const nn = nrm(n), t1 = nrm(cross(Math.abs(nn[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], nn)), t2 = cross(nn, t1), p = {V: [], F: []};
  p.V.push(add(c, mul(nn, depth + dome)));
  for (const [rr, dd] of [[r, depth], [r * 1.06, -0.001]]) for (let k = 0; k < seg; k++) { const a = k / seg * TAU; p.V.push(add(add(c, add(mul(t1, Math.cos(a) * rr), mul(t2, Math.sin(a) * rr))), mul(nn, dd))); }
  for (let k = 0; k < seg; k++) { const k2 = (k + 1) % seg; p.F.push([0, 1 + k, 1 + k2]); p.F.push([1 + k, 1 + seg + k, 1 + seg + k2, 1 + k2]); } return p; }
async function hard(name, parts, mat) {       // parts: [{V, F, at}] each rigid with the weights found at 'at'
  const Mx = part(), Wt = []; for (const p of parts) { addPart(Mx, p); const w = Wof(p.at); for (let i = 0; i < p.V.length; i++) Wt.push(w); }
  return meshObj(name, Mx.V, Mx.F, {mat, arm, weights: Wt}); }
{ const bx = -0.002, by = frontY(bx, ZB, 0.0045), ps = [{...disc([bx, by, ZB], [0, -1, 0], 0.0108, 0.0042, 14), at: [bx, by, ZB]}];        // front button
  for (const sg of [1, -1]) for (const x of [0.632, 0.646, 0.660]) { const ph = rad(52), c = armP(sg, x, ph, 0.0004), a = armAx(x), n = nrm([0, c[1] - a[0], c[2] - a[1]]); ps.push({...disc(c, n, 0.0056, 0.0028, 10), at: c}); }   // three on each sleeve
  await hard('Buttons', ps, M.satin); }
{ const ps = []; for (const z of [1.392, 1.352, 1.312]) { const y = frontY(0, z, -0.0053); ps.push({...disc([0, y, z], [0, -1, 0], 0.0043, 0.0022, 10), at: [0, y, z]}); }          // shirt studs
  for (const sg of [1, -1]) { const x = 0.6915, ph = rad(52), a = armAx(x), ry = 0.0392, rz = 0.0312, c = [sg * x, a[0] + ry * Math.cos(ph), a[1] + rz * Math.sin(ph)], n = nrm([0, Math.cos(ph) / ry, Math.sin(ph) / rz]); ps.push({...disc(c, n, 0.0072, 0.0035, 12), at: c}); }   // cufflinks
  await hard('Studs', ps, M.stud); }

// ---------- pockets: flaps on the hips, a welt and square on the left chest ----------
{ const flaps = part(), sq = part();
  for (const sg of [1, -1]) { const zt = 1.118, n = 10, m = 4, p = part(), th0 = thOfX(0.088, 1.10), th1 = thOfX(0.168, 1.10);
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, th = sg * lerp(th0, th1, u), round = 0.012 * Math.pow(Math.abs(2 * u - 1), 5) * v, z = zt - 0.007 * u - 0.047 * v + round; p.V.push(torP(th, z, 0.001 + 0.0032 * Math.sin(Math.PI * Math.min(1, v * 1.4 + 0.25)))); p.T.push([u, v]); }
    gridFaces(p.F, 0, m + 1, n + 1, {flip: sg > 0}); addPart(flaps, p); }
  { const n = 8, p = part(), q = part(), th0 = thOfX(0.100, 1.39), th1 = thOfX(0.172, 1.39), zw = u => 1.384 + 0.012 * u;
    for (let j = 0; j <= 2; j++) for (let i = 0; i <= n; i++) { const u = i / n, th = lerp(th0, th1, u); p.V.push(torP(th, zw(u) + 0.021 * j / 2, 0.0022)); p.T.push([u, j / 2]); }
    gridFaces(p.F, 0, 3, n + 1); addPart(flaps, p);
    for (let j = 0; j <= 3; j++) for (let i = 0; i <= n; i++) { const u = i / n, th = lerp(th0 + 0.01, th1 - 0.004, u), h = 0.004 + 0.024 * Math.pow(u, 0.8); q.V.push(torP(th, zw(u) + 0.017 + h * j / 3, 0.0012 + 0.0022 * (j / 3))); q.T.push([u, j / 3]); }
    gridFaces(q.F, 0, 4, n + 1); addPart(sq, q); }
  const fo = await meshObj('PocketFlaps', flaps.V, flaps.F, {mat: M.tuxS, uv: uvOf(flaps.F, flaps.T), arm, weights: flaps.V.map(p => yoke(towardBone(Wof(p), 'pelvis', skirt(p[2]))))});
  { const so = fo.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0026; so.offset = -1; so.use_rim = true; }
  const po = await meshObj('PocketSquare', sq.V, sq.F, {mat: M.shirtS, uv: uvOf(sq.F, sq.T), arm, weights: sq.V.map(p => yoke(Wof(p)))});
  { const so = po.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.002; so.offset = -1; so.use_rim = true; } }

// ---------- collars ----------
const CB = [[1.470, 0.066, -0.050, 0.112], [1.500, 0.060, -0.040, 0.108], [1.530, 0.056, -0.034, 0.105], [1.580, 0.053, -0.030, 0.102]];
const colP = (th, z, off = 0) => { const [a, yf, yb] = pl(CB, z); return [(a + off) * Math.sin(th), (yf + yb) / 2 - ((yb - yf) / 2 + off) * Math.cos(th), z]; };
const deg = th => Math.abs(wrapA(th)) * 180 / Math.PI, zTop = th => 1.552 + 0.032 * ss(12, 75, deg(th));
const colW = p => { const t = ss(1.50, 1.575, p[2]); return {spine_03: 1 - 0.3 * t, neck_01: 0.3 * t}; };
{ const Mx = part(), n = 44;
  { const p = part(), m = 5; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const th = i / n * TAU; p.V.push(colP(th, lerp(1.495, zTop(th), j / m))); p.T.push([i / n, j / m]); } gridFaces(p.F, 0, m + 1, n, {closed: true}); addPart(Mx, p); }     // the band
  { const p = part(), m = 6, a0 = rad(6), k = n; for (let j = 0; j <= m; j++) for (let i = 0; i <= k; i++) { const th = lerp(a0, TAU - a0, i / k), d = deg(th), t = j / m;
      const Ln = d < 38 ? lerp(0.012, 0.050, (d - 6) / 32) : lerp(0.050, 0.036, ss(38, 85, d)); p.V.push(colP(th, zTop(th) + 0.0015 * Math.sin(Math.PI * Math.min(1, t * 3)) - Ln * t, 0.0028 + (0.0045 + 0.0015 * (1 - ss(25, 70, d))) * t * t)); p.T.push([i / k, t]); }
    gridFaces(p.F, 0, m + 1, k + 1, {flip: true}); addPart(Mx, p); }                                                                                                                                                             // the leaf, folded down
  const ob = await meshObj('ShirtCollar', Mx.V, Mx.F, {mat: M.shirtS, uv: uvOf(Mx.F, Mx.T), arm, weights: Mx.V.map(colW)});
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0022; so.offset = -1; so.use_rim = true; }
{ const JC = [[1.506, 0.100, -0.052, 0.130], [1.522, 0.088, -0.046, 0.124], [1.540, 0.074, -0.040, 0.116], [1.557, 0.0645, -0.035, 0.1105]], p = part(), n = 40, m = JC.length - 1;
  for (let j = 0; j <= m; j++) { const [z, a, yf, yb] = JC[j], a0 = rad(lerp(30, 50, j / m)); for (let i = 0; i <= n; i++) { const th = lerp(a0, TAU - a0, i / n); p.V.push([a * Math.sin(th), (yf + yb) / 2 - (yb - yf) / 2 * Math.cos(th), z + 0.004 * (1 - Math.cos(th)) / 2 * (j / m)]); p.T.push([i / n, j / m]); } }
  gridFaces(p.F, 0, m + 1, n + 1);
  const ob = await meshObj('JacketCollar', p.V, p.F, {mat: M.tuxS, uv: uvOf(p.F, p.T), arm, weights: p.V.map(q => ({spine_03: 1 - 0.15 * ss(1.52, 1.557, q[2]), neck_01: 0.15 * ss(1.52, 1.557, q[2])}))});
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.004; so.offset = -1; so.use_rim = true; }

// ---------- bow tie ----------
{ const Mx = part(), zc = 1.525, yT = colP(0, zc)[1] - 0.016;
  for (const sg of [1, -1]) { const p = part(), nu = 9, nv = 8;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv * 2 - 1, h = lerp(0.0115, 0.030, Math.pow(u, 0.75)) * (1 - 0.10 * u * u * (1 - v * v));
      const y = yT + 0.20 * 0.055 * u * u - 0.0065 * Math.pow(1 - u, 1.3) * Math.cos(Math.PI * 1.5 * v) - 0.0045 * Math.sin(Math.PI * u) * (1 - 0.5 * v * v);
      p.V.push([sg * (0.008 + 0.047 * u), y, zc + v * h]); p.T.push([u, j / nv]); }
    gridFaces(p.F, 0, nv + 1, nu + 1, {flip: sg < 0}); addPart(Mx, p); }
  { const p = part(), n = 12, m = 4; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, x = lerp(-0.0105, 0.0105, j / m), bul = 1 + 0.12 * Math.sin(Math.PI * j / m); p.V.push([x, yT + 0.002 - 0.0095 * bul * Math.cos(a), zc + 0.0135 * bul * Math.sin(a)]); p.T.push([i / n, j / m]); }
    gridFaces(p.F, 0, m + 1, n, {closed: true, flip: true}); addPart(Mx, p); }                                                                                    // the knot
  const ob = await meshObj('BowTie', Mx.V, Mx.F, {mat: M.satin, uv: uvOf(Mx.F, Mx.T), arm, rigid: 'spine_03'});
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0035; so.offset = 0; so.use_rim = true; }

// ---------- French cuffs ----------
for (const sg of [1, -1]) { const xs = [0.655, 0.668, 0.682, 0.693, 0.701], n = 20, p = part();
  xs.forEach((x, r) => { const a = armAx(x), fl = 1 + 0.03 * ss(0.682, 0.701, x); for (let k = 0; k < n; k++) { const ph = k / n * TAU; p.V.push([sg * x, a[0] + 0.0385 * fl * Math.cos(ph), a[1] + 0.0305 * fl * Math.sin(ph)]); p.T.push([k / n, r / 4]); } });
  gridFaces(p.F, 0, xs.length, n, {closed: true, flip: sg < 0});
  const ob = await meshObj(sg > 0 ? 'Cuff_L' : 'Cuff_R', p.V, p.F, {mat: M.shirtS, arm, weights: p.V.map(q => Wof(q))});
  const so = ob.modifiers.new('Thick', 'SOLIDIFY'); so.thickness = 0.0022; so.offset = -1; so.use_rim = true; }

// ---------- shoes: cap-toe oxfords, upper on a welted sole with a heel block ----------
for (const sg of [1, -1]) {
  const cx = 0.128, up = part(), so_ = part(), n = 14, okF = i => src.co[i * 3] * sg > 0 && src.co[i * 3 + 2] < 0.2;
  const RS = [[-0.150, 0.016, 0.014, 0.000], [-0.143, 0.030, 0.024, 0.000], [-0.125, 0.041, 0.031, 0.000], [-0.095, 0.0475, 0.037, 0.000], [-0.055, 0.050, 0.043, 0.000], [-0.015, 0.0485, 0.054, 0.002],
    [0.025, 0.045, 0.070, 0.004], [0.060, 0.041, 0.082, 0.005], [0.095, 0.0375, 0.086, 0.005], [0.125, 0.033, 0.084, 0.004], [0.140, 0.025, 0.074, 0.003], [0.146, 0.012, 0.060, 0.002]];   // y, half-width, top height, sole lift
  const baseZ = y => -0.006 + 0.010 + 0.014 * ss(-0.04, 0.03, y);          // top of the sole plate: the waist of the shoe rises to the heel
  RS.forEach(([y, w, h], r) => { for (let k = 0; k < n; k++) { const t = k / (n - 1) * Math.PI, b = baseZ(y); up.V.push([sg * (cx + w * Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), 0.62)), y, b + (h - b) * Math.pow(Math.sin(t), 0.72)]); up.T.push([k / (n - 1), r / (RS.length - 1)]); } });
  gridFaces(up.F, 0, RS.length, n, {flip: sg < 0});
  const ob = await meshObj(sg > 0 ? 'Shoe_L' : 'Shoe_R', up.V, up.F, {mat: M.shoe, uv: uvOf(up.F, up.T), arm, weights: up.V.map(p => Wof(p, {ok: okF}))});
  ob.data.materials.append(M.stud);
  // sole plate (outline a little proud of the upper) and heel block
  const ol = []; for (const [y, w] of RS) ol.push([cx + w + 0.0035, y]); for (const [y, w] of RS.slice().reverse()) ol.push([cx - w - 0.0035, y]); const m = ol.length;
  ol.forEach(([x, y]) => so_.V.push([sg * x, y, baseZ(y)])); ol.forEach(([x, y]) => so_.V.push([sg * x, y, baseZ(y) - 0.009]));
  const fl = sg < 0; so_.F.push(fl ? ol.map((_, i) => m - 1 - i) : ol.map((_, i) => i)); so_.F.push(fl ? ol.map((_, i) => m + i) : ol.map((_, i) => m + (m - 1 - i)));
  for (let i = 0; i < m; i++) { const j = (i + 1) % m; so_.F.push(fl ? [i, j, m + j, m + i] : [j, i, m + i, m + j]); }
  { const b = so_.V.length, hy0 = 0.062, pts = []; for (const [y, w] of RS) if (y >= hy0) pts.push([cx + w + 0.003, y]); for (const [y, w] of RS.slice().reverse()) if (y >= hy0) pts.push([cx - w - 0.003, y]); const k = pts.length;
    pts.forEach(([x, y]) => so_.V.push([sg * x, y, baseZ(y) - 0.008])); pts.forEach(([x, y]) => so_.V.push([sg * x, y, -0.007]));
    so_.F.push(fl ? pts.map((_, i) => b + k + i) : pts.map((_, i) => b + k + (k - 1 - i))); for (let i = 0; i < k; i++) { const j = (i + 1) % k; so_.F.push(fl ? [b + i, b + j, b + k + j, b + k + i] : [b + j, b + i, b + k + i, b + k + j]); } }
  await meshObj(sg > 0 ? 'Sole_L' : 'Sole_R', so_.V, so_.F, {mat: M.sole, smooth: false, arm, weights: so_.V.map(p => Wof([p[0], p[1], Math.max(0.01, p[2])], {ok: okF}))});
}

// ---------- the neck is tucked inside the collar (a collar presses the neck in a little), so the skin stays whole when the head turns ----------
{ const {nv, co} = src; let tucked = 0;
  for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2]; if (z < 1.5 || z > 1.612 || Math.abs(x) > 0.12) continue;
    const t = ss(-0.035, -0.02, y); if (t <= 0) continue;                 // only the sides and back of the neck; the chin and the skin under it are in front and stay
    const [ca, yf, yb] = pl(CB, Math.min(z, 1.58)), yc = (yf + yb) / 2, cb = (yb - yf) / 2, m = 0.0045, q = Math.hypot(x / (ca - m), (y - yc) / (cb - m)), lim = 1 + 0.6 * ss(1.578, 1.612, z);
    if (q <= lim || q > 2.2) continue; const k = lerp(1, lim / q, t); co[i * 3] = x * k; co[i * 3 + 1] = yc + (y - yc) * k; tucked++; }
  writeCo(body, co); notes.push('neck verts tucked into the collar: ' + tucked); }
// ---------- hide the body under the clothes: only head, neck inside the collar, and hands stay ----------
{ const {nv, co} = src, hide = [], keep = i => { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2], a = Math.abs(x);
    if (a > 0.668) return true; if (z < 1.508) return false; if (z > 1.585) return a < 0.14; if (z > 1.548 && y < -0.02) return true;      /* under the chin: skin, never cloth */ const [ca, yf, yb] = pl(CB, z), yc = (yf + yb) / 2, cb = (yb - yf) / 2; return (a / (ca - 0.003)) ** 2 + ((y - yc) / (cb - 0.003)) ** 2 < 1; };
  for (let i = 0; i < nv; i++) if (!keep(i)) hide.push(i);
  await ba.bulk.vertex_groups({object: body.name, groups: [{name: 'hide', indices: Int32Array.from(hide), weights: 1.0}]});
  for (const m of Array.from(body.modifiers)) if (m.type !== 'ARMATURE') body.modifiers.remove(m);
  const am = body.modifiers.get('Armature'), ao = am.object; body.modifiers.remove(am);
  const mk = body.modifiers.new('Mask', 'MASK'); mk.vertex_group = 'hide'; mk.invert_vertex_group = true;
  const a2 = body.modifiers.new('Armature', 'ARMATURE'); a2.object = ao;
  const sb = body.modifiers.new('Subsurf', 'SUBSURF'); sb.levels = 1; sb.render_levels = 1;
}
await ba.session.save({path: params.save});
return {notes, objs: D.objects.map(o => o.name + (o.type === 'MESH' ? ':' + o.data.vertices.length : '')).length};
