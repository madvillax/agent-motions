await ba.session.open({path: params.char});
const sc = C.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.view_settings.view_transform = 'Standard';
const arm = D.objects.get('Armature'); const a = D.actions.get('Idle_Loop'); arm.animation_data_create(); arm.animation_data.action = a; arm.animation_data.action_slot = a.slots[0];
let w = sc.world; if (!w) { w = D.worlds.new('W'); sc.world = w; } w.use_nodes = true; w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.03, 0.03, 0.035, 1];
const ld = D.lights.new('k', 'SUN'); ld.energy = 2.5; const lo = D.objects.new('k', ld); sc.collection.objects.link(lo); lo.rotation_euler = [1.0, 0, 0.5];
const cd = D.cameras.new('c'); cd.lens = 70; const co = D.objects.new('c', cd); sc.collection.objects.link(co); co.location = [1.2, -2.2, 1.0]; co.rotation_euler = Vector([0, 0, 0.95]).sub(Vector([1.2, -2.2, 1.0])).to_track_quat('-Z', 'Y').to_euler(); sc.camera = co; sc.frame_set(5);
await ba.render.frame({path: params.out + '/waist-all.png', percentage: 50});
D.objects.get('Suit').hide_render = true; await ba.render.frame({path: params.out + '/waist-nosuit.png', percentage: 50});
return D.objects.filter(o => o.type === 'MESH').map(o => o.name);
