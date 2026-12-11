// The operating system's text-to-speech voice for a language: macOS `say`, Linux `espeak-ng`.
// Used by the system-tts provider and `check-script.ts --speak`. Scratch quality only.
import { spawnSync } from "node:child_process";

/** macOS voices for a language code ("hi", "hi-IN", "en_GB"), from `say -v ?`. */
export function macVoices(lang: string): string[] {
  const r = spawnSync("say", ["-v", "?"], { encoding: "utf8" });
  if (r.status !== 0) return [];
  const want = lang.replace("-", "_").toLowerCase();
  const out: string[] = [];
  for (const line of r.stdout.split("\n")) {
    // "Lekha               hi_IN    # नमस्ते, मेरा नाम लेखा है।"  (names may contain spaces and brackets)
    const m = line.match(/^(.+?)\s+([a-z]{2,3}_[A-Z0-9]{2,3})\s+#/);
    if (!m) continue;
    const locale = m[2].toLowerCase();
    if (locale === want || locale.startsWith(want + "_")) out.push(m[1].trim());
  }
  return out;
}

export interface SpeakArgs { cmd: "say" | "espeak-ng"; args: string[]; voice: string }

/**
 * Command line to speak `text` into `out` (AIFF on macOS, WAV on Linux).
 * `voice` wins over `lang`; with neither, the system default voice is used.
 */
export function speakCommand(text: string, out: string, o: { lang?: string; voice?: string; wordsPerMinute?: number } = {}): SpeakArgs {
  if (process.platform === "darwin") {
    let voice = o.voice ?? "";
    if (!voice && o.lang && !/^en\b/i.test(o.lang)) {
      voice = macVoices(o.lang)[0] ?? "";
      if (!voice) throw new Error(`no macOS voice for "${o.lang}"; add one in System Settings > Accessibility > Spoken Content > System voice > Manage Voices`);
    }
    const args = ["-o", out];
    if (voice) args.push("-v", voice);
    if (o.wordsPerMinute) args.push("-r", String(o.wordsPerMinute));
    return { cmd: "say", args: [...args, text], voice: voice || "default" };
  }
  const voice = o.voice ?? o.lang ?? "";
  const args = ["-w", out];
  if (voice) args.push("-v", voice);
  if (o.wordsPerMinute) args.push("-s", String(o.wordsPerMinute));
  return { cmd: "espeak-ng", args: [...args, text], voice: voice || "default" };
}
