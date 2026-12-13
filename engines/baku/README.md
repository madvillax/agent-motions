# Baku engine

Photoreal 3D through [Baku](https://github.com/anomalyco/baku): Blender 5.3 kept running without a window, one copy per named session, driven by the `ba` CLI or its MCP server. Unlike the [blender](../blender/) engine, it needs no Blender app open and no add-on, and every render returns preview images the agent can look at. This makes it the first choice for 3D an agent builds alone.

**Skills:** `baku` (installed with ba: the loop, scripting, renders), `motion-studio:3d-animation`, `motion-studio:cinematography`. The shot recipes in `blender-3d:finn-x-blender-mcp` still apply: translate their Python to Baku's JavaScript (`ba guide`, section "bpy to JS").

## Set up once

1. `curl -fsSL https://anoma.ly/release/baku/cli/stable/install | sh`
2. Add the skill: `cp -R ~/.local/share/baku/current/skills/baku ~/.claude/skills/` (other agents: their own skills folder). Copy it again after updating ba.
3. Optional, for MCP: `claude mcp add --scope local baku -- ba mcp --session <project>`. The CLI alone is enough.
4. `tools/doctor.sh` shows `ba` and the baku skill as ✓. `ba --session setup session.ping`, then `ba --session setup session.shutdown`.

## Per project

```bash
cp -R engines/baku/starter/. projects/<project>/src/
cd projects/<project>/src
ba --session <project> script.run --path "$PWD/setup_scene.js" --root "$PWD" \
   --params "{\"save\":\"$PWD/scene.blend\",\"width\":1920,\"height\":1080,\"fps\":30}"
# build the shot in the live <project> session, one script per round, session.save to src/scene.blend
node scripts/preview.ts projects/<project>          # 12-frame contact sheet -> src/preview.png
node scripts/render.ts projects/<project> --quality draft
ba --session <project> session.shutdown            # when done: an idle session holds GPU memory
```

Pass absolute paths to `ba`. `src/scene.blend` is the source of truth: open it once and keep editing the live session. Reopening it throws away what is in memory.

| File | Does |
|---|---|
| `setup_scene.js` | Clean studio scene: Cycles, AgX, camera 50 mm f/2.8, key/fill/rim area lights, shadow-catcher floor, dark world, 5 s. The JS twin of `engines/blender/starter/setup_scene.py`. |
| `preview.js` | `preview.ts` runs it in a `<project>-preview` session: 12 frames sampled across the shot, rendered with the scene's engine at 16 samples (a few seconds). |
| `render.js` + `render.sh` | `render.ts` runs `render.sh <master.mp4> <w> <h> <fps> <samples>`. In a `<project>-render` session it opens the saved `scene.blend`, sets resolution, fps, AgX and motion blur, renders only the frames missing from `output/<slug>/master_frames/` (a stopped render resumes), shuts the session down, and encodes the master with ffmpeg at CRF 16. |

Preview and render use their own sessions, so they render what is saved on disk and never replace the scene an agent is editing in `<project>`.

**Samples by quality:** draft 16, looks 64, delivery 256 (Cycles).

**GPU or CPU:** `render.sh` keeps the scene's own Cycles device (Blender defaults to CPU). Set `BAKU_DEVICE=GPU` or `CPU` to override. A GPU is not always faster: on a base M4 (10 CPU, 8 GPU cores) a 1080p frame took about 19 s on the CPU and about 34 s on Metal, and the first Metal render also spends minutes compiling GPU code. Time a few frames of each before a long render.
