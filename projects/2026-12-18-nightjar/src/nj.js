// Nightjar helpers: toon materials, lofted faceted meshes, ink strokes and the character builder.
// Imported by every round: ba script ... --root src --module_paths src, then import { ... } from './nj.js'.
import bpy from 'bpy';
import { Vector } from 'mathutils';

const D = bpy.data;
const C = bpy.context;

// ---------- colour ----------
export function hex(h, a = 1) {
  const n = parseInt(h.replace('#', ''), 16);
  const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255), a];
}

function nn(nt, type, x = 0, y = 0) { const n = nt.nodes.new(type); n.location = [x, y]; return n; }
function ln(nt, a, b) { nt.links.new(a, b); }
function fresh(name) {
  let m = D.materials.get(name);
  if (m) return [m, false];
  m = D.materials.new(name);
  m.use_nodes = true;
  const nt = m.node_tree;
  for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  return [m, true];
}

// Unlit colour: ink, glints, backdrops.
export function flat(name, color, { cull = false, strength = 1 } = {}) {
  const [m, isNew] = fresh(name);
  if (!isNew) return m;
  const nt = m.node_tree;
  const out = nn(nt, 'ShaderNodeOutputMaterial', 300, 0);
  const em = nn(nt, 'ShaderNodeEmission');
  em.inputs.get('Color').default_value = typeof color === 'string' ? hex(color) : color;
  em.inputs.get('Strength').default_value = strength;
  ln(nt, em.outputs.get('Emission'), out.inputs.get('Surface'));
  m.use_backface_culling = cull;
  // an ink hull must not shade what it surrounds: its back faces cast no shadow
  if (cull) m.use_backface_culling_shadow = true;
  return m;
}

