// Plain grey "clay" views of a checkpoint, to judge form without the paint shader.  params: file, out, views, rest, subsurf
await ba.session.open({path: params.file});
const S = C.scene, arm = D.objects.get('Armature'); if (params.rest ?? true) arm.data.pose_position = 'REST';
const grey = D.materials.new('Clay'); grey.use_nodes = true; { const b = grey.node_tree.nodes.get('Principled BSDF'); b.inputs.get('Base Color').default_value = [0.72, 0.70, 0.68, 1]; b.inputs.get('Roughness').default_value = 0.75; }
for (const o of S.objects) if (o.type === 'MESH' && (params.clay ?? true)) { o.data.materials.clear(); o.data.materials.append(grey); }
if (params.subsurf) { const b = D.objects.get('Body'); const sm = b.modifiers.new('Sub', 'SUBSURF'); sm.levels = params.subsurf; sm.render_levels = params.subsurf; }
S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 24; S.view_settings.view_transform = 'Standard';
const w = D.worlds.new('G'); w.use_nodes = true; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.10, 0.10, 0.115, 1]; S.world = w;
const mkSun = (n, e, rx, rz) => { const ld = D.lights.new(n, 'SUN'); ld.energy = e; ld.angle = 0.3; const o = D.objects.new(n, ld); S.collection.objects.link(o); o.rotation_euler = [rx, 0, rz]; return o; };
const key = mkSun('K', 3.2, 0.95, -0.7), fill = mkSun('F', 0.9, 1.2, 0.9);
const cd = D.cameras.new('PC'), cam = D.objects.new('PC', cd); S.collection.objects.link(cam); S.camera = cam; cd.type = 'ORTHO';
const out = [];
for (const [name, c, az, scale, wd, ht] of params.views) { const a = az * Math.PI / 180; cam.location = [c[0] + 3 * Math.sin(a), c[1] - 3 * Math.cos(a), c[2]]; cam.rotation_euler = [Math.PI / 2, 0, a]; cd.ortho_scale = scale;
  key.rotation_euler = [0.95, 0, a - 0.7]; fill.rotation_euler = [1.2, 0, a + 0.9]; S.render.resolution_x = wd; S.render.resolution_y = ht;
  const r = await ba.render.frame({path: `${params.out}/${name}.png`, percentage: 100}); out.push(name); }
return out;
