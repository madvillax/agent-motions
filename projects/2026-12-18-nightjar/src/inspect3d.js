// Import the base character, hair and the animation library; report what is there.
await ba.session.reset({width: 1920, height: 1080, fps: 30});
const M = params.models;
const imp = (p) => { const before = new Set(D.objects.map(o => o.name)); bpy.ops.import_scene.gltf({filepath: p}); return D.objects.filter(o => !before.has(o.name)).map(o => o.name); };
const out = {};
out.body = imp(M + '/ubc/Universal Base Characters[Standard]/Base Characters/Godot - UE/Superhero_Male_FullBody.gltf');
out.hair = imp(M + '/ubc/Universal Base Characters[Standard]/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/Hair_SimpleParted.gltf');
out.brows = imp(M + '/ubc/Universal Base Characters[Standard]/Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)/Eyebrows_Regular.gltf');
const actsBefore = new Set(D.actions.map(a => a.name));
out.ual = imp(M + '/ual/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb');
out.actions = D.actions.filter(a => !actsBefore.has(a.name)).map(a => a.name + ':' + Math.round(a.frame_range[1] - a.frame_range[0]));
out.objects = D.objects.map(o => ({n: o.name, t: o.type, p: o.parent ? o.parent.name : null, dim: [...o.dimensions].map(v => +v.toFixed(2)), verts: o.type === 'MESH' ? o.data.vertices.length : undefined, mats: o.type === 'MESH' ? o.data.materials.map(m => m ? m.name : null) : undefined, vg: o.type === 'MESH' ? o.vertex_groups.length : undefined, sk: o.type === 'MESH' && o.data.shape_keys ? o.data.shape_keys.key_blocks.length : 0}));
out.arms = D.objects.filter(o => o.type === 'ARMATURE').map(o => ({n: o.name, bones: o.data.bones.map(b => b.name)}));
await ba.session.save({path: params.save});
return out;
