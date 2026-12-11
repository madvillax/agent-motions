// Look up a style by its catalog number (or name) and print what the agent needs to build it.
//
//   node scripts/style.ts 74                # one style: source, id, skill, plugin, what to read, how to build
//   node scripts/style.ts "style 12"        # same; also "#12", a stickman code (B9), an id (sumiE) or a name
//   node scripts/style.ts --list [source]   # every style, or one source: house, anidoodle, stickman, lemo-opuscar
//   node scripts/style.ts 74 --json
//   node scripts/style.ts --write           # regenerate styles/CATALOG.md from styles/catalog.json
//
// The numbers live in styles/catalog.json and never change; the picture is docs/images/styles-all.jpg.
import { readFileSync, writeFileSync } from "node:fs";
import { args } from "./lib/project.ts";
import { CATALOG_MD, catalogMarkdown, checkCatalog, describe, findStyle, loadCatalog } from "./lib/style-catalog.ts";

const opts = args();
const cat = loadCatalog();

if (opts.write) {
  const errs = checkCatalog(cat);
  if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
  writeFileSync(CATALOG_MD, catalogMarkdown(cat));
  console.log(`✓ wrote styles/CATALOG.md (${cat.styles.length} styles)`);
} else if (opts.check) {
  const errs = checkCatalog(cat);
  let md = "";
  try { md = readFileSync(CATALOG_MD, "utf8"); } catch { /* missing */ }
  if (md !== catalogMarkdown(cat)) errs.push("styles/CATALOG.md is out of date: run node scripts/style.ts --write");
  if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
  console.log(`✓ style catalog is consistent (${cat.styles.length} styles)`);
} else if (opts.list) {
  const only = typeof opts.list === "string" ? opts.list : opts._[0];
  const rows = cat.styles.filter((s) => !only || s.source === only);
  if (opts.json) console.log(JSON.stringify(rows, null, 1));
  else for (const s of rows) console.log(`${String(s.n).padStart(3)}  ${s.name.padEnd(36)} ${s.source}:${s.id}`);
} else if (opts._.length) {
  const q = opts._.join(" ");
  const hits = findStyle(q, cat);
  if (!hits.length) {
    console.error(`no style matches "${q}" (numbers run 1-${cat.styles.length}; try --list)`);
    process.exit(1);
  }
  if (opts.json) console.log(JSON.stringify(hits.map((s) => ({ ...s, ...cat.sources[s.source], build: cat.sources[s.source].build.replaceAll("<id>", s.id) })), null, 1));
  else {
    if (hits.length > 1) console.log(`${hits.length} styles match "${q}"; ask which one, or use its number:\n`);
    console.log(hits.slice(0, 12).map((s) => describe(s, cat)).join("\n\n"));
  }
} else {
  console.log("usage: node scripts/style.ts <number|name> [--json] | --list [source] | --write | --check");
}
