// Character from the model sheet, built round the CC0 base body (finn-x rule: keep the supplied model as
// the figure, build what goes around it): tailored tuxedo, sheet hair made of locks, sheet palette.
import { paint, boneBox, outline, SHEET } from './c3d.js';
await ba.session.open({path: params.src});
const sc = C.scene;
for (const a of D.actions) a.use_fake_user = true;
const arm = D.objects.get('Armature'), body = D.objects.get('SuperHero_Male');
const hair0 = D.objects.get('Hair_SimpleParted'), brows = D.objects.get('Eyebrows_Regular'), eyes = D.objects.get('Eyes');
for (const n of ['Mannequin', 'Armature.003', 'full', 'face', 'threeq', 'side', 'Key']) { const o = D.objects.get(n); if (o) D.objects.remove(o, {do_unlink: true}); }

const ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
const lerp = (a, b, t) => a + (b - a) * t;
const rad = d => d * Math.PI / 180;
// piecewise-linear table lookup: rows [t, v1, v2, ...] sorted by t
const pl = (tab, t) => {
  if (t <= tab[0][0]) return tab[0].slice(1); const L = tab.length - 1; if (t >= tab[L][0]) return tab[L].slice(1);
  let i = 0; while (tab[i + 1][0] < t) i++; const u = (t - tab[i][0]) / (tab[i + 1][0] - tab[i][0]);
  return tab[i].slice(1).map((v, k) => lerp(v, tab[i + 1][k + 1], u));
};
let seed = 11; const rnd = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// ---------- body: read, slim the neck ----------
const me = body.data, nv = me.vertices.length;
const X = new Float32Array(nv), Y = new Float32Array(nv), Z = new Float32Array(nv);
{ let i = 0; for (const v of me.vertices) { X[i] = v.co[0]; Y[i] = v.co[1]; Z[i] = v.co[2]; i++; } }
const W = []; for (let i = 0; i < nv; i++) { const g = []; for (const e of me.vertices[i].groups) g.push([e.group, e.weight]); W.push(g); }
const GN = body.vertex_groups.map(g => g.name);
const NK = params.neck ?? 0.38, YN = 0.045;
for (let i = 0; i < nv; i++) {
  const z = Z[i]; if (z < 1.47 || z > 1.61 || Math.abs(X[i]) > 0.15) continue;
  const w = ss(1.47, 1.50, z) * (1 - ss(1.565, 1.605, z)) * ss(-0.075, -0.045, Y[i]) * (1 - ss(0.125, 0.15, Math.abs(X[i]))); if (w <= 0) continue;
  X[i] *= 1 - NK * w; if (Y[i] > YN) Y[i] = YN + (Y[i] - YN) * (1 - 0.36 * w);
  me.vertices[i].co = [X[i], Y[i], Z[i]];
}
me.update();
const ax = i => Math.abs(X[i]);
const keepSkin = i => (ax(i) < 0.082 && Z[i] > 1.531) || ax(i) > 0.672;
const cloth = i => !((ax(i) < 0.086 && Z[i] > 1.515) || ax(i) > 0.682);

// ---------- tailored surfaces (rest pose: T-pose, facing -Y) ----------
const TOR = [   // z, half-width, front y, back y
  [0.84, 0.186, -0.104, 0.136], [0.90, 0.190, -0.108, 0.140], [0.98, 0.186, -0.110, 0.136], [1.08, 0.170, -0.108, 0.112],
  [1.18, 0.171, -0.112, 0.106], [1.28, 0.190, -0.124, 0.134], [1.36, 0.210, -0.124, 0.152], [1.44, 0.222, -0.112, 0.156], [1.50, 0.222, -0.095, 0.150]];
const PX = 2.5;
const tor = z => { const [a, yf, yb] = pl(TOR, z); return {a, yc: (yf + yb) / 2, b: (yb - yf) / 2}; };
const torPt = (x, y, z, off = 0) => { const t = tor(z), dx = x, dy = y - t.yc, r = Math.hypot(dx, dy) || 1e-6, c = dx / r, s = dy / r;
  const re = 1 / Math.pow(Math.pow(Math.abs(c) / (t.a + off), PX) + Math.pow(Math.abs(s) / (t.b + off), PX), 1 / PX); return [c * re, t.yc + s * re]; };
