// 30-60 s startup / product launch film with UI motion, 3D hero and beat-synced cuts.
import { ASSETS, BOARD, BRIEF, CAPTIONS, COPY, RENDER, SCRIPT, SOUND, build, main } from "./lib.ts";
import type { Workflow } from "./lib.ts";

export const workflow: Workflow = {
  id: "product-launch",
  title: "Product launch film (UI motion + hero shot + logo slam)",
  template: "product-launch",
  defaults: { engine: "hyperframes", style: "minimal-tech", master: "long4k", deliverables: ["long4k", "long", "short", "square"], duration: 45 },
  stages: [
    { ...BRIEF, skills: ["motion-studio:video-director", "motion-studio:product-marketing"], do: ["Who / pain / promise / proof / action", "Collect logo, colours, font, real product screens"] },
    { ...SCRIPT, do: ["Tension -> reveal on the drop -> 3 outcomes -> logo + CTA"] },
    BOARD,
    { ...SOUND, do: ["Choose the track first (100-124 BPM)", "Reveal on the first drop: fit.py --hit", "SFX: whooshes, UI clicks, logo impact"] },
    ASSETS,
    build(["launch-motion:product-launch-motion", "hyperframes:hyperframes", "motion-studio:motion-design", "motion-studio:3d-animation"], ["Rebuild real UI in HTML; cursor + morphs + springs", "Optional 3D hero via Baku, Blender or Three.js, rendered to a clip"]),
    { ...CAPTIONS, do: ["Burn captions only on the vertical cut"] },
    { ...RENDER, do: ["4K master, then 16:9 / 9:16 / 1:1 cut-downs", "6 s bumper and a silent GIF loop for the launch page"] },
    { ...COPY, do: ["Launch kit: X thread, LinkedIn post, Instagram caption, YouTube packaging, ad copy, newsletter"] },
  ],
};

if (import.meta.main) main(workflow);
