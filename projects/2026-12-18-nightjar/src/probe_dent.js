// Forehead shading probe (read-only): vertices that sit off the surface their neighbours make, and vertices that are darker than
// all their neighbours under the S7/S8 key (a dark island in toon shading).
import { readMesh } from './ch_util.js';
await ba.session.open({path: params.file});
const body = D.objects.get('Body'), m = readMesh(body), {nv, co} = m, me = body.data;
const ne = me.edges.length, ev = new Int32Array(ne * 2); me.edges.foreach_get('vertices', ev);
const nb = Array.from({length: nv}, () => []); for (let e = 0; e < ne; e++) { nb[ev[e * 2]].push(ev[e * 2 + 1]); nb[ev[e * 2 + 1]].push(ev[e * 2]); }
const nrm = new Float32Array(nv * 3); me.vertices.foreach_get('normal', nrm);
const l = params.light ?? [0.632, -0.753, 0.182], ndl = i => nrm[i * 3] * l[0] + nrm[i * 3 + 1] * l[1] + nrm[i * 3 + 2] * l[2];
const rows = [], isl = [], grid = [];
for (let i = 0; i < nv; i++) { const x = co[i * 3], y = co[i * 3 + 1], z = co[i * 3 + 2]; if (Math.abs(x) > 0.085 || z < 1.695 || z > 1.80 || y > -0.01) continue;
  const n = nb[i]; if (!n.length) continue; let ax = 0, ay = 0, az = 0; for (const j of n) { ax += co[j * 3]; ay += co[j * 3 + 1]; az += co[j * 3 + 2]; } ax /= n.length; ay /= n.length; az /= n.length;
  const d = (x - ax) * nrm[i * 3] + (y - ay) * nrm[i * 3 + 1] + (z - az) * nrm[i * 3 + 2];
  rows.push([i, +x.toFixed(4), +y.toFixed(4), +z.toFixed(4), +(d * 1000).toFixed(2), n.length]);
  const v = ndl(i), nbv = n.map(ndl), mn = Math.min(...nbv), av = nbv.reduce((a, b) => a + b, 0) / nbv.length;
  if (x < 0.01) grid.push([+x.toFixed(3), +z.toFixed(3), +v.toFixed(2), n.length]);
  if (v < mn - 0.005 || v < av - 0.06) isl.push([i, +x.toFixed(4), +y.toFixed(4), +z.toFixed(4), +v.toFixed(3), +mn.toFixed(3), +av.toFixed(3), n.length]); }
rows.sort((a, b) => Math.abs(b[4]) - Math.abs(a[4])); grid.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
return {count: rows.length, top: rows.slice(0, 8), islands: isl, grid};
