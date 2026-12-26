# HyperFrames engine

HTML rendered to video by seeking a paused timeline frame by frame. The default engine of this studio: it also composes clips from the other engines.

**Skills:** `hyperframes:hyperframes` (read first), `hyperframes:hyperframes-cli`, `hyperframes:hyperframes-registry` (~450 blocks), `hyperframes:media-use`.

```bash
cd projects/<project>
# src/index.html starts as an animatic; replace it scene by scene (delete its first line first)
npx hyperframes add <block>            # from the registry, inside src/
node ../../scripts/preview.ts .         # = npx hyperframes preview
npx hyperframes check --json            # layout/contrast/motion gate before rendering
node ../../scripts/render.ts . --quality draft    # then --quality delivery
```

- Quality: `draft` (iterate) → `looks` (default, CRF 16) → `delivery` (final).
- Captions from the `captions` skill: load `generated-assets/words.pages.json` and drive word highlights from the timeline, or let `render.ts` burn them in afterwards.
- Beat sync: load `assets/audio/music.beats.json` and place scene starts on `downbeats[i]`.
