---
name: quality-control
description: QA a video before delivery - frame checks, text and safe zones, motion, audio loudness and sync, captions, encoding specs and licenses - with the commands to measure each. Use before showing any render to the user and before every final export.
---

# Quality control

Run this on every render before the user sees it. Fix, re-render, re-check. Report what you checked.

## 1. Technical specs

```bash
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt -show_entries format=duration -of compact final.mp4
ffmpeg -i final.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -12        # integrated LUFS + true peak
```

| Check | Pass |
|---|---|
| Resolution / aspect | exactly the preset (`tools/export.sh`) |
| Frame rate | constant, as planned (30 or 24) |
| Pixel format | yuv420p (plays everywhere) |
| Duration | within ±0.1 s of the plan |
| Loudness | -14 LUFS ±1, true peak ≤ -1 dBTP |
| Faststart | `moov` before `mdat` (export.sh does this) |

## 2. Look at frames

```bash
for t in 0 0.25 0.5 0.75 0.98; do ffmpeg -v error -y -ss $(echo "$t * $(ffprobe -v error -show_entries format=duration -of csv=p=0 final.mp4)" | bc) -i final.mp4 -frames:v 1 qc_$t.png; done
```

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
