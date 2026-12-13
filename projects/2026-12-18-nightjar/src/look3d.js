// Clean the import to one armature, light it neutrally and render inspection stills.
const arm = D.objects.get('Armature');
for (const n of ['Hair_SimpleParted', 'Eyebrows_Regular']) {
  const o = D.objects.get(n); o.parent = arm;
  for (const m of o.modifiers) if (m.type === 'ARMATURE') m.object = arm;
}
for (const n of ['Armature.001', 'Armature.002', 'Icosphere', 'Icosphere.001', 'Icosphere.002', 'Icosphere.003', 'Eyebrows']) {
  const o = D.objects.get(n); if (o) D.objects.remove(o, {do_unlink: true});
}
const man = D.objects.get('Mannequin'); man.hide_render = true; D.objects.get('Armature.003').hide_render = true;
const body = D.objects.get('SuperHero_Male');
const info = {mats: {}};
for (const o of [body, D.objects.get('Hair_SimpleParted'), D.objects.get('Eyes')]) {
  const m = o.data.materials[0];
  info.mats[o.name] = m.node_tree.nodes.map(n => n.type + (n.type === 'TEX_IMAGE' && n.image ? ':' + n.image.name + ' ' + n.image.size[0] : ''));
}
info.uv = body.data.uv_layers.map(u => u.name); info.colattr = body.data.color_attributes.map(c => c.name);
// neutral light
const sc = C.scene; sc.render.engine = 'BLENDER_EEVEE';
const w = D.worlds.new('W'); w.use_nodes = true; sc.world = w;
w.node_tree.nodes.get('Background').inputs.get('Color').default_value = [0.25, 0.25, 0.27, 1];
const ld = D.lights.new('Key', 'SUN'); ld.energy = 3; const lo = D.objects.new('Key', ld); sc.collection.objects.link(lo); lo.rotation_euler = [0.9, 0.1, -0.7];
const mk = (name, loc, tgt, lens) => { const cd = D.cameras.new(name); cd.lens = lens; const co = D.objects.new(name, cd); sc.collection.objects.link(co); co.location = loc; co.rotation_euler = Vector(tgt).sub(Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return co; };
const cams = [mk('full', [0, -4.2, 1.0], [0, 0, 0.95], 50), mk('face', [0.15, -0.85, 1.66], [0, 0, 1.63], 85), mk('threeq', [-0.7, -0.75, 1.68], [0, 0, 1.62], 85), mk('side', [1.0, -0.05, 1.66], [0, 0, 1.63], 85)];
const act = (name) => { arm.animation_data_create(); const a = D.actions.get(name); arm.animation_data.action = a; arm.animation_data.action_slot = a.slots[0]; };
const shots = [['A_TPose', 1, 'full'], ['A_TPose', 1, 'face'], ['A_TPose', 1, 'threeq'], ['A_TPose', 1, 'side'], ['Walk_Formal_Loop', 10, 'full'], ['Pistol_Idle_Loop', 10, 'full'], ['Pistol_Aim_Neutral', 2, 'full'], ['Pistol_Aim_Neutral', 2, 'threeq']];
const files = [];
for (const [a, f, c] of shots) { act(a); sc.camera = D.objects.get(c); sc.frame_set(f); const p = `${params.out}/look-${a}-${c}.png`; await ba.render.frame({path: p, percentage: 50}); files.push(p); }
await ba.render.contact_sheet({path: `${params.out}/look-sheet.png`, images: files, tile_width: 640});
await ba.session.save({path: params.save});
return info;
