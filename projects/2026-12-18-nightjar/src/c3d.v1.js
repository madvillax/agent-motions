// Nightjar 3D: painted-plane material and small builders shared by the character and sequence scripts.
import bpy from 'bpy';
import { hex, mk } from './nj.js';
const D = bpy.data;

function nn(nt, type, x = 0, y = 0) { const n = nt.nodes.new(type); n.location = [x, y]; return n; }

// Flat painted planes: scene light -> hard steps of colour, step edges roughened like a dry brush.
// o.cols: colours dark to light; o.stops: light level where each next colour starts (length cols-1).
// o.coord: 'UV' for skinned meshes with UVs (noise sticks to the surface), 'Generated' otherwise.
// o.tex: optional image whose colour multiplies the result (eyes).
export function paint(name, o) {
  const old = D.materials.get(name); if (old) D.materials.remove(old);
  const m = D.materials.new(name); m.use_nodes = true;
  const nt = m.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const L = (a, b) => nt.links.new(a, b);
  const out = nn(nt, 'ShaderNodeOutputMaterial', 900, 0);
  const dif = nn(nt, 'ShaderNodeBsdfDiffuse', -900, 0);
  const s2r = nn(nt, 'ShaderNodeShaderToRGB', -700, 0); L(dif.outputs.get('BSDF'), s2r.inputs.get('Shader'));
  const bw = nn(nt, 'ShaderNodeRGBToBW', -500, 0); L(s2r.outputs.get('Color'), bw.inputs.get('Color'));
  const tc = nn(nt, 'ShaderNodeTexCoord', -1300, -300);
  const nz = nn(nt, 'ShaderNodeTexNoise', -1100, -300);
  nz.inputs.get('Scale').default_value = o.brushScale ?? 26; nz.inputs.get('Detail').default_value = 3; nz.inputs.get('Roughness').default_value = 0.6;
  L(tc.outputs.get(o.coord ?? 'UV'), nz.inputs.get('Vector'));
  // brush offset scales with the light level, so edges stay rough in both dim and bright areas
  const sub = nn(nt, 'ShaderNodeMath', -900, -300); sub.operation = 'SUBTRACT'; L(nz.outputs.get('Fac'), sub.inputs[0]); sub.inputs[1].default_value = 0.5;
  const k = nn(nt, 'ShaderNodeMath', -700, -300); k.operation = 'MULTIPLY_ADD'; L(sub.outputs[0], k.inputs[0]); k.inputs[1].default_value = o.brush ?? 0.9; k.inputs[2].default_value = 1;
  const mul = nn(nt, 'ShaderNodeMath', -300, -100); mul.operation = 'MULTIPLY'; L(bw.outputs.get('Val'), mul.inputs[0]); L(k.outputs[0], mul.inputs[1]);
  const ramp = nn(nt, 'ShaderNodeValToRGB', -100, 0); ramp.color_ramp.interpolation = 'CONSTANT';
  const els = ramp.color_ramp.elements;
  els[0].position = 0; els[0].color = hex(o.cols[0]);
  els[1].position = o.stops[0]; els[1].color = hex(o.cols[1]);
  for (let i = 2; i < o.cols.length; i++) { const e = els.new(o.stops[i - 1]); e.color = hex(o.cols[i]); }
  L(mul.outputs[0], ramp.inputs.get('Fac'));
  let col = ramp.outputs.get('Color');
  if (o.cols2) {
    const r2 = nn(nt, 'ShaderNodeValToRGB', -100, 300); r2.color_ramp.interpolation = 'CONSTANT';
    const e2 = r2.color_ramp.elements;
    e2[0].position = 0; e2[0].color = hex(o.cols2[0]); e2[1].position = o.stops2[0]; e2[1].color = hex(o.cols2[1]);
    for (let i = 2; i < o.cols2.length; i++) { const e = e2.new(o.stops2[i - 1]); e.color = hex(o.cols2[i]); }
    L(mul.outputs[0], r2.inputs.get('Fac'));
    const mk2 = nn(nt, 'ShaderNodeMix', 300, 200); mk2.data_type = 'RGBA';
    L(o.mask(nt, tc, sub.outputs[0]), mk2.inputs.get('Factor')); L(col, mk2.inputs.get('A')); L(r2.outputs.get('Color'), mk2.inputs.get('B'));
    col = mk2.outputs.get('Result');
  }
  if (o.tex) {
    const img = nn(nt, 'ShaderNodeTexImage', -100, -400); img.image = o.tex;
    let tcol = img.outputs.get('Color');
    if (o.hue !== undefined) { const hs = nn(nt, 'ShaderNodeHueSaturation', 100, -400); hs.inputs.get('Hue').default_value = o.hue; hs.inputs.get('Saturation').default_value = o.sat ?? 1; L(tcol, hs.inputs.get('Color')); tcol = hs.outputs.get('Color'); }
    const mx = nn(nt, 'ShaderNodeMix', 300, -200); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs.get('Factor').default_value = 1;
    L(col, mx.inputs.get('A')); L(tcol, mx.inputs.get('B')); col = mx.outputs.get('Result');
  }
  const em = nn(nt, 'ShaderNodeEmission', 650, 0); L(col, em.inputs.get('Color')); L(em.outputs.get('Emission'), out.inputs.get('Surface'));
  return m;
}

