// Render test stills at the given times (seconds) from the live session.
const out = params.out, pct = params.pct ?? 50, res = [];
for (const t of params.times) {
  const f = Math.round(t * 30) + 1;
  C.scene.frame_set(f);
  const r = await ba.render.frame({ path: `${out}/t${t.toFixed(2)}.png`, percentage: pct });
  res.push({ t, f, luma: +r.stats.mean_luma.toFixed(3), clip: r.stats.clipped_pct });
}
return res;
