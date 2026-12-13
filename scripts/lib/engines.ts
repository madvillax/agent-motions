// How each engine previews and renders a project's src/ folder.
// Renders write the master to output/<project>/master.mp4; render.ts then exports deliverables.
import { existsSync, readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { FORMATS } from "./project.ts";
import type { Engine, Project } from "./project.ts";

export interface Command { cmd: string; args: string[]; cwd: string; note?: string }

function blenderBin(): string {
  const mac = "/Applications/Blender.app/Contents/MacOS/Blender";
  return existsSync(mac) ? mac : "blender";
}

// Baku session names: the project folder, plus a suffix so preview and render runs open their own
// copy of scene.blend and never replace the scene an agent is editing in "<project>".
function bakuSession(src: string, suffix: string): string {
  return `${basename(dirname(src))}-${suffix}`;
}

// Cycles samples per render.ts quality.
const BAKU_SAMPLES: Record<string, number> = { draft: 16, looks: 64, delivery: 256 };

function firstFile(dir: string, ext: string): string | undefined {
  return existsSync(dir) ? readdirSync(dir).find((f) => f.endsWith(ext)) : undefined;
}

export function previewCommand(engine: Engine, src: string): Command {
  switch (engine) {
    case "hyperframes":
    case "threejs":
      return { cmd: "npx", args: ["hyperframes", "preview"], cwd: src };
    case "remotion":
      return { cmd: "npx", args: ["remotion", "studio"], cwd: src };
    case "manim":
      return { cmd: "manim", args: ["-pql", firstFile(src, ".py") ?? "scene.py"], cwd: src };
    case "blender":
      return { cmd: blenderBin(), args: [firstFile(src, ".blend") ?? ""], cwd: src, note: "opens Blender; use the Blender MCP tools from your agent" };
    case "baku": {
      const params = JSON.stringify({ blend: join(src, "scene.blend"), out: join(src, "preview.png") });
      return { cmd: "ba", args: ["--session", bakuSession(src, "preview"), "script.run", "--path", join(src, "preview.js"), "--root", src, "--params", params], cwd: src, note: "renders a 12-frame contact sheet to src/preview.png; open it to look" };
    }
    case "anidoodle":
      return { cmd: "npm", args: ["run", "preview"], cwd: src, note: "anidoodle scaffold (see anidoodle skill)" };
    default:
      return { cmd: "open", args: [src], cwd: src, note: `no preview for "${engine}"; opening the folder` };
  }
}

export function renderCommand(p: Project, src: string, master: string, quality: string): Command {
  const f = FORMATS[p.master];
  switch (p.engine) {
    case "hyperframes":
    case "threejs":
      return { cmd: "npx", args: ["hyperframes", "render", "--quality", quality, "--fps", String(f.fps), "-o", master], cwd: src };
    case "remotion": {
      const entry = existsSync(join(src, "src/index.ts")) ? "src/index.ts" : "src/index.tsx";
      return { cmd: "npx", args: ["remotion", "render", entry, p.slug, master], cwd: src, note: `composition id must be "${p.slug}"` };
    }
    case "manim":
      return { cmd: "manim", args: [quality === "draft" ? "-ql" : "-qk", "--fps", String(f.fps), "-r", `${f.width},${f.height}`, "-o", master, firstFile(src, ".py") ?? "scene.py"], cwd: src };
    case "blender":
      return { cmd: blenderBin(), args: ["-b", firstFile(src, ".blend") ?? "scene.blend", "-P", join(src, "render.py"), "--", master, String(f.width), String(f.height), String(f.fps)], cwd: src };
    case "baku":
      return { cmd: "bash", args: [join(src, "render.sh"), master, String(f.width), String(f.height), String(f.fps), String(BAKU_SAMPLES[quality] ?? 64)], cwd: src, note: `Baku session "${bakuSession(src, "render")}"; frames resume from ${master.replace(/\.mp4$/, "")}_frames/` };
    case "anidoodle":
      return { cmd: "npm", args: ["run", "render", "--", "--out", master], cwd: src, note: "see anidoodle skill for its render tools" };
    default:
      return { cmd: "false", args: [], cwd: src, note: `engine "${p.engine}" has no render step; put the cut at ${master}` };
  }
}