// Two-tone paint: light from the scene's lamps decides lit or shadow with a hard edge, the edge is
// roughened by noise like a dry brush, and an optional warm rim catches edges facing rimDir.
export function toon(name, o) {
  const [m, isNew] = fresh(name);
  if (!isNew) return m;
  const c = (v) => (typeof v === 'string' ? hex(v) : v);
  const nt = m.node_tree;
  const out = nn(nt, 'ShaderNodeOutputMaterial', 1400, 0);
  const dif = nn(nt, 'ShaderNodeBsdfDiffuse', -900, 0);
  const s2r = nn(nt, 'ShaderNodeShaderToRGB', -700, 0);
  ln(nt, dif.outputs.get('BSDF'), s2r.inputs.get('Shader'));
  const bw = nn(nt, 'ShaderNodeRGBToBW', -500, 0);
  ln(nt, s2r.outputs.get('Color'), bw.inputs.get('Color'));

  const tc = nn(nt, 'ShaderNodeTexCoord', -1300, -300);
  const nz = nn(nt, 'ShaderNodeTexNoise', -1100, -300);
  nz.inputs.get('Scale').default_value = o.brushScale ?? 22;
  nz.inputs.get('Detail').default_value = 4;
  nz.inputs.get('Roughness').default_value = 0.65;
  ln(nt, tc.outputs.get('Object'), nz.inputs.get('Vector'));
  const nsub = nn(nt, 'ShaderNodeMath', -900, -300);
  nsub.operation = 'SUBTRACT';
  ln(nt, nz.outputs.get('Fac'), nsub.inputs[0]);
  nsub.inputs[1].default_value = 0.5;
  const madd = nn(nt, 'ShaderNodeMath', -300, -100);
  madd.operation = 'MULTIPLY_ADD';
  ln(nt, nsub.outputs[0], madd.inputs[0]);
  madd.inputs[1].default_value = o.brush ?? 0.09;
  ln(nt, bw.outputs.get('Val'), madd.inputs[2]);

  const ramp = nn(nt, 'ShaderNodeValToRGB', -100, 0);
  ramp.color_ramp.interpolation = 'CONSTANT';
  const els = ramp.color_ramp.elements;
  els[0].position = 0;
  if (o.deep) {
    els[0].color = c(o.deep);
    els[1].position = o.deepAt ?? 0.02;
    els[1].color = c(o.shadow);
    const e = els.new(o.thresh ?? 0.1);
    e.color = c(o.base);
  } else {
    els[0].color = c(o.shadow);
    els[1].position = o.thresh ?? 0.1;
    els[1].color = c(o.base);
  }
  ln(nt, madd.outputs[0], ramp.inputs.get('Fac'));
  let col = ramp.outputs.get('Color');

  // slight paint mottling so big flats are not dead
  if ((o.mottle ?? 0.05) > 0) {
    const nz2 = nn(nt, 'ShaderNodeTexNoise', -300, -500);
    nz2.inputs.get('Scale').default_value = o.mottleScale ?? 9;
    nz2.inputs.get('Detail').default_value = 2;
    ln(nt, tc.outputs.get('Object'), nz2.inputs.get('Vector'));
    const mx = nn(nt, 'ShaderNodeMix', 200, -200);
    mx.data_type = 'RGBA';
    mx.blend_type = 'OVERLAY';
    mx.inputs.get('Factor').default_value = o.mottle ?? 0.05;
    ln(nt, col, mx.inputs.get('A'));
    ln(nt, nz2.outputs.get('Fac'), mx.inputs.get('B'));
    col = mx.outputs.get('Result');
  }

  if (o.rim) {
    const lw = nn(nt, 'ShaderNodeLayerWeight', -500, 500);
    lw.inputs.get('Blend').default_value = 0.5;
    const g1 = nn(nt, 'ShaderNodeMath', -300, 500);
    g1.operation = 'GREATER_THAN';
    ln(nt, lw.outputs.get('Facing'), g1.inputs[0]);
    g1.inputs[1].default_value = o.rimMin ?? 0.6;
    const geo = nn(nt, 'ShaderNodeNewGeometry', -700, 700);
    const dot = nn(nt, 'ShaderNodeVectorMath', -500, 700);
    dot.operation = 'DOT_PRODUCT';
    ln(nt, geo.outputs.get('Normal'), dot.inputs[0]);
    dot.inputs[1].default_value = o.rimDir ?? [0.8, 0.5, 0.2];
    const g2 = nn(nt, 'ShaderNodeMath', -300, 700);
    g2.operation = 'GREATER_THAN';
    ln(nt, dot.outputs.get('Value'), g2.inputs[0]);
    g2.inputs[1].default_value = o.rimDot ?? 0.3;
    const mul = nn(nt, 'ShaderNodeMath', 0, 600);
    mul.operation = 'MULTIPLY';
    ln(nt, g1.outputs[0], mul.inputs[0]);
    ln(nt, g2.outputs[0], mul.inputs[1]);
    const mix = nn(nt, 'ShaderNodeMix', 600, 200);
    mix.data_type = 'RGBA';
    ln(nt, mul.outputs[0], mix.inputs.get('Factor'));
    ln(nt, col, mix.inputs.get('A'));
    mix.inputs.get('B').default_value = c(o.rim);
    col = mix.outputs.get('Result');
  }
  const em = nn(nt, 'ShaderNodeEmission', 1100, 0);
  ln(nt, col, em.inputs.get('Color'));
  ln(nt, em.outputs.get('Emission'), out.inputs.get('Surface'));
  return m;
}

// ---------- geometry ----------
export function link(ob, coll) { (coll ?? C.scene.collection).objects.link(ob); return ob; }

export function mk(name, verts, faces, mat, { parent = null, coll = null, smooth = false, shadow = true } = {}) {
  const me = D.meshes.new(name);
  me.from_pydata(verts, [], faces);
  me.update();
  if (smooth) me.shade_smooth(); else me.shade_flat();
  const ob = D.objects.new(name, me);
  if (mat) ob.data.materials.append(mat);
  if (parent) ob.parent = parent;
  ob.visible_shadow = shadow;
  link(ob, coll);
  return ob;
}

