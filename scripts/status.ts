// Where every project stands, read from its files, so work can resume in a new session.
//   node scripts/status.ts              # one line per project, newest first
//   node scripts/status.ts <project>    # stage by stage, and what to do next
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, join } from "node:path";
import { isAnimatic } from "./animatic.ts";
import { fillTemplate } from "./create-project.ts";
import { ROOT, args, projectDir, readJson } from "./lib/project.ts";
import type { QcFile } from "./qc.ts";
import type { Project, Storyboard } from "./lib/project.ts";

export interface Step { name: string; done: boolean; detail: string; next: string }

/** Every stage's state comes from files on disk; nothing has to be kept up to date by hand. */
export function steps(dir: string): Step[] {
  const p = readJson<Project>(join(dir, "project.json"));
  if (!p.template || !p.engine || !p.slug) throw new Error("project.json needs template, engine and slug");
  const rel = dir.replace(ROOT + "/", "");
  const written = (f: string) => {
    const file = join(dir, f), tpl = join(ROOT, "templates", p.template, f);
    if (!existsSync(file)) return false;
    if (!existsSync(tpl)) return true;
    // the {{date}} and {{style}} lines differ per project, so compare the rest
    const lines = (s: string) => s.split("\n").filter((l) => !/created|project created from template|engine/.test(l)).join("\n").trim();
    return lines(readFileSync(file, "utf8")) !== lines(fillTemplate(readFileSync(tpl, "utf8"), p, p.style ?? ""));
  };
  const sb = existsSync(join(dir, "storyboard.json")) ? readJson<Storyboard>(join(dir, "storyboard.json")) : { scenes: [] };
  const jobs = sb.scenes.flatMap((s) => s.generate ?? []);
  const made = jobs.filter((g) => existsSync(join(dir, g.out))).length;
  const src = join(dir, p.src ?? "src");
  const files = existsSync(src) ? readdirSync(src).filter((f) => !f.startsWith(".")) : [];
  const starter = join(ROOT, "engines", p.engine, "starter");
  const untouched = existsSync(starter) && files.length > 0 && files.every((f) => existsSync(join(starter, f)) && readFileSync(join(src, f)).equals(readFileSync(join(starter, f))));
  const animatic = isAnimatic(dir, p.src);
  const out = join(ROOT, "output", p.slug);
  const renders = existsSync(out) ? readdirSync(out).filter((f) => f.endsWith(".mp4") && !/^master(\.mixed|\.captioned)?\.mp4$/.test(f)) : [];
  const qcFile = join(out, "qc.json");
  const qc = existsSync(qcFile) ? readJson<QcFile>(qcFile) : null;
  const stale = qc !== null && renders.some((f) => statSync(join(out, f)).mtimeMs > statSync(qcFile).mtimeMs);
  const unchecked = (p.deliverables ?? []).filter((f) => !qc?.results?.some((r) => r.file.endsWith(`.${f}.mp4`)));
  const tplBoard = join(ROOT, "templates", p.template, "storyboard.json");
  const shape = (b: Storyboard | { scenes: Storyboard["scenes"] }) => JSON.stringify(b.scenes.map((s) => [s.id, s.description, s.text ?? [], s.generate ?? [], s.assets ?? []]));
  const planned = sb.scenes.length > 0 && (!existsSync(tplBoard) || shape(sb) !== shape(readJson<Storyboard>(tplBoard)));

  const list: Step[] = [
    { name: "brief", done: written("brief.md"), detail: "brief.md", next: "fill in brief.md" },
    { name: "script", done: written("script.md"), detail: "script.md", next: `write script.md, then node scripts/check-script.ts ${rel}` },
    { name: "storyboard", done: planned, detail: `${sb.scenes.length} scenes`, next: `plan storyboard.json, then node scripts/validate.ts ${rel}` },
    { name: "assets", done: planned && made === jobs.length, detail: jobs.length ? `${made}/${jobs.length} made` : "no generate jobs", next: `node scripts/generate-assets.ts ${rel}` },
    { name: "build", done: files.length > 0 && !animatic && !untouched, detail: animatic ? "still the animatic" : untouched ? "still the starter" : files.length ? `${files.length} files in src/` : "src/ is empty", next: `build in src/, then node scripts/preview.ts ${rel}` },
  ];
  if (p.captions?.burn) list.push({ name: "captions", done: existsSync(join(dir, "generated-assets/words.pages.json")), detail: "words.pages.json", next: "make caption pages with the captions skill" });
  list.push(
    { name: "render", done: renders.length > 0, detail: renders.length ? `${renders.length} in output/${p.slug}/` : "nothing rendered", next: `node scripts/render.ts ${rel} --quality delivery` },
    { name: "qc", done: qc !== null && !stale && qc.errors === 0 && !unchecked.length, detail: !qc ? "not run" : stale ? "older than the render" : qc.errors ? `${qc.errors} error(s)` : unchecked.length ? `not checked: ${unchecked.join(", ")}` : "passed", next: `node scripts/qc.ts ${rel}` },
  );
  return list;
}

/** The first unfinished stage. Once a real build is rendered, earlier gaps were a choice, so only QC is left. */
export function nextStep(list: Step[]): Step | undefined {
  const done = (name: string) => list.some((s) => s.name === name && s.done);
  const rendered = done("build") && done("render");
  return list.find((s) => !s.done && (!rendered || s.name === "qc"));
}

if (import.meta.main) {
  const a = args();
  if (a._[0]) {
    const dir = projectDir(a._[0]);
    const list = steps(dir);
    console.log(readJson<Project>(join(dir, "project.json")).title);
    for (const s of list) console.log(`  ${s.done ? "✓" : "·"} ${s.name.padEnd(11)} ${s.detail}`);
    const next = nextStep(list);
    console.log(next ? `next: ${next.next}` : "done");
  } else {
    const all = readdirSync(join(ROOT, "projects")).filter((d) => existsSync(join(ROOT, "projects", d, "project.json"))).sort().reverse();
    if (!all.length) console.log("no projects yet: node scripts/create-project.ts <name> --template youtube-shorts");
    for (const d of all) {
      let list: Step[];
      try { list = steps(join(ROOT, "projects", d)); }
      catch (e) { console.log(`${basename(d).padEnd(40)} ✗ ${(e as Error).message}`); continue; } // one bad file must not hide the rest
      const next = nextStep(list);
      console.log(`${basename(d).padEnd(40)} ${list.filter((s) => s.done).length}/${list.length}  ${next ? `next: ${next.name} (${next.detail})` : "done"}`);
    }
  }
}
