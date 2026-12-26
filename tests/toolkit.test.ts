// node --test "tests/*.test.ts"        (needs ffmpeg; no network, no keys)
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import elevenlabs from "../providers/elevenlabs.ts";
import fal from "../providers/fal.ts";
import { animaticHtml, isAnimatic } from "../scripts/animatic.ts";
import { capture, mediaSeconds } from "../scripts/lib/media.ts";
import { args, listTemplates, readJson, today, ROOT } from "../scripts/lib/project.ts";
import type { Project, Storyboard } from "../scripts/lib/project.ts";
import { PLANS, planText } from "../scripts/lib/stages.ts";
import { fastStart, judge, measure, spans } from "../scripts/qc.ts";
import type { Measured } from "../scripts/qc.ts";
import { VO, fitScenes, refreshVoice } from "../scripts/sync-timing.ts";

const tmp = mkdtempSync(join(tmpdir(), "toolkit-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
const scene = (id: string, start: number, duration: number) => ({ id, start, duration, description: id });
const good: Measured = { width: 1080, height: 1920, fps: 30, pixFmt: "yuv420p", duration: 10, fastStart: true, audio: true, lufs: -14, peak: -1.5, black: [], frozen: [] };
const want = { format: "short" as const, duration: 10, lufs: -14, sound: true };

test("fitScenes lengthens only scenes the voice overruns, and keeps the timeline tiled", () => {
  const out = fitScenes([scene("a", 0, 2), scene("b", 2, 5), scene("c", 7, 3)], new Map([["a", 3], ["b", 1]]), 0.4);
  assert.deepEqual(out.map((s) => [s.start, s.duration]), [[0, 3.4], [3.4, 5], [8.4, 3]]);
  const tight = fitScenes([scene("a", 0, 2), scene("b", 2, 5)], new Map([["b", 1]]), 0.4, true);
  assert.deepEqual(tight.map((s) => [s.start, s.duration]), [[0, 2], [2, 1.4]]);
});

test("qc passes a clean file and names each fault", () => {
  assert.deepEqual(judge(good, want), []);
  const faults = (m: Partial<Measured>) => judge({ ...good, ...m }, want).map((f) => `${f.level} ${f.check}`);
  assert.deepEqual(faults({ width: 1920, height: 1080 }), ["error size"]);
  assert.deepEqual(faults({ duration: 8 }), ["error length"]);
  assert.deepEqual(faults({ lufs: -16 }), ["warn loudness"]);
  assert.deepEqual(faults({ lufs: -24 }), ["error loudness"]);
  assert.deepEqual(faults({ audio: false, lufs: null }), ["error sound"]);
  assert.deepEqual(faults({ lufs: null }), ["error sound"]);
  assert.deepEqual(faults({ peak: 0.4 }), ["error true peak"]);
  assert.deepEqual(faults({ black: [{ start: 0, end: 0.4 }] }), ["error first frame"]);
  assert.deepEqual(faults({ black: [{ start: 4, end: 4.2 }] }), ["warn black"]);
  assert.deepEqual(faults({ black: [{ start: 9.5, end: 10 }] }), []); // a fade-out is not a fault
});

test("qc measures a real file: black opening, silence and the index position", () => {
  const bad = join(tmp, "bad.mp4"), ok = join(tmp, "ok.mp4");
  const enc = ["-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac"];
  capture("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=320x568:r=30:d=4", "-f", "lavfi", "-i", "anullsrc=r=48000", "-vf", "drawbox=t=fill:color=black:enable='lt(t,1)'", "-shortest", ...enc, bad]);
  capture("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=320x568:r=30:d=4", "-f", "lavfi", "-i", "sine=d=4", "-shortest", ...enc, "-movflags", "+faststart", ok]);
  const b = measure(bad), g = measure(ok);
  assert.equal(fastStart(bad), false);
  assert.equal(fastStart(ok), true);
  assert.ok(b.black.length === 1 && b.black[0].start < 0.05 && Math.abs(b.black[0].end - 1) < 0.1);
  assert.ok(judge(b, { lufs: -14, sound: true }).some((f) => f.check === "sound" && f.level === "error"));
  assert.ok(g.lufs !== null && g.lufs > -40 && g.black.length === 0 && Math.abs(g.fps - 30) < 0.01);
});

test("qc does not call a line of text on a dark ground black", () => {
  const dark = join(tmp, "dark.mp4");
  capture("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "color=c=0x0A0A0B:s=1920x1080:r=30:d=2", "-vf", "drawbox=x=100:y=500:w=200:h=16:t=fill:color=white", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", dark]);
  assert.deepEqual(measure(dark).black, []);
});

test("spans closes an interval that runs to the end", () => {
  assert.deepEqual(spans("freeze_start: 2.5\n", "freeze", 9), [{ start: 2.5, end: 9 }]);
});

