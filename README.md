# agent-motions

![agent-motions: an open-source setup for making AI-generated content with coding agents](docs/images/hero.jpg)

**Describe the video you want. Your coding agent makes it.**

agent-motions is a free, open-source workspace for AI coding agents such as Claude Code and Codex. It gives them what they need to make finished content: the skills, render engines, styles, voice, music, captions and export tools. You don't need to know video editing, 3D or animation. Write what you want in plain words, and the agent writes the script, plans the shots, builds the pieces, renders the video and checks it before handing it over.

It makes product launch films, explainers, shorts and reels, YouTube longform, ads, animated stories, 2D and 3D animation, thumbnails and stills, voice-overs, music, captions and the copy that goes with them.

[Quick start](#quick-start) · [Things to ask for](#things-to-ask-for) · [Styles](#157-animation-styles) · [What you can make](#what-you-can-make) · [How it works](#how-it-works) · [FAQ](#faq) · [Credits](#license-and-credits)

---

## Who it's for

- **Founders and product teams** who need a launch film, a demo or a feature reel without hiring a studio.
- **Creators** making shorts, reels and YouTube videos every week, who want the same look each time.
- **Marketers** who need ads in every format, with hook variants to test.
- **Teachers and explainers** who want diagrams, maths and narrated lessons.
- **Developers** who want a video pipeline they can read, change and run from code.

Everything runs on your own computer. API keys for AI models are optional: without any, the agent uses local text-to-speech, local Whisper transcription and the code-based engines.

---

## Quick start

**1. Install the basics.** These commands are for macOS with Homebrew; on Linux, install the same tools with your package manager.

```bash
brew install node ffmpeg
```

```bash
curl -LsSf https://astral.sh/uv/install.sh | sh
```

```bash
npx playwright-core install chromium
```

Node.js 22.18+ runs the scripts directly, FFmpeg 6.1+ renders and exports, uv runs the Python tools, and Chromium renders the HTML engines. Blender and Manim are optional (see [FAQ](#faq)).

**2. Get the repo and check your machine:**

```bash
git clone https://github.com/madvillax/agent-motions.git
```

```bash
cd agent-motions && bash tools/doctor.sh
```

`doctor.sh` tells you what this machine can render and what is missing.

**3. Open it with your agent and ask for something.**

- **Claude Code:** run `claude` in the folder and accept the trust prompt once. `.claude/settings.json` adds the marketplace and enables the plugins. Then type what you want, or start with the director:

  ```
  /motion-studio:new-video 45-second launch film for Northwind Notes, 16:9 and 9:16, upbeat
  ```

- **Codex and other agents:** open the folder. They read `AGENTS.md` and find every skill in `.agents/skills/`.

That's it. The agent creates a project in `projects/`, works through each stage, and puts the finished files in `output/`.

---

## Things to ask for

Copy one of these, change the details, and send it to your agent. Pick a look by its number from the [style sheet](#157-animation-styles). (Northwind and Tidewater are made-up brands.)

```
Make a 30-second vertical reel about why sleep matters in style 29, calm music, captions.
```
```
Launch film for Northwind Notes: 45 seconds, cursor and UI motion, logo slam at the end. Export 16:9, 1:1 and 9:16.
```
```
A 90-second explainer on how vaccines train the immune system, flat-vector style, narrated, with sources.
```
```
Stickman whiteboard video, 60 seconds, "how compound interest works", voice-over and captions.
```
```
A 3D product turntable of the Tidewater bottle with a slow camera move and a soft studio light.
```
```
Write three hook variants for a 20-second ad, then the X thread and LinkedIn post that go with it.
```
```
Add Hindi captions to output/my-video.mp4 and burn them in.
```

---

## What the setup can do

![The setup at a glance: 157 animation styles, ~450 motion blocks, 40 3D shot recipes, 6 engines, 9 script kinds and 7 copy formats, 4 caption styles, 21 music vocabularies, 6 delivery formats, 5 workflows, 8 templates, 40 UGC hooks, 42 bundled skills](docs/images/capabilities.jpg)

| | Count | From |
|---|---|---|
| Hand-drawn 2D styles, each drawing itself on screen | 32 | `anidoodle` |
| Stickman and whiteboard styles, voiced and captioned | 20 | `stickman` (optional) |
| Film styles made entirely in code, in 15 families | 99 | `lemo-opuscar` (optional) |
| House looks: palette, type, motion, sound and prompt fragments | 6 | `styles/` |
| Ready-made motion blocks: transitions, titles, kinetic type, overlays, charts, maps, 3D, captions, UI props | ~450 | `hyperframes` |
| Cinematic 3D shot recipes for Blender | 40 | `blender-3d` |
| Viral-format content workflows | 9 | `blender-3d` |
| App UGC hooks that went viral, with templates | 40 | `blender-3d` |
| Script kinds (short, launch, ad, demo, explainer, longform, documentary, story, podcast) | 9 | `motion-studio` |
| Copy formats (X post and thread, LinkedIn, Instagram, newsletter, ad copy, YouTube) | 7 | `motion-studio` |
| Caption styles (pop, karaoke, clean, boxed), in English, Hindi and more | 4 | `captions` |
| Music genre vocabularies composed in code | 21 | `anidoodle` |
| Three.js and Remotion skills | 12 + 12 | `threejs`, `remotion` |
| Project templates and workflows | 8 + 5 | `templates/`, `workflows/` |
| Delivery formats (9:16, 4:5, 1:1, 16:9, 4K, 24 fps cinema) | 6 | `tools/export.sh` |

---

## 157 animation styles

Every style has a number. Find the look you want below and put its number in your request: *"a 45-second explainer in style 81"*. The agent looks the number up (`node scripts/style.ts 81`), loads the right skill and builds in that style. You can also name a style ("in the ukiyo-e style"), or leave it out and let the director choose.

![All 157 animation styles in one numbered sheet: 1–6 house looks, 7–38 anidoodle hand-drawn styles, 39–58 stickman and whiteboard styles, 59–157 Lemo-Opuscar film styles](docs/images/styles-all.jpg)
<sub>The full list with ids and families is in [styles/CATALOG.md](styles/CATALOG.md). Pictures for 7–38 from [anidoodle](https://github.com/alexgreensh/anidoodle) (Apache-2.0); 39–58 from [stickman-video-director](https://github.com/kaomei/stickman-video-director) (© Stickman Video Director contributors, MIT); 59–157 posters from [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). All resized, cropped and arranged into one sheet; six Opuscar posters are left out because they include third-party material. 1–6 are drawn by this repo.</sub>

| Numbers | Styles | Needs |
|---|---|---|
| 1–6 | House looks: cartoon, cinematic, claymation, documentary, minimal tech, motion graphics | nothing extra, any engine |
| 7–38 | anidoodle hand-drawn styles | nothing extra (bundled) |
| 39–58 | stickman and whiteboard styles | the `stickman` plugin (optional, ~950 MB) |
| 59–157 | Lemo-Opuscar film styles, in 15 families | the `lemo-opuscar` plugin (optional) |

New styles get the next free number; a number never changes meaning.

<details>
<summary><b>Larger previews by source</b></summary>

**32 hand-drawn styles** (anidoodle). Each one draws itself on screen, with a composed score.

![The 32 anidoodle drawing styles](plugins/anidoodle/skills/anidoodle/assets/styles.jpg)
<sub>Image from [anidoodle](https://github.com/alexgreensh/anidoodle) (Apache-2.0).</sub>

**20 stickman and whiteboard styles** (stickman, optional). Group A writes prompts for a video model; group B renders locally with voice-over, captions and sound effects.

![The 20 stickman styles: A1 Classic Black & White to A10 Paper Stop Motion, and B1 Minimal Line Art to B10 Slice of Life](docs/images/styles-stickman.jpg)
<sub>Preview pictures from [stickman-video-director](https://github.com/kaomei/stickman-video-director) by kaomei, © Stickman Video Director contributors, MIT. Arranged into one sheet.</sub>

**99 film styles made in code** (Lemo-Opuscar, optional), in 15 families: documentary edits, painting, sketch, traditional crafts, print, graphic and type, diagrams, cartoons, games, film and tape, screens, light, 3D and miniature, instruments, and data and maps. Each style comes with a demo film, and you can change a style and keep it as your own.

![93 of the 99 Lemo-Opuscar film styles, grouped into their 15 families](docs/images/styles-opuscar.jpg)
<sub>Posters from [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) by Lemomo (LemoLab), licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: resized and arranged into one sheet. Six posters are left out because they include third-party material under its own terms.</sub>

</details>

**The 6 house looks** (1–6) live in `styles/` and work with any engine. Each sets the palette, type, aspect, motion, camera and light, texture and sound, gives an image-prompt fragment, and lists what to avoid.

---

## What you can make

The pictures in this section were made by this repo's own engines and tools, except the launch film, which is credited. Text in them is set in [Questrial](https://fonts.google.com/specimen/Questrial).

### 2D animation

- Hand-drawn films in 32 styles, from woodcut, sumi-e and watercolour to pixel art, rubber hose, embroidery and blueprint (anidoodle)
- Stickman and whiteboard videos in 20 styles (stickman, optional)
- Short films in 99 code-made styles (lemo-opuscar, optional)
- Flat-vector explainers, map explainers, kinetic typography, infographics and icon animation
- Animated stories with recurring characters and lip-sync to the voice-over
- Maths, physics and diagram animation with Manim

![A Manim frame: an exponential curve drawn on axes under the title "How fast does it grow?"](docs/images/maths-manim.jpg)
<sub>Last frame of the Manim starter, `engines/manim/starter/scene.py`.</sub>

### 3D animation

![A metallic torus knot lit with a warm key and a cool rim light, among blue particles](docs/images/3d-threejs.jpg)
<sub>A frame from the Three.js starter, `engines/threejs/starter/index.html`, rendered headless.</sub>

- **Product:** turntable, exploded view, logo reveal, phone mockup, kinetic quote, lower third
- **Data and maps:** route trace, bar chart rise, line graph, timeline rail, crowd statistic, versus comparison, globe highlight
- **Science and forensics:** labelled hero objects, x-ray anatomy, DNA helix, neural network
- **Worlds:** city at night, miniature room, domino chain, terrain flyover, abstract loops
- **Story and archive:** photo parallax, newspaper headline, retro TV, war-room table, case-file desk, light table, shattered-glass title, collectible card reveal
- 2.5D story shorts with a studio of 20 characters and sets, and Roblox and Minecraft-style stories
- Stylised browser 3D with Three.js: particles, shaders, post-processing, react-three-fiber

The Blender recipes need either [Baku](https://github.com/anomalyco/baku) (headless Blender, no app open) or Blender with its MCP add-on. Without either, the agent uses Three.js and tells you.

### Product, launch and SaaS

<table><tr>
<td width="50%"><img src="plugins/launch-motion/skills/product-launch-motion/legacy/film-preview.webp" alt="An animated launch film: kinetic headline, morphing UI and logo"><br><sub>A launch film made with the <code>product-launch-motion</code> skill (© Abubakr Chan, MIT).</sub></td>
<td width="50%"><img src="docs/images/product-ui.jpg" alt="A product frame for the made-up Northwind Notes app: headline on the left, a notes window with action items and a summary on the right"><br><sub>A product-UI frame from the example project, built in HTML with HyperFrames. Northwind is made up.</sub></td>
</tr></table>

- Launch films with cursor choreography, morphing UI, springs, beat-synced cuts and logo slams
- One timeline rendered to 16:9, 1:1, 4:5 and 9:16, with captions
- SaaS walkthroughs, feature reels, Product Hunt gallery loops, 6-second bumpers

### Marketing and social

- Ads and social posts as video or stills, UGC-style app shorts, hook variants for A/B tests, cut-downs for every platform
- Faceless narrated explainers, documentaries and kids' songs
- A remake of a reference video, or a new episode in a proven style

### Longform

- Chaptered YouTube explainers, tutorials and documentaries, with clips cut out for shorts
- Explainers built from real material: satellite imagery, laser scans, CAD files, archive footage (lemo-opuscar, optional)

### Words

- Scripts for every kind above, drafted with three hooks, timed to length, scored against a rubric and rewritten
- Research with sources: each claim in a fact-based script is cited to a source that was opened and read
- The copy that goes with it: X posts and threads, LinkedIn posts, Instagram captions, newsletters, ad copy for Meta, Google and LinkedIn, YouTube titles, descriptions and chapters
- `check-script.ts` checks all of it: word budget, timing per beat, hook, call to action, filler, hype words, uncited claims, reading level and each platform's limits

### Sound, captions and delivery

![Four 9:16 frames showing the pop, karaoke, clean and boxed caption styles](docs/images/captions-styles.jpg)
<sub>The four caption styles, burned in by `captions/burn.py` from local Whisper word timings.</sub>

![A waveform with beat ticks, dashed downbeats and an orange drop marker at 8 seconds](docs/images/music-beats.jpg)
<sub>`music/beats.py` on a 16-second test track: 120 BPM, downbeats, and the drop at 8 s where the reveal should land.</sub>

- Voice-overs from local text-to-speech (including a Hindi system voice for drafts), your own recordings, or a voice model
- Music with a clear licence, picked or generated and scored to the story; sound effects on cue
- Beat grids for cutting on the beat, tracks fitted to end on a downbeat, voice-over ducking, -14 LUFS masters
- Word-level captions from local Whisper with brand names spelled right, burned in or as SRT, VTT and ASS, in English, Hindi (Devanagari, shaped correctly) and other languages
- Exports for every platform, reframing, silence removal and loudness fixes

![The six delivery presets drawn to scale: 9:16 with its safe zones, 4:5, 1:1 and 16:9](docs/images/formats.jpg)

---

## How it works

Every piece goes through the same stages, and the agent checks its work at each one:

```
brief ─▶ script ─▶ storyboard ─▶ assets ─▶ music ─▶ build ─▶ captions ─▶ test stills ─▶ render ─▶ QA ─▶ every format
```

1. **Direction.** The `video-director` skill reads your request and picks the workflow, template, style and engine. It loads only the 2 to 4 skills each stage needs.
2. **Words.** It writes the brief and the script, researches facts when the piece needs them, and checks the script with `check-script.ts`.
3. **Plan.** It writes a storyboard, which `validate.ts` checks.
4. **Make.** It generates or gathers the assets (voice, images, clips), scores the music, builds the scenes in the chosen engine and adds captions.
5. **Look before showing.** It renders test stills, looks at them and fixes what is wrong, then renders the full piece and runs a quality checklist.
6. **Deliver.** It exports each format and reports the path, duration, resolution, frame rate and loudness, and anything it could not check.

### What's inside

| Layer | What it gives the agent | Where |
|---|---|---|
| **Skills** | 14 plugins: 42 bundled skills, plus Remotion, MiniMax H3, stickman and Lemo-Opuscar installed from upstream | `plugins/`, mirrored in `.agents/skills/` |
| **Engines** | HyperFrames (HTML), Remotion (React), Three.js, Baku (headless Blender), Blender over MCP, Manim, anidoodle, with starter scenes | `engines/` |
| **Workflows** | Shorts, longform, product launch, animated story, marketing | `workflows/` |
| **Templates and styles** | 8 project templates and 6 house looks | `templates/`, `styles/` |
| **AI providers** | One interface for image, video, voice, music and transcription models; every output logged with its model, prompt and licence | `providers/` |
| **Tools** | Scaffolding, validation, script checks, asset generation, preview, render, export, machine check | `scripts/`, `tools/` |
| **House rules** | Stage order, rights and secrets rules, look-before-you-ship checks | `AGENTS.md`, `CLAUDE.md` |

It works three ways at once: as a Claude Code plugin marketplace, as a `.agents/skills` folder for any agent that reads skills, and as a small TypeScript toolkit with no build step.

<details>
<summary><b>Folder layout</b></summary>

```
agent-motions/
├── AGENTS.md  CLAUDE.md          how agents work here (start here if you are an agent)
├── .claude-plugin/marketplace.json   13 installable plugins (+ lemo-opuscar from its own marketplace)
├── .agents/skills/               every skill, for Codex and other agents (links into plugins/)
├── plugins/                      the skills, packaged per plugin
├── engines/                      hyperframes · remotion · threejs · baku · blender · manim
├── workflows/                    shorts · longform · product-launch · animated-story · marketing
├── templates/                    youtube-shorts · youtube-longform · animated-stories · product-launch
│                                 saas-demo · cinematic-ads · educational · documentary
├── styles/                       6 house looks + catalog.json / CATALOG.md: all 157 styles, numbered
├── components/                   typography · transitions · backgrounds · particles · captions · charts
│                                 camera-effects · device-mockups · ui-animations · character-rigs
├── providers/                    image · video · voice · music · transcription adapters
├── assets/                       fonts · music · sound-effects · textures · 3d-models · brand-kits
├── scripts/                      create-project · validate · check-script · generate-assets · preview · render
├── tools/                        doctor · export · sync-skills · unpack-bundle · gen-notice
├── projects/example-video/       a complete example project
└── output/                       renders (git-ignored)
```

</details>

<details>
<summary><b>The 14 plugins</b></summary>

| Plugin | Skills | What it adds |
|---|---|---|
| **motion-studio** | video-director, research, script-writing, content-writing, storyboarding, cinematography, motion-design, 2d-animation, 3d-animation, character-animation, product-marketing, quality-control | Direction and craft for every piece |
| **hyperframes** | hyperframes, hyperframes-cli, hyperframes-registry, media-use, reverse-any-video, style-sampling, figma, slideshow, remotion-to-hyperframes | HTML-to-video engine, ~450 blocks, voice, music and SFX, remakes |
| **launch-motion** | product-launch-motion | Product and UI launch films |
| **anidoodle** | anidoodle | Hand-drawn 2D in 32 styles with scores and narration |
| **threejs** | 12 threejs-* skills | Browser 3D |
| **blender-3d** | finn-x-blender-mcp, ricks-clips-studio, blender-mcp | Blender over MCP, 40 shot recipes, 9 workflows, 2.5D studio |
| **captions** | captions | Whisper transcription, caption pages, burned-in styles |
| **music** | music | Licensing, scoring, beat grids, fitting, ducking, mixing |
| **genai-video** | higgsfield-faceless-video | Faceless narrated videos |
| **post-production** | ffmpeg-skill | FFmpeg editing and delivery |
| **remotion** *(upstream)* | 12 Remotion skills | Installed from remotion-dev/skills |
| **minimax-h3** *(upstream, optional)* | H3 prompt writing and generators | Installed from MiniMax-AI/MiniMax-H3, ~90 MB |
| **stickman** *(upstream, optional)* | directing-stickman-videos | 20 stickman and whiteboard styles; installed from [kaomei/stickman-video-director](https://github.com/kaomei/stickman-video-director), ~950 MB |
| **lemo-opuscar** *(upstream, optional)* | lemo-opuscar | 99 film styles made in code; from the [lemolab](https://github.com/lemomo-ai/lemo-opuscar) marketplace |

</details>

### Optional plugins

`minimax-h3`, `stickman` and `lemo-opuscar` are off by default because they are large or come with their own licence terms. In Claude Code, switch them on with `/plugin`.

- **stickman** brings its sound library and reference renders (~950 MB). Other agents install it with `npx skills add kaomei/stickman-video-director --skill directing-stickman-videos`.
- **lemo-opuscar** comes from its author's own `lemolab` marketplace, which `.claude/settings.json` registers. On first use it downloads its style library to `~/lemo-opuscar`. It needs Node 20+, FFmpeg 7+ and Python 3.11+ (or uv).

### Use it from another project

In Claude Code, add the marketplace and install what you need:

```bash
claude plugin marketplace add madvillax/agent-motions
```

```bash
claude plugin install motion-studio@agent-motions
```

Add engines the same way, for example `hyperframes@agent-motions`, `captions@agent-motions` and `music@agent-motions`. For Lemo-Opuscar, add the `lemomo-ai/lemo-opuscar` marketplace and install `lemo-opuscar@lemolab`.

---

## Run it by hand

The agent runs these for you, but you can run every step yourself:

```bash
# start a project from a workflow: creates projects/<date>-<name>/ and prints the stage plan
node workflows/product-launch.ts northwind-launch --title "Northwind launch"

# after writing brief.md, script.md and storyboard.json, check them
node scripts/check-script.ts projects/<date>-northwind-launch
node scripts/validate.ts projects/<date>-northwind-launch

# generate the voice, images, clips and transcripts the storyboard lists
node scripts/generate-assets.ts projects/<date>-northwind-launch

# preview, then render the master, mix the audio, burn captions and export every format to output/
node scripts/preview.ts projects/<date>-northwind-launch
node scripts/render.ts projects/<date>-northwind-launch --quality delivery
```

With pnpm: `pnpm new`, `pnpm check-script`, `pnpm validate`, `pnpm assets`, `pnpm preview`, `pnpm render`, `pnpm wf:launch`, `pnpm check`, `pnpm doctor`.

**Try the example project** (works offline):

```bash
node scripts/check-script.ts projects/example-video
node scripts/validate.ts projects/example-video
node scripts/generate-assets.ts projects/example-video     # scratch voice-over + Whisper word timings
python3 plugins/captions/skills/captions/scripts/captions.py projects/example-video/generated-assets/words.json --preset short
```

### Tools

| Command | What it does |
|---|---|
| `bash tools/doctor.sh` | Checks Node, FFmpeg, Python, uv, Chromium, Baku, Blender and its MCP add-on, Manim and API keys (prints only set or not set) |
| `node scripts/check-script.ts <project\|file.md\|folder> [--speak] [--lang hi] [--json]` | Checks scripts and copy; `--speak` times the voice-over by reading it aloud |
| `bash tools/export.sh <short\|feed\|square\|long\|long4k\|cinema> in.mp4 [out] [--fit\|--crop]` | H.264, -14 LUFS, fast start |
| `node scripts/style.ts <number\|name> [--list]` | What a numbered style is, which skill builds it and what to read |
| `node scripts/validate.ts --repo` | Checks the repo is consistent after you change plugins, skills or templates |
| `python3 -I tools/sync-skills.py [--only <plugin>]` | Refreshes vendored skills from upstream and pins their commits |
| `python3 -I tools/gen-notice.py` | Regenerates NOTICE.md from skills-lock.json |
| `uv run docs/gallery/make.py` | Re-renders the README pictures (needs Chrome) |

### AI providers and keys

Storyboard scenes list `generate` jobs, and `scripts/generate-assets.ts` runs them through adapters in `providers/`. Each output's provider, model, prompt, seed and licence go into `generated-assets/manifest.json`.

Three adapters work offline and are included: `whisper-local` (transcription), `system-tts` (scratch voice-over) and `manual` (made by hand or by another skill). To add OpenAI, Gemini and Veo, fal.ai, ElevenLabs, Runway or any other service, copy `providers/_template.ts.example`. Keys go in `.env` only (see `.env.example`), never in project files. Details are in [providers/README.md](providers/README.md).

---

## FAQ

**Do I need to pay for anything?**
No. The repo is free, and everything in the quick start runs locally. Paid AI models for images, video, voice and music are optional and use your own keys.

**Which agents does it work with?**
Claude Code gets the plugin marketplace and slash commands. Codex and any other agent that reads `AGENTS.md` and skill folders can use `.agents/skills/`.

**Do I need Blender?**
Only for photoreal 3D, and there are two ways. [Baku](https://github.com/anomalyco/baku) runs Blender without a window, so the agent builds and renders alone: `curl -fsSL https://anoma.ly/release/baku/cli/stable/install | sh`, then see `engines/baku/README.md`. Or install Blender (`brew install --cask blender`) with the [blender-mcp](https://github.com/ahujasid/blender-mcp) add-on, to work in the app alongside the agent. Without either, the agent makes 3D with Three.js and tells you. For maths animation, install Manim with `uv tool install manim`.

**Does it work in Hindi and other languages?**
Yes, for voice-over, transcription and burned-in captions. Hindi captions are shaped correctly in Devanagari, and `check-script.ts --speak --lang hi` times a Hindi script by reading it aloud.

**Can I use what I make commercially?**
Your videos are yours. Music, footage and generated assets keep the licence they came with, and the agent logs each one so you can check. Lemo-Opuscar's guides are CC BY-NC 4.0: the guides themselves can't be resold, but films you make with them can.

**Will it imitate real people or brands?**
The house rules tell the agent not to: no real person's likeness or voice without consent, and no fake testimonials, logos or claims. The examples use made-up brands.

---

## Contributing

New skills, provider adapters, templates, styles, components and engines are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md), follow the [Code of Conduct](CODE_OF_CONDUCT.md), and report security issues privately ([SECURITY.md](SECURITY.md)). Run `node scripts/validate.ts --repo` before opening a pull request.

## License and credits

The setup's code and our own skills are [MIT](LICENSE). Bundled third-party skills keep their own licences; each folder carries its LICENSE or NOTICE, and [NOTICE.md](NOTICE.md) lists them all:

- anidoodle © Alex Greenshpun (Apache-2.0)
- HyperFrames skills from heygen-com/hyperframes (Apache-2.0)
- Three.js skills © CloudAI-X (MIT)
- product-launch-motion © Abubakr Chan (MIT)
- ffmpeg-skill © kajisho5 (MIT)
- blender-mcp skill © vladmdgolam (MIT)
- higgsfield-faceless-video © Higgsfield (MIT)
- the Finn × Blender MCP kit by @finnardley, included with the author's permission and **not** under MIT
- the Questrial font by Joe Prince and Laura Meseguer (SIL OFL 1.1), used in the README pictures

Remotion, MiniMax H3 and stickman-video-director (© Stickman Video Director contributors, MIT) are installed from their own repositories and are not redistributed here. The style sheets above use its preview pictures under that MIT licence.

Lemo-Opuscar by Lemomo (LemoLab) is installed from its own [lemolab marketplace](https://github.com/lemomo-ai/lemo-opuscar) and is not redistributed here. Its code is MIT, its demo films and posters CC BY 4.0, and its guides and style prompts [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/). Films you make with it are yours, commercial ones included; selling its guides or building them into a commercial product needs a licence from LemoLab (see its [LICENSE](https://github.com/lemomo-ai/lemo-opuscar/blob/main/LICENSE)). The style sheets above use 93 of its posters under CC BY 4.0, resized, cropped and arranged. Memphis Diorama is by EianLu and Crayon World 3D by 2nd1st, both in Lemo-Opuscar.

Thanks to [anidoodle](https://github.com/alexgreensh/anidoodle), whose layout inspired this repository's.
