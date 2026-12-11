// A workflow = a template + defaults + ordered stages, each naming the skills an agent
// loads and the files it produces. Running a workflow file creates the project and
// prints the stage plan; agents then work through it stage by stage.
import { join } from "node:path";
import { createProject } from "../scripts/create-project.ts";
import { ROOT, args } from "../scripts/lib/project.ts";
import type { Engine, FormatName } from "../scripts/lib/project.ts";

export interface Stage {
  name: string;
  skills: string[]; // plugin:skill names (also readable at .agents/skills/<skill>)
  do: string[];
  produces: string[];
  command?: string; // repo command for this stage, with <project> placeholder
}

export interface Workflow {
  id: string;
  title: string;
  template: string;
  defaults: { engine?: Engine; style?: string; master?: FormatName; deliverables?: FormatName[]; duration?: number };
  stages: Stage[];
}

export const BRIEF: Stage = {
  name: "Brief",
  skills: ["motion-studio:video-director"],
  do: ["Settle audience, goal, length, platforms, brand inputs", "Fill brief.md; ask once for anything truly missing"],
  produces: ["brief.md"],
};
export const RESEARCH: Stage = {
  name: "Research",
  skills: ["motion-studio:research"],
  do: ["List the questions the script must answer", "Open and read every source; 2 independent sources per number", "Mark each claim verified / unverified / disputed / cut"],
  produces: ["research.md"],
};
export const SCRIPT: Stage = {
  name: "Script",
  skills: ["motion-studio:script-writing"],
  do: ["Write VO + on-screen copy with timings; three hook options", "Check, score against the rubric, rewrite; hear it with --speak"],
  produces: ["script.md"],
  command: "node scripts/check-script.ts <project>",
};
export const COPY: Stage = {
  name: "Copy",
  skills: ["motion-studio:content-writing"],
  do: ["Posts, captions, ad copy and YouTube packaging from the approved script", "One file per piece in copy/, each within its platform's limits"],
  produces: ["copy/*.md"],
  command: "node scripts/check-script.ts <project>",
};
export const BOARD: Stage = {
  name: "Storyboard",
  skills: ["motion-studio:storyboarding", "motion-studio:cinematography"],
  do: ["Scenes that tile the timeline; engine + assets + generate jobs per scene", "3-6 key frames; show before building"],
  produces: ["storyboard.json", "stills/keyframe-*.png"],
  command: "node scripts/validate.ts <project>",
};
export const ASSETS: Stage = {
  name: "Assets",
  skills: ["hyperframes:media-use"],
  do: ["Run generate jobs; make manual ones", "Log licenses"],
  produces: ["generated-assets/*", "generated-assets/manifest.json"],
  command: "node scripts/generate-assets.ts <project>",
};
export const SOUND: Stage = {
  name: "Music & sound",
  skills: ["music:music"],
  do: ["Pick/generate a licensed track", "beats.py grid; re-time scenes to downbeats", "fit.py to length"],
  produces: ["assets/audio/music.wav", "assets/audio/music.beats.json", "assets/audio/LICENSES.md"],
};
export const CAPTIONS: Stage = {
  name: "Captions",
  skills: ["captions:captions"],
  do: ["Transcribe the VO stem with --script", "captions.py preset; burned in by render"],
  produces: ["generated-assets/words.json", "generated-assets/words.pages.json"],
};
export const RENDER: Stage = {
  name: "Still, render, deliver",
  skills: ["motion-studio:quality-control"],
  do: ["Render 3 test stills and look at them", "Draft render, review, final render", "QA every deliverable"],
  produces: ["output/<slug>/*.mp4"],
  command: "node scripts/render.ts <project> --quality delivery",
};

export function build(skills: string[], extra: string[] = []): Stage {
  return { name: "Build", skills, do: ["Build scene by scene in src/; still each scene before the next", ...extra], produces: ["src/*"], command: "node scripts/preview.ts <project>" };
}

export function printPlan(w: Workflow, projectPath?: string): void {
  const rel = projectPath ? projectPath.replace(ROOT + "/", "") : "<project>";
  console.log(`\n${w.title}  (template: ${w.template})`);
  w.stages.forEach((s, i) => {
    console.log(`\n${i + 1}. ${s.name}`);
    console.log(`   skills:   ${s.skills.join(", ")}`);
    for (const d of s.do) console.log(`   - ${d}`);
    console.log(`   produces: ${s.produces.join(", ")}`);
    if (s.command) console.log(`   run:      ${s.command.replaceAll("<project>", rel)}`);
  });
  console.log("");
}

/** Entry point shared by every workflow file: `node workflows/<id>.ts <name> [--title ..] [--style ..]` */
export function main(w: Workflow): void {
  const a = args();
  const name = a._[0];
  if (!name) {
    printPlan(w);
    console.log(`usage: node workflows/${w.id}.ts <project-name> [--title "..."] [--style ...] [--engine ...] [--duration n]`);
    return;
  }
  const d = w.defaults;
  const dir = createProject(name, {
    template: w.template,
    ...(d.engine ? { engine: d.engine } : {}),
    ...(d.style ? { style: d.style } : {}),
    ...(d.master ? { master: d.master } : {}),
    ...(d.deliverables ? { deliverables: d.deliverables.join(",") } : {}),
    ...(d.duration ? { duration: String(d.duration) } : {}),
    ...a,
  });
  console.log(`created ${join(dir)}`);
  printPlan(w, dir);
}
