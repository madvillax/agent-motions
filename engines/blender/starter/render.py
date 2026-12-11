"""Headless render for scripts/render.ts:
    blender -b scene.blend -P render.py -- <out.mp4> <width> <height> <fps> [samples]
Renders a PNG sequence next to the output (resumable), then encodes it with ffmpeg.
"""
import os
import subprocess
import sys

import bpy

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
out = os.path.abspath(argv[0] if argv else "master.mp4")
W, H, FPS = (int(argv[i]) if len(argv) > i else d for i, d in ((1, 1920), (2, 1080), (3, 30)))
SAMPLES = int(argv[4]) if len(argv) > 4 else 128

scene = bpy.context.scene
r = scene.render
r.resolution_x, r.resolution_y, r.resolution_percentage = W, H, 100
r.fps, r.fps_base = FPS, 1
r.use_motion_blur = True
r.image_settings.file_format = "PNG"
r.image_settings.color_mode = "RGB"
r.use_overwrite = False          # resume: skip frames already on disk
r.use_placeholder = True

if r.engine == "CYCLES":
    scene.cycles.samples = SAMPLES
    scene.cycles.use_denoising = True
try:
    scene.view_settings.view_transform = "AgX"
except TypeError:
    scene.view_settings.view_transform = "Filmic"  # Blender < 4.0

frames_dir = os.path.splitext(out)[0] + "_frames"
os.makedirs(frames_dir, exist_ok=True)
r.filepath = os.path.join(frames_dir, "f_")
bpy.ops.render.render(animation=True)

subprocess.run([
    "ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-start_number", str(scene.frame_start),
    "-i", os.path.join(frames_dir, "f_%04d.png"),
    "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out,
], check=True)
print(f"rendered {out}")
