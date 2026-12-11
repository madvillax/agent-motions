# Character Rigs

Reusable 2D/3D characters and rigs.

## Start from the HyperFrames registry

```bash
npx hyperframes catalog --query "character" --json
npx hyperframes add <name> --json
```

Examples: Lottie characters via `window.__hfLottie` (see hyperframes runtimes). Installed items are ordinary source in the project; restyle them with the brand's colour and font variables.

## Also see

`character-animation`; `blender-3d:ricks-clips-studio` (20 characters, rigs in code).

## Our own components

Put components you build twice here, one folder each, with a short README (what it does, inputs, how to mount, a still). Follow the HyperFrames component format (`hyperframes:hyperframes-registry` → `references/templates.md`) so they drop into any project, and keep them deterministic: a pure function of time, seeded randomness.
