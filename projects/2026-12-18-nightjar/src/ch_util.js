// Shared maths and mesh helpers for the model-sheet character build (stages ch1..ch5).
import bpy from 'bpy';
import { Matrix } from 'mathutils';
const D = bpy.data, C = bpy.context;

export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ss = (a, b, t) => { const u = clamp((t - a) / (b - a)); return u * u * (3 - 2 * u); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const rad = d => d * Math.PI / 180;
export const range = (a, b, n) => Array.from({length: n + 1}, (_, i) => lerp(a, b, i / n));
// piecewise-linear table lookup: rows [t, v1, v2, ...] sorted by t; returns [v1, v2, ...]
export const pl = (tab, t) => {
  if (t <= tab[0][0]) return tab[0].slice(1); const L = tab.length - 1; if (t >= tab[L][0]) return tab[L].slice(1);
  let i = 0; while (tab[i + 1][0] < t) i++; const u = (t - tab[i][0]) / (tab[i + 1][0] - tab[i][0]);
  return tab[i].slice(1).map((v, k) => lerp(v, tab[i + 1][k + 1], u));
};
// smooth (Catmull-Rom) table lookup for one column, for profiles that must not show corners
export const cr = (tab, t, col = 1) => {
  const L = tab.length - 1; if (t <= tab[0][0]) return tab[0][col]; if (t >= tab[L][0]) return tab[L][col];
  let i = 0; while (tab[i + 1][0] < t) i++;
  const p0 = tab[Math.max(0, i - 1)], p1 = tab[i], p2 = tab[i + 1], p3 = tab[Math.min(L, i + 2)], u = (t - p1[0]) / (p2[0] - p1[0]);
  const m1 = (p2[col] - p0[col]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[col] - p1[col]) / (p3[0] - p1[0]) * (p2[0] - p1[0]);
  const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p1[col] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[col] + (u3 - u2) * m2;
};
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const nrm = a => { const l = len(a) || 1e-9; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
// rotation matrix about a world axis (right-handed), as a mathutils 3x3
export function rotM(axis, ang) { const c = Math.cos(ang), s = Math.sin(ang);
  return axis === 'X' ? Matrix([[1, 0, 0], [0, c, -s], [0, s, c]]) : axis === 'Y' ? Matrix([[c, 0, s], [0, 1, 0], [-s, 0, c]]) : Matrix([[c, -s, 0], [s, c, 0], [0, 0, 1]]); }
// rotate a point about an axis through a pivot (Rodrigues)
export function rotAbout(p, pivot, axis, ang) { const k = nrm(axis), v = sub(p, pivot), c = Math.cos(ang), s = Math.sin(ang), kv = cross(k, v), kd = dot(k, v);
  return [pivot[0] + v[0] * c + kv[0] * s + k[0] * kd * (1 - c), pivot[1] + v[1] * c + kv[1] * s + k[1] * kd * (1 - c), pivot[2] + v[2] * c + kv[2] * s + k[2] * kd * (1 - c)]; }

// ---------- reading a skinned mesh ----------
export function readMesh(ob) {
  const me = ob.data, nv = me.vertices.length, co = new Float32Array(nv * 3); me.vertices.foreach_get('co', co);
  const W = new Array(nv); for (let i = 0; i < nv; i++) { const g = []; for (const e of me.vertices[i].groups) if (e.weight > 0.0005) g.push([e.group, e.weight]); W[i] = g; }
  return {nv, co, W, GN: ob.vertex_groups.map(g => g.name)};
}
export function writeCo(ob, co) { ob.data.vertices.foreach_set('co', co); ob.data.update(); }

// ---------- nearest neighbours on a point set (uniform hash grid) ----------
export function makeGrid(co, n, cell = 0.03) {
  const map = new Map(), key = (i, j, k) => ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) | 0;
  for (let v = 0; v < n; v++) { const h = key(Math.floor(co[v * 3] / cell), Math.floor(co[v * 3 + 1] / cell), Math.floor(co[v * 3 + 2] / cell)); let a = map.get(h); if (!a) { a = []; map.set(h, a); } a.push(v); }
  return {co, cell, map, key};
}
// k nearest points to p; ok(i) may reject candidates. Returns {idx, d2} sorted near to far.
export function nearestK(g, p, k, ok = null) {
  const {co, cell, map, key} = g, ci = Math.floor(p[0] / cell), cj = Math.floor(p[1] / cell), ck = Math.floor(p[2] / cell);
  const idx = new Array(k).fill(-1), d2 = new Array(k).fill(1e18);
  for (let r = 0; r <= 12; r++) {
    for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (let kk = ck - r; kk <= ck + r; kk++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(kk - ck)) !== r) continue;
      const a = map.get(key(i, j, kk)); if (!a) continue;
      for (const v of a) { if (ok && !ok(v)) continue; const dx = co[v * 3] - p[0], dy = co[v * 3 + 1] - p[1], dz = co[v * 3 + 2] - p[2], d = dx * dx + dy * dy + dz * dz;
        if (d >= d2[k - 1] || idx.includes(v)) continue; let s = k - 1; while (s > 0 && d2[s - 1] > d) { d2[s] = d2[s - 1]; idx[s] = idx[s - 1]; s--; } d2[s] = d; idx[s] = v; }
    }
    if (idx[k - 1] >= 0 && d2[k - 1] <= (r * cell) * (r * cell)) break;
  }
  return {idx, d2};
}
// Skin weights for a new point: inverse-distance blend of the k nearest source vertices' weights.
export function sampleW(src, p, {k = 4, ok = null, eps = 0.004} = {}) {
  const {idx, d2} = nearestK(src.grid, p, k, ok), tot = {}; let sum = 0;
  for (let n = 0; n < k; n++) { if (idx[n] < 0) continue; const w = 1 / (Math.sqrt(d2[n]) + eps); for (const [g, wt] of src.W[idx[n]]) { const nm = src.GN[g]; tot[nm] = (tot[nm] || 0) + w * wt; sum += w * wt; } }
  for (const n in tot) tot[n] /= sum || 1; return tot;
}
// mix a weight set toward one bone
export function towardBone(w, bone, m) { if (m <= 0) return w; const o = {}; for (const n in w) o[n] = w[n] * (1 - m); o[bone] = (o[bone] || 0) + m; return o; }

