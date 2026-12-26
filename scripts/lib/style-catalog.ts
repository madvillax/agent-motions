// The numbered style catalog (styles/catalog.json): every animation style the setup can build, one
// permanent number each, so a request can say "style 74" and mean exactly one thing.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./project.ts";

export type StyleSource = "house" | "anidoodle" | "stickman" | "lemo-opuscar";

export interface StyleEntry {
  n: number;
  source: StyleSource;
  id: string;
  name: string;
  family?: string;
  about?: string;
  ref?: string;
}

export interface SourceInfo {
  label: string;
  optional: boolean;
  plugin?: string;
  skill: string;
  build: string;
}

export interface Catalog {
  sources: Record<StyleSource, SourceInfo>;
  styles: StyleEntry[];
}

export const CATALOG_PATH = join(ROOT, "styles", "catalog.json");
export const CATALOG_MD = join(ROOT, "styles", "CATALOG.md");

export function loadCatalog(): Catalog {
  return JSON.parse(readFileSync(CATALOG_PATH, "utf8")) as Catalog;
}

const norm = (s: string) => s.toLowerCase().replace(/&amp;/g, "&").replace(/[^a-z0-9]+/g, "");

/** Find a style by number ("74", "#74", "style 74"), stickman code ("B9"), id ("sumiE", "ukiyoe") or name. */
export function findStyle(query: string, cat = loadCatalog()): StyleEntry[] {
  const q = query.trim();
  const num = q.match(/^(?:style\s*)?#?\s*(\d{1,4})$/i);
  if (num) return cat.styles.filter((s) => s.n === Number(num[1]));
  const k = norm(q);
  if (!k) return [];
  const exact = cat.styles.filter((s) => norm(s.id) === k || norm(s.name) === k);
  if (exact.length) return exact;
  return cat.styles.filter((s) => norm(s.name).includes(k) || norm(s.id).includes(k));
}

/** Problems with the catalog itself: numbering, sources, and references that should exist in this repo. */
export function checkCatalog(cat = loadCatalog()): string[] {
  const errs: string[] = [];
  cat.styles.forEach((s, i) => {
    if (s.n !== i + 1) errs.push(`styles/catalog.json: entry ${i + 1} is numbered ${s.n}; numbers must run 1..N in order`);
    if (!cat.sources[s.source]) errs.push(`styles/catalog.json: #${s.n} has unknown source "${s.source}"`);
    if (s.ref && s.source === "house" && !existsSync(join(ROOT, s.ref))) errs.push(`styles/catalog.json: #${s.n} ${s.name}: ${s.ref} does not exist`);
  });
  const seen = new Map<string, number>();
  for (const s of cat.styles) {
    const key = `${s.source}:${s.id}`;
    if (seen.has(key)) errs.push(`styles/catalog.json: ${key} is listed twice (#${seen.get(key)} and #${s.n})`);
    seen.set(key, s.n);
  }
  return errs;
}

/** What the agent needs to build one style. */
export function describe(s: StyleEntry, cat = loadCatalog()): string {
  const src = cat.sources[s.source];
  const lines = [
    `#${s.n}  ${s.name}`,
    `  source:  ${src.label}${src.optional ? " (optional plugin, off by default)" : ""}`,
    `  id:      ${s.id}${s.family ? `   family: ${s.family}` : ""}`,
  ];
  if (s.about) lines.push(`  about:   ${s.about}`);
  if (src.plugin) lines.push(`  plugin:  ${src.plugin}`);
  lines.push(`  skill:   ${src.skill}`);
  if (s.ref) lines.push(`  read:    ${s.ref}${s.source === "house" ? "" : `   (inside the ${s.source} skill folder)`}`);
  lines.push(`  build:   ${src.build.replaceAll("<id>", s.id)}`);
  return lines.join("\n");
}

/** styles/CATALOG.md, generated from the JSON so the two never disagree. */
export function catalogMarkdown(cat = loadCatalog()): string {
  const out = [
    "# Style catalog",
    "",
    "<!-- Generated from styles/catalog.json by `node scripts/style.ts --write`. Do not edit by hand. -->",
    "",
    `Every animation style the setup can build, ${cat.styles.length} in all, each with a permanent number. Ask for one by number ("make it in style 74") and the agent looks it up with \`node scripts/style.ts 74\`. The picture of all of them is [docs/images/styles-all.jpg](../docs/images/styles-all.jpg).`,
    "",
  ];
  for (const [key, src] of Object.entries(cat.sources) as [StyleSource, SourceInfo][]) {
    const rows = cat.styles.filter((s) => s.source === key);
    if (!rows.length) continue;
    const range = `${rows[0].n}–${rows[rows.length - 1].n}`;
    out.push(`## ${range} · ${src.label}${src.optional ? " (optional)" : ""}`, "");
    out.push(`Skill: \`${src.skill}\`${src.plugin ? ` · plugin: \`${src.plugin}\`` : ""}. ${src.build}`, "");
    const fam = rows.some((s) => s.family);
    out.push(fam ? "| # | Style | id | Family |" : "| # | Style | id | About |", fam ? "|---|---|---|---|" : "|---|---|---|---|");
    for (const s of rows) out.push(`| ${s.n} | ${s.name} | \`${s.id}\` | ${(fam ? s.family : s.about ?? "")?.replaceAll("|", "\\|")} |`);
    out.push("");
  }
  return out.join("\n");
}
