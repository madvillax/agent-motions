# agent-motions: instructions for agents

A workspace for making videos: 2D, 3D, launch films, explainers, documentaries, ads and stories, as shorts (9:16) and longform (16:9), with their voice, music, captions, stills and copy.

## Start here

1. **Continuing?** Run `node scripts/status.ts`. It reads every project's files and says what comes next.
2. **New video?** Read `.agents/skills/video-director/SKILL.md`. It picks the template, style and engine, and names the 2-4 skills each stage needs. Do not load every skill.
3. `node scripts/create-project.ts <name> --template <t>` creates `projects/<date>-<name>/` and prints the stage plan. Work it in order.

## Commands

```bash
bash tools/doctor.sh                               # what this machine can render; run before 3D work
node scripts/status.ts [project]                   # where projects stand and the next step
node scripts/create-project.ts <name> --template <t> [--style name|number] [--brand b] [--engine e] [--duration n]
node scripts/check-script.ts <project|file.md>     # script and copy: length, hook, CTA, claims, platform limits
node scripts/validate.ts <project>                 # after every storyboard change
node scripts/animatic.ts <project>                 # redraw the moving storyboard (never overwrites hand-built work)
node scripts/generate-assets.ts <project>          # run the storyboard's generate jobs; paid ones need --paid
node scripts/sync-timing.ts <project> [--apply]    # fit scenes to the recorded voice
node scripts/preview.ts <project>
node scripts/render.ts <project> [--quality draft|looks|delivery]   # render, mix, captions, export, QC
node scripts/qc.ts <project|video.mp4>             # measure a finished video, write a contact sheet
node scripts/style.ts <number|name>                # what a numbered style is and how to build it
bash tools/export.sh <short|feed|square|long|long4k|cinema> in.mp4
node scripts/validate.ts --repo && node --test "tests/*.test.ts"    # after changing the repo itself
```

## Where things are

| Need | Look in |
|---|---|
| Skills | `.agents/skills/<name>/SKILL.md` (links into `plugins/`) |
| Engine setup | `engines/<name>/README.md` |
| Looks | `styles/<name>.md`; all 157 numbered styles in `styles/CATALOG.md` |
| Motion pieces | the HyperFrames registry (~450 blocks): `hyperframes-registry` skill |
| Voice, image, video, music, transcription models | `providers/README.md` |
| Brands | `brands/<name>/brand.json` |
| Formats and safe zones | `.agents/skills/video-director/references/formats.md` |

## Rules

- **Projects go in `projects/`**, renders in `output/`. Never build inside `plugins/`, `engines/` or `templates/`.
- **Look before showing.** Render stills and open them, then render the full piece and open its contact sheet. QC measures; it does not judge design.
- **The voice sets the timing.** One voice job per scene, then `sync-timing.ts`, then build.
- **Deterministic renders.** Every frame is a function of time; seeded randomness only.
- **3D goes to Baku** (`ba`, headless Blender) if installed, else Three.js. Say which route you took.
- **Paid models cost the user money.** Say what it will cost and get a yes before using `--paid`.
- **Rights.** Log every asset's source and licence (`assets/LICENSES.md`, `generated-assets/manifest.json`). No real people's likeness or voice without consent; no fake testimonials, logos or claims.
- **Secrets** live in `.env` only. Never print or commit them.
- **Don't edit vendored skills** (any skill with a `repo` in `skills-lock.json`); sync overwrites them.
- Report every delivery with its path, duration, resolution, fps and loudness, and what you could not check.
