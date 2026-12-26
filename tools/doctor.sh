#!/usr/bin/env bash
# Check what this machine can render. Prints a status per engine; never prints secret values.
set -u
ok=0; warn=0
pass() { printf "  \033[32m✓\033[0m %-22s %s\n" "$1" "$2"; ok=$((ok+1)); }
miss() { printf "  \033[33m✗\033[0m %-22s %s\n" "$1" "$2"; warn=$((warn+1)); }
have() { command -v "$1" >/dev/null 2>&1; }

echo "Core"
if have node; then
  v=$(node -v); major=${v#v}; major=${major%%.*}
  if node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=18)?0:1)'; then pass node "$v"
  else miss node "$v (need 22.18+ to run the .ts scripts)"; fi
else miss node "install Node 22.18+ (brew install node)"; fi
have npx    && pass npx "$(npx -v)"                      || miss npx "comes with node"
have ffmpeg && pass ffmpeg "$(ffmpeg -version | head -1 | awk '{print $3}')" || miss ffmpeg "brew install ffmpeg (6.1+)"
have ffprobe && pass ffprobe "found"                     || miss ffprobe "comes with ffmpeg"
if have python3 && python3 -c 'import sys; sys.exit(sys.version_info < (3,10))'; then pass python3 "$(python3 -V | awk '{print $2}')"
else miss python3 "$(python3 -V 2>/dev/null | awk '{print $2}') - ffmpeg-skill needs 3.10+ (brew install python@3.12)"; fi
have uv     && pass uv "runs the caption, music and voice scripts" || miss uv "curl -LsSf https://astral.sh/uv/install.sh | sh"
have git    && pass git "$(git --version | awk '{print $3}')" || miss git "needed by tools/sync-skills.py"

echo "Browser rendering (HyperFrames, anidoodle, Remotion, Three.js)"
chrome=""
for c in "$HOME/.cache/hyperframes" "$HOME/.cache/puppeteer" "$HOME/.cache/ms-playwright" "$HOME/Library/Caches/ms-playwright"; do
  ls "$c" 2>/dev/null | grep -qi chrom && chrome="$c"
done
[ -d "/Applications/Google Chrome.app" ] && chrome="Google Chrome"
have google-chrome && chrome="google-chrome"
if [ -n "$chrome" ]; then pass chrome "$chrome"; else printf "  · %-22s %s\n" chrome "HyperFrames downloads one on the first render"; fi
have bun && pass bun "$(bun -v)" || miss bun "optional (brew install oven-sh/bun/bun)"

echo "3D / Baku (headless Blender)"
if have ba; then
  pass ba "$(ba --version 2>/dev/null | head -1)"
  if [ -f "$HOME/.claude/skills/baku/SKILL.md" ] || [ -f "$HOME/.agents/skills/baku/SKILL.md" ]; then pass "baku skill" "installed"
  else miss "baku skill" "cp -R ~/.local/share/baku/current/skills/baku ~/.claude/skills/"; fi
else miss ba "curl -fsSL https://anoma.ly/release/baku/cli/stable/install | sh (else 3D uses Three.js)"; fi

echo "2D / maths"
have manim && pass manim "$(manim --version 2>/dev/null | head -1)" || printf "  · %-22s %s\n" manim "optional: uv tool install manim"

echo "Paid AI models (optional)"
[ -f .env ] && set -a && . ./.env && set +a
for k in FAL_KEY ELEVENLABS_API_KEY; do
  if [ -n "${!k:-}" ]; then pass "$k" "set"; else printf "  · %-22s %s\n" "$k" "not set"; fi
done

echo
echo "$ok ok, $warn missing"
