#!/usr/bin/env bash
# bash src/tools/tile.sh <out.jpg> <cols> <tile_width> img1 img2 ...   (no labels)
out="$1"; cols="$2"; w="$3"; shift 3; n=$#; rows=$(( (n + cols - 1) / cols )); args=()
for f in "$@"; do args+=(-i "$f"); done
fc=""; for i in $(seq 0 $((n-1))); do fc+="[$i:v]scale=${w}:-2[s$i];"; done
for i in $(seq 0 $((n-1))); do fc+="[s$i]"; done
ffmpeg -v error -y "${args[@]}" -filter_complex "${fc}xstack=inputs=${n}:grid=${cols}x${rows}:fill=black" -frames:v 1 "$out"
