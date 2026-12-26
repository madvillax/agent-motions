# Providers

Adapters that generate assets for a project. Storyboard scenes list `generate` jobs, `node scripts/generate-assets.ts <project>` runs them, and each output is recorded in `generated-assets/manifest.json` with its model, prompt, seed and licence.

```json
{ "kind": "voice", "provider": "kokoro", "prompt": "Meet Northwind.", "out": "generated-assets/vo-hook.wav" }
```

| id | Makes | Runs | Notes |
|---|---|---|---|
| `kokoro` | voice | locally, free | Natural voice-over. `options: { voice, speed, lang }`; `npx hyperframes tts --list` names the voices. First run downloads about 500 MB |
| `system-tts` | voice | locally, free | macOS `say` / Linux `espeak-ng`. Scratch only. `options: { lang: "hi" }` picks the Hindi voice |
| `whisper-local` | transcription | locally, free | Word timings for captions. `options: { lang, script: "vo.txt" }`; the script corrects spellings |
| `manual` | anything | - | Made by hand or by another skill; listed as a to-do until the file exists |
| `fal` | image, video, any fal.ai model | **paid**, `FAL_KEY` | `options.model` picks the model; images default to FLUX schnell |
| `elevenlabs` | voice, music, sfx | **paid**, `ELEVENLABS_API_KEY` | Voice needs `options.voice_id`; music and sfx take `options.seconds` |

Paid adapters are skipped unless you add `--paid`. `--dry-run` lists every job first. Keys go in `.env` (see `.env.example`), which the scripts load themselves.

Use one voice job per scene, so `sync-timing.ts` can fit each scene to its line.

**Another service:** copy `template.ts.example` to `<id>.ts` and implement `generate(job, ctx)`: call the API, write `ctx.outPath`, return the model, seed and licence. Set `local: false` when it costs money.

The same character across generations needs its reference sheet on every call (see the `character-animation` skill). No likeness or voice of a real person without their consent.
