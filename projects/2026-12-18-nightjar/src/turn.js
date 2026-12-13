// Turnaround and head close-ups of the built character, lit like the model sheet, for comparing with it.
await ba.session.open({path: params.char});
const S = C.scene, rad = d => d * Math.PI / 180;
S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = 24;
S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None';
S['boil'] = 0.5;
const arm = D.objects.get('Armature'), act = D.actions.get(params.action ?? 'Idle_Loop');
if (!arm.animation_data) arm.animation_data_create();
arm.animation_data.action = act; if (act.slots.length) arm.animation_data.action_slot = act.slots[0];
S.frame_set(params.frame ?? 10);
if (params.rest) { arm.data.pose_position = 'REST'; C.view_layer.update(); }
const w = D.worlds.new('Slate'); w.use_nodes = true; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.016, 0.017, 0.027, 1]; S.world = w;
const sun = (name, e, rx, rz, col = [1, 0.9, 0.78]) => { const ld = D.lights.new(name, 'SUN'); ld.energy = e; ld.color = col; ld.angle = 0.15; const o = D.objects.new(name, ld); S.collection.objects.link(o); o.rotation_euler = [rad(rx), 0, rad(rz)]; return o; };
const key = sun('Key', params.key ?? 3.6, 62, 0), rim = sun('Rim', params.rim ?? 4.5, 70, 0, [1, 0.72, 0.45]), fill = sun('Fill', 0.5, 80, 0);
const cd = D.cameras.new('TC'), cam = D.objects.new('TC', cd); S.collection.objects.link(cam); S.camera = cam;
const out = [];
async function shot(name, az, target, dist, lens, w, h) {
  const a = rad(az); cam.location = [target[0] + dist * Math.sin(a), target[1] - dist * Math.cos(a), target[2]];
  cam.rotation_euler = [Math.PI / 2, 0, a]; cd.lens = lens;
  key.rotation_euler = [rad(62), 0, a + rad(-38)]; rim.rotation_euler = [rad(72), 0, a + rad(150)]; fill.rotation_euler = [rad(80), 0, a + rad(50)];
  S.render.resolution_x = w; S.render.resolution_y = h;
  const r = await ba.render.frame({path: `${params.out}/${name}.png`, percentage: 100}); out.push([name, +r.stats.mean_luma.toFixed(3)]);
}
if (params.rest) { await shot('rest_front', 0, [0, 0.02, 1.2], 9.5, 110, 1400, 800); return out; }
for (const [n, az] of [['b_front', 0], ['b_34', 40], ['b_side', 90], ['b_back', 180]]) await shot(n, az, [0, 0.02, 0.93], 9.5, 150, 560, 1080);
for (const [n, az] of [['h_front', 0], ['h_34', 40], ['h_side', 90], ['h_back', 180]]) await shot(n, az, [0, 0.01, 1.66], 3.4, 150, 640, 640);
return out;
