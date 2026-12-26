# Engines

Every engine renders each frame as a function of time, so renders are repeatable. `project.json → engine` picks one; `scripts/preview.ts` and `scripts/render.ts` drive it from the project's `src/` folder (commands in `scripts/lib/engines.ts`).

| Engine | Renders | Best for | How `src/` starts |
|---|---|---|---|
| [hyperframes](hyperframes/) | HTML + GSAP/CSS in headless Chrome | motion graphics, launch films, captions, UI, compositing everything | an animatic of the storyboard (`scripts/animatic.ts`) |
| [remotion](remotion/) | React components | data-driven / templated batches, React teams | `npx create-video@latest src` |
| [threejs](threejs/) | WebGL scene in a HyperFrames page | stylised 3D, particles, shaders | a copy of `engines/threejs/starter/` |
| [baku](baku/) | Cycles / EEVEE in headless Blender 5.3 (`ba` CLI) | photoreal 3D built by an agent alone; no Blender app or add-on | a copy of `engines/baku/starter/` |
| [manim](manim/) | Python scenes | maths, diagrams, physics | a copy of `engines/manim/starter/` |
| anidoodle | canvas / three.js (its own engine) | hand-drawn 2D in 32 styles | see the `anidoodle` skill (scaffold tool) |

**3D route:** Baku when `ba` is installed, otherwise Three.js. `tools/doctor.sh` shows which is available.

Mixed projects are normal: render 3D shots from Baku into `scenes/` or `generated-assets/`, then compose titles, captions and music in HyperFrames.
