# Device Mockups

Phones, laptops, browsers, app frames for UI.

## Start from the HyperFrames registry

```bash
npx hyperframes catalog --query "browser device mockup" --json
npx hyperframes add <name> --json
```

Examples: `browser-device-stage`, `app-showcase`. Installed items are ordinary source in the project; restyle them with the brand's colour and font variables.

## Also see

Finn G06 *Phone Screen Mockup* for a 3D device.

## Our own components

Put components you build twice here, one folder each, with a short README (what it does, inputs, how to mount, a still). Follow the HyperFrames component format (`hyperframes:hyperframes-registry` → `references/templates.md`) so they drop into any project, and keep them deterministic: a pure function of time, seeded randomness.
