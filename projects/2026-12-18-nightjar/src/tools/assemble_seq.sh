#!/usr/bin/env bash
# bash src/tools/assemble_seq.sh <frames_dir> <audio.wav> <out.mp4>
# Painted 3D sequence: fade up from black, cut to black at 25.2 s, grain, vignette, 2.2:1 letterbox.
set -euo pipefail
frames="$1"; audio="$2"; out="$3"; bar=107
ffmpeg -v error -y -framerate 30 -i "$frames/frame_%04d.png" -i "$audio" \
  -filter_complex "[0:v]fade=t=in:st=0:d=1.3,fade=t=out:st=25.17:d=0.07,noise=alls=6:allf=t+u,vignette=angle=PI/7,drawbox=x=0:y=0:w=iw:h=${bar}:color=black:t=fill,drawbox=x=0:y=ih-${bar}:w=iw:h=${bar}:color=black:t=fill,format=yuv420p[v];[1:a]apad[a]" \
  -map "[v]" -map "[a]" -shortest -c:v libx264 -crf 16 -preset slow -tune grain -c:a aac -b:a 256k -movflags +faststart "$out"
echo "wrote $out"
