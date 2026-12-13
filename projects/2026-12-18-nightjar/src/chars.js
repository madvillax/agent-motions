// Original characters for Nightjar, built from code. Each is a spec read by build():
// faceted lofted head, diamond nose, painted eyes, brows, mouth and wrinkle strokes, hair shell, suit bust.
import bpy from 'bpy';
import { toon, flat, loft, surf, shellPt, stroke, curve, outline, blob, empty, mk, rad } from './nj.js';

const D = bpy.data;

const INK = '#24171a';

// ---------- specs ----------
export const SILAS = {
  id: 'Silas',
  head: [
    { z: 0.150, w: 0.026, df: 0.034, db: 0.044 },
    { z: 0.143, w: 0.052, df: 0.060, db: 0.076 },
    { z: 0.128, w: 0.070, df: 0.077, db: 0.094 },
    { z: 0.105, w: 0.080, df: 0.086, db: 0.103 },
    { z: 0.075, w: 0.084, df: 0.090, db: 0.106 },
    { z: 0.045, w: 0.086, df: 0.095, db: 0.104 },
    { z: 0.024, w: 0.087, df: 0.103, db: 0.100 },
    { z: 0.004, w: 0.082, df: 0.088, db: 0.095 },
    { z: -0.026, w: 0.086, df: 0.093, db: 0.086 },
    { z: -0.060, w: 0.080, df: 0.093, db: 0.070 },
    { z: -0.098, w: 0.081, df: 0.095, db: 0.046 },
    { z: -0.122, w: 0.065, df: 0.100, db: 0.022 },
    { z: -0.138, w: 0.037, df: 0.099, db: 0.004 },
    { z: -0.146, w: 0.019, df: 0.093, db: -0.010 },
  ],
  skin: { base: '#c8875a', shadow: '#8a4f38', rim: '#f4c792' },
  nose: { top: 0.016, tip: -0.056, base: -0.07, len: 0.05, width: 0.028 },
  eyes: { x: 0.036, z: 0.002, w: 0.016, h: 0.0075, look: [0.006, 0.0005], lid: 0.55, iris: '#4f5a55' },
  brows: { z: 0.029, len: 0.046, w: 0.0105, color: '#3a2519', raiseL: 0.006, raiseR: 0.0 },
  mouth: { z: -0.084, wl: 0.026, wr: 0.029, smirk: 0.007, color: '#5a2c24' },
  lines: [
    [[0.024, -0.046], [0.031, -0.066], [0.036, -0.084]],
    [[-0.024, -0.046], [-0.029, -0.066], [-0.031, -0.08]],
    [[0.02, -0.014], [0.034, -0.019], [0.05, -0.014]],
    [[-0.02, -0.014], [-0.034, -0.019], [-0.05, -0.014]],
    [[0.055, -0.035], [0.052, -0.06], [0.046, -0.08]],
  ],
  hair: {
    base: '#4a3426', shadow: '#24191a', streak: '#7c5737', front: 0.09,
    rings: [
      { z: 0.166, w: 0.024, df: 0.05, db: 0.03, p: 2.2, x0: 0.012 },
      { z: 0.161, w: 0.05, df: 0.08, db: 0.07, p: 2.3, x0: 0.006 },
      { z: 0.150, w: 0.07, df: 0.094, db: 0.096, p: 2.4 },
      { z: 0.130, w: 0.083, df: 0.097, db: 0.109, p: 2.5 },
      { z: 0.104, w: 0.088, df: 0.094, db: 0.114, p: 2.5, tx: -0.15 },
      { z: 0.078, w: 0.089, df: 0.07, db: 0.115, p: 2.5, tz: -0.35, tx: -0.35 },
      { z: 0.050, w: 0.088, df: 0.035, db: 0.11, p: 2.5, tz: -0.85, tx: -0.2 },
    ],
  },
  suit: { base: '#30323f', shadow: '#1a1b25', rim: '#857c84', shirt: '#e8d6c3', shirtShadow: '#b39b88', tie: '#15141a' },
};

