const out = {}; const r = v => [...v].map(x => +x.toFixed(3));
for (const f of params.frames) { C.scene.frame_set(f); const a = D.objects.get('Armature');
  out[f] = {cam: C.scene.camera.name, arm: r(a.matrix_world.translation), pelvis: r(a.matrix_world.matmul(a.pose.bones.get('pelvis').matrix).translation), camLoc: r(C.scene.camera.matrix_world.translation), tgt: r(D.objects.get('Tgt1').matrix_world.translation)}; }
return out;
