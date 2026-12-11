# agent-motions

![agent-motions: a setup for making AI-generated content with coding agents](docs/images/hero.jpg)

**An open-source setup for making AI-generated content with coding agents.**

agent-motions is not a single app. It is the kit an agent works inside: skills that teach it the craft, engines that render, workflows that take it from a brief to delivery, adapters for AI models, and tools for sound, captions and export. Open it in Claude Code, Codex or any agent that reads skills, describe what you need, and the agent does the work: videos and animation, 3D, stills, voice-overs, music and captions, for shorts, longform, product launches, marketing and explainers.

```
brief ─▶ script ─▶ storyboard ─▶ assets (AI models + local tools) ─▶ build (engine) ─▶ sound + captions ─▶ render ─▶ QA ─▶ every format
```

## What's in the setup

| Layer | What it gives the agent | Where |
|---|---|---|
| **Skills** | 14 plugins: 42 bundled skills, plus Remotion, MiniMax H3, stickman and Lemo-Opuscar installed from upstream. Covers direction, research, scripts, copy, storyboards, camera, motion, 2D, 3D, characters, marketing, music, captions, QA | `plugins/`, mirrored in `.agents/skills/` |
| **Engines** | HyperFrames (HTML), Remotion (React), Three.js, Blender over MCP, Manim, anidoodle; starter scenes for Three.js, Blender and Manim | `engines/` |
| **Workflows** | Shorts, longform, product launch, animated story, marketing: each starts a project and lists its stages | `workflows/` |
| **Templates and styles** | 8 project templates and 6 visual styles (palette, type, motion, sound, prompt fragments) | `templates/`, `styles/` |
| **AI providers** | One interface for image, video, voice, music and transcription models; every output logged with its model, prompt and license | `providers/` |
| **Tools** | Project scaffolding, validation, asset generation, preview, render, export to every platform, machine check | `scripts/`, `tools/` |
| **Conventions** | How the agent works here: stage order, rights and secrets rules, look-before-you-ship checks | `AGENTS.md`, `CLAUDE.md` |

It works three ways at once: as a Claude Code plugin marketplace, as a `.agents/skills` folder for other agents, and as a small TypeScript toolkit with no build step.

---

## What you can make with it

### At a glance

| | Count | Where |
|---|---|---|
| Ready-made HyperFrames blocks and components (transitions, titles, kinetic type, overlays, charts, maps, 3D, camera moves, captions, UI props) | ~450 | `hyperframes` plugin |
| Cinematic 3D shot recipes for Blender | 40 | `blender-3d` → finn-x-blender-mcp |
| Viral-format content workflows | 9 | `blender-3d` → finn-x-blender-mcp |
| Hand-drawn / illustrated 2D drawing styles, each with a drawing-on timelapse | 32 | `anidoodle` |
| Music genre vocabularies composed in code | 21 | `anidoodle` |
| Three.js 3D skills | 12 | `threejs` |
| Remotion skills (installed from upstream) | 12 | `remotion` |
| Stickman and whiteboard animation styles, voiced and captioned (installed from upstream, optional) | 20 | `stickman` |
| Film styles made entirely in code, in 15 families from newsreel to ukiyo-e (installed from upstream, optional) | 99 | `lemo-opuscar` |
| Craft skills (direction, research, script, copy, storyboard, camera, motion, 2D, 3D, characters, marketing, QA) | 12 | `motion-studio` |
| Caption styles (pop, karaoke, clean, boxed) | 4 | `captions` |
| Project templates | 8 | `templates/` |
| Visual styles | 6 | `styles/` |
| Delivery formats (9:16, 4:5, 1:1, 16:9, 4K, 24 fps cinema) | 6 | `tools/export.sh` |
| UGC hooks that went viral for apps, with templates | 40 | `blender-3d` → ugc-hooks |

### By kind of content

Every picture below was made by this repo's own engines and tools (two are output of bundled skills, credited). Text in them is set in [Questrial](https://fonts.google.com/specimen/Questrial) (SIL OFL, in `assets/fonts/questrial/`). To rebuild them: `uv run docs/gallery/make.py`.

**2D animation**