// ---------- builder ----------
function mats(s) {
  const id = s.id, rimDir = s.rimDir ?? [0.85, 0.35, 0.35];
  return {
    skin: toon(`${id}_skin`, { ...s.skin, rimDir, rimMin: 0.74, rimDot: 0.45 }),
    hair: toon(`${id}_hair`, { base: s.hair.base, shadow: s.hair.shadow, rim: s.hair.rim ?? '#9a7a62', rimDir, rimMin: 0.75, rimDot: 0.45, brush: 0.2 }),
    suit: toon(`${id}_suit`, { base: s.suit.base, shadow: s.suit.shadow, rim: s.suit.rim, rimDir, rimMin: 0.75, rimDot: 0.45, mottle: 0.08 }),
    shirt: toon(`${id}_shirt`, { base: s.suit.shirt, shadow: s.suit.shirtShadow }),
    tie: toon(`${id}_tie`, { base: s.suit.tie, shadow: '#08080b', mottle: 0.0 }),
    white: toon(`${id}_eyewhite`, { base: '#ebe3d6', shadow: '#ad9f90', mottle: 0, brush: 0.05 }),
    iris: flat(`${id}_iris`, s.eyes.iris),
    ink: flat('Ink', INK),
    hull: flat('InkHull', INK, { cull: true }),
    brow: flat(`${id}_brow`, s.brows.color),
    mouth: flat(`${id}_mouth`, s.mouth.color),
    line: flat(`${id}_line`, s.lineColor ?? '#6a3426'),
    streak: flat(`${id}_streak`, s.hair.streak),
    glint: flat('Glint', '#fff6e8'),
  };
}

