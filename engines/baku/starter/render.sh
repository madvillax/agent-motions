#!/usr/bin/env bash
# Headless render for scripts/render.ts:
#   [BAKU_DEVICE=AUTO|GPU|CPU] bash render.sh <out.mp4> <width> <height> <fps> <samples> [session]
# Renders src/scene.blend through Baku into <out>_frames/ (resumable), then encodes the master with
# ffmpeg at CRF 16, the same as the blender engine. Uses its own "<session>-render" Baku session, so
# it renders what is saved on disk and never disturbs the session an agent is editing in.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
out="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
W=${2:-1920}; H=${3:-1080}; FPS=${4:-30}; SAMPLES=${5:-128}
session="${6:-$(basename "$(dirname "$here")")}-render"
blend="$here/scene.blend"
[ -f "$blend" ] || { echo "no $blend - build the scene and session.save it there first" >&2; exit 1; }
frames="${out%.*}_frames"
mkdir -p "$frames"

device="${BAKU_DEVICE:-AUTO}"   # AUTO (the scene's device), GPU or CPU; time a few frames of each first
params=$(printf '{"blend":"%s","frames_dir":"%s","width":%d,"height":%d,"fps":%d,"samples":%d,"device":"%s"}' \
  "$blend" "$frames" "$W" "$H" "$FPS" "$SAMPLES" "$device")
# Inline code, not --path: a script path must sit under --root, and root is the frames folder in output/.
ba --session "$session" script.run --code "$(cat "$here/render.js")" --root "$frames" --params "$params" --timeout_ms 86400000
ba --session "$session" session.shutdown >/dev/null || true   # free the GPU

start=$(ls "$frames" | sed -n 's/^frame_\([0-9]*\)\.png$/\1/p' | sort -n | head -1)
ffmpeg -v error -y -framerate "$FPS" -start_number "$((10#$start))" -i "$frames/frame_%04d.png" \
  -c:v libx264 -crf 16 -preset slow -pix_fmt yuv420p -movflags +faststart "$out"
echo "rendered $out"
