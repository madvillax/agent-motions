# Backgrounds

Gradients, aurora, blobs, grids, loops behind content.

## Start from the HyperFrames registry

```bash
npx hyperframes catalog --query "animated gradient background" --json
npx hyperframes add <name> --json
```

Examples: `aurora`, `blob`. Installed items are ordinary source in the project; restyle them with the brand's colour and font variables.

## Also see

Finn G09 *Abstract Loop Background* for Blender loops.

## Our own components

Put components you build twice here, one folder each, with a short README (what it does, inputs, how to mount, a still). Follow the HyperFrames component format (`hyperframes:hyperframes-registry` → `references/templates.md`) so they drop into any project, and keep them deterministic: a pure function of time, seeded randomness.
