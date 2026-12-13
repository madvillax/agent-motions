// Nightjar 3D: hand-painted material and small builders shared by the character and sequence scripts.
import bpy from 'bpy';
import { hex, mk } from './nj.js';
const D = bpy.data;

function nn(nt, type, x = 0, y = 0) { const n = nt.nodes.new(type); n.location = [x, y]; return n; }

// Math node shorthand: inputs are sockets or numbers.
export function mth(nt, op, a, b = null, c = null) {
  const n = nt.nodes.new('ShaderNodeMath'); n.operation = op;
  [a, b, c].forEach((v, i) => { if (v === null) return; if (typeof v === 'number') n.inputs[i].default_value = v; else nt.links.new(v, n.inputs[i]); });
  return n.outputs[0];
}
function ramp(nt, cols, stops, mode) {
  const r = nt.nodes.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = mode; const els = r.color_ramp.elements;
  els[0].position = 0; els[0].color = hex(cols[0]); els[1].position = stops[0]; els[1].color = hex(cols[1]);
  for (let i = 2; i < cols.length; i++) { const e = els.new(stops[i - 1]); e.color = hex(cols[i]); }
  return r;
}

// Hand-painted planes. Scene light becomes steps of colour; the step edges are broken up by two noises:
// one that sticks to the surface (dry brush) and one in screen space that changes every few frames
// (the "boil" of frame-by-frame painting, read from the keyed scene property 'boil'). A soft copy of
// the ramp is mixed in so planes carry a little gradient, and the screen strokes also hatch the colour.
//   o.cols / o.stops   colours dark to light, and the light level where each next colour starts
//   o.coord            'UV' for skinned meshes with UVs, 'Generated' otherwise
//   o.cols2 / o.mask   second palette where mask(nt, tc, noise).shirt is 1; .lapel brightens the first
//   o.tex              image whose colour multiplies the result (eyes); o.hue / o.sat shift it
//   o.uvScale          [u, v] scale of the surface noise: stretch it along a hair lock for strand streaks
//   o.planes           {scale, amt, rand} angular colour planes: Voronoi cells (per metre, in rest space) tilt the shading normal
//   o.bbox             [dx, dy, dz] object size, turns Generated coords into metres for the planes
//   o.lines            [{axis, at, w, gain, from, to}] thin painted seam lines at UV positions (axis 0 = u, 1 = v)
//   o.gloss            {rough, thresh, col, amt} painted specular: a hard-edged highlight added on top
//   o.pre(nt, ctx)     returns a socket that multiplies the light level; o.post(nt, ctx, col) returns the final colour
export function paint(name, o) {
  const old = D.materials.get(name); if (old) D.materials.remove(old);
  const m = D.materials.new(name); m.use_nodes = true;
  const nt = m.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const L = (a, b) => nt.links.new(a, b);
  const out = nn(nt, 'ShaderNodeOutputMaterial', 1200, 0);
  const dif = nn(nt, 'ShaderNodeBsdfDiffuse', -900, 0);
  const s2r = nn(nt, 'ShaderNodeShaderToRGB', -700, 0); L(dif.outputs.get('BSDF'), s2r.inputs.get('Shader'));
  const bw = nn(nt, 'ShaderNodeRGBToBW', -500, 0); L(s2r.outputs.get('Color'), bw.inputs.get('Color'));
  const light = mth(nt, 'ADD', bw.outputs.get('Val'), o.ambient ?? 0);
  const tc = nn(nt, 'ShaderNodeTexCoord', -1500, -300);
  if (o.planes) { const mp = nn(nt, 'ShaderNodeMapping', -1500, 300); mp.inputs.get('Scale').default_value = o.bbox ?? [1, 1, 1]; L(tc.outputs.get(o.planes.coord ?? 'Generated'), mp.inputs.get('Vector'));
    const vo = nn(nt, 'ShaderNodeTexVoronoi', -1300, 300); vo.voronoi_dimensions = '3D'; vo.feature = 'F1'; vo.inputs.get('Scale').default_value = o.planes.scale ?? 30; vo.inputs.get('Randomness').default_value = o.planes.rand ?? 1; L(mp.outputs.get('Vector'), vo.inputs.get('Vector'));
    const ge = nn(nt, 'ShaderNodeNewGeometry', -1300, 500), vm = (op, x, y) => { const n = nn(nt, 'ShaderNodeVectorMath', x, y); n.operation = op; return n; };
    const vs = vm('SUBTRACT', -1100, 300); L(vo.outputs.get('Color'), vs.inputs[0]); vs.inputs[1].default_value = [0.5, 0.5, 0.5];
    const sc = vm('SCALE', -950, 300); L(vs.outputs[0], sc.inputs[0]); sc.inputs.get('Scale').default_value = (o.planes.amt ?? 0.5) * 2;
    const ad = vm('ADD', -800, 300); L(ge.outputs.get('Normal'), ad.inputs[0]); L(sc.outputs[0], ad.inputs[1]);
    const no = vm('NORMALIZE', -650, 300); L(ad.outputs[0], no.inputs[0]); L(no.outputs[0], dif.inputs.get('Normal')); }
  // surface noise
  const nz = nn(nt, 'ShaderNodeTexNoise', -1100, -300);
  nz.inputs.get('Scale').default_value = o.brushScale ?? 26; nz.inputs.get('Detail').default_value = 3; nz.inputs.get('Roughness').default_value = 0.6;
  if (o.uvScale) { const mp = nn(nt, 'ShaderNodeMapping', -1300, -300); mp.inputs.get('Scale').default_value = [o.uvScale[0], o.uvScale[1], o.uvScale[2] ?? 1]; L(tc.outputs.get(o.coord ?? 'UV'), mp.inputs.get('Vector')); L(mp.outputs.get('Vector'), nz.inputs.get('Vector')); }
  else L(tc.outputs.get(o.coord ?? 'UV'), nz.inputs.get('Vector'));
  const sub = mth(nt, 'SUBTRACT', nz.outputs.get('Fac'), 0.5);
  // screen-space strokes, re-drawn when 'boil' steps
  const m1 = nn(nt, 'ShaderNodeMapping', -1300, -600); m1.inputs.get('Scale').default_value = [16, 9, 1]; L(tc.outputs.get('Window'), m1.inputs.get('Vector'));
  const m2 = nn(nt, 'ShaderNodeMapping', -1100, -600); m2.inputs.get('Rotation').default_value = [0, 0, o.strokeAngle ?? 0.9]; m2.inputs.get('Scale').default_value = [o.strokeLen ?? 1.6, o.strokeFine ?? 13, 1]; L(m1.outputs.get('Vector'), m2.inputs.get('Vector'));
  const sn = nn(nt, 'ShaderNodeTexNoise', -900, -600); sn.noise_dimensions = '4D'; sn.inputs.get('Scale').default_value = 1; sn.inputs.get('Detail').default_value = 1.5; sn.inputs.get('Roughness').default_value = 0.5;
  L(m2.outputs.get('Vector'), sn.inputs.get('Vector'));
  const at = nn(nt, 'ShaderNodeAttribute', -1100, -850); at.attribute_type = 'VIEW_LAYER'; at.attribute_name = 'boil'; L(at.outputs.get('Fac'), sn.inputs.get('W'));
  const ssub = mth(nt, 'SUBTRACT', sn.outputs.get('Fac'), 0.5);
  // light level with broken edges
  const pert = mth(nt, 'ADD', mth(nt, 'MULTIPLY', sub, o.brush ?? 0.7), mth(nt, 'MULTIPLY', ssub, o.stroke ?? 0.9));
  let fac = mth(nt, 'MULTIPLY', light, mth(nt, 'ADD', pert, 1));
  let msk = null;
  if (o.mask) { msk = o.mask(nt, tc, sub); fac = mth(nt, 'MULTIPLY', fac, mth(nt, 'MULTIPLY_ADD', msk.lapel, o.lapelGain ?? 1.6, 1)); }
  if (o.lines) { const uvn = nn(nt, 'ShaderNodeSeparateXYZ', -900, 900); L(tc.outputs.get('UV'), uvn.inputs[0]); let lm = null;
    for (const ln of o.lines) { const ax = ln.axis ?? 0; let m = mth(nt, 'LESS_THAN', mth(nt, 'ABSOLUTE', mth(nt, 'SUBTRACT', uvn.outputs[ax], ln.at)), ln.w ?? 0.002);
      if (ln.from !== undefined) m = mth(nt, 'MULTIPLY', m, mth(nt, 'GREATER_THAN', uvn.outputs[1 - ax], ln.from)); if (ln.to !== undefined) m = mth(nt, 'MULTIPLY', m, mth(nt, 'LESS_THAN', uvn.outputs[1 - ax], ln.to));
      const g = mth(nt, 'MULTIPLY', m, 1 - (ln.gain ?? 0.5)); lm = lm ? mth(nt, 'MAXIMUM', lm, g) : g; }
    fac = mth(nt, 'MULTIPLY', fac, mth(nt, 'SUBTRACT', 1, lm)); }
  if (o.pre) fac = mth(nt, 'MULTIPLY', fac, o.pre(nt, {tc, L, mth}));
  const soft = o.soft ?? 0.28;
  const two = (cols, stops) => {
    const h = ramp(nt, cols, stops, 'CONSTANT'), s = ramp(nt, cols, stops, 'LINEAR'); L(fac, h.inputs.get('Fac')); L(light, s.inputs.get('Fac'));
    const mx = nn(nt, 'ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs.get('Factor').default_value = soft; L(h.outputs.get('Color'), mx.inputs.get('A')); L(s.outputs.get('Color'), mx.inputs.get('B'));
    return mx.outputs.get('Result');
  };
  let col = two(o.cols, o.stops);
  if (o.cols2) {
    const c2 = two(o.cols2, o.stops2), mk2 = nn(nt, 'ShaderNodeMix', 300, 200); mk2.data_type = 'RGBA';
    L(msk.shirt, mk2.inputs.get('Factor')); L(col, mk2.inputs.get('A')); L(c2, mk2.inputs.get('B')); col = mk2.outputs.get('Result');
  }
  if (o.tex) {
    const img = nn(nt, 'ShaderNodeTexImage', -100, -400); img.image = o.tex; let tcol = img.outputs.get('Color');
    if (o.hue !== undefined) { const hs = nn(nt, 'ShaderNodeHueSaturation', 100, -400); hs.inputs.get('Hue').default_value = o.hue; hs.inputs.get('Saturation').default_value = o.sat ?? 1; L(tcol, hs.inputs.get('Color')); tcol = hs.outputs.get('Color'); }
    const mx = nn(nt, 'ShaderNodeMix', 500, -200); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs.get('Factor').default_value = 1;
    L(col, mx.inputs.get('A')); L(tcol, mx.inputs.get('B')); col = mx.outputs.get('Result');
  }
  if (o.gloss) { let gl; try { gl = nn(nt, 'ShaderNodeBsdfGlossy', -900, 1200); } catch (e) { gl = nn(nt, 'ShaderNodeBsdfAnisotropic', -900, 1200); }
    gl.inputs.get('Roughness').default_value = o.gloss.rough ?? 0.25; const g2 = nn(nt, 'ShaderNodeShaderToRGB', -700, 1200); L(gl.outputs.get('BSDF'), g2.inputs.get('Shader'));
    const gb = nn(nt, 'ShaderNodeRGBToBW', -500, 1200); L(g2.outputs.get('Color'), gb.inputs.get('Color'));
    const gm = mth(nt, 'MULTIPLY', mth(nt, 'GREATER_THAN', mth(nt, 'MULTIPLY', gb.outputs.get('Val'), mth(nt, 'ADD', mth(nt, 'MULTIPLY', pert, 0.5), 1)), o.gloss.thresh ?? 0.5), o.gloss.amt ?? 1);
    const mx = nn(nt, 'ShaderNodeMix', 650, 300); mx.data_type = 'RGBA'; mx.blend_type = 'ADD'; mx.clamp_result = false; L(gm, mx.inputs.get('Factor')); L(col, mx.inputs.get('A')); mx.inputs.get('B').default_value = hex(o.gloss.col ?? '#6a5a52'); col = mx.outputs.get('Result'); }
  if (o.post) col = o.post(nt, {tc, L, mth, fac, light}, col);
  // hatching: the same strokes lighten and darken the paint a little
  { const g = mth(nt, 'MULTIPLY_ADD', ssub, o.hatch ?? 0.3, 1), mx = nn(nt, 'ShaderNodeMix', 800, 0); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs.get('Factor').default_value = 1; mx.clamp_result = false;
    L(col, mx.inputs.get('A')); L(g, mx.inputs.get('B')); col = mx.outputs.get('Result'); }
  const em = nn(nt, 'ShaderNodeEmission', 1000, 0); L(col, em.inputs.get('Color')); L(em.outputs.get('Emission'), out.inputs.get('Surface'));
  return m;
}

// Areas of the suit shell from rest-pose position (Generated coords of the body's bounding box):
// shirt = front V, collar band and cuffs; lapel = satin band beside the V.
export function suitMask(nt, tc, noise) {
  const sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs.get('Generated'), sep.inputs[0]);
  const x = mth(nt, 'MULTIPLY_ADD', sep.outputs[0], 1.858, -0.929), y = mth(nt, 'MULTIPLY_ADD', sep.outputs[1], 0.291, -0.128), z = mth(nt, 'MULTIPLY_ADD', sep.outputs[2], 1.82, -0.01);
  const ax = mth(nt, 'ADD', mth(nt, 'ABSOLUTE', x), mth(nt, 'MULTIPLY', noise, 0.003));
  const vHalf = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', z, 1.17), 0.21);
  const front = mth(nt, 'MULTIPLY', mth(nt, 'LESS_THAN', y, 0.02), mth(nt, 'LESS_THAN', z, 1.52));
  const inV = mth(nt, 'MULTIPLY', mth(nt, 'LESS_THAN', ax, vHalf), front);
  const collar = mth(nt, 'MULTIPLY', mth(nt, 'GREATER_THAN', z, 1.492), mth(nt, 'LESS_THAN', ax, 0.085));
  const cuff = mth(nt, 'GREATER_THAN', ax, 0.674);
  const shirt = mth(nt, 'MAXIMUM', mth(nt, 'MAXIMUM', inV, collar), cuff);
  const lapW = mth(nt, 'MULTIPLY_ADD', mth(nt, 'SUBTRACT', z, 1.17), 0.14, 0.012);
  const inLap = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'LESS_THAN', ax, mth(nt, 'ADD', vHalf, lapW)), mth(nt, 'GREATER_THAN', z, 1.17)), front);
  const lapel = mth(nt, 'MULTIPLY', inLap, mth(nt, 'SUBTRACT', 1, shirt));
  return {shirt, lapel};
}

