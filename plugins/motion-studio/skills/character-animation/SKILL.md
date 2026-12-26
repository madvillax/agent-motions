---
name: character-animation
description: Characters for animated stories, explainers and ads - design for consistency, rigs (2D cut-out, bone, 3D), walk and idle cycles, acting, lip-sync to voice, and keeping the same character across generated shots. Use when a video has a recurring character.
---

# Character animation

## Design for animation

- **Silhouette test**: fill the character black; it must still be recognisable.
- 3-5 colours, one signature element (hat, scarf, colour) that survives any angle or style.
- Write a **character sheet** in the project (`assets/characters/<name>/sheet.md`): turnaround (front, 3/4, side, back), expressions (neutral, happy, sad, angry, surprised, thinking), colours (hex), proportions (heads tall), personality in 3 words.

## Consistency across shots

| Route | How to keep the same character |
|---|---|
| Code/vector (anidoodle, HyperFrames, Remotion) | one component/rig reused; never redraw per scene |
| 3D (Blender, Three.js) | one rigged model; reuse it across projects from its `.blend` or `.glb` |
| Ricks Clips studio | `blender-3d:ricks-clips-studio` library/characters (20 ready characters) |
| Generated images/video | a reference image set (sheet + 3 angles) passed to every generation; same seed and prompt prefix; check each output against the sheet and regenerate drift |

## Rigs

- **2D cut-out**: separate parts (head, torso, upper/lower arms, hands, legs) with pivots at joints; mouth and eyes as swappable sets.
- **2D bones**: for smooth bends (Spine-style); good for tails, cloth, long limbs.
- **3D**: Rigify or Mixamo auto-rig for humanoids; shape keys for faces.

## Motion

| Cycle | Timing at 24-30 fps |
|---|---|
| Walk | 1 step per 12 frames (normal), 8 (brisk), 16 (slow) |
| Run | 1 step per 6-8 frames, body leans forward |
| Idle | breathing 2-4 s, blink every 3-5 s (3-frame blink), small weight shift |
| Head turn | 6-10 frames with an in-between blink for naturalness |

## Acting

- Every shot has a **thought** the character is having; pose for the thought, not the line.
- Anticipation before big actions; hold the key pose 6-12 frames so it reads.
- Eyes lead the head, the head leads the body.
- Contrast: stillness makes motion meaningful.

## Lip-sync

1. Get word timings from the VO: `captions` skill → `words.json`.
2. Map words to visemes (A/E/I, O, U, M/B/P, F/V, L, rest). For stylised characters, open/closed with 3 shapes is enough.
3. Mouth shape leads the sound by 1-2 frames.
4. Hold "rest" during pauses; blink at sentence ends.
