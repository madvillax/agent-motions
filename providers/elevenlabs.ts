// Voice, music and sound effects from ElevenLabs. Paid per use; commercial use needs a paid plan.
// Voice: { kind: "voice", provider: "elevenlabs", prompt: "Line", out: "generated-assets/vo-hook.wav", options: { voice_id: "..." } }
// Music: { kind: "music", provider: "elevenlabs", prompt: "minimal pluck, 120 BPM", out: "assets/audio/music.wav", options: { seconds: 30 } }
// SFX:   { kind: "sfx", provider: "elevenlabs", prompt: "soft whoosh", out: "assets/audio/whoosh.wav", options: { seconds: 1 } }
// Other options are sent as they are (model_id, voice_settings, prompt_influence, ...).
import { spawnSync } from "node:child_process";
import type { Provider } from "./types.ts";

const API = "https://api.elevenlabs.io/v1";

const provider: Provider = {
  id: "elevenlabs",
  kinds: ["voice", "music", "sfx"],
  description: "ElevenLabs voice-over, music and sound effects",
  requiredEnv: ["ELEVENLABS_API_KEY"],
  local: false,
  async generate(job, ctx) {
    if (!job.prompt) throw new Error("elevenlabs needs job.prompt");
    const { voice_id, seconds, ...rest } = (job.options ?? {}) as Record<string, any>;
    let path: string, body: Record<string, unknown>, model: string;
    if (job.kind === "voice") {
      if (!voice_id) throw new Error("elevenlabs voice needs options.voice_id (from your ElevenLabs voice library)");
      path = `text-to-speech/${encodeURIComponent(voice_id)}`;
      model = String(rest.model_id ?? "eleven_multilingual_v2");
      body = { text: job.prompt, ...rest, model_id: model };
    } else if (job.kind === "sfx") {
      path = "sound-generation";
      model = String(rest.model_id ?? "eleven_text_to_sound_v2");
      body = { text: job.prompt, ...(seconds ? { duration_seconds: Number(seconds) } : {}), ...rest, model_id: model };
    } else if (job.kind === "music") {
      path = "music";
      model = String(rest.model_id ?? "music_v1");
      body = { prompt: job.prompt, music_length_ms: Math.round(Number(seconds ?? 30) * 1000), force_instrumental: true, ...rest, model_id: model };
    } else throw new Error(`elevenlabs does not make ${job.kind}`);

    const res = await fetch(`${API}/${path}?output_format=mp3_44100_128`, {
      method: "POST",
      headers: { "xi-api-key": ctx.env.ELEVENLABS_API_KEY!, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`elevenlabs ${res.status}: ${(await res.text()).slice(0, 400)}`);
    const mp3 = Buffer.from(await res.arrayBuffer());
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "mp3", "-i", "pipe:0", "-ar", "48000", ctx.outPath], { input: mp3 });
    if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
    return { file: ctx.outPath, model: voice_id ? `${model} ${voice_id}` : model, license: "ElevenLabs terms; commercial use on paid plans" };
  },
};
export default provider;
