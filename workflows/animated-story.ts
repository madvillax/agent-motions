// Animated story: 2D or 3D characters, narration, scored music.
import { ASSETS, BOARD, BRIEF, CAPTIONS, RENDER, SCRIPT, SOUND, build, main } from "./lib.ts";
import type { Workflow } from "./lib.ts";

export const workflow: Workflow = {
  id: "animated-story",
  title: "Animated story (characters, narration, score)",
  template: "animated-stories",
  defaults: { engine: "anidoodle", style: "cartoon", master: "short", deliverables: ["short", "long"], duration: 60 },
  stages: [
    BRIEF,
    { ...SCRIPT, do: ["Want -> obstacle -> turn -> change", "One character, one want"] },
    { name: "Characters", skills: ["motion-studio:character-animation"], do: ["Character sheet: turnaround, expressions, colours", "Build or generate the rig once; reuse everywhere"], produces: ["assets/characters/<name>/sheet.md"] },
    BOARD,
    ASSETS,
    SOUND,
    build(["anidoodle:anidoodle", "motion-studio:2d-animation", "blender-3d:ricks-clips-studio", "motion-studio:3d-animation"], ["anidoodle for hand-drawn 2D; Ricks Clips studio for 2.5D; Baku or Blender for 3D"]),
    { ...CAPTIONS, do: ["Word timings also drive lip-sync"] },
    RENDER,
  ],
};

if (import.meta.main) main(workflow);
