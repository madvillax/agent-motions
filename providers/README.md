# Providers

Adapters that **generate** assets for a project: images, video clips, voice-over, music, sound effects and transcripts. Storyboard scenes list `generate` jobs; `pnpm assets <project>` runs them and records every output in `generated-assets/manifest.json` (provider, model, prompt, seed, license) so assets can be regenerated and their rights traced.

```json
{ "kind": "voice", "provider": "system-tts", "prompt": "Meet Northwind.", "out": "generated-assets/vo.wav" }
```

## Included (local, free, nothing leaves the machine)

| id | Kind | What |
|---|---|---|
| `whisper-local` | transcription | faster-whisper word timings (captions, lip-sync, edit points); any language Whisper knows, e.g. `options: { lang: "hi", script: "vo.txt" }` |
| `system-tts` | voice | macOS `say` / Linux `espeak-ng` scratch voice-over for timing; `options: { lang: "hi" }` picks the Hindi voice (macOS Lekha) |
| `manual` | any | made by hand or by another skill; listed as a to-do until the file exists |

## Adding a provider

1. Copy `_template.ts.example` to `providers/<kind-folder>/<id>.ts`.
2. Implement `generate(job, ctx)`: call the API, write `ctx.outPath`, return model/seed/license.
3. Add its key names to `.env.example`. Never commit keys.
4. `pnpm validate <project>` now accepts `"provider": "<id>"`.

Good candidates, by kind:

| Folder | Examples of services with APIs |
|---|---|
| `image-generation/` | OpenAI Images, Google Imagen, fal.ai (Flux and others), Replicate, Stability |
| `video-generation/` | Google Veo, fal.ai (Kling, Seedance and others), Runway, Luma, MiniMax Hailuo, Higgsfield |
| `voice-generation/` | ElevenLabs, OpenAI TTS, Cartesia, HeyGen (via `hyperframes:media-use`) |
| `music-generation/` | ElevenLabs Music, Stable Audio |
| `transcription/` | OpenAI / Deepgram / AssemblyAI for hosted transcription |

Check each service's current terms for commercial use of outputs and put them in the adapter's `license` field.

## Rules

- Generated assets are inputs to the edit, not the edit. Engines still compose, time, caption and mix them.
- Same character across generations: pass the reference sheet on every call (see `character-animation`).
- No likeness or voice of a real person without their consent.
