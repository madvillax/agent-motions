// Dress the base character: tuxedo shell from the body's own surface, bow tie, pistol, painted materials.
import { paint, boneBox, suitMask, outline, PAL } from './c3d.js';
await ba.session.open({path: params.src});
const sc = C.scene;
for (const a of D.actions) a.use_fake_user = true;   // keep the motion library when its mannequin is removed
const arm = D.objects.get('Armature'), body = D.objects.get('SuperHero_Male');
const hair = D.objects.get('Hair_SimpleParted'), brows = D.objects.get('Eyebrows_Regular'), eyes = D.objects.get('Eyes');
for (const n of ['Mannequin', 'Armature.003', 'full', 'face', 'threeq', 'side', 'Key']) { const o = D.objects.get(n); if (o) D.objects.remove(o, {do_unlink: true}); }

const me = body.data, nv = me.vertices.length;
const X = [], Y = [], Z = [];
for (const v of me.vertices) { X.push(v.co[0]); Y.push(v.co[1]); Z.push(v.co[2]); }
const ax = i => Math.abs(X[i]);
const keepSkin = i => (ax(i) < 0.12 && Z[i] > 1.485) || ax(i) > 0.695;
const cloth = i => !((ax(i) < 0.12 && Z[i] > 1.535) || ax(i) > 0.712);

// suit: a copy of the body, masked to the clothed region, smoothed (hides muscle definition) and pushed out
const suit = body.copy(); suit.data = me.copy(); suit.name = 'Suit'; sc.collection.objects.link(suit);
for (const m of Array.from(suit.modifiers)) suit.modifiers.remove(m);
// jacket envelope: push torso vertices out to a smooth ellipse so the waist and muscles do not read
{
  const sv = suit.data.vertices, y0 = 0.018, ss = (a, b, t) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
  for (let i = 0; i < nv; i++) {
    const x = X[i], y = Y[i], z = Z[i];
    if (z < 0.87 || z > 1.46 || Math.abs(x) > 0.30) continue;
    const t = (z - 0.9) / 0.5, a = 0.178 + 0.03 * t, b = 0.118 + 0.012 * t;
    const dx = x, dy = y - y0, r = Math.hypot(dx, dy); if (r < 1e-5) continue;
    const c = dx / r, s = dy / r, re = 1 / Math.sqrt((c / a) ** 2 + (s / b) ** 2);
    if (re <= r) continue;
    const w = (1 - ss(1.34, 1.45, z)) * ss(0.87, 1.0, z) * (1 - ss(a - 0.01, a + 0.06, Math.abs(x)));
    const nr = r + (re - r) * w;
    sv[i].co = [c * nr, y0 + s * nr, z];
  }
  suit.data.update();
}
const idxCloth = [], idxHide = [];
for (let i = 0; i < nv; i++) { if (cloth(i)) idxCloth.push(i); if (!keepSkin(i)) idxHide.push(i); }
suit.vertex_groups.new({name: 'cloth'}).add(idxCloth, 1, 'REPLACE');
const mask = suit.modifiers.new('Mask', 'MASK'); mask.vertex_group = 'cloth';
const sm = suit.modifiers.new('Smooth', 'SMOOTH'); sm.factor = 0.5; sm.iterations = params.smoothIter ?? 10;
const dp = suit.modifiers.new('Push', 'DISPLACE'); dp.direction = 'NORMAL'; dp.strength = params.push ?? 0.017; dp.mid_level = 0;
const am = suit.modifiers.new('Armature', 'ARMATURE'); am.object = arm;
body.vertex_groups.new({name: 'hide'}).add(idxHide, 1, 'REPLACE');
const bmask = body.modifiers.new('Mask', 'MASK'); bmask.vertex_group = 'hide'; bmask.invert_vertex_group = true;
// mask must run before the armature on the body
{ const a = body.modifiers.get('Armature'); const obj = a.object; body.modifiers.remove(a); const a2 = body.modifiers.new('Armature', 'ARMATURE'); a2.object = obj; }

