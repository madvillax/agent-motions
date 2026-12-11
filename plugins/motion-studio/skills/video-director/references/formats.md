# Delivery formats

`tools/export.sh <preset> in.mp4` produces these. All: H.264 High, yuv420p, AAC 48 kHz, `+faststart`, -14 LUFS / -1 dBTP.

| Preset | Size | FPS | Use | Max length |
|---|---|---|---|---|
| `short` | 1080x1920 (9:16) | 30 | Reels, TikTok, YouTube Shorts | 60-90 s (Shorts up to 3 min) |
| `feed` | 1080x1350 (4:5) | 30 | Instagram / LinkedIn feed | 60 s |
| `square` | 1080x1080 (1:1) | 30 | X, LinkedIn, ads | 60 s |
| `long` | 1920x1080 (16:9) | 30 | YouTube, site hero, decks | - |
| `long4k` | 3840x2160 (16:9) | 30 | YouTube 4K, Product Hunt, keynotes | - |
| `cinema` | 1920x1080 (16:9) | 24 | filmic launch / brand film | - |

## Shorts safe zone (1080x1920)

```
+-------------------------+  0
|  platform UI / avoid    |
+-------------------------+  220
|                         |
|   SAFE: hook, captions, |
|   product, CTA          |
|                         |
+-------------------------+  1500
|  captions/UI / avoid    |
+-------------------------+  1920
```
Keep 64 px side margins. Captions sit around y 1180-1400.

## Bitrate guide (CRF 18 is the default)

- 1080p30: 8-12 Mbps
- 4K30: 35-45 Mbps
- Upload masters; platforms re-encode.

## Length guide

| Kind | Length |
|---|---|
| Hook short | 7-20 s |
| Product launch | 30-60 s (teaser 15 s cut) |
| Feature demo | 45-90 s |
| Explainer short | 30-60 s |
| Longform explainer | 3-10 min |
