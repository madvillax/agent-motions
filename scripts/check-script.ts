// Check a script or a piece of copy before anyone records, builds or posts it.
//
//   node scripts/check-script.ts projects/2026-12-11-launch            # script.md (+ research.md, copy/*.md)
//   node scripts/check-script.ts path/to/script.md --kind short --duration 30
//   node scripts/check-script.ts copy/linkedin.md                      # copy: format from frontmatter
//   node scripts/check-script.ts <project> --speak                     # also time the VO with the system voice
//   node scripts/check-script.ts <project> --speak --lang hi           # in another language (auto for Devanagari)
//   node scripts/check-script.ts <project> --json
//
// Video/audio scripts: length vs duration, per-beat fit, hook, call to action, filler and hype,
// sentence length, reading level, placeholders, and claims cited against research.md.
// Copy (frontmatter `format:`): platform limits, the opening line, hashtags, chapters, plus the same
// writing checks. Exit 1 when any error is found; warnings are advice.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, relative, resolve } from "node:path";
import { ROOT, args, readJson } from "./lib/project.ts";
import type { Project } from "./lib/project.ts";
import { KIND_OF_TEMPLATE, RATE, checkCopy, checkResearch, checkScript, frontmatter, score, stripCitations } from "./lib/script-check.ts";
import type { CopyFormat, Finding, Research, ScriptKind } from "./lib/script-check.ts";
import { speakCommand } from "./lib/system-voice.ts";

const KINDS = Object.keys(RATE) as ScriptKind[];
const FORMATS: CopyFormat[] = ["x-post", "x-thread", "linkedin-post", "instagram-caption", "newsletter", "ad-copy", "youtube-meta"];
const BOOLEAN = ["json", "speak", "help"];

interface Result { file: string; type: string; summary: string[]; findings: Finding[]; score: number }

function parseArgs() {
  const a = args();
  for (const b of BOOLEAN) if (typeof a[b] === "string" && !/^(true|false)$/.test(a[b] as string)) { a._.push(a[b] as string); a[b] = true; }
  return a;
}

function loadResearch(path: string | null): Research | null {
  return path && existsSync(path) ? checkResearch(readFileSync(path, "utf8")) : null;
}

/** Speak the VO with the OS voice and measure how long it really takes. */
function speak(text: string, wordsPerMinute: number, lang?: string): number | null {
  const tmp = mkdtempSync(join(tmpdir(), "speak-"));
  try {
    const out = join(tmp, process.platform === "darwin" ? "vo.aiff" : "vo.wav");
    const c = speakCommand(text, out, { lang, wordsPerMinute });
    const r = spawnSync(c.cmd, c.args);
    if (r.status !== 0 || r.error) return null;
    const p = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], { encoding: "utf8" });
    return p.status === 0 ? parseFloat(p.stdout) : null;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function checkFile(file: string, opts: Record<string, unknown>, project: Project | null, projectResearch: string | null): Result {
  const md = readFileSync(file, "utf8");
  const { data } = frontmatter(md);
  const rel = relative(process.cwd(), file).startsWith("..") ? file : relative(process.cwd(), file) || file;
  const sibling = (name: string) => join(dirname(file), name);
  const researchPath = data.research ? sibling(data.research)
    : existsSync(sibling(basename(file).replace(/\.md$/, ".research.md"))) ? sibling(basename(file).replace(/\.md$/, ".research.md"))
    : projectResearch;
  const research = loadResearch(researchPath);

  const format = (opts.format as string) || data.format;
  if (format) {
    if (!FORMATS.includes(format as CopyFormat)) throw new Error(`${rel}: format "${format}" is not one of ${FORMATS.join(", ")}`);
    const r = checkCopy(md, format as CopyFormat, research, (opts.platform as string) || data.platform || "");
    const summary = Object.entries(r.stats).map(([k, v]) => `${k}: ${v}`);
    return { file: rel, type: format + (data.platform ? ` (${data.platform})` : ""), summary, findings: r.findings, score: score(r.findings) };
  }

  const kind = ((opts.kind as string) || data.kind || (project && KIND_OF_TEMPLATE[project.template]) || "") as ScriptKind;
  if (!KINDS.includes(kind)) throw new Error(`${rel}: say what this is with --kind (${KINDS.join(", ")}) or kind: in frontmatter`);
  const duration = Number(opts.duration || data.duration || project?.duration || 0);
  if (!duration) throw new Error(`${rel}: give --duration <seconds> or duration: in frontmatter`);
  const rate = Number(opts.rate || data.rate || 0) || undefined;
  const r = checkScript(md, kind, duration, research, rate);
  const summary = [
    `${r.words} spoken words (budget ${r.budget[0]}-${r.budget[1]} for ${duration} s at ${r.rate}/s) ≈ ${r.voSeconds.toFixed(1)} s of VO`,
    `${r.rows.length} beats, reading grade ${r.grade ? r.grade.toFixed(1) : "-"}`,
    research ? `research: ${research.verified}/${research.claims} claims verified, ${research.sources.size} sources` : "research: none",
  ];
  if (opts.speak) {
    const vo = stripCitations(r.rows.map((x) => x.vo).join(" "));
    // Language: --lang, lang: in frontmatter, else Hindi when the VO is in Devanagari.
    const lang = String(opts.lang || data.lang || (/[\u0900-\u097F]/.test(vo) ? "hi" : "")) || undefined;
    let secs: number | null = null;
    try { secs = vo ? speak(vo, Math.round(r.rate * 60), lang) : null; } catch (e) { summary.push(`speak: ${(e as Error).message}`); }
    if (secs === null) summary.push("speak: no system voice here (macOS say or espeak-ng)");
    else {
      summary.push(`spoken by the system voice at ${Math.round(r.rate * 60)} wpm: ${secs.toFixed(1)} s`);
      if (secs > duration) r.findings.push({ severity: "error", where: "length", message: `read aloud it takes ${secs.toFixed(1)} s; the piece is ${duration} s` });
    }
  }
  return { file: rel, type: `${kind} script, ${duration} s`, summary, findings: r.findings, score: score(r.findings) };
}

