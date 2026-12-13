// Stage 4: the rig. Eye bones, facial shape keys with drivers, expression dials, IK controls and the pistol.
//   bash src/tools/bar.sh nj3d ch4_rig.js '{"src":"/abs/src/ck/char3_4.blend","save":"/abs/src/char3.blend"}'
// Everything is driven from custom properties on the Armature object (listed in arm['rig_props']).
import { ss, lerp, rad, pl, rotAbout } from './ch_util.js';
import { lidMove } from './ch_face.js';
import { paint, boneBox, SHEET } from './c3d.js';
await ba.session.open({path: params.src});
const S = C.scene, arm = D.objects.get('Armature'), body = D.objects.get('Body'), eyesOb = D.objects.get('Eyes');
const FL = JSON.parse(fs.read('ck/face_lm.json')), LM = JSON.parse(fs.read('ck/landmarks.json')), rep = {};
const me = body.data, nv = me.vertices.length, base = new Float32Array(nv * 3); me.vertices.foreach_get('co', base);
const g2 = (d, s) => Math.exp(-((d / s) ** 2)), copy = () => new Float32Array(base);

// ---------- 0. forehead: iron out the faint vertical crease above each brow. Toon shading turns a 3% dip in light into a dark
// island wherever the shadow line crosses it. Taubin smoothing (a smoothing step, then a slightly larger inflating step) along
// the normals removes ripples a couple of edges wide and leaves the forehead's own curve. Done before the shape keys, so they inherit it.
{ const ne = me.edges.length, ev = new Int32Array(ne * 2); me.edges.foreach_get('vertices', ev);
  const nb = Array.from({length: nv}, () => []); for (let e = 0; e < ne; e++) { nb[ev[e * 2]].push(ev[e * 2 + 1]); nb[ev[e * 2 + 1]].push(ev[e * 2]); }
  const nr = new Float32Array(nv * 3); me.vertices.foreach_get('normal', nr);
  const w = new Float32Array(nv), reg = [];
  for (let i = 0; i < nv; i++) { const x = Math.abs(base[i * 3]), y = base[i * 3 + 1], z = base[i * 3 + 2]; if (y > -0.015 || !nb[i].length) continue;
    w[i] = ss(1.704, 1.716, z) * (1 - ss(1.772, 1.79, z)) * (1 - ss(0.05, 0.066, x)); if (w[i] > 0) reg.push(i); }
  const lap = i => { const n = nb[i]; let ax = 0, ay = 0, az = 0; for (const j of n) { ax += base[j * 3]; ay += base[j * 3 + 1]; az += base[j * 3 + 2]; }
    return (ax / n.length - base[i * 3]) * nr[i * 3] + (ay / n.length - base[i * 3 + 1]) * nr[i * 3 + 1] + (az / n.length - base[i * 3 + 2]) * nr[i * 3 + 2]; };
  const orig = reg.map(i => [base[i * 3], base[i * 3 + 1], base[i * 3 + 2]]);
  const step = k => { const mv = reg.map(i => k * w[i] * lap(i)); reg.forEach((i, q) => { for (let c = 0; c < 3; c++) base[i * 3 + c] += mv[q] * nr[i * 3 + c]; }); };
  for (let it = 0; it < (params.relax ?? 10); it++) { step(0.5); step(-0.53); }
  let mx = 0; reg.forEach((i, q) => { mx = Math.max(mx, Math.hypot(base[i * 3] - orig[q][0], base[i * 3 + 1] - orig[q][1], base[i * 3 + 2] - orig[q][2])); });
  me.vertices.foreach_set('co', base); me.update(); rep.forehead = {verts: reg.length, maxMoveMm: +(mx * 1000).toFixed(2)}; }

// ---------- 1. eye bones: each eyeball turns about its own centre. The bones point straight ahead (-Y), which gives them clean
// axes (local Z = up, local X = the head's right); the neutral gaze (a little down and outward) is a constant in the drivers.
const EYAW = rad(params.eyeYaw ?? -1.5), EPIT = rad(params.eyePitch ?? -6);      // neutral gaze: a touch converged and down
for (const o of S.objects) o.select_set(false); C.view_layer.objects.active = arm; arm.select_set(true);
bpy.ops.object.mode_set({mode: 'EDIT'});
{ const EB = arm.data.edit_bones, hd = EB.get('Head');
  for (const sg of [1, -1]) { const e = EB.new(sg > 0 ? 'eye_l' : 'eye_r'), c = [sg * FL.eye[0], FL.eye[1], FL.eye[2]];
    e.head = c; e.tail = [c[0], c[1] - 0.03, c[2]]; e.roll = 0; e.parent = hd; e.use_connect = false; e.use_deform = true; } }
