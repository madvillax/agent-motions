# Silas Vane is Nightjar

Original spy teaser · 107.6 s · 16:9 1920x1080 · 30 fps · created 2026-12-18

## What it is
A "*name* is *codename*" reveal teaser for an original agent, cut to the user's theme track. The user pointed at a YouTube video of a real actor presented as a famous film spy; that actor's likeness and that franchise's character are not used. Everything on screen is original: own characters, names, locations and title card. No gun-barrel opening, no franchise numbers, logos or props.

## Characters (original)
- **Silas Vane, "Nightjar"**: late 30s, lean long face, strong angular jaw, dark swept-back hair, narrow knowing eyes, a slow half-smile. Charcoal suit, black tie, white shirt.
- **The Handler**: 60s, gold-rimmed square glasses, close-cropped greying hair, lined face, unreadable stare. Dark suit, grey shirt and tie.
- **Augustin Krell** (the target): 50s, pale linen suit, silver beard, heavy-lidded eyes, signet ring. Desert compound.
- **Ines Marlowe**: field agent, short black hair, green coat. One scene.

## Look
From the user's two reference paintings (another artist's fan art; used only as a description of the look, never shown, traced or named in prompts):
- caricatured anatomy, long faces and big angular jaws, simplified planes
- flat colour with hard-edged shadow shapes, no soft gradients on skin
- warm rim light on one side, a thin pale halo outline separating figure from background
- brushy, dry-brush hair and edges; visible paper grain
- backgrounds soft, blurred and desaturated (grey, dusty ochre, dusk pink); faces warm brown and amber
- palette: charcoal suits, slate grey, warm amber skin, dusk rose, one accent red

## Music
The user's file: `assets/audio/theme-source.mp3` (Dr. No theme recording, 107.6 s, 143 BPM, bar = 1.68 s, first downbeat 0.634 s). The whole track is used; the picture is cut to its bars. Grid: `assets/audio/theme-source.beats.json`.

| Section | Time | Bars | Music | Picture |
|---|---|---|---|---|
| A intro | 0 - 7.48 | 0-3 | quiet vamp | night harbour in rain, a figure walks away |
| B build | 7.48 - 20.81 | 4-11 | vamp grows | the Handler, the dossier, Krell's photo, "You're out of time." |
| C drop 1 | 20.81 - 30.84 | 12-17 | brass hits | Silas turns into the light; platform, cufflink, pistol, headlights |
| D dip | 30.84 - 40.90 | 18-23 | drops then builds | Krell's compound at dusk, the map, the climb |
| E main | 40.90 - 77.70 | 24-45 | loudest; brightest 54-64 s | action montage, 2-bar cuts, 1-bar cuts at 54-64 s |
| F breath | 77.70 - 81.11 | 46-47 | breakdown | Silas alone at a rain window, "Who are you, really?" |
| G reprise | 81.11 - 99.76 | 48-58 | theme returns | the long table, the standoff, the dossier slid back |
| H end | 99.76 - 107.59 | 59 + ring-out | final chord | title: SILAS VANE / is / NIGHTJAR |

## Sound
Music only, no voice-over. Two short on-screen lines in a serif face. A few SFX (rain bed, paper slide, a lighter, one impact on the title) under the music. Mix to -14 LUFS, true peak under -1 dBTP (the source peaks at +0.2 dBFS).

## Rights
- Track: commercial recording supplied by the user. Not licensed; this is a personal edit. Platforms may claim, mute or block it. Media folders are git-ignored.
- Hero painting: made and supplied by the user. It depicts a real actor in a well-known film role; it is animated without changing the face, as a personal fan edit, not for commercial use or to suggest an official announcement.
- Art: generated or drawn for this project, logged in `generated-assets/manifest.json`. No real person's likeness.

## Current direction (2026-12-18): animate the user's painting
The user made their own character painting (`assets/art/hero-source.webp`) and asked for it to be animated with realistic, smooth lighting, rendered with Baku. This replaces the code-drawn Silas Vane build (kept in `src/nj.js`, `src/chars.js`, `src/lookdev.js` for reference).

- **Cut:** 0 - 32.3 s of the theme, ending on a flash and cut to black at 30.84 s with a 1.4 s music fade. Seven shots on bar lines: emerge from darkness (0), gun (7.48), eye (10.80), pull-back reveal (14.15), muzzle flash on the first brass hit (20.81), parallax slide (24.16), push into the eyes (27.50).
- **Build:** `src/tools/layers.py` splits the painting into background, body and hand/gun planes (macOS Vision cut-out, dark fill behind the hand, rim map). `src/hero.js` puts them at 16 / 10 / 8.2 m in EEVEE: a backlight through drifting haze, a sweeping warm key, a muzzle-flash light and sprite, lit dust, eased cameras with depth of field and motion blur, keyed scene properties for every shader value. `src/hero.blend` is the saved scene.
- **Render:** `ba --session nightjar render.sequence` to `output/nightjar/hero_frames/`, then `bash src/tools/assemble.sh` (grain, vignette, 2.2:1 letterbox, audio).
- **Audio:** `assets/audio/hero-mix.wav`, two-pass loudnorm to -14 LUFS, peak -1.5 dB.
- **The face is never altered:** only camera, light, haze and dust move. No titles, logos or franchise marks are added.