export function empty(name, loc = [0, 0, 0], { parent = null, coll = null } = {}) {
  const ob = D.objects.new(name, null);
  ob.empty_display_size = 0.1;
  ob.location = loc;
  if (parent) ob.parent = parent;
  link(ob, coll);
  return ob;
}

// One horizontal superellipse ring: |x/w|^p + |y/d|^p = 1, front is -Y (depth df), back +Y (db).
export function ringPts(r, sides) {
  const p = r.p ?? 2.6, e = 2 / p, pts = [];
  for (let i = 0; i < sides; i++) {
    const a = (2 * Math.PI * i) / sides;
    const s = Math.sin(a), c = Math.cos(a);
    const x = (r.x0 ?? 0) + r.w * Math.sign(s) * Math.pow(Math.abs(s), e);
    const y = (r.y0 ?? 0) + (c >= 0 ? -r.df : r.db) * Math.pow(Math.abs(c), e);
    pts.push([x, y, r.z + (r.tz ?? 0) * (y - (r.y0 ?? 0)) + (r.tx ?? 0) * Math.abs(x - (r.x0 ?? 0))]);
  }
  return pts;
}

// A point on a loft at angle a (0 = front, PI/2 = +X side, PI = back) and height z, pushed out by `out`.
export function shellPt(rings, a, z, out = 0) {
  let i = 0;
  while (i < rings.length - 2 && rings[i + 1].z > z) i++;
  const A = rings[i], B = rings[i + 1];
  const t = Math.min(1, Math.max(0, (A.z - z) / (A.z - B.z)));
  const L = (k, d = 0) => (A[k] ?? d) * (1 - t) + (B[k] ?? d) * t;
  const r = { z, w: L('w') + out, df: L('df') + out, db: L('db') + out, p: L('p', 2.6), x0: L('x0'), y0: L('y0'), tz: L('tz'), tx: L('tx') };
  const e = 2 / r.p, s = Math.sin(a), c = Math.cos(a);
  const x = r.x0 + r.w * Math.sign(s) * Math.pow(Math.abs(s), e);
  const y = r.y0 + (c >= 0 ? -r.df : r.db) * Math.pow(Math.abs(c), e);
  return [x, y, z + r.tz * (y - r.y0) + r.tx * Math.abs(x - r.x0)];
}

// Rings top to bottom (z falling). Flat shading keeps the planes hard, like the paintings.
export function loft(name, rings, mat, { sides = 16, capTop = true, capBot = true, ...rest } = {}) {
  const verts = [], faces = [];
  rings.forEach((r) => verts.push(...ringPts(r, sides)));
  for (let k = 0; k < rings.length - 1; k++) {
    for (let i = 0; i < sides; i++) {
      const a = k * sides + i, b = k * sides + ((i + 1) % sides);
      faces.push([a, a + sides, b + sides, b]);
    }
  }
  if (capTop) faces.push([...Array(sides).keys()]);
  if (capBot) faces.push([...Array(sides).keys()].map((i) => (rings.length - 1) * sides + i).reverse());
  return mk(name, verts, faces, mat, rest);
}

// Front surface point of a loft at lateral x and height z (linear between rings).
export function surf(rings, x, z, out = 0) {
  let i = 0;
  while (i < rings.length - 2 && rings[i + 1].z > z) i++;
  const a = rings[i], b = rings[i + 1];
  const t = Math.min(1, Math.max(0, (a.z - z) / (a.z - b.z)));
  const L = (k, d = 0) => (a[k] ?? d) * (1 - t) + (b[k] ?? d) * t;
  const w = L('w'), df = L('df'), p = L('p', 2.6), x0 = L('x0'), y0 = L('y0');
  const u = Math.min(0.999, Math.abs(x - x0) / w);
  const y = y0 - df * Math.pow(1 - Math.pow(u, p), 1 / p);
  return [x, y - out, z];
}

