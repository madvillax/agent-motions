# Three.js engine

WebGL scenes rendered through HyperFrames: the page exposes one `seek(t)` function, so every frame is a pure function of time.

**Skills:** `threejs:threejs-fundamentals` first, then the specific ones (`threejs-animation`, `threejs-materials`, `threejs-lighting`, `threejs-shaders`, `threejs-postprocessing`, `threejs-loaders`, `threejs-react-three-fiber`, `threejs-performance`); `motion-studio:3d-animation`, `motion-studio:cinematography`.

```bash
cp -R engines/threejs/starter/. projects/<project>/src/
node scripts/preview.ts projects/<project>     # HyperFrames preview of src/index.html
node scripts/render.ts projects/<project>
```

## Rules for render-safe Three.js

- No `requestAnimationFrame` clock and no `Date.now()` in the render path. Everything derives from `t`.
- Fixed canvas size = output size; `renderer.setPixelRatio(1)`.
- Seeded randomness only (the starter has a `mulberry32` PRNG).
- Load assets before the first frame (`await` loaders), then render on demand inside `seek(t)`.
- Post-processing passes (bloom, grain) must also be time-driven.