test("export.sh reaches the asked loudness, and mix.py keeps the full picture under a short voice", () => {
  const src = join(tmp, "long.mp4"), vo = join(tmp, "vo.wav"), mixed = join(tmp, "mixed.mp4"), out = join(tmp, "out.mp4");
  capture("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=320x180:r=30:d=6", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", src]);
  capture("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=f=300:d=4", "-af", "volume=-20dB", vo]);
  capture("python3", [join(ROOT, "plugins/music/skills/music/scripts/mix.py"), "--video", src, "--vo", vo, "-o", mixed]);
  assert.ok(Math.abs(mediaSeconds(mixed) - 6) < 0.1, `picture was cut to ${mediaSeconds(mixed)} s`);
  capture("bash", [join(ROOT, "tools/export.sh"), "square", mixed, out, "--lufs=-16"]);
  const m = measure(out);
  assert.equal(`${m.width}x${m.height}`, "1080x1080");
  assert.ok(m.lufs !== null && Math.abs(m.lufs + 16) <= 1, `${m.lufs} LUFS`);
});

test("an edited animatic is no longer ours to overwrite, and it tiles the scenes and escapes text", () => {
  const p = { title: "A <b>", slug: "a", template: "youtube-shorts", engine: "hyperframes", master: "short", deliverables: ["short"], duration: 5 } as Project;
  const html = animaticHtml(p, { scenes: [{ ...scene("one", 0, 2), text: ["<script>x"] }, scene("two", 2, 3)] });
  mkdirSync(join(tmp, "page/src"), { recursive: true });
  const page = join(tmp, "page/src/index.html");
  writeFileSync(page, html);
  assert.equal(isAnimatic(join(tmp, "page")), true);
  writeFileSync(page, html.replace("two", "my own scene")); // first line untouched, page edited
  assert.equal(isAnimatic(join(tmp, "page")), false);
  assert.ok(!html.includes("<script>x") && html.includes("&lt;script&gt;x"));
  assert.equal(html.match(/<section /g)?.length, 2);
  assert.ok(html.includes('data-duration="5"') && html.includes('data-width="1080"'));
});

test("every template names a workflow that has a plan", () => {
  for (const t of listTemplates()) {
    const { workflow } = readJson<{ workflow: string }>(join(ROOT, "templates", t, "template.json"));
    assert.ok(PLANS[workflow], `${t}: ${workflow}`);
    assert.ok(readJson<Storyboard>(join(ROOT, "templates", t, "storyboard.json")).scenes.length);
  }
  assert.match(planText("shorts", "projects/x"), /render\.ts projects\/x/);
});

test("switches do not swallow the project, and dates are local", () => {
  assert.deepEqual(args(["--paid", "projects/x", "--pad", "0.5"]), { _: ["projects/x"], paid: true, pad: "0.5" });
  assert.equal(today(new Date(2026, 0, 5, 0, 30)), "2026-01-05");
});

test("fal submits, polls, downloads, and never sends the key to another host", async () => {
  const real = globalThis.fetch;
  const seen: { url: string; auth?: string; body?: any }[] = [];
  let hostile = false;
  globalThis.fetch = (async (url: any, init: any = {}) => {
    url = String(url);
    seen.push({ url, auth: init.headers?.Authorization, body: init.body && JSON.parse(init.body) });
    const json = (o: unknown) => new Response(JSON.stringify(o));
    if (init.method === "POST") return json({ request_id: "r1", status_url: hostile ? "https://evil.example/s" : "https://queue.fal.run/fal-ai/flux/requests/r1/status", response_url: "https://queue.fal.run/fal-ai/flux/requests/r1" });
    if (url.endsWith("/status")) return json({ status: "COMPLETED" });
    if (url.startsWith("https://queue.fal.run")) return json({ images: [{ url: "https://v3b.fal.media/files/a.png" }], seed: 7 });
    return new Response("PNG");
  }) as typeof fetch;
  try {
    const ctx = { projectDir: tmp, outPath: join(tmp, "a.png"), env: { FAL_KEY: "k" }, log: () => {} };
    const job = { kind: "image" as const, provider: "fal", prompt: "a cup", out: "a.png", options: { image_size: "square" } };
    const r = await fal.generate(job, ctx);
    assert.equal(r.seed, 7);
    assert.equal(seen[0].url, "https://queue.fal.run/fal-ai/flux/schnell");
    assert.deepEqual(seen[0].body, { image_size: "square", prompt: "a cup" });
    assert.equal(seen.at(-1)!.auth, undefined);
    hostile = true;
    await assert.rejects(fal.generate(job, ctx), /unexpected host/);
    assert.ok(!seen.some((s) => s.url.includes("evil")));
    await assert.rejects(fal.generate({ ...job, kind: "video" }, ctx), /options\.model/);
  } finally { globalThis.fetch = real; }
});

