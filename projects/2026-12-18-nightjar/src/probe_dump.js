// Dump the head of Body and the HairCap (positions, normals, faces, Head weight) for offline analysis.
import { readMesh } from './ch_util.js';
await ba.session.open({path: params.file});
const out = {};
for (const [name, zmin] of [['Body', 1.50], ['HairCap', -1]]) {
  const ob = D.objects.get(name), me = ob.data, nv = me.vertices.length;
  const co = new Float32Array(nv * 3), no = new Float32Array(nv * 3); me.vertices.foreach_get('co', co);
  try { me.vertex_normals.foreach_get('vector', no); } catch (e) { me.vertices.foreach_get('normal', no); }
  const keep = new Int32Array(nv).fill(-1), V = [], N = [], idx = []; let k = 0;
  for (let i = 0; i < nv; i++) if (co[i * 3 + 2] > zmin) { keep[i] = k++; idx.push(i); for (let c = 0; c < 3; c++) { V.push(+co[i * 3 + c].toFixed(5)); N.push(+no[i * 3 + c].toFixed(3)); } }
  const F = []; for (const p of me.polygons) { const vs = Array.from(p.vertices); if (vs.every(v => keep[v] >= 0)) F.push(vs.map(v => keep[v])); }
  const rm = readMesh(ob), hi = rm.GN.indexOf('Head'), wH = idx.map(i => { const e = rm.W[i].find(q => q[0] === hi); return e ? +e[1].toFixed(3) : 0; });
  out[name] = {V, N, F, idx, wH, loc: Array.from(ob.location), scale: Array.from(ob.scale)};
}
fs.write('ck/head_dump.json', JSON.stringify(out));
return {body: out.Body.idx.length, bodyF: out.Body.F.length, cap: out.HairCap.idx.length, capF: out.HairCap.F.length, capLoc: out.HairCap.loc, capScale: out.HairCap.scale};
