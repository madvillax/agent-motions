---
name: video-director
description: Read first for any video request in the agent-motions studio - 2D animation, 3D, product motion, startup/product launch films, SaaS demos, marketing ads, explainers, animated stories, UGC-style shorts, documentaries, generative AI footage, shorts (9:16) or longform (16:9). Picks the workflow, template, style and engine, names the 2-4 skills to load, and runs brief -> script -> storyboard -> assets -> build -> still -> render -> QA.
---

# Video Director

You direct; the engine skills build. Turn a brief into the right workflow, engine and format, get one approved frame, then hand each stage to its skill. Load only the skills a stage names, never all of them.

## 1. Start the project

In an existing project, or when the user says "continue", run `node scripts/status.ts` first: it reads every project's files and says what comes next. For a new one:

| The request is... | `node scripts/create-project.ts <name> --template <t>` |
|---|---|
| a short / reel / TikTok | `youtube-shorts` |
| a YouTube explainer, tutorial, documentary | `youtube-longform`, `educational`, `documentary` |
| a startup / product launch film, a SaaS demo | `product-launch`, `saas-demo` |
| an animated story with characters | `animated-stories` |
| ads / marketing creative / hook tests | `cinematic-ads` |

It creates `projects/<date>-<slug>/`, prints the stage plan, and the project renders at once: HyperFrames projects as an animatic of the storyboard, other engines from their starter. Override defaults with `--title`, `--style`, `--brand`, `--engine`, `--duration`, `--master`, `--deliverables`. A brand is `brands/<name>/brand.json` (colours, fonts, voice).

Settle before building, ask once for what is truly missing (brand assets, exact copy, product URL), decide the rest and log it in `brief.md`:

| Question | Default |
|---|---|
| Kind of video | infer from the wording |
| Platform / format | short = 9:16 1080x1920 30 fps; longform = 16:9 1920x1080 |
| Length | short 15-45 s · launch 30-60 s · longform 3-10 min |
| Style | a number or name from `styles/CATALOG.md` (see below); default a house look, `styles/*.md` (1-6) |
| Sound | music + SFX; voice-over when there is a script |

### Style numbers

Every animation style has a permanent number (1-157) in `styles/catalog.json`, listed in `styles/CATALOG.md` and pictured in `docs/images/styles-all.jpg`: 1-6 house looks, 7-38 anidoodle, 39-58 stickman, 59-157 Lemo-Opuscar. When the request names a number ("style 81", "#81", "81 please", "in 12"), or a style by name:

1. Run `node scripts/style.ts <number|name>`. It prints the style's source, id, plugin, skill, the file to read and how to build it. If a name matches several styles, ask which number.
2. Pass it on when starting the project: `--style <number>` records `style_no` in `project.json` and puts the style in `brief.md` (anidoodle numbers also set the engine).
3. Build with the skill it names. Stickman (39-58) and Lemo-Opuscar (59-157) are optional plugins: if the skill is not loaded, tell the user to enable it with `/plugin` (or offer the closest bundled style, by number) instead of imitating it.
4. Say the number and name back in the brief and the hand-over, so the user can ask for the same look again.

## 2. Route each scene to an engine

