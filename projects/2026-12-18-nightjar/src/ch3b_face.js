// Stage 3b: the face. A front-projected UV layer for the painted feature map, the skin paint (brows, lash lines, lips,
// shadow accents from the map), and the eyeballs with a procedural iris.
import { rad, cross, nrm, meshObj } from './ch_util.js';
import { paint } from './c3d.js';
import { hex } from './nj.js';
await ba.session.open({path: params.src});
const arm = D.objects.get('Armature'), body = D.objects.get('Body'), FL = JSON.parse(fs.read('ck/face_lm.json')), notes = [];
// ---- UV layer 'Face': x-z projection of the front of the head
const me = body.data, nv = me.vertices.length, co = new Float32Array(nv * 3); me.vertices.foreach_get('co', co);
const np = me.polygons.length, ls = new Int32Array(np), lt = new Int32Array(np); me.polygons.foreach_get('loop_start', ls); me.polygons.foreach_get('loop_total', lt);
const nl = me.loops.length, lv = new Int32Array(nl); me.loops.foreach_get('vertex_index', lv);
const uv = new Float32Array(nl * 2).fill(-1), [X0, Z0, W, H] = FL.map; let nf = 0;
for (let p = 0; p < np; p++) { let cx = 0, cy = 0, cz = 0; for (let k = 0; k < lt[p]; k++) { const v = lv[ls[p] + k]; cx += co[v * 3]; cy += co[v * 3 + 1]; cz += co[v * 3 + 2]; } cx /= lt[p]; cy /= lt[p]; cz /= lt[p];
  if (cy > -0.02 || cz < Z0 - 0.01 || cz > Z0 + H + 0.01 || Math.abs(cx) > W / 2 + 0.01) continue; nf++;
  for (let k = 0; k < lt[p]; k++) { const l = ls[p] + k, v = lv[l]; uv[l * 2] = (co[v * 3] - X0) / W; uv[l * 2 + 1] = (co[v * 3 + 2] - Z0) / H; } }
let layer = me.uv_layers.get('Face'); if (!layer) layer = me.uv_layers.new({name: 'Face'}); layer.data.foreach_set('uv', uv);
// ---- the painted map
{ const o = D.images.get('face_map.png'); if (o) D.images.remove(o); }
const img = D.images.load(params.map); img.colorspace_settings.name = 'Non-Color'; try { img.pack(); } catch (e) { notes.push('pack: ' + String(e.message).slice(0, 80)); }
const mixc = (nt, L, fac, a, b, blend = 'MIX') => { const mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = blend;
  const set = (name, v) => { const s = mx.inputs.get(name); if (Array.isArray(v) || typeof v === 'number') s.default_value = v; else L(v, s); };
  set('Factor', fac); set('A', a); set('B', b); return mx.outputs.get('Result'); };
let sp = null;
const SK = {cols: params.skinCols ?? ['#3a2022', '#6e3a31', '#a7623f', '#cc874f', '#e8b37c'], stops: params.skinStops ?? [0.03, 0.18, 0.5, 0.82]};
const skin = paint('P_Skin', {...SK, hatch: 0.06, strokeFine: 5, strokeLen: 1.1, stroke: params.skinStroke ?? 0.06, brush: params.skinBrush ?? 0.035, brushScale: 12, soft: 0.25,
  pre: (nt, {L, mth}) => { const um = nt.nodes.new('ShaderNodeUVMap'); um.uv_map = 'Face'; const ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = img; ti.extension = 'CLIP'; ti.interpolation = 'Linear';
    L(um.outputs.get('UV'), ti.inputs.get('Vector')); sp = nt.nodes.new('ShaderNodeSeparateColor'); L(ti.outputs.get('Color'), sp.inputs.get('Color'));
    return mth(nt, 'SUBTRACT', 1, mth(nt, 'MULTIPLY', sp.outputs.get('Blue'), params.shadowAmt ?? 0.62)); },
  post: (nt, {L, mth}, col) => { let c = mixc(nt, L, mth(nt, 'MULTIPLY', sp.outputs.get('Green'), params.lipAmt ?? 0.7), col, [0.82, 0.5, 0.47, 1], 'MULTIPLY');
    return mixc(nt, L, sp.outputs.get('Red'), c, hex(params.ink ?? '#1c0f0e')); }});
