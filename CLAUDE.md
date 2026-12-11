@AGENTS.md

## Claude Code specifics

- Opening this repo offers the `agent-motions` marketplace and enables its plugins (`.claude/settings.json`); accept the workspace trust prompt once. Skills then appear namespaced: `motion-studio:video-director`, `hyperframes:hyperframes`, `captions:captions`, `music:music`, `blender-3d:finn-x-blender-mcp`, and so on. Prefer these over any globally installed copies, so the pinned versions are used.
- `/motion-studio:new-video <brief>` starts a video through the director.
- `remotion` and `minimax-h3` are installed from their upstream repositories (not bundled). `minimax-h3` is off by default because it is about 90 MB; enable it with `/plugin` if you need H3.
- The `blender-3d` plugin starts the `blender` MCP server (`uvx blender-mcp`). Its tools work only while Blender is open with the BlenderMCP add-on connected on port 9876.
- To use the studio from another project: `claude plugin marketplace add madvillax/agent-motions`, then `claude plugin install <plugin>@agent-motions`.
