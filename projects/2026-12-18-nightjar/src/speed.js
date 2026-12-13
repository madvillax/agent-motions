// Cheaper volumetrics and samples; time one frame against the stills.
const S = C.scene;
S.eevee.taa_render_samples = params.taa;
S.eevee.volumetric_tile_size = params.tile;
S.eevee.volumetric_samples = params.vs;
S.eevee.volumetric_shadow_samples = params.vss;
await ba.session.save({ path: params.save });
const out = [];
for (const t of params.times) {
  S.frame_set(Math.round(t * 30) + 1);
  const t0 = Date.now();
  const r = await ba.render.frame({ path: `${params.out}/speed-t${t.toFixed(2)}.png` });
  out.push({ t, ms: Date.now() - t0, luma: +r.stats.mean_luma.toFixed(3) });
}
return out;
