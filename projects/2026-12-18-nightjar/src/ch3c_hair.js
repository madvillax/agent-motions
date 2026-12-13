// Stage 3c: hair. Broad ribbons, each made of three ridged strips with staggered pointed ends, combed along one flow field:
// away from an off-centre part across the top, up off the forehead, back along the sides and down at the back.
// The stock cap is pulled in toward the skull and kept as the dark under-layer, so gaps between ribbons read as depth.
import { ss, lerp, clamp, rad, rng, add, sub, mul, dot, cross, nrm, len, meshObj, writeCo } from './ch_util.js';
import { paint } from './c3d.js';
await ba.session.open({path: params.src});
const arm = D.objects.get('Armature'), HM = JSON.parse(fs.read('ck/hair_maps.json')), ch = HM.ch, NE = HM.Rs.length;
function smp(M, az, el) { const a = (((az - HM.az0) % 360) + 360) % 360 / HM.step, e = clamp((el - HM.el0) / HM.step, 0, NE - 1.0001), a0 = Math.floor(a), e0 = Math.floor(e), fa = a - a0, fe = e - e0; let s = 0, w = 0;
  for (const [ie, ia, q] of [[e0, a0, (1 - fa) * (1 - fe)], [e0, a0 + 1, fa * (1 - fe)], [e0 + 1, a0, (1 - fa) * fe], [e0 + 1, a0 + 1, fa * fe]]) { const v = M[ie][ia]; if (v != null && q > 0) { s += v * q; w += q; } }
  return w > 1e-6 ? s / w : null; }
const azel = d => [Math.atan2(d[0], -d[1]) * 180 / Math.PI, Math.asin(clamp(d[2], -1, 1)) * 180 / Math.PI];
const dirOf = (az, el) => { const a = rad(az), e = rad(el); return [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)]; };
const thick = el => lerp(params.sideThick ?? 0.7, 1, ss(12, 45, el));
function radii(d) { const [az, el] = azel(d); let rs = smp(HM.Rs, az, el), rc = smp(HM.Rc, az, el); if (rs == null) rs = (rc ?? 0.088) - 0.008; if (rc == null || rc < rs + 0.002) rc = rs + 0.004; return [rs, rc, el]; }
const surf = (d, k) => { const [rs, rc, el] = radii(d); return add(ch, mul(d, rs + k * Math.max(0.004, thick(el) * (rc - rs)))); };
const hl = az => HM.hairline[Math.round((((az - HM.az0) % 360) + 360) % 360 / HM.step)] ?? 30;
const hlf = az => { if (Math.abs(az) <= 96) { const a = Math.floor((az + 96) / 6) * 6 - 96, b = Math.min(96, a + 6), va = HM.fine[a], vb = HM.fine[b]; if (va != null && vb != null) return lerp(va, vb, (az - a) / 6); } return hl(az); };
const inside = d => { const [az, el] = azel(d); return el >= hlf(az) + 3 && smp(HM.Rc, az, el) != null; };
// how far past the hairline a tip may run: nothing over the forehead and ears, a jagged fringe at the nape
const NAPE = params.nape ?? 16;
const within = (d, q = 1) => { const [az, el] = azel(d), a = Math.abs(az), ext = a > 150 ? NAPE : a > 118 ? lerp(8, NAPE, (a - 118) / 32) : a < 50 ? 0 : 2; return el >= hlf(az) - ext * q; };

// ---- under-layer: the cap, pulled most of the way in to the skull, painted near-black
{ const cap = D.objects.get('HairCap'), me = cap.data, nv = me.vertices.length, co = new Float32Array(nv * 3); me.vertices.foreach_get('co', co); const U = params.under ?? 0.4;
  for (let i = 0; i < nv; i++) { const p = [co[i * 3], co[i * 3 + 1], co[i * 3 + 2]], v = sub(p, ch), r = len(v), d = mul(v, 1 / r), [az, el] = azel(d), rs = smp(HM.Rs, az, el); if (rs == null) continue;
    const r1 = rs + 0.0015 + U * thick(el) * Math.max(0, r - rs); co[i * 3] = ch[0] + d[0] * r1; co[i * 3 + 1] = ch[1] + d[1] * r1; co[i * 3 + 2] = ch[2] + d[2] * r1; }
  writeCo(cap, co);
  const baseM = paint('P_HairBase', {cols: ['#0c0707', '#1b1112', '#2c1613'], stops: [0.3, 0.9], brush: 0.1, stroke: 0.15, hatch: 0.06, soft: 0.2, coord: 'Generated'});
  cap.data.materials.clear(); cap.data.materials.append(baseM); }

