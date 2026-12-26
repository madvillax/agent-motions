// Draw the storyboard as a moving HyperFrames page, so a project renders before anything is built.
//   node scripts/animatic.ts <project>     # (re)writes src/index.html from storyboard.json + the brand
// create-project runs it for HyperFrames projects. The first line carries a hash of the page, so any edit
// by hand turns it into your page, and it is never overwritten again.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FORMATS, args, loadBrand, projectDir, readJson } from "./lib/project.ts";
import type { Brand, Project, Storyboard } from "./lib/project.ts";

const hash = (body: string) => createHash("sha256").update(body).digest("hex").slice(0, 16);
const seal = (body: string) => `<!-- animatic ${hash(body)}: generated from storyboard.json. Edit freely: a changed page is never regenerated -->\n${body}`;

const PLAIN: Brand = { name: "", colors: { background: "#0A0A0B", text: "#F5F5F4", accent: "#7C8CFF", muted: "#8A8A93" }, fonts: { display: "Inter", text: "Inter" } };
const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

export function isAnimatic(dir: string, src = "src"): boolean {
  const f = join(dir, src, "index.html");
  const m = existsSync(f) ? readFileSync(f, "utf8").match(/^<!-- animatic ([0-9a-f]{16}):.*-->\n([\s\S]*)$/) : null;
  return m !== null && hash(m[2]) === m[1];
}

export function animaticHtml(p: Project, sb: Storyboard, brand: Brand = PLAIN): string {
  const { width: w, height: h } = FORMATS[p.master];
  const tall = h > w, unit = Math.min(w, h) / 1080;
  const px = (n: number) => `${Math.round(n * unit)}px`;
  const scenes = sb.scenes.map((s, i) => {
    const lines = s.text?.length ? s.text : [s.id.replaceAll("-", " ")];
    return `      <section id="s${i}" class="clip" data-start="${s.start}" data-duration="${s.duration}" data-track-index="0">
        <div class="copy">${lines.map((l) => `<p class="line">${esc(l)}</p>`).join("")}</div>
        <p class="note">${esc(s.description)}</p>
      </section>`;
  }).join("\n");
  const cues = sb.scenes.map((s, i) => ({ sel: `#s${i}`, at: s.start, len: s.duration }));
  return seal(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${w}, height=${h}" />
    <title>${esc(p.title)}</title>
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; box-sizing: border-box; }
      html, body { width: ${w}px; height: ${h}px; overflow: hidden; background: ${brand.colors.background}; }
      #root { position: relative; width: 100%; height: 100%; color: ${brand.colors.text}; font-family: "${esc(brand.fonts.display)}", system-ui, sans-serif; }
      section { position: absolute; inset: 0; display: flex; flex-direction: column; justify-content: center; gap: ${px(56)}; padding: ${tall ? `${px(240)} ${px(90)} ${px(700)}` : `${px(90)} ${px(140)}`}; }
      .line { font-size: ${px(tall ? 112 : 104)}; font-weight: 700; line-height: 1.04; letter-spacing: -0.03em; overflow-wrap: anywhere; }
      .line + .line { margin-top: ${px(20)}; }
      .note { max-width: 32em; font-size: ${px(34)}; line-height: 1.4; color: ${brand.colors.muted}; border-left: ${px(6)} solid ${brand.colors.accent}; padding-left: ${px(28)}; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${p.duration}" data-width="${w}" data-height="${h}">
${scenes}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      // the first scene is on screen from frame 1: that frame is the cover on most platforms
      for (const { sel, at, len } of ${JSON.stringify(cues)}) {
        const enter = Math.min(0.5, len / 3);
        tl.fromTo(sel + " .line", { y: ${Math.round(60 * unit)}, opacity: at ? 0 : 1 }, { y: 0, opacity: 1, duration: enter, stagger: Math.min(0.12, enter / 4), ease: "power3.out" }, at);
        tl.fromTo(sel + " .note", { opacity: 0 }, { opacity: 1, duration: enter, ease: "power2.out" }, at + enter / 2);
        tl.fromTo(sel + " .copy", { scale: 1 }, { scale: 1.04, duration: len, ease: "none", transformOrigin: "0% 50%" }, at);
      }
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
`);
}

/** Write the animatic. Returns false (and leaves the file alone) when src/index.html was built by hand. */
export function writeAnimatic(dir: string): boolean {
  const p = readJson<Project>(join(dir, "project.json"));
  const src = join(dir, p.src ?? "src"), file = join(src, "index.html");
  if (existsSync(file) && !isAnimatic(dir, p.src)) return false;
  mkdirSync(src, { recursive: true });
  writeFileSync(file, animaticHtml(p, readJson<Storyboard>(join(dir, "storyboard.json")), p.brand ? loadBrand(p.brand) : undefined));
  return true;
}

if (import.meta.main) {
  const dir = projectDir(args()._[0]);
  const { engine } = readJson<Project>(join(dir, "project.json"));
  if (engine !== "hyperframes") { console.error(`animatics are for hyperframes projects; this one uses ${engine}`); process.exit(1); }
  console.log(writeAnimatic(dir) ? `✓ animatic written; look at it: node scripts/preview.ts ${dir}` : "src/index.html was edited by hand; left alone");
}
