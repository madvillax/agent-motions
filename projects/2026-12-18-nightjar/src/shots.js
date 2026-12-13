// Stills of the rigged character: model-sheet views and rig tests, many shots from one open file.
// params: file, out, shots [{name, az, el, target, dist, lens, w, h, props{}, pose{}, gun, ctl{name: [x,y,z]}, key, fill, rim, keyAz, keyEl, fillAz, rimAz, bg}], kuw, samples, bg
import { sheetPose, rad } from './ch_util.js';
await ba.session.open({path: params.file});
const S = C.scene, arm = D.objects.get('Armature');
S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = params.samples ?? 32; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None';
S['boil'] = 0.5; S.render.film_transparent = false;
const w = D.worlds.new('Slate'); w.use_nodes = true; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = params.bg ?? [0.0176, 0.0159, 0.0212, 1]; S.world = w;
const sun = (name, col) => { const ld = D.lights.new(name, 'SUN'); ld.color = col; ld.angle = 0.2; const o = D.objects.new(name, ld); S.collection.objects.link(o); return o; };
const key = sun('Key', [1, 0.9, 0.78]), fill = sun('Fill', [1, 0.86, 0.76]), rim = sun('Rim', [1, 0.72, 0.45]);
const cd = D.cameras.new('TC'), cam = D.objects.new('TC', cd); S.collection.objects.link(cam); S.camera = cam;
if ((params.kuw ?? 0) > 0) { const t = D.node_groups.new('Paint', 'CompositorNodeTree'); t.interface.new_socket({name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor'});
  const rl = t.nodes.new('CompositorNodeRLayers'), k = t.nodes.new('CompositorNodeKuwahara'), out = t.nodes.new('NodeGroupOutput'); k.inputs.get('Size').default_value = params.kuw;
  t.links.new(rl.outputs.get('Image'), k.inputs.get('Image')); t.links.new(k.outputs.get('Image'), out.inputs.get('Image')); S.compositing_node_group = t; S.render.use_compositing = true; }
const PROPS = String(arm['rig_props'] ?? '').split(',').filter(Boolean), CTL0 = {}, out = [];
for (const o of D.objects) if (o.name.startsWith('CTL_')) CTL0[o.name] = [...o.location];
for (const sh of params.shots) {
  sheetPose(arm, sh.pose ?? {});
  for (const p of PROPS) arm[p] = 0; for (const k in (sh.props ?? {})) arm[k] = sh.props[k];
  for (const n in CTL0) D.objects.get(n).location = (sh.ctl ?? {})[n] ?? CTL0[n];
  for (const o of D.objects) if (o.name.startsWith('Gun_')) o.hide_render = !(sh.gun ?? false);
  try { arm.update_tag(); } catch (e) {}
  S.frame_set(1); C.view_layer.update();
  const a = rad(sh.az ?? 0), e = rad(sh.el ?? 0), t = sh.target, dist = sh.dist;
  cam.location = [t[0] + dist * Math.sin(a) * Math.cos(e), t[1] - dist * Math.cos(a) * Math.cos(e), t[2] + dist * Math.sin(e)]; cam.rotation_euler = [Math.PI / 2 - e, 0, a]; cd.lens = sh.lens ?? 150;
  w.node_tree.nodes.get('Background').inputs.get('Color').default_value = sh.bg ?? params.bg ?? [0.0176, 0.0159, 0.0212, 1];
  key.data.energy = sh.key ?? 3.4; fill.data.energy = sh.fill ?? 0.9; rim.data.energy = sh.rim ?? 2.2;
  key.rotation_euler = [rad(sh.keyEl ?? 58), 0, a + rad(sh.keyAz ?? -35)]; fill.rotation_euler = [rad(78), 0, a + rad(sh.fillAz ?? 55)]; rim.rotation_euler = [rad(74), 0, a + rad(sh.rimAz ?? 152)];
  S.render.resolution_x = sh.w ?? 700; S.render.resolution_y = sh.h ?? 800;
  const r = await ba.render.frame({path: `${params.out}/${sh.name}.png`, percentage: 100}); out.push([sh.name, +r.stats.mean_luma.toFixed(3)]);
}
return out;