// ---- the comb: one direction for every point of the scalp. d is a unit direction from the head centre.
const PART = params.part ?? -0.2, SWEEP = params.sweep ?? 1;
function flow(d) { const t = ss(0.3, 0.75, d[2]), b = clamp(d[1]), f = clamp(-d[1]), sd = d[0] > PART ? 1 : -1;
  const A = sd * SWEEP * ss(0.15, 0.6, d[2]) * (1 - 0.6 * b) * ss(0, 0.3, Math.abs(d[0] - PART));   // across the top, away from the part, growing with distance from it
  const g = [A + 0.35 * b * ss(0.1, 0.5, d[2]), 0.55 + 0.45 * (1 - t), -(0.1 + 1.3 * b * (1 - 0.4 * t)) + 1.5 * f * (1 - t)];
  return nrm(sub(g, mul(d, dot(g, d)))); }
function trace(d0, L, n) { const out = [d0], st = L / n / 0.1, q = 0.35 + 0.65 * R(); let d = d0; for (let j = 0; j < n; j++) { d = nrm(add(d, mul(flow(d), st))); if (!within(d, q)) break; out.push(d); } return out; }

// ---- a strip: two flat facets meeting at an off-centre ridge, tapering to a point. u = across + 2 * tone step, v = root to tip.
const V = [], F = [], T = [], R = rng(params.seed ?? 5), jit = a => (R() - 0.5) * 2 * a; let strips = 0, ribbons = 0, skipped = 0;
function strip(dirs, o) { const n = dirs.length - 1; if (n < 3) { skipped++; return; }
  const W = o.W, side = o.ridge ?? (R() < 0.5 ? 0.4 : -0.4), h = o.h ?? 0.005, tuck = o.tuck ?? 0.003, k = o.k, a0 = o.a0 ?? 0.15, a1 = o.a1 ?? 0.85, u0 = 2 * (o.tone ?? 4) + a0, du = a1 - a0;
  const P = dirs.map((d, j) => ({p: surf(d, k(j / n)), n: d})), b0 = V.length; strips++;
  for (let j = 0; j <= n; j++) { const s = j / n, Tn = nrm(sub(P[Math.min(n, j + 1)].p, P[Math.max(0, j - 1)].p)), B = nrm(cross(Tn, P[j].n)), N = nrm(cross(B, Tn));
    const w = W * Math.min(1, 0.6 + 2 * s) * Math.pow(Math.max(0, 1 - Math.pow(s, 2.2)), 0.8), hh = h * (1 - 0.5 * s) * Math.min(1, w / (0.5 * W)), tk = tuck * w / W, p = P[j].p;
    const Lp = add(add(p, mul(B, -w)), mul(N, -tk)), Rp = add(add(p, mul(B, w)), mul(N, -tk)), Gp = add(add(p, mul(B, side * w)), mul(N, hh)), ur = 0.5 + side * 0.5;
    V.push(Lp, Gp, Gp, Rp); T.push([u0, s], [u0 + ur * du, s], [u0 + ur * du, s], [u0 + du, s]); }
  for (let j = 0; j < n; j++) { const a = b0 + j * 4, b = a + 4; F.push([a, a + 1, b + 1, b], [a + 2, a + 3, b + 3, b + 2]); } }
// ---- a ribbon: three strips side by side, different lengths, a little apart in height, close in tone
function ribbon(d0, o = {}) { const t = ss(0.35, 0.75, d0[2]), b = clamp(d0[1]), el = azel(d0)[1], low = b > 0.5 && el < 22; ribbons++;
  const L = (o.L ?? (low ? 0.05 + 0.03 * (1 - Math.min(1, Math.abs(d0[0]) / 0.6)) : lerp(0.055, b > 0.3 ? 0.078 : 0.1, t))) * (0.85 + 0.3 * R()), W = (o.W ?? lerp(0.011, 0.018, t)) * (0.85 + 0.3 * R());
  const h = lerp(0.004, 0.007, t), k0 = o.k0 ?? 0.8 + 0.35 * R(), flick = R() < (params.flick ?? 0.38) ? 0.5 : -0.1, kf = o.k ?? (s => lerp(0.45, k0, ss(0, 0.3, s)) + flick * ss(0.65, 1, s));
  const tone = Math.min(7, Math.floor(R() * 8)), B = nrm(cross(flow(d0), d0)), lens = [1, 0.76 + 0.1 * R(), 0.86 + 0.1 * R()], rot = Math.floor(R() * 3);
  [-0.62, 0, 0.62].forEach((off, q) => { const m = (q + rot) % 3;
    const c = (off + 1.12) / 2.24; strip(trace(nrm(add(d0, mul(B, off * W / 0.1))), L * lens[m], 10), {W: W * 0.5, h, k: s => kf(s) + 0.06 * (m - 1), tone, a0: c - 0.223, a1: c + 0.223}); }); }
