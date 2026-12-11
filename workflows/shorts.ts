// 15-60 s vertical shorts: Reels, TikTok, YouTube Shorts.
import { ASSETS, BOARD, BRIEF, CAPTIONS, RENDER, SCRIPT, SOUND, build, main } from "./lib.ts";
import type { Workflow } from "./lib.ts";

export const workflow: Workflow = {
  id: "shorts",
  title: "Vertical short (hook-first, captioned, beat-cut)",
  template: "youtube-shorts",
  defaults: { engine: "hyperframes", style: "motion-graphics", master: "short", deliverables: ["short"], duration: 30 },
  stages: [
    BRIEF,
    { ...SCRIPT, do: ["Hook on screen from frame 1 (0-3 s)", "30-75 spoken words", "One CTA"] },
    BOARD,
    ASSETS,
    SOUND,
    build(["hyperframes:hyperframes", "hyperframes:hyperframes-registry", "motion-studio:motion-design"], ["Keep text out of top 220 px / bottom 420 px"]),
    CAPTIONS,
    RENDER,
  ],
};

if (import.meta.main) main(workflow);
