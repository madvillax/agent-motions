// The stage plan for each kind of video: what to do, which skills to load, what each stage leaves behind.
// template.json names its workflow; create-project prints that plan.
export interface Stage { name: string; skills: string[]; do: string; produces: string; run?: string }

const BRIEF: Stage = { name: "Brief", skills: ["motion-studio:video-director"], do: "Audience, goal, length, platforms, brand inputs. Ask once for what is truly missing", produces: "brief.md" };
const PITCH: Stage = { ...BRIEF, skills: ["motion-studio:video-director", "motion-studio:product-marketing"], do: "One audience, pain, promise, proof, action. Collect logo, colours, real product screens" };
const RESEARCH: Stage = { name: "Research", skills: ["motion-studio:research"], do: "Open and read every source; two independent sources per number", produces: "research.md" };
const SCRIPT: Stage = { name: "Script", skills: ["motion-studio:script-writing"], do: "Three hook options, VO and on-screen copy with timings; check, score, rewrite", produces: "script.md", run: "node scripts/check-script.ts <project>" };
const BOARD: Stage = { name: "Storyboard", skills: ["motion-studio:storyboarding", "motion-studio:cinematography"], do: "Scenes that tile the timeline, with text and generate jobs. Refresh the animatic and look at it", produces: "storyboard.json", run: "node scripts/animatic.ts <project>" };
const ASSETS: Stage = { name: "Assets", skills: ["hyperframes:media-use"], do: "Run generate jobs (one voice job per scene), then fit scenes to the voice", produces: "generated-assets/", run: "node scripts/generate-assets.ts <project> && node scripts/sync-timing.ts <project> --apply" };
const SOUND: Stage = { name: "Music and sound", skills: ["music:music"], do: "Licensed or generated track, beat grid, fit to length, SFX on cue", produces: "assets/audio/" };
const CAPTIONS: Stage = { name: "Captions", skills: ["captions:captions"], do: "Transcribe the VO stem with the script, make pages; render.ts burns them in", produces: "generated-assets/words.pages.json" };
const RENDER: Stage = { name: "Render and QC", skills: ["motion-studio:quality-control"], do: "Look at test stills first. render.ts exports every format and runs qc.ts; open the contact sheet", produces: "output/<slug>/", run: "node scripts/render.ts <project> --quality delivery" };
const COPY: Stage = { name: "Copy", skills: ["motion-studio:content-writing"], do: "Posts, captions, ad copy, YouTube title and description", produces: "copy/*.md", run: "node scripts/check-script.ts <project>" };
const build = (skills: string[], what: string): Stage => ({ name: "Build", skills, do: `${what}. Replace the animatic scene by scene; still each scene before the next`, produces: "src/", run: "node scripts/preview.ts <project>" });

export const PLANS: Record<string, Stage[]> = {
  shorts: [BRIEF, SCRIPT, BOARD, ASSETS, SOUND, build(["hyperframes:hyperframes", "hyperframes:hyperframes-registry", "motion-studio:motion-design"], "Hook on screen from frame 1; text clear of the top 220 px and bottom 420 px"), CAPTIONS, RENDER],
  longform: [BRIEF, RESEARCH, SCRIPT, BOARD, ASSETS, SOUND, build(["hyperframes:hyperframes", "motion-studio:2d-animation", "motion-studio:motion-design"], "Chapter by chapter; something changes on screen every 3-5 s"), CAPTIONS, RENDER, COPY],
  "product-launch": [PITCH, SCRIPT, SOUND, BOARD, ASSETS, build(["launch-motion:product-launch-motion", "hyperframes:hyperframes", "motion-studio:motion-design"], "Real UI rebuilt in HTML, cursor, morphs, springs; the reveal lands on the drop"), CAPTIONS, RENDER, COPY],
  "animated-story": [BRIEF, SCRIPT, { name: "Characters", skills: ["motion-studio:character-animation"], do: "Character sheet, then one rig reused everywhere", produces: "assets/characters/" }, BOARD, ASSETS, SOUND, build(["anidoodle:anidoodle", "motion-studio:2d-animation", "motion-studio:3d-animation"], "anidoodle for hand-drawn 2D, Baku for 3D, Ricks Clips for 2.5D"), CAPTIONS, RENDER],
  marketing: [PITCH, SCRIPT, BOARD, ASSETS, SOUND, build(["hyperframes:hyperframes", "motion-studio:cinematography"], "Build the body once; hooks are swappable first scenes"), CAPTIONS, RENDER, COPY],
};

export function planText(workflow: string | undefined, project: string): string {
  const stages = PLANS[workflow ?? ""] ?? PLANS.shorts;
  return stages.map((s, i) => [
    `${i + 1}. ${s.name} -> ${s.produces}`,
    `   ${s.do}`,
    `   skills: ${s.skills.join(", ")}`,
    ...(s.run ? [`   run:    ${s.run.replaceAll("<project>", project)}`] : []),
  ].join("\n")).join("\n");
}
