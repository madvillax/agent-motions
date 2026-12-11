# agent-motions

![agent-motions: 2D, 3D, product and launch, marketing and explainer videos, shorts and longform](docs/images/hero.jpg)

**An open-source AI video studio for coding agents.** Give Claude Code, Codex or any skill-reading agent a brief, and it plans, builds, scores, captions and renders the video: 2D animation, 3D, product and launch films, marketing ads, explainers and documentaries, as shorts (9:16) or longform (16:9).

It packages **12 plugins, 40 skills, 5 render engines, 5 workflows, 8 templates and 6 styles** into one repo, and works as a Claude Code plugin marketplace, a `.agents/skills` folder for other agents, and a small TypeScript toolkit with no build step.

```
brief ─▶ script ─▶ storyboard ─▶ assets (AI providers) ─▶ build (engine) ─▶ music + captions ─▶ render ─▶ QA ─▶ every format
```

---

## What it can make

### At a glance

| | Count | Where |
|---|---|---|
| Ready-made HyperFrames blocks and components (transitions, titles, kinetic type, overlays, charts, maps, 3D, camera moves, captions, UI props) | ~450 | `hyperframes` plugin |
| Cinematic 3D shot recipes for Blender | 40 | `blender-3d` → finn-x-blender-mcp |
| Viral-format video workflows | 9 | `blender-3d` → finn-x-blender-mcp |
| Hand-drawn / illustrated 2D drawing styles, each with a drawing-on timelapse | 32 | `anidoodle` |
| Music genre vocabularies composed in code | 21 | `anidoodle` |
| Three.js 3D skills | 12 | `threejs` |
| Remotion skills (installed from upstream) | 12 | `remotion` |
| Studio craft skills (direction, script, storyboard, camera, motion, 2D, 3D, characters, marketing, QA) | 10 | `motion-studio` |
| Caption styles (pop, karaoke, clean, boxed) | 4 | `captions` |
| Project templates | 8 | `templates/` |
| Visual styles | 6 | `styles/` |
| Delivery formats (9:16, 4:5, 1:1, 16:9, 4K, 24 fps cinema) | 6 | `tools/export.sh` |
| UGC hooks that went viral for apps, with templates | 40 | `blender-3d` → ugc-hooks |

### By kind of video

Every picture below was made by this repo's own engines and tools (two are output of bundled skills, credited). To rebuild them: `uv run docs/gallery/make.py`.

**2D animation**

