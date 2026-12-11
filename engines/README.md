# Engines

Every engine renders each frame as a function of time, so renders are repeatable. `project.json → engine` picks one; `scripts/preview.ts` and `scripts/render.ts` drive it from the project's `src/` folder (commands in `scripts/lib/engines.ts`).

| Engine | Renders | Best for | Set up a project's `src/` |
|---|---|---|---|
| [hyperframes](hyperframes/) | HTML + GSAP/CSS in headless Chrome | motion graphics, launch films, captions, UI, compositing everything | `npx hyperframes init src --non-interactive` |
| [remotion](remotion/) | React components | data-driven / templated batches, React teams | `npx create-video@latest src` |
| [threejs](threejs/) | WebGL scene in a HyperFrames page | stylised 3D, particles, shaders | copy `engines/threejs/starter/` |
| [blender](blender/) | Cycles / EEVEE | photoreal 3D, products, worlds | copy `engines/blender/starter/` |
| [manim](manim/) | Python scenes | maths, diagrams, physics | copy `engines/manim/starter/` |
| anidoodle | canvas / three.js (its own engine) | hand-drawn 2D in 32 styles | see the `anidoodle` skill (scaffold tool) |

Mixed projects are normal: render 3D shots from Blender into `scenes/` or `generated-assets/`, then compose titles, captions and music in HyperFrames.
