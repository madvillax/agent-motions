@AGENTS.md

## Claude Code specifics

- Opening this repo offers the `agent-motions` marketplace and enables its plugins (`.claude/settings.json`); accept the workspace trust prompt once. Skills are then namespaced: `motion-studio:video-director`, `hyperframes:hyperframes`, `captions:captions`, `music:music` and so on. Prefer these over globally installed copies, so the pinned versions are used.
- `/motion-studio:new-video <brief>` starts a video; without a brief it continues an earlier project.
- `anidoodle`, `remotion`, `minimax-h3` and `stickman` install from their own repositories. `lemo-opuscar` comes from its own `lemolab` marketplace; its guides are CC BY-NC 4.0, so films made with it are fine and reselling the guides is not. `minimax-h3` (~90 MB), `stickman` (~950 MB) and `lemo-opuscar` are off by default; enable them with `/plugin`.
- Other agents install the two that styles 7-58 need with `npx skills add alexgreensh/anidoodle` and `npx skills add kaomei/stickman-video-director --skill directing-stickman-videos`.
- The `baku` skill comes with the ba install (`~/.local/share/baku/current/skills/baku`, copied to `~/.claude/skills/baku`). Its MCP server is optional; the `ba` CLI works without it. See `engines/baku/README.md`.
