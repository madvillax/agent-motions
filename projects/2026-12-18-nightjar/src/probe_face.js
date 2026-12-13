// Probe: weld the base body, list what open borders remain, and show the eye and mouth topology as wireframe close-ups.
await ba.session.open({path: params.src});
const S = C.scene, arm = D.objects.get('Armature'), body = D.objects.get('SuperHero_Male'), out = {};
arm.data.pose_position = 'REST';
for (const n of ['Mannequin', 'Armature.003', 'full', 'face', 'threeq', 'side', 'Key', 'Hair_SimpleParted', 'Eyebrows_Regular']) { const o = D.objects.get(n); if (o) D.objects.remove(o, {do_unlink: true}); }
out.before = body.data.vertices.length;
out.attrs = body.data.attributes.map(a => a.name + ':' + a.domain + ':' + a.data_type);
const r = await ba.mesh.bmesh_ops({object: body.name, ops: [{op: 'merge_by_distance', distance: 0.00002}]});
const me = body.data; out.after = me.vertices.length; out.polys = me.polygons.length;
const nv = me.vertices.length, co = new Float32Array(nv * 3); me.vertices.foreach_get('co', co);
const ne = me.edges.length, ev = new Int32Array(ne * 2); me.edges.foreach_get('vertices', ev);
const nl = me.loops.length, le = new Int32Array(nl); me.loops.foreach_get('edge_index', le);
const cnt = new Uint8Array(ne); for (let i = 0; i < nl; i++) cnt[le[i]]++;
const adj = new Map(); let nb = 0;
for (let e = 0; e < ne; e++) if (cnt[e] === 1) { nb++; const a = ev[e * 2], b = ev[e * 2 + 1]; (adj.get(a) ?? adj.set(a, []).get(a)).push(b); (adj.get(b) ?? adj.set(b, []).get(b)).push(a); }
const seen = new Set(), loops = [];
for (const s of adj.keys()) { if (seen.has(s)) continue; const st = [s], vs = []; seen.add(s); while (st.length) { const v = st.pop(); vs.push(v); for (const w of adj.get(v)) if (!seen.has(w)) { seen.add(w); st.push(w); } }
  let mn = [9, 9, 9], mx = [-9, -9, -9]; for (const v of vs) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], co[v * 3 + k]); mx[k] = Math.max(mx[k], co[v * 3 + k]); }
  loops.push({n: vs.length, mn: mn.map(x => +x.toFixed(3)), mx: mx.map(x => +x.toFixed(3)), vs}); }
out.boundaryEdges = nb; out.loops = loops.map(l => [l.n, l.mn, l.mx]);
// Head-group weights against height, and which groups touch the head and neck
const gi = body.vertex_groups.get('Head').index, gn = body.vertex_groups.get('neck_01').index; const rows = {};
for (let i = 0; i < nv; i++) { const z = co[i * 3 + 2]; if (z < 1.50 || Math.abs(co[i * 3]) > 0.12) continue; let wh = 0, wn = 0; for (const e of me.vertices[i].groups) { if (e.group === gi) wh = e.weight; if (e.group === gn) wn = e.weight; }
  const k = (Math.floor(z * 50) / 50).toFixed(2); const r2 = (rows[k] ||= [9, -9, 9, -9, 0]); r2[0] = Math.min(r2[0], wh); r2[1] = Math.max(r2[1], wh); r2[2] = Math.min(r2[2], wn); r2[3] = Math.max(r2[3], wn); r2[4]++; }
out.headW = Object.keys(rows).sort().map(k => [k, ...rows[k].map(x => +x.toFixed(2))]);
// vertices around the left eye, in eye-centred coordinates (mm): x right, z up, depth forward
const E = [0.0338, -0.0659, 1.6985]; const near = [];
for (let i = 0; i < nv; i++) { const dx = co[i * 3] - E[0], dy = co[i * 3 + 1] - E[1], dz = co[i * 3 + 2] - E[2]; if (Math.abs(dx) < 0.03 && Math.abs(dz) < 0.026 && dy < 0.005) near.push([Math.round(dx * 1000), Math.round(dz * 1000), Math.round(-dy * 1000), +Math.hypot(dx, dy, dz).toFixed(4)]); }
near.sort((a, b) => a[3] - b[3]); out.eyeNearCount = near.length; out.eyeNearest = near.slice(0, 70).map(a => a.slice(0, 3).join(',') + ':' + Math.round(a[3] * 1000));
// mouth line: vertices with |z - 1.623| < 0.004 near the front
const mouth = []; for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2]; if (Math.abs(z - 1.623) < 0.0035 && y < -0.06 && Math.abs(x) < 0.04) mouth.push([+(x * 1000).toFixed(1), +(y * 1000).toFixed(1), +(z * 1000).toFixed(1)]); }
mouth.sort((a, b) => a[0] - b[0]); out.mouth = mouth.map(a => a.join(','));
// wireframe close-ups
const grey = D.materials.new('Grey'); grey.use_nodes = true; grey.node_tree.nodes.get('Principled BSDF').inputs.get('Base Color').default_value = [0.75, 0.75, 0.75, 1];
const blk = D.materials.new('Blk'); blk.use_nodes = true; { const nt = blk.node_tree; for (const n of Array.from(nt.nodes)) nt.nodes.remove(n); const o = nt.nodes.new('ShaderNodeOutputMaterial'), e = nt.nodes.new('ShaderNodeEmission'); e.inputs.get('Color').default_value = [0.02, 0.02, 0.05, 1]; nt.links.new(e.outputs.get('Emission'), o.inputs.get('Surface')); }
body.data.materials.clear(); body.data.materials.append(grey);
const wf = body.copy(); wf.data = body.data.copy(); S.collection.objects.link(wf); wf.data.materials.clear(); wf.data.materials.append(blk);
const wm = wf.modifiers.new('W', 'WIREFRAME'); wm.thickness = 0.00035; wm.use_replace = true;
S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 16; S.view_settings.view_transform = 'Standard';
const w = D.worlds.new('G'); w.use_nodes = true; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.25, 0.25, 0.27, 1]; S.world = w;
const ld = D.lights.new('K', 'SUN'); ld.energy = 3; const lo = D.objects.new('K', ld); S.collection.objects.link(lo); lo.rotation_euler = [1.0, 0, -0.5];
const cd = D.cameras.new('PC'), cam = D.objects.new('PC', cd); S.collection.objects.link(cam); S.camera = cam; cd.type = 'ORTHO';
async function shot(name, c, az, scale, wd, ht) { const a = az * Math.PI / 180; cam.location = [c[0] + 2 * Math.sin(a), c[1] - 2 * Math.cos(a), c[2]]; cam.rotation_euler = [Math.PI / 2, 0, a]; cd.ortho_scale = scale; S.render.resolution_x = wd; S.render.resolution_y = ht; await ba.render.frame({path: `${params.out}/${name}.png`, percentage: 100}); }
await shot('w_eye', [0.034, 0, 1.70], 0, 0.085, 1000, 760);
await shot('w_eye34', [0.034, 0, 1.70], 50, 0.085, 1000, 760);
await shot('w_face', [0, 0, 1.675], 0, 0.21, 1000, 1100);
await shot('w_side', [0, 0, 1.675], 90, 0.26, 1000, 900);
await shot('w_hand', [0.80, 0.04, 1.42], 0, 0.30, 1100, 620);
return out;
