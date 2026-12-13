// Stage 1: the CC0 base body brought to the model sheet's proportions, with an original angular face.
// Weld + quads, face sculpt (generic angular planes, no likeness), head 0.89, slimmer neck, narrower shoulders,
// 5% longer arms, hands 0.87. Mesh and rest bones move together so skin weights stay aligned with the joints.
import { ss, lerp, clamp, readMesh, writeCo } from './ch_util.js';
await ba.session.open({path: params.src});
const S = C.scene; for (const a of D.actions) a.use_fake_user = true;
const arm = D.objects.get('Armature'), body = D.objects.get('SuperHero_Male');
for (const n of ['Mannequin', 'Armature.003', 'full', 'face', 'threeq', 'side', 'Key', 'Eyes', 'Eyebrows_Regular']) { const o = D.objects.get(n); if (o) D.objects.remove(o, {do_unlink: true}); }
const cap = D.objects.get('Hair_SimpleParted'); cap.name = 'HairCap'; body.name = 'Body';
if (arm.animation_data) arm.animation_data.action = null;
for (const pb of arm.pose.bones) { pb.location = [0, 0, 0]; pb.rotation_quaternion = [1, 0, 0, 0]; pb.scale = [1, 1, 1]; }
const P = {HS: params.headScale ?? 0.89, HAND: params.handScale ?? 0.87, XS0: 0.212, XS1: params.shoulderX ?? 0.175, ARML: params.armLen ?? 1.05, X0: 0.06, NK: params.neck ?? 0.46, J: [0, 0.0174, 1.5998]};

// ---------- weld the glTF seams, quads, plain smooth normals ----------
const nv0 = body.data.vertices.length;
await ba.mesh.bmesh_ops({object: body.name, ops: [{op: 'merge_by_distance', distance: 0.00002}]});
for (const o of S.objects) o.select_set(false);
C.view_layer.objects.active = body; body.select_set(true);
bpy.ops.object.mode_set({mode: 'EDIT'}); bpy.ops.mesh.select_all({action: 'SELECT'});
const notes = [];
try { bpy.ops.mesh.tris_convert_to_quads({face_threshold: 0.7, shape_threshold: 0.7}); } catch (e) { notes.push('quads: ' + String(e).slice(0, 120)); }
try { bpy.ops.mesh.customdata_custom_splitnormals_clear(); } catch (e) { notes.push('normals: ' + String(e).slice(0, 120)); }
try { bpy.ops.mesh.mark_sharp({clear: true}); } catch (e) { notes.push('sharp: ' + String(e).slice(0, 120)); }
bpy.ops.object.mode_set({mode: 'OBJECT'});
const M = readMesh(body), {nv, co, W, GN} = M, gi = n => GN.indexOf(n);
const wOf = (i, g) => { for (const [k, w] of W[i]) if (k === g) return w; return 0; };
const gHead = gi('Head'), wH = new Float32Array(nv); for (let i = 0; i < nv; i++) wH[i] = wOf(i, gHead);

