---
name: quality-control
description: QA a video before delivery - frame checks, text and safe zones, motion, audio loudness and sync, captions, encoding specs and licenses - with the commands to measure each. Use before showing any render to the user and before every final export.
---

# Quality control

Run this on every render before the user sees it. Fix, re-render, re-check. Report what you checked.

## 1. Measure

`render.ts` runs this on every deliverable. Run it alone after any other export:

```bash
node scripts/qc.ts <project>
node scripts/qc.ts path/to/video.mp4 --format short --duration 30 --lufs -14
```

It checks size, frame rate, pixel format, length, fast start, loudness (target ±1 LUFS), true peak, missing or silent sound, black frames and stretches where nothing moves for 3 s. Errors stop the hand-over. Weigh each warning, and say why if you keep it.

## 2. Look at frames

Open the `.sheet.jpg` contact sheet written next to each video, then any frame that looks off at full size (`ffmpeg -ss <t> -i final.mp4 -frames:v 1 frame.png`). For HyperFrames projects also run `npx hyperframes check` in `src/`: it finds overlapping, cut-off and low-contrast text.

Open each frame and check:
- First frame is not black or empty (it is the thumbnail on many platforms).
- No clipped, overlapping or cut-off text; nothing in the 9:16 UI zones (top 220 px, bottom 420 px).
- Brand colours and logo correct; no stretched images.
- No placeholder text, lorem ipsum, broken images or missing fonts (fallback fonts are a tell).
- 3D: no fireflies, z-fighting, missing textures, pink materials, or noise in dark areas.

## 3. Motion

Watch the whole video at 1x, then scrub the transitions.
- No stutter or dropped frames; no flicker between frames.
- Easing on every move; nothing linear for UI.
- Each text holds long enough to read aloud twice.
- Cuts land on beats (when music-led).

## 4. Audio

- Voice intelligible over music on a phone speaker.
- No clicks at cuts; music ends cleanly (button or fade), not mid-phrase.
- SFX in sync with picture (±1 frame).
- Captions match the voice word for word; names spelled right.

## 5. Content and rights

- Every claim is the user's or verifiable.
- Every asset is listed in `assets/audio/LICENSES.md` or the project's `generated-assets/manifest.json` with its source.
- No real people's likeness or voices without consent; no trademarks of others used as if endorsed.

## Report

End every render hand-off with: path, duration, resolution, fps, LUFS, what was checked, and anything you could not check.