test("elevenlabs builds each request as documented and writes the asked file type", async () => {
  const mp3 = join(tmp, "t.mp3");
  capture("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=d=1", "-c:a", "libmp3lame", mp3]);
  const { readFileSync } = await import("node:fs");
  const real = globalThis.fetch;
  const seen: { url: string; key: string; body: any }[] = [];
  globalThis.fetch = (async (url: any, init: any) => { seen.push({ url: String(url), key: init.headers["xi-api-key"], body: JSON.parse(init.body) }); return new Response(readFileSync(mp3)); }) as typeof fetch;
  try {
    const run = (kind: "voice" | "sfx" | "music", options: Record<string, unknown>) =>
      elevenlabs.generate({ kind, provider: "elevenlabs", prompt: "hi", out: "x.wav", options }, { projectDir: tmp, outPath: join(tmp, `${kind}.wav`), env: { ELEVENLABS_API_KEY: "k" }, log: () => {} });
    await run("voice", { voice_id: "v1" });
    await run("sfx", { seconds: 1 });
    await run("music", { seconds: 20 });
    await assert.rejects(run("voice", {}), /voice_id/);
    assert.match(seen[0].url, /\/v1\/text-to-speech\/v1\?/);
    assert.deepEqual(seen[1].body, { text: "hi", duration_seconds: 1, model_id: "eleven_text_to_sound_v2" });
    assert.deepEqual(seen[2].body, { prompt: "hi", music_length_ms: 20000, force_instrumental: true, model_id: "music_v1" });
    assert.ok(seen.every((s) => s.key === "k"));
    assert.ok(Math.abs(mediaSeconds(join(tmp, "music.wav")) - 1) < 0.1);
  } finally { globalThis.fetch = real; }
});

test("the scene voices are placed at their scene starts, and rebuilt when missing", () => {
  const dir = join(tmp, "proj");
  mkdirSync(join(dir, "generated-assets"), { recursive: true });
  const say = (id: string) => ({ generate: [{ kind: "voice" as const, provider: "kokoro", prompt: id, out: `generated-assets/vo-${id}.wav` }] });
  for (const id of ["a", "b"]) capture("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "sine=d=1", join(dir, `generated-assets/vo-${id}.wav`)]);
  const scenes = [{ ...scene("a", 0, 2), ...say("a") }, { ...scene("b", 2, 3), ...say("b") }];
  refreshVoice(dir, { audio: { vo: VO } } as Project, scenes);
  assert.ok(Math.abs(mediaSeconds(join(dir, VO)) - 5) < 0.05);
  const quiet = spans(capture("ffmpeg", ["-hide_banner", "-nostats", "-i", join(dir, VO), "-af", "silencedetect=n=-50dB:d=0.5", "-f", "null", "-"]).err, "silence", 5);
  assert.deepEqual(quiet.map((s) => [Math.round(s.start), Math.round(s.end)]), [[1, 2], [3, 5]]);
  // the storyboard moved after the voice was placed: the track is placed again
  writeFileSync(join(dir, "storyboard.json"), "{}");
  utimesSync(join(dir, "storyboard.json"), new Date(), new Date(Date.now() + 5000));
  refreshVoice(dir, { audio: { vo: VO } } as Project, [scenes[0], { ...scenes[1], duration: 5 }]);
  assert.ok(Math.abs(mediaSeconds(join(dir, VO)) - 7) < 0.05);
});

test("a fal job survives a bad poll, and an interrupted one is resumed, not paid for again", async () => {
  const real = globalThis.fetch;
  let submits = 0, failures = 1;
  const base = "https://queue.fal.run/fal-ai/flux/requests/r9";
  globalThis.fetch = (async (url: any, init: any = {}) => {
    url = String(url);
    const json = (o: unknown) => new Response(JSON.stringify(o));
    if (init.method === "POST") { submits++; return json({ request_id: "r9", status_url: `${base}/status`, response_url: base }); }
    if (url.endsWith("/status")) return failures-- > 0 ? new Response("bad gateway", { status: 502 }) : json({ status: "COMPLETED" });
    if (url === base) return json({ images: [{ url: "https://v3b.fal.media/b.png" }] });
    return new Response("PNG");
  }) as typeof fetch;
  try {
    const ctx = { projectDir: tmp, outPath: join(tmp, "b.png"), env: { FAL_KEY: "k", FAL_RETRY_MS: "1" }, log: () => {} };
    const job = { kind: "image" as const, provider: "fal", prompt: "a cup", out: "b.png" };
    await fal.generate(job, ctx);
    assert.equal(submits, 1);
    failures = 99;
    await assert.rejects(fal.generate(job, ctx), /502/);
    failures = 0;
    await fal.generate(job, ctx);
    assert.equal(submits, 2); // the second job was resumed
    assert.ok(!existsSync(join(tmp, "b.png.fal.json")));
  } finally { globalThis.fetch = real; }
});