bpy.ops.object.mode_set({mode: 'OBJECT'});
{ const old = eyesOb.vertex_groups.get('Head'); if (old) eyesOb.vertex_groups.remove(old);
  const h = eyesOb.data.vertices.length >> 1, idx = a => Int32Array.from({length: h}, (_, i) => a + i);
  await ba.bulk.vertex_groups({object: eyesOb.name, groups: [{name: 'eye_l', indices: idx(0), weights: 1.0}, {name: 'eye_r', indices: idx(h), weights: 1.0}]}); }

// ---------- 2. shape keys on the body ----------
const KEYS = {}, E = FL.eye, ER = FL.eyeR, T1 = FL.T1, CX = 0.0215, CZ = 1.6214;
for (const sg of [1, -1]) { const sx = sg > 0 ? '_L' : '_R';
  // lids: the upper lid turns about the eye's axis down to the lower margin (blink); the lower lid rises (squint); both draw back (wide)
  { const co = copy(); lidMove(co, nv, E, ER, T1, sg, 1.1, 0.15); KEYS['Blink' + sx] = co; }      // the upper lid ends a little past the lower one, so no gap shows
  { const co = copy(); lidMove(co, nv, E, ER, T1, sg, 0.10, 0.45);
    for (let i = 0; i < nv; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; if (y > -0.03) continue; const w = g2(Math.hypot(x - sg * 0.036, z - 1.666), 0.013) * ss(-0.03, -0.05, y); if (w > 0.002) { co[i * 3 + 2] += 0.0016 * w; co[i * 3 + 1] -= 0.0006 * w; } }
    KEYS['Squint' + sx] = co; }
  { const co = copy(); lidMove(co, nv, E, ER, T1, sg, -0.45, -0.2); KEYS['Wide' + sx] = co; }
  // brows: fields around the brow ridge; the painted brow rides on the skin, so it moves with them
  for (const kind of ['Down', 'In', 'Up']) { const co = copy();
    for (let i = 0; i < nv; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; if (y > -0.03 || z < 1.672 || z > 1.765) continue;
      const a = Math.abs(x), side = ss(-0.006, 0.006, sg * x); if (side <= 0) continue;
      const zB = 1.6955 + 0.0035 * ss(0.010, 0.045, a), dz = z - zB, fm = ss(-0.035, -0.055, y) * (1 - ss(0.06, 0.076, a)) * side, inner = 1 - ss(0.012, 0.038, a), outer = ss(0.022, 0.05, a);
      if (kind === 'Down') co[i * 3 + 2] -= 0.003 * (dz >= 0 ? g2(dz, 0.016) : g2(dz, 0.0065)) * fm * (0.75 + 0.25 * inner);
      else if (kind === 'In') { const f = (dz >= 0 ? g2(dz, 0.014) : g2(dz, 0.0065)) * fm * inner; co[i * 3] -= sg * 0.0026 * f * ss(0.003, 0.012, a); co[i * 3 + 2] -= 0.0022 * f; co[i * 3 + 1] -= 0.0008 * f; }
      else co[i * 3 + 2] += 0.0055 * (dz >= 0 ? g2(dz, 0.02) : g2(dz, 0.008)) * fm * (0.55 + 0.45 * outer); }
    KEYS['Brow' + kind + sx] = co; }
  // mouth corners: up, out and back with a little cheek (smile), or down (frown). Distance is taken in the front view, so the inside of the mouth follows.
  for (const kind of ['Smile', 'Frown']) { const co = copy();
    for (let i = 0; i < nv; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2]; if (y > -0.03 || z < 1.585 || z > 1.68) continue;
      const side = ss(-0.004, 0.010, sg * x); if (side <= 0) continue;
      const w = g2(Math.hypot(x - sg * CX, z - CZ), 0.015) * side * ss(-0.03, -0.045, y), w2 = g2(Math.hypot(x - sg * 0.038, z - 1.648), 0.017) * ss(-0.03, -0.05, y) * side;
      if (kind === 'Smile') { co[i * 3] += sg * (0.0030 * w + 0.0008 * w2); co[i * 3 + 1] += 0.0018 * w - 0.0012 * w2; co[i * 3 + 2] += 0.0042 * w + 0.0022 * w2; }
      else { co[i * 3] += sg * 0.0006 * w; co[i * 3 + 1] += 0.0005 * w; co[i * 3 + 2] -= 0.0034 * w; } }
    KEYS[kind + sx] = co; }
}
// lips pressed: thinner (squeezed toward the slit), drawn back, mouth a little narrower
{ const co = copy();
  for (let i = 0; i < nv; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], a = Math.abs(x); if (y > -0.045 || a > 0.03 || z < 1.605 || z > 1.636) continue;
    const zs = 1.6201 + 0.0013 * ss(0, 0.005, a), dz = z - zs, fa = 1 - ss(0.017, 0.026, a);
    co[i * 3 + 2] -= 0.3 * dz * fa * g2(dz, 0.008); co[i * 3 + 1] += 0.0012 * fa * g2(dz, 0.006) * ss(-0.045, -0.06, y); co[i * 3] -= Math.sign(x) * 0.0012 * g2(Math.hypot(a - CX, z - CZ), 0.009); }
  KEYS.MouthTight = co; }