const front = (x, z, off = 0) => { const t = tor(z), u = Math.min(0.999, Math.abs(x) / (t.a + off)); return t.yc - (t.b + off) * Math.pow(1 - Math.pow(u, PX), 1 / PX); };
const AY = 0.070, AZ = 1.445, ARM = [[0.20, 0.056], [0.30, 0.057], [0.46, 0.053], [0.60, 0.048], [0.70, 0.045]];
const LEG = [   // z, centre x, centre y, radius
  [0.06, 0.125, 0.088, 0.062], [0.20, 0.125, 0.086, 0.062], [0.34, 0.126, 0.082, 0.066], [0.54, 0.123, 0.052, 0.070], [0.70, 0.116, 0.040, 0.078], [0.84, 0.106, 0.030, 0.082]];

// project every clothed vertex of the body onto those surfaces: the suit keeps the body's skinning, loses its muscles
const PT = new Float32Array(nv * 3);
for (let i = 0; i < nv; i++) {
  const x = X[i], y = Y[i], z = Z[i], a = Math.abs(x), sg = x < 0 ? -1 : 1; let px = x, py = y, pz = z;
  const wa = ss(0.20, 0.26, a);
  const wt = (1 - ss(0.20, 0.265, a)) * ss(0.84, 0.90, z) * (1 - ss(1.41, 1.48, z));
  const wl = (1 - ss(0.80, 0.88, z)) * ss(0.055, 0.10, z);
  if (wa > 0) { const r = pl(ARM, a)[0], dy = y - AY, dz = z - AZ, d = Math.hypot(dy, dz) || 1e-6; py = lerp(py, AY + dy / d * r, wa); pz = lerp(pz, AZ + dz / d * r, wa); }
  if (wt > 0) { const [tx, ty] = torPt(x, y, z); px = lerp(px, tx, wt); py = lerp(py, ty, wt); }
  if (wl > 0) { const [cx, cy, r] = pl(LEG, z), dx = a - cx, dy = y - cy, d = Math.hypot(dx, dy) || 1e-6; px = lerp(px, sg * Math.max(0.006, cx + dx / d * r), wl); py = lerp(py, cy + dy / d * r, wl); }
  if (a < 0.34 && z > 1.42) { const zl = Math.max(1.502, 1.530 - 0.20 * Math.max(0, a - 0.075)); if (pz > zl) pz = zl; }   // one slope from collar to sleeve head
  if (z < 0.06) { px = sg * (0.128 + (a - 0.128) * 0.88); pz = Math.max(-0.004, z * 0.85); }                                  // feet sit inside the shoes
  PT[i * 3] = px; PT[i * 3 + 1] = py; PT[i * 3 + 2] = pz;
}
const idxCloth = [], idxHide = [];
for (let i = 0; i < nv; i++) { if (cloth(i)) idxCloth.push(i); if (!keepSkin(i)) idxHide.push(i); }
const cIdx = new Int32Array(nv).fill(-1); idxCloth.forEach((i, k) => { cIdx[i] = k; });
const cFaces = []; for (const p of me.polygons) { const vs = Array.from(p.vertices); if (vs.every(v => cIdx[v] >= 0)) cFaces.push(vs.map(v => cIdx[v])); }
function shell(name, {render = true} = {}) {
  const m = D.meshes.new(name); m.from_pydata(idxCloth.map(i => [PT[i * 3], PT[i * 3 + 1], PT[i * 3 + 2]]), [], cFaces); m.update();
  const o = D.objects.new(name, m); sc.collection.objects.link(o); o.parent = arm;
  const gs = {}; idxCloth.forEach((i, k) => { for (const [g, w] of W[i]) (gs[g] ||= []).push([k, w]); });
  for (const g in gs) { const vg = o.vertex_groups.new({name: GN[g]}); for (const [k, w] of gs[g]) vg.add([k], w, 'REPLACE'); }
  const sm = o.modifiers.new('Smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = params.smoothIter ?? 3;
  const dp = o.modifiers.new('Push', 'DISPLACE'); dp.direction = 'NORMAL'; dp.strength = 0.004; dp.mid_level = 0;
  const am = o.modifiers.new('Armature', 'ARMATURE'); am.object = arm;
  if (params.csmooth ?? true) { const cs = o.modifiers.new('Cloth', 'CORRECTIVE_SMOOTH'); cs.rest_source = 'ORCO'; cs.factor = 0.6; cs.iterations = params.csIter ?? 10; cs.use_pin_boundary = true; }
  m.shade_smooth(); if (!render) { o.hide_render = true; o.hide_viewport = false; }
  return o;
}
const suit = shell('Suit'), wrapT = shell('SuitWrap', {render: false});
body.vertex_groups.new({name: 'hide'}).add(idxHide, 1, 'REPLACE');
const bmask = body.modifiers.new('Mask', 'MASK'); bmask.vertex_group = 'hide'; bmask.invert_vertex_group = true;
{ const a = body.modifiers.get('Armature'); const obj = a.object; body.modifiers.remove(a); const a2 = body.modifiers.new('Armature', 'ARMATURE'); a2.object = obj; }

// ---------- materials (sheet palette) ----------
const M = {
  skin: paint('P_Skin', {...SHEET.skin, hatch: 0.13, strokeFine: 5, strokeLen: 1.1, stroke: 0.7}),
  tux: paint('P_Tux', {...SHEET.tux, coord: 'Generated', uvScale: [1.4, 0.3, 1.5], brushScale: 16}),
  tuxS: paint('P_TuxS', {...SHEET.tux, coord: 'Generated', brushScale: 4}),
  satin: paint('P_Satin', {...SHEET.satin, coord: 'Generated', brushScale: 6, hatch: 0.2}),
  shirt: paint('P_Shirt', {...SHEET.shirt, coord: 'Generated', brushScale: 6, hatch: 0.12}),
  hair: paint('P_Hair', {...SHEET.hair, brushScale: 34, uvScale: [1, 0.05], brush: 1.8, hatch: 0.2}),
  hairDk: paint('P_HairBase', {...SHEET.hairDk, brushScale: 14}),
  brow: paint('P_Brow', {...SHEET.brow, brushScale: 14}),
  gun: paint('P_Gun', {...SHEET.gun, coord: 'Generated', brushScale: 6}),
};
const eyeImg = eyes.data.materials[0].node_tree.nodes.filter(n => n.type === 'TEX_IMAGE' && n.image && n.image.size[0] > 0)[0].image;
M.eye = paint('P_Eye', {...SHEET.eye, tex: eyeImg, brush: 0.15, stroke: 0.15, hatch: 0.08, hue: 0.68, sat: 0.6});
const setMat = (ob, mats) => { ob.data.materials.clear(); for (const m of mats) ob.data.materials.append(m); };
setMat(body, [M.skin]); setMat(hair0, [M.hairDk]); setMat(brows, [M.brow]); setMat(eyes, [M.eye]); setMat(suit, [M.tux]);

// ---------- skinning for added pieces: weights of the three nearest suit vertices ----------
function skin(ob, V, {bone = null, mix = () => 0} = {}) {
  const groups = {};
  V.forEach((p, vi) => {
    const b = [-1, -1, -1], bd = [1e9, 1e9, 1e9];
    for (const i of idxCloth) { const dx = PT[i * 3] - p[0], dy = PT[i * 3 + 1] - p[1], dz = PT[i * 3 + 2] - p[2], d = dx * dx + dy * dy + dz * dz;
      if (d < bd[2]) { if (d < bd[0]) { bd[2] = bd[1]; b[2] = b[1]; bd[1] = bd[0]; b[1] = b[0]; bd[0] = d; b[0] = i; } else if (d < bd[1]) { bd[2] = bd[1]; b[2] = b[1]; bd[1] = d; b[1] = i; } else { bd[2] = d; b[2] = i; } } }
    const tot = {}; let sum = 0;
    for (let k = 0; k < 3; k++) { if (b[k] < 0) continue; const w = 1 / (Math.sqrt(bd[k]) + 0.003); for (const [g, wt] of W[b[k]]) { tot[GN[g]] = (tot[GN[g]] || 0) + w * wt; sum += w * wt; } }
    const m = bone ? mix(p) : 0;
    for (const n in tot) tot[n] = tot[n] / sum * (1 - m);
    if (m > 0) tot[bone] = (tot[bone] || 0) + m;
    for (const n in tot) if (tot[n] > 0.003) (groups[n] ||= []).push([vi, tot[n]]);
  });
  for (const n in groups) { const vg = ob.vertex_groups.new({name: n}); for (const [vi, w] of groups[n]) vg.add([vi], w, 'REPLACE'); }
}
function piece(name, V, F, mat, {wrap = null, rigid = null, weights = null, skinOpt = {}, ink = 0} = {}) {
  const m = D.meshes.new(name); m.from_pydata(V, [], F); m.update(); m.shade_smooth();
  const ob = D.objects.new(name, m); sc.collection.objects.link(ob); m.materials.append(mat);
  if (rigid) ob.vertex_groups.new({name: rigid}).add(V.map((_, i) => i), 1, 'REPLACE');
  else if (weights) { for (const n in weights) { const vg = ob.vertex_groups.new({name: n}); weights[n].forEach(([vi, w]) => vg.add([vi], w, 'REPLACE')); } }
  else skin(ob, V, skinOpt);
  const am = ob.modifiers.new('Armature', 'ARMATURE'); am.object = arm; ob.parent = arm;
  if (wrap !== null) { const sw = ob.modifiers.new('Wrap', 'SHRINKWRAP'); sw.target = wrapT; sw.wrap_method = 'NEAREST_SURFACEPOINT'; sw.wrap_mode = 'ABOVE_SURFACE'; sw.offset = wrap; }
  if (ink > 0) outline(ob, ink);
  return ob;
}
// grid draped on the jacket front: rows of z, columns between left(z) and right(z)
function drapeGrid(V, F, zs, left, right, cols, off, flip = false) {
  const base = V.length;
  zs.forEach(z => { for (let c = 0; c <= cols; c++) { const x = lerp(left(z), right(z), c / cols); V.push([x, front(x, z, off), z]); } });
  for (let r = 0; r < zs.length - 1; r++) for (let c = 0; c < cols; c++) { const a = base + r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1; F.push(flip ? [a, d, e, b] : [a, b, e, d]); }
}
const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => lerp(a, b, i / n));

