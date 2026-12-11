---
name: 2d-animation
description: Plan and build 2D animated videos - explainers, animated stories, doodle/hand-drawn, flat vector, cut-out, Kurzgesagt/Infographics-style, stickman and whiteboard - choosing between anidoodle, HyperFrames, Remotion and Manim. Use for any 2D animation request.
---

# 2D animation

## Pick the engine by style

| Style | Engine | Skill |
|---|---|---|
| Hand-drawn, doodle, watercolour, woodcut, pixel, sumi-e, risograph… (32 styles) with a drawing-on timelapse and composed score | anidoodle | `anidoodle:anidoodle` |
| Flat vector explainer (Kurzgesagt / Infographics Show look), stickman, map explainers | Remotion / code | `blender-3d:finn-x-blender-mcp` workflows W01-W03, W09 |
| Kinetic type, icon animation, infographic, UI | HyperFrames | `hyperframes:hyperframes` + registry |
| Math, physics, diagrams, equations | Manim | `engines/manim/README.md` |
| 2D characters inside 3D sets (Ricks Clips) | Remotion + R3F | `blender-3d:ricks-clips-studio` |
| Generated 2D footage (anime, cartoon look) | video model | `providers/video-generation` + `cinematography` prompting |

## Workflow

1. `script-writing` → `storyboarding` with one key frame per scene.
2. Lock the **style sheet** first: palette (5-7 colours), line weight, shape language (round = friendly, angular = tech/tension), one typeface, texture (none, paper, grain). Save under `styles/` or in the project.
3. Build a **character/prop library** before scenes: every recurring asset drawn once, reused (consistency).
4. Animate scene by scene; render a still of each before animating the next.
5. Music and VO timing drive scene lengths (`music` skill beat grid).

## Shape language and design

- Characters: simple silhouettes readable at thumbnail size; big heads read as friendly.
- Limit detail: what moves gets detail, what doesn't stays flat.
- Backgrounds a value step darker or lighter than characters, desaturated.
- Use 2-3 depth layers with parallax for cheap camera moves.

## Animation in 2D

- Pose-to-pose: key poses first, then timing, then in-betweens (or springs).
- Animate on 2s (12 drawings/s) for a hand-drawn feel; on 1s for smooth vector.
- Lip-sync only when a character talks on screen: map visemes to the VO (`captions` words.json gives word timing).
- Secondary motion (hair, cloth, tails) with delayed follow-through.
- Loopable idle animations (blink every 3-5 s, breathing 2-4 s cycle) keep characters alive.

## Longform 2D

- One visual metaphor per chapter; return to it.
- Re-use set pieces with variations; budget the unique art for key moments.
- Change something on screen at least every 3-5 s to hold attention.
