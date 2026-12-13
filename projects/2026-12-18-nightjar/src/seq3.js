// Nightjar 3D sequence, model-sheet character: eight shots cut to the theme's bars (0 - 25.83 s), built on src/char3.blend.
// Same shot list, cameras and body motion as seq.js; the new rig adds the face (expressions, blinks, gaze) and a closed grip.
//   bash src/tools/bar.sh nj3d seq3.js '{"char":"/abs/src/char3.blend","save":"/abs/src/seq3.blend"}'
import { paint, PAL } from './c3d.js';
await ba.session.open({path: params.char});
const S = C.scene, FPS = 30, F = (t) => Math.round(t * FPS) + 1;
const T = [0, 4.07, 7.48, 10.80, 14.15, 17.47, 20.81, 24.16, 25.83];
const FS = T.map(F), END = FS[8] - 1;                 // shot i runs FS[i] .. FS[i+1]-1
const rad = (d) => d * Math.PI / 180, lerp = (a, b, u) => a + (b - a) * u, ease = (u) => u * u * (3 - 2 * u);
const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
const rep = {};
const trySet = (o, k, v) => { try { o[k] = v; } catch (e) { rep['set_' + k] = String(e).slice(0, 80); } };

// ---------- render settings ----------
S.render.engine = 'BLENDER_EEVEE'; S.frame_start = 1; S.frame_end = END;
S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None';
S.eevee.taa_render_samples = 32;
trySet(S.render, 'use_motion_blur', false); trySet(S.render, 'motion_blur_shutter', 0.35); trySet(S.render, 'motion_blur_position', 'START');
trySet(S.eevee, 'volumetric_start', 0.3); trySet(S.eevee, 'volumetric_end', 30); trySet(S.eevee, 'volumetric_tile_size', '8');
trySet(S.eevee, 'volumetric_samples', 64); trySet(S.eevee, 'use_volumetric_shadows', true); trySet(S.eevee, 'volumetric_shadow_samples', 12);
let world = S.world; if (!world) { world = D.worlds.new('World'); S.world = world; } world.use_nodes = true;
world.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0, 0, 0, 1];

// ---------- keyframes: collect points, write F-curves once ----------
const curves = new Map();
function pt(id, path, idx, f, v, interp = 'LINEAR') { const k = id.name + '|' + id.id_type + '|' + path + '|' + idx; if (!curves.has(k)) curves.set(k, {id, path, idx, pts: []}); curves.get(k).pts.push([f, v, interp]); }
// value moves v0 -> v1 over [fs, fe) then holds (a cut never smears: the next value starts on its own frame)
function seg(id, path, idx, fs, fe, v0, v1, mode = 'LINEAR') { pt(id, path, idx, fs, v0, mode); pt(id, path, idx, fe - 0.5, v0 + (v1 - v0) * (fe - 0.5 - fs) / (fe - fs), 'CONSTANT'); }
function hold(id, path, idx, f, v) { pt(id, path, idx, f, v, 'CONSTANT'); }
function flush() {
  for (const c of curves.values()) {
    const id = c.id; if (!id.animation_data) id.animation_data_create();
    if (!id.animation_data.action) id.animation_data.action = D.actions.new('A_' + id.name);
    const fc = id.animation_data.action.fcurve_ensure_for_datablock(id, c.path, {index: c.idx});
    c.pts.sort((a, b) => a[0] - b[0]); fc.keyframe_points.add(c.pts.length);
    c.pts.forEach((p, i) => { const kp = fc.keyframe_points[i]; kp.co = [p[0], p[1]]; kp.interpolation = p[2]; if (p[2] === 'SINE') kp.easing = 'EASE_IN_OUT'; });
    fc.update();
  }
  curves.clear();
}
function showOnly(ob, shots) {           // render-visible only in the given shot indices
  let last = null;
  for (let i = 0; i < 8; i++) { const v = shots.includes(i) ? 0 : 1; if (v !== last) { hold(ob, 'hide_render', 0, FS[i], v); last = v; } }
}
function animFn(ob, path, fs, fe, fn) { for (let f = fs; f < fe; f++) { const v = fn((f - fs) / Math.max(1, fe - 1 - fs), f); for (let i = 0; i < 3; i++) pt(ob, path, i, f, v[i], 'LINEAR'); } }

// ---------- scene props read by shaders ----------
for (const p of ['flash', 'hazet', 'dust', 'boil']) S[p] = 0.5;
// the paint is 're-drawn' every third frame
for (let f = 1; f <= END; f += 3) pt(S, '["boil"]', 0, f, ((f * 7.31) % 97) + 0.5, 'CONSTANT');
S['dust'] = 1.0;
function attr(nt, name) { const a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_type = 'VIEW_LAYER'; a.attribute_name = name; return a.outputs.get('Fac'); }

