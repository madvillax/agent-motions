// 3-15 min horizontal explainers, documentaries and tutorials.
import { ASSETS, BOARD, BRIEF, CAPTIONS, COPY, RENDER, RESEARCH, SCRIPT, SOUND, build, main } from "./lib.ts";
import type { Workflow } from "./lib.ts";

export const workflow: Workflow = {
  id: "longform",
  title: "Longform video (chaptered explainer / documentary)",
  template: "youtube-longform",
  defaults: { engine: "hyperframes", style: "documentary", master: "long", deliverables: ["long", "short"], duration: 300 },
  stages: [
    BRIEF,
    RESEARCH,
    { ...SCRIPT, do: ["Question -> model -> examples -> so what", "Chapters every 60-120 s", "~145 words per minute", "Cite every claim as [S1]; check, score, rewrite"] },
    { ...BOARD, do: ["Storyboard per chapter; reuse set pieces", "Change something on screen every 3-5 s"] },
    ASSETS,
    { ...SOUND, do: ["Low beds under narration (-16 LUFS target)", "Stings between chapters"] },
    build(["hyperframes:hyperframes", "motion-studio:2d-animation", "motion-studio:motion-design"], ["Build chapter by chapter; render each chapter as its own file, then join"]),
    { ...CAPTIONS, do: ["long preset; upload .srt/.vtt rather than burning in", "Cut 2-3 vertical clips from the strongest moments"] },
    RENDER,
    { ...COPY, do: ["YouTube title, description with sources, chapters and thumbnail text", "Posts for the clips"] },
  ],
};

if (import.meta.main) main(workflow);