function targets(a: ReturnType<typeof parseArgs>): { file: string; project: Project | null; research: string | null }[] {
  const out: { file: string; project: Project | null; research: string | null }[] = [];
  for (const arg of a._) {
    const p = [resolve(arg), join(ROOT, "projects", arg)].find((x) => existsSync(x));
    if (!p) throw new Error(`not found: ${arg}`);
    if (existsSync(join(p, "project.json"))) {
      const project = readJson<Project>(join(p, "project.json"));
      const research = existsSync(join(p, "research.md")) ? join(p, "research.md") : null;
      if (existsSync(join(p, "script.md"))) out.push({ file: join(p, "script.md"), project, research });
      const copy = join(p, "copy");
      if (existsSync(copy)) for (const f of readdirSync(copy).filter((f) => f.endsWith(".md")).sort()) out.push({ file: join(copy, f), project, research });
    } else if (p.endsWith(".md")) {
      if (!p.endsWith(".research.md") && basename(p) !== "research.md") out.push({ file: p, project: null, research: null });
    } else {
      for (const f of readdirSync(p).filter((f) => f.endsWith(".md") && !f.endsWith(".research.md") && f !== "research.md" && f !== "README.md").sort())
        out.push({ file: join(p, f), project: null, research: existsSync(join(p, "research.md")) ? join(p, "research.md") : null });
    }
  }
  return out;
}

function print(r: Result) {
  const errors = r.findings.filter((f) => f.severity === "error"), warns = r.findings.filter((f) => f.severity === "warn");
  const mark = errors.length ? "✗" : warns.length ? "~" : "✓";
  console.log(`\n${mark} ${r.file}  [${r.type}]  score ${r.score}/100`);
  for (const s of r.summary) console.log(`  ${s}`);
  for (const f of errors) console.log(`  ✗ ${f.where}: ${f.message}`);
  for (const f of warns) console.log(`  · ${f.where}: ${f.message}`);
}

if (import.meta.main) {
  const a = parseArgs();
  if (a.help || !a._.length) {
    console.log("usage: node scripts/check-script.ts <project | file.md | folder> [--kind k] [--duration s] [--rate w/s] [--format f] [--platform p] [--speak] [--lang hi] [--json]");
    console.log(`kinds:   ${KINDS.join(", ")}\nformats: ${FORMATS.join(", ")}`);
    process.exit(a.help ? 0 : 1);
  }
  let failed = false;
  const results: Result[] = [];
  try {
    for (const t of targets(a)) results.push(checkFile(t.file, a, t.project, t.research));
  } catch (e) {
    console.error(`✗ ${(e as Error).message}`);
    process.exit(1);
  }
  if (!results.length) { console.error("✗ nothing to check (no script.md or copy/*.md)"); process.exit(1); }
  for (const r of results) if (r.findings.some((f) => f.severity === "error")) failed = true;
  if (a.json) console.log(JSON.stringify(results, null, 2));
  else {
    results.forEach(print);
    console.log(failed ? "\nfix the ✗ items, then run again" : "\nno errors; read the · notes and decide");
  }
  process.exit(failed ? 1 : 0);
}
