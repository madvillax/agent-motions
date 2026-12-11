# Contributing to agent-motions

Thanks for helping build an open setup for making AI-generated content with agents. Contributions of every size are welcome: a fixed typo, a new style guide, a provider adapter, a template, a component, or a whole engine.

## Set up

```bash
git clone https://github.com/madvillax/agent-motions.git
cd agent-motions
bash tools/doctor.sh          # shows what your machine can render
node scripts/validate.ts --repo
```

Requirements: Node 22.18+ (runs the `.ts` scripts directly, no build step), Python 3.10+, [uv](https://docs.astral.sh/uv/), FFmpeg 6.1+. Blender, Manim and API keys are optional.

## What goes where

| You are adding | Put it in | Notes |
|---|---|---|
| A skill we author | `plugins/<plugin>/skills/<name>/SKILL.md` | frontmatter `name` = folder name; description says *when* to use it. Add a symlink in `.agents/skills/` and a `source: local` row in `skills-lock.json`. |
| A third-party skill | `skills-lock.json` entry, then `python3 -I tools/sync-skills.py --only <plugin>` | Only if its license allows redistribution. Otherwise add it to `upstream_plugins` and the marketplace as a `github` source. Run `python3 -I tools/gen-notice.py`. |
| A provider adapter | `providers/<kind-folder>/<id>.ts` | Copy `providers/_template.ts.example`. Keys come from `.env`; add names to `.env.example`. Return the output's license terms. |
| A template | `templates/<name>/` | `template.json`, `brief.md`, `script.md`, `storyboard.json`; scenes must add up to `duration`. |
| A style | `styles/<name>.md` | Palette, type, motion, camera, sound, engines, prompt fragment, avoid list. |
| A component | `components/<category>/<name>/` | Deterministic (pure function of time), README with a still. Prefer upstreaming to the HyperFrames registry. |
| An engine | `engines/<name>/` + `scripts/lib/engines.ts` | README, starter, preview and render commands. |

## Rules

- **Don't edit vendored skills.** Folders whose skill has a `repo` in `skills-lock.json` are overwritten by sync. Fix upstream, or put house rules in `motion-studio`.
- **Deterministic rendering.** No wall-clock time or unseeded randomness in anything that renders.
- **Licenses.** No assets, fonts, music or skills without a license that allows redistribution. Never commit API keys, `.env`, or renders.
- **Real examples.** Example projects use made-up brands (like Northwind), never real companies' logos or claims.
- **Plain language** in skills and docs: short sentences, concrete numbers, tables over prose.

## Before you open a pull request

```bash
node scripts/validate.ts --repo          # marketplace, plugins, skills, mirrors, templates, projects
node scripts/check-script.ts plugins/motion-studio/skills/script-writing/examples   # if you touched the checker or the examples
node scripts/check-script.ts plugins/motion-studio/skills/content-writing/examples
bash -n tools/*.sh
python3 -m py_compile plugins/*/skills/*/scripts/*.py tools/*.py
```

If you have the Claude Code CLI: `claude plugin validate . --strict`.

Describe what you changed, how you tested it (a render, a still, command output), and any license implications.