// ---------- A. face sculpt, in the base head's own coordinates ----------
const ZM = 1.6235;
for (let i = 0; i < nv; i++) {
  let x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2]; if (z < 1.56 || wH[i] < 0.05) continue; const a = Math.abs(x);
  x *= 1 - (params.jaw ?? 0.085) * (1 - ss(1.60, 1.672, z)) * (1 - ss(0.005, 0.06, y)) * wH[i];                 // tapered lower face
  if (y < -0.088 && a < 0.03) x *= 1 - (params.noseN ?? 0.09) * Math.exp(-((a / 0.022) ** 2)) * ss(1.640, 1.652, z) * (1 - ss(1.69, 1.705, z));   // narrower nose
  if (y < -0.07 && a < 0.034) { const wl = (1 - ss(0.022, 0.033, a)) * (1 - ss(0.008, 0.016, Math.abs(z - ZM))) * ss(-0.070, -0.078, y); z = ZM + (z - ZM) * (1 - (params.lips ?? 0.14) * wl); }   // firmer, thinner lips
  co[i * 3] = x; co[i * 3 + 2] = z;
}
const G = [   // centre, radius, move; mirrored unless one-sided (4th = 'L' / 'C')
  [[0.060, -0.050, 1.674], 0.020, [0.0030, -0.0020, 0.0010]],      // cheekbone
  [[0.050, -0.052, 1.632], 0.026, [-0.0030, 0.0022, 0]],           // hollow under it
  [[0.064, 0.000, 1.603], 0.022, [0.0025, 0, -0.0035]],            // squarer jaw corner
  [[0.035, -0.045, 1.583], 0.018, [0, 0, 0.0020]],                 // crisper jaw line from below
  [[0.020, -0.092, 1.722], 0.016, [0, -0.0030, -0.0012]],          // brow ridge, inner
  [[0.050, -0.080, 1.727], 0.016, [0.0012, -0.0020, 0]],           // brow ridge, outer
  [[0.034, -0.087, 1.7165], 0.008, [0, 0.0030, 0]],                // deeper upper socket
  [[0.013, -0.088, 1.700], 0.009, [0, 0.0015, 0]],                 // inner corner by the bridge
  [[0.068, -0.040, 1.737], 0.020, [-0.0020, 0.0008, 0]],           // temples
  [[0.017, -0.080, 1.587], 0.010, [0.0012, -0.0008, -0.0008]],     // chin corners
  [[0.027, -0.077, 1.6225], 0.007, [0, 0.0004, -0.0007]],          // mouth corners rest a touch low
  [[0.027, -0.077, 1.6225], 0.007, [0, 0, 0.0004], 'L'],           // slight asymmetry
  [[0, -0.115, 1.661], 0.015, [0, -0.0028, -0.0005], 'C'],         // straighter, more forward nose
  [[0, -0.093, 1.706], 0.009, [0, 0.0012, 0], 'C'],                // nasion
  [[0, -0.086, 1.592], 0.016, [0, -0.0022, -0.0015], 'C'],         // chin
];
{ const gs = params.sculpt ?? 1, d = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2]; if (z < 1.55 || wH[i] < 0.05) continue;
    for (const [c, r, mv, one] of G) for (const sg of (one ? [1] : [1, -1])) { const dx = x - sg * c[0], dy = y - c[1], dz = z - c[2], q = (dx * dx + dy * dy + dz * dz) / (r * r); if (q > 9) continue; const w = Math.exp(-q) * gs * wH[i];
      d[i * 3] += sg * mv[0] * w; d[i * 3 + 1] += mv[1] * w; d[i * 3 + 2] += mv[2] * w; } }
  for (let i = 0; i < nv * 3; i++) co[i] += d[i]; }

// ---------- B. smaller head (about the neck joint, by Head weight) ----------
const J = P.J, hs = p => [J[0] + (p[0] - J[0]) * P.HS, J[1] + (p[1] - J[1]) * P.HS, J[2] + (p[2] - J[2]) * P.HS];
for (let i = 0; i < nv; i++) { const w = wH[i]; if (w <= 0) continue; for (let k = 0; k < 3; k++) co[i * 3 + k] += w * (J[k] + (co[i * 3 + k] - J[k]) * P.HS - co[i * 3 + k]); }
{ const n = cap.data.vertices.length, c = new Float32Array(n * 3); cap.data.vertices.foreach_get('co', c); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = J[k] + (c[i * 3 + k] - J[k]) * P.HS; writeCo(cap, c); }