// jaw: which vertices belong to the lower jaw. The lips are two separate edges that only touch, so inside the mouth box the clear
// cases are labelled by height and the lip edges take the label of their mesh neighbours. Outside it, a soft boundary from the mouth corner to the ear.
const ne = me.edges.length, ev = new Int32Array(ne * 2); me.edges.foreach_get('vertices', ev);
const nb = Array.from({length: nv}, () => []); for (let e = 0; e < ne; e++) { nb[ev[e * 2]].push(ev[e * 2 + 1]); nb[ev[e * 2 + 1]].push(ev[e * 2]); }
const MY = [[0, -0.0800], [0.005, -0.0785], [0.0075, -0.0770], [0.011, -0.0758], [0.0153, -0.0723], [0.0197, -0.0687], [0.0215, -0.0674], [0.03, -0.062]];   // depth of the lip edge by |x|
const inBox = i => Math.abs(base[i * 3]) <= 0.0219 && base[i * 3 + 2] > 1.6125 && base[i * 3 + 2] < 1.6245 && base[i * 3 + 1] < -0.058;
const lab = new Int8Array(nv);      // 1 = upper, 2 = lower
for (let i = 0; i < nv; i++) { if (!inBox(i)) continue; const y = base[i * 3 + 1], z = base[i * 3 + 2]; if (y > -0.0625) lab[i] = z > 1.6217 ? 1 : 2; else if (z >= 1.6222) lab[i] = 1; else if (z <= 1.6192) lab[i] = 2; }
for (let pass = 0; pass < 4; pass++) for (let i = 0; i < nv; i++) { if (!inBox(i) || lab[i]) continue; let u = 0, l = 0; for (const j of nb[i]) { if (lab[j] === 1) u++; else if (lab[j] === 2) l++; } if (u !== l) lab[i] = u > l ? 1 : 2; }
{ const co = copy(), piv = [0, 0.004, 1.668], TH = rad(params.jawDeg ?? 9); let nL = 0, nU = 0, n0 = 0;
  for (let i = 0; i < nv; i++) { const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2], a = Math.abs(x); if (z > 1.67 || z < 1.545 || y > 0.03) continue;
    let w;
    if (inBox(i) && lab[i]) { const cb = ss(0.013, 0.0215, a); w = lab[i] === 2 ? lerp(1, 0.5, cb) : lerp(0, 0.5, cb); if (lab[i] === 2) nL++; else nU++; }
    else { if (inBox(i)) n0++; const zb = lerp(1.6214, 1.650, ss(-0.066, 0.0, y)), hw = 0.008 * ss(0.018, 0.035, a); w = hw < 1e-5 ? (z < zb ? 1 : 0) : ss(zb + hw * 1.25, zb - hw * 0.75, z); }
    const k = ss(1.575, 1.60, z); w *= (1 - ss(lerp(-0.05, -0.02, k), lerp(-0.012, 0.02, k), y)) * ss(1.548, 1.566, z);      // fades under the chin toward the neck, and at the jaw angle toward the ear
    if (w < 0.001) continue; const p = rotAbout([x, y, z], piv, [1, 0, 0], w * TH); co[i * 3] = p[0]; co[i * 3 + 1] = p[1]; co[i * 3 + 2] = p[2]; }
  KEYS.JawOpen = co; rep.jaw = {lower: nL, upper: nU, unlabelled: n0}; }
