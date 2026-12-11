# Where music comes from, and what to record

Licenses change. Read the current terms on the source's own site for every track, and record what you used.

## License log (required)

Every project keeps `assets/audio/LICENSES.md`:

```
| File | Title / Artist | Source URL | License / plan | Date checked |
|---|---|---|---|---|
| music.wav | "Night Drive" / Example Artist | https://... | Example Library standard license | 2026-12-11 |
```

## Kinds of source

| Kind | Examples | Check |
|---|---|---|
| Free libraries with their own license | Pixabay Music, Mixkit, YouTube Audio Library | allowed uses (ads? client work?), attribution needed? |
| Creative Commons | Free Music Archive, ccMixter | the exact CC variant per track: BY is fine for commercial work, NC is not, ND forbids editing |
| Subscription libraries | Artlist, Epidemic Sound, Musicbed, Uppbeat | the subscription must be active and cover the channel or client |
| AI music generators | providers in `providers/music-generation` | commercial use is often plan-dependent; save the generation ID and plan |
| Composed in code | anidoodle scores | yours; no third-party license |
| Public domain recordings | Musopen and similar | both the composition and the recording must be public domain |

## Red flags

- "No copyright music" channels with no license document.
- A track whose CC license includes NC (non-commercial), used for a product or launch video.
- Stock music re-uploaded by someone other than its author.
- Sound-alike prompts ("in the style of <famous song>") in a generator.

## Sound effects

Same rules. Free SFX libraries vary from CC0 to attribution-required. Synthesised SFX (anidoodle's seeded effects, or effects made with ffmpeg `anoisesrc`/`sine` and envelopes) carry no license risk.
