// Object names and a few posed landmarks of the rigged character (read-only).
import { sheetPose } from './ch_util.js';
await ba.session.open({path: params.file});
const arm = D.objects.get('Armature'); sheetPose(arm, {}); C.scene.frame_set(1); C.view_layer.update();
const dg = C.evaluated_depsgraph_get(), r3 = v => [...v].map(x => +x.toFixed(3));
const bone = n => r3(arm.matrix_world.matmul(arm.pose.bones.get(n).matrix).translation);
const objs = {}; for (const o of D.objects) if (o.type === 'MESH' && !o.name.startsWith('Gun_')) { const e = o.evaluated_get(dg), bb = Array.from(e.bound_box).map(c => [...e.matrix_world.matmul(Vector([c[0], c[1], c[2]]))]);
  const mn = [0, 1, 2].map(i => Math.min(...bb.map(c => c[i]))), mx = [0, 1, 2].map(i => Math.max(...bb.map(c => c[i]))); objs[o.name] = [r3(mn), r3(mx)]; }
return {objs, hand_l: bone('hand_l'), hand_r: bone('hand_r'), head: bone('Head'), mats: D.materials.map(m => m.name)};