// ---------- shirt front, lapels, pocket square ----------
const ZB = 1.085, VS = 0.195, vEdge = z => Math.max(0, (z - ZB) * VS);        // button height, slope of the V
const lapW = z => pl([[ZB, 0.006], [1.14, 0.040], [1.26, 0.070], [1.40, 0.098]], z)[0];
{ const V = [], F = []; drapeGrid(V, F, range(1.088, 1.505, 13), z => -(vEdge(z) + Math.min(0.010, lapW(z) * 0.5)), z => vEdge(z) + Math.min(0.010, lapW(z) * 0.5), 8, 0.006);
  piece('ShirtFront', V, F, M.shirt, {wrap: 0.005}); }
for (const sg of [1, -1]) {
  const V = [], F = [], fl = sg < 0;
  drapeGrid(V, F, range(ZB, 1.40, 9), z => sg * vEdge(z), z => sg * (vEdge(z) + lapW(z)), 4, 0.010, fl);                                   // lapel body
  const x0 = vEdge(1.40);
  drapeGrid(V, F, range(1.40, 1.448, 3), z => sg * (x0 + lerp(0.046, 0.126, (z - 1.40) / 0.048)), z => sg * (x0 + 0.098 + (z - 1.40) * 0.60), 2, 0.010, fl);   // the peak
  drapeGrid(V, F, range(1.40, 1.50, 4), z => sg * vEdge(z), z => sg * (vEdge(z) + 0.046 - (z - 1.40) * 0.10), 2, 0.010, fl);                // collar leaf
  piece(sg > 0 ? 'Lapel_L' : 'Lapel_R', V, F, M.satin, {wrap: 0.009, ink: 0.0012});
}
{ const V = [], F = []; drapeGrid(V, F, range(1.336, 1.362, 3), z => z < 1.344 ? 0.084 : lerp(0.084, 0.128, (z - 1.344) / 0.018), z => 0.132, 3, 0.014);
  piece('PocketSquare', V, F, M.shirt, {wrap: 0.013}); }