![The 32 anidoodle drawing styles](plugins/anidoodle/skills/anidoodle/assets/styles.jpg)
<sub>The 32 anidoodle styles; each one draws itself on screen. Image from [anidoodle](https://github.com/alexgreensh/anidoodle) (Apache-2.0).</sub>

- Hand-drawn films in 32 styles: woodcut, sumi-e, watercolour and coloured pencil, charcoal, pixel art, isometric, low poly, mid-century, rubber hose, paper craft, embroidery, toy brick, halftone, stipple, blueprint, scrapbook, folk tale and more, with a composed score (anidoodle)
- Stickman and whiteboard videos in 20 styles (minimal line art, VideoScribe-style whiteboard, retro TV, pixel theatre, survival thriller, Greek myth, rubber hose, slice of life and more), rendered locally with voice-over, captions and sound effects, or prompted for a video model (stickman, optional)
- Short films in 99 code-made styles across 15 families (documentary edits, painting, sketch, crafts, print, graphic and type, diagrams, cartoons, games, film and tape, screens, light, 3D and miniature, instruments, data and maps), each with a demo film, and styles you can change and keep as your own (lemo-opuscar, optional)
- Flat-vector explainers in the style of Kurzgesagt and The Infographics Show, map explainers
- Animated stories with recurring characters and lip-sync to the voice-over
- Maths, physics and diagram animation with Manim
- Kinetic typography, infographics and icon animation

![A Manim frame: an exponential curve drawn on axes under the title "How fast does it grow?"](docs/images/maths-manim.jpg)
<sub>Last frame of the Manim starter, `engines/manim/starter/scene.py`.</sub>

**3D animation**

![A metallic torus knot lit with a warm key and a cool rim light, among blue particles](docs/images/3d-threejs.jpg)
<sub>A frame from the Three.js starter, `engines/threejs/starter/index.html`, rendered headless. The Blender recipes below need Blender and its MCP add-on.</sub>

- Product: turntable, exploded view, logo reveal, phone screen mockup, kinetic quote, lower-third overlay
- Data and maps: map route trace, bar chart rise, line graph draw, timeline rail, crowd statistic, versus comparison, globe region highlight
- Forensics and science: labelled hero objects, see-through x-ray anatomy, DNA helix, neural network
- Worlds: city at night, miniature room, domino chain, money stacks, terrain flyover, abstract loop backgrounds
- Story and archive: photo parallax, newspaper headline, retro TV with footage, war-room table, case-file desk, detective HUD, light table, pulp magazines, shattered-glass title, collectible card reveal, puppet-master strings, astronaut adrift
- UI widgets in 3D: fingerprint scan, map scan, six-digit code
- 2.5D story shorts (the Ricks Clips studio: 20 characters, downtown, grocery and streetcar sets) and Roblox / Minecraft-style stories
- Stylised browser 3D with Three.js: particles, shaders, post-processing, react-three-fiber

**Product, launch and SaaS**

<table><tr>
<td width="50%"><img src="plugins/launch-motion/skills/product-launch-motion/legacy/film-preview.webp" alt="An animated launch film: kinetic headline, morphing UI and logo"><br><sub>A launch film made with the <code>product-launch-motion</code> skill (© Abubakr Chan, MIT).</sub></td>
<td width="50%"><img src="docs/images/product-ui.jpg" alt="A product frame for the made-up Northwind Notes app: headline on the left, a notes window with action items and a summary on the right"><br><sub>A product-UI frame from the example project (Northwind is made up), built in HTML: the HyperFrames route.</sub></td>
</tr></table>

- Startup launch films: cursor choreography, morphing UI, springs, beat-synced cuts, logo slams
- One launch rendered to 16:9, 1:1, 4:5 and 9:16 with captions, from one timeline
- SaaS walkthrough demos, feature reels, Product Hunt gallery loops, 6 s bumpers

**Marketing and social**
- Social posts and ads as video or stills, cinematic ads, UGC-style app shorts, hook variants for A/B tests, cut-downs for every platform
- Faceless narrated explainers, documentaries and kids' songs (Higgsfield)
- Remakes of a reference video, or a new episode in a proven style (Collage, Finance, Science, 3D Brand, True Crime)

**Longform**
- Chaptered YouTube explainers, tutorials, educational videos and documentaries, with clips cut out for shorts
- Explainers built from real material: satellite imagery, laser scans, CAD files, archive footage and documents (lemo-opuscar, optional)

**Stills and visuals**
- Thumbnails, posters, key frames and storyboard frames, rendered as single frames from any engine (HTML, Three.js, Blender, Manim)
- Photoreal 3D product shots and logo renders in Blender
- Diagrams, charts and infographics for posts and slides
- AI-generated images through a provider adapter for the image model you use (see [AI providers](#ai-providers))

**Words**
- Scripts for shorts, launches, ads, demos, explainers, documentaries, stories and podcasts: drafted with three hooks, timed to length, scored against a rubric and rewritten, with worked examples of each
- Research with sources: every claim in a fact-based script cited to a source that was opened and read
- Copy that goes with it: X posts and threads, LinkedIn posts, Instagram captions, newsletters, ad copy for Meta, Google and LinkedIn, YouTube titles, descriptions and chapters
- `check-script.ts` checks all of it: word budget and per-beat timing, hook, call to action, filler and hype words, uncited claims, reading level and each platform's limits
- Storyboards that the tools validate
- Captions and subtitles (SRT, VTT, ASS) from local Whisper, with brand names spelled right, in English, Hindi (Devanagari, shaped correctly when burned in) and other languages

**Sound and delivery**

![Four 9:16 frames showing the pop, karaoke, clean and boxed caption styles](docs/images/captions-styles.jpg)
<sub>The four caption styles, burned in by `captions/burn.py` from local Whisper word timings of the example voice-over.</sub>

![A waveform with beat ticks, dashed downbeats and an orange drop marker at 8 seconds](docs/images/music-beats.jpg)
<sub>`music/beats.py` on a 16 s test track: 120 BPM, downbeats, and the drop at 8 s where the reveal should land.</sub>

- Voice-overs from local text-to-speech (including the system Hindi voice for drafts), recorded takes, or a voice model through a provider adapter
- Music picked or generated with a clear license, scored to the story; sound effects on cue
- Beat grids (tempo, downbeats, drops) for cutting on the beat; tracks fitted to length so they end on a downbeat
- Voice-over ducking, SFX on cue, -14 LUFS masters
- Local Whisper word-level captions with brand names spelled correctly, burned in or as SRT/VTT
- Platform exports, reframing, silence removal, loudness fixes (FFmpeg)

![The six delivery presets drawn to scale: 9:16 with its safe zones, 4:5, 1:1 and 16:9](docs/images/formats.jpg)

---

## How it is organised

```
agent-motions/
├── AGENTS.md  CLAUDE.md          how agents work in this setup (start here if you are an agent)
├── .claude-plugin/marketplace.json   12 installable plugins
├── .agents/skills/               every skill, for Codex and other agents (symlinks into plugins/)
├── plugins/                      the skills, packaged per plugin
│   ├── motion-studio/            director + craft skills, /new-video
│   ├── hyperframes/  launch-motion/  anidoodle/  threejs/  blender-3d/
│   ├── captions/  music/  genai-video/  post-production/
├── engines/                      hyperframes · remotion · threejs · blender · manim (README + starters)
├── workflows/                    shorts · longform · product-launch · animated-story · marketing (TypeScript)
├── templates/                    youtube-shorts · youtube-longform · animated-stories · product-launch
│                                 saas-demo · cinematic-ads · educational · documentary
├── styles/                       minimal-tech · cinematic · cartoon · claymation · motion-graphics · documentary
├── components/                   typography · transitions · backgrounds · particles · captions · charts
│                                 camera-effects · device-mockups · ui-animations · character-rigs
├── providers/                    image · video · voice · music generation, transcription (adapters)
├── assets/                       fonts · music · sound-effects · textures · 3d-models · characters
│                                 illustrations · brand-kits
├── scripts/                      create-project · validate · check-script · generate-assets · preview · render
├── tools/                        doctor · export · sync-skills · unpack-bundle · gen-notice
├── projects/example-video/       a complete example project
└── output/                       renders (git-ignored)
```

| Plugin | Skills | What it adds |
|---|---|---|
| **motion-studio** | video-director, research, script-writing, content-writing, storyboarding, cinematography, motion-design, 2d-animation, 3d-animation, character-animation, product-marketing, quality-control | Direction and craft for every piece |
| **hyperframes** | hyperframes, hyperframes-cli, hyperframes-registry, media-use, reverse-any-video, style-sampling, figma, slideshow, remotion-to-hyperframes | HTML-to-video engine, ~450 blocks, voice/music/SFX, remakes |
| **launch-motion** | product-launch-motion | Product/UI launch films |
| **anidoodle** | anidoodle | Hand-drawn 2D in 32 styles with scores and narration |
| **threejs** | 12 threejs-* skills | Browser 3D |
| **blender-3d** | finn-x-blender-mcp, ricks-clips-studio, blender-mcp | Blender over MCP, 40 shot recipes, 9 workflows, 2.5D studio |
| **captions** | captions | Whisper transcription, caption pages, burned-in styles |
| **music** | music | Licensing, scoring, beat grids, fitting, ducking, mixing |
| **genai-video** | higgsfield-faceless-video | Faceless narrated videos |
| **post-production** | ffmpeg-skill | FFmpeg editing and delivery |
| **remotion** *(upstream)* | 12 Remotion skills | Installed from remotion-dev/skills |
| **minimax-h3** *(upstream, optional)* | H3 prompt writing + generators | Installed from MiniMax-AI/MiniMax-H3 |
| **lemo-opuscar** *(upstream, optional)* | lemo-opuscar | 99 film styles made in code; from the [lemolab](https://github.com/lemomo-ai/lemo-opuscar) marketplace, library cloned to `~/lemo-opuscar` on first use |
| **stickman** *(upstream, optional)* | directing-stickman-videos | Stickman and whiteboard videos in 20 styles; installed from [kaomei/stickman-video-director](https://github.com/kaomei/stickman-video-director) (MIT), ~950 MB |

---

## Get started

### 1. Install the basics

| Need | Install |
|---|---|
| Node.js 22.18+ | `brew install node` (runs the `.ts` scripts directly) |
| FFmpeg 6.1+ | `brew install ffmpeg` |
| uv (Python scripts install their own dependencies) | `curl -LsSf https://astral.sh/uv/install.sh \| sh` |
| Chromium for HTML engines | `npx playwright-core install chromium` |
| *Optional:* Blender for photoreal 3D | `brew install --cask blender` + the [blender-mcp](https://github.com/ahujasid/blender-mcp) add-on |
| *Optional:* Manim for maths | `uv tool install manim` |

### 2. Clone and check

```bash
git clone https://github.com/madvillax/agent-motions.git
cd agent-motions
bash tools/doctor.sh                 # what this machine can render
node scripts/validate.ts --repo      # repo is consistent
```

### 3. Open it with your agent

**Claude Code:** run `claude` in the folder and accept the trust prompt. The marketplace and the plugins are offered and enabled through `.claude/settings.json`. Then:

```
/motion-studio:new-video 45-second launch film for Northwind Notes, 16:9 and 9:16, upbeat
```

or just describe what you want in plain words: a launch film, a set of thumbnails, a narrated explainer, captions for a clip.

**Codex and other agents:** open the folder. They read `AGENTS.md` and find every skill under `.agents/skills/`.

**Optional plugins:** `minimax-h3` (~90 MB), `stickman` (~950 MB, with its sound library and reference renders) and `lemo-opuscar` are off by default. In Claude Code, enable them with `/plugin`. `lemo-opuscar` comes from its author's own `lemolab` marketplace, which `.claude/settings.json` registers; it downloads its style library to `~/lemo-opuscar` the first time it runs and needs Node 20+, FFmpeg 7+ and Python 3.11+ (or uv). Other agents install stickman with `npx skills add kaomei/stickman-video-director --skill directing-stickman-videos`.

**Use the setup from another project (Claude Code):**

```bash
claude plugin marketplace add madvillax/agent-motions
claude plugin install motion-studio@agent-motions
```

Then install the engines you want, for example `hyperframes@agent-motions`, `captions@agent-motions` and `music@agent-motions`. For Lemo-Opuscar:

```bash
claude plugin marketplace add lemomo-ai/lemo-opuscar
claude plugin install lemo-opuscar@lemolab
```

### 4. Make something yourself, step by step

```bash
# 1. start a project from a workflow (creates projects/<date>-<name>/ and prints the stage plan)
node workflows/product-launch.ts northwind-launch --title "Northwind launch"

# 2. fill brief.md, script.md, storyboard.json (or ask your agent to), then check them
node scripts/check-script.ts projects/2026-12-11-northwind-launch
node scripts/validate.ts projects/2026-12-11-northwind-launch

# 3. generate assets listed in the storyboard (voice, images, clips, transcripts)
node scripts/generate-assets.ts projects/2026-12-11-northwind-launch

# 4. build in the engine and preview
node scripts/preview.ts projects/2026-12-11-northwind-launch

# 5. render the master, mix audio, burn captions, export every format into output/
node scripts/render.ts projects/2026-12-11-northwind-launch --quality delivery
```

Or with pnpm: `pnpm new`, `pnpm check-script`, `pnpm validate`, `pnpm assets`, `pnpm preview`, `pnpm render`, `pnpm wf:launch`, `pnpm check`, `pnpm doctor`.

### 5. Try the example

```bash
node scripts/check-script.ts projects/example-video
node scripts/validate.ts projects/example-video
node scripts/generate-assets.ts projects/example-video     # offline: scratch voice-over + Whisper word timings
python3 plugins/captions/skills/captions/scripts/captions.py projects/example-video/generated-assets/words.json --preset short
```

---

## AI providers

Storyboard scenes list `generate` jobs, and `scripts/generate-assets.ts` runs them through adapters in `providers/`. It records each output's provider, model, prompt, seed and license in `generated-assets/manifest.json`.

These run offline and are included: `whisper-local` (transcription), `system-tts` (scratch voice-over) and `manual` (made by hand or by another skill). To add OpenAI, Gemini/Veo, fal.ai, ElevenLabs, Runway or any other service, copy `providers/_template.ts.example`; keys go in `.env` (see `.env.example`). Details are in [providers/README.md](providers/README.md).

## Tools

| Command | What it does |
|---|---|
| `node scripts/check-script.ts <project\|file.md\|folder> [--speak] [--json]` | Checks scripts and copy: word budget, per-beat timing, hook, call to action, filler, hype, uncited claims, reading level, platform limits; `--speak` times the VO aloud |
| `bash tools/doctor.sh` | Checks Node, FFmpeg, Python, uv, Chromium, Blender + MCP add-on, Manim and API keys (prints only set / not set) |
| `bash tools/export.sh <preset> in.mp4 [out] [--fit\|--crop]` | `short` `feed` `square` `long` `long4k` `cinema`: H.264, -14 LUFS, faststart |
| `python3 -I tools/sync-skills.py [--only <plugin>]` | Refreshes vendored skills from upstream and pins commits |
| `python3 -I tools/unpack-bundle.py <bundle.md>` | Splits the single-file Finn × Blender kit into skill folders |
| `python3 -I tools/gen-notice.py` | Regenerates NOTICE.md from skills-lock.json |
| `uv run docs/gallery/make.py` | Re-renders the README images from the engines and tools (needs Chrome) |

## Contributing

New skills, provider adapters, templates, styles, components and engines are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md), and report security issues privately ([SECURITY.md](SECURITY.md)).

## License and credits

The setup's code and our own skills are [MIT](LICENSE). The bundled third-party skills keep their own licenses; each folder carries its LICENSE/NOTICE, and [NOTICE.md](NOTICE.md) lists them all:

- anidoodle © Alex Greenshpun (Apache-2.0)
- HyperFrames skills from heygen-com/hyperframes (Apache-2.0)
- Three.js skills © CloudAI-X (MIT)
- product-launch-motion © Abubakr Chan (MIT)
- ffmpeg-skill © kajisho5 (MIT)
- blender-mcp skill © vladmdgolam (MIT)
- higgsfield-faceless-video © Higgsfield (MIT)
- the Questrial font by Joe Prince and Laura Meseguer (SIL OFL 1.1), used in the README images
- the Finn × Blender MCP kit by @finnardley, included with the author's permission and **not** under MIT

Remotion, MiniMax H3 and stickman-video-director (© kaomei, MIT) are installed from their own repositories and are not redistributed here.

Lemo-Opuscar by Lemomo (LemoLab) is installed from its own [lemolab marketplace](https://github.com/lemomo-ai/lemo-opuscar) and is not redistributed here either. Its code is MIT, its demo films CC BY 4.0, and its guides and style prompts [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Films you make with it are yours, commercial films included; selling its guides or building them into a commercial product needs a licence from LemoLab (see its [LICENSE](https://github.com/lemomo-ai/lemo-opuscar/blob/main/LICENSE)).

Repository layout inspired by [anidoodle](https://github.com/alexgreensh/anidoodle).