// Ink line: an outward shell seen only from inside, so it draws the silhouette and overlapping forms.
export function outline(ob, t = 0.0022) {
  let m = D.materials.get('P_Ink');
  if (!m) { m = D.materials.new('P_Ink'); m.use_nodes = true; const nt = m.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
    const out = nt.nodes.new('ShaderNodeOutputMaterial'), em = nt.nodes.new('ShaderNodeEmission'); em.inputs.get('Color').default_value = hex('#1b0b0d'); nt.links.new(em.outputs.get('Emission'), out.inputs.get('Surface'));
    m.use_backface_culling = true; m.use_backface_culling_shadow = true; }
  const base = ob.data.materials.length; ob.data.materials.append(m);
  const md = ob.modifiers.new('Outline', 'SOLIDIFY'); md.thickness = t; md.offset = 1; md.use_flip_normals = true; md.use_rim = false; md.material_offset = base;
  return md;
}

// A box in world rest-pose coordinates, rigidly skinned to one bone of the armature.
export function boneBox(name, arm, bone, center, half, mat, rotZ = 0) {
  const [cx, cy, cz] = center, [hx, hy, hz] = half, c = Math.cos(rotZ), s = Math.sin(rotZ);
  const v = [];
  for (const [a, b, d] of [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) {
    const x = a * hx, y = b * hy; v.push([cx + x * c - y * s, cy + x * s + y * c, cz + d * hz]);
  }
  const ob = mk(name, v, [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], mat);
  ob.vertex_groups.new({name: bone}).add([0, 1, 2, 3, 4, 5, 6, 7], 1, 'REPLACE');
  const md = ob.modifiers.new('Armature', 'ARMATURE'); md.object = arm;
  ob.parent = arm;
  return ob;
}

// Palette taken from the user's painting: maroon-black shadows, burnt orange mids, pale amber lights.
export const PAL = {
  skin:   {cols: ['#140709', '#3d1612', '#8f4419', '#c97a30', '#edb060'], stops: [0.02, 0.12, 0.42, 1.15]},
  hair:   {cols: ['#080403', '#1f0e08', '#47220e', '#7c461c', '#b07434'], stops: [0.02, 0.14, 0.5, 1.3]},
  jacket: {cols: ['#050304', '#0e0808', '#22130f', '#3d2217', '#5c3520'], stops: [0.04, 0.28, 0.85, 1.9]},
  shirt:  {cols: ['#1c100c', '#7c563f', '#d8b188', '#f7e7cc'], stops: [0.02, 0.10, 0.34]},
  gun:    {cols: ['#030202', '#0b0707', '#22140e', '#6a4428'], stops: [0.05, 0.45, 1.4]},
  eye:    {cols: ['#2a1a16', '#8a6a55', '#d9c2a8', '#fff3e0'], stops: [0.02, 0.10, 0.34]},
  floor:  {cols: ['#050303', '#0f0808', '#22120b', '#4a2812', '#8a4a1c'], stops: [0.03, 0.12, 0.4, 1.1]},
  wall:   {cols: ['#060304', '#100809', '#1d0f0e', '#341c13', '#623518'], stops: [0.035, 0.06, 0.3, 1.0]},
};

// Palette read off the character model sheet (skin, hair, tuxedo, shirt swatches), with deeper darks
// added below each row so the low-key film lighting still has somewhere to fall.
export const SHEET = {
  skin:   {cols: ['#1a0c0e', '#5a2e2a', '#a85e3a', '#d48f52', '#f0c088'], stops: [0.02, 0.12, 0.42, 1.15]},
  hair:   {cols: ['#0a0504', '#22100a', '#4a2412', '#7c4520', '#b07a3e'], stops: [0.03, 0.25, 0.8, 1.7]},
  hairDk: {cols: ['#070403', '#160a06', '#2c150c', '#4a2512'], stops: [0.04, 0.3, 1.0]},
  brow:   {cols: ['#0a0504', '#1c0e08', '#35190d', '#55290f'], stops: [0.03, 0.3, 1.0]},
  tux:    {cols: ['#030303', '#0a0909', '#151313', '#221f1e', '#322d2b'], stops: [0.04, 0.3, 0.9, 2.0]},
  satin:  {cols: ['#040404', '#0e0d0d', '#1c1a1a', '#2f2b2a', '#4a4442'], stops: [0.03, 0.22, 0.7, 1.5]},
  shirt:  {cols: ['#2e2422', '#9a897c', '#e2d2be', '#f7eddd'], stops: [0.03, 0.2, 0.75]},
  gun:    {cols: ['#030303', '#0d0d0e', '#222226', '#4c4c55'], stops: [0.05, 0.45, 1.4]},
  eye:    {cols: ['#2a1a16', '#8a6a55', '#d9c2a8', '#fff3e0'], stops: [0.02, 0.10, 0.34]},
};
