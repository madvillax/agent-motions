// Fit scenes to the recorded voice. Speech is rarely as long as the storyboard guessed.
//   node scripts/sync-timing.ts <project> [--pad 0.4] [--tight] [--apply]
// Dry run by default. --apply lengthens scenes that would cut the voice off (--tight also shortens
// scenes with dead air), re-tiles the timeline, updates the project duration, places every scene's
// voice at its start in generated-assets/vo.wav and points audio.vo at it.
import { existsSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isAnimatic, writeAnimatic } from "./animatic.ts";
import { capture, mediaSeconds } from "./lib/media.ts";
import { args, projectDir, readJson } from "./lib/project.ts";
import type { Project, Scene, Storyboard } from "./lib/project.ts";

const r3 = (n: number) => +n.toFixed(3);

/** New scenes, tiled from 0. `voice` maps scene id -> seconds of speech; scenes without voice keep their length. */
export function fitScenes(scenes: Scene[], voice: Map<string, number>, pad = 0.4, tight = false): Scene[] {
  let t = 0;
  return scenes.map((s) => {
    const v = voice.get(s.id);
    const need = v === undefined ? 0 : r3(v + pad);
    const duration = v !== undefined && (tight || need > s.duration) ? need : s.duration;
    const out = { ...s, start: r3(t), duration };
    t = r3(t + duration);
    return out;
  });
}

export const VO = "generated-assets/vo.wav";
const voiceJobs = (s: Scene) => (s.generate ?? []).filter((g) => g.kind === "voice");

/** Mix every scene's voice clips into VO, each at its scene's start; clips in one scene follow one another. */
export function assembleVoice(dir: string, scenes: Scene[]): void {
  const placed = scenes.flatMap((s) => {
    let at = s.start;
    return voiceJobs(s).map((g) => {
      if (g.out === VO) throw new Error(`scene "${s.id}" writes ${VO} itself; name scene voices something else, e.g. generated-assets/vo-${s.id}.wav`);
      const clip = { file: join(dir, g.out), ms: Math.round(at * 1000) };
      at += mediaSeconds(clip.file);
      return clip;
    });
  });
  const last = scenes[scenes.length - 1];
  const graph = placed.map((c, i) => `[${i}:a]aformat=sample_rates=48000:channel_layouts=mono,adelay=${c.ms}[v${i}]`).join(";")
    + `;${placed.map((_, i) => `[v${i}]`).join("")}amix=inputs=${placed.length}:normalize=0:duration=longest,apad,atrim=duration=${r3(last.start + last.duration)}[out]`;
  capture("ffmpeg", ["-v", "error", "-y", ...placed.flatMap((c) => ["-i", c.file]), "-filter_complex", graph, "-map", "[out]", join(dir, VO)]);
}

/** Rebuild VO when it is missing (it is not committed), or a clip or the storyboard changed after it. */
export function refreshVoice(dir: string, p: Project, scenes: Scene[]): void {
  if (p.audio?.vo !== VO) return;
  const clips = scenes.flatMap(voiceJobs).map((g) => join(dir, g.out));
  if (!clips.length || clips.includes(join(dir, VO)) || !clips.every((f) => existsSync(f))) return;
  const vo = join(dir, VO);
  if (!existsSync(vo) || [...clips, join(dir, "storyboard.json")].some((f) => existsSync(f) && statSync(f).mtimeMs > statSync(vo).mtimeMs)) assembleVoice(dir, scenes);
}

if (import.meta.main) {
  const a = args();
  const dir = projectDir(a._[0]);
  const p = readJson<Project>(join(dir, "project.json"));
  const sb = readJson<Storyboard>(join(dir, "storyboard.json"));
  const pad = Number(a.pad ?? 0.4);
  if (!Number.isFinite(pad) || pad < 0) { console.error("--pad is a number of seconds"); process.exit(1); }

  const jobs = sb.scenes.flatMap((s) => voiceJobs(s).map((g) => ({ scene: s.id, out: g.out, file: join(dir, g.out) })));
  const missing = jobs.filter((j) => !existsSync(j.file));
  if (!jobs.length) { console.log("no voice jobs in the storyboard; nothing to fit"); process.exit(0); }
  if (missing.length) { console.error(`✗ not recorded yet: ${missing.map((j) => j.out).join(", ")}\n  run: node scripts/generate-assets.ts ${a._[0]}`); process.exit(1); }

  // One voice job in a many-scene film may be a read of the whole script, so no scene is fitted to it;
  // it is still placed at its scene's start and used.
  if (jobs.length === 1 && sb.scenes.length > 1) {
    const s = mediaSeconds(jobs[0].file);
    console.log(`one voice file for the whole film: ${s.toFixed(2)} s of speech in ${p.duration} s. Use one voice job per scene to fit scenes to it.`);
    const start = sb.scenes.find((x) => x.id === jobs[0].scene)!.start;
    if (start + s > p.duration + 0.05) { console.error(`✗ it starts at ${start} s and would be cut off; lengthen the scenes or shorten the read`); process.exit(1); }
    if (a.apply) {
      if (jobs[0].out !== VO) assembleVoice(dir, sb.scenes);
      writeFileSync(join(dir, "project.json"), JSON.stringify({ ...p, audio: { ...p.audio, vo: VO } }, null, 2) + "\n");
      console.log(`✓ placed at ${start} s in ${VO}`);
    }
    process.exit(0);
  }

  const lengths = jobs.map((j) => ({ ...j, seconds: mediaSeconds(j.file) }));
  const voice = new Map<string, number>();
  for (const j of lengths) voice.set(j.scene, (voice.get(j.scene) ?? 0) + j.seconds);
  const next = fitScenes(sb.scenes, voice, pad, Boolean(a.tight));
  const total = r3(next.reduce((t, s) => t + s.duration, 0));

  next.forEach((s, i) => {
    const was = sb.scenes[i].duration, v = voice.get(s.id);
    console.log(`${s.id.padEnd(18)} ${String(was).padStart(7)} s -> ${String(s.duration).padStart(7)} s   voice ${v === undefined ? "-" : v.toFixed(2) + " s"}${s.duration !== was ? "   changed" : ""}`);
  });
  console.log(`total ${p.duration} s -> ${total} s`);
  if (!a.apply) { console.log("\ndry run; add --apply to write it"); process.exit(0); }

  assembleVoice(dir, next);

  writeFileSync(join(dir, "storyboard.json"), JSON.stringify({ ...sb, scenes: next }, null, 2) + "\n");
  writeFileSync(join(dir, "project.json"), JSON.stringify({ ...p, duration: total, audio: { ...p.audio, vo: VO } }, null, 2) + "\n");
  if (p.engine === "hyperframes" && isAnimatic(dir, p.src)) writeAnimatic(dir);
  console.log(`\n✓ storyboard re-timed, voice placed in ${VO}`);
}
