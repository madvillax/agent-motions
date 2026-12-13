// Base model survey for the model-sheet rebuild: bones, keyed channels, open edge loops, face profile,
// hands, plus clay views of the bare head. Read-only (nothing is saved).
await ba.session.open({path: params.src});
const S = C.scene, arm = D.objects.get('Armature'), body = D.objects.get('SuperHero_Male'), eyes = D.objects.get('Eyes'), brows = D.objects.get('Eyebrows_Regular'), hair = D.objects.get('Hair_SimpleParted');
const me = body.data, nv = me.vertices.length, co = new Float32Array(nv * 3); me.vertices.foreach_get('co', co);
const f3 = (a) => Array.from(a).map(x => +(+x).toFixed(4)), out = {};
out.bones = arm.data.bones.map(b => b.name).join(' ');
const acts = Array.from(D.actions); out.actions = acts.map(a => a.name).join(' ');
try { const a0 = D.actions.get('Idle_Loop'), fcs = a0.layers.get(0).strips.get(0).channelbag(a0.slots.get(0)).fcurves, kinds = {};
  for (const fc of fcs) { const m = fc.data_path.match(/pose\.bones\["(.+)"\]\.(\w+)/); if (!m) { kinds[fc.data_path] = [fc.data_path]; continue; } (kinds[m[2]] ||= []).includes(m[1]) || kinds[m[2]].push(m[1]); }
  out.keyed = Object.fromEntries(Object.entries(kinds).map(([k, v]) => [k, v.length > 6 ? v.length : v.join(',')])); } catch (e) { out.keyedErr = String(e).slice(0, 200); }
// open edge loops
const ne = me.edges.length, ev = new Int32Array(ne * 2); me.edges.foreach_get('vertices', ev);
const nl = me.loops.length, le = new Int32Array(nl); me.loops.foreach_get('edge_index', le);
const cnt = new Uint8Array(ne); for (let i = 0; i < nl; i++) cnt[le[i]]++;
const par = new Int32Array(nv).map((_, i) => i), find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
const bv = new Set(); for (let e = 0; e < ne; e++) if (cnt[e] === 1) { const a = ev[e * 2], b = ev[e * 2 + 1]; bv.add(a); bv.add(b); par[find(a)] = find(b); }
const cl = {}; for (const v of bv) (cl[find(v)] ||= []).push(v);
out.loops = Object.values(cl).map(vs => { const mn = [9, 9, 9], mx = [-9, -9, -9]; for (const v of vs) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], co[v * 3 + k]); mx[k] = Math.max(mx[k], co[v * 3 + k]); } return {n: vs.length, min: f3(mn), max: f3(mx)}; });
out.polys = me.polygons.length; out.uv = me.uv_layers.map(u => u.name).join(','); out.headVerts = 0; for (let i = 0; i < nv; i++) if (co[i * 3 + 2] > 1.56) out.headVerts++;
// midline profile (front y per height) and face widths
out.profile = []; out.width = [];
for (let z = 1.56; z <= 1.815; z += 0.01) { let yf = 9, xm = 0, xf = 0, yb = -9;
  for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], zz = co[i * 3 + 2]; if (Math.abs(zz - z) > 0.006) continue;
    if (Math.abs(x) < 0.008) { yf = Math.min(yf, y); yb = Math.max(yb, y); } if (Math.abs(x) < 0.13) { xm = Math.max(xm, Math.abs(x)); if (y < -0.02) xf = Math.max(xf, Math.abs(x)); } }
  out.profile.push([+z.toFixed(2), +yf.toFixed(3), +yb.toFixed(3)]); out.width.push([+z.toFixed(2), +xm.toFixed(3), +xf.toFixed(3)]); }
const bnd = (ob, pred = () => true) => { const m = ob.data, n = m.vertices.length, c = new Float32Array(n * 3); m.vertices.foreach_get('co', c); const mn = [9, 9, 9], mx = [-9, -9, -9]; let k = 0;
  for (let i = 0; i < n; i++) { if (!pred(c[i * 3], c[i * 3 + 1], c[i * 3 + 2])) continue; k++; for (let j = 0; j < 3; j++) { mn[j] = Math.min(mn[j], c[i * 3 + j]); mx[j] = Math.max(mx[j], c[i * 3 + j]); } } return {n: k, min: f3(mn), max: f3(mx)}; };
