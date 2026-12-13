const arm = D.objects.get('Armature'); const body = D.objects.get('SuperHero_Male');
const r = v => [...v].map(x => +x.toFixed(3));
const out = {bones: {}};
for (const n of ['pelvis','spine_01','spine_02','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','middle_01_l','thigh_l','calf_l','foot_l','ball_l','hand_r']) { const b = arm.data.bones.get(n); out.bones[n] = [r(arm.matrix_world.matmul(b.head_local)), r(arm.matrix_world.matmul(b.tail_local))]; }
out.armScale = r(arm.scale); out.armRot = r(arm.rotation_euler); out.bodyScale = r(body.scale); out.bodyParentType = body.parent_type;
const vs = body.data.vertices; let mn = [9,9,9], mx = [-9,-9,-9];
for (const v of vs) for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], v.co[i]); mx[i] = Math.max(mx[i], v.co[i]); }
out.meshLocalBounds = [r(mn), r(mx)]; out.mw = r(body.matrix_world.translation);
out.vgroups = body.vertex_groups.map(g => g.name).slice(0, 8); out.mods = body.modifiers.map(m => m.type);
out.polys = body.data.polygons.length; out.frame = [C.scene.frame_start, C.scene.frame_end];
const a = D.actions.get('Walk_Formal_Loop'); out.walkRange = r(a.frame_range); out.slots = a.slots.map(s => s.name_display || s.identifier);
return out;
