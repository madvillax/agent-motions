#!/usr/bin/env python3
"""Unpack the single-file Finn x Blender MCP bundle into real skill folders.

The bundle is one markdown file made of sections headed `## <ID> — <path>`,
each holding one fenced block with that file's contents. Cross references
inside it are written as `§ <ID>`; this script rewrites them into relative
paths so the unpacked files link to each other.

Usage:
    python3 -I tools/unpack-bundle.py <bundle.md> [<out_plugin_dir>]

Default output: plugins/blender-3d/skills/
  finn-x-blender-mcp/   router (SKILL.md), guide/ (G01-G11, W01-W09), references/ugc-hooks.md
  ricks-clips-studio/   SKILL.md, references/, library/, code/ (Remotion + R3F studio)
"""
import os
import re
import stat
import sys

HEADER = re.compile(r"^## ([A-Z][0-9]*) — (.+?)\s*$")
FENCE = re.compile(r"^(`{3,})")

FINN_DESC = (
    "Builds 4K 3D animations, motion-graphic widgets, Ricks Clips 2.5D/3D story shorts, "
    "Roblox/Minecraft Blender stories, and viral code animations using Blender MCP, "
    "Three.js/Remotion, and Claude. Use when the user types /finn-x-blender-mcp or asks to "
    "build a 3D animation, Ricks Clips style short, Roblox/Minecraft Blender story, 4K "
    "cutaway/x-ray/map/chart shot, UI widget, or Kurzgesagt/Infographics/Stickman coded "
    "animation. Do not use for editing existing footage, writing standalone scripts, "
    "one-off image generation, or ordinary chat."
)
RICKS_DESC = (
    "Ricks Clips studio: a working Remotion + react-three-fiber engine for 2.5D/3D story "
    "shorts (white-head 2D characters in 3D sets, camera takes, framing/logic gates, "
    "Lite/Full lighting, downtown/grocery/streetcar kits). Use when building a Ricks "
    "Clips style short or when finn-x-blender-mcp routes here."
)


def target_for(ident: str, bundle_path: str) -> str:
    """Map a bundle section to its path under the skills/ folder."""
    if ident == "R":
        return "finn-x-blender-mcp/SKILL.md"
    if ident == "H":
        return "finn-x-blender-mcp/references/ugc-hooks.md"
    if bundle_path.startswith("guide/"):
        return "finn-x-blender-mcp/" + bundle_path
    if bundle_path.startswith("ricks-clips-studio/"):
        return bundle_path
    raise ValueError(f"unmapped section {ident}: {bundle_path}")


def split(lines):
    """Yield (ident, bundle_path, body_lines) for every section."""
    starts = [(i, m) for i, l in enumerate(lines) if (m := HEADER.match(l))]
    for n, (i, m) in enumerate(starts):
        end = starts[n + 1][0] if n + 1 < len(starts) else len(lines)
        chunk = lines[i + 1 : end]
        ident, path = m.group(1), m.group(2)
        if ident == "H":  # plain markdown, no fence
            yield ident, path, [f"# {path}\n", "\n"] + chunk
            continue
        fences = [k for k, l in enumerate(chunk) if FENCE.match(l)]
        if len(fences) < 2:
            raise ValueError(f"section {ident} has no fenced body")
        yield ident, path, chunk[fences[0] + 1 : fences[-1]]


def main():
    bundle = sys.argv[1]
    out = sys.argv[2] if len(sys.argv) > 2 else os.path.join("plugins", "blender-3d", "skills")
    lines = open(bundle, encoding="utf-8").read().splitlines(keepends=True)

    sections = list(split(lines))
    where = {ident: target_for(ident, path) for ident, path, _ in sections}

    def relink(text: str, own: str) -> str:
        here = os.path.dirname(own)
        def sub(m):
            ident = m.group(1)
            if ident not in where:
                return m.group(0)
            return os.path.relpath(where[ident], here)
        return re.sub(r"§ ([A-Z][0-9]*)\b", sub, text)

    for ident, _path, body in sections:
        rel = where[ident]
        text = relink("".join(body), rel)
        if ident == "R":
            text = f"---\nname: finn-x-blender-mcp\ndescription: {FINN_DESC}\n---\n\n" + text
        elif rel == "ricks-clips-studio/SKILL.md":
            text = f"---\nname: ricks-clips-studio\ndescription: {RICKS_DESC}\n---\n\n" + text
        dest = os.path.join(out, rel)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        with open(dest, "w", encoding="utf-8") as f:
            f.write(text if text.endswith("\n") else text + "\n")
        if dest.endswith((".command", ".sh")):
            os.chmod(dest, os.stat(dest).st_mode | stat.S_IXUSR | stat.S_IXGRP | stat.S_IXOTH)
        print(f"{ident:>4}  {rel}")
    print(f"\n{len(sections)} files written under {out}")


if __name__ == "__main__":
    main()
