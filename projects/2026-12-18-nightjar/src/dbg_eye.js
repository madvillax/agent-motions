// Front close-up of the eyes in rest pose, plus where the eye mesh sits, to check the gaze direction.
await ba.session.open({path: params.char});
const S = C.scene, out = {};
for (const o of D.objects) if (/eye/i.test(o.name) && o.type === 'MESH') {
  let mn = [9, 9, 9], mx = [-9, -9, -9];
  for (const v of o.data.vertices) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], v.co[i]); mx[i] = Math.max(mx[i], v.co[i]); }
  out[o.name] = {n: o.data.vertices.length, mn: mn.map(x => +x.toFixed(3)), mx: mx.map(x => +x.toFixed(3)), uv: o.data.uv_layers.length, mats: o.data.materials.map(m => m.name)};
}
for (const o of D.objects) if (o.type === 'ARMATURE') o.data.pose_position = 'REST';
C.view_layer.update();
const cd = D.cameras.new('DbgCam'); cd.lens = 150; const cam = D.objects.new('DbgCam', cd); S.collection.objects.link(cam);
cam.location = [0, -1.2, 1.70]; cam.rotation_euler = [Math.PI / 2, 0, 0]; S.camera = cam;
const ld = D.lights.new('DbgSun', 'SUN'); ld.energy = 3; const lo = D.objects.new('DbgSun', ld); S.collection.objects.link(lo); lo.rotation_euler = [Math.PI / 2 - 0.3, 0, 0.2];
S.render.resolution_x = 1280; S.render.resolution_y = 720;
await ba.render.frame({path: params.out, percentage: 100});
return out;
