# Transitions

Cuts, wipes, whips, zooms, glitch and morph transitions.

## Start from the HyperFrames registry

```bash
npx hyperframes catalog --query "whip transition" --json
npx hyperframes add <name> --json
```

Examples: `beat-freeze-cut`, `chromatic-radial-split`, `cinematic-zoom`. Installed items are ordinary source in the project; restyle them with the brand's colour and font variables.

## Also see

`storyboarding` (pick one transition system per video).

## Our own components

Put components you build twice here, one folder each, with a short README (what it does, inputs, how to mount, a still). Follow the HyperFrames component format (`hyperframes:hyperframes-registry` → `references/templates.md`) so they drop into any project, and keep them deterministic: a pure function of time, seeded randomness.