body.data.materials.clear(); body.data.materials.append(skin);
// ---- eyeballs: the pole of each sphere looks forward; UV = the eye seen from the front, so iris and pupil are circles about (0.5, 0.5)
const eyeM = paint('P_Eye', {cols: ['#4a4a4a', '#8a8a8a', '#cfcfcf', '#ffffff'], stops: [0.04, 0.22, 0.6], brush: 0.06, stroke: 0.1, hatch: 0.04, soft: 0.3, coord: 'Generated',
  post: (nt, {tc, L, mth}, tone) => { const u = nt.nodes.new('ShaderNodeSeparateXYZ'); L(tc.outputs.get('UV'), u.inputs[0]);
    const du = mth(nt, 'SUBTRACT', u.outputs[0], 0.5), dv = mth(nt, 'SUBTRACT', u.outputs[1], 0.5), rr = mth(nt, 'SQRT', mth(nt, 'ADD', mth(nt, 'MULTIPLY', du, du), mth(nt, 'MULTIPLY', dv, dv)));
    const lt2 = (a, b) => mth(nt, 'LESS_THAN', a, b);
    let c = mixc(nt, L, mth(nt, 'GREATER_THAN', dv, 0.085), hex('#c9b59c'), hex('#8a7564'));                // sclera, shaded under the upper lid
    c = mixc(nt, L, lt2(rr, 0.222), c, hex('#27241b'));                                                        // limbal ring
    c = mixc(nt, L, lt2(rr, 0.188), c, mixc(nt, L, mth(nt, 'GREATER_THAN', dv, -0.03), hex('#a3a67a'), hex('#6f7756')));   // iris: lighter below
    c = mixc(nt, L, lt2(rr, 0.078), c, hex('#0c0a09'));                                                        // pupil
    c = mixc(nt, L, 1, c, tone, 'MULTIPLY');
    const hu = mth(nt, 'SUBTRACT', du, 0.085), hv = mth(nt, 'SUBTRACT', dv, 0.07), hr = mth(nt, 'SQRT', mth(nt, 'ADD', mth(nt, 'MULTIPLY', hu, hu), mth(nt, 'MULTIPLY', hv, hv)));
    return mixc(nt, L, lt2(hr, 0.028), c, hex('#fff4e2')); }});
{ const V = [], F = [], T = [], NS = 24, NR = 14, rE = FL.eyeR * (params.eyeScale ?? 0.985);
  for (const sg of [1, -1]) { const c = [sg * FL.eye[0], FL.eye[1], FL.eye[2]], yaw = rad(params.eyeYaw ?? 0) * sg, pit = rad(params.eyePitch ?? 0);      // straight ahead: the rig adds the neutral gaze
    const g = [Math.sin(yaw) * Math.cos(pit), -Math.cos(yaw) * Math.cos(pit), Math.sin(pit)], e1 = nrm(cross([0, 0, 1], g)), e2 = cross(g, e1), b = V.length;
    const pt = (th, al) => { const s = Math.sin(th), q = Math.cos(th), ca = Math.cos(al), sa = Math.sin(al); return [0, 1, 2].map(k => c[k] + rE * (q * g[k] + s * (ca * e1[k] + sa * e2[k]))); };
    V.push(pt(0, 0)); T.push([0.5, 0.5]);
    for (let j = 1; j < NR; j++) for (let k = 0; k < NS; k++) { const th = j / NR * Math.PI, al = k / NS * 2 * Math.PI, rr = th <= Math.PI / 2 ? 0.5 * Math.sin(th) : 0.5 * (2 - Math.sin(th)); V.push(pt(th, al)); T.push([0.5 + rr * Math.cos(al), 0.5 + rr * Math.sin(al)]); }
    V.push(pt(Math.PI, 0)); T.push([1.5, 0.5]); const last = V.length - 1, ring = j => b + 1 + (j - 1) * NS;
    for (let k = 0; k < NS; k++) { const k2 = (k + 1) % NS; F.push([b, ring(1) + k, ring(1) + k2]); F.push([ring(NR - 1) + k, last, ring(NR - 1) + k2]);
      for (let j = 1; j < NR - 1; j++) F.push([ring(j) + k, ring(j + 1) + k, ring(j + 1) + k2, ring(j) + k2]); } }
  const uvs = []; for (const f of F) for (const v of f) uvs.push(T[v]);
  await meshObj('Eyes', V, F, {mat: eyeM, uv: uvs, arm, rigid: 'Head'}); }
await ba.session.save({path: params.save});
return {faceFaces: nf, notes};