for (const [z, bone] of [[1.385, 'spine_03'], [1.31, 'spine_03'], [1.235, 'spine_02']]) boneBox('Stud_' + z, arm, bone, [0, front(0, z) - 0.013, z], [0.0045, 0.003, 0.0045], M.satin);
boneBox('Button', arm, 'spine_01', [0.004, front(0, ZB) - 0.016, ZB], [0.008, 0.003, 0.008], M.satin);

// ---------- jacket skirt: the jacket hangs over the hips to a hem, open in a narrow V below the button ----------
{
  const rows = [[1.13, 0.0042], [1.06, 0.006], [0.99, 0.009], [0.925, 0.013], [0.868, 0.018]], Mc = 44, V = [], F = [], e = 2 / PX, sp = t => Math.sign(t) * Math.pow(Math.abs(t), e);
  for (const [z, o] of rows) { const t = tor(z), g = Math.max(0, 1.075 - z) * 0.7;
    for (let c = 0; c <= Mc; c++) { const th = lerp(g, 2 * Math.PI - g, c / Mc); V.push([(t.a + o) * sp(Math.sin(th)), t.yc - (t.b + o) * sp(Math.cos(th)), z]); } }
  for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < Mc; c++) { const a = r * (Mc + 1) + c; F.push([a, a + Mc + 1, a + Mc + 2, a + 1]); }
  piece('JacketSkirt', V, F, M.tuxS, {skinOpt: {bone: 'pelvis', mix: p => 0.55 * (1 - ss(0.97, 1.05, p[2]))}, ink: 0.0015});
}