![The 32 anidoodle drawing styles](plugins/anidoodle/skills/anidoodle/assets/styles.jpg)
<sub>The 32 anidoodle styles; each one draws itself on screen. Image from [anidoodle](https://github.com/alexgreensh/anidoodle) (Apache-2.0).</sub>

- Hand-drawn films in 32 styles: woodcut, sumi-e, watercolour and coloured pencil, charcoal, pixel art, isometric, low poly, mid-century, rubber hose, paper craft, embroidery, toy brick, halftone, stipple, blueprint, scrapbook, folk tale and more, with a composed score (anidoodle)
- Flat-vector explainers in the style of Kurzgesagt and The Infographics Show, stickman animation, map explainers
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
- Cinematic ads, UGC-style app shorts, hook variants for A/B tests, cut-downs for every platform
- Faceless narrated explainers, documentaries and kids' songs (Higgsfield)
- Remakes of a reference video, or a new episode in a proven style (Collage, Finance, Science, 3D Brand, True Crime)

**Longform**
- Chaptered YouTube explainers, tutorials, educational videos and documentaries, with clips cut out for shorts

**Sound and finishing**

![Four 9:16 frames showing the pop, karaoke, clean and boxed caption styles](docs/images/captions-styles.jpg)
<sub>The four caption styles, burned in by `captions/burn.py` from local Whisper word timings of the example voice-over.</sub>

![A waveform with beat ticks, dashed downbeats and an orange drop marker at 8 seconds](docs/images/music-beats.jpg)
<sub>`music/beats.py` on a 16 s test track: 120 BPM, downbeats, and the drop at 8 s where the reveal should land.</sub>

- Beat grids (tempo, downbeats, drops) for cutting on the beat; tracks fitted to length so they end on a downbeat
- Voice-over ducking, SFX on cue, -14 LUFS masters
- Local Whisper word-level captions with brand names spelled correctly, burned in or as SRT/VTT
- Platform exports, reframing, silence removal, loudness fixes (FFmpeg)

![The six delivery presets drawn to scale: 9:16 with its safe zones, 4:5, 1:1 and 16:9](docs/images/formats.jpg)

---

## How it is organised

```
agent-motions/
├── AGENTS.md  CLAUDE.md          how agents use the studio (start here if you are an agent)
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
├── scripts/                      create-project · validate · generate-assets · preview · render
├── tools/                        doctor · export · sync-skills · unpack-bundle · gen-notice
├── projects/example-video/       a complete example project
└── output/                       renders (git-ignored)
```

| Plugin | Skills | What it adds |
|---|---|---|
| **motion-studio** | video-director, script-writing, storyboarding, cinematography, motion-design, 2d-animation, 3d-animation, character-animation, product-marketing, quality-control | Direction and craft for every video |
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

or just describe the video in plain words.

**Codex and other agents:** open the folder. They read `AGENTS.md` and find every skill under `.agents/skills/`.

**Use the studio from another project (Claude Code):**

```bash
claude plugin marketplace add madvillax/agent-motions
claude plugin install motion-studio@agent-motions
```

Then install the engines you want, for example `hyperframes@agent-motions`, `captions@agent-motions` and `music@agent-motions`.

### 4. Make a video yourself, step by step

```bash
# 1. start a project from a workflow (creates projects/<date>-<name>/ and prints the stage plan)
node workflows/product-launch.ts northwind-launch --title "Northwind launch"

# 2. fill brief.md, script.md, storyboard.json (or ask your agent to), then check it
node scripts/validate.ts projects/2026-12-11-northwind-launch

# 3. generate assets listed in the storyboard (voice, images, clips, transcripts)
node scripts/generate-assets.ts projects/2026-12-11-northwind-launch

# 4. build in the engine and preview
node scripts/preview.ts projects/2026-12-11-northwind-launch

# 5. render the master, mix audio, burn captions, export every format into output/
node scripts/render.ts projects/2026-12-11-northwind-launch --quality delivery
```

Or with pnpm: `pnpm new`, `pnpm validate`, `pnpm assets`, `pnpm preview`, `pnpm render`, `pnpm wf:launch`, `pnpm check`, `pnpm doctor`.

### 5. Try the example

```bash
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
| `bash tools/doctor.sh` | Checks Node, FFmpeg, Python, uv, Chromium, Blender + MCP add-on, Manim and API keys (prints only set / not set) |
| `bash tools/export.sh <preset> in.mp4 [out] [--fit\|--crop]` | `short` `feed` `square` `long` `long4k` `cinema`: H.264, -14 LUFS, faststart |
| `python3 -I tools/sync-skills.py [--only <plugin>]` | Refreshes vendored skills from upstream and pins commits |
| `python3 -I tools/unpack-bundle.py <bundle.md>` | Splits the single-file Finn × Blender kit into skill folders |
| `python3 -I tools/gen-notice.py` | Regenerates NOTICE.md from skills-lock.json |
| `uv run docs/gallery/make.py` | Re-renders the README images from the engines and tools (needs Chrome) |

## Contributing

New skills, provider adapters, templates, styles, components and engines are all welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Please follow the [Code of Conduct](CODE_OF_CONDUCT.md), and report security issues privately ([SECURITY.md](SECURITY.md)).

## License and credits

The studio code and our own skills are [MIT](LICENSE). The bundled third-party skills keep their own licenses; each folder carries its LICENSE/NOTICE, and [NOTICE.md](NOTICE.md) lists them all:

- anidoodle © Alex Greenshpun (Apache-2.0)
- HyperFrames skills from heygen-com/hyperframes (Apache-2.0)
- Three.js skills © CloudAI-X (MIT)
- product-launch-motion © Abubakr Chan (MIT)
- ffmpeg-skill © kajisho5 (MIT)
- blender-mcp skill © vladmdgolam (MIT)
- higgsfield-faceless-video © Higgsfield (MIT)
- the Finn × Blender MCP kit by @finnardley, included with the author's permission and **not** under MIT

Remotion and MiniMax H3 skills are installed from their own repositories and are not redistributed here.

Repository layout inspired by [anidoodle](https://github.com/alexgreensh/anidoodle).