// ---------- C. slender neck (by how little a vertex belongs to the head, so the jaw keeps its width) ----------
for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2], a = Math.abs(x); if (z < 1.47 || z > 1.63 || a > 0.16) continue;
  const w = ss(1.47, 1.505, z) * (1 - ss(1.60, 1.63, z)) * Math.pow(1 - wH[i], 0.8) * (1 - ss(0.125, 0.155, a)); if (w <= 0) continue;
  co[i * 3] = x * (1 - P.NK * w); co[i * 3 + 1] = 0.035 + (y - 0.035) * (1 - 0.2 * w); }

// ---------- D. narrower shoulders, longer arms ----------
const k1 = (P.XS1 - P.X0) / (P.XS0 - P.X0), armX = a => a <= P.XS0 ? P.X0 + (a - P.X0) * k1 : P.XS1 + (a - P.XS0) * P.ARML;
for (let i = 0; i < nv; i++) { const x = co[i * 3], z = co[i * 3 + 2], a = Math.abs(x); if (a <= P.X0 || z < 1.25) continue;
  const wz = Math.max(ss(1.28, 1.40, z), ss(0.19, 0.22, a)); co[i * 3] = Math.sign(x) * lerp(a, armX(a), wz); }

// ---------- rest bones follow ----------
for (const o of S.objects) o.select_set(false); C.view_layer.objects.active = arm; arm.select_set(true);
bpy.ops.object.mode_set({mode: 'EDIT'});
const EB = arm.data.edit_bones, wrist = {};
for (const sg of [1, -1]) { const sfx = sg > 0 ? '_l' : '_r';
  const mapArm = p => [sg * armX(Math.abs(p[0])), p[1], p[2]];
  const Wp = mapArm([...EB.get('hand' + sfx).head]); wrist[sfx] = Wp;
  const sh = p => [Wp[0] + (p[0] - Wp[0]) * P.HAND, Wp[1] + (p[1] - Wp[1]) * P.HAND, Wp[2] + (p[2] - Wp[2]) * P.HAND];
  { const cl = EB.get('clavicle' + sfx), h = [...cl.head], t = [...cl.tail], k = (P.XS1 + 0.006 - Math.abs(h[0])) / (Math.abs(t[0]) - Math.abs(h[0])); cl.tail = [h[0] + (t[0] - h[0]) * k, h[1] + (t[1] - h[1]) * k, h[2] + (t[2] - h[2]) * k]; }
  for (const b of EB) { const nm = b.name; if (!nm.endsWith(sfx)) continue; const fin = /^(index|middle|ring|pinky|thumb)/.test(nm);
    if (!fin && !/^(upperarm|lowerarm|hand)/.test(nm)) continue; const h = mapArm([...b.head]), t = mapArm([...b.tail]);
    if (fin) { b.head = sh(h); b.tail = sh(t); } else if (nm.startsWith('hand')) { b.head = h; b.tail = sh(t); } else { b.head = h; b.tail = t; } }
}
{ const hb = EB.get('Head'), h = [...hb.head], t = [...hb.tail]; hb.tail = [h[0] + (t[0] - h[0]) * P.HS, h[1] + (t[1] - h[1]) * P.HS, h[2] + (t[2] - h[2]) * P.HS]; }
bpy.ops.object.mode_set({mode: 'OBJECT'});

// ---------- E. smaller hands (by hand and finger weights, about the wrist) ----------
for (const sg of [1, -1]) { const sfx = sg > 0 ? '_l' : '_r', Wp = wrist[sfx], set = new Set();
  GN.forEach((n, g) => { if (n.endsWith(sfx) && /^(hand|index|middle|ring|pinky|thumb)/.test(n)) set.add(g); });
  for (let i = 0; i < nv; i++) { if (co[i * 3] * sg < 0.3) continue; let wh = 0; for (const [g, w] of W[i]) if (set.has(g)) wh += w; if (wh <= 0) continue; const f = lerp(1, P.HAND, clamp(wh));
    for (let k = 0; k < 3; k++) co[i * 3 + k] = Wp[k] + (co[i * 3 + k] - Wp[k]) * f; } }
