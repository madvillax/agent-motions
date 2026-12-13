// Rest-pose measurements of the base character: joints, body cross-sections, hair cap.
await ba.session.open({path: params.src});
const arm = D.objects.get('Armature'), body = D.objects.get('SuperHero_Male'), hair = D.objects.get('Hair_SimpleParted');
const r3 = v => [+v[0].toFixed(3), +v[1].toFixed(3), +v[2].toFixed(3)];
const joints = {};
for (const b of arm.data.bones) if (/^(pelvis|spine_0\d|neck_01|Head|clavicle_[lr]|upperarm_[lr]|lowerarm_[lr]|hand_[lr]|thigh_[lr]|calf_[lr]|foot_[lr]|ball_[lr])$/.test(b.name)) joints[b.name] = r3(b.head_local);
const V = body.data.vertices, n = V.length; const X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
for (let i = 0; i < n; i++) { const c = V[i].co; X[i] = c[0]; Y[i] = c[1]; Z[i] = c[2]; }
const torso = [];
for (let z = 0.80; z <= 1.56; z += 0.04) { let xm = 0, y0 = 9, y1 = -9; for (let i = 0; i < n; i++) if (Math.abs(Z[i] - z) < 0.012 && Math.abs(X[i]) < 0.26) { xm = Math.max(xm, Math.abs(X[i])); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); } torso.push([+z.toFixed(2), +xm.toFixed(3), +y0.toFixed(3), +y1.toFixed(3)]); }
const armS = [];
for (let x = 0.24; x <= 0.72; x += 0.06) { let y0 = 9, y1 = -9, z0 = 9, z1 = -9; for (let i = 0; i < n; i++) if (Math.abs(X[i] - x) < 0.012) { y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); } armS.push([+x.toFixed(2), +y0.toFixed(3), +y1.toFixed(3), +z0.toFixed(3), +z1.toFixed(3)]); }
const leg = [];
for (let z = 0.02; z <= 0.90; z += 0.08) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let i = 0; i < n; i++) if (Math.abs(Z[i] - z) < 0.012 && X[i] > 0.0) { x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); } leg.push([+z.toFixed(2), +x0.toFixed(3), +x1.toFixed(3), +y0.toFixed(3), +y1.toFixed(3)]); }
const head = [];
for (let z = 1.56; z <= 1.86; z += 0.03) { let xm = 0, y0 = 9, y1 = -9; for (let i = 0; i < n; i++) if (Math.abs(Z[i] - z) < 0.008) { xm = Math.max(xm, Math.abs(X[i])); y0 = Math.min(y0, Y[i]); y1 = Math.max(y1, Y[i]); } head.push([+z.toFixed(2), +xm.toFixed(3), +y0.toFixed(3), +y1.toFixed(3)]); }
let hm = [9, 9, 9], hx = [-9, -9, -9]; for (const v of hair.data.vertices) for (let i = 0; i < 3; i++) { hm[i] = Math.min(hm[i], v.co[i]); hx[i] = Math.max(hx[i], v.co[i]); }
let zmax = -9, zmin = 9; for (let i = 0; i < n; i++) { zmax = Math.max(zmax, Z[i]); zmin = Math.min(zmin, Z[i]); }
return {n, zmin: +zmin.toFixed(3), zmax: +zmax.toFixed(3), joints, torso, armS, leg, head, hair: {n: hair.data.vertices.length, mn: r3(hm), mx: r3(hx), uv: hair.data.uv_layers.length}, groups: body.vertex_groups.length, shapeKeys: !!body.data.shape_keys, objs: D.objects.map(o => o.name)};