// ---------- exposure of the character's paint ----------
// Its colour ramps were tuned under the model-sheet suns (light levels 0 - 1.1). The film's spots run about three times hotter,
// which pushed skin and hair to their top colour everywhere. One keyed scene property scales the light the ramps see, per shot.
{ const EXP = params.cexp ?? [0.34, 0.27, 0.34, 0.34, 0.34, 0.34, 0.24, 0.24],      /* each shot's key lands near 0.95 on a surface facing it: amber skin, pale only on the planes turned to the light */ GX = params.gunExp ?? 1.7; let n = 0;
  S['cexp'] = 0.5;
  for (const m of D.materials) { const nt = m.node_tree; if (!nt) continue;
    const bw = Array.from(nt.nodes).find(x => x.bl_idname === 'ShaderNodeRGBToBW'); if (!bw) continue;
    const tos = Array.from(nt.links).filter(l => l.from_node.name === bw.name).map(l => l.to_socket); if (!tos.length) continue;
    const mu = nt.nodes.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; nt.links.new(bw.outputs.get('Val'), mu.inputs[0]); nt.links.new(attr(nt, 'cexp'), mu.inputs[1]);
    let o = mu.outputs[0];
    if (m.name.startsWith('P_Gun')) { const g = nt.nodes.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; nt.links.new(o, g.inputs[0]); g.inputs[1].default_value = GX; o = g.outputs[0]; }      // the pistol is a prop, not on the sheet: keep it readable
    for (const t of tos) nt.links.new(o, t);          // an input takes one link, so this replaces the old one
    n++; }
  for (let i = 0; i < 8; i++) hold(S, '["cexp"]', 0, FS[i], EXP[i]);
  rep.cexpMats = n; }

// ---------- character motion ----------
const arm = D.objects.get('Armature');
const A = (n) => D.actions.get(n);
for (const n of ['Walk_Formal_Loop', 'Pistol_Reload', 'Idle_Loop']) if (!A(n)) throw new Error('missing action ' + n + '; have: ' + D.actions.map(a => a.name).slice(0, 40).join(', '));
function setAct(n) { arm.animation_data_create(); arm.animation_data.action = A(n); arm.animation_data.action_slot = A(n).slots[0]; }
// walking speed from the stance foot (so the feet do not slide)
setAct('Walk_Formal_Loop');
{ const ys = []; for (let f = 0; f <= 40; f++) { S.frame_set(f); ys.push(arm.pose.bones.get('foot_l').matrix.translation[1]); }
  const d = []; for (let f = 1; f <= 40; f++) d.push(ys[f] - ys[f - 1]); d.sort((a, b) => b - a); rep.walkSpeed = +(d[6] * FPS).toFixed(3); }
const V = rep.walkSpeed;
arm.animation_data.action = null;

// additive head / neck / spine turns (combined on top of the library motion)
const addAct = D.actions.new('HeadAdd'); addAct.use_fake_user = true; arm.animation_data.action = addAct;
const qmul = (a, b) => [a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3], a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2], a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1], a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]];
const qax = (ax, deg) => { const h = rad(deg) / 2, s = Math.sin(h); return [Math.cos(h), ax[0] * s, ax[1] * s, ax[2] * s]; };
function addKeys(bone, keys) {        // keys: [frame, yawDeg, pitchDeg, interp]
  const R = arm.data.bones.get(bone).matrix_local, aZ = [R[2][0], R[2][1], R[2][2]], aX = [R[0][0], R[0][1], R[0][2]];
  const fcs = [0, 1, 2, 3].map(i => addAct.fcurve_ensure_for_datablock(arm, `pose.bones["${bone}"].rotation_quaternion`, {index: i}));
  fcs.forEach(fc => fc.keyframe_points.add(keys.length));
  keys.forEach(([f, yaw, pitch, interp], k) => { const q = qmul(qax(aZ, yaw), qax(aX, pitch)); fcs.forEach((fc, i) => { const kp = fc.keyframe_points[k]; kp.co = [f, q[i]]; kp.interpolation = interp; if (interp === 'SINE') kp.easing = 'EASE_IN_OUT'; }); });
  fcs.forEach(fc => fc.update());
}
const HP = params.headPitch ?? -8;
const BT = params.bodyTurn ?? 0, R0 = FS[5] + 16, R1 = FS[5] + 62;      // body blades to the gun side as the arm rises
addKeys('Head', [[1, 0, HP, 'CONSTANT'], [FS[3], 0, HP, 'CONSTANT'], [FS[3] + 22, 0, HP, 'SINE'], [FS[3] + 66, 48, HP * 0.5, 'CONSTANT'], [FS[4], 0, HP * 1.2, 'CONSTANT'], [FS[4] + 40, 0, HP * 1.2, 'SINE'], [FS[4] + 58, params.find5 ?? 7, HP * 1.2 - 4, 'CONSTANT'], [FS[5], 0, HP, 'CONSTANT'], [R0, 0, HP, 'CONSTANT']]);      // S5: the head comes up and round a little as he finds the lens
addKeys('neck_01', [[1, 0, 0, 'CONSTANT'], [FS[3] + 18, 0, 0, 'SINE'], [FS[3] + 62, 24, 0, 'CONSTANT'], [FS[4], 0, 0, 'CONSTANT']]);
addKeys('spine_03', [[1, 0, 0, 'CONSTANT'], [FS[3] + 14, 0, 0, 'SINE'], [FS[3] + 60, 16, 0, 'CONSTANT'], [FS[4], 0, 0, 'CONSTANT']]);
// the right hand closes round the pistol grip: a constant curl added on top of the walk and idle clips (the reload clip in S3 brings its own grip)
function addCurl(bone, deg, hold = [[1, 1], [FS[2], params.gripReload ?? 0], [FS[3], 1]]) { const b = arm.data.bones.get(bone); if (!b) { (rep.noBone ??= []).push(bone); return; }
  const R = b.matrix_local, aY = [R[1][0], R[1][1], R[1][2]];                      // the armature's Y axis seen from the bone: the hinge of a finger in the T-pose
  const fcs = [0, 1, 2, 3].map(i => addAct.fcurve_ensure_for_datablock(arm, `pose.bones["${bone}"].rotation_quaternion`, {index: i}));
  fcs.forEach((fc, i) => { fc.keyframe_points.add(hold.length); hold.forEach(([f, k], n) => { const kp = fc.keyframe_points[n]; kp.co = [f, qax(aY, -deg * k)[i]]; kp.interpolation = 'CONSTANT'; }); fc.update(); }); }
{ const G = params.grip ?? 1;
  for (const [f, a] of [['index', [50, 68, 38]], ['middle', [66, 84, 48]], ['ring', [70, 86, 50]], ['pinky', [74, 88, 52]]]) a.forEach((d, j) => addCurl(`${f}_0${j + 1}_r`, d * G));
  addCurl('thumb_01_r', 16 * G); addCurl('thumb_02_r', 22 * G); }