writeCo(body, co);
for (const nm of ['sharp_edge', 'sharp_face']) { const at = body.data.attributes.get(nm); if (at) { try { body.data.attributes.remove(at); } catch (e) { notes.push(nm + ': ' + String(e).slice(0, 80)); } } }
body.data.shade_smooth(); cap.data.shade_smooth();

// ---------- landmarks for the later stages ----------
const f4 = a => a.map(x => +x.toFixed(4));
let top = -9, chin = 9; for (let i = 0; i < nv; i++) { const z = co[i * 3 + 2]; if (z > top) top = z; if (wH[i] > 0.6 && co[i * 3 + 1] < -0.05 && Math.abs(co[i * 3]) < 0.01 && z < chin) chin = z; }
const LM = {P, nv, top: +top.toFixed(4), chin: +chin.toFixed(4), eye: f4(hs([0.0338, -0.0659, 1.6985])), eyeR: +(0.015 * P.HS).toFixed(5), mouthZ: +hs([0, 0, ZM])[2].toFixed(4),
  eyesRest: f4(hs([0, -0.085, 1.715])), wristL: f4(wrist._l), noseTip: f4(hs([0, -0.1178, 1.6605])), browZ: +hs([0, 0, 1.728])[2].toFixed(4),
  bones: Object.fromEntries(['upperarm_l', 'lowerarm_l', 'hand_l', 'middle_03_l', 'clavicle_l', 'Head', 'neck_01', 'thigh_l', 'calf_l', 'foot_l'].map(n => [n, [f4([...arm.data.bones.get(n).head_local]), f4([...arm.data.bones.get(n).tail_local])]]))};
{ let mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], co[i * 3 + k]); mx[k] = Math.max(mx[k], co[i * 3 + k]); } LM.bbMin = f4(mn); LM.bbMax = f4(mx); }
// widths of the visible head and neck, for the collar and the hair
LM.neckW = []; for (const z of [1.50, 1.52, 1.54, 1.56, 1.58, 1.60]) { let mxx = 0, yf = 9, yb = -9; for (let i = 0; i < nv; i++) { if (Math.abs(co[i * 3 + 2] - z) > 0.008 || Math.abs(co[i * 3]) > 0.075 || wH[i] > 0.85) continue; mxx = Math.max(mxx, Math.abs(co[i * 3])); yf = Math.min(yf, co[i * 3 + 1]); yb = Math.max(yb, co[i * 3 + 1]); } LM.neckW.push([z, +mxx.toFixed(3), +yf.toFixed(3), +yb.toFixed(3)]); }
// wrist section, for the shirt cuff
{ let y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < nv; i++) { const x = co[i * 3]; if (x < 0.676 || x > 0.700) continue; y0 = Math.min(y0, co[i * 3 + 1]); y1 = Math.max(y1, co[i * 3 + 1]); z0 = Math.min(z0, co[i * 3 + 2]); z1 = Math.max(z1, co[i * 3 + 2]); } LM.wristBox = f4([y0, y1, z0, z1]); }
{ let mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < nv; i++) { if (co[i * 3] < 0.694) continue; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], co[i * 3 + k]); mx[k] = Math.max(mx[k], co[i * 3 + k]); } } LM.handBox = [f4(mn), f4(mx)]; }
{ let mn = [9, 9, 9], mx = [-9, -9, -9]; for (let i = 0; i < nv; i++) { if (co[i * 3] < 0.02 || co[i * 3 + 2] > 0.09) continue; for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], co[i * 3 + k]); mx[k] = Math.max(mx[k], co[i * 3 + k]); } } LM.footBox = [f4(mn), f4(mx)]; }
arm['eyes_rest'] = LM.eyesRest;
fs.write('ck/landmarks.json', JSON.stringify(LM, null, 1));
await ba.session.save({path: params.save});
return {nv0, nv, polys: body.data.polygons.length, notes, LM};