## Decisions log
- 2026-12-18: project created from template `animated-stories`.
- 2026-12-18: user asked for the linked video redrawn in the reference painting style. Made an original agent instead (no real actor, no franchise character).
- 2026-12-18: user supplied the theme track; whole track used, picture cut to its bars, 16:9.
- 2026-12-18: user chose code-drawn art, then asked to render with Baku; look-dev of Silas in toon paint. User then asked for "more realistic" and supplied their own painted character image to animate, with "perfect lighting, smooth animation" (Baku or Blender MCP). Switched to a 2.5D relit animation of their painting, 0 - 32.3 s.

## Direction 3 (2026-12-18): original 3D sequence, 25.8 s

The user asked for a shot-for-shot remake of the reference video with the actor's face. Declined: this is an original sequence
with an original face, in the look of the user's painting (flat amber planes, hard brush edges, black shadows, haze, dust).
Lighting from the painting: one warm key from screen right, half the face in shadow, dark set. Audio: `assets/audio/seq-mix.wav`
(theme 0-25.83 s, fade from 24.5 s). Engine: Baku (EEVEE); character model fetched through Blender MCP (source and licence to be logged).

| # | Time (s) | Shot |
|---|---|---|
| 1 | 0.00-4.07 | Black. A slit of warm light opens; a silhouette walks out of haze towards a low, wide camera. |
| 2 | 4.07-7.48 | Profile tracking shot, waist up: he walks, the key light rakes across the face. |
| 3 | 7.48-10.80 | Insert: hand goes into the jacket and draws the pistol. Shallow focus. |
| 4 | 10.80-14.15 | From behind, low: he stops, head turns over the shoulder. |
| 5 | 14.15-17.47 | Slow push-in on the face, half lit. Dust in the beam. |
| 6 | 17.47-20.81 | Quarter orbit as the arm rises into the aim. |
| 7 | 20.81-24.16 | Down the barrel, gun soft, eyes sharp. Flash and small shake on the brass hit at 20.81. |
| 8 | 24.16-25.83 | Hold on the eyes; cut to black at 25.2. |

### Direction 3 as built (2026-12-18)

- Route: Baku (headless Blender 5.3, EEVEE) for everything; the Blender app and its MCP were not needed.
- Character: Quaternius Universal Base Characters (CC0) + Universal Animation Library (CC0), see `assets/models/LICENSES.md`.
  Tuxedo is a shell made from the body surface; styling follows the user's painting (swept brown hair, black tie, pistol, pale eyes).
- Shot 3 changed from "draws the pistol" to "checks the pistol" (the library has a reload motion, no draw).
- Build: `src/build_char.js` -> `src/char.blend`; `src/seq.js` -> `src/seq.blend`; assemble with `src/tools/assemble_seq.sh`.

## Direction 3, painted pass (2026-12-18)

Feedback: motion is good; make the character closer to the painting and the film read as frame-by-frame painted animation.

- Paint shader (`src/c3d.js`): surface dry-brush noise plus screen-space strokes that are re-drawn every third frame (scene property `boil`), a soft ramp mixed into the hard planes, satin lapels, thin ink shell (`outline`).
- Whole-frame Kuwahara filter in the compositor (`seq.js`, `kuw` = 7 px at 1080p). Motion blur off, so every frame is a clean painting.
- Character (`src/build_char.js`): white shirt collar ring, larger bow tie, eyes turned 7 degrees down so the iris sits in the lid opening. The face is still the CC0 model's own.
- Hero shot (shots 7-8): one-arm aim by IK toward a point beside the lens, head locked to the lens by a keyed Copy Rotation, camera 22 degrees to the figure's right, key light from camera right. Layout follows the painting: soft gun lower left, sharp half-lit face right.
- Set: painted walls instead of a void; dust motes hidden in the two close shots; handheld drift on every camera.
- Frames: `output/nightjar/seq2_frames`. Previous version kept as `nightjar-3d.mp4`; scripts of that version as `src/*.v1.js`.

## Direction 4, model-sheet character, first attempt (2026-12-22; superseded, never delivered)

