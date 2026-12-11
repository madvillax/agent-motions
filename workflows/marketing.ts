// Marketing / ad creative: one concept, many cut-downs and hook variants for testing.
import { ASSETS, BOARD, BRIEF, CAPTIONS, COPY, RENDER, SCRIPT, SOUND, build, main } from "./lib.ts";
import type { Workflow } from "./lib.ts";

export const workflow: Workflow = {
  id: "marketing",
  title: "Marketing creative (ads, UGC-style, hook variants)",
  template: "cinematic-ads",
  defaults: { engine: "hyperframes", style: "cinematic", master: "short", deliverables: ["short", "feed", "square", "long"], duration: 20 },
  stages: [
    { ...BRIEF, skills: ["motion-studio:video-director", "motion-studio:product-marketing"], do: ["One audience, one angle, one CTA", "Decide what is being tested: hook, angle or offer"] },
    { ...SCRIPT, do: ["3-5 hook variants on the same body", "UGC hooks: blender-3d:finn-x-blender-mcp references/ugc-hooks.md"] },
    BOARD,
    ASSETS,
    SOUND,
    build(["hyperframes:hyperframes", "motion-studio:cinematography", "genai-video:higgsfield-faceless-video"], ["Body built once; hooks as swappable first scenes"]),
    CAPTIONS,
    { ...RENDER, do: ["Render each hook variant", "Export 9:16, 4:5, 1:1, 16:9", "Name files <slug>.<hook>.<format>.mp4"] },
    { ...COPY, do: ["Ad copy per platform: three angles, not three wordings", "Captions for organic posts"] },
  ],
};

if (import.meta.main) main(workflow);
