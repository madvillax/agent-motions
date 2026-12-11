// Placeholder provider: the asset is made by hand, by another skill (anidoodle, Blender,
// HyperFrames media-use) or by a provider not wired in yet. generate-assets lists it as a
// to-do with its prompt instead of failing, and validate.ts accepts it.
import { existsSync } from "node:fs";
import type { Provider } from "../types.ts";

const provider: Provider = {
  id: "manual",
  kinds: ["image", "video", "voice", "music", "sfx", "transcription"],
  description: "made by hand or by another skill; listed as a to-do until the file exists",
  requiredEnv: [],
  local: true,
  async generate(job, ctx) {
    if (existsSync(ctx.outPath)) return { file: ctx.outPath, model: "manual", license: "see assets/LICENSES.md" };
    ctx.log(`TODO ${job.kind} -> ${job.out}${job.prompt ? `\n      prompt: ${job.prompt}` : ""}`);
    throw new Error("manual asset not made yet");
  },
};
export default provider;
