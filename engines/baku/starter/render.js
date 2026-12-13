// Headless frame render for scripts/render.ts (called by render.sh, not by hand).
// params: { blend, width, height, fps, samples }. root (--root) is the frames folder.
// Renders only frames whose frame_####.png is missing, so a stopped render resumes where it stopped.
// The JS twin of engines/blender/starter/render.py; render.sh encodes the master with ffmpeg.
await ba.session.open({ path: params.blend });
const scene = C.scene;
const r = scene.render;
r.resolution_x = params.width;
r.resolution_y = params.height;
r.resolution_percentage = 100;
r.fps = params.fps;
r.fps_base = 1;
r.use_motion_blur = true;
scene.view_settings.view_transform = "AgX";
if (r.engine === "CYCLES") scene.cycles.use_denoising = true;

const pad = (n) => String(n).padStart(4, "0");
const missing = [];
for (let f = scene.frame_start; f <= scene.frame_end; f++) {
  if (!fs.exists(`frame_${pad(f)}.png`)) missing.push(f);
}

// Render each contiguous run of missing frames in one warm call.
const runs = [];
for (const f of missing) {
  const last = runs[runs.length - 1];
  if (last && last[1] === f - 1) last[1] = f;
  else runs.push([f, f]);
}
// Cycles device: AUTO keeps the scene's own (Blender's default is CPU). GPU is not always faster:
// on a base M4 (10 CPU / 8 GPU cores) Cycles ran ~19 s a frame on CPU and ~34 s on Metal at 1080p.
// EEVEE accepts only AUTO. A GPU request on a machine with no usable GPU falls back to AUTO.
let device = r.engine === "CYCLES" ? (params.device ?? "AUTO") : "AUTO";
async function sequence(a, b) {
  const opts = { out_dir: params.frames_dir, frame_start: a, frame_end: b,
    width: params.width, height: params.height, samples: params.samples, device };
  try {
    return await ba.render.sequence(opts);
  } catch (e) {
    if (device !== "GPU" || e.code !== "INVALID_STATE") throw e;
    device = "AUTO";
    return await ba.render.sequence({ ...opts, device });
  }
}
let rendered = 0;
const blank = [];
for (const [a, b] of runs) {
  const out = await sequence(a, b);
  rendered += out.frames_rendered;
  blank.push(...(out.blank_frames ?? []));
}
return {
  frame_start: scene.frame_start, frame_end: scene.frame_end,
  rendered, skipped: scene.frame_end - scene.frame_start + 1 - missing.length,
  engine: r.engine, device, blank_frames: blank,
};