// the inside of the mouth gets its own dark paint, so an open jaw shows a dark gap, not skin
{ const mouthM = paint('P_Mouth', {cols: ['#0b0505', '#1c0b0b', '#34130f'], stops: [0.5, 1.0], brush: 0.05, stroke: 0.08, hatch: 0.04, soft: 0.2, coord: 'Generated'}); me.materials.append(mouthM);
  const pocket = new Uint8Array(nv); for (let i = 0; i < nv; i++) { if (inBox(i) && base[i * 3 + 2] > 1.617 && base[i * 3 + 1] > pl(MY, Math.abs(base[i * 3]))[0] + 0.0018) pocket[i] = 1; }
  const np = me.polygons.length, ls = new Int32Array(np), lt = new Int32Array(np), lv = new Int32Array(me.loops.length), mi = new Int32Array(np); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt); me.loops.foreach_get('vertex_index', lv);
  let n = 0; for (let p = 0; p < np; p++) { let c = 0; for (let k = 0; k < lt[p]; k++) c += pocket[lv[ls[p] + k]]; if (c >= 2) { mi[p] = 1; n++; } }
  me.polygons.foreach_set('material_index', mi); rep.mouthFaces = n; }
body.shape_key_add({name: 'Basis'}); rep.keys = {};
for (const name of Object.keys(KEYS)) { const kb = body.shape_key_add({name}), co = KEYS[name]; kb.data.foreach_set('co', co); kb.value = 0;
  let n = 0, mx = 0; for (let i = 0; i < nv; i++) { const d = Math.hypot(co[i * 3] - base[i * 3], co[i * 3 + 1] - base[i * 3 + 1], co[i * 3 + 2] - base[i * 3 + 2]); if (d > 1e-4) n++; if (d > mx) mx = d; } rep.keys[name] = [n, +(mx * 1000).toFixed(1)]; }

// ---------- 3. controls: custom properties on the armature object, read by drivers ----------
const PROPS = ['expr_focused', 'expr_angry', 'expr_suspicious', 'expr_smile', 'blink', 'blink_l', 'blink_r', 'squint', 'eyes_wide', 'brow_l', 'brow_r', 'brow_pinch', 'smile_l', 'smile_r', 'frown', 'mouth_tight', 'jaw_open', 'look_h', 'look_v', 'eye_track', 'ik_hand_l', 'ik_hand_r', 'ik_foot_l', 'ik_foot_r'];
for (const p of PROPS) { arm[p] = 0.5; arm[p] = 0; }      // made as floats, then zeroed
arm['rig_props'] = PROPS.join(',');
const dadd = (id, path, idx = null) => { if (idx === null) return id.driver_add(path); try { return id.driver_add(path, idx); } catch (e) { return id.driver_add(path, {index: idx}); } };
// a driver that adds up properties: terms = {prop: factor}. Shape-key values and influences are clamped to 0..1 by Blender itself.
function drive(fc, terms, c0 = 0) { const d = fc.driver; d.type = 'SCRIPTED'; let ex = c0 ? String(c0) : '';      // only + - * of variables and numbers: Blender evaluates it without Python
  Object.keys(terms).forEach((p, i) => { const v = d.variables.new(); v.name = 'v' + i; v.type = 'SINGLE_PROP'; const t = v.targets[0]; t.id = arm; t.data_path = `["${p}"]`; const c = terms[p];
    ex += (c < 0 ? (ex ? '-' : '0-') : (ex ? '+' : '')) + (Math.abs(c) === 1 ? 'v' + i : `v${i}*${Math.abs(c)}`); });
  d.expression = ex; return fc; }
const KB = body.data.shape_keys.key_blocks, dk = (name, terms) => drive(dadd(KB.get(name), 'value'), terms);
// the sheet's expressions: suspicious raises the character's right brow and narrows the left eye; the smile lifts the left corner
dk('Blink_L', {blink: 1, blink_l: 1, expr_focused: 0.12, expr_angry: 0.2, expr_suspicious: 0.22, expr_smile: 0.06});
dk('Blink_R', {blink: 1, blink_r: 1, expr_focused: 0.12, expr_angry: 0.2, expr_suspicious: 0.08, expr_smile: 0.06});
for (const s of ['_L', '_R']) { dk('Squint' + s, {squint: 1, expr_focused: 0.35, expr_angry: 0.5, expr_suspicious: 0.3, expr_smile: 0.45}); dk('Wide' + s, {eyes_wide: 1});
  dk('BrowIn' + s, {brow_pinch: 1, expr_focused: 0.6, expr_angry: 1, expr_suspicious: 0.25}); dk('Frown' + s, {frown: 1, expr_angry: 0.5, expr_suspicious: 0.2}); }
