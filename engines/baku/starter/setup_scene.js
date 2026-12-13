// Clean studio starting scene for Baku (bpy-style JavaScript, no Python).
//   ba --session <project> script.run --path "$PWD/setup_scene.js" --root "$PWD" \
//      --params '{"save":"/abs/projects/<project>/src/scene.blend","width":1920,"height":1080,"fps":30}'
// Camera 50 mm, three-point area lights, shadow-catcher floor, dark world, Cycles, AgX, 5 s.
// The JS twin of engines/blender/starter/setup_scene.py. Run it once; afterwards edit the live session.
const W = params.width ?? 1920, H = params.height ?? 1080, FPS = params.fps ?? 30;
const rad = (d) => (d * Math.PI) / 180;

await ba.session.reset({ width: W, height: H, fps: FPS });
const scene = C.scene;
scene.render.engine = "CYCLES";
scene.cycles.samples = 128;
scene.frame_start = 1;
scene.frame_end = FPS * 5;
scene.view_settings.view_transform = "AgX";

const world = D.worlds.new("World");
world.use_nodes = true;
world.node_tree.nodes.get("Background").inputs[0].default_value = [0.01, 0.01, 0.012, 1];
scene.world = world;

const camData = D.cameras.new("Camera");
camData.lens = 50;
camData.dof.use_dof = true;
camData.dof.aperture_fstop = 2.8;
const cam = D.objects.new("Camera", camData);
cam.location = [0, -6, 1.2];
cam.rotation_euler = [rad(84), 0, 0];
scene.collection.objects.link(cam);
scene.camera = cam;

function area(name, loc, rot, energy, size, color = [1, 1, 1]) {
  const d = D.lights.new(name, "AREA");
  d.energy = energy;
  d.size = size;
  d.color = color;
  const o = D.objects.new(name, d);
  o.location = loc;
  o.rotation_euler = rot.map(rad);
  scene.collection.objects.link(o);
}
area("Key", [3, -3, 4], [45, 0, 45], 800, 2.5);
area("Fill", [-4, -2, 2], [70, 0, -60], 150, 4);
area("Rim", [0, 4, 3], [-60, 0, 180], 1000, 1.5, [0.55, 0.65, 1]);

const s = 20; // a 40 m plane
const floorMesh = D.meshes.new("Floor");
floorMesh.from_pydata([[-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0]], [], [[0, 1, 2, 3]]);
const floor = D.objects.new("Floor", floorMesh);
floor.location = [0, 0, -1];
floor.is_shadow_catcher = true;
scene.collection.objects.link(floor);

if (params.save) await ba.session.save({ path: params.save });
return { ready: true, saved: params.save ?? null, objects: scene.objects.length };
