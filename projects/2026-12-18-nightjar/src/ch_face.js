// Face helpers shared by the build stages: eyelid tables measured from the mesh, and the lid motion.
import { ss, lerp } from './ch_util.js';

// rows of ck/eye_margins.json: [dx, bottom dz, top dz, y at bottom, y at top] in mm relative to the eye centre (dx > 0 = outer side)
export function eyeTables(MT) {
  const rows = MT.map(r => r.slice(0, 5).map(v => v / 1000));
  for (let i = 1; i < rows.length - 1; i++) if (-rows[i][4] < -rows[i][3] - 0.001) rows[i][4] = (rows[i - 1][4] + rows[i + 1][4]) / 2;   // a sample that fell through to the socket
  const a = rows[0], b = rows[rows.length - 1];
  rows.unshift([a[0] - 0.0016, (a[1] + a[2]) / 2, (a[1] + a[2]) / 2, a[3] + 0.0006, a[3] + 0.0006]);      // the corners: both margins meet
  rows.push([b[0] + 0.0016, (b[1] + b[2]) / 2, (b[1] + b[2]) / 2, b[3] + 0.001, b[3] + 0.001]);
  // polar form about the eye's left-right axis: angle up from straight ahead, and distance from the axis
  return rows.map(([dx, zb, zt, yb, yt]) => ({dx, pb: Math.atan2(zb, -yb), rb: Math.hypot(zb, yb), pt: Math.atan2(zt, -yt), rt: Math.hypot(zt, yt)}));
}
export function lidAt(T, dx) {
  if (dx <= T[0].dx || dx >= T[T.length - 1].dx) return null; let i = 0; while (T[i + 1].dx < dx) i++;
  const a = T[i], b = T[i + 1], t = (dx - a.dx) / (b.dx - a.dx);
  return {pb: lerp(a.pb, b.pb, t), rb: lerp(a.rb, b.rb, t), pt: lerp(a.pt, b.pt, t), rt: lerp(a.rt, b.rt, t)};
}
// the tables after the lids have moved by (tU, tL)
export const movedTables = (T, tU, tL) => T.map(m => ({dx: m.dx, pt: m.pt + tU * (m.pb - m.pt), rt: m.rt + tU * (m.rb + 0.0004 - m.rt), pb: m.pb + tL * (m.pt - m.pb), rb: m.rb}));

// Move the lids of one eye in place. tU: upper lid toward the lower margin (1 = closed); tL: lower lid toward the upper margin.
// Each vertex turns about the eye's left-right axis, by the opening's angle at its dx, weighted by its distance from the margin.
export function lidMove(co, nv, c, r, T, sg, tU, tL, o = {}) {
  const DU = o.du ?? 0.011, DL = o.dl ?? 0.008; let n = 0;
  for (let i = 0; i < nv; i++) {
    const dx = sg * co[i * 3] - c[0], dy = co[i * 3 + 1] - c[1], dz = co[i * 3 + 2] - c[2];
    if (dx < -0.017 || dx > 0.019 || Math.abs(dz) > 0.024 || dy > 0.004) continue;
    const m = lidAt(T, dx); if (!m) continue;
    const f = -dy, rho = Math.hypot(f, dz), r3 = Math.hypot(dx, f, dz); if (r3 < 0.8 * r || rho < 1e-5) continue;
    const phi = Math.atan2(dz, f); let dphi = 0, drho = 0;
    if (phi >= (m.pt + m.pb) / 2) { const w = 1 - ss(0.0005, DU, Math.max(0, dz - m.rt * Math.sin(m.pt))); dphi = w * tU * (m.pb - m.pt); drho = w * tU * (m.rb + 0.0004 - m.rt); }
    else { const w = 1 - ss(0.0005, DL, Math.max(0, m.rb * Math.sin(m.pb) - dz)); dphi = w * tL * (m.pt - m.pb); }
    if (Math.abs(dphi) < 1e-6 && Math.abs(drho) < 1e-7) continue;
    let r1 = rho + drho; const p1 = phi + dphi;
    if (r3 >= r) { const need = Math.sqrt(Math.max(0, (r + 0.0003) ** 2 - dx * dx)); if (r1 < need) r1 = need; }        // never into the eyeball
    co[i * 3 + 1] = c[1] - r1 * Math.cos(p1); co[i * 3 + 2] = c[2] + r1 * Math.sin(p1); n++;
  }
  return n;
}
