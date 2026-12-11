---
name: music
description: Music, sound design and the final audio mix for any video - choosing or generating a track with a clear license, scoring to the story arc, beat grids for cutting on the beat (tempo, downbeats, drops), fitting a track to an exact length, sound effects on cue, ducking music under voice-over, and loudness to platform spec. Use whenever a video needs music, SFX, a beat-synced edit or a final mix.
---

# Music & sound

Sound is half of a video's quality. The rule: **pick the track first, cut to it, mix last.**

```
choose/generate track ─▶ beats.py (grid) ─▶ cut picture on the grid ─▶ fit.py (exact length)
                                                                     └▶ mix.py (VO duck + SFX + LUFS) ─▶ final
```

Scripts are in `scripts/`. `beats.py` runs with `uv run` (installs numpy itself); `fit.py` and `mix.py` are standard library + ffmpeg.

## 1. Get a track (with a license you can name)

| Route | When | How |
|---|---|---|
| **Composed in code** | hand-drawn/2D pieces, full control, zero license risk | `anidoodle:anidoodle` scores music in code (21 genres) |
| **Generated** | custom length and mood, launch films | a music model through `providers/music-generation` or `hyperframes:media-use`; keep the provider's terms with the project |
| **Library track** | real instruments, fast | a royalty-free library; record title, artist, URL and license in `assets/audio/LICENSES.md` |
| **The user's own track** | brand already has music | ask for stems if they exist |

Never use commercial songs, "no copyright" uploads of unknown origin, or tracks whose license you cannot quote. See `references/sources.md`.

## 2. Score to the story

Map the arc before choosing tempo or genre (`references/scoring.md`):

| Beat of the video | Music |
|---|---|
| Hook (0-3 s) | starts *already moving*: no slow intro; or one sharp hit on frame 1 |
| Problem / setup | sparse, lower energy, room for voice |
| Reveal / product | the drop or the chorus lands here |
| Features | steady groove, cut every 2 or 4 beats |
| Logo / CTA | button ending or a final hit, then 0.5-1 s of ring-out |

## 3. Beat grid and cutting

```bash
uv run scripts/beats.py track.mp3 --cuts 2          # -> track.beats.json: bpm, beats, downbeats, bars, drops, cuts
```

- Cut on **downbeats** for big changes (new scene), on **beats** for fast montage, never between beats.
- Put the main reveal on the first **drop**: `fit.py --hit <video time>` shifts the track so it lands there.
- Engines read `beats.json` directly: HyperFrames/Remotion timelines can key scene starts to `downbeats[i]`.
- Typical tempos: 100-120 BPM for SaaS/launch, 120-128 for hype, 70-90 for cinematic or emotional pieces.
- If the tempo looks half or double, pass `--bpm` and check by ear.

## 4. Fit to length

```bash
python3 scripts/fit.py track.mp3 30 --beats track.beats.json             # end on a downbeat, 1.5 s fade
python3 scripts/fit.py track.mp3 30 --beats track.beats.json --hit 4.0   # drop lands at 4.0 s
python3 scripts/fit.py track.mp3 30 --fade 0                             # hard button ending
```

## 5. Mix

```bash
python3 scripts/mix.py --music music.30s.wav --vo vo.wav \
  --sfx whoosh.wav@1.2 --sfx hit.wav@27.5:-2 --video cut.mp4 -o final.mp4
```

- Music sits at -6 dB under the voice and dips about 10-15 dB more while the voice speaks (sidechain ducking, `--duck` to adjust).
- SFX: whoosh into transitions (start 0.1-0.2 s *before* the cut), soft clicks/pops on UI interactions, one impact on the logo. Three to eight SFX in a 30 s launch, not one per cut.
- Loudness: -14 LUFS integrated, -1 dBTP (social, YouTube). `--lufs -16` for podcasts and voice-led longform.

## QA before delivery

- Listen once with headphones and once on a phone speaker.
- Measure: `ffmpeg -i final.mp4 -af ebur128 -f null -` shows integrated loudness (target ±1 LU).
- No music in the first frame of a hook if the voice starts immediately; no clipped endings; no SFX louder than the voice.
