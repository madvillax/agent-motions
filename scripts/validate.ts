// Validate a project, or the whole repo.
//   node scripts/validate.ts projects/2026-12-11-my-launch   # project.json + storyboard.json + assets + providers
//   node scripts/validate.ts --repo                          # marketplace, plugins, skills, mirrors, templates, projects
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadProviders } from "../providers/registry.ts";
import { ROOT, args, listStyles, listTemplates, projectDir, readJson, validateProject } from "./lib/project.ts";
import { CATALOG_MD, catalogMarkdown, checkCatalog, loadCatalog } from "./lib/style-catalog.ts";

function frontmatter(path: string): Record<string, string> {
  const m = readFileSync(path, "utf8").match(/^---\n([\s\S]*?)\n---/);
  if (!m) return {};
  const out: Record<string, string> = {};
  const lines = m[1].split("\n");
  for (let i = 0; i < lines.length; i++) {
    const kv = lines[i].match(/^([a-zA-Z_-]+):\s*(.*)$/);
    if (!kv) continue;
    let value = kv[2];
    if (/^[|>][-+]?$/.test(value)) { // YAML block scalar: gather the indented lines below
      const block: string[] = [];
      while (i + 1 < lines.length && (/^\s+\S/.test(lines[i + 1]) || lines[i + 1].trim() === "")) block.push(lines[++i].trim());
      value = block.join(" ").trim();
    }
    out[kv[1]] = value.replace(/^["']|["']$/g, "");
  }
  return out;
}

function checkRepo(providers: string[]): string[] {
  const errs: string[] = [];
  const mkt = readJson<{ name: string; metadata?: { pluginRoot?: string }; plugins: { name: string; source: unknown }[] }>(
    join(ROOT, ".claude-plugin/marketplace.json"),
  );
  const localPlugins = new Set<string>();
  for (const p of mkt.plugins) {
    if (typeof p.source !== "string") continue; // upstream (github) plugin
    const dir = join(ROOT, mkt.metadata?.pluginRoot ?? ".", p.source);
    localPlugins.add(p.source);
    const manifest = join(dir, ".claude-plugin/plugin.json");
    if (!existsSync(manifest)) { errs.push(`plugin ${p.name}: missing ${manifest}`); continue; }
    const m = readJson<{ name: string }>(manifest);
    if (m.name !== p.name) errs.push(`plugin ${p.name}: plugin.json name is "${m.name}"`);
    const sk = join(dir, "skills");
    if (!existsSync(sk)) { errs.push(`plugin ${p.name}: no skills/ folder`); continue; }
    for (const s of readdirSync(sk)) {
      const f = join(sk, s, "SKILL.md");
      if (!existsSync(f)) { errs.push(`${p.name}/${s}: no SKILL.md`); continue; }
      const fm = frontmatter(f);
      if (fm.name !== s) errs.push(`${p.name}/${s}: frontmatter name "${fm.name}" != folder`);
      if (!fm.description || fm.description.length < 40) errs.push(`${p.name}/${s}: description missing or too short`);
      const mirror = join(ROOT, ".agents/skills", s);
      if (!existsSync(mirror) || realpathSync(mirror) !== realpathSync(join(sk, s))) errs.push(`.agents/skills/${s}: missing or not linked to ${p.name}`);
    }
  }
  for (const d of readdirSync(join(ROOT, "plugins"))) {
    if (statSync(join(ROOT, "plugins", d)).isDirectory() && !localPlugins.has(d)) errs.push(`plugins/${d} is not listed in marketplace.json`);
  }
  for (const s of readdirSync(join(ROOT, ".agents/skills"))) {
    if (!existsSync(join(ROOT, ".agents/skills", s, "SKILL.md"))) errs.push(`.agents/skills/${s}: broken link`);
  }
  for (const t of listTemplates()) {
    for (const f of ["template.json", "brief.md", "script.md", "storyboard.json"]) {
      if (!existsSync(join(ROOT, "templates", t, f))) errs.push(`templates/${t}: missing ${f}`);
    }
  }
  // the numbered style catalog: numbering, references, every house look listed, CATALOG.md in sync
  const cat = loadCatalog();
  errs.push(...checkCatalog(cat));
  for (const look of listStyles()) if (!cat.styles.some((s) => s.source === "house" && s.id === look)) errs.push(`styles/${look}.md is not in styles/catalog.json: append it with the next number`);
  if (!existsSync(CATALOG_MD) || readFileSync(CATALOG_MD, "utf8") !== catalogMarkdown(cat)) errs.push("styles/CATALOG.md is out of date: run node scripts/style.ts --write");
  const enabled = Object.keys(readJson<{ enabledPlugins?: Record<string, boolean> }>(join(ROOT, ".claude/settings.json")).enabledPlugins ?? {});
  for (const e of enabled) if (e.endsWith(`@${mkt.name}`) && !mkt.plugins.some((p) => `${p.name}@${mkt.name}` === e)) errs.push(`.claude/settings.json enables ${e}, which is not in the marketplace`);
  // guides must not point at files that are gone: every `scripts/x.ts`-style path they name has to exist
  const lock = readJson<{ skills: { plugin: string; skill: string; license?: string; source?: string }[] }>(join(ROOT, "skills-lock.json"));
  const own = lock.skills.filter((s) => s.source === "local" && s.license === "MIT").flatMap((s) => {
    const dir = `plugins/${s.plugin}/skills/${s.skill}`;
    return (readdirSync(join(ROOT, dir), { recursive: true }) as string[]).filter((f) => f.endsWith(".md")).map((f) => `${dir}/${f}`);
  });
  for (const f of ["README.md", "AGENTS.md", "CLAUDE.md", "CONTRIBUTING.md", "engines/README.md", "providers/README.md", "plugins/motion-studio/commands/new-video.md", ...own]) {
    for (const m of readFileSync(join(ROOT, f), "utf8").matchAll(/(?<![\w/.-])(?:scripts|tools|engines|providers|brands|styles|templates|tests|docs|workflows|components)\/[\w./-]*\w/g)) {
      if (!/\/(x|name)\b/.test(m[0]) && !existsSync(join(ROOT, m[0])) && !existsSync(join(ROOT, f, "..", m[0]))) errs.push(`${f} names ${m[0]}, which does not exist`);
    }
  }
  for (const p of readdirSync(join(ROOT, "projects"))) {
    if (existsSync(join(ROOT, "projects", p, "project.json"))) {
      for (const e of validateProject(join(ROOT, "projects", p), providers)) errs.push(`projects/${p}: ${e}`);
    }
  }
  return errs;
}

if (import.meta.main) {
  const a = args();
  const providers = [...(await loadProviders()).keys()];
  const errs = a.repo ? checkRepo(providers) : validateProject(projectDir(a._[0]), providers);
  if (errs.length) {
    console.error(errs.map((e) => `✗ ${e}`).join("\n"));
    console.error(`\n${errs.length} problem(s)`);
    process.exit(1);
  }
  console.log(a.repo ? "✓ repo is consistent" : "✓ project is valid");
}
