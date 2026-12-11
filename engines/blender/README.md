# Blender engine

Photoreal 3D, driven by an agent through Blender MCP and rendered headless.

**Skills:** `blender-3d:finn-x-blender-mcp` (shot library + method), `blender-3d:blender-mcp` (MCP tools, export gotchas), `motion-studio:3d-animation`, `motion-studio:cinematography`.

## Set up once

1. Install Blender (`brew install --cask blender`).
2. Install the [blender-mcp](https://github.com/ahujasid/blender-mcp) add-on (`addon.py`) → N-panel → BlenderMCP → Connect. The `blender-3d` plugin starts the MCP server (`uvx blender-mcp`).
3. `tools/doctor.sh` shows Blender and the add-on as ✓.

## Per project

```bash
cp -R engines/blender/starter/. projects/<project>/src/
# build the scene with the agent over MCP, save as src/scene.blend
node scripts/render.ts projects/<project> --quality draft
```

`render.ts` runs `blender -b src/scene.blend -P src/render.py -- <master.mp4> <w> <h> <fps>`. `render.py` sets resolution, fps, colour management (AgX), sample count by quality, motion blur, and writes a PNG sequence that it encodes to the master with ffmpeg, so a crashed render resumes where it stopped.

`setup_scene.py` gives a clean starting scene: camera with a 50 mm lens, three-point lighting, a shadow-catcher floor and a world colour. Run it over MCP (`execute_python`) or `blender -b -P setup_scene.py`.
