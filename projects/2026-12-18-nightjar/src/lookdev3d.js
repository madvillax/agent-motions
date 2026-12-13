// Temporary lights and cameras to judge the dressed character. Nothing is saved.
const sc = C.scene; sc.render.engine = 'BLENDER_EEVEE'; sc.view_settings.view_transform = 'Standard';
sc.eevee.taa_render_samples = 24;
const arm = D.objects.get('Armature');
for (const n of ['LD_Key', 'LD_Back', 'LD_c1', 'LD_c2', 'LD_c3', 'LD_c4', 'LD_c5', 'LD_side', 'LD_hand']) { const o = D.objects.get(n); if (o) D.objects.remove(o, {do_unlink: true}); }
let w = sc.world; if (!w) { w = D.worlds.new('W'); sc.world = w; } w.use_nodes = true;
w.node_tree.nodes.get('Background').inputs.get('Color').default_value = params.world ?? [0.004, 0.003, 0.003, 1];
const light = (name, loc, tgt, energy, size, col) => { const ld = D.lights.new(name, 'SPOT'); ld.energy = energy; ld.spot_size = size; ld.spot_blend = 0.6; ld.color = col; ld.shadow_soft_size = 0.08; const o = D.objects.new(name, ld); sc.collection.objects.link(o); o.location = loc; o.rotation_euler = Vector(tgt).sub(Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o; };
light('LD_Key', params.key ?? [-2.6, -1.6, 2.3], [0, 0, 1.5], params.keyE ?? 900, 1.0, [1, 0.72, 0.42]);
light('LD_Back', [1.6, 2.6, 2.4], [0, 0, 1.5], params.backE ?? 500, 1.0, [1, 0.6, 0.3]);
const cam = (name, loc, tgt, lens) => { const cd = D.cameras.new(name); cd.lens = lens; const co = D.objects.new(name, cd); sc.collection.objects.link(co); co.location = loc; co.rotation_euler = Vector(tgt).sub(Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return co; };
cam('LD_c1', [0, -5.6, 1.05], [0, 0, 0.92], 50); cam('LD_c2', [0.3, -1.5, 1.7], [0, 0, 1.68], 85); cam('LD_c3', [-1.0, -1.7, 1.6], [0, -0.25, 1.5], 60); cam('LD_c4', [0.1, -2.6, 1.5], [0, 0, 1.4], 50); cam('LD_c5', [1.5, -0.6, 1.6], [0, -0.3, 1.5], 60); cam('LD_side', [4.2, -0.3, 1.2], [0, -0.3, 1.15], 50); cam('LD_hand', [0.9, -0.9, 1.55], [0, -0.45, 1.4], 85);
const act = (name) => { arm.animation_data_create(); const a = D.actions.get(name); arm.animation_data.action = a; arm.animation_data.action_slot = a.slots[0]; };
const files = [];
for (const [a, f, c] of params.shots) { act(a); sc.camera = D.objects.get(c); sc.frame_set(f); const p = `${params.out}/ld-${files.length}.png`; await ba.render.frame({path: p, percentage: 50}); files.push(p); }

return files.length;