// materials
const M = {
  skin: paint('P_Skin', {...PAL.skin, hatch: 0.13, strokeFine: 5, strokeLen: 1.1, stroke: 0.7}), hair: paint('P_Hair', {...PAL.hair, brushScale: 14}),
  suit: paint('P_Suit', {...PAL.jacket, cols2: PAL.shirt.cols, stops2: PAL.shirt.stops, mask: suitMask}),
  gun: paint('P_Gun', {...PAL.gun, coord: 'Generated', brushScale: 6}),
  tie: paint('P_Tie', {...PAL.jacket, coord: 'Generated', brushScale: 6}),
};
const eyeImg = eyes.data.materials[0].node_tree.nodes.filter(n => n.type === 'TEX_IMAGE' && n.image && n.image.size[0] > 0)[0].image;
M.eye = paint('P_Eye', {...PAL.eye, tex: eyeImg, brush: 0.15, stroke: 0.15, hatch: 0.08, hue: 0.68, sat: 0.6});
const setMat = (ob, mats) => { ob.data.materials.clear(); for (const m of mats) ob.data.materials.append(m); };
setMat(body, [M.skin]); setMat(hair, [M.hair]); setMat(brows, [M.hair]); setMat(eyes, [M.eye]);
setMat(suit, [M.suit]);
const cnt = 0;

// liner: the same shell, unsmoothed and barely pushed out, so no seam of the suit is ever see-through
{
  const ln = body.copy(); ln.data = me.copy(); ln.name = 'SuitLiner'; sc.collection.objects.link(ln);
  for (const m of Array.from(ln.modifiers)) ln.modifiers.remove(m);
  ln.vertex_groups.new({name: 'cloth'}).add(idxCloth, 1, 'REPLACE');
  const mk = ln.modifiers.new('Mask', 'MASK'); mk.vertex_group = 'cloth';
  const d2 = ln.modifiers.new('Push', 'DISPLACE'); d2.direction = 'NORMAL'; d2.strength = 0.004; d2.mid_level = 0;
  const a2 = ln.modifiers.new('Armature', 'ARMATURE'); a2.object = arm;
  ln.data.materials.clear(); ln.data.materials.append(M.tie); ln.data.shade_smooth();
}

// waistband: closes the slit between the jacket hem and the trousers (a cummerbund)
{
  const n = 28, y0 = 0.018, V = [], Fc = [], rings = [[0.855, 0.150, 0.098], [0.93, 0.168, 0.110], [1.0, 0.172, 0.112]];
  for (const [z, a, bb] of rings) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; V.push([a * Math.cos(t), y0 + bb * Math.sin(t), z]); }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; Fc.push([r * n + i, r * n + j, (r + 1) * n + j, (r + 1) * n + i]); }
  const me2 = D.meshes.new('Waistband'); me2.from_pydata(V, [], Fc); me2.update(); me2.shade_smooth();
  const wb = D.objects.new('Waistband', me2); sc.collection.objects.link(wb); me2.materials.append(M.tie);
  const idx = (r) => Array.from({length: n}, (_, i) => r * n + i);
  wb.vertex_groups.new({name: 'pelvis'}).add(idx(0).concat(idx(1)), 1, 'REPLACE');
  wb.vertex_groups.new({name: 'spine_01'}).add(idx(2), 1, 'REPLACE');
  const md = wb.modifiers.new('Armature', 'ARMATURE'); md.object = arm; wb.parent = arm;
}