// ---------- collars and bow tie ----------
function ringBand(rings, th0, th1, n) {     // rings: [z, half-width, front y, back y, extra height at the back]
  const V = [], F = [], closed = th1 - th0 >= 2 * Math.PI - 1e-6, cols = closed ? n : n + 1;
  for (const [z, a, yf, yb, zb] of rings) for (let c = 0; c < cols; c++) { const th = lerp(th0, th1, c / n); V.push([a * Math.sin(th), (yf + yb) / 2 - (yb - yf) / 2 * Math.cos(th), z + zb * (1 - Math.cos(th)) / 2]); }
  for (let r = 0; r < rings.length - 1; r++) for (let c = 0; c < (closed ? n : n); c++) { const a = r * cols + c, b = r * cols + (c + 1) % cols; if (!closed && c + 1 >= cols) continue; F.push([a, b, b + cols, a + cols]); }
  return {V, F, cols};
}
const ringW = (cols, rows) => { const w = {spine_03: [], neck_01: []}; rows.forEach(([s3, nk], r) => { for (let c = 0; c < cols; c++) { if (s3 > 0) w.spine_03.push([r * cols + c, s3]); if (nk > 0) w.neck_01.push([r * cols + c, nk]); } }); return w; };
{ const {V, F, cols} = ringBand([[1.493, 0.104, -0.056, 0.118, 0], [1.524, 0.088, -0.040, 0.112, 0.006], [1.548, 0.076, -0.036, 0.106, 0.016]], 0, 2 * Math.PI, 28);
  piece('ShirtCollar', V, F, M.shirt, {weights: ringW(cols, [[1, 0], [0.5, 0.5], [0, 1]]), ink: 0.001}); }
{ const {V, F, cols} = ringBand([[1.486, 0.126, -0.060, 0.136, 0], [1.515, 0.109, -0.046, 0.123, 0.004], [1.540, 0.097, -0.038, 0.114, 0.006]], rad(48), rad(312), 26);
  piece('JacketCollar', V, F, M.tuxS, {weights: ringW(cols, [[1, 0], [1, 0], [0.7, 0.3]]), ink: 0.0012}); }
