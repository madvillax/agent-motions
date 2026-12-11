// Offline text-to-speech with the operating system voice: macOS `say`, Linux `espeak-ng`.
// Good for scratch voice-overs to time animation before a real voice is recorded or generated.
// Job: { kind: "voice", provider: "system-tts", prompt: "Line to speak", out: "generated-assets/vo.wav",
//        options: { voice: "Samantha", rate: 185 } }
// Other languages: options: { lang: "hi" } picks the system voice for it (macOS Lekha, espeak-ng "hi").
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { speakCommand } from "../../scripts/lib/system-voice.ts";
import type { Provider } from "../types.ts";

function run(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { stdio: ["ignore", "ignore", "inherit"] });
  if (r.status !== 0) throw new Error(`${cmd} exited ${r.status}`);
}

const provider: Provider = {
  id: "system-tts",
  kinds: ["voice"],
  description: "scratch voice-over with the OS voice (macOS say / espeak-ng); offline",
  requiredEnv: [],
  local: true,
  async generate(job, ctx) {
    if (!job.prompt) throw new Error("system-tts needs job.prompt (the text to speak)");
    const o = job.options ?? {};
    const tmp = mkdtempSync(join(tmpdir(), "tts-"));
    let voice = "default";
    try {
      const raw = join(tmp, process.platform === "darwin" ? "vo.aiff" : "vo.wav");
      const c = speakCommand(job.prompt, raw, {
        voice: o.voice ? String(o.voice) : undefined,
        lang: o.lang ? String(o.lang) : undefined,
        wordsPerMinute: o.rate ? Number(o.rate) : undefined,
      });
      run(c.cmd, c.args);
      run("ffmpeg", ["-v", "error", "-y", "-i", raw, "-ar", "48000", "-ac", "1", ctx.outPath]);
      voice = c.voice;
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
    return { file: ctx.outPath, model: `${process.platform === "darwin" ? "say" : "espeak-ng"} ${voice}`, license: "scratch only; replace before publishing" };
  },
};
export default provider;
