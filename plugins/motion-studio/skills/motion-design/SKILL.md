---
name: motion-design
description: Motion design principles for UI animation, kinetic typography, logo animation, transitions and data/infographic motion - timing, easing, springs, staging, rhythm and systems. Use when animating anything in HyperFrames, Remotion, Three.js or anidoodle, or when motion feels cheap, floaty, or busy.
---

# Motion design

## Timing (at 30 fps)

| Element | Duration |
|---|---|
| Micro (button press, toggle) | 150-250 ms (5-8 f) |
| UI element in/out | 300-500 ms (9-15 f) |
| Text line reveal | 400-700 ms |
| Scene transition | 300-600 ms |
| Logo reveal | 1.2-2.5 s |
| Camera move in a shot | whole shot, eased |

Exits are faster than entrances (about 70%).

## Easing

- **Never linear** for things that move (linear is for rotation loops, progress bars, and colour).
- Ease-out (decelerate) for entrances: `cubic-bezier(0.16, 1, 0.3, 1)` (expo out).
- Ease-in for exits: `cubic-bezier(0.7, 0, 0.84, 0)`.
- Ease-in-out for moves on screen: `cubic-bezier(0.65, 0, 0.35, 1)`.
- **Springs** for UI and anything physical: stiffness 170-300, damping 20-30, mass 1. A little overshoot (5-10%) feels alive; more feels cartoony.

## The twelve that matter most for video

1. **Staging**: one thing moves at a time; everything else holds still.
2. **Anticipation**: a small move opposite before a big move (2-4 frames).
3. **Follow-through / overlap**: parts settle at different times; stagger children by 30-60 ms.
4. **Slow in, slow out**: easing, as above.
5. **Arcs**: natural motion travels on curves, not straight lines.
6. **Squash and stretch**: only for playful styles; keep volume constant.
7. **Secondary action**: shadows, glows, particles react to the main move.
8. **Exaggeration**: scale contrast (big vs small) beats speed for drama.

## Systems, not one-offs

Pick per video: one easing set, one stagger, one transition, 2-3 durations. Write them as constants in the project and reuse them. Consistency is what makes motion look designed.

## Kinetic typography

- Animate by word or line, not by letter, unless the style demands it.
- Move text along one axis per sequence; vary scale for emphasis.
- Masks (text rising out of a line) read cleaner than fades.
- Sync word reveals to voice timing (`captions` words.json) or to beats.

## UI animation

- Real UI, real data. Recreate the product screens as HTML/React for crispness, or use high-res screenshots.
- Cursor moves on arcs with ease-in-out, clicks with a 100 ms press scale (0.96) and a ripple.
- Morph between states (shared element) instead of cutting (see `launch-motion:product-launch-motion`).
- Zoom to the area that matters; never show a full dense screen for more than 1 s.

## Data motion

- Draw axes first, then data. Bars grow from the baseline with stagger; lines draw along their path.
- Count numbers up with an ease-out over 0.8-1.5 s; land on the final value with a small scale pop.
- Label directly on the data, not in a legend.

## Determinism

Animation must be a pure function of time: HyperFrames seeks a paused timeline, Remotion uses `useCurrentFrame()`. No `setTimeout`, no wall clock, seeded randomness only.