// ---------- building mesh objects ----------
// V: array of [x,y,z]; F: array of index arrays; opt.uv: one [u,v] per face corner in face order;
// opt.weights: per-vertex {bone: w}; opt.rigid: one bone for every vertex.
export async function meshObj(name, V, F, {mat = null, mats = null, uv = null, smooth = true, arm = null, weights = null, rigid = null, coll = null} = {}) {
  const old = D.objects.get(name); if (old) { const m = old.data; D.objects.remove(old, {do_unlink: true}); if (m && m.users === 0) D.meshes.remove(m); }
  const me = D.meshes.new(name), ob = D.objects.new(name, me); (coll ?? C.scene.collection).objects.link(ob);
  const pos = new Float32Array(V.length * 3); for (let i = 0; i < V.length; i++) { pos[i * 3] = V[i][0]; pos[i * 3 + 1] = V[i][1]; pos[i * 3 + 2] = V[i][2]; }
  let nl = 0; for (const f of F) nl += f.length; const fv = new Int32Array(nl), fs = new Int32Array(F.length); let q = 0;
  for (let i = 0; i < F.length; i++) { fs[i] = F[i].length; for (const v of F[i]) fv[q++] = v; }
  await ba.bulk.mesh_upload({object: ob.name, positions: pos, face_vertices: fv, face_sizes: fs, smooth});
  if (uv) { const l = ob.data.uv_layers.new({name: 'UVMap'}), a = new Float32Array(nl * 2); for (let i = 0; i < nl; i++) { a[i * 2] = uv[i][0]; a[i * 2 + 1] = uv[i][1]; } l.data.foreach_set('uv', a); }
  for (const m of (mats ?? (mat ? [mat] : []))) ob.data.materials.append(m);
  if (arm) {
    if (rigid) await ba.bulk.vertex_groups({object: ob.name, groups: [{name: rigid, weights: 1.0, indices: Int32Array.from(V.map((_, i) => i))}]});
    else if (weights) { const gs = {}; weights.forEach((w, vi) => { for (const n in w) if (w[n] > 0.004) { (gs[n] ||= {i: [], w: []}); gs[n].i.push(vi); gs[n].w.push(w[n]); } });
      await ba.bulk.vertex_groups({object: ob.name, groups: Object.keys(gs).map(n => ({name: n, indices: Int32Array.from(gs[n].i), weights: Float32Array.from(gs[n].w)}))}); }
    const am = ob.modifiers.new('Armature', 'ARMATURE'); am.object = arm; ob.parent = arm;
  }
  return ob;
}
// faces for a (rows x cols) vertex grid stored row after row; closed = wrap the columns
export function gridFaces(F, base, rows, cols, {closed = false, flip = false} = {}) {
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < (closed ? cols : cols - 1); c++) { const a = base + r * cols + c, b = base + r * cols + (c + 1) % cols, d = a + cols, e = b + cols; F.push(flip ? [a, d, e, b] : [a, b, e, d]); }
}
export function gridUV(UV, rows, cols, {closed = false, flip = false, u0 = 0, u1 = 1, v0 = 0, v1 = 1} = {}) {
  const nc = closed ? cols : cols - 1;
  for (let r = 0; r < rows - 1; r++) for (let c = 0; c < nc; c++) { const ua = lerp(u0, u1, c / nc), ub = lerp(u0, u1, (c + 1) / nc), va = lerp(v0, v1, r / (rows - 1)), vb = lerp(v0, v1, (r + 1) / (rows - 1));
    if (flip) UV.push([ua, va], [ua, vb], [ub, vb], [ub, va]); else UV.push([ua, va], [ub, va], [ub, vb], [ua, vb]); }
}
export function removeObj(name) { const o = D.objects.get(name); if (!o) return; const isMesh = o.type === 'MESH', m = o.data; D.objects.remove(o, {do_unlink: true}); if (isMesh && m && m.users === 0) D.meshes.remove(m); }