dk('BrowDown_L', {brow_l: -1, expr_focused: 0.55, expr_angry: 0.8, expr_suspicious: 0.6, expr_smile: 0.1});
dk('BrowDown_R', {brow_r: -1, expr_focused: 0.55, expr_angry: 0.8, expr_smile: 0.1});
dk('BrowUp_L', {brow_l: 1}); dk('BrowUp_R', {brow_r: 1, expr_suspicious: 1});
dk('Smile_L', {smile_l: 1, expr_smile: 1}); dk('Smile_R', {smile_r: 1, expr_smile: 0.35});
dk('MouthTight', {mouth_tight: 1, expr_focused: 0.3, expr_angry: 0.8, expr_suspicious: 0.35}); dk('JawOpen', {jaw_open: 1});

// ---------- 4. gaze: look_h / look_v turn both eye bones; eye_track = 1 makes them follow the CTL_look empty instead ----------
const mkEmpty = (name, loc, size = 0.04) => { const e = D.objects.new(name, null); S.collection.objects.link(e); e.parent = arm; e.empty_display_type = 'CUBE'; e.empty_display_size = size; e.location = loc; return e; };
const lookT = mkEmpty('CTL_look', [0, FL.eye[1] - 0.8, FL.eye[2]], 0.03);
for (const s of ['l', 'r']) { const pb = arm.pose.bones.get('eye_' + s), M = arm.data.bones.get('eye_' + s).matrix_local.to_3x3(); pb.rotation_mode = 'XYZ';
  const ps = M[0][0] < 0 ? 1 : -1, ys = M[2][2] > 0 ? 1 : -1, YAW = rad(30), PIT = rad(20);      // signs: look_h > 0 = to the character's left, look_v > 0 = up
  drive(dadd(arm, `pose.bones["eye_${s}"].rotation_euler`, 2), {look_h: +(ys * YAW).toFixed(4), expr_suspicious: +(ys * YAW * 0.75).toFixed(4)}, +(ys * EYAW * (s === 'l' ? 1 : -1)).toFixed(4));
  drive(dadd(arm, `pose.bones["eye_${s}"].rotation_euler`, 0), {look_v: +(ps * PIT).toFixed(4)}, +(ps * EPIT).toFixed(4));
  const dt = pb.constraints.new('DAMPED_TRACK'); dt.name = 'CtlLook'; dt.target = lookT; dt.track_axis = 'TRACK_Y'; dt.influence = 0;
  drive(dadd(arm, `pose.bones["eye_${s}"].constraints["CtlLook"].influence`), {eye_track: 1}); }

// ---------- 5. IK for arms and legs: targets at the wrists and ankles; ik_* = 0 keeps the FK animation, 1 follows the target ----------
for (const s of ['l', 'r']) for (const [end, mid, prop] of [['hand_' + s, 'lowerarm_' + s, 'ik_hand_' + s], ['foot_' + s, 'calf_' + s, 'ik_foot_' + s]]) {
  const b = arm.data.bones.get(end), t = mkEmpty('CTL_' + end, [...b.head_local]); t.rotation_mode = 'QUATERNION'; t.rotation_quaternion = b.matrix_local.to_quaternion();
  const ik = arm.pose.bones.get(mid).constraints.new('IK'); ik.name = 'CtlIK'; ik.target = t; ik.chain_count = 2; ik.influence = 0;
  const cr = arm.pose.bones.get(end).constraints.new('COPY_ROTATION'); cr.name = 'CtlRot'; cr.target = t; cr.influence = 0;
  drive(dadd(arm, `pose.bones["${mid}"].constraints["CtlIK"].influence`), {[prop]: 1}); drive(dadd(arm, `pose.bones["${end}"].constraints["CtlRot"].influence`), {[prop]: 1}); }