function bonePoly(name, bone, pts, y0, y1, mat) {      // polygon in (x, z), extruded between y0(x) and y1(x)
  const n = pts.length, V = [], F = [];
  pts.forEach(([x, z]) => V.push([x, y0(x), z])); pts.forEach(([x, z]) => V.push([x, y1(x), z]));
  F.push(pts.map((_, i) => i)); F.push(pts.map((_, i) => n + (n - 1 - i)));
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push([j, i, n + i, n + j]); }
  return piece(name, V, F, mat, {rigid: bone});
}
{ const tz = 1.512, ty = -0.049 - 0.013;
  boneBox('Tie_Knot', arm, 'spine_03', [0, ty - 0.002, tz], [0.011, 0.010, 0.014], M.satin);
  for (const sg of [1, -1]) { const pts = [[0.008, -0.010], [0.060, -0.031], [0.066, 0], [0.060, 0.031], [0.008, 0.010]].map(([x, z]) => [sg * x, tz + z]); if (sg < 0) pts.reverse();
    bonePoly(sg > 0 ? 'Tie_L' : 'Tie_R', 'spine_03', pts, x => ty - 0.006 + Math.abs(x) * 0.16, x => ty + 0.006 + Math.abs(x) * 0.16, M.satin); } }

// ---------- shirt cuffs ----------
for (const sg of [1, -1]) { const V = [], F = [], n = 12, xs = [0.655, 0.676, 0.693];
  xs.forEach(x => { for (let k = 0; k < n; k++) { const t = k / n * 2 * Math.PI; V.push([sg * x, AY + 0.0465 * Math.cos(t), AZ + 0.0465 * Math.sin(t)]); } });
  for (let r = 0; r < xs.length - 1; r++) for (let k = 0; k < n; k++) { const a = r * n + k, b = r * n + (k + 1) % n; F.push(sg > 0 ? [a, a + n, b + n, b] : [a, b, b + n, a + n]); }
  piece(sg > 0 ? 'Cuff_L' : 'Cuff_R', V, F, M.shirt); }

// ---------- shoes ----------
for (const sg of [1, -1]) { const cx = sg * 0.128, n = 10, V = [], F = [];
  const rings = [[0.152, 0.024, 0.046], [0.128, 0.044, 0.078], [0.088, 0.052, 0.100], [0.036, 0.058, 0.084], [-0.02, 0.061, 0.060], [-0.07, 0.060, 0.046], [-0.118, 0.050, 0.038], [-0.148, 0.028, 0.027]];   // y, half-width, height
  for (const [y, w, h] of rings) for (let k = 0; k < n; k++) { const t = k / (n - 1) * Math.PI; V.push([cx + w * Math.cos(t), y, -0.006 + h * Math.sin(t)]); }
  for (let r = 0; r < rings.length - 1; r++) for (let k = 0; k < n; k++) { const a = r * n + k, b = r * n + (k + 1) % n; F.push([a, b, b + n, a + n]); }
  F.push(Array.from({length: n}, (_, k) => n - 1 - k)); F.push(Array.from({length: n}, (_, k) => (rings.length - 1) * n + k));
  piece(sg > 0 ? 'Shoe_L' : 'Shoe_R', V, F, M.satin); }

