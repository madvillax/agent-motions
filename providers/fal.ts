// Any image, video or audio model on fal.ai, through its queue API. Paid per run: https://fal.ai/models
// Image: { kind: "image", provider: "fal", prompt: "...", out: "generated-assets/hero.png" }           (FLUX schnell)
// Video: { kind: "video", provider: "fal", prompt: "...", input: "generated-assets/hero.png", out: "generated-assets/hero.mp4",
//          options: { model: "fal-ai/kling-video/v2.5-turbo/pro/image-to-video", duration: "5" } }
// options.model picks the model; every other option is sent as model input, named as on its API page.
// options.input_field renames the field that carries job.input (default image_url).
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import type { Provider } from "./types.ts";

const MIME: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".mp4": "video/mp4", ".wav": "audio/wav", ".mp3": "audio/mpeg" };
const POLL_MS = 3000, TIMEOUT_MS = 20 * 60 * 1000, RETRIES = 5;

/** The first media file in a result: images[0], image, video, audio or audio_file. */
export function mediaUrl(r: Record<string, any>): string | undefined {
  return r.images?.[0]?.url ?? r.image?.url ?? r.video?.url ?? r.audio?.url ?? r.audio_file?.url;
}

const provider: Provider = {
  id: "fal",
  kinds: ["image", "video", "voice", "music", "sfx"],
  description: "image, video and audio models on fal.ai (FLUX, Kling and others)",
  requiredEnv: ["FAL_KEY"],
  local: false,
  async generate(job, ctx) {
    const { model: chosen, input_field = "image_url", ...input } = (job.options ?? {}) as Record<string, any>;
    const model = chosen ?? (job.kind === "image" ? "fal-ai/flux/schnell" : undefined);
    if (!model) throw new Error(`fal needs options.model for ${job.kind} (pick one at https://fal.ai/models)`);
    if (job.prompt) input.prompt = job.prompt;
    if (job.input) {
      const type = MIME[extname(job.input).toLowerCase()];
      if (!type) throw new Error(`fal: cannot send ${job.input}`);
      input[input_field] = `data:${type};base64,${readFileSync(join(ctx.projectDir, job.input)).toString("base64")}`;
    }
    const retryMs = Number(ctx.env.FAL_RETRY_MS ?? 2000);
    const headers = { Authorization: `Key ${ctx.env.FAL_KEY}`, "Content-Type": "application/json" };
    const call = async (url: string, init?: RequestInit): Promise<Record<string, any>> => {
      // status and result URLs come from the response; the key must never follow them off fal
      if (new URL(url).host !== "queue.fal.run") throw new Error(`fal: unexpected host in ${url}`);
      const res = await fetch(url, { ...init, headers });
      const text = await res.text();
      if (!res.ok) throw new Error(`fal ${res.status}: ${text.slice(0, 400)}`);
      return JSON.parse(text);
    };

    // reading a result is free to repeat, so ride out a dropped connection or a 5xx
    const read = async (url: string) => {
      for (let n = 1; ; n++) {
        try { return await call(url); }
        catch (e) {
          if (n >= RETRIES || /^fal(: unexpected| 4(?!08|29)\d\d)/.test((e as Error).message)) throw e;
          await new Promise((r) => setTimeout(r, n * retryMs));
        }
      }
    };

    // The submitted job is noted next to the output until its file is here: a run that stops halfway is
    // picked up again by the next one instead of being paid for twice.
    const body = JSON.stringify(input), note = `${ctx.outPath}.fal.json`;
    const key = createHash("sha256").update(model + body).digest("hex");
    const open = existsSync(note) ? JSON.parse(readFileSync(note, "utf8")) : null;
    const resumed = open?.key === key;
    const queued = resumed ? open : { ...(await call(`https://queue.fal.run/${model}`, { method: "POST", body })), key };
    if (!resumed) writeFileSync(note, JSON.stringify({ key, request_id: queued.request_id, status_url: queued.status_url, response_url: queued.response_url }));
    ctx.log(`fal ${model}: ${resumed ? "picking up " : ""}${queued.request_id}`);
    for (const end = Date.now() + TIMEOUT_MS; ;) {
      const s = await read(queued.status_url);
      if (s.error) { rmSync(note, { force: true }); throw new Error(`fal: ${s.error}`); }
      if (s.status === "COMPLETED") break;
      if (Date.now() > end) throw new Error(`fal: still ${s.status} after 20 min; request ${queued.request_id}`);
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
    const result = await read(queued.response_url);
    const url = mediaUrl(result);
    if (!url) throw new Error(`fal: no media in the result (${Object.keys(result).join(", ")})`);
    const file = await fetch(url);
    if (!file.ok) throw new Error(`fal: download failed (${file.status})`);
    const bytes = Buffer.from(await file.arrayBuffer());

    // models choose their own container, so convert when the storyboard asked for another
    const got = extname(new URL(url).pathname).toLowerCase().replace(".jpeg", ".jpg"), want = extname(ctx.outPath).toLowerCase().replace(".jpeg", ".jpg");
    if (!got || got === want) writeFileSync(ctx.outPath, bytes);
    else {
      const tmp = mkdtempSync(join(tmpdir(), "fal-"));
      try {
        writeFileSync(join(tmp, `in${got}`), bytes);
        const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", join(tmp, `in${got}`), ctx.outPath], { encoding: "utf8" });
        if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
      } finally { rmSync(tmp, { recursive: true, force: true }); }
    }
    rmSync(note, { force: true });
    return { file: ctx.outPath, model, seed: result.seed, license: `fal.ai terms and the licence of ${model}` };
  },
};
export default provider;
