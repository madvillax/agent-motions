// Read-only measurements for the rig stage: mouth vertices, bone list, hand geometry, and whether new bones can be added.
await ba.session.open({path: params.src});
const body = D.objects.get('Body'), arm = D.objects.get('Armature'), me = body.data, nv = me.vertices.length;
const co = new Float32Array(nv * 3); me.vertices.foreach_get('co', co);
const ne = me.edges.length, ev = new Int32Array(ne * 2); me.edges.foreach_get('vertices', ev);
const deg = new Int32Array(nv); for (let i = 0; i < ne * 2; i++) deg[ev[i]]++;
const mouth = []; for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2]; if (x > -0.0005 && x < 0.026 && z > 1.611 && z < 1.632 && y < -0.05) mouth.push([i, +(x * 1000).toFixed(1), +(y * 1000).toFixed(1), +(z * 1000).toFixed(2), deg[i]]); }
mouth.sort((a, b) => a[1] - b[1] || a[3] - b[3]);
const bones = arm.data.bones.map(b => b.name + (b.parent ? '<' + b.parent.name : ''));
const bh = n => { const b = arm.data.bones.get(n); return b ? [...b.head_local, ...b.tail_local].map(v => +v.toFixed(4)) : null; };
const GN = body.vertex_groups.map(g => g.name), hb = {};
for (let i = 0; i < nv; i++) { let w = 0; for (const e of me.vertices[i].groups) { const n = GN[e.group]; if (/_r$/.test(n) && /hand|index|middle|ring|pinky|thumb/.test(n)) w += e.weight; } if (w > 0.6) { for (let k = 0; k < 3; k++) { hb['lo' + k] = Math.min(hb['lo' + k] ?? 9, co[i * 3 + k]); hb['hi' + k] = Math.max(hb['hi' + k] ?? -9, co[i * 3 + k]); } } }
let eb = 'untested';
try { C.view_layer.objects.active = arm; arm.select_set(true); bpy.ops.object.mode_set({mode: 'EDIT'}); const e = arm.data.edit_bones.new('probe_eye'); e.head = [0.03, -0.0567, 1.6876]; e.tail = [0.03, -0.0767, 1.6876]; e.roll = 0; e.parent = arm.data.edit_bones.get('Head'); e.use_deform = true;
  bpy.ops.object.mode_set({mode: 'OBJECT'}); const b = arm.data.bones.get('probe_eye'); eb = b ? [...b.matrix_local.to_3x3()].map(r => [...r].map(v => +v.toFixed(3))) : 'no bone'; } catch (e) { eb = 'ERR ' + String(e.message).slice(0, 300); }
return {nv, ne, mouth, bones, hand_r: bh('hand_r'), index_01_r: bh('index_01_r'), middle_01_r: bh('middle_01_r'), thumb_01_r: bh('thumb_01_r'), pinky_01_r: bh('pinky_01_r'), Head: bh('Head'), handBox: Object.fromEntries(Object.entries(hb).map(([k, v]) => [k, +v.toFixed(4)])), eb,
  mods: body.modifiers.map(m => m.type), keys: body.data.shape_keys ? body.data.shape_keys.key_blocks.length : 0, objs: D.objects.map(o => o.name).join(' ')};
