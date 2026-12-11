// Render a project's master with its engine, then mix, caption and export every deliverable.
//   node scripts/render.ts <project> [--quality draft|looks|delivery] [--skip-engine] [--only short,long] [--reframe fit|crop]
// Steps:  engine render -> output/<slug>/master.mp4
//         audio mix (project.audio.music / vo)      -> master.mixed.mp4      (music skill mix.py)
//         captions (project.captions.burn)           -> master.captioned.mp4  (captions skill)
//         tools/export.sh per deliverable            -> output/<slug>/<slug>.<format>.mp4
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, args, projectDir, readJson } from "./lib/project.ts";
import type { Project } from "./lib/project.ts";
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

    const only = a.only ? String(a.only).split(",") : p.deliverables;
    for (const fmt of only) {
      const dest = join(out, `${p.slug}.${fmt}.mp4`);
      run("bash", [join(ROOT, "tools/export.sh"), fmt, current, dest, a.reframe === "crop" ? "--crop" : "--fit"]);
    }
    console.log(`\n✓ ${only.length} deliverable(s) in ${out}`);
  } catch (e) {
    console.error(`✗ ${(e as Error).message}`);
    process.exit(1);
  }
}
