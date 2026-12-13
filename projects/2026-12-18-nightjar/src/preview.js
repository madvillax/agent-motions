// Preview for scripts/preview.ts: a labelled contact sheet of 12 frames sampled across the shot.
// params: { blend, out } (absolute paths). Runs in its own "<project>-preview" session.
// preset "scene" renders with the scene's own engine, so Cycles-only looks (a shadow-catcher floor)
// match the final render; eevee_fast would draw that floor as a white plane. Low samples, small tiles.
await ba.session.open({ path: params.blend });
const sheet = await ba.render.contact_sheet({ path: params.out, count: 12, preset: "scene", samples: 16 });
return { path: sheet.path, width: sheet.width, height: sheet.height };
