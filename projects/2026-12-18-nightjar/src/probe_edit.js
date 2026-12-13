// Probe: can the armature's rest pose be edited here (edit bones), and do pose constraints hold a value over keyed channels?
await ba.session.open({path: params.src});
const arm = D.objects.get('Armature'), out = {};
const f3 = (a) => Array.from(a).map(x => +(+x).toFixed(4));
try {
  C.view_layer.objects.active = arm; arm.select_set(true);
  out.mode0 = C.mode ?? arm.mode;
  out.r1 = String(bpy.ops.object.mode_set({mode: 'EDIT'}));
  out.mode1 = arm.mode; out.nEdit = arm.data.edit_bones.length;
  const eb = arm.data.edit_bones.get('upperarm_l'); out.before = f3(eb.head);
  const chain = ['upperarm_l', 'lowerarm_l', 'hand_l'];
  for (const n of chain) { const b = arm.data.edit_bones.get(n); b.head = [b.head[0] - 0.036, b.head[1], b.head[2]]; b.tail = [b.tail[0] - 0.036, b.tail[1], b.tail[2]]; }
  out.connected = arm.data.edit_bones.get('lowerarm_l').use_connect; out.rollBefore = +arm.data.edit_bones.get('upperarm_l').roll.toFixed(4);
  out.r2 = String(bpy.ops.object.mode_set({mode: 'OBJECT'}));
  out.after = f3(arm.data.bones.get('upperarm_l').head_local); out.afterLower = f3(arm.data.bones.get('lowerarm_l').head_local); out.afterHand = f3(arm.data.bones.get('hand_l').head_local);
  out.idx = f3(arm.data.bones.get('index_01_l').head_local);
} catch (e) { out.err = String(e).slice(0, 300); }
// object ray cast and closest point on the body
try { const body = D.objects.get('SuperHero_Male'); const r = body.ray_cast([0.03, -1, 1.72], [0, 1, 0]); out.ray = [r[0], f3(r[1]), f3(r[2])];
  const c = body.closest_point_on_mesh([0.03, -0.2, 1.72]); out.closest = [c[0], f3(c[1])]; } catch (e) { out.rayErr = String(e).slice(0, 200); }
// shape key probe
try { const body = D.objects.get('SuperHero_Male'); const b = body.shape_key_add({name: 'Basis'}); const k = body.shape_key_add({name: 'test'}); out.sk = [b.name, k.name, k.data.length, body.data.shape_keys.key_blocks.length];
  const arr = new Float32Array(k.data.length * 3); k.data.foreach_get('co', arr); arr[2] += 0.01; k.data.foreach_set('co', arr); out.skSet = +k.data[0].co[2].toFixed(4) - +b.data[0].co[2].toFixed(4);
  body['expr_test'] = 0.5; const fc = body.data.shape_keys.key_blocks.get('test').driver_add('value'); const dr = fc.driver; dr.type = 'SCRIPTED'; const v = dr.variables.new(); v.name = 'a'; v.type = 'SINGLE_PROP'; v.targets[0].id = arm; arm['expr_test'] = 0.25; v.targets[0].data_path = '["expr_test"]'; dr.expression = 'a';
  C.view_layer.update(); C.scene.frame_set(2); out.driven = +body.data.shape_keys.key_blocks.get('test').value.toFixed(3);
} catch (e) { out.skErr = String(e).slice(0, 300); }
return out;
