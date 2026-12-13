// Stage 3a: give the neutral face its hooded, narrowed eyes, and write the face landmarks the painted map needs.
import { writeCo, ss } from './ch_util.js';
import { eyeTables, lidMove, movedTables } from './ch_face.js';
await ba.session.open({path: params.src});
const body = D.objects.get('Body'), LM = JSON.parse(fs.read('ck/landmarks.json')), T0 = eyeTables(JSON.parse(fs.read('ck/eye_margins.json')));
const me = body.data, nv = me.vertices.length, co = new Float32Array(nv * 3); me.vertices.foreach_get('co', co);
// a fuller, squarer lower face: the jaw line stays low further out from the chin; the chin is squarer; the nose tip a little longer
{ const J = params.jaw ?? 0.012, g = (d, s) => Math.exp(-((d / s) ** 2));
  for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2], a = Math.abs(x), sx = Math.sign(x); if (z < 1.555 || z > 1.68 || y > 0.04) continue;
    const wj = g(a - 0.038, 0.018) * g(z - 1.605, 0.017) * (1 - ss(1.606, 1.619, z) * (1 - ss(0.026, 0.036, a))) * (1 - ss(0.0, 0.035, y));
    co[i * 3 + 2] -= J * wj; co[i * 3] += sx * 0.003 * wj;
    const wc = g(Math.hypot(a - 0.013, y + 0.066, z - 1.583), 0.011); co[i * 3] += sx * 0.0025 * wc; co[i * 3 + 1] -= 0.001 * wc; co[i * 3 + 2] -= 0.0015 * wc;
    const wn = g(Math.hypot(x, y + 0.103, z - 1.652), 0.011); co[i * 3 + 1] -= 0.003 * wn; co[i * 3 + 2] -= 0.0015 * wn; } }
const HU = params.hoodU ?? 0.27, HL = params.hoodL ?? 0.10; let moved = 0;
for (const sg of [1, -1]) moved += lidMove(co, nv, LM.eye, LM.eyeR, T0, sg, HU, HL);
writeCo(body, co);
const T1 = movedTables(T0, HU, HL);
fs.write('ck/face_lm.json', JSON.stringify({eye: LM.eye, eyeR: LM.eyeR, T0, T1, hood: [HU, HL], map: [-0.064, 1.600, 0.128, 0.128]}));
await ba.session.save({path: params.save});
const mid = T1[Math.floor(T1.length / 2)];
return {moved, openingMm: [+(mid.rb * Math.sin(mid.pb) * 1000).toFixed(2), +(mid.rt * Math.sin(mid.pt) * 1000).toFixed(2)]};
