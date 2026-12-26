# agent-motions

![agent-motions: an open-source setup for making AI-generated content with coding agents](docs/images/hero.jpg)

**Describe the video you want. Your coding agent makes it.**

agent-motions is an open-source workspace for Claude Code, Codex and other coding agents. The agent writes the script, plans the shots, records the voice, builds the scenes, renders every format, and measures the result before handing it over. It makes launch films, explainers, shorts, longform, ads and animated stories, in 2D and 3D.

Everything runs on your computer. No API key is needed, voice-over included. Paid models are optional and never run unless you allow them.

## Quick start

You need [Node.js](https://nodejs.org/) 22.18+, FFmpeg 6.1+, Python 3 and [uv](https://docs.astral.sh/uv/). On macOS:

```bash
brew install node ffmpeg uv
```

```bash
git clone https://github.com/madvillax/agent-motions.git && cd agent-motions && bash tools/doctor.sh
```

Render the example first, to see that it all works:

```bash
node scripts/generate-assets.ts projects/example-video && node scripts/render.ts projects/example-video
```

![Twelve frames of the example film: untidy sticky notes are dragged into a window, sorted into action items and a summary, then the logo](docs/images/example.jpg)
<sub>The contact sheet QC writes for `projects/example-video`. The brand is made up; the voice was made on the same laptop. Captions appear once you add them ([below](#run-it-by-hand)).</sub>

Then open the folder in your agent and ask. In Claude Code, run `claude`, accept the trust prompt once, and type:

```
/motion-studio:new-video 45-second launch film for Northwind Notes, 16:9 and 9:16, upbeat
```

Type `/motion-studio:new-video` with nothing after it to continue a project from an earlier session. Codex and other agents read `AGENTS.md` and the skills in `.agents/skills/`.

## Things to ask for

- *A 30-second vertical reel about why sleep matters, in style 29, with captions.*
- *A 90-second explainer on how vaccines train the immune system, narrated, with sources.*
- *A 3D turntable of the Tidewater bottle with a slow camera move and soft studio light.*
- *Three hook variants for a 20-second ad, then the X thread and LinkedIn post.*
- *Add Hindi captions to output/my-video.mp4 and burn them in.*

## How it works

```
brief → script → storyboard → assets → timing → build → captions → render → QC → every format
```

| Stage | What happens | Command |
|---|---|---|
| Start | Creates the project from one of 8 templates. It renders right away, as a moving storyboard | `create-project.ts` |
| Script | Checks length, hook, call to action, claims and platform limits | `check-script.ts` |
| Storyboard | Validates the scenes and redraws the moving storyboard | `validate.ts`, `animatic.ts` |
| Assets | Makes voice, images, clips and transcripts, and logs each one's model, prompt and licence | `generate-assets.ts` |
| Timing | Fits every scene to the voice that was recorded | `sync-timing.ts` |
| Render | Engine render, audio mix, captions, export to every format | `preview.ts`, `render.ts` |
| QC | Measures size, length, loudness, black frames and frozen picture; draws a contact sheet | `qc.ts` |
| Resume | Reads the files of every project and says what comes next | `status.ts` |

## What's inside

| | |
|---|---|
| `plugins/` | The skills: direction and craft (`motion-studio`), `hyperframes`, `threejs`, `blender-3d` recipes, `launch-motion`, `captions`, `music`, `post-production`. Linked in `.agents/skills/` |
| `engines/` | HyperFrames (HTML), Three.js, [Baku](engines/baku/README.md) (headless Blender), Manim, Remotion |
| `templates/` | Shorts, longform, educational, documentary, product launch, SaaS demo, cinematic ads, animated stories |
| `styles/` | 157 numbered styles, 6 of them house looks that work in any engine |
| `brands/` | One folder per brand: colours, fonts, voice. Use it with `--brand <name>` |
| `providers/` | Voice, image, video, music and transcription adapters |
| `scripts/`, `tools/` | The commands above, plus `doctor.sh` and `export.sh` |
| `projects/`, `output/` | Your work, and its renders |

**Voices and models.** `kokoro` (natural voice, several languages), `system-tts` (scratch voice) and `whisper-local` (word timings) run locally. `fal` (images, video) and `elevenlabs` (voice, music, sound effects) are paid: put the key in `.env`, and they run only with `--paid`. See [providers/README.md](providers/README.md).

**Installed from their own repositories.** `anidoodle` (32 hand-drawn styles) and `remotion` install with the marketplace. `stickman` (~950 MB), `lemo-opuscar` (99 film styles) and `minimax-h3` (~90 MB) are off until you enable them with `/plugin`.

## 157 styles

Put a number in your request: *"a 45-second explainer in style 81"*. The full list is in [styles/CATALOG.md](styles/CATALOG.md), and `node scripts/style.ts 81` says how one is built.

![All 157 animation styles in one numbered sheet](docs/images/styles-all.jpg)
<sub>1-6 are drawn by this repo. 7-38 from [anidoodle](https://github.com/alexgreensh/anidoodle) (Apache-2.0). 39-58 from [stickman-video-director](https://github.com/kaomei/stickman-video-director) (© Stickman Video Director contributors, MIT). 59-157 are posters from [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Resized, cropped and arranged into one sheet; six Opuscar posters are left out because they include third-party material.</sub>

## Run it by hand

```bash
node scripts/create-project.ts northwind-launch --template product-launch --brand northwind   # prints the stage plan
node scripts/status.ts                                                                         # every project, and what is next
node scripts/render.ts projects/<date>-northwind-launch --quality delivery                     # render, export, QC
```

Captions, for a project whose voice is in `generated-assets/vo.wav`:

```bash
uv run plugins/captions/skills/captions/scripts/transcribe.py projects/example-video/generated-assets/vo.wav -o projects/example-video/generated-assets/words.json --script projects/example-video/vo.txt
python3 plugins/captions/skills/captions/scripts/captions.py projects/example-video/generated-assets/words.json --preset short
```

To use the skills in another project: `claude plugin marketplace add madvillax/agent-motions`, then `claude plugin install motion-studio@agent-motions`.

## Licence

The code and our own skills are [MIT](LICENSE). Bundled skills keep their own licences, listed in [NOTICE.md](NOTICE.md); the Finn × Blender kit by @finnardley is included with permission and is not MIT. Your videos are yours. Music, footage and generated assets keep the terms they came with, which is why every one is logged. Lemo-Opuscar's guides are CC BY-NC 4.0: films made with them are yours, the guides may not be resold.

Contributions are welcome: see [CONTRIBUTING.md](CONTRIBUTING.md). Report security problems [privately](SECURITY.md).
