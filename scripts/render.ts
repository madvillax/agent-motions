// Render a project's master with its engine, then mix, caption and export every deliverable.
//   node scripts/render.ts <project> [--quality draft|looks|delivery] [--skip-engine] [--only short,long] [--reframe fit|crop]
// Steps:  engine render -> output/<slug>/master.mp4
//         audio mix (project.audio.music / vo)      -> master.mixed.mp4      (music skill mix.py)
//         captions (project.captions.burn)           -> master.captioned.mp4  (captions skill)
//         tools/export.sh per deliverable            -> output/<slug>/<slug>.<format>.mp4
//         qc.ts on every deliverable                 -> qc.json + a contact sheet each; exit 1 on errors
// The project is validated first, so a broken storyboard fails before a long render.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { loadProviders } from "../providers/registry.ts";
import { isAnimatic } from "./animatic.ts";
import { qcProject } from "./qc.ts";
import { refreshVoice } from "./sync-timing.ts";
import { FORMATS, ROOT, args, projectDir, readJson, validateProject } from "./lib/project.ts";
import type { FormatName, Project, Storyboard } from "./lib/project.ts";
import { renderCommand } from "./lib/engines.ts";

function run(cmd: string, a: string[], cwd = ROOT): void {
  console.log(`$ ${cmd} ${a.join(" ")}`);
  const r = spawnSync(cmd, a, { cwd, stdio: "inherit" });
  if (r.status !== 0) throw new Error(`${cmd} exited ${r.status}`);
}

if (import.meta.main) {
  const a = args();
  const dir = projectDir(a._[0]);
  const p = readJson<Project>(join(dir, "project.json"));
  const out = join(ROOT, "output", p.slug);
  mkdirSync(out, { recursive: true });
  let current = join(out, "master.mp4");

  try {
    const problems = validateProject(dir, [...(await loadProviders()).keys()]);
    if (problems.length) throw new Error(`fix the project first:\n  ${problems.join("\n  ")}`);
    const only = (a.only ? String(a.only).split(",") : p.deliverables) as FormatName[];
    for (const f of only) if (!(f in FORMATS)) throw new Error(`--only: "${f}" is not a format (${Object.keys(FORMATS).join(", ")})`);
    if (p.engine === "hyperframes" && isAnimatic(dir, p.src)) console.log("! src/ is still the generated animatic, not a finished build");

    refreshVoice(dir, p, readJson<Storyboard>(join(dir, "storyboard.json")).scenes);
    for (const f of [p.audio?.music, p.audio?.vo]) if (f && !existsSync(join(dir, f))) throw new Error(`${f} is missing; make it before rendering (node scripts/generate-assets.ts ${a._[0]})`);

    if (!a["skip-engine"]) {
      const c = renderCommand(p, join(dir, p.src ?? "src"), current, String(a.quality ?? "looks"));
      if (c.note) console.log(c.note);
      run(c.cmd, c.args, c.cwd);
    }
    if (!existsSync(current)) throw new Error(`no master at ${current}`);

    if (p.audio?.music || p.audio?.vo) {
      const mixed = join(out, "master.mixed.mp4");
      const m = ["--video", current, "-o", mixed, "--lufs", String(p.audio.lufs ?? -14)];
      if (p.audio.music) m.push("--music", join(dir, p.audio.music));
      if (p.audio.vo) m.push("--vo", join(dir, p.audio.vo));
      run("python3", [join(ROOT, "plugins/music/skills/music/scripts/mix.py"), ...m]);
      current = mixed;
    }

    if (p.captions?.burn) {
      const pages = join(dir, "generated-assets/words.pages.json");
      if (!existsSync(pages)) {
        console.log("captions: no generated-assets/words.pages.json yet - run the whisper-local job and captions.py first; skipping burn");
      } else {
        const captioned = join(out, "master.captioned.mp4");
        run("uv", ["run", "-q", join(ROOT, "plugins/captions/skills/captions/scripts/burn.py"), current, pages, "-o", captioned, "--style", p.captions.style]);
        current = captioned;
      }
    }

    for (const fmt of only) {
      const dest = join(out, `${p.slug}.${fmt}.mp4`);
      run("bash", [join(ROOT, "tools/export.sh"), fmt, current, dest, a.reframe === "crop" ? "--crop" : "--fit", `--lufs=${p.audio?.lufs ?? -14}`]);
    }
    console.log("");
    const errors = qcProject(dir, only);
    if (errors) throw new Error(`qc found ${errors} error(s); the files are in ${out}`);
    console.log(`\n✓ ${only.length} deliverable(s) in ${out}`);
  } catch (e) {
    console.error(`✗ ${(e as Error).message}`);
    process.exit(1);
  }
}