// ---------- the model sheet's standing pose (arms down, feet apart), set straight on the pose bones ----------
// Each rotation is given in rest-space axes as if the parent were at rest; the hierarchy carries it along.
export function sheetPose(arm, o = {}) {
  const B = arm.data.bones, PB = arm.pose.bones;
  if (arm.animation_data) arm.animation_data.action = null;
  for (const pb of PB) { if (/^eye_/.test(pb.name)) continue;      // the eye bones are driven (Euler); leave them alone
    pb.location = [0, 0, 0]; pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = [1, 0, 0, 0]; pb.scale = [1, 1, 1]; }
  const set = (name, Mx) => { const b = B.get(name); if (!b) return; const R = b.matrix_local.to_3x3(); PB.get(name).rotation_quaternion = R.inverted().matmul(Mx).matmul(R).to_quaternion(); };
  for (const sg of [1, -1]) { const s = sg > 0 ? '_l' : '_r';
    set('clavicle' + s, rotM('Y', sg * rad(o.clav ?? 3)));
    set('upperarm' + s, rotM('Y', sg * rad(o.arm ?? 81)).matmul(rotM('Z', sg * rad(o.armFwd ?? 2))));
    set('lowerarm' + s, rotM('Z', -sg * rad(o.elbow ?? 12)));
    set('hand' + s, rotM('Y', sg * rad(o.wrist ?? 4)));
    for (const f of ['index', 'middle', 'ring', 'pinky']) { const k = {index: 0.8, middle: 1, ring: 1.1, pinky: 1.2}[f] * (o.curl ?? 1);
      set(`${f}_01${s}`, rotM('Y', sg * rad(30 * k))); set(`${f}_02${s}`, rotM('Y', sg * rad(42 * k))); set(`${f}_03${s}`, rotM('Y', sg * rad(24 * k))); }
    set('thumb_01' + s, rotM('Z', -sg * rad(8)).matmul(rotM('Y', sg * rad(6)))); set('thumb_02' + s, rotM('Y', sg * rad(8)));
    set('thigh' + s, rotM('Y', -sg * rad(o.leg ?? 2.6)));
    set('foot' + s, rotM('Y', sg * rad(o.leg ?? 2.6)).matmul(rotM('Z', sg * rad(o.toe ?? 9))));
  }
  if (o.head) set('Head', rotM('Z', rad(o.head[0] ?? 0)).matmul(rotM('X', rad(o.head[1] ?? 0))).matmul(rotM('Y', rad(o.head[2] ?? 0))));
  if (o.neck) set('neck_01', rotM('Z', rad(o.neck[0] ?? 0)).matmul(rotM('X', rad(o.neck[1] ?? 0))));
}
