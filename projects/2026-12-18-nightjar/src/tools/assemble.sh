#!/usr/bin/env bash
# Frames from Baku -> delivered MP4: film grain, light vignette, 2.2:1 letterbox, the mixed theme.
#   bash src/tools/assemble.sh <frames_dir> <audio.wav> <out.mp4>
set -euo pipefail
frames="$1"; audio="$2"; out="$3"
bar=107   # (1080 - 866) / 2: the painting's 2.2:1 frame inside 16:9
ffmpeg -v error -y -framerate 30 -i "$frames/frame_%04d.png" -i "$audio" \
  -filter_complex "[0:v]noise=alls=6:allf=t+u,vignette=angle=PI/7,drawbox=x=0:y=0:w=iw:h=${bar}:color=black:t=fill,drawbox=x=0:y=ih-${bar}:w=iw:h=${bar}:color=black:t=fill,format=yuv420p[v];[1:a]apad[a]" \
  -map "[v]" -map "[a]" -shortest -c:v libx264 -crf 16 -preset slow -tune grain -c:a aac -b:a 256k -movflags +faststart "$out"
echo "wrote $out"
