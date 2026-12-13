@AGENTS.md

## Claude Code specifics

- Opening this repo offers the `agent-motions` marketplace and enables its plugins (`.claude/settings.json`); accept the workspace trust prompt once. Skills then appear namespaced: `motion-studio:video-director`, `hyperframes:hyperframes`, `captions:captions`, `music:music`, `blender-3d:finn-x-blender-mcp`, and so on. Prefer these over any globally installed copies, so the pinned versions are used.
- `/motion-studio:new-video <brief>` starts a video through the director.
- `remotion`, `minimax-h3` and `stickman` are installed from their upstream repositories (not bundled). `lemo-opuscar` (99 code-made film styles) comes from its own `lemolab` marketplace, registered in `.claude/settings.json`; it is off by default, enable it with `/plugin`. Its guides are CC BY-NC 4.0: films you make with it are yours, commercial ones included, but the guides themselves may not be resold or built into a commercial product without LemoLab's licence. `minimax-h3` (about 90 MB) and `stickman` (about 950 MB) are off by default; enable them with `/plugin` when you need H3 or stickman videos. Other agents install stickman with `npx skills add kaomei/stickman-video-director --skill directing-stickman-videos`.
- The `blender-3d` plugin starts the `blender` MCP server (`uvx blender-mcp`). Its tools work only while Blender is open with the BlenderMCP add-on connected on port 9876.
- Baku (headless Blender, `ba`) needs no open Blender. Its skill comes with the ba install (`~/.local/share/baku/current/skills/baku`, copied to `~/.claude/skills/baku`); its MCP server is optional and per machine: `claude mcp add --scope local baku -- ba mcp --session <project>`. The `ba` CLI works without it. See `engines/baku/README.md`.
- To use the setup from another project: `claude plugin marketplace add madvillax/agent-motions`, then `claude plugin install <plugin>@agent-motions`.