// shirt collar: a white band round the base of the neck, so the neck is not bare above the jacket
let cFront;
{
  const n = 28, V = [], Fc = [];
  const rings = [[1.502, 0.150, -0.064, 0.152], [1.530, 0.129, -0.043, 0.136], [1.556, 0.112, -0.036, 0.124]];   // z, half-width, front y, back y
  for (const [z, a, yf, yb] of rings) for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; V.push([a * Math.cos(t), (yf + yb) / 2 + (yb - yf) / 2 * Math.sin(t), z + 0.012 * Math.sin(t)]); }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < n; i++) { const k = (i + 1) % n; Fc.push([r * n + i, r * n + k, (r + 1) * n + k, (r + 1) * n + i]); }
  const me3 = D.meshes.new('Collar'); me3.from_pydata(V, [], Fc); me3.update(); me3.shade_smooth();
  const co = D.objects.new('Collar', me3); sc.collection.objects.link(co);
  me3.materials.append(paint('P_Collar', {...PAL.shirt, coord: 'Generated', brushScale: 6, hatch: 0.12}));
  const idx = (r) => Array.from({length: n}, (_, i) => r * n + i);
  co.vertex_groups.new({name: 'spine_03'}).add(idx(0), 1, 'REPLACE');
  co.vertex_groups.new({name: 'neck_01'}).add(idx(1).concat(idx(2)), 1, 'REPLACE');
  const md = co.modifiers.new('Armature', 'ARMATURE'); md.object = arm; co.parent = arm;
  cFront = rings[1][2];
}
// bow tie at the front of the collar, skinned to the upper spine
const ty = cFront - 0.016, tz = 1.512;
boneBox('Tie_Knot', arm, 'spine_03', [0, ty, tz], [0.013, 0.010, 0.016], M.tie);
boneBox('Tie_L', arm, 'spine_03', [0.040, ty + 0.004, tz], [0.031, 0.006, 0.025], M.tie, 0.18);
boneBox('Tie_R', arm, 'spine_03', [-0.040, ty + 0.004, tz], [0.031, 0.006, 0.025], M.tie, -0.18);

// pistol in the right hand (rest pose: right arm along -X, palm down, thumb towards -Y)
const g = params.gun ?? {x: -0.80, y: 0.028, z: 1.432};
boneBox('Gun_Slide', arm, 'hand_r', [g.x - 0.055, g.y, g.z], [0.095, 0.016, 0.014], M.gun);
boneBox('Gun_Grip', arm, 'hand_r', [g.x + 0.012, g.y + 0.055, g.z], [0.021, 0.050, 0.013], M.gun, -0.2);
boneBox('Gun_Guard', arm, 'hand_r', [g.x - 0.035, g.y + 0.030, g.z], [0.022, 0.012, 0.006], M.gun);

for (const o of [body, suit, hair, brows, eyes]) o.data.shade_smooth();
// eyes turn down a little so the whole iris sits in the lid opening: that reads as a direct look
{ const a = -(params.eyeUp ?? -7) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); let cy = 0, cz = 0, n = 0;
  for (const v of eyes.data.vertices) { cy += v.co[1]; cz += v.co[2]; n++; } cy /= n; cz /= n;
  for (const v of eyes.data.vertices) { const y = v.co[1] - cy, z = v.co[2] - cz; v.co = [v.co[0], cy + y * ca - z * sa, cz + y * sa + z * ca]; } }
if (params.ink ?? true) for (const o of [body, suit, hair]) outline(o, params.inkW ?? 0.0015);
await ba.session.save({path: params.save});
const neckProf = []; for (let z = 1.46; z < 1.62; z += 0.01) { let xm = 0, y0 = 9, y1 = -9; for (let i = 0; i < nv; i++) if (Math.abs(Z[i] - z) < 0.006 && ax(i) < 0.2) { xm = Math.max(xm, ax(i)); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); } neckProf.push([+z.toFixed(2), +xm.toFixed(3), +y0.toFixed(3), +y1.toFixed(3)]); }
return {neckProf, cloth: idxCloth.length, hide: idxHide.length, cnt, cFront: +cFront.toFixed(3), suitMods: suit.modifiers.map(m => m.type), bodyMods: body.modifiers.map(m => m.type)};
