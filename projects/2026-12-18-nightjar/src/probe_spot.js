// Is the dark spot on the forehead in the close-ups a shadow cast by the hair? Render one frame with and without hair shadows. Changes nothing on disk.
const S = C.scene, out = [], hair = D.objects.get('Hair'), cap = D.objects.get('HairCap');
S.frame_set(params.frame ?? 745);
const shot = async (n) => { const r = await ba.render.frame({path: `${params.out}/${n}.png`, percentage: 50}); out.push([n, +r.stats.mean_luma.toFixed(3)]); };
await shot('spot_a');
const h0 = hair.visible_shadow; hair.visible_shadow = false; await shot('spot_b');
const c0 = cap ? cap.visible_shadow : null; if (cap) cap.visible_shadow = false; await shot('spot_c');
hair.visible_shadow = h0; if (cap) cap.visible_shadow = c0;
return {out, cap: !!cap, names: D.objects.map(o => o.name).filter(n => /hair/i.test(n))};
