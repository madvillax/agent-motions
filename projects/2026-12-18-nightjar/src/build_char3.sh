#!/usr/bin/env bash
# Rebuild the model-sheet character from the base mesh, stage by stage. Each stage saves a checkpoint in src/ck/.
#   bash src/build_char3.sh [session] [first stage 1-6]      e.g.  bash src/build_char3.sh nj3d 2
# Needs: ba (Baku, headless Blender), python3 with Pillow. Stage 1 needs src/char-clean.blend (the CC0 base character).
set -eo pipefail
P="$(cd "$(dirname "$0")" && pwd)"; S="${1:-nj3d}"; FROM="${2:-1}"; run() { echo "== $1"; bash "$P/tools/bar.sh" "$S" "$1" "$2" 600; }
[ "$FROM" -le 1 ] && run ch1_base.js  "{\"src\":\"$P/char-clean.blend\",\"save\":\"$P/ck/char3_1.blend\"}"          # proportions, landmarks
[ "$FROM" -le 2 ] && run ch2_suit.js  "{\"src\":\"$P/ck/char3_1.blend\",\"save\":\"$P/ck/char3_2.blend\"}"          # tuxedo, shirt, bow tie, shoes
[ "$FROM" -le 3 ] && run ch3a_lids.js "{\"src\":\"$P/ck/char3_2.blend\",\"save\":\"$P/ck/char3_3a.blend\"}"         # jaw, chin, hooded lids
[ "$FROM" -le 4 ] && { python3 "$P/tools/face_map.py" "$P/ck" "$P/tex/face_map.png"; run ch3b_face.js "{\"src\":\"$P/ck/char3_3a.blend\",\"save\":\"$P/ck/char3_3.blend\",\"map\":\"$P/tex/face_map.png\"}"; }   # painted face, eyes
[ "$FROM" -le 5 ] && run ch3c_hair.js "{\"src\":\"$P/ck/char3_3.blend\",\"save\":\"$P/ck/char3_4.blend\"}"          # ribbon hair
[ "$FROM" -le 6 ] && run ch4_rig.js   "{\"src\":\"$P/ck/char3_4.blend\",\"save\":\"$P/char3.blend\"}"               # shape keys, drivers, IK, pistol
echo "built $P/char3.blend"
