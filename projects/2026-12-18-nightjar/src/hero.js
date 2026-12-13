// Hero sequence: the user's painting as three depth planes, relit in EEVEE with a haze backlight,
// a sweeping key, a muzzle flash and lit dust, cut to the theme's bars (0 - 32.3 s).
//   ba --session nightjar script.run --path src/hero.js --root src --module_paths '["src"]' --params '{"project":"/abs/project"}'
import { Vector, Euler } from 'mathutils';

const PRJ = params.project;
const ART = `${PRJ}/assets/art/layers`;
const FPS = 30, END_T = 32.3;
const F = (t) => Math.round(t * FPS) + 1;
const rad = (d) => (d * Math.PI) / 180;
const report = {};
const trySet = (o, k, v) => { try { o[k] = v; report[k] = 'ok'; } catch (e) { report[k] = String(e).slice(0, 90); } };

await ba.session.reset({ width: 1920, height: 1080, fps: FPS });
const S = C.scene;
S.render.engine = 'BLENDER_EEVEE';
S.frame_start = 1;
S.frame_end = F(END_T);
S.view_settings.view_transform = 'Standard';
S.view_settings.look = 'None';
S.eevee.taa_render_samples = 32;
trySet(S.render, 'use_motion_blur', true);
trySet(S.render, 'motion_blur_shutter', 0.35);
trySet(S.eevee, 'volumetric_start', 0.5);
trySet(S.eevee, 'volumetric_end', 26);
trySet(S.eevee, 'volumetric_tile_size', '8');
trySet(S.eevee, 'volumetric_samples', 64);
trySet(S.eevee, 'use_volumetric_shadows', true);
trySet(S.eevee, 'volumetric_shadow_samples', 12);

const world = D.worlds.new('World');
world.use_nodes = true;
world.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0, 0, 0, 1];
world.node_tree.nodes.get('Background').inputs.get('Strength').default_value = 0;
S.world = world;

// ---------- animated scene properties (read in shaders through Attribute nodes) ----------
const PROPS = ['expo', 'rim', 'flash', 'hazet', 'dust'];
for (const p of PROPS) S[p] = 0.5;
function keyProp(p, pairs) { for (const [t, v] of pairs) { S[p] = v; S.keyframe_insert(`["${p}"]`, { frame: F(t) }); } }
function attr(nt, name) { const a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'VIEW_LAYER'; a.attribute_name = name; return a.outputs.get('Fac'); }

// ---------- painted planes ----------
const LENS = 50, SENSOR = 36, IW = 1774, IH = 800;
const fw = (d) => (d * SENSOR) / LENS;
function img2world(u, v, d) { const w = fw(d), h = (w * IH) / IW; return [(u / IW - 0.5) * w, d, (0.5 - v / IH) * h]; }

function plane(name, w, h, y, mat, { x = 0, z = 0 } = {}) {
  const me = D.meshes.new(name);
  me.from_pydata([[-w / 2, 0, -h / 2], [w / 2, 0, -h / 2], [w / 2, 0, h / 2], [-w / 2, 0, h / 2]], [], [[0, 1, 2, 3]]);
  const uv = me.uv_layers.new({ name: 'UVMap' });
  uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]);
  me.update();
  const ob = D.objects.new(name, me);
  ob.location = [x, y, z];
  ob.data.materials.append(mat);
  S.collection.objects.link(ob);
  return ob;
}