// the body of the hair: roots spread evenly over the scalp (a Fibonacci lattice), each grown along the comb
{ const N = params.seeds ?? 100, ga = Math.PI * (3 - Math.sqrt(5)), zmin = -0.64;
  for (let i = 0; i < N; i++) { const z = 1 - (i + 0.5) / N * (1 - zmin), r = Math.sqrt(Math.max(0, 1 - z * z)), ph = i * ga, d = [Math.cos(ph) * r, Math.sin(ph) * r, z]; if (inside(d)) ribbon(d); } }
// the temples, sideburns and the front hairline last, so they lie on top: lifted off the forehead and swept up and away from the part
const Q = params.quiff ?? 1.2;
for (const sg of [1, -1]) { ribbon(dirOf(sg * 48, hlf(sg * 48) + 2), {L: 0.06, W: 0.011}); ribbon(dirOf(sg * 55, 4), {L: 0.055, W: 0.01});
  strip([0, 1, 2, 3, 4, 5, 6].map(j => dirOf(sg * (62 + j * 0.2), 2 - j * 4)), {W: 0.008, h: 0.003, k: () => 0.8, tone: 2}); strip([0, 1, 2, 3, 4, 5].map(j => dirOf(sg * (69 + j * 0.2), 8 - j * 3.4)), {W: 0.007, h: 0.003, k: () => 0.8, tone: 3}); }
for (let az0 = -44; az0 <= 40; az0 += 7) { const kq = Q - 0.006 * Math.abs(az0 - 6);
  ribbon(dirOf(az0 + jit(2), hlf(az0) + 1.5), {L: 0.11 + jit(0.012), W: 0.016, k: s => lerp(0.45, kq, ss(0, 0.22, s)) * (1 - 0.2 * ss(0.5, 1, s))}); }

const hairM = paint('P_Hair', {cols: ['#150c0d', '#2a1512', '#3d1f19', '#713922', '#a15f30', '#c07a3c'], stops: params.hairStops ?? [0.14, 0.5, 0.9, 1.25, 1.65], brush: params.hairBrush ?? 0.18, stroke: 0.22, hatch: 0.1, brushScale: 8, soft: 0.2, coord: 'UV', uvScale: [6, 1.2, 1],
  pre: (nt, {tc, L, mth}) => { const u = nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs.get('UV'), u.inputs[0]);
    const idx = mth(nt, 'FLOOR', mth(nt, 'MULTIPLY_ADD', u.outputs[0], 0.5, 0.25));                       // which of the 8 tone steps this strip has
    const a = mth(nt, 'MULTIPLY_ADD', idx, -2, u.outputs[0]), e = mth(nt, 'ABSOLUTE', mth(nt, 'MULTIPLY_ADD', a, 2, -1));   // across the strip; 0 in the middle, 1 at the edges
    const edge = mth(nt, 'MULTIPLY_ADD', mth(nt, 'MULTIPLY', e, e), -(params.edge ?? 0.6), 1);              // dark ribbon edges: the gaps between ribbons
    const root = mth(nt, 'MULTIPLY_ADD', u.outputs[1], 0.75, 0.45), tone = mth(nt, 'MULTIPLY_ADD', idx, 0.13, 0.5);   // dark roots, lighter ends; lighter and darker ribbons
    const st = mth(nt, 'ADD', mth(nt, 'LESS_THAN', mth(nt, 'ABSOLUTE', mth(nt, 'SUBTRACT', a, 0.36)), 0.035), mth(nt, 'LESS_THAN', mth(nt, 'ABSOLUTE', mth(nt, 'SUBTRACT', a, 0.68)), 0.025));
    return mth(nt, 'MULTIPLY', mth(nt, 'MULTIPLY', edge, root), mth(nt, 'MULTIPLY', tone, mth(nt, 'MULTIPLY_ADD', st, 0.45, 1))); }});
const uvs = []; for (const f of F) for (const v of f) uvs.push(T[v]);
await meshObj('Hair', V, F, {mat: hairM, uv: uvs, arm, rigid: 'Head'});
await ba.session.save({path: params.save});
return {ribbons, strips, skipped, verts: V.length};