// Painted stroke: a tapered ribbon laid on a surface, lifted toward the viewer along the
// direction from `center`. pts are 3D points along the stroke.
export function stroke(name, pts, mat, { w = 0.003, center = [0, 0, 0], lift = 0.001, taper = 0.25, parent = null, coll = null, wEnd = null } = {}) {
  const verts = [], faces = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = Vector(pts[i]);
    const pa = Vector(pts[Math.max(0, i - 1)]), pb = Vector(pts[Math.min(n - 1, i + 1)]);
    const dir = pb.sub(pa).normalized();
    const nor = p.sub(Vector(center)).normalized();
    const side = dir.cross(nor).normalized();
    const t = n === 1 ? 0.5 : i / (n - 1);
    const prof = Math.max(taper, Math.pow(Math.sin(Math.PI * t), 0.5));
    const wi = (wEnd == null ? w : w * (1 - t) + wEnd * t) * prof;
    const q = p.add(nor.mul(lift));
    verts.push(q.add(side.mul(wi / 2)).toArray(), q.sub(side.mul(wi / 2)).toArray());
  }
  for (let i = 0; i < n - 1; i++) faces.push([2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2]);
  return mk(name, verts, faces, mat, { parent, coll, shadow: false });
}

// Catmull-Rom resample so strokes are smooth with few control points.
export function curve(ctrl, seg = 6) {
  const P = (i) => ctrl[Math.max(0, Math.min(ctrl.length - 1, i))];
  const out = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t;
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      out.push([0, 1, 2].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(ctrl[ctrl.length - 1]);
  return out;
}

// Ink outline by inverted hull: back faces of a slightly larger shell, culled from the front.
export function outline(ob, mat, t = 0.0025) {
  if (!ob.data.materials.find((m) => m && m.name === mat.name)) ob.data.materials.append(mat);
  const mod = ob.modifiers.new('Ink', 'SOLIDIFY');
  mod.thickness = t;
  mod.offset = 1;
  mod.use_flip_normals = true;
  mod.use_even_offset = true;
  mod.use_rim = false;
  mod.material_offset = ob.data.materials.length - 1;
  return mod;
}

// Blob: a low-poly ellipsoid (eyes, ears, bushes, props).
export function blob(name, loc, size, mat, { seg = 10, rings = 7, parent = null, coll = null, smooth = false, rot = null, shadow = true } = {}) {
  const verts = [], faces = [];
  verts.push([0, 0, 1]);
  for (let r = 1; r < rings; r++) {
    const ph = (Math.PI * r) / rings;
    for (let s = 0; s < seg; s++) {
      const th = (2 * Math.PI * s) / seg;
      verts.push([Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)]);
    }
  }
  verts.push([0, 0, -1]);
  const last = verts.length - 1;
  for (let s = 0; s < seg; s++) faces.push([0, 1 + s, 1 + ((s + 1) % seg)]);
  for (let r = 0; r < rings - 2; r++) {
    for (let s = 0; s < seg; s++) {
      const a = 1 + r * seg + s, b = 1 + r * seg + ((s + 1) % seg);
      faces.push([a, a + seg, b + seg, b]);
    }
  }
  const base = 1 + (rings - 2) * seg;
  for (let s = 0; s < seg; s++) faces.push([base + ((s + 1) % seg), base + s, last]);
  const ob = mk(name, verts.map((v) => [v[0] * size[0], v[1] * size[1], v[2] * size[2]]), faces, mat, { parent, coll, smooth, shadow });
  ob.location = loc;
  if (rot) ob.rotation_euler = rot.map((d) => (d * Math.PI) / 180);
  return ob;
}

// Box from centre and half sizes, optional taper of the top face.
export function box(name, loc, half, mat, { parent = null, coll = null, rot = null, shadow = true, topScale = 1 } = {}) {
  const [x, y, z] = half, s = topScale;
  const v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x * s, -y * s, z], [x * s, -y * s, z], [x * s, y * s, z], [-x * s, y * s, z]];
  const f = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
  const ob = mk(name, v, f, mat, { parent, coll, shadow });
  ob.location = loc;
  if (rot) ob.rotation_euler = rot.map((d) => (d * Math.PI) / 180);
  return ob;
}

export const rad = (d) => (d * Math.PI) / 180;
