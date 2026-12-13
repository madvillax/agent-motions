# agent-motions: instructions for agents

This repo is a setup for making AI-generated content. You make it here: videos and animation (2D, 3D, product and launch films, marketing, explainers, documentaries, as shorts 9:16 and longform 16:9), and the stills, voice-overs, music and captions that go with them or stand alone.

## Start every project here

1. Read the **video-director** skill: `.agents/skills/video-director/SKILL.md`. It picks the workflow, template, style and engine, and names the 2-4 skills each stage needs. Do not load every skill.
2. Start the project with a workflow: `node workflows/<shorts|longform|product-launch|animated-story|marketing>.ts <name>`. It creates `projects/<date>-<name>/` and prints the stage plan.
3. Work the stages in order: brief → script → storyboard (validate) → assets → music → build → captions → test stills → render → QA.

## Where things are

| Need | Look in |
|---|---|
| Skills (all 42) | `.agents/skills/<name>/SKILL.md` (links into `plugins/<plugin>/skills/`) |
| Engine setup, preview and render | `engines/<name>/README.md`, `scripts/lib/engines.ts` |
| Headless Blender (Baku) | `engines/baku/README.md`; `ba guide`; the `baku` skill ships with ba, not in this repo |
| Project defaults per video type | `templates/<name>/` |
| A look (palette, type, motion, sound, prompt fragment) | `styles/<name>.md` |
| A style by number ("style 81"): all 157 animation styles | `node scripts/style.ts <n>`, `styles/CATALOG.md`, `docs/images/styles-all.jpg` |
| Reusable motion pieces | `components/<category>/`; search the HyperFrames registry first |
| AI generation (image, video, voice, music, transcription) | `providers/README.md` |
| Shared fonts, music, SFX, models, brand kits | `assets/` (licenses in `assets/LICENSES.md`) |
| Formats and safe zones | `.agents/skills/video-director/references/formats.md` |

## Commands

```bash
bash tools/doctor.sh                               # what this machine can render; run before 3D work
node scripts/create-project.ts <name> --template <t> [--style name|number] [--engine e] [--duration n]
node scripts/validate.ts <project>                 # after every storyboard change
node scripts/check-script.ts <project|file.md>     # script and copy: length, hook, CTA, claims, platform limits
node scripts/style.ts <number|name>                # what a numbered style is and how to build it (--list for all)
node scripts/generate-assets.ts <project>          # run storyboard generate jobs
node scripts/preview.ts <project>
node scripts/render.ts <project> [--quality draft|looks|delivery]
bash tools/export.sh <short|feed|square|long|long4k|cinema> in.mp4
node scripts/validate.ts --repo                    # after changing plugins, skills, templates
```

## Rules

- **Projects go in `projects/`**, renders in `output/`. Never build inside `plugins/`, `engines/` or `templates/`.
- **Don't edit vendored skills** (any skill with a `repo` in `skills-lock.json`); sync overwrites them. House rules go in `motion-studio` skills or here.
- **Look before showing.** Render stills, open them, fix, then render the full piece. Run the quality-control checklist before handing over.
- **Deterministic renders.** Every frame is a function of time; seeded randomness only.
- **Check 3D capability first** (`tools/doctor.sh`). Photoreal 3D: Baku (`ba`, headless Blender, engine `baku`) if installed; else Blender MCP if the app and add-on are connected; else Three.js. Say which route you took.
- **Rights.** Log every asset's source and license (`assets/LICENSES.md`, `generated-assets/manifest.json`). No real people's likeness or voice without consent; no fake testimonials, logos or claims.
- **Secrets.** API keys live in `.env` only. Never print them, commit them, or put them in project files.
- Report every delivery with its path, duration, resolution, fps and loudness, and what you could not check.
