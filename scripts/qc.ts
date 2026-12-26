// Measure a finished video against what the project asked for.
//   node scripts/qc.ts <project>                       # every deliverable in output/<slug>/
//   node scripts/qc.ts path/to/video.mp4 --format short [--lufs -14] [--duration 30]
// Checks size, frame rate, pixel format, length, fast start, loudness, true peak, a missing or silent
// sound track, black frames and frozen picture. Writes a contact sheet next to each video and, for a
// project, output/<slug>/qc.json. Exit 1 on errors. It cannot judge design: open the contact sheet.
import { closeSync, existsSync, openSync, readSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { capture } from "./lib/media.ts";
import { FORMATS, ROOT, args, projectDir, readJson } from "./lib/project.ts";
import type { FormatName, Project, Storyboard } from "./lib/project.ts";

export interface Expect { format?: FormatName; duration?: number; lufs: number; sound: boolean }
export interface Span { start: number; end: number }
export interface Measured {
  width: number; height: number; fps: number; pixFmt: string; duration: number; fastStart: boolean;
  audio: boolean; lufs: number | null; peak: number | null; black: Span[]; frozen: Span[];
}
export interface Finding { level: "error" | "warn"; check: string; message: string }

const at = (s: Span) => `${s.start.toFixed(1)}-${s.end.toFixed(1)} s`;

/** The rules, kept apart from ffmpeg so they can be tested. */
export function judge(m: Measured, want: Expect): Finding[] {
  const f: Finding[] = [];
  const add = (level: Finding["level"], check: string, message: string) => f.push({ level, check, message });
  if (want.format) {
    const x = FORMATS[want.format];
    if (m.width !== x.width || m.height !== x.height) add("error", "size", `${m.width}x${m.height}; ${want.format} is ${x.width}x${x.height}`);
    if (Math.abs(m.fps - x.fps) > 0.05) add("error", "frame rate", `${m.fps.toFixed(2)} fps; ${want.format} is ${x.fps}`);
  }
  if (m.pixFmt !== "yuv420p") add("error", "pixel format", `${m.pixFmt} does not play everywhere; use yuv420p`);
  if (want.duration !== undefined && Math.abs(m.duration - want.duration) > 0.15) add("error", "length", `${m.duration.toFixed(2)} s; planned ${want.duration} s`);
  if (!m.fastStart) add("warn", "fast start", "moov atom is at the end, so web players wait for the whole file");

  if (!m.audio) add(want.sound ? "error" : "warn", "sound", "no audio track");
  else if (m.lufs === null || m.lufs < -60) add("error", "sound", "the audio track is silent");
  else {
    const off = Math.abs(m.lufs - want.lufs);
    if (off > 1) add(off > 3 ? "error" : "warn", "loudness", `${m.lufs.toFixed(1)} LUFS; target ${want.lufs}`);
    if (m.peak !== null && m.peak > -0.9) add(m.peak > 0 ? "error" : "warn", "true peak", `${m.peak.toFixed(1)} dBTP; keep it at -1 or below`);
  }

  for (const b of m.black) {
    if (b.start < 0.05) add("error", "first frame", `black until ${b.end.toFixed(1)} s; it is the cover on most platforms`);
    else if (b.end < m.duration - 0.2) add(b.end - b.start >= 0.5 ? "error" : "warn", "black", `black picture at ${at(b)}`);
  }
  for (const z of m.frozen) add("warn", "still picture", `nothing moves at ${at(z)}`);
  return f;
}

/** True when the MP4 index (moov) comes before the media (mdat). */
export function fastStart(file: string): boolean {
  const fd = openSync(file, "r"), size = statSync(file).size, head = Buffer.alloc(16);
  try {
    for (let pos = 0; pos + 8 <= size;) {
      readSync(fd, head, 0, 16, pos);
      const type = head.toString("latin1", 4, 8);
      if (type === "moov") return true;
      if (type === "mdat") return false;
      const n = head.readUInt32BE(0);
      const len = n === 1 ? Number(head.readBigUInt64BE(8)) : n;
      if (len < 8) return false;
      pos += len;
    }
    return false;
  } finally { closeSync(fd); }
}

/** Pair up "<name>_start: 1.2" and "<name>_end: 3.4" lines from ffmpeg's detect filters. */
export function spans(log: string, name: string, duration: number): Span[] {
  const out: Span[] = [];
  for (const m of log.matchAll(new RegExp(`${name}_(start|end):\\s*([\\d.]+)`, "g"))) {
    if (m[1] === "start") out.push({ start: Number(m[2]), end: duration });
    else if (out.length) out[out.length - 1].end = Number(m[2]);
  }
  return out;
}

export function measure(file: string): Measured {
  const info = JSON.parse(capture("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", file]).out);
  const v = info.streams.find((s: { codec_type: string }) => s.codec_type === "video");
  if (!v) throw new Error(`${file}: no video stream`);
  const audio = info.streams.some((s: { codec_type: string }) => s.codec_type === "audio");
  const [n, d] = String(v.avg_frame_rate).split("/").map(Number);
  const duration = Number(info.format.duration);
  // one decode for everything; the picture checks run on a small copy. "Black" means
  // all of the picture, so one small line of text on a dark ground does not count.
  const log = capture("ffmpeg", ["-hide_banner", "-nostats", "-i", file,
    "-vf", "scale=320:-2,blackdetect=d=0.1:pic_th=0.9999:pix_th=0.06,freezedetect=n=-60dB:d=3",
    ...(audio ? ["-af", "ebur128=peak=true"] : ["-an"]), "-f", "null", "-"]).err;
  const summary = log.slice(log.lastIndexOf("Summary:"));
  const num = (re: RegExp) => { const m = audio ? summary.match(re) : null; const x = m ? Number(m[1]) : NaN; return Number.isFinite(x) ? x : null; };
  return {
    width: v.width, height: v.height, fps: n / (d || 1), pixFmt: v.pix_fmt, duration, fastStart: fastStart(file),
    audio, lufs: num(/I:\s+(-?[\d.]+) LUFS/), peak: num(/Peak:\s+(-?[\d.]+) dBFS/),
    black: spans(log, "black", duration), frozen: spans(log, "freeze", duration),
  };
}