// ---------- hair: tapered locks swept up and back over the skull, as on the sheet ----------
{
  const HC = [0, 0.004, 1.705], HR = [0.087, 0.099, 0.128], V = [], F = [], UV = [], NS = 10, NK = 6;
  const bump = (s, pk) => (s / pk) * Math.exp(1 - s / pk);
  const dirTop = (ph, la) => [Math.sin(la), -Math.cos(la) * Math.sin(ph), Math.cos(la) * Math.cos(ph)];
  const dirSide = (az, el) => [Math.sin(az) * Math.cos(el), -Math.cos(az) * Math.cos(el), Math.sin(el)];
  const posOf = (d, h) => [HC[0] + (HR[0] + h) * d[0], HC[1] + (HR[1] + h) * d[1], HC[2] + (HR[2] + h) * d[2]];
  const nrm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1e-9; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  function lock(path, w0, th) {          // path(s) -> [dir, lift]
    const base = V.length, pts = [];
    for (let i = 0; i <= NS; i++) { const s = i / NS * 0.985, [d, h] = path(s); pts.push({p: posOf(d, h), n: nrm([d[0] / HR[0], d[1] / HR[1], d[2] / HR[2]]), s}); }
    for (let i = 0; i <= NS; i++) {
      const a = pts[Math.max(0, i - 1)].p, b = pts[Math.min(NS, i + 1)].p, t = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), n = pts[i].n, bn = nrm(cross(n, t)), nn = nrm(cross(t, bn));
      const tp = Math.pow(Math.sin(Math.PI * (0.13 + 0.87 * pts[i].s)), 0.6), w = w0 * tp / 2, hh = th * tp / 2;
      for (let k = 0; k < NK; k++) { const a2 = k / NK * 2 * Math.PI, c = Math.cos(a2), sn = Math.sin(a2) + 0.3; V.push([pts[i].p[0] + bn[0] * w * c + nn[0] * hh * sn, pts[i].p[1] + bn[1] * w * c + nn[1] * hh * sn, pts[i].p[2] + bn[2] * w * c + nn[2] * hh * sn]); }
    }
    for (let i = 0; i < NS; i++) for (let k = 0; k < NK; k++) { const k2 = (k + 1) % NK, a = base + i * NK + k, b = base + i * NK + k2; F.push([a, b, b + NK, a + NK]);
      const u0 = k / NK, u1 = (k + 1) / NK, v0 = i / NS, v1 = (i + 1) / NS; UV.push([u0, v0], [u1, v0], [u1, v1], [u0, v1]); }
    F.push(Array.from({length: NK}, (_, k) => base + NK - 1 - k)); for (let k = 0; k < NK; k++) UV.push([0.5, 0]);
    F.push(Array.from({length: NK}, (_, k) => base + NS * NK + k)); for (let k = 0; k < NK; k++) UV.push([0.5, 1]);
  }
  const rows = [   // start phi, end phi (deg, + = forward of the crown), count, lateral span, lift, lift peak, width
    [56, -40, 13, 58, 0.034, 0.22, 0.034], [45, -54, 12, 52, 0.028, 0.25, 0.034], [26, -74, 12, 54, 0.020, 0.32, 0.034],
    [-4, -94, 11, 58, 0.013, 0.35, 0.034], [-44, -110, 12, 66, 0.008, 0.4, 0.032]];
  rows.forEach(([p0, p1, cnt, span, H, pk, w0], ri) => { for (let j = 0; j < cnt; j++) {
    const la0 = rad(lerp(-span, span, j / (cnt - 1)) + (rnd() - 0.5) * 9), drift = rad(13 + (rnd() - 0.5) * 18), ph0 = rad(p0 - Math.abs(la0) * 9 + (rnd() - 0.5) * 9), ph1 = rad(p1 + (rnd() - 0.5) * 22);
    const Hj = H * (0.55 + 0.45 * Math.cos(la0)) * (0.85 + 0.3 * rnd()), tuck = ri >= 3 ? 0.011 : ri === 2 ? 0.005 : 0;
    lock(s => [dirTop(lerp(ph0, ph1, s), la0 + drift * s), 0.004 + Hj * bump(s, pk) - tuck * ss(0.5, 1, s)], w0 * (0.75 + 0.5 * rnd()), 0.007);
  } });
  for (let j = 0; j < 18; j++) {      // thin strands riding on top
    const la0 = rad((rnd() - 0.5) * 104), drift = rad(13 + (rnd() - 0.5) * 26), ph0 = rad(56 - Math.abs(la0) * 9 + (rnd() - 0.5) * 8), ph1 = ph0 - rad(64 + rnd() * 44), Hj = 0.038 * (0.55 + 0.45 * Math.cos(la0)) * (0.9 + 0.25 * rnd());
    lock(s => [dirTop(lerp(ph0, ph1, s), la0 + drift * s), 0.006 + Hj * bump(s, 0.24) * (1 - 0.35 * s)], 0.013 * (0.7 + 0.7 * rnd()), 0.008);
  }
  for (const sg of [1, -1]) {
    for (let j = 0; j < 12; j++) { const el0 = rad(2 + j * 4.4 + (rnd() - 0.5) * 3), az0 = rad(60 - j * 1.8), az1 = rad(146 + rnd() * 24), Hj = 0.005 * (0.7 + 0.6 * rnd());
      lock(s => [dirSide(sg * lerp(az0, az1, s), el0 - rad(10) * s * s), 0.004 + Hj * bump(s, 0.35) - 0.008 * ss(0.55, 1, s)], 0.026 * (0.8 + 0.4 * rnd()), 0.006); }
    lock(s => [dirSide(sg * rad(70), rad(7 - 24 * s)), 0.004], 0.018, 0.008);      // sideburn
  }
  const m = D.meshes.new('HairLocks'); m.from_pydata(V, [], F); m.update();
  const uvl = m.uv_layers.new({name: 'UVMap'}); UV.forEach((uv, i) => { uvl.data[i].uv = uv; });
  m.shade_smooth(); m.materials.append(M.hair);
  const ob = D.objects.new('HairLocks', m); sc.collection.objects.link(ob);
  ob.vertex_groups.new({name: 'Head'}).add(V.map((_, i) => i), 1, 'REPLACE');
  const am = ob.modifiers.new('Armature', 'ARMATURE'); am.object = arm; ob.parent = arm;
  if (params.inkHair) outline(ob, params.inkHair);
  // the old cap stays underneath as dark filler, shrunk so it never pokes through the locks
  for (const v of hair0.data.vertices) v.co = [HC[0] + (v.co[0] - HC[0]) * 0.95, HC[1] + (v.co[1] - HC[1]) * 0.95, HC[2] + (v.co[2] - HC[2]) * 0.95];
}
// brows: heavier, lower at the inner ends, dark
{ let cz = 0, n = 0; for (const v of brows.data.vertices) { cz += v.co[2]; n++; } cz /= n;
  for (const v of brows.data.vertices) { const x = v.co[0]; v.co = [x, v.co[1] - 0.001, cz + (v.co[2] - cz) * 1.18 - 0.003 * Math.max(0, 1 - Math.abs(x) / 0.036) - 0.001]; } }