function paintMat(name, file, { alpha = true, rimFile = null, emit = 1.0 } = {}) {
  const m = D.materials.new(name);
  m.use_nodes = true;
  const nt = m.node_tree;
  for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const tex = nt.nodes.new('ShaderNodeTexImage');
  tex.image = D.images.load(file);
  tex.interpolation = 'Cubic';
  tex.extension = 'CLIP';
  // the painting itself (emission, faded by expo) plus real light falling on it (diffuse)
  const em = nt.nodes.new('ShaderNodeEmission');
  nt.links.new(tex.outputs.get('Color'), em.inputs.get('Color'));
  const mul = nt.nodes.new('ShaderNodeMath');
  mul.operation = 'MULTIPLY';
  nt.links.new(attr(nt, 'expo'), mul.inputs[0]);
  mul.inputs[1].default_value = emit;
  nt.links.new(mul.outputs[0], em.inputs.get('Strength'));
  const dif = nt.nodes.new('ShaderNodeBsdfDiffuse');
  nt.links.new(tex.outputs.get('Color'), dif.inputs.get('Color'));
  let sh = nt.nodes.new('ShaderNodeAddShader');
  nt.links.new(em.outputs.get('Emission'), sh.inputs[0]);
  nt.links.new(dif.outputs.get('BSDF'), sh.inputs[1]);
  if (rimFile) {
    const rt = nt.nodes.new('ShaderNodeTexImage');
    rt.image = D.images.load(rimFile);
    rt.image.colorspace_settings.name = 'Non-Color';
    rt.interpolation = 'Cubic';
    rt.extension = 'CLIP';
    const rm = nt.nodes.new('ShaderNodeMath');
    rm.operation = 'MULTIPLY';
    nt.links.new(rt.outputs.get('Color'), rm.inputs[0]);
    nt.links.new(attr(nt, 'rim'), rm.inputs[1]);
    const re = nt.nodes.new('ShaderNodeEmission');
    re.inputs.get('Color').default_value = [1.0, 0.5, 0.18, 1];
    nt.links.new(rm.outputs[0], re.inputs.get('Strength'));
    const a2 = nt.nodes.new('ShaderNodeAddShader');
    nt.links.new(sh.outputs[0], a2.inputs[0]);
    nt.links.new(re.outputs.get('Emission'), a2.inputs[1]);
    sh = a2;
  }
  if (alpha) {
    const tr = nt.nodes.new('ShaderNodeBsdfTransparent');
    const mix = nt.nodes.new('ShaderNodeMixShader');
    nt.links.new(tex.outputs.get('Alpha'), mix.inputs.get('Fac'));
    nt.links.new(tr.outputs.get('BSDF'), mix.inputs[1]);
    nt.links.new(sh.outputs[0], mix.inputs[2]);
    nt.links.new(mix.outputs[0], out.inputs.get('Surface'));
    trySet(m, 'surface_render_method', 'DITHERED');
    trySet(m, 'use_transparent_shadow', true);
  } else {
    nt.links.new(sh.outputs[0], out.inputs.get('Surface'));
  }
  return m;
}

const DB = 16, DBODY = 10, DH = 8.2;
const bgW = fw(DB) * 1.3, bgH = ((fw(DB) * IH) / IW) * 1.3;
plane('BG', bgW, bgH, DB, paintMat('BG', `${ART}/bg.png`, { alpha: false, emit: 0.9 }));
const body = plane('Body', fw(DBODY), (fw(DBODY) * IH) / IW, DBODY, paintMat('Body', `${ART}/body.png`, { rimFile: `${ART}/rim.png` }));
const hand = plane('Hand', fw(DH), (fw(DH) * IH) / IW, DH, paintMat('Hand', `${ART}/hand.png`));