out.eyeL = bnd(eyes, (x) => x > 0); out.eyeR = bnd(eyes, (x) => x < 0); out.brows = bnd(brows, (x) => x > 0); out.hair = bnd(hair);
out.eyeMat = eyes.data.materials.map(m => m.name).join(','); out.eyeUV = eyes.data.uv_layers.map(u => u.name).join(',');
out.objs = D.objects.map(o => `${o.name}:${o.type}:${o.parent ? o.parent.name : '-'}`).join(' ');
out.armMat = f3([].concat(...Array.from(arm.matrix_world).map(r => Array.from(r))));
// hand (left, +x)
out.hand = bnd(body, (x) => x > 0.70); out.handW = [];
for (let x = 0.70; x <= 0.91; x += 0.02) { let y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < nv; i++) { if (Math.abs(co[i * 3] - x) > 0.008) continue; y0 = Math.min(y0, co[i * 3 + 1]); y1 = Math.max(y1, co[i * 3 + 1]); z0 = Math.min(z0, co[i * 3 + 2]); z1 = Math.max(z1, co[i * 3 + 2]); } out.handW.push([+x.toFixed(2), +y0.toFixed(3), +y1.toFixed(3), +z0.toFixed(3), +z1.toFixed(3)]); }
out.ears = bnd(body, (x, y, z) => x > 0.078 && z > 1.6 && z < 1.76);
const bl = (n) => { const b = arm.data.bones.get(n); return b ? [f3(b.head_local), f3(b.tail_local)] : null; };
out.bl = {Head: bl('Head'), neck_01: bl('neck_01'), clavicle_l: bl('clavicle_l'), upperarm_l: bl('upperarm_l'), hand_l: bl('hand_l'), index_03_l: bl('index_03_l'), middle_03_l: bl('middle_03_l'), thumb_03_l: bl('thumb_03_l')};
// clay views of the bare head
if (params.out) {
  arm.data.pose_position = 'REST'; hair.hide_render = true; brows.hide_render = !!params.noBrows; C.view_layer.update();
  S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 16; S.view_settings.view_transform = 'Standard';
  const clay = D.materials.new('Clay'); clay.use_nodes = true; { const nt = clay.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n); const o = nt.nodes.new('ShaderNodeOutputMaterial'), d = nt.nodes.new('ShaderNodeBsdfDiffuse'); d.inputs.get('Color').default_value = [0.62, 0.6, 0.58, 1]; nt.links.new(d.outputs.get('BSDF'), o.inputs.get('Surface')); }
  body.data.materials.clear(); body.data.materials.append(clay);
  const w = D.worlds.new('W'); w.use_nodes = true; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.12, 0.12, 0.13, 1]; S.world = w;
  const rad = (d) => d * Math.PI / 180;
  const sun = (e, rx, rz) => { const ld = D.lights.new('s', 'SUN'); ld.energy = e; ld.angle = 0.3; const o = D.objects.new('s', ld); S.collection.objects.link(o); o.rotation_euler = [rad(rx), 0, rad(rz)]; return o; };
  const k = sun(3.2, 55, -35), fl = sun(0.9, 75, 60);
  const cd = D.cameras.new('c'), cam = D.objects.new('c', cd); S.collection.objects.link(cam); S.camera = cam; cd.type = 'ORTHO';
  const shot = async (name, az, tgt, scale, w2, h2) => { const a = rad(az); cd.ortho_scale = scale; cam.location = [tgt[0] + 3 * Math.sin(a), tgt[1] - 3 * Math.cos(a), tgt[2]]; cam.rotation_euler = [Math.PI / 2, 0, a];
    k.rotation_euler = [rad(55), 0, a + rad(-35)]; fl.rotation_euler = [rad(75), 0, a + rad(60)]; S.render.resolution_x = w2; S.render.resolution_y = h2; await ba.render.frame({path: `${params.out}/${name}.png`, percentage: 100}); };
  await shot('head_front', 0, [0, 0, 1.69], 0.30, 800, 800); await shot('head_34', 40, [0, 0, 1.69], 0.30, 800, 800); await shot('head_side', 90, [0, 0.01, 1.69], 0.30, 800, 800);
  await shot('hand_top', 0, [0.80, 0.07, 1.45], 0.30, 800, 500);
}
return out;
