# Doom: Lavender Buds (fan edit)

A 52.5 s vertical Short (1080x1920, 30 fps) cut to MF DOOM's "Lavender Buds". Personal fan edit.

## Story
- **0–19.9 s, the sung lines:** Doom alone in Latveria remembers Sue Storm: one summer, almost his, she chose another, something in him broke, Victor became Doom.
- **19.9–44.9 s, the instrumental:** what he did with it: the 1966 mask, the Power Cosmic, the Beyonder, Secret Wars, God Emperor with Sue at his side, and the one line of dialogue, "Doom has arrived" (the balloon in the user's panel).
- **44.9–52.5 s:** the Stark / Doom artwork animated, then the title.

## Look
Real comic artwork only; nothing is drawn in code. The reference is the edit at youtube.com/watch?v=jk8Odji8gQ8: painted comic art, figures lifted off their backgrounds and moved a little, slow drift, fades through white.
- Each shot is one artwork under a slow camera. In 11 shots the figure is cut out and moves against a painted-out copy of its own background (parallax, bob, push).
- The motion changes shot to shot: drift, pull-back reveal, accelerating push, tilt, pan, three-strip slam, whole-page reveal.
- Sung part: soft, fades through white, snow, lavender petals, embers. Instrumental: hard cuts on bar lines with a white flash, shake and a beat pulse.
- Captions are our own short serif lines. No song lyrics on screen.

## Music and dialogue
Music cut 0–52.461 s. One voice line, at the user's request: Doom's "stolen lives" sentence, taken from the YouTube clip the user linked (`assets/clips/doom-isolated-dialogue.m4a`, 17.2–28.2 s). Its four phrases sit one per bar from the beat drop: 20.55 s (mask close-up), 22.30 s (strips), 24.20 s and 26.10 s (the "power incarnate" tilt), ending at 28.7 s. The long pauses of the original are shortened; the whispered third phrase is lifted 5 dB. The music dips about 6 dB under the voice. Final mix -13.7 LUFS.

Rebuild the sound: `python3 src/tools/add-voice.py assets/clips/doom-isolated-dialogue.m4a 17.20:18.70@20.55 19.45:20.70@22.30 22.60:24.30@24.20+5 25.61:28.20@26.10-1`

The "Doom has arrived" balloon panel stays as a silent, on-screen line.

## Waiting on the user
- Video clips (old Marvel cartoon Doom, Avengers: Doomsday trailer) if live footage is wanted. None supplied; the edit is artwork only.
- The castle balcony and crowd panel from chat was never saved to disk; drop it in `assets/art/` to use it.

## Build
- `src/index.html`: the edit, a pure `seek(t)` page. `SHOTS` is the cut list. `src/art.js` (generated) lists the layers.
- `src/tools/fetch-art.py` + `wiki.py`: find and download artwork from the Marvel fandom wiki, with `sources.json`.
- `src/tools/cutout.swift`: lifts the subject with the macOS Vision foreground mask. `src/tools/prep-art.py`: resizes, builds cut-outs and background plates into `assets/art/opt/`.
- `node src/capture.mjs --stills 1.5,21` for stills; `--from --to --fps --out` for frames; FFmpeg encodes.
- `src/index.cartoon.html` is the earlier code-drawn version, kept for reference.

## Rights
The voice line is film or game dialogue isolated by a fan (origin not verified), an actor's performance used as recorded, not altered or cloned. Artwork is Marvel's (sources in `assets/art/web/sources.json` and `generated-assets/manifest.json`); the track is MF DOOM's. Nothing is licensed. This is a personal fan edit: a platform may claim, mute or block it. Media folders are git-ignored. The Stark / Doom artwork resembles a real actor; it is shown unaltered.

## Decisions
- 2026-12-11: first cut with code-drawn vintage comic scenes; then an "All Caps" look; then the user's two Kirby panels added.
- 2026-12-12: user found the drawn scenes too cartoonish and asked for a real Doom comics edit like the reference. Rebuilt from real artwork with layered motion.
- 2026-12-12: user asked for a slightly shorter cut and to remove the image of Sue in a party dress with suitors. That shot is gone (its slot goes to Sue breaking through rock and a longer hold on the tearing mask); five bars came out of the instrumental (whole 'power incarnate' page, demon tilt, single fist shot, battle pan, one balloon close-up). 61.9 s → 52.5 s.
- 2026-12-12: user linked a YouTube clip of isolated Doom dialogue and asked for the "stolen lives" line. Added over the first four bars of the instrumental.
