// Small ffmpeg/ffprobe helpers shared by the scripts.
import { spawnSync } from "node:child_process";

export function capture(cmd: string, a: string[]): { out: string; err: string } {
  const r = spawnSync(cmd, a, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} exited ${r.status}: ${r.stderr.trim().split("\n").slice(-3).join(" ")}`);
  return { out: r.stdout, err: r.stderr };
}

export function mediaSeconds(file: string): number {
  const s = Number(capture("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).out.trim());
  if (!Number.isFinite(s)) throw new Error(`no duration in ${file}`);
  return s;
}