// ---------- haze ----------
function haze(name, [x0, y0, z0, x1, y1, z1], dMin, dMax) {
  const me = D.meshes.new(name);
  me.from_pydata([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [],
    [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  me.update();
  const ob = D.objects.new(name, me);
  S.collection.objects.link(ob);
  const m = D.materials.new(name);
  m.use_nodes = true;
  const nt = m.node_tree;
  for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const vol = nt.nodes.new('ShaderNodeVolumePrincipled');
  vol.inputs.get('Color').default_value = [1.0, 0.93, 0.86, 1];
  vol.inputs.get('Anisotropy').default_value = 0.6;
  // drifting noise: object coords offset by the keyed 'hazet'
  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const comb = nt.nodes.new('ShaderNodeCombineXYZ');
  const sx = nt.nodes.new('ShaderNodeMath'); sx.operation = 'MULTIPLY'; nt.links.new(attr(nt, 'hazet'), sx.inputs[0]); sx.inputs[1].default_value = 3.0;
  const sz = nt.nodes.new('ShaderNodeMath'); sz.operation = 'MULTIPLY'; nt.links.new(attr(nt, 'hazet'), sz.inputs[0]); sz.inputs[1].default_value = 1.2;
  nt.links.new(sx.outputs[0], comb.inputs.get('X'));
  nt.links.new(sz.outputs[0], comb.inputs.get('Z'));
  const add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD';
  nt.links.new(tc.outputs.get('Object'), add.inputs[0]);
  nt.links.new(comb.outputs.get('Vector'), add.inputs[1]);
  const nz = nt.nodes.new('ShaderNodeTexNoise');
  nz.inputs.get('Scale').default_value = 0.22;
  nz.inputs.get('Detail').default_value = 3;
  nt.links.new(add.outputs.get('Vector'), nz.inputs.get('Vector'));
  const ramp = nt.nodes.new('ShaderNodeMapRange');
  ramp.inputs.get('From Min').default_value = 0.3;
  ramp.inputs.get('From Max').default_value = 0.75;
  ramp.inputs.get('To Min').default_value = dMin;
  ramp.inputs.get('To Max').default_value = dMax;
  nt.links.new(nz.outputs.get('Fac'), ramp.inputs.get('Value'));
  nt.links.new(ramp.outputs.get('Result'), vol.inputs.get('Density'));
  nt.links.new(vol.outputs.get('Volume'), out.inputs.get('Volume'));
  ob.data.materials.append(m);
  ob.visible_shadow = false;
}
haze('HazeBack', [-9, 9.2, -6, 9, 21, 7], 0.002, 0.02);
haze('HazeFront', [-9, 2.0, -6, 9, 8.0, 7], 0.0004, 0.0035);

// ---------- lights ----------
function spot(name, loc, aim, { size = 40, blend = 0.8, color = [1, 0.75, 0.45], radius = 0.2, type = 'SPOT' } = {}) {
  const d = D.lights.new(name, type);
  d.color = color;
  d.shadow_soft_size = radius;
  if (type === 'SPOT') { d.spot_size = rad(size); d.spot_blend = blend; }
  const o = D.objects.new(name, d);
  o.location = loc;
  if (aim) o.rotation_euler = Vector(aim).sub(Vector(loc)).to_track_quat('-Z', 'Y').to_euler();
  S.collection.objects.link(o);
  return o;
}
const head = img2world(1060, 120, DBODY);
const back = spot('BackLight', [1.7, 13.2, 2.9], [head[0] - 1.2, 1.0, head[2] - 1.2], { size: 62, blend: 1.0, color: [1.0, 0.7, 0.4], radius: 0.6 });
const key = spot('KeyLight', [3.4, 2.4, 2.3], img2world(1250, 300, DBODY), { size: 22, blend: 0.9, color: [1.0, 0.78, 0.52], radius: 0.4 });
const muzzle = img2world(680, 470, DH);
const flash = spot('Flash', [muzzle[0], muzzle[1] - 0.6, muzzle[2]], null, { type: 'POINT', color: [1.0, 0.82, 0.55], radius: 0.25 });

function keyLight(o, pairs) { for (const [t, e] of pairs) { o.data.energy = e; o.data.keyframe_insert('energy', { frame: F(t) }); } }
function keyAim(o, pairs) { for (const [t, uv] of pairs) { const p = img2world(uv[0], uv[1], DBODY); o.rotation_euler = Vector(p).sub(Vector(o.location)).to_track_quat('-Z', 'Y').to_euler(); o.keyframe_insert('rotation_euler', { frame: F(t) }); } }

// ---------- dust that lives in the light ----------
function dust(name, n, box, seed, drift) {
  let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const V = [], Fc = [];
  for (let i = 0; i < n; i++) {
    const c = [box[0] + rnd() * (box[3] - box[0]), box[1] + rnd() * (box[4] - box[1]), box[2] + rnd() * (box[5] - box[2])];
    const r = 0.0025 + rnd() * rnd() * 0.009;
    const b = V.length;
    V.push([c[0] + r, c[1], c[2]], [c[0] - r, c[1], c[2]], [c[0], c[1] + r, c[2]], [c[0], c[1] - r, c[2]], [c[0], c[1], c[2] + r], [c[0], c[1], c[2] - r]);
    for (const [a, bb, cc] of [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]) Fc.push([b + a, b + bb, b + cc]);
  }
  const me = D.meshes.new(name);
  me.from_pydata(V, [], Fc);
  me.update();
  const ob = D.objects.new(name, me);
  S.collection.objects.link(ob);
  let m = D.materials.get('Dust');
  if (!m) {
    m = D.materials.new('Dust');
    m.use_nodes = true;
    const nt = m.node_tree;
    for (const nd of Array.from(nt.nodes)) nt.nodes.remove(nd);
    const out = nt.nodes.new('ShaderNodeOutputMaterial');
    const tl = nt.nodes.new('ShaderNodeBsdfTranslucent');
    tl.inputs.get('Color').default_value = [1, 0.85, 0.65, 1];
    const df = nt.nodes.new('ShaderNodeBsdfDiffuse');
    df.inputs.get('Color').default_value = [1, 0.85, 0.65, 1];
    const em = nt.nodes.new('ShaderNodeEmission');
    em.inputs.get('Color').default_value = [1, 0.8, 0.6, 1];
    const es = nt.nodes.new('ShaderNodeMath'); es.operation = 'MULTIPLY'; nt.links.new(attr(nt, 'dust'), es.inputs[0]); es.inputs[1].default_value = 0.35;
    nt.links.new(es.outputs[0], em.inputs.get('Strength'));
    const a1 = nt.nodes.new('ShaderNodeAddShader');
    nt.links.new(tl.outputs.get('BSDF'), a1.inputs[0]);
    nt.links.new(df.outputs.get('BSDF'), a1.inputs[1]);
    const a2 = nt.nodes.new('ShaderNodeAddShader');
    nt.links.new(a1.outputs[0], a2.inputs[0]);
    nt.links.new(em.outputs.get('Emission'), a2.inputs[1]);
    nt.links.new(a2.outputs[0], out.inputs.get('Surface'));
  }
  ob.data.materials.append(m);
  ob.visible_shadow = false;
  ob.location = [0, 0, 0];
  ob.keyframe_insert('location', { frame: 1 });
  ob.location = drift;
  ob.keyframe_insert('location', { frame: F(END_T) });
  return ob;
}
const dustNear = dust('DustNear', 150, [-2.2, 4.0, -1.6, 2.6, 7.6, 1.6], 7, [0.55, 0, 0.75]);
const dustFar = dust('DustFar', 380, [-3.5, 8.6, -2.0, 4.5, 12.5, 2.6], 11, [-0.35, 0, 0.55]);

// ---------- muzzle flash sprite ----------
{
  const m = D.materials.new('FlashSprite');
  m.use_nodes = true;
  const nt = m.node_tree;
  for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = nt.nodes.new('ShaderNodeOutputMaterial');
  const tc = nt.nodes.new('ShaderNodeTexCoord');
  const len = nt.nodes.new('ShaderNodeVectorMath'); len.operation = 'LENGTH';
  nt.links.new(tc.outputs.get('Object'), len.inputs[0]);
  const fall = nt.nodes.new('ShaderNodeMapRange');
  fall.inputs.get('From Min').default_value = 0.0;
  fall.inputs.get('From Max').default_value = 0.42;
  fall.inputs.get('To Min').default_value = 1.0;
  fall.inputs.get('To Max').default_value = 0.0;
  nt.links.new(len.outputs.get('Value'), fall.inputs.get('Value'));
  const pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3.0;
  nt.links.new(fall.outputs.get('Result'), pw.inputs[0]);
  const st = nt.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY';
  nt.links.new(pw.outputs[0], st.inputs[0]);
  nt.links.new(attr(nt, 'flash'), st.inputs[1]);
  const em = nt.nodes.new('ShaderNodeEmission');
  em.inputs.get('Color').default_value = [1.0, 0.85, 0.6, 1];
  const es = nt.nodes.new('ShaderNodeMath'); es.operation = 'MULTIPLY'; es.inputs[1].default_value = 5.0;
  nt.links.new(st.outputs[0], es.inputs[0]);
  nt.links.new(es.outputs[0], em.inputs.get('Strength'));
  const tr = nt.nodes.new('ShaderNodeBsdfTransparent');
  const ad = nt.nodes.new('ShaderNodeAddShader');
  nt.links.new(tr.outputs.get('BSDF'), ad.inputs[0]);
  nt.links.new(em.outputs.get('Emission'), ad.inputs[1]);
  nt.links.new(ad.outputs[0], out.inputs.get('Surface'));
  trySet(m, 'surface_render_method', 'BLENDED');
  const sp = plane('FlashSprite', 1.0, 1.0, muzzle[1] - 0.35, m, { x: muzzle[0], z: muzzle[2] });
  sp.visible_shadow = false;
}

// ---------- cameras, one per shot, eased moves; cuts on bar lines ----------
function cam(name, keys, { shake = [] } = {}) {
  const rig = D.objects.new(`${name}_rig`, null);
  S.collection.objects.link(rig);
  const cd = D.cameras.new(name);
  cd.sensor_fit = 'HORIZONTAL';
  cd.sensor_width = SENSOR;
  cd.clip_end = 80;
  cd.dof.use_dof = true;
  cd.dof.aperture_fstop = params.fstop ?? 2.4;
  const c = D.objects.new(name, cd);
  c.parent = rig;
  S.collection.objects.link(c);
  for (const k of keys) {
    const tgt = Vector(img2world(k.uv[0], k.uv[1], DBODY));
    const loc = Vector(k.off ?? [0, 0, 0]);
    c.location = loc.toArray();
    c.rotation_euler = tgt.sub(loc).to_track_quat('-Z', 'Y').to_euler();
    cd.lens = 5 * tgt.sub(loc).length * k.zoom;
    cd.dof.focus_distance = tgt.sub(loc).length;
    cd.keyframe_insert('dof.focus_distance', { frame: F(k.t) });
    c.keyframe_insert('location', { frame: F(k.t) });
    c.keyframe_insert('rotation_euler', { frame: F(k.t) });
    cd.keyframe_insert('lens', { frame: F(k.t) });
  }
  // shake: a damped wobble on the rig after each hit
  for (const [t0, amp] of shake) {
    rig.location = [0, 0, 0];
    rig.rotation_euler = [0, 0, 0];
    rig.keyframe_insert('location', { frame: F(t0) - 1 });
    rig.keyframe_insert('rotation_euler', { frame: F(t0) - 1 });
    for (let i = 0; i <= 20; i++) {
      const tt = i / FPS, d = Math.exp(-tt * 7);
      rig.location = [amp * d * Math.sin(tt * 34 + 0.3), 0, amp * 0.8 * d * Math.sin(tt * 27 + 1.9)];
      rig.rotation_euler = [rad(amp * 6 * d * Math.sin(tt * 30 + 0.7)), 0, rad(amp * 5 * d * Math.sin(tt * 23 + 2.1))];
      rig.keyframe_insert('location', { frame: F(t0) + i });
      rig.keyframe_insert('rotation_euler', { frame: F(t0) + i });
    }
  }
  return c;
}

const BAR = [0.634, 2.375, 4.07, 5.76, 7.48, 9.15, 10.8, 12.48, 14.15, 15.8, 17.47, 19.14, 20.81, 22.48, 24.16, 25.83, 27.5, 29.17, 30.84];
const SHOTS = [
  ['S1_emerge', 0.0, cam('S1_emerge', [{ t: 0.0, uv: [1000, 300], zoom: 1.42, off: [0.18, -0.4, 0.05] }, { t: 7.48, uv: [1015, 295], zoom: 1.6, off: [0.02, 0.5, 0.0] }])],
  ['S2_gun', 7.48, cam('S2_gun', [{ t: 7.48, uv: [740, 540], zoom: 1.45, off: [-0.35, 0.0, 0.02] }, { t: 10.8, uv: [780, 530], zoom: 1.56, off: [0.35, 0.3, -0.02] }])],
  ['S3_eye', 10.8, cam('S3_eye', [{ t: 10.8, uv: [1060, 300], zoom: 1.72, off: [0.12, 0.0, 0.06] }, { t: 14.15, uv: [1052, 305], zoom: 1.86, off: [-0.02, 0.6, 0.0] }])],
  ['S4_reveal', 14.15, cam('S4_reveal', [{ t: 14.15, uv: [1010, 320], zoom: 1.62, off: [0.0, 1.0, 0.0] }, { t: 20.75, uv: [895, 400], zoom: 1.03, off: [0.28, -0.3, 0.06] }])],
  ['S5_drop', 20.81, cam('S5_drop', [{ t: 20.81, uv: [890, 400], zoom: 1.04, off: [0.0, 0.0, 0.0] }, { t: 24.16, uv: [985, 340], zoom: 1.2, off: [0.05, 0.6, 0.02] }], { shake: [[20.81, 0.03]] })],
  ['S6_slide', 24.16, cam('S6_slide', [{ t: 24.16, uv: [960, 380], zoom: 1.3, off: [0.5, 0.2, 0.04] }, { t: 27.5, uv: [940, 390], zoom: 1.3, off: [-0.5, 0.2, -0.02] }], { shake: [[24.16, 0.015], [25.83, 0.015]] })],
  ['S7_eyes', 27.5, cam('S7_eyes', [{ t: 27.5, uv: [990, 340], zoom: 1.15, off: [0.0, 0.0, 0.0] }, { t: 30.84, uv: [1052, 302], zoom: 1.8, off: [0.0, 1.2, 0.0] }], { shake: [[27.5, 0.015], [29.17, 0.02]] })],
];
for (const [name, t, c] of SHOTS) { const mk = S.timeline_markers.new(name, { frame: F(t) }); mk.camera = c; }
S.camera = SHOTS[0][2];

// ---------- light and exposure score ----------
const pulse = (t, a, base) => [[t - 0.04, base], [t + 0.03, a], [t + 0.55, base]];
keyProp('expo', [[0, 0], [1.2, 0], [5.8, 1.0], [20.75, 1.0], [20.84, 1.25], [21.3, 1.0], [30.8, 1.0], [30.84, 1.6], [30.95, 0.0], [END_T, 0.0]]);
keyProp('rim', [[0, 0], [3.5, 0], [7.0, 0.25], [14.15, 0.3], [20.7, 0.45], ...pulse(20.81, 0.7, 0.4).slice(1), ...pulse(22.48, 0.6, 0.4), ...pulse(24.16, 0.6, 0.4), ...pulse(25.83, 0.6, 0.4), ...pulse(27.5, 0.62, 0.4), ...pulse(29.17, 0.65, 0.42), [30.84, 0.5], [30.95, 0]]);
keyProp('flash', [[20.77, 0], [20.81, 1.0], [20.9, 0.35], [21.1, 0], [30.8, 0], [30.84, 1.0], [30.95, 0.0]]);
keyProp('hazet', [[0, 0], [END_T, 1.0]]);
keyProp('dust', [[0, 0.2], [20.8, 0.5], [END_T, 0.5]]);
keyLight(back, [[0, 0], [1.0, 0], [6.0, 900], [14.15, 1300], [20.7, 2000], [20.81, 3600], [21.6, 2200], ...pulse(22.48, 3200, 2200), ...pulse(24.16, 3200, 2200), ...pulse(25.83, 3200, 2200), ...pulse(27.5, 3400, 2300), ...pulse(29.17, 3600, 2400), [30.84, 2600], [30.95, 0]]);
keyLight(key, [[0, 0], [0.4, 0], [2.6, 260], [7.48, 160], [10.8, 140], [14.15, 120], [20.81, 200], [30.84, 160], [30.95, 0]]);
keyAim(key, [[0, [1450, 260]], [3.4, [1080, 300]], [7.48, [980, 340]], [10.8, [880, 480]], [14.15, [1060, 300]], [20.81, [1000, 330]], [27.5, [960, 360]], [30.84, [1050, 300]]]);
keyLight(flash, [[20.77, 0], [20.81, 260], [20.95, 60], [21.15, 0], [30.8, 0], [30.84, 300], [30.95, 0]]);

// linear motion for drift curves, eased everywhere else
for (const ob of [dustNear, dustFar]) {
  const act = ob.animation_data.action;
  const cb = act.layers.get(0).strips.get(0).channelbag(act.slots.get(0));
  for (const fc of Array.from(cb.fcurves)) for (const kp of Array.from(fc.keyframe_points)) kp.interpolation = 'LINEAR';
}
{
  const act = S.animation_data.action;
  const cb = act.layers.get(0).strips.get(0).channelbag(act.slots.get(0));
  for (const fc of Array.from(cb.fcurves)) if (fc.data_path === '["hazet"]') for (const kp of Array.from(fc.keyframe_points)) kp.interpolation = 'LINEAR';
}

await ba.session.save({ path: `${PRJ}/src/hero.blend` });
return { report, frames: [S.frame_start, S.frame_end], markers: S.timeline_markers.length, objects: S.objects.length };
