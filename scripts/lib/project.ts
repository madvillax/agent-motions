// Shared project model for the project scripts. Runs on Node >= 22.18 with native
// TypeScript type stripping: erasable syntax only (no enums, no namespaces).
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

export const ENGINES = ["hyperframes", "remotion", "threejs", "baku", "manim", "anidoodle", "generated", "footage"] as const;
export type Engine = (typeof ENGINES)[number];

export const FORMATS = {
  short: { width: 1080, height: 1920, fps: 30 },
  feed: { width: 1080, height: 1350, fps: 30 },
  square: { width: 1080, height: 1080, fps: 30 },
  long: { width: 1920, height: 1080, fps: 30 },
  long4k: { width: 3840, height: 2160, fps: 30 },
  cinema: { width: 1920, height: 1080, fps: 24 },
} as const;
export type FormatName = keyof typeof FORMATS;

export type GenerateKind = "image" | "video" | "voice" | "music" | "sfx" | "transcription";

export interface GenerateJob {
  kind: GenerateKind;
  provider: string;
  prompt?: string;
  input?: string; // source file for transcription / image-to-video / voice cloning
  out: string; // relative to the project folder
  options?: Record<string, unknown>;
}

export interface Scene {
  id: string;
  start: number;
  duration: number;
  engine?: Engine;
  description: string;
  camera?: string;
  text?: string[];
  transition_out?: string;
  assets?: string[];
  generate?: GenerateJob[];
}

export interface Storyboard {
  fps?: number;
  music?: { file?: string; bpm?: number; beats?: string };
  scenes: Scene[];
}

export interface Project {
  title: string;
  slug: string;
  template: string;
  workflow?: string;
  style?: string; // a house look in styles/
  style_no?: number; // a numbered style from styles/catalog.json (node scripts/style.ts <n>)
  brand?: string; // a folder in brands/
  engine: Engine;
  master: FormatName; // the format the engine renders at
  deliverables: FormatName[]; // exported from the master by tools/export.sh
  duration: number; // seconds
  src?: string; // engine project folder, relative to the project (default "src")
  captions?: { style: "pop" | "karaoke" | "clean" | "boxed"; burn: boolean } | null;
  audio?: { music?: string | null; vo?: string | null; lufs?: number | null };
}

export function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

export function projectDir(arg?: string): string {
  if (!arg) throw new Error("give a project folder, e.g. projects/2026-12-11-my-launch");
  const candidates = [resolve(arg), join(ROOT, "projects", arg)];
  const hit = candidates.find((p) => existsSync(join(p, "project.json")));
  if (!hit) throw new Error(`no project.json in ${candidates.join(" or ")}`);
  return hit;
}

export function listStyles(): string[] {
  // house looks are the lowercase files; CATALOG.md is the numbered list of every style, not a look
  return readdirSync(join(ROOT, "styles")).filter((f) => /^[a-z0-9-]+\.md$/.test(f)).map((f) => f.replace(/\.md$/, ""));
}

export interface Brand {
  name: string;
  colors: { background: string; text: string; accent: string; muted: string };
  fonts: { display: string; text: string };
  tagline?: string;
}