// ---------- pistol in the right hand (rest pose: right arm along -X, palm down, thumb towards -Y) ----------
const g = params.gun ?? {x: -0.80, y: 0.028, z: 1.432};
boneBox('Gun_Slide', arm, 'hand_r', [g.x - 0.055, g.y, g.z], [0.095, 0.016, 0.014], M.gun);
boneBox('Gun_Grip', arm, 'hand_r', [g.x + 0.012, g.y + 0.055, g.z], [0.021, 0.050, 0.013], M.gun, -0.2);
boneBox('Gun_Guard', arm, 'hand_r', [g.x - 0.035, g.y + 0.030, g.z], [0.022, 0.012, 0.006], M.gun);

for (const o of [body, hair0, brows, eyes]) o.data.shade_smooth();
// eyes turn down a little so the whole iris sits in the lid opening: that reads as a direct look
{ const a = -(params.eyeUp ?? -7) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); let cy = 0, cz = 0, n = 0;
  for (const v of eyes.data.vertices) { cy += v.co[1]; cz += v.co[2]; n++; } cy /= n; cz /= n;
  for (const v of eyes.data.vertices) { const y = v.co[1] - cy, z = v.co[2] - cz; v.co = [v.co[0], cy + y * ca - z * sa, cz + y * sa + z * ca]; } }
if (params.ink ?? true) for (const o of [body, suit]) outline(o, params.inkW ?? 0.0015);
await ba.session.save({path: params.save});
return {cloth: idxCloth.length, hide: idxHide.length, objs: D.objects.map(o => o.name), hairVerts: D.objects.get('HairLocks').data.vertices.length};