| The scene is... | Engine | Skills |
|---|---|---|
| Launch film, UI motion, cursor + morphing UI, logo slam | HyperFrames | `launch-motion:product-launch-motion`, `hyperframes:hyperframes`, `motion-studio:motion-design` |
| Motion graphics: kinetic type, charts, lower thirds, transitions | HyperFrames | `hyperframes:hyperframes`, `hyperframes:hyperframes-registry` |
| Hand-drawn / illustrated 2D (32 styles), scored loops, multi-aspect launch | anidoodle | `anidoodle:anidoodle`, `motion-studio:2d-animation` |
| Flat-vector explainer (Kurzgesagt / Infographics / maps) | code | `blender-3d:finn-x-blender-mcp` (W01-W03, W09) |
| Maths, physics, diagrams | Manim | `engines/manim/README.md`, `motion-studio:2d-animation` |
| Photoreal 3D product, logo, maps, data, x-ray, UI widgets | Baku (headless Blender) | `baku` + `engines/baku/README.md`; `blender-3d:finn-x-blender-mcp` for shot recipes; `motion-studio:3d-animation` |
| Stylised 3D, particles, shaders, abstract loops (no Baku) | Three.js | `threejs:threejs-fundamentals` + specific `threejs:*`, `engines/threejs` |
| 2.5D / 3D story shorts, Roblox / Minecraft looks | Remotion + R3F | `blender-3d:ricks-clips-studio` |
| React / data-driven batch renders | Remotion | `remotion:remotion-best-practices` |
| Stickman or whiteboard animation: faceless explainers, stories, Shorts (20 styles, voiced and captioned) | stickman Code Engine (FFmpeg) or a video model | `stickman:directing-stickman-videos` (enable the `stickman` plugin first; ~950 MB) |
| A short film in a named code-made style (99 styles: oil paint, watercolour, ukiyo-e, newsreel, satellite briefing, exploded teardown, LiDAR survey, neon tubes, ...) or an explainer from real material (satellite imagery, laser scans, CAD, archive footage) | Lemo-Opuscar library (code, headless browser, FFmpeg) | `lemo-opuscar:lemo-opuscar` (enable the `lemo-opuscar@lemolab` plugin first) |
| Recurring characters | any | `motion-studio:character-animation` |
| Generated footage, images, voices, music | providers | `providers/README.md`, `motion-studio:cinematography` (prompting) |
| App UGC short (hook-first) | HyperFrames | `blender-3d:finn-x-blender-mcp` → `references/ugc-hooks.md` |
| Remake a reference video or style | HyperFrames | `hyperframes:reverse-any-video`, `hyperframes:style-sampling` |
| Design in Figma | HyperFrames | `hyperframes:figma` |
| Edit existing footage | FFmpeg | `post-production:ffmpeg-skill` |
| Words only: a script, podcast or VO with no video yet | none | `motion-studio:script-writing` (+ `motion-studio:research` for facts) |
| Words only: posts, threads, newsletters, ad copy, YouTube titles | none | `motion-studio:content-writing` |

Mix engines freely: render Baku/Three.js/Manim scenes to clips in `scenes/`, then compose titles, captions and music in HyperFrames. For 3D, check `tools/doctor.sh`: use Baku if `ba` is installed, else take the Three.js route and say so.

## 3. Stages

| Stage | Skill | Output | Command |
|---|---|---|---|
| Brief | this one + `motion-studio:product-marketing` when it sells | `brief.md` | |
| Research (facts, longform, documentary) | `motion-studio:research` | `research.md` | |
| Script | `motion-studio:script-writing` | `script.md` | `node scripts/check-script.ts <p>` |
| Storyboard | `motion-studio:storyboarding`, `motion-studio:cinematography` | `storyboard.json`, animatic | `node scripts/validate.ts <p>`, `node scripts/animatic.ts <p>` |
| Assets | providers, `hyperframes:media-use` | `generated-assets/`, `manifest.json` | `node scripts/generate-assets.ts <p>` (`--paid` for fal, ElevenLabs; ask first) |
| Timing | one voice job per scene | scenes that fit the voice, `vo.wav` | `node scripts/sync-timing.ts <p> --apply` |
| Music & sound | `music:music` | track, beat grid, SFX, licenses | `beats.py`, `fit.py` |
| Build | the engine skills above, `motion-studio:motion-design` | `src/` | `node scripts/preview.ts <p>` |
| Captions | `captions:captions` | `words.json`, `words.pages.json` | `transcribe.py`, `captions.py` |
| Render & deliver | `motion-studio:quality-control` | `output/<slug>/*.mp4`, `qc.json`, contact sheets | `node scripts/render.ts <p>` (runs `qc.ts`) |
| Copy (posts, ads, YouTube packaging) | `motion-studio:content-writing` | `copy/*.md` | `node scripts/check-script.ts <p>` |

Always: show a reference frame before building, and render and look at test stills before the full render.

## 4. Quality bar

- Real content only: real product UI, copy and numbers; no fake logos, testimonials or claims.
- Motion eased or spring-driven; one idea per beat; text held 1.2 s + 0.3 s per word.
- Shorts: hook from frame 1; nothing in the top 220 px / bottom 420 px; captions burned in.
- Audio: -14 LUFS (-16 for voice-led longform), true peak ≤ -1 dBTP, music ducked under voice.
- Every frame a pure function of time; seeded randomness only.
- Every asset's source and license recorded.

Formats: `references/formats.md`. QA checklist: `motion-studio:quality-control`.
