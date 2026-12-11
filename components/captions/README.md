# Captions

Caption styles driven by word timings.

## Start from the HyperFrames registry

```bash
npx hyperframes catalog --query "caption style" --json
npx hyperframes add <name> --json
```

Examples: `caption-clip-wipe`, `caption-editorial-emphasis`. Installed items are ordinary source in the project; restyle them with the brand's colour and font variables.

## Also see

`captions:captions` (makes `words.pages.json`; `caption-track.js` here plays it in any HTML engine).

## Our own components

Put components you build twice here, one folder each, with a short README (what it does, inputs, how to mount, a still). Follow the HyperFrames component format (`hyperframes:hyperframes-registry` → `references/templates.md`) so they drop into any project, and keep them deterministic: a pure function of time, seeded randomness.
