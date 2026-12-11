---
name: cinematography
description: Camera, lens, lighting, composition and colour for 3D renders, generated footage and motion graphics - so shots look filmed, not rendered. Use when framing a shot, writing a camera move, lighting a Blender or Three.js scene, prompting a video model, or grading the final look.
---

# Cinematography

## Lens

| Focal length (35 mm equiv.) | Look | Use |
|---|---|---|
| 14-24 mm | wide, dramatic perspective | environments, scale, energy |
| 35 mm | natural, slight width | storytelling, POV, most scenes |
| 50 mm | neutral | UI on devices, medium shots |
| 85-135 mm | compressed, soft background | product hero, faces, premium |
| 100 mm macro | extreme detail | textures, buttons, materials |

Shallow depth of field (f/1.8-2.8) separates subject from background; keep the focal plane on what the viewer must read.

## Camera moves

| Move | Feeling | Speed |
|---|---|---|
| Push in (dolly in) | importance, focus | 2-8% scale over a shot |
| Pull out | reveal, context | slow |
| Orbit | object hero, premium | 20-60° per 4 s |
| Truck (sideways) | parallax, depth | layered scenes |
| Crane / pedestal | arrival, grandeur | establishing shots |
| Whip pan | energy, transition | 3-6 frames |
| Handheld | realism, urgency | subtle noise, never in product heroes |

Every move eases in and out (cubic or spring). A constant-speed camera looks like a screensaver. Pair the move with the music: moves start on a beat.

## Lighting

- **Three-point** (key, fill, rim) for objects and characters. Key 45° to the side and above; rim from behind to separate from the background.
- **Product**: large soft key (area light), strong rim, dark background, floor reflection or soft contact shadow.
- **Mood**: one motivated source (window, screen, neon) plus haze/volumetrics.
- Use an HDRI for reflections on glossy materials (Poly Haven, CC0).
- Contrast ratio key:fill of about 4:1 for drama, 2:1 for friendly SaaS.

## Composition

- Rule of thirds for people and objects; centre for symmetry, logos and vertical video.
- Leading lines toward the subject. Negative space where text will go.
- 9:16: subject in the middle band (y 15-75%); keep text out of the platform UI zones.
- Depth: foreground element, subject, background. Three layers read as "filmed".

## Making renders look filmed

- Motion blur on (180° shutter: blur = half the frame interval).
- Subtle film grain (1-3%), slight vignette, mild chromatic aberration only at the edges.
- Bloom on highlights, not everywhere. Tone mapping: AgX or Filmic, never "Standard".
- Avoid perfect symmetry and perfectly clean surfaces; add micro-roughness and dust.

## Colour

- Choose a palette before lighting: 1 dominant, 1 accent, neutrals. Brand colours on the accent.
- Teal/orange for cinematic; desaturated with one saturated accent for premium tech.
- Grade last, once, across all scenes, so engines (Blender, HyperFrames, footage) match.

## Prompting video models

Write the shot like a camera report: `[shot size] of [subject] [action], [camera move], [lens], [lighting], [mood], [colour], [frame rate feel]`. Example: "Close-up of a matte black phone rotating on a turntable, slow orbit left, 85 mm, soft key with blue rim light, dark studio, premium, teal and graphite, 24 fps cinematic".