arm.animation_data.action = null;

const tracks = arm.animation_data.nla_tracks;
for (const t of Array.from(tracks)) tracks.remove(t);
const trBase = tracks.new(); trBase.name = 'base';
const trTop = tracks.new(); trTop.name = 'aim';
const trAdd = tracks.new(); trAdd.name = 'head';
function strip(track, act, fs, fe, {scale = 1, blendIn = 0, holdFwd = false, once = false} = {}) {
  const a = A(act), st = track.strips.new(act + '_' + fs, fs, a);
  try { st.action_slot = a.slots[0]; } catch (e) { rep.slotErr = String(e).slice(0, 80); }
  st.use_auto_blend = false; st.blend_in = blendIn; st.extrapolation = holdFwd ? 'HOLD_FORWARD' : 'NOTHING';
  const len = a.frame_range[1] - a.frame_range[0];
  st.scale = scale; if (!once) st.repeat = (fe - fs) / (len * scale);
  return st;
}
strip(trBase, 'Walk_Formal_Loop', FS[0], FS[1]);
strip(trBase, 'Walk_Formal_Loop', FS[1], FS[2]);
strip(trBase, 'Pistol_Reload', FS[2], FS[3], {scale: (FS[3] - FS[2]) / 50});
strip(trBase, 'Idle_Loop', FS[3], FS[4]);
strip(trBase, 'Idle_Loop', FS[4], FS[5]);
strip(trBase, 'Idle_Loop', FS[5], FS[6]);
strip(trBase, 'Idle_Loop', FS[6], FS[8]);
{ const st = trAdd.strips.new('HeadAdd', 1, addAct); try { st.action_slot = addAct.slots[0]; } catch (e) { rep.addSlot = String(e).slice(0, 80); } st.blend_type = 'COMBINE'; st.extrapolation = 'HOLD'; st.use_auto_blend = false; }

// root motion: walk in S1 and S2, stand at the origin afterwards
const Y1 = 7.6, Y2 = 2.0;
seg(arm, 'location', 1, FS[0], FS[1], Y1, Y1 - V * (T[1] - T[0]));
seg(arm, 'location', 1, FS[1], FS[2], Y2, Y2 - V * (T[2] - T[1]));
hold(arm, 'location', 1, FS[2], 0);
arm.rotation_mode = 'XYZ';
pt(arm, 'rotation_euler', 2, 1, 0, 'CONSTANT'); pt(arm, 'rotation_euler', 2, R0, 0, 'SINE'); pt(arm, 'rotation_euler', 2, R1, rad(BT), 'CONSTANT');
flush();
const charY = (i, u) => i === 0 ? lerp(Y1, Y1 - V * (T[1] - T[0]), u) : i === 1 ? lerp(Y2, Y2 - V * (T[2] - T[1]), u) : 0;

// world position of a bone, or of a rest-pose point carried by a bone, at a frame
function boneAt(f, bone, rest = null) {
  S.frame_set(f); const pb = arm.pose.bones.get(bone), M = arm.matrix_world.matmul(pb.matrix);
  if (!rest) return [...M.translation];
  return [...M.matmul(arm.data.bones.get(bone).matrix_local.inverted()).matmul(Vector(rest))];
}
const tri = (v, d) => { try { const a = Array.from(v); return a.length === 3 ? a : d; } catch (e) { return d; } };      // the rig says where its muzzle and eyes are
const GUN_TIP = tri(arm['gun_tip'], [-0.955, 0.028, 1.432]), EYES_REST = tri(arm['eyes_rest'], [0, -0.085, 1.715]);
rep.rigPts = {gun: GUN_TIP.map(x => +x.toFixed(4)), eyes: EYES_REST.map(x => +x.toFixed(4))};
const eyes = (f) => boneAt(f, 'Head', EYES_REST);
const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const HIT = FS[6];

