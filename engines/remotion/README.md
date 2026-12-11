# Remotion engine

React components rendered to video with `useCurrentFrame()`.

**Skills:** the `remotion` plugin (installed from remotion-dev/skills): `remotion:remotion-best-practices`, `remotion:remotion-captions`, `remotion:remotion-render` and more. The Ricks Clips studio (`blender-3d:ricks-clips-studio`) is a full Remotion + react-three-fiber engine you can copy into `src/`.

```bash
cd projects/<project>
npx create-video@latest src            # pick a template
node ../../scripts/preview.ts .         # = npx remotion studio
node ../../scripts/render.ts .          # = npx remotion render src/index.ts <slug> master.mp4
```

- `render.ts` renders the composition whose id equals the project `slug`. Register it in `src/Root.tsx` with the project's width, height, fps and duration (frames = duration × fps).
- Remotion has its own license terms for companies; read `remotion:remotion-license` before commercial use.
