// Open the engine's live preview for a project.
//   node scripts/preview.ts <project>
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { args, projectDir, readJson } from "./lib/project.ts";
import type { Project } from "./lib/project.ts";
import { previewCommand } from "./lib/engines.ts";

if (import.meta.main) {
  const dir = projectDir(args()._[0]);
  const p = readJson<Project>(join(dir, "project.json"));
  const c = previewCommand(p.engine, join(dir, p.src ?? "src"));
  if (c.note) console.log(c.note);
  console.log(`$ ${c.cmd} ${c.args.join(" ")}   (in ${c.cwd})`);
  process.exit(spawnSync(c.cmd, c.args, { cwd: c.cwd, stdio: "inherit" }).status ?? 1);
}