// ---------- the aim: right arm reaches for a point beside the lens, as in the painting ----------
const AIM = {};
{
  const fA = FS[6] + 10, sh = boneAt(fA, 'upperarm_r'), el = boneAt(fA, 'lowerarm_r'), ha = boneAt(fA, 'hand_r'), ey = eyes(fA);
  const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  // camera stands to the figure's right-front; the chest stays square, so the gun arm crosses the frame
  const phi = rad(params.camAng ?? 22), Rc = params.camDist ?? 1.1;
  AIM.cam = add3(ey, [-Math.sin(phi) * Rc, -Math.cos(phi) * Rc, params.camDz ?? -0.07]);
  const left = [-Math.cos(phi), Math.sin(phi), 0]; AIM.left = left;
  const [aL, aU] = params.aimOff ?? [0.05, 0.2];
  const aimPt = add3(AIM.cam, [left[0] * aL, left[1] * aL, aU]);
  const d = Vector(aimPt).sub(Vector(sh)); d.normalize();
  const reach = (len(sh, el) + len(el, ha)) * (params.reach ?? 0.95);
  const wrist = add3(sh, [d[0] * reach, d[1] * reach, d[2] * reach]);
  const up = Vector([0, 0, 1]).sub(d.mul(d.dot(Vector([0, 0, 1])))); up.normalize();
  const cr = d.cross(up);
  const R = Matrix([[-d[0], -up[0], cr[0]], [-d[1], -up[1], cr[1]], [-d[2], -up[2], cr[2]]]);
  // head turns to the lens, chin a little down
  { const th = -(phi + rad(params.headExtra ?? 3)), al = rad(params.headDown ?? -3), c = Math.cos(th), sn = Math.sin(th), ca = Math.cos(al), sa = Math.sin(al);
    const Rz = Matrix([[c, -sn, 0], [sn, c, 0], [0, 0, 1]]), Rx = Matrix([[1, 0, 0], [0, ca, -sa], [0, sa, ca]]);
    const ht = D.objects.new('HeadAim', null); S.collection.objects.link(ht); ht.rotation_mode = 'QUATERNION';
    ht.rotation_quaternion = Rz.matmul(Rx).matmul(arm.data.bones.get('Head').matrix_local.to_3x3()).to_quaternion();
    const hc = arm.pose.bones.get('Head').constraints.new('COPY_ROTATION'); hc.name = 'HeadAim'; hc.target = ht;
    const path = 'pose.bones["Head"].constraints["HeadAim"].influence';
    pt(arm, path, 0, 1, 0, 'CONSTANT'); pt(arm, path, 0, R0, 0, 'SINE'); pt(arm, path, 0, R1, 1, 'CONSTANT'); }
  const tgt = D.objects.new('IK_R', null); S.collection.objects.link(tgt); tgt.location = wrist;
  tgt.rotation_mode = 'QUATERNION'; tgt.rotation_quaternion = R.matmul(arm.data.bones.get('hand_r').matrix_local.to_3x3()).to_quaternion();
  const ik = arm.pose.bones.get('lowerarm_r').constraints.new('IK'); ik.name = 'IK'; ik.target = tgt; ik.chain_count = 2;
  const cp = arm.pose.bones.get('hand_r').constraints.new('COPY_ROTATION'); cp.name = 'AimRot'; cp.target = tgt;
  for (const path of ['pose.bones["lowerarm_r"].constraints["IK"].influence', 'pose.bones["hand_r"].constraints["AimRot"].influence']) {
    pt(arm, path, 0, 1, 0, 'CONSTANT'); pt(arm, path, 0, R0 + 4, 0, 'SINE'); pt(arm, path, 0, R1 + 6, 1, 'CONSTANT');
  }
  // recoil on the hit
  // recoil on the hit; then, across the cut to S8, the pistol eases down out of the close-up as the half smile comes
  animFn(tgt, 'location', HIT, FS[8], (u, f) => { const t = Math.max(0, (f - HIT - 1) / FPS), k = f > HIT ? Math.exp(-t * 9) : 0, lo = ease(Math.min(1, Math.max(0, (f - (FS[7] - 8)) / 28))), dz = (params.lower8 ?? 0.09) * lo, bk = 0.03 * lo;
    return add3(wrist, [-d[0] * (0.04 * k + bk), -d[1] * (0.04 * k + bk), -d[2] * (0.04 * k + bk) + 0.035 * k - dz]); });
  flush();
  AIM.d = [...d]; rep.aim = {sh: sh.map(x => +x.toFixed(3)), wrist: wrist.map(x => +x.toFixed(3))};
}
const P = {
  reloadHand: boneAt(FS[2] + 50, 'hand_r'), eyes4: eyes(FS[4] + 50), eyes6: eyes(FS[6] + 40), tip6: boneAt(FS[6] + 40, 'hand_r', GUN_TIP),
  tipHit: boneAt(FS[6], 'hand_r', GUN_TIP), eyes5: eyes(FS[5] + 80), headTurn: eyes(FS[3] + 80), wristNow: boneAt(FS[6] + 40, 'hand_r'),
};
rep.P = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, v.map(x => +x.toFixed(3))]));

// ---------- set: floor, door, haze, dust ----------
function quad(name, verts, mat) { const me = D.meshes.new(name); me.from_pydata(verts, [], [[0, 1, 2, 3]]); me.update(); const ob = D.objects.new(name, me); S.collection.objects.link(ob); if (mat) me.materials.append(mat); return ob; }
quad('Floor', [[-30, -30, 0], [30, -30, 0], [30, 30, 0], [-30, 30, 0]], paint('P_Floor', {...PAL.floor, coord: 'Generated', brushScale: 260, brush: 0.9, ambient: 0.04, stroke: 1.2, hatch: 0.5}));
{ // painted walls: a dark room instead of a void
  const wm = paint('P_Wall', {...PAL.wall, coord: 'Generated', brushScale: 9, brush: 1.3, ambient: 0.05, stroke: 1.3, hatch: 0.6, soft: 0.4, strokeFine: 9});
  const H = 7, X = 9.6, Y0 = -8.2, Y1 = 14.4;
  for (const [n, v] of [['WallN', [[-X, Y1, 0], [X, Y1, 0], [X, Y1, H], [-X, Y1, H]]], ['WallS', [[-X, Y0, 0], [X, Y0, 0], [X, Y0, H], [-X, Y0, H]]], ['WallW', [[-X, Y0, 0], [-X, Y1, 0], [-X, Y1, H], [-X, Y0, H]]], ['WallE', [[X, Y0, 0], [X, Y1, 0], [X, Y1, H], [X, Y0, H]]]]) quad(n, v, wm).visible_shadow = false;
}
{ const m = D.materials.new('Door'); m.use_nodes = true; const nt = m.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = nt.nodes.new('ShaderNodeOutputMaterial'), em = nt.nodes.new('ShaderNodeEmission'); em.inputs.get('Color').default_value = [1, 0.62, 0.3, 1]; em.inputs.get('Strength').default_value = params.door ?? 9;
  nt.links.new(em.outputs.get('Emission'), out.inputs.get('Surface'));
  const d = quad('Door', [[-0.75, 14, 0], [0.75, 14, 0], [0.75, 14, 3.3], [-0.75, 14, 3.3]], m); d.visible_shadow = false; showOnly(d, [0]); }