// ---------- 6. the pistol, carried by the right hand (hidden on model-sheet stills) ----------
{ const g = params.gun ?? {x: -0.7755, y: 0.0329, z: 1.4351}, gunM = paint('P_Gun', {...SHEET.gun, coord: 'Generated', brushScale: 6});
  const steel = paint('P_GunSteel', {cols: ['#07070a', '#1a1a20', '#3b3b45', '#8a8a96'], stops: [0.05, 0.4, 1.1], coord: 'Generated', brushScale: 6});
  // Parts in the pistol's own frame: f along the barrel, u up, w to its right. In the T-pose that is -X, -Y, +Z of the armature,
  // so the grip lies across the palm and the slide runs out along the forefinger.
  const part = (name, f, u, w, hf, hu, hw, mat, rz = 0) => boneBox('Gun_' + name, arm, 'hand_r', [g.x - f, g.y - u, g.z + w], [hf, hu, hw], mat, rz);
  part('Slide', 0.055, 0.0075, 0, 0.095, 0.0085, 0.0125, steel);                 // two-tone: steel slide over a dark frame
  part('Frame', 0.043, -0.0085, 0, 0.083, 0.0075, 0.0115, gunM);
  part('Muzzle', 0.153, 0.0075, 0, 0.003, 0.0045, 0.0045, gunM);
  part('SightF', 0.142, 0.0185, 0, 0.004, 0.0025, 0.002, gunM);
  part('SightR', -0.028, 0.0185, 0, 0.006, 0.0025, 0.0075, gunM);
  for (let i = 0; i < 5; i++) part('Serr' + i, -0.031 + i * 0.0075, 0.0075, 0, 0.0017, 0.0068, 0.0131, gunM);      // cocking serrations
  part('Port', 0.062, 0.0105, 0.0122, 0.022, 0.0042, 0.0007, gunM);              // ejection port, right side
  part('GuardB', 0.036, -0.044, 0, 0.026, 0.002, 0.005, gunM);
  part('GuardF', 0.0605, -0.030, 0, 0.0025, 0.014, 0.005, gunM);
  part('Trigger', 0.030, -0.027, 0, 0.002, 0.010, 0.003, steel, 0.2);
  part('Grip', -0.012, -0.058, 0, 0.021, 0.050, 0.0128, gunM, -0.2);             // raked back 11 degrees
  part('MagBase', -0.0227, -0.1099, 0, 0.0235, 0.003, 0.0135, steel, -0.2);
  part('Tail', -0.043, 0.001, 0, 0.005, 0.008, 0.0065, gunM);
  arm['gun_tip'] = [g.x - 0.157, g.y - 0.0075, g.z]; arm['eyes_rest'] = LM.eyesRest; }

// ---------- self-test: do the drivers answer? (read from the evaluated copies, then put everything back) ----------
{ const read = () => { C.view_layer.update(); const r = {};
    try { const dg = C.evaluated_depsgraph_get(), ke = body.data.shape_keys.evaluated_get(dg), ae = arm.evaluated_get(dg); r.blinkL = +ke.key_blocks.get('Blink_L').value.toFixed(3);
      const m = ae.pose.bones.get('eye_l').matrix; r.eyeFwd = [m[0][1], m[1][1], m[2][1]].map(v => +v.toFixed(3)); r.ik = +ae.pose.bones.get('lowerarm_l').constraints.get('CtlIK').influence.toFixed(2); } catch (e) { r.err = String(e.message).slice(0, 160); }
    return r; };
  rep.rest = read(); arm['brow_l'] = -1; S.frame_set(S.frame_current); C.view_layer.update(); try { rep.browDownL = +body.data.shape_keys.evaluated_get(C.evaluated_depsgraph_get()).key_blocks.get('BrowDown_L').value.toFixed(2); } catch (e) {} arm['brow_l'] = 0;
  arm['look_h'] = 1; S.frame_set(S.frame_current); rep.lookH = read().eyeFwd; arm['look_h'] = 0; arm['look_v'] = 1; S.frame_set(S.frame_current); rep.lookV = read().eyeFwd;
  arm['blink'] = 1; arm['look_h'] = 1; arm['look_v'] = 1; arm['ik_hand_l'] = 1; try { arm.update_tag(); } catch (e) { rep.tagErr = String(e.message).slice(0, 80); } S.frame_set(S.frame_current); rep.on = read();
  arm['blink'] = 0; arm['look_h'] = 0; arm['look_v'] = 0; arm['ik_hand_l'] = 0; try { arm.update_tag(); } catch (e) {} S.frame_set(S.frame_current); rep.off = read(); }
await ba.session.save({path: params.save});
rep.bones = arm.data.bones.length; rep.drivers = [body.data.shape_keys.animation_data.drivers.length, arm.animation_data.drivers.length];
return rep;