This quick build was dropped when the user asked for a production-grade reconstruction (Direction 5).
Its files stay for reference; `output/nightjar/seq3_frames/` holds only 31 test frames of it.

The user supplied a full character model sheet (turnaround, hair, eye and brow detail, lapel and bow tie,
cuffs, pocket square, palette swatches, expressions) and asked for that character in the film in place of
the previous one, built in Baku with the finn-x-blender-mcp method.

- **Build:** `src/build_char2.js` → `src/char2.blend` (the previous character stays in `build_char.js` /
  `char.blend`). finn-x rule followed: the CC0 base body stays as the figure and only what goes around it
  is built. The face is the base model's own; it was not modelled on any real person.
- **Tuxedo:** the suit is the clothed part of the body mesh projected onto tailored surfaces (a
  super-ellipse per height for the torso, a cone for each sleeve and trouser leg), so it keeps the body's
  skinning but loses its muscles. A Corrective Smooth after the armature softens joints like cloth.
  Draped on top: shirt front with three studs, satin peak lapels, pocket square, jacket skirt with a
  cutaway below the button, shirt collar, jacket collar, butterfly bow tie, cuffs, oxford shoes.
- **Hair:** about 100 tapered locks swept up and back over an ellipsoid fitted to the skull, rigid to
  the head bone, UVs along each lock so stretched noise reads as strands; the old cap stays underneath
  as dark filler.
- **Palette:** `SHEET` in `src/c3d.js`, taken from the sheet's skin, hair and shirt swatches. The tuxedo
  is a neutral near-black rather than the sheet's cool charcoal, which read as navy against the amber set.
- **Checks:** `src/turn.js` renders a turnaround (front, 3/4, side, back, head close-ups) for comparing
  with the sheet: `stills/char2a` … `char2d`. Film stills: `stills/v3a` … `v3c`.
- **Film:** `src/seq.js` unchanged (same eight shots, cameras, lights, 775 frames); it now opens
  `char2.blend` and saves `src/seq2.blend`.

## Direction 5, production model-sheet character (2026-12-22 to 2026-12-23)

The user asked for a production-grade 3D reconstruction of their model sheet (`refs/model-sheet.png`), built in Baku,
then for that character to replace the previous one in the film and for the film to be rendered with the theme.

- **Route:** Baku (headless Blender 5.3, EEVEE) for everything. Three.js was offered by the user as an option; Baku was
  kept because the rig, shape keys, paint shaders and the film scene all live there.
- **Likeness:** the sheet's portraits are of a real actor. The face of this model is an original one in the sheet's
  style; hair, tuxedo construction, palette, painted shading, proportions and the five expressions follow the sheet.
- **Character:** six scripted stages with a checkpoint each (`bash src/build_char3.sh <session> [first stage]`):
  `ch1_base.js` → `ch2_suit.js` → `ch3a_lids.js` → `ch3b_face.js` → `ch3c_hair.js` → `ch4_rig.js` → `src/char3.blend`.
  Full notes, colours and rig controls: `assets/characters/silas-vane/sheet.md`.
  Rendered sheet: `assets/characters/silas-vane/model-sheet-3d.png` (`src/shots.js` + `src/tools/model_sheet.py`).
- **Film:** `src/seq3.js` (a copy of `seq.js`; the eight shots, cameras and timing are unchanged) → `src/seq3.blend`.
  New in it: face acting keyed on the rig dials (focus, suspicion on the look over the shoulder, blinks, eyes finding
  and tracking the lens, a half smile on the last shot), finger curls for the grip, the pistol easing down across the
  last cut, a kicker light on shot 4, shot 8 at 120 mm.
- **Exposure:** the character's ramps were tuned under the sheet's suns; the film's spots are about three times hotter.
  Each character material multiplies its light by the scene property `cexp`, keyed per shot (0.24 to 0.34), so the
  palette steps land where they do on the sheet.
- **Render:** 775 frames at 1920x1080, two sessions in parallel (1-388 and 389-775), about 3.7 s a frame on the GPU,
  to `output/nightjar/seq_char3_frames/`. Assembled with `src/tools/assemble_seq.sh` and `assets/audio/seq-mix.wav`.
- **Delivered:** `output/nightjar/nightjar-3d-model-sheet-character.mp4` (25.83 s, 1920x1080, 30 fps, H.264 + AAC,
  -13.9 LUFS, peak -1.5 dBFS) and `-720p.mp4`.
- **Checked:** all 775 frames present; contact sheet of 20 frames across the eight shots; frame strips of the blink in
  shot 5, the aim in shot 6 and the last cut. **Not checked:** playback by eye at full speed (paint boil, cut rhythm
  against the music), and phone-speaker listening.
- **Rights:** unchanged. The theme is a commercial recording; publishing needs a licence.
