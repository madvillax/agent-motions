// Model-sheet views of a checkpoint in the sheet's standing pose, lit softly like the sheet's turnaround.
// params: file, out, views [[name, azimuth, target, distance, lens, w, h]], pose {..}, key/fill/rim, kuw, props {..}
import { sheetPose, rad } from './ch_util.js';
await ba.session.open({path: params.file});
const S = C.scene, arm = D.objects.get('Armature');
S.render.engine = 'BLENDER_EEVEE'; S.eevee.taa_render_samples = params.samples ?? 32; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None';
S['boil'] = 0.5; S.render.film_transparent = false;
if (params.action) { const act = D.actions.get(params.action); if (!arm.animation_data) arm.animation_data_create(); arm.animation_data.action = act; if (act.slots.length) arm.animation_data.action_slot = act.slots[0]; S.frame_set(params.frame ?? 10); }
else if (params.rest) arm.data.pose_position = 'REST'; else sheetPose(arm, params.pose ?? {});
for (const k in (params.props ?? {})) arm[k] = params.props[k];
const w = D.worlds.new('Slate'); w.use_nodes = true; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.0176, 0.0159, 0.0212, 1]; S.world = w;
const sun = (name, e, col) => { const ld = D.lights.new(name, 'SUN'); ld.energy = e; ld.color = col; ld.angle = 0.2; const o = D.objects.new(name, ld); S.collection.objects.link(o); return o; };
const key = sun('Key', params.key ?? 3.4, [1, 0.9, 0.78]), fill = sun('Fill', params.fill ?? 0.9, [1, 0.86, 0.76]), rim = sun('Rim', params.rim ?? 2.2, [1, 0.72, 0.45]);
const cd = D.cameras.new('TC'), cam = D.objects.new('TC', cd); S.collection.objects.link(cam); S.camera = cam;
if ((params.kuw ?? 0) > 0) { const t = D.node_groups.new('Paint', 'CompositorNodeTree'); t.interface.new_socket({name: 'Image', in_out: 'OUTPUT', socket_type: 'NodeSocketColor'});
  const rl = t.nodes.new('CompositorNodeRLayers'), k = t.nodes.new('CompositorNodeKuwahara'), out = t.nodes.new('NodeGroupOutput'); k.inputs.get('Size').default_value = params.kuw;
  t.links.new(rl.outputs.get('Image'), k.inputs.get('Image')); t.links.new(k.outputs.get('Image'), out.inputs.get('Image')); S.compositing_node_group = t; S.render.use_compositing = true; }
C.view_layer.update();
const out = [], KA = params.keyAz ?? -35, KE = params.keyEl ?? 58;
for (const [name, az, target, dist, lens, wd, ht, elev] of params.views) {
  const a = rad(az), e = rad(elev ?? 0); cam.location = [target[0] + dist * Math.sin(a) * Math.cos(e), target[1] - dist * Math.cos(a) * Math.cos(e), target[2] + dist * Math.sin(e)]; cam.rotation_euler = [Math.PI / 2 - e, 0, a]; cd.lens = lens;
  key.rotation_euler = [rad(KE), 0, a + rad(KA)]; fill.rotation_euler = [rad(78), 0, a + rad(55)]; rim.rotation_euler = [rad(74), 0, a + rad(152)];
  S.render.resolution_x = wd; S.render.resolution_y = ht;
  const r = await ba.render.frame({path: `${params.out}/${name}.png`, percentage: 100}); out.push([name, +r.stats.mean_luma.toFixed(3)]);
}
return out;
