# Typography

Kinetic type, title cards, quotes, number counters.

## Start from the HyperFrames registry

```bash
npx hyperframes catalog --query "kinetic typography title" --json
npx hyperframes add <name> --json
```

Examples: `canopy-part-title`, `code-slice-hero`, `blur-in`, `bottom-up-letters`. Installed items are ordinary source in the project; restyle them with the brand's colour and font variables.

## Also see

`motion-design` (kinetic typography).

## Our own components

Put components you build twice here, one folder each, with a short README (what it does, inputs, how to mount, a still). Follow the HyperFrames component format (`hyperframes:hyperframes-registry` → `references/templates.md`) so they drop into any project, and keep them deterministic: a pure function of time, seeded randomness.
