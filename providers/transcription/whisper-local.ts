// Local word-level transcription with faster-whisper (via the captions skill script).
// Job: { kind: "transcription", provider: "whisper-local", input: "assets/audio/vo.wav",
//        out: "generated-assets/words.json", options: { model: "small", lang: "en", script: "script.txt" } }
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { ROOT } from "../../scripts/lib/project.ts";
import type { Provider } from "../types.ts";

const SCRIPT = join(ROOT, "plugins/captions/skills/captions/scripts/transcribe.py");

const provider: Provider = {
  id: "whisper-local",
  kinds: ["transcription"],
  description: "faster-whisper on this machine; word timings for captions, lip-sync and edits",
  requiredEnv: [],
  local: true,
  async generate(job, ctx) {
    if (!job.input) throw new Error("whisper-local needs job.input (audio or video file)");
    const o = job.options ?? {};
    const args = ["run", "-q", SCRIPT, join(ctx.projectDir, job.input), "-o", ctx.outPath, "--model", String(o.model ?? "small")];
    if (o.lang) args.push("--lang", String(o.lang));
    if (o.prompt) args.push("--prompt", String(o.prompt));
    if (o.script) args.push("--script", join(ctx.projectDir, String(o.script)));
    const r = spawnSync("uv", args, { stdio: "inherit" });
    if (r.status !== 0) throw new Error(`transcribe.py exited ${r.status}`);
    return { file: ctx.outPath, model: `faster-whisper ${o.model ?? "small"}`, license: "local output" };
  },
};
export default provider;
