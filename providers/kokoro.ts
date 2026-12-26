// Natural voice-over on this machine with Kokoro-82M (Apache-2.0), through `hyperframes tts`. Free, no key.
// Job: { kind: "voice", provider: "kokoro", prompt: "Line to speak", out: "generated-assets/vo-hook.wav",
//        options: { voice: "af_heart", speed: 1.0, lang: "en-us" } }
// `npx hyperframes tts --list` names the voices; Hindi, Spanish, French, Italian, Japanese, Portuguese
// and Chinese work through `lang`. The first run sets up a Python environment and downloads the model.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import type { Provider } from "./types.ts";

const VENV = join(homedir(), ".cache/agent-motions/kokoro");
const PYTHON = join(VENV, "bin/python");

function run(cmd: string, args: string[], env = process.env) {
  const r = spawnSync(cmd, args, { encoding: "utf8", env });
  if (r.error) throw new Error(`${cmd}: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`${cmd} exited ${r.status}: ${(r.stderr || r.stdout).trim().slice(-400)}`);
}

function setUp(log: (m: string) => void) {
  const ready = () => existsSync(PYTHON) && spawnSync(PYTHON, ["-c", "import kokoro_onnx, soundfile"]).status === 0;
  if (ready()) return;
  log("setting up Kokoro once (about 130 MB, then a 350 MB model)");
  run("uv", ["venv", "-q", "--allow-existing", "--python", "3.12", VENV]);
  run("uv", ["pip", "install", "-q", "--python", PYTHON, "kokoro-onnx", "soundfile"]);
}

const provider: Provider = {
  id: "kokoro",
  kinds: ["voice"],
  description: "natural voice-over on this machine (Kokoro-82M); free, offline after the first run",
  requiredEnv: [],
  local: true,
  async generate(job, ctx) {
    if (!job.prompt) throw new Error("kokoro needs job.prompt (the text to speak)");
    const o = job.options ?? {};
    const voice = String(o.voice ?? "af_heart");
    setUp(ctx.log);
    const tmp = mkdtempSync(join(tmpdir(), "kokoro-"));
    try {
      const text = join(tmp, "line.txt"), raw = join(tmp, "line.wav");
      writeFileSync(text, job.prompt);
      const args = ["--yes", "hyperframes", "tts", "--text-file", text, "--voice", voice, "-o", raw];
      if (o.speed) args.push("--speed", String(o.speed));
      if (o.lang) args.push("--lang", String(o.lang));
      run("npx", args, { ...process.env, HYPERFRAMES_PYTHON: PYTHON });
      run("ffmpeg", ["-v", "error", "-y", "-i", raw, "-ar", "48000", "-ac", "1", ctx.outPath]);
    } finally { rmSync(tmp, { recursive: true, force: true }); }
    return { file: ctx.outPath, model: `kokoro-82m ${voice}`, license: "model Apache-2.0; output yours" };
  },
};
export default provider;
