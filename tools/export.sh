#!/usr/bin/env bash
# Platform delivery from a master render: resize, normalize loudness (two-pass), faststart.
# Usage: tools/export.sh <short|feed|square|long|long4k|cinema> <in.mp4> [out.mp4] [--fit|--crop] [--lufs=-14]
#   --fit  (default) letterbox onto a blurred copy of the frame, nothing cut off
#   --crop centre-crop to fill the frame
set -euo pipefail
preset="${1:-}"; in="${2:-}"
[ -z "$preset" ] || [ -z "$in" ] && { sed -n 2,5p "$0"; exit 1; }
mode="fit"; out=""; lufs="-14"
for a in "${@:3}"; do case "$a" in --fit) mode=fit;; --crop) mode=crop;; --lufs=*) lufs="${a#--lufs=}";; *) out="$a";; esac; done
case "$preset" in
  short)  W=1080 H=1920 FPS=30;;
  feed)   W=1080 H=1350 FPS=30;;
  square) W=1080 H=1080 FPS=30;;
  long)   W=1920 H=1080 FPS=30;;
  long4k) W=3840 H=2160 FPS=30;;
  cinema) W=1920 H=1080 FPS=24;;
  *) echo "unknown preset $preset"; exit 1;;
esac
[ -z "$out" ] && out="${in%.*}.$preset.mp4"

if [ "$mode" = crop ]; then
  vf="scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=${FPS}"
else
  vf="split[a][b];[a]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},boxblur=40:2[bg];[b]scale=${W}:${H}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2,setsar=1,fps=${FPS}"
fi

if ffprobe -v error -select_streams a -show_entries stream=index -of csv=p=0 "$in" | grep -q .; then
  # Pass 1 measures, pass 2 applies: one-pass loudnorm guesses as it goes and can miss the target.
  target="loudnorm=I=${lufs}:TP=-1.5:LRA=11"
  stats=$(ffmpeg -hide_banner -nostats -i "$in" -vn -af "${target}:print_format=json" -f null - 2>&1 | tr -d ' ",\t')
  val() { printf '%s\n' "$stats" | sed -n "s/^$1://p" | tail -1; }
  I=$(val input_i); TP=$(val input_tp); LRA=$(val input_lra); TH=$(val input_thresh); OFF=$(val target_offset)
  case "$I$TP$LRA$TH$OFF" in
    ""|*inf*) af="$target";;   # silent or too short to measure
    *) af="${target}:measured_I=${I}:measured_TP=${TP}:measured_LRA=${LRA}:measured_thresh=${TH}:offset=${OFF}:linear=true";;
  esac
  audio=(-af "$af" -c:a aac -b:a 192k -ar 48000)
else
  audio=(-an)
fi

ffmpeg -hide_banner -loglevel warning -y -i "$in" -filter_complex "$vf" \
  -c:v libx264 -profile:v high -preset slow -crf 18 -pix_fmt yuv420p \
  "${audio[@]}" -movflags +faststart "$out"
echo "$out"