export function build(s, { loc = [0, 0, 0], rot = 0, headRot = [0, 0, 0], coll = null } = {}) {
  const M = mats(s);
  const id = s.id;
  const root = empty(`${id}_root`, loc, { coll });
  root.rotation_euler = [0, 0, rad(rot)];
  const head = empty(`${id}_head`, [0, 0.005, 0.2], { parent: root, coll });
  head.rotation_euler = headRot.map(rad);
  const H = s.head;
  const P = { parent: head, coll };

  // skull
  const skull = loft(`${id}_skull`, H, M.skin, { sides: 30, smooth: true, ...P });
  outline(skull, M.hull, 0.0018);

  // nose: diamond-section loft sitting on the face
  const n = s.nose;
  const ny = (z) => surf(H, 0, z)[1];
  const noseRings = [
    { z: n.top, w: n.width * 0.42, df: 0.004, db: 0.012, p: 1.5, y0: ny(n.top) + 0.004 },
    { z: (n.top + n.tip) / 2, w: n.width * 0.55, df: n.len * 0.45, db: 0.012, p: 1.5, y0: ny((n.top + n.tip) / 2) + 0.004 },
    { z: n.tip + 0.006, w: n.width * 0.75, df: n.len * 0.88, db: 0.012, p: 1.6, y0: ny(n.tip) + 0.004 },
    { z: n.tip - 0.004, w: n.width, df: n.len * 0.86, db: 0.012, p: 1.8, y0: ny(n.tip - 0.004) + 0.006 },
    { z: n.base, w: n.width * 0.62, df: n.len * 0.55, db: 0.012, p: 1.8, y0: ny(n.base) + 0.004 },
  ];
  const nose = loft(`${id}_nose`, noseRings, M.skin, { sides: 8, ...P });
  outline(nose, M.hull, 0.0012);
  for (const sx of [-1, 1]) {
    const nb = ny(n.base);
    stroke(`${id}_nostril${sx}`, curve([[sx * 0.004, nb - n.len * 0.5, n.base + 0.004], [sx * 0.011, nb - n.len * 0.38, n.base + 0.006], [sx * 0.017, nb - n.len * 0.18, n.base + 0.011]], 4), M.ink, { w: 0.0024, center: [0, 0, n.base + 0.05], ...P });
  }

  // ears
  for (const sx of [-1, 1]) {
    const w = H[7].w;
    const ear = blob(`${id}_ear${sx}`, [sx * (w + 0.004), 0.016, -0.012], [0.008, 0.019, 0.031], M.skin, { rot: [0, 0, sx * 12], ...P });
    outline(ear, M.hull, 0.0012);
    stroke(`${id}_earline${sx}`, curve([[sx * (w + 0.011), 0.008, 0.008], [sx * (w + 0.012), 0.014, -0.012], [sx * (w + 0.01), 0.012, -0.03]], 4), M.line, { w: 0.002, center: [0, 0.01, -0.01], ...P });
  }

  // eyes
  const e = s.eyes;
  for (const sx of [-1, 1]) {
    const c = surf(H, sx * e.x, e.z, -0.0015);
    blob(`${id}_white${sx}`, c, [e.w, 0.005, e.h], M.white, { rot: [0, 0, sx * -14], seg: 12, rings: 6, shadow: false, ...P });
    const ic = [c[0] + e.look[0], c[1] - 0.004, c[2] + e.look[1] - e.h * 0.1];
    blob(`${id}_iris${sx}`, ic, [e.h * 0.95, 0.002, e.h * 0.95], M.iris, { seg: 10, rings: 5, shadow: false, ...P });
    blob(`${id}_glint${sx}`, [ic[0] - 0.002, ic[1] - 0.0022, ic[2] + 0.002], [0.0016, 0.0008, 0.0016], M.glint, { seg: 6, rings: 3, shadow: false, ...P });
    // heavy lid: skin cap over the top of the eye, ink line on its lower edge
    const lidZ = c[2] + e.h * (1.1 - e.lid);
    blob(`${id}_lid${sx}`, [c[0], c[1] - 0.006, lidZ + e.h * 0.55], [e.w * 1.18, 0.0045, e.h * 0.62], M.skin, { rot: [0, 0, sx * -14], seg: 12, rings: 6, shadow: false, ...P });
    const lid = [-1, -0.5, 0, 0.5, 1].map((u) => surf(H, c[0] + u * e.w * 1.05, lidZ + (1 - u * u) * e.h * 0.18 - (u * sx > 0 ? 0.0015 : 0), 0.0075));
    stroke(`${id}_lidline${sx}`, curve(lid, 4), M.ink, { w: 0.0032, center: [0, 0.03, 0], taper: 0.35, ...P });
    const low = [-0.8, 0, 0.9].map((u) => surf(H, c[0] + u * e.w, c[2] - e.h * 0.85 + u * u * e.h * 0.25, 0.006));
    stroke(`${id}_lowlid${sx}`, curve(low, 4), M.line, { w: 0.0014, center: [0, 0.03, 0], ...P });
  }

  // brows: thick tapered dry-brush strokes
  const b = s.brows;
  for (const sx of [-1, 1]) {
    const raise = sx < 0 ? b.raiseL : b.raiseR;
    const pts = [0.012, 0.03, 0.047, 0.058].map((x, i) => surf(H, sx * (x + (b.len - 0.046) * 0.5), b.z + raise * [0.3, 1, 0.9, 0.2][i] + [0, 0.003, 0.002, -0.004][i], 0.004));
    stroke(`${id}_brow${sx}`, curve(pts, 5), M.brow, { w: b.w, wEnd: b.w * 0.45, taper: 0.5, center: [0, 0.03, 0], ...P });
  }

  // mouth: a smirk, the right corner pulled up
  const m = s.mouth;
  const mp = [[-m.wl, m.smirk * -0.15], [-m.wl * 0.4, -0.0025], [0.0, -0.002], [m.wr * 0.5, 0.0008], [m.wr, m.smirk]].map(([x, dz]) => surf(H, x, m.z + dz, 0.002));
  stroke(`${id}_mouth`, curve(mp, 5), M.mouth, { w: 0.0032, taper: 0.3, center: [0, 0.03, m.z], ...P });
  const lip = [[-m.wl * 0.4, -0.009], [0.004, -0.0105], [m.wr * 0.45, -0.0085]].map(([x, dz]) => surf(H, x, m.z + dz, 0.002));
  stroke(`${id}_lip`, curve(lip, 4), M.line, { w: 0.0022, taper: 0.2, center: [0, 0.03, m.z], ...P });

  // wrinkle and plane-change lines
  (s.lines ?? []).forEach((ln, i) => {
    const pts = ln.map(([x, z]) => surf(H, x, z, 0.0012));
    stroke(`${id}_line${i}`, curve(pts, 5), M.line, { w: 0.0019, center: [0, 0.02, -0.02], ...P });
  });

  // hair shell + brushed streaks
  if (s.hair?.rings) {
    const hair = loft(`${id}_hair`, s.hair.rings, M.hair, { sides: 30, capBot: false, smooth: true, ...P });
    outline(hair, M.hull, 0.002);
    const R = s.hair.rings;
    for (let k = 0; k < 9; k++) {
      const z = R[1].z - 0.008 - k * 0.011;
      const a0 = 0.45 + (k % 3) * 0.12, a1 = 2.3 - (k % 2) * 0.2;
      for (const sx of [-1, 1]) {
        const pts = [0, 0.33, 0.66, 1].map((u) => shellPt(R, sx * (a0 + (a1 - a0) * u), z - u * 0.012, 0.0015));
        stroke(`${id}_streak${k}_${sx}`, curve(pts, 4), M.streak, { w: 0.0035, taper: 0.15, center: [0, 0, 0], ...P });
      }
    }
  }

  // neck and suit bust (root space)
  const B = { parent: root, coll };
  const neck = loft(`${id}_neck`, [
    { z: 0.15, w: 0.05, df: 0.047, db: 0.05, y0: 0.02 },
    { z: 0.02, w: 0.057, df: 0.054, db: 0.055, y0: 0.012 },
  ], M.skin, { sides: 16, smooth: true, ...B });
  outline(neck, M.hull, 0.0015);
  const T = [
    { z: 0.035, w: 0.07, df: 0.066, db: 0.07, p: 2.4 },
    { z: 0.0, w: 0.15, df: 0.09, db: 0.085, p: 2.8 },
    { z: -0.05, w: 0.215, df: 0.115, db: 0.105, p: 3.2 },
    { z: -0.11, w: 0.232, df: 0.128, db: 0.112, p: 3.4 },
    { z: -0.3, w: 0.222, df: 0.132, db: 0.112, p: 3.2 },
    { z: -0.7, w: 0.205, df: 0.12, db: 0.105, p: 3.0 },
  ];
  const suit = loft(`${id}_suit`, T, M.suit, { sides: 28, smooth: true, ...B });
  outline(suit, M.hull, 0.003);
  // shirt V, tie, collar points, lapel edges
  const sv = (x, z, o) => surf(T, x, z, o);
  const shirt = mk(`${id}_shirt`, [sv(-0.062, 0.03, 0.002), sv(0.062, 0.03, 0.002), sv(0, -0.22, 0.004), sv(0, 0.04, 0.004)], [[3, 0, 2, 1]], M.shirt, B);
  shirt.visible_shadow = false;
  const tie = mk(`${id}_tie`, [sv(-0.012, 0.02, 0.006), sv(0.012, 0.02, 0.006), sv(0.009, -0.004, 0.007), sv(0.018, -0.26, 0.006), sv(0, -0.29, 0.007), sv(-0.018, -0.26, 0.006), sv(-0.009, -0.004, 0.007)], [[0, 6, 2, 1], [6, 5, 4, 3, 2]], M.tie, B);
  outline(tie, M.hull, 0.0012);
  for (const sx of [-1, 1]) {
    const col = mk(`${id}_collar${sx}`, [sv(sx * 0.008, 0.028, 0.008), sv(sx * 0.056, 0.046, 0.004), sv(sx * 0.024, -0.012, 0.009)], [sx > 0 ? [0, 2, 1] : [0, 1, 2]], M.shirt, B);
    outline(col, M.hull, 0.0012);
    const lap = [[0.066, 0.034], [0.08, -0.04], [0.112, -0.07], [0.078, -0.085], [0.03, -0.22]].map(([x, z]) => sv(sx * x, z, 0.007));
    stroke(`${id}_lapel${sx}`, lap, M.ink, { w: 0.0035, taper: 0.6, center: [0, 0.05, -0.1], ...B });
    const lap2 = [[0.062, 0.03], [0.04, -0.06], [0.02, -0.21]].map(([x, z]) => sv(sx * x, z, 0.007));
    stroke(`${id}_lapelin${sx}`, curve(lap2, 4), M.ink, { w: 0.003, taper: 0.5, center: [0, 0.05, -0.1], ...B });
  }
  return { root, head };
}
