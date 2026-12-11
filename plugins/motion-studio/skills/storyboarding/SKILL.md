---
name: storyboarding
description: Turn a script into a storyboard - scenes, shots, timings, camera, transitions, assets to generate and the engine for each scene - written as storyboard.json for the studio scripts. Use after script-writing and before building or generating any asset; also to re-time a video to music.
---

# Storyboarding

The storyboard is the contract between the idea and the build. Every scene says what is seen, for how long, made by which engine, from which assets. Save it as `projects/<p>/storyboard.json` (validated by `scripts/validate.ts`).

## Steps

1. Split the script into **scenes** (a change of place, idea or layout) and scenes into **shots** (a change of camera or framing).
2. Time each scene from the VO (2.5 words/s) or, when music leads, from the beat grid (`music` skill, `beats.py`): scene starts on downbeats.
3. For each scene choose the **engine** (see `video-director`) and list the **assets**: existing files, or `generate` entries for providers.
4. Write the key frame description for each scene: subject, framing, camera move, text on screen, colours.
5. Make or generate **3-6 key frames** for anything over 10 s and show them before building.
6. Run `node scripts/validate.ts projects/<p>` until it passes.

## storyboard.json

```json
{
  "fps": 30,
  "music": { "file": "assets/audio/music.wav", "bpm": 120, "beats": "assets/audio/music.beats.json" },
  "scenes": [
    {
      "id": "hook",
      "start": 0, "duration": 3,
      "engine": "hyperframes",
      "description": "Black frame, giant white headline slams in word by word.",
      "camera": "static, slight push-in 3%",
      "text": ["ONE PROMPT", "→ LAUNCH VIDEO"],
      "transition_out": "whip-pan",
      "assets": [],
      "generate": []
    },
    {
      "id": "product-hero",
      "start": 3, "duration": 4,
      "engine": "blender",
      "description": "Phone on a turntable, rim light, app UI on screen.",
      "camera": "orbit 40° left to right, 35 mm",
      "assets": ["assets/brand/ui-home.png"],
      "generate": [
        { "kind": "image", "provider": "manual", "prompt": "studio product shot of a matte black phone...", "out": "generated-assets/hero-ref.png" }
      ]
    }
  ]
}
```

Scenes must tile the timeline: each `start` equals the previous `start + duration`. `validate.ts` checks this.

## Shot vocabulary

| Shot | Use |
|---|---|
| Extreme wide / establishing | where we are; scale |
| Wide | subject + context |
| Medium | interaction with UI or object |
| Close-up | detail, emotion, the one feature |
| Macro | texture, premium feel (product) |
| Over-the-shoulder / POV | the user's view of the app |
| Top-down | desks, maps, flat-lays, recipes |

## Transitions (pick a system, not a mix)

- **Match cut**: shape or motion continues across the cut. Best for launch films.
- **Whip / swipe**: fast energy; hide the cut in motion blur.
- **Morph**: one UI element becomes the next scene (see `launch-motion`).
- **Hard cut on the beat**: cleanest; use for most shorts.
- **Dissolve**: time passing; longform and documentary only.

## Rules

- One focal point per shot. If two things matter, make two shots.
- Hold any text for at least 1.2 s + 0.3 s per word.
- Plan the vertical (9:16) and horizontal (16:9) framings together when both are delivered: keep the subject in the centre 56% of width.
- Mark every generated asset with provider, prompt and output path so it can be regenerated and its license tracked.
