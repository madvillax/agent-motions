---
name: 3d-animation
description: Plan and build 3D videos - product heroes, exploded views, logo reveals, abstract loops, 3D explainers, worlds and characters - choosing between headless Blender through Baku, Blender over MCP, Three.js in the browser, and generated 3D footage. Use for any 3D request.
---

# 3D animation

## Pick the route

| Need | Route | Skills |
|---|---|---|
| Photoreal product, glass/metal materials, real lighting, 4K | **Baku** (headless Blender 5.3, `ba` CLI) | `baku`, `engines/baku`, `cinematography`; recipes from `blender-3d:finn-x-blender-mcp` translated to JS (`ba guide`, "bpy to JS") |
| Same, while the user works in the Blender app, or a recipe needs Python | **Blender** (MCP) | `blender-3d:finn-x-blender-mcp`, `blender-3d:blender-mcp`, `cinematography` |
| Stylised 3D, particles, shaders, abstract, data in 3D, fast iteration | **Three.js** (rendered by HyperFrames or Remotion) | `threejs:threejs-fundamentals` + `threejs:*`, `engines/threejs` |
| 2.5D story shorts, Roblox/Minecraft looks | Remotion + react-three-fiber | `blender-3d:ricks-clips-studio` |
| Live-action-looking 3D footage, impossible camera moves, quick B-roll | video model | `providers/video-generation`, `cinematography` |
| You have a GLB/FBX/USDZ model | Baku or Blender to light + render, or Three.js loaders | `baku`, `threejs:threejs-loaders`, `blender-3d:blender-mcp` |

Run `tools/doctor.sh` first. Photoreal 3D goes to Baku when `ba` is installed (no Blender app or add-on needed; project engine `baku`), to Blender MCP when only the app and add-on are connected (engine `blender`), and otherwise to Three.js: say which route you took and why.

## Workflow

1. Reference frame first (generated still or the user's references), approved before modelling.
2. **Blockout**: primitives, camera and timing only. Render a grey still and check composition.
3. Materials and lighting (see `cinematography`): HDRI + key + rim; AgX/Filmic view transform.
4. Animation: camera move + 1-2 object moves per shot; ease everything.
5. One full-quality still of the hero frame → fix → full render.
6. Render to PNG sequence or ProRes, then compose titles, captions and music in HyperFrames, and export with `tools/export.sh`.

## Product shots that sell

- Turntable orbit 30-60° in 4 s, 85-100 mm lens, dark background, rim light tracing the silhouette.
- Exploded view: parts separate along one axis with stagger, hold, recombine on a beat.
- Screen content: render the real UI as an emissive texture (screenshot or HTML capture).
- Macro pass along an edge or material detail for premium feel.
- Contact shadows or a reflective floor ground the object.

## Render budget

| Quality | Blender (Cycles) | Use |
|---|---|---|
| Preview | 32-64 samples + denoise, 50% res | checking motion |
| Final short | 128-256 samples + OIDN denoise | 1080x1920 |
| Final 4K hero | 256-512 samples | 3840x2160 |

Use EEVEE for stylised looks and fast turnarounds. Render in the background with `caffeinate -i` on macOS. With Baku, `render.ts --quality draft|looks|delivery` sets 16/64/256 Cycles samples, and `BAKU_DEVICE=GPU|CPU` picks the device: time a few frames of each first, since a small Apple GPU can be slower than the CPU.

## Three.js for video

- Drive everything from a single `t` (seconds) so frames are deterministic; no `requestAnimationFrame` clocks in the render path.
- Fixed pixel ratio and canvas size equal to the output size.
- Post-processing (bloom, DOF, grain) via `threejs:threejs-postprocessing`.
- See `engines/threejs/` for the seekable starter.
