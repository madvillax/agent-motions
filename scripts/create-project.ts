// Create a video project from a template.
//   node scripts/create-project.ts <name> --template product-launch [--style minimal-tech|74] [--engine hyperframes]
//        --style takes a house look by name, or any style from styles/CATALOG.md by number or name
//        [--master short] [--deliverables short,square] [--duration 30] [--title "Northwind launch"]
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ENGINES, FORMATS, ROOT, args, listStyles, listTemplates, readJson, slugify, today } from "./lib/project.ts";
import type { Engine, FormatName, Project, Storyboard } from "./lib/project.ts";
import { findStyle, loadCatalog } from "./lib/style-catalog.ts";

/** Turn --style (a house look, a catalog number or a style name) into project fields and a label for the brief. */
function resolveStyle(raw: string): { style?: string; style_no?: number; engine?: Engine; label: string } {
  if (listStyles().includes(raw)) {
    const hit = loadCatalog().styles.find((s) => s.source === "house" && s.id === raw);
    return { style: raw, ...(hit ? { style_no: hit.n } : {}), label: raw };
  }
  const hits = findStyle(raw);
  if (hits.length !== 1) {
    const list = hits.slice(0, 8).map((s) => `#${s.n} ${s.name}`).join(", ");
    throw new Error(hits.length ? `style "${raw}" matches ${hits.length} styles (${list}${hits.length > 8 ? ", ..." : ""}); give its number`
      : `no style "${raw}": use a house look (${listStyles().join(", ")}) or a number from styles/CATALOG.md`);
  }
  const s = hits[0];
  const label = `#${s.n} ${s.name} (${s.source}: ${s.id})`;
  if (s.source === "house") return { style: s.id, style_no: s.n, label };
  return { style_no: s.n, ...(s.source === "anidoodle" ? { engine: "anidoodle" as Engine } : {}), label };
}

export function createProject(name: string, opts: Record<string, string | boolean | string[]>): string {
  const template = String(opts.template ?? "youtube-shorts");
  if (!listTemplates().includes(template)) throw new Error(`unknown template "${template}". Have: ${listTemplates().join(", ")}`);
  const tdir = join(ROOT, "templates", template);
  const { $comment: _c, ...base } = readJson<Omit<Project, "title" | "slug"> & { $comment?: string }>(join(tdir, "template.json"));

  const slug = slugify(name);
  const dir = join(ROOT, "projects", `${today()}-${slug}`);
  if (existsSync(dir)) throw new Error(`exists: ${dir}`);

  const picked = opts.style ? resolveStyle(String(opts.style)) : null;
  const { style: _baseStyle, ...baseRest } = base;
  const project: Project = {
    ...(picked ? baseRest : base),
    title: String(opts.title ?? name),
    slug,
    template,
    ...(picked?.style ? { style: picked.style } : {}),
    ...(picked?.style_no ? { style_no: picked.style_no } : {}),
    ...(picked?.engine ? { engine: picked.engine } : {}),
    ...(opts.engine ? { engine: String(opts.engine) as Engine } : {}),
    ...(opts.master ? { master: String(opts.master) as FormatName } : {}),
    ...(opts.deliverables ? { deliverables: String(opts.deliverables).split(",") as FormatName[] } : {}),
    ...(opts.duration ? { duration: Number(opts.duration) } : {}),
  };
  if (!ENGINES.includes(project.engine)) throw new Error(`engine must be one of ${ENGINES.join(", ")}`);
  if (!(project.master in FORMATS)) throw new Error(`master must be one of ${Object.keys(FORMATS).join(", ")}`);
  if (project.style && !listStyles().includes(project.style)) throw new Error(`style must be one of ${listStyles().join(", ")}`);

  mkdirSync(dir, { recursive: true });
  for (const f of readdirSync(tdir)) {
    if (f === "template.json") continue;
    const src = join(tdir, f);
    if (f.endsWith(".md") || f.endsWith(".json")) {
      const text = readFileSync(src, "utf8")
        .replaceAll("{{title}}", project.title)
        .replaceAll("{{date}}", today())
        .replaceAll("{{duration}}", String(project.duration))
        .replaceAll("{{style}}", picked?.label ?? project.style ?? "")
        .replaceAll("{{engine}}", project.engine);
      writeFileSync(join(dir, f), text);
    } else cpSync(src, join(dir, f), { recursive: true });
  }
  for (const d of ["scenes", "generated-assets", "assets/brand", "assets/audio", "assets/footage", "stills", project.src ?? "src"]) {
    mkdirSync(join(dir, d), { recursive: true });
  }
  // re-time the template's scenes when the duration was overridden, so the project validates
  if (project.duration !== base.duration) {
    const sbPath = join(dir, "storyboard.json");
    const sb = readJson<Storyboard>(sbPath);
    const k = project.duration / base.duration;
    let t = 0;
    sb.scenes = sb.scenes.map((sc, i) => {
      const d = i === sb.scenes.length - 1 ? +(project.duration - t).toFixed(3) : +(sc.duration * k).toFixed(3);
      const out = { ...sc, start: +t.toFixed(3), duration: d };
      t += d;
      return out;
    });
    writeFileSync(sbPath, JSON.stringify(sb, null, 2) + "\n");
  }
  writeFileSync(join(dir, "project.json"), JSON.stringify(project, null, 2) + "\n");
  return dir;
}

if (import.meta.main) {
  const a = args();
  const name = a._[0];
  if (!name || a.help) {
    console.log(`usage: node scripts/create-project.ts <name> --template <t> [--style s] [--engine e] [--master f] [--deliverables a,b] [--duration n]
templates: ${listTemplates().join(", ")}
styles:    ${listStyles().join(", ")}, or any number from styles/CATALOG.md (node scripts/style.ts --list)
engines:   ${ENGINES.join(", ")}
formats:   ${Object.keys(FORMATS).join(", ")}`);
    process.exit(name ? 0 : 1);
  }
  try {
    const dir = createProject(name, a);
    console.log(dir);
  } catch (e) {
    console.error(String((e as Error).message));
    process.exit(1);
  }
}