export function listBrands(): string[] {
  return readdirSync(join(ROOT, "brands"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
}

export function loadBrand(name: string): Brand {
  return readJson<Brand>(join(ROOT, "brands", name, "brand.json"));
}

export function listTemplates(): string[] {
  return readdirSync(join(ROOT, "templates"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
}

/** Validate a project folder. Returns a list of problems (empty = valid). */
export function validateProject(dir: string, knownProviders: string[]): string[] {
  const errs: string[] = [];
  const p = readJson<Project>(join(dir, "project.json"));
  for (const k of ["title", "slug", "template", "engine", "master", "deliverables", "duration"] as const) {
    if (p[k] === undefined || p[k] === "") errs.push(`project.json: missing "${k}"`);
  }
  if (p.engine && !ENGINES.includes(p.engine)) errs.push(`project.json: engine "${p.engine}" not one of ${ENGINES.join(", ")}`);
  if (p.master && !(p.master in FORMATS)) errs.push(`project.json: master "${p.master}" not a format`);
  for (const d of p.deliverables ?? []) if (!(d in FORMATS)) errs.push(`project.json: deliverable "${d}" not a format`);
  if (p.style && !listStyles().includes(p.style)) errs.push(`project.json: style "${p.style}" has no styles/${p.style}.md`);
  if (p.brand && !listBrands().includes(p.brand)) errs.push(`project.json: brand "${p.brand}" has no brands/${p.brand}/brand.json`);
  if (p.style_no !== undefined) {
    const n = readJson<{ styles: unknown[] }>(join(ROOT, "styles", "catalog.json")).styles.length;
    if (!Number.isInteger(p.style_no) || p.style_no < 1 || p.style_no > n) errs.push(`project.json: style_no ${p.style_no} is not in styles/catalog.json (1-${n})`);
  }

  const sbPath = join(dir, "storyboard.json");
  if (!existsSync(sbPath)) return [...errs, "storyboard.json missing"];
  const sb = readJson<Storyboard>(sbPath);
  if (!Array.isArray(sb.scenes) || sb.scenes.length === 0) return [...errs, "storyboard.json: no scenes"];
  let t = 0;
  const ids = new Set<string>();
  sb.scenes.forEach((s, i) => {
    const at = `storyboard.json scene ${i + 1} "${s.id ?? "?"}"`;
    if (!s.id) errs.push(`${at}: missing id`);
    if (ids.has(s.id)) errs.push(`${at}: duplicate id`);
    ids.add(s.id);
    if (!s.description) errs.push(`${at}: missing description`);
    if (typeof s.start !== "number" || typeof s.duration !== "number" || s.duration <= 0) {
      errs.push(`${at}: start/duration must be numbers, duration > 0`);
    } else if (Math.abs(s.start - t) > 0.001) {
      errs.push(`${at}: starts at ${s.start}s but the previous scene ends at ${t.toFixed(3)}s (scenes must tile)`);
    }
    t = (s.start ?? t) + (s.duration ?? 0);
    if (s.engine && !ENGINES.includes(s.engine)) errs.push(`${at}: engine "${s.engine}" unknown`);
    for (const a of s.assets ?? []) {
      const generated = (s.generate ?? []).some((g) => g.out === a);
      if (!generated && !existsSync(join(dir, a)) && !existsSync(join(ROOT, a))) errs.push(`${at}: asset not found: ${a}`);
    }
    for (const g of s.generate ?? []) {
      if (!g.kind || !g.provider || !g.out) errs.push(`${at}: generate job needs kind, provider, out`);
      else if (!knownProviders.includes(g.provider)) errs.push(`${at}: provider "${g.provider}" not installed (have: ${knownProviders.join(", ")})`);
    }
  });
  if (p.duration && Math.abs(t - p.duration) > 0.05) errs.push(`storyboard totals ${t.toFixed(2)}s but project.json duration is ${p.duration}s`);
  return errs;
}

/** Local date: toISOString() is UTC, which dated late-evening or early-morning projects a day off. */
export function today(d = new Date()): string {
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}

export function slugify(s: string): string {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

// Flags that never take a value, so `--paid <project>` does not swallow the project.
const SWITCHES = new Set(["apply", "tight", "paid", "force", "dry-run", "skip-engine", "allow-silent", "repo", "json", "write", "check", "help"]);

export function args(argv = process.argv.slice(2)): { _: string[]; [k: string]: string | boolean | string[] } {
  const out: { _: string[]; [k: string]: string | boolean | string[] } = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      if (v !== undefined) out[k] = v;
      else if (!SWITCHES.has(k) && argv[i + 1] && !argv[i + 1].startsWith("--")) out[k] = argv[++i];
      else out[k] = true;
    } else out._.push(a);
  }
  return out;
}