function haze(name, [x0, y0, z0, x1, y1, z1], dMin, dMax) {
  const me = D.meshes.new(name);
  me.from_pydata([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [], [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
  me.update(); const ob = D.objects.new(name, me); S.collection.objects.link(ob);
  const m = D.materials.new(name); m.use_nodes = true; const nt = m.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = nt.nodes.new('ShaderNodeOutputMaterial'), vol = nt.nodes.new('ShaderNodeVolumePrincipled');
  vol.inputs.get('Color').default_value = [1.0, 0.93, 0.86, 1]; vol.inputs.get('Anisotropy').default_value = 0.6;
  const tc = nt.nodes.new('ShaderNodeTexCoord'), comb = nt.nodes.new('ShaderNodeCombineXYZ');
  const sx = nt.nodes.new('ShaderNodeMath'); sx.operation = 'MULTIPLY'; nt.links.new(attr(nt, 'hazet'), sx.inputs[0]); sx.inputs[1].default_value = 3.0;
  nt.links.new(sx.outputs[0], comb.inputs.get('X'));
  const add = nt.nodes.new('ShaderNodeVectorMath'); add.operation = 'ADD'; nt.links.new(tc.outputs.get('Object'), add.inputs[0]); nt.links.new(comb.outputs.get('Vector'), add.inputs[1]);
  const nz = nt.nodes.new('ShaderNodeTexNoise'); nz.inputs.get('Scale').default_value = 0.25; nz.inputs.get('Detail').default_value = 3; nt.links.new(add.outputs.get('Vector'), nz.inputs.get('Vector'));
  const mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs.get('From Min').default_value = 0.3; mr.inputs.get('From Max').default_value = 0.75; mr.inputs.get('To Min').default_value = dMin; mr.inputs.get('To Max').default_value = dMax;
  nt.links.new(nz.outputs.get('Fac'), mr.inputs.get('Value')); nt.links.new(mr.outputs.get('Result'), vol.inputs.get('Density')); nt.links.new(vol.outputs.get('Volume'), out.inputs.get('Volume'));
  me.materials.append(m); ob.visible_shadow = false; return ob;
}
const hz = params.haze ?? [0.0003, 0.003];
haze('Haze', [-9, -7, 0.02, 9, 5.5, 5], hz[0], hz[1]);
showOnly(haze('HazeDoor', [-9, 5.5, 0.02, 9, 15, 5], 0.002, 0.014), [0]);
showOnly(haze('HazeNear1', [-9, -7, 0.02, 9, 5.5, 5], 0.001, 0.006), [0]);
seg(S, '["hazet"]', 0, 1, END + 1, 0, 1);
{ // dust motes that catch the light
  let s = 7; const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const Vv = [], Fc = [], box = [-3.5, -4.5, 0.2, 3.5, 9, 2.8];
  for (let i = 0; i < 520; i++) { const c = [box[0] + rnd() * (box[3] - box[0]), box[1] + rnd() * (box[4] - box[1]), box[2] + rnd() * (box[5] - box[2])], r = 0.002 + rnd() * rnd() * 0.006, b = Vv.length;
    Vv.push([c[0] + r, c[1], c[2]], [c[0] - r, c[1], c[2]], [c[0], c[1] + r, c[2]], [c[0], c[1] - r, c[2]], [c[0], c[1], c[2] + r], [c[0], c[1], c[2] - r]);
    for (const [a, bb, cc] of [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]) Fc.push([b + a, b + bb, b + cc]); }
  const me = D.meshes.new('Dust'); me.from_pydata(Vv, [], Fc); me.update(); const ob = D.objects.new('Dust', me); S.collection.objects.link(ob);
  const m = D.materials.new('Dust'); m.use_nodes = true; const nt = m.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = nt.nodes.new('ShaderNodeOutputMaterial'), tl = nt.nodes.new('ShaderNodeBsdfTranslucent'), df = nt.nodes.new('ShaderNodeBsdfDiffuse'), a1 = nt.nodes.new('ShaderNodeAddShader');
  tl.inputs.get('Color').default_value = [1, 0.85, 0.65, 1]; df.inputs.get('Color').default_value = [1, 0.85, 0.65, 1];
  nt.links.new(tl.outputs.get('BSDF'), a1.inputs[0]); nt.links.new(df.outputs.get('BSDF'), a1.inputs[1]); nt.links.new(a1.outputs[0], out.inputs.get('Surface'));
  me.materials.append(m); ob.visible_shadow = false;
  showOnly(ob, [0, 1, 2, 3, 4, 5]);          // no motes drifting across the face in the two close shots
  seg(ob, 'location', 0, 1, END + 1, 0, 0.5); seg(ob, 'location', 2, 1, END + 1, 0, 0.35);
}

// ---------- lights: one rig per shot ----------
function spot(name, loc, aim, energy, {size = 45, blend = 0.7, color = [1, 0.74, 0.46], radius = 0.12, type = 'SPOT'} = {}) {
  const ld = D.lights.new(name, type); ld.color = color; ld.energy = energy; ld.shadow_soft_size = radius;
  if (type === 'SPOT') { ld.spot_size = rad(size); ld.spot_blend = blend; }
  const ob = D.objects.new(name, ld); S.collection.objects.link(ob); ob.location = loc;
  if (aim) ob.rotation_euler = Vector(aim).sub(Vector(loc)).to_track_quat('-Z', 'Y').to_euler();
  return ob;
}
const E = params.E ?? 1;
const RIG = [
  [['S1_back', [0.0, 13.2, 2.9], [0, 2, 0.9], 9000, {size: 36, color: [1, 0.66, 0.34], radius: 0.4}], ['S1_fill', [-2.5, -3, 3], [0, 5, 1.2], 90, {size: 60}]],
  [['S2_key', [2.4, -3.2, 2.7], [0, 0, 1.5], 2600, {size: 34}], ['S2_back', [-2.6, 2.8, 3.0], [0, 0, 1.4], 2200, {size: 50, color: [1, 0.62, 0.32]}]],
  [['S3_key', [2.0, -1.9, 2.3], P.reloadHand, 900, {size: 40}], ['S3_back', [-2.0, 2.2, 2.7], P.reloadHand, 1100, {size: 50, color: [1, 0.62, 0.32]}]],
  [['S4_key', [2.6, -1.7, 2.3], [0, 0, 1.6], 1100, {size: 38}], ['S4_rim', [-2.2, -2.4, 2.6], [0, 0, 1.4], 500, {size: 45, color: [1, 0.6, 0.3]}], ['S4_kick', [-2.3, 2.4, 2.7], [0, 0, 1.45], params.kick4 ?? 1500, {size: 50, color: [1, 0.62, 0.32]}]],      // the kicker gives the dark back a warm edge
  [['S5_key', [2.3, -1.3, 2.15], P.eyes4, 760, {size: 30}], ['S5_back', [-1.9, 2.4, 2.7], P.eyes4, 1000, {size: 45, color: [1, 0.62, 0.32]}]],
  [['S6_key', [2.5, -1.9, 2.4], [0, -0.2, 1.5], 1100, {size: 40}], ['S6_back', [-2.1, 2.5, 2.7], [0, 0, 1.5], 1100, {size: 50, color: [1, 0.62, 0.32]}]],
  [['S78_key', add3(P.eyes6, [-AIM.left[0] * 1.9 - AIM.left[1] * 1.0, -AIM.left[1] * 1.9 + AIM.left[0] * 1.0, 0.4]), P.eyes6, params.key7 ?? 760, {size: 34}], ['S78_back', [-1.9, 2.3, 2.7], P.eyes6, params.back7 ?? 700, {size: 45, color: [1, 0.62, 0.32]}]],
];
RIG.forEach((rig, i) => rig.forEach(([n, loc, aim, e, o]) => showOnly(spot(n, loc, aim, e * E, o), i === 6 ? [6, 7] : [i])));
// muzzle flash: light + sprite on the brass hit
const fl = spot('Flash', [P.tipHit[0], P.tipHit[1] - 0.12, P.tipHit[2]], null, 0, {type: 'POINT', color: [1, 0.82, 0.55], radius: 0.1});
pt(fl.data, 'energy', 0, 1, 0, 'CONSTANT'); pt(fl.data, 'energy', 0, HIT, (params.flashE ?? 260), 'LINEAR'); pt(fl.data, 'energy', 0, HIT + 3, 0, 'CONSTANT');
pt(S, '["flash"]', 0, 1, 0, 'CONSTANT'); pt(S, '["flash"]', 0, HIT, 1, 'LINEAR'); pt(S, '["flash"]', 0, HIT + 3, 0, 'CONSTANT');

// ---------- cameras ----------
const CAMS = [];
function cam(i, lens, fstop, posFn, tgtFn0, {shots = [i], focusFn = null, sw = 0.006} = {}) {
  // handheld: the aim point drifts a few millimetres
  const tgtFn = (u, f) => { const p = tgtFn0(u, f); return [p[0] + sw * (Math.sin(f * 0.071 + i * 1.7) + 0.5 * Math.sin(f * 0.173 + i)), p[1], p[2] + sw * (0.8 * Math.sin(f * 0.059 + i * 2.3) + 0.4 * Math.sin(f * 0.141))]; };
  const fs = FS[shots[0]], fe = FS[shots[shots.length - 1] + 1];
  const tg = D.objects.new('Tgt' + i, null); S.collection.objects.link(tg);
  const cd = D.cameras.new('Cam' + i); cd.lens = lens; cd.clip_start = 0.05; cd.clip_end = 100;
  const co = D.objects.new('Cam' + i, cd); S.collection.objects.link(co);
  const tk = co.constraints.new('TRACK_TO'); tk.target = tg; tk.track_axis = 'TRACK_NEGATIVE_Z'; tk.up_axis = 'UP_Y';
  cd.dof.use_dof = true; cd.dof.aperture_fstop = fstop;
  let fo = tg; if (focusFn) { fo = D.objects.new('Foc' + i, null); S.collection.objects.link(fo); animFn(fo, 'location', fs, fe, focusFn); }
  cd.dof.focus_object = fo;
  animFn(co, 'location', fs, fe, posFn); animFn(tg, 'location', fs, fe, tgtFn);
  const mk = S.timeline_markers.new('S' + (i + 1), {frame: fs}); mk.camera = co; CAMS.push(co.name);
  return co;
}
// S1 low and wide, he walks out of the door light towards us
cam(0, 32, 4.0, (u) => lerp3([0.75, -1.3, 0.38], [0.6, -1.0, 0.46], ease(u)), (u) => [0, charY(0, u) , 1.18], {sw: 0.03});
// S2 profile tracking, waist up
cam(1, 70, 2.8, (u) => [3.3, charY(1, u) - 0.45 - 0.25 * ease(u), 1.5], (u) => [0, charY(1, u) - 0.12, 1.52], {sw: 0.012});
// S3 insert on the pistol
cam(2, 70, 2.4, (u) => add3(P.reloadHand, lerp3([-0.55, -1.9, 0.02], [-0.42, -1.55, 0.04], ease(u))), (u) => add3(P.reloadHand, [0.14, 0, 0.10]), {focusFn: () => P.reloadHand});
// S4 from behind and low, head turns over the shoulder
cam(3, 55, 2.8, (u) => lerp3([0.95, 2.5, 1.05], [0.8, 2.15, 1.12], ease(u)), (u) => [0.03, 0, 1.58]);
// S5 slow push-in on the face
cam(4, 85, 2.0, (u) => lerp3([0.42, -2.0, 1.70], [0.32, -1.3, 1.71], ease(u)), (u) => add3(P.eyes4, [0, 0, -0.02]));
// S6 quarter orbit as the arm comes up
cam(5, 50, 2.8, (u) => { const a = lerp(rad(-8), rad(-58), ease(u)), r = lerp(2.7, 2.5, u); return [r * Math.cos(a), r * Math.sin(a) - 0.2, 1.52]; }, (u) => [0, -0.28, 1.5]);
// S7 down the barrel: gun large and soft at lower left, eyes sharp; shake on the hit
{ const d = AIM.d, base = AIM.cam;
  const shake = (f) => { const t = (f - HIT) / FPS, a = 0.012 * Math.exp(-t * 7); return [a * Math.sin(t * 34), 0, a * Math.sin(t * 27 + 1)]; };
  const toEyes = Vector(P.eyes6).sub(Vector(base)); toEyes.normalize();
  const [TL, TZ] = params.tgt7 ?? [0.04, -0.03];
  cam(6, params.lens7 ?? 62, params.fstop7 ?? 2.0, (u, f) => add3(add3(base, [toEyes[0] * 0.12 * ease(u), toEyes[1] * 0.12 * ease(u), 0]), shake(f)), (u, f) => add3(add3(P.eyes6, [AIM.left[0] * TL, AIM.left[1] * TL, TZ]), shake(f).map(x => x * 2)), {focusFn: () => P.eyes6, sw: 0.004});
  // S8 hold on the eyes
  const b8 = add3(P.eyes6, [-toEyes[0] * 1.15, -toEyes[1] * 1.15, -toEyes[2] * 1.15 + 0.02]);
  cam(7, params.lens8 ?? 120, 2.0, (u) => add3(b8, [toEyes[0] * 0.1 * u, toEyes[1] * 0.1 * u, 0]), () => add3(P.eyes6, [0, 0, params.tgt8 ?? -0.035]), {focusFn: () => P.eyes6, sw: 0.002});      // framed a little lower and wider than before, so the half smile is inside the letterbox
  // flash sprite facing the S7 camera
  const m = D.materials.new('FlashSprite'); m.use_nodes = true; const nt = m.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n);
  const out = nt.nodes.new('ShaderNodeOutputMaterial'), tc = nt.nodes.new('ShaderNodeTexCoord'), len = nt.nodes.new('ShaderNodeVectorMath'); len.operation = 'LENGTH'; nt.links.new(tc.outputs.get('Object'), len.inputs[0]);
  const fall = nt.nodes.new('ShaderNodeMapRange'); fall.inputs.get('From Max').default_value = 0.075; fall.inputs.get('To Min').default_value = 1; fall.inputs.get('To Max').default_value = 0; nt.links.new(len.outputs.get('Value'), fall.inputs.get('Value'));
  const pw = nt.nodes.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 3; nt.links.new(fall.outputs.get('Result'), pw.inputs[0]);
  const st = nt.nodes.new('ShaderNodeMath'); st.operation = 'MULTIPLY'; nt.links.new(pw.outputs[0], st.inputs[0]); nt.links.new(attr(nt, 'flash'), st.inputs[1]);
  const es = nt.nodes.new('ShaderNodeMath'); es.operation = 'MULTIPLY'; es.inputs[1].default_value = 4; nt.links.new(st.outputs[0], es.inputs[0]);
  const em = nt.nodes.new('ShaderNodeEmission'); em.inputs.get('Color').default_value = [1, 0.85, 0.6, 1]; nt.links.new(es.outputs[0], em.inputs.get('Strength'));
  const tr = nt.nodes.new('ShaderNodeBsdfTransparent'), ad = nt.nodes.new('ShaderNodeAddShader'); nt.links.new(tr.outputs.get('BSDF'), ad.inputs[0]); nt.links.new(em.outputs.get('Emission'), ad.inputs[1]); nt.links.new(ad.outputs[0], out.inputs.get('Surface'));
  trySet(m, 'surface_render_method', 'BLENDED');
  const sp = quad('FlashSprite', [[-0.2, -0.2, 0], [0.2, -0.2, 0], [0.2, 0.2, 0], [-0.2, 0.2, 0]], m); sp.visible_shadow = false;
  const pos = add3(P.tipHit, [d[0] * 0.05, d[1] * 0.05, d[2] * 0.05]); sp.location = pos; sp.rotation_euler = Vector(base).sub(Vector(pos)).to_track_quat('Z', 'Y').to_euler(); showOnly(sp, [6]);
}
flush();
// ---------- face: expressions, blinks and gaze, keyed on the rig's properties (its drivers do the rest) ----------
// S1-S2 walking, set; S3 eyes down on the pistol; S4 the eyes lead the head over the shoulder (suspicious); S5 he finds the lens;
// S6 the eyes go to the target before the head and the arm; S7 a squint on the shot, no flinch; S8 the half smile.
{ const HAS = new Set(String(arm['rig_props'] ?? '').split(','));
  const K = (prop, keys) => { if (!HAS.has(prop)) { (rep.noProp ??= []).push(prop); return; } keys.forEach(([f, v, m]) => pt(arm, `["${prop}"]`, 0, f, v, m ?? 'LINEAR')); };
  const C0 = 'CONSTANT', SN = 'SINE', blink = (f, a = 1) => [[f, 0], [f + 2, a], [f + 3, a], [f + 6, 0]];
  K('expr_focused', [[1, 0.35, C0], [FS[1], 0.5, C0], [FS[2], 0.6, C0], [FS[3], 0.3, C0], [FS[4], 0.25, SN], [FS[4] + 60, 0.55, C0], [FS[5], 0.8, C0], [R0, 0.8, SN], [R1, 0.8, C0], [FS[7], 0.6, SN], [FS[7] + 20, 0.3, C0]]);
  K('expr_suspicious', [[1, 0, C0], [FS[3] + 16, 0, SN], [FS[3] + 58, 0.95, C0], [FS[4], 0.3, SN], [FS[4] + 40, 0, C0]]);
  K('expr_angry', [[1, 0, C0], [R0, 0, SN], [R1, 0.3, C0], [HIT, 0.35, C0], [HIT + 10, 0.35, SN], [HIT + 40, 0.25, C0], [FS[7], 0.2, SN], [FS[7] + 18, 0.05, C0]]);
  K('expr_smile', [[1, 0, C0], [FS[7] + 2, 0, SN], [FS[7] + 20, params.smile ?? 0.9, C0]]);
  K('squint', [[1, 0, C0], [HIT, 0, 'LINEAR'], [HIT + 1, 0.6, SN], [HIT + 18, 0.1, C0]]);
  K('eyes_wide', [[1, 0, C0], [FS[4] + 46, 0, 'LINEAR'], [FS[4] + 50, 0.6, C0], [FS[5], 0.2, C0], [R0, 0.2, SN], [R1, 0.3, C0]]);      // looking up from under the brows: the lids lift with the gaze
  K('brow_pinch', [[1, 0, C0], [FS[4], 0, SN], [FS[4] + 70, 0.3, C0], [FS[5], 0, C0]]);
  K('blink', [[1, 0, C0], ...blink(70), ...blink(FS[1] + 46), ...blink(FS[3] + 38), ...blink(FS[4] + 16), ...blink(FS[4] + 45), ...blink(R0 - 10), ...blink(FS[6] + 62)]);
  K('look_v', [[1, 0, C0], [FS[2], -0.9, C0], [FS[3], 0, C0], [FS[4], -0.3, C0]]);
  K('look_h', [[1, 0, C0], [FS[3] + 12, 0, SN], [FS[3] + 22, 0.55, C0], [FS[4], -0.1, C0]]);
  K('eye_track', [[1, 0, C0], [FS[4] + 46, 0, 'LINEAR'], [FS[4] + 49, 1, C0]]);          // from here the eyes hold a point in the room: first the lens, then the target
  const lk = D.objects.get('CTL_look');
  if (lk) { lk.parent = null; const c5 = (u) => lerp3([0.42, -2.0, 1.70], [0.32, -1.3, 1.71], ease(u)), e5 = c5(1);      // the S5 camera's own path
    animFn(lk, 'location', FS[4], FS[5], c5);
    for (let i = 0; i < 3; i++) { pt(lk, 'location', i, FS[5], e5[i], C0); pt(lk, 'location', i, R0 - 9, e5[i], SN); pt(lk, 'location', i, R0 - 4, AIM.cam[i], C0); } }
  else rep.noLook = true;
}
flush();
// whole-frame paint filter: flattens each area into brush-sized planes with clean edges
if ((params.kuw ?? 7) > 0) {
  const t = D.node_groups.new('Paint', 'CompositorNodeTree');
  t.interface.new_socket({name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor'});
  const rl = t.nodes.new('CompositorNodeRLayers'), k = t.nodes.new('CompositorNodeKuwahara'), out = t.nodes.new('NodeGroupOutput');
  k.inputs.get('Size').default_value = params.kuw ?? 7;
  t.links.new(rl.outputs.get('Image'), k.inputs.get('Image')); t.links.new(k.outputs.get('Image'), out.inputs.get('Image'));
  S.compositing_node_group = t; S.render.use_compositing = true;
}
S.camera = D.objects.get('Cam0');
await ba.session.save({path: params.save});
{ const face = (f) => { const a = boneAt(f, 'Head', EYES_REST), b = boneAt(f, 'Head', [EYES_REST[0], EYES_REST[1] - 0.1, EYES_REST[2]]); return [0, 1, 2].map(i => +((b[i] - a[i]) * 10).toFixed(3)); };
  const e = boneAt(FS[6] + 40, 'Head', EYES_REST), c = D.objects.get('Cam6'); S.frame_set(FS[6] + 40); const cl = c.matrix_world.translation, v = [cl[0] - e[0], cl[1] - e[1], cl[2] - e[2]], n = Math.hypot(...v);
  rep.dbg = {face5: face(FS[4] + 50), face7: face(FS[6] + 40), toCam7: v.map(x => +(x / n).toFixed(3)), armRot: Array.from(arm.rotation_euler).map(x => +x.toFixed(3)), armScale: Array.from(arm.scale).map(x => +x.toFixed(3))}; }
rep.frames = END; rep.FS = FS; rep.cams = CAMS;
return rep;
