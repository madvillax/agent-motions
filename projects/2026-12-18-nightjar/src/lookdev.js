// Look-dev round: one hero frame of Silas at dusk, to settle the paint look before the film.
import { Vector } from 'mathutils';
import { hex, flat, blob, box, empty, rad } from './nj.js';
import { SILAS, build } from './chars.js';

const SRC = params.src;
await ba.session.reset({ width: 1920, height: 1080, fps: 30 });
const S = C.scene;
S.render.engine = 'BLENDER_EEVEE';
S.eevee.taa_render_samples = 64;
S.view_settings.view_transform = 'Standard';
S.view_settings.look = 'None';
S.render.filter_size = 0.9;
S.frame_start = 1;
S.frame_end = 1;

const world = D.worlds.new('World');
world.use_nodes = true;
world.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0, 0, 0, 1];
world.node_tree.nodes.get('Background').inputs.get('Strength').default_value = 0;
S.world = world;

// key sun, upper left front, hard shadows
const sunD = D.lights.new('Key', 'SUN');
sunD.energy = 3.2;
sunD.angle = 0;
const sun = D.objects.new('Key', sunD);
sun.rotation_euler = Vector([0.82, 0.38, -0.5]).to_track_quat('-Z', 'Y').to_euler();
const tried = {};
for (const [k, v] of [['shadow_maximum_resolution', 0.0002], ['use_shadow_jitter', false]]) { try { sunD[k] = v; tried[k] = 'ok'; } catch (e) { tried[k] = String(e).slice(0, 80); } }
for (const [k, v] of [['shadow_resolution_scale', 1.0], ['shadow_ray_count', 2], ['shadow_step_count', 8]]) { try { S.eevee[k] = v; tried[k] = 'ok'; } catch (e) { tried[k] = String(e).slice(0, 80); } }
S.collection.objects.link(sun);

// dusk field backdrop: painted bands, blurred by depth of field
const bands = [['#8e9099', 3.2, 1.6], ['#c3a7a2', 2.0, 0.6], ['#dccfbc', 1.45, 0.35], ['#c9b08f', 1.2, 0.18], ['#94744a', 0.85, 0.3], ['#6f5634', 0.2, 0.7]];
bands.forEach(([c, z, h], i) => {
  box(`Sky${i}`, [0, 9, z], [9, 0.05, h], flat(`Sky${i}`, c), { shadow: false });
});
const bush = flat('Bush', '#3f3a26');
[[2.6, 8.4, 1.25, 0.9], [3.6, 8.2, 1.1, 0.6], [-3.5, 8.3, 1.0, 0.45], [1.6, 8.5, 1.0, 0.35]].forEach(([x, y, z, r], i) => blob(`Bush${i}`, [x, y, z], [r, 0.2, r * 0.8], bush, { shadow: false }));

const { root, head } = build(SILAS, { loc: [0, 0, 1.45], rot: -20, headRot: [5, 0, -22] });

const camD = D.cameras.new('Cam');
camD.lens = 85;
camD.dof.use_dof = true;
camD.dof.aperture_fstop = 1.4;
camD.dof.focus_object = head;
const cam = D.objects.new('Cam', camD);
cam.location = [-0.62, -2.45, 1.7];
S.collection.objects.link(cam);
S.camera = cam;
const tgt = Vector([-0.22, 0, 1.56]);
cam.rotation_euler = tgt.sub(Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler();

await ba.session.save({ path: `${SRC}/lookdev.blend` });
const still = await ba.render.frame({ path: `${SRC}/../stills/lookdev-05.png` });
return { tried, luma: still.stats.mean_luma, objects: S.objects.length };
