# Ui Animations

Cursor choreography, clicks, morphs, chat bubbles, notifications.

## Start from the HyperFrames registry

```bash
npx hyperframes catalog --query "cursor click ui demo" --json
npx hyperframes add <name> --json
```

Examples: `agent-cursor`, `before-after-wipe`, `ai-chat-reveal`, `chatgpt-exchange`. Installed items are ordinary source in the project; restyle them with the brand's colour and font variables.

## Also see

`launch-motion:product-launch-motion` (cursor, morphing UI, springs).

## Our own components

Put components you build twice here, one folder each, with a short README (what it does, inputs, how to mount, a still). Follow the HyperFrames component format (`hyperframes:hyperframes-registry` → `references/templates.md`) so they drop into any project, and keep them deterministic: a pure function of time, seeded randomness.