// Math node shorthand: inputs are sockets or numbers.
export function mth(nt, op, a, b = null, c = null) {
  const n = nt.nodes.new('ShaderNodeMath'); n.operation = op;
  [a, b, c].forEach((v, i) => { if (v === null) return; if (typeof v === 'number') n.inputs[i].default_value = v; else nt.links.new(v, n.inputs[i]); });
  return n.outputs[0];
}

// Shirt areas of the suit shell, from rest-pose position (Generated coords of the body's bounding box):
// the front V, the collar band and the cuffs. noise roughens the edges like brushwork.
export function shirtMask(nt, tc, noise) {
  const sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tc.outputs.get('Generated'), sep.inputs[0]);
  const x = mth(nt, 'MULTIPLY_ADD', sep.outputs[0], 1.858, -0.929), y = mth(nt, 'MULTIPLY_ADD', sep.outputs[1], 0.291, -0.128), z = mth(nt, 'MULTIPLY_ADD', sep.outputs[2], 1.82, -0.01);
  const ax = mth(nt, 'ADD', mth(nt, 'ABSOLUTE', x), mth(nt, 'MULTIPLY', noise, 0.012));
  const vHalf = mth(nt, 'MULTIPLY', mth(nt, 'SUBTRACT', z, 1.17), 0.21);
  const inV = mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', mth(nt, 'LESS_THAN', ax, vHalf), mth(nt, 'LESS_THAN', y, 0.02)), mth(nt, 'LESS_THAN', z, 1.52));
  const collar = mth(nt, 'MULTIPLY', mth(nt, 'GREATER_THAN', z, 1.492), mth(nt, 'LESS_THAN', ax, 0.085));
  const cuff = mth(nt, 'GREATER_THAN', ax, 0.674);
  return mth(nt, 'MAXIMUM', mth(nt, 'MAXIMUM', inV, collar), cuff);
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

export const PAL = {
  skin:   {cols: ['#120709', '#4a1e13', '#a3531f', '#d9893a', '#f3b866'], stops: [0.02, 0.12, 0.42, 1.15]},
  hair:   {cols: ['#080403', '#1f0e08', '#47220e', '#7c461c', '#b07434'], stops: [0.02, 0.14, 0.5, 1.3]},
  jacket: {cols: ['#040303', '#0c0808', '#1f1310', '#3b2218'], stops: [0.04, 0.28, 0.85]},
  trouser:{cols: ['#040303', '#0a0707', '#19100d', '#2e1b14'], stops: [0.04, 0.30, 0.9]},
  shirt:  {cols: ['#1c100c', '#7c563f', '#d8b188', '#f7e7cc'], stops: [0.02, 0.10, 0.34]},
  shoe:   {cols: ['#030202', '#0b0707', '#241611', '#5a3a26'], stops: [0.05, 0.4, 1.2]},
  gun:    {cols: ['#030202', '#0b0707', '#22140e', '#6a4428'], stops: [0.05, 0.45, 1.4]},
  eye:    {cols: ['#2a1a16', '#8a6a55', '#d9c2a8', '#fff3e0'], stops: [0.02, 0.10, 0.34]},
  floor:  {cols: ['#030202', '#0c0706', '#22120b', '#4a2812', '#8a4a1c'], stops: [0.03, 0.12, 0.4, 1.1]},
};