/** Twelve evenly spaced frames in one picture, the quickest way to look at a whole video. */
export function contactSheet(file: string, duration: number, wide: boolean): string {
  const out = file.replace(/\.[^.]+$/, "") + ".sheet.jpg";
  capture("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `fps=${12 / duration},scale=${wide ? 480 : 300}:-2,tile=${wide ? "4x3" : "6x2"}:padding=8:color=gray`, "-frames:v", "1", "-q:v", "3", out]);
  return out;
}

export interface Result { file: string; measured: Measured; findings: Finding[]; sheet: string }
export interface QcFile { checked: string; errors: number; results: Result[] }

export function report(file: string, want: Expect): Result {
  const measured = measure(file);
  const findings = judge(measured, want);
  const sheet = contactSheet(file, measured.duration, measured.width > measured.height);
  const errors = findings.filter((x) => x.level === "error").length;
  console.log(`${errors ? "✗" : "✓"} ${file.replace(ROOT + "/", "")}`);
  console.log(`  ${measured.width}x${measured.height}  ${measured.fps.toFixed(2)} fps  ${measured.duration.toFixed(2)} s  ${measured.lufs === null ? "no loudness" : `${measured.lufs.toFixed(1)} LUFS`}  ${measured.peak === null ? "" : `${measured.peak.toFixed(1)} dBTP`}`);
  for (const x of findings) console.log(`  ${x.level === "error" ? "✗" : "!"} ${x.check}: ${x.message}`);
  console.log(`  look: ${sheet.replace(ROOT + "/", "")}`);
  return { file: file.replace(ROOT + "/", ""), measured, findings, sheet: sheet.replace(ROOT + "/", "") };
}

/** A storyboard with recorded lines must end up with sound, even if nobody set audio.vo. */
function hasVoice(dir: string): boolean {
  const f = join(dir, "storyboard.json");
  return existsSync(f) && readJson<Storyboard>(f).scenes.some((s) => s.generate?.some((g) => g.kind === "voice"));
}

/** QC a project's deliverables. Returns the number of errors. */
export function qcProject(dir: string, only?: FormatName[]): number {
  const p = readJson<Project>(join(dir, "project.json"));
  const out = join(ROOT, "output", p.slug);
  const want = { duration: p.duration, lufs: p.audio?.lufs ?? -14, sound: Boolean(p.audio?.music || p.audio?.vo) || hasVoice(dir) };
  let errors = 0;
  const results: Result[] = [];
  for (const format of only ?? p.deliverables) {
    const file = join(out, `${p.slug}.${format}.mp4`);
    if (!existsSync(file)) { console.log(`✗ ${file.replace(ROOT + "/", "")} is missing`); errors++; continue; }
    const r = report(file, { ...want, format });
    errors += r.findings.filter((x) => x.level === "error").length;
    results.push(r);
  }
  if (results.length) {
    // after --only, keep what is still true about the other deliverables: their file has not changed since
    const qcFile = join(out, "qc.json");
    const before = existsSync(qcFile) ? readJson<QcFile>(qcFile) : null;
    const kept = (before?.results ?? []).filter((r) => !results.some((n) => n.file === r.file) && existsSync(join(ROOT, r.file)) && statSync(join(ROOT, r.file)).mtimeMs <= Date.parse(before!.checked));
    const all = [...results, ...kept];
    writeFileSync(qcFile, JSON.stringify({ checked: new Date().toISOString(), errors: all.flatMap((r) => r.findings).filter((x) => x.level === "error").length, results: all }, null, 2) + "\n");
  }
  return errors;
}

if (import.meta.main) {
  const a = args();
  try {
    const target = a._[0];
    if (!target) throw new Error("give a project folder or a video file");
    let errors: number;
    if (/\.(mp4|mov|webm|mkv)$/i.test(target)) {
      if (a.format && !(String(a.format) in FORMATS)) throw new Error(`--format is one of ${Object.keys(FORMATS).join(", ")}`);
      const r = report(resolve(target), { format: a.format as FormatName | undefined, duration: a.duration ? Number(a.duration) : undefined, lufs: Number(a.lufs ?? -14), sound: !a["allow-silent"] });
      errors = r.findings.filter((x) => x.level === "error").length;
    } else errors = qcProject(projectDir(target));
    process.exit(errors ? 1 : 0);
  } catch (e) { console.error(`✗ ${(e as Error).message}`); process.exit(1); }
}
