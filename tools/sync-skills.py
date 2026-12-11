#!/usr/bin/env python3
"""Vendor (or refresh) every upstream skill listed in skills-lock.json.

For each upstream repo: sparse, shallow clone into a temp dir, copy each skill
folder into plugins/<plugin>/skills/<skill>/ (replacing what was there), carry
the repo's LICENSE/NOTICE into the skill when it has none, and pin the commit
SHA back into skills-lock.json.

Usage:
    python3 -I tools/sync-skills.py                 # everything
    python3 -I tools/sync-skills.py --only threejs  # one plugin (repeatable)
    python3 -I tools/sync-skills.py --dry-run       # show what would change
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOCK = os.path.join(ROOT, "skills-lock.json")
LEGAL = ("LICENSE", "LICENSE.md", "LICENSE.txt", "NOTICE", "NOTICE.md")
ALWAYS_SKIP = {".git", ".github", "node_modules", ".DS_Store"}


def git(*args, cwd=None):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


def fetch(repo, paths, into):
    url = f"https://github.com/{repo}.git"
    git("clone", "--quiet", "--depth", "1", "--filter=blob:none", "--no-checkout", url, into)
    if "." not in paths:
        git("sparse-checkout", "set", "--no-cone", *[f"/{p}/" for p in paths], *[f"/{l}" for l in LEGAL], cwd=into)
    git("checkout", "--quiet", cwd=into)
    return git("rev-parse", "HEAD", cwd=into)


def copy_skill(src, dest, exclude, include=None):
    """Replace dest with src. 'include' is an allow-list of relative paths (files or
    folders) for skills that live at a repo root next to the author's dev files."""
    skip = ALWAYS_SKIP | set(exclude or [])
    ignore = lambda d, names: [n for n in names if n in ALWAYS_SKIP or (d == src and n in skip)]
    if os.path.exists(dest):
        shutil.rmtree(dest)
    if not include:
        shutil.copytree(src, dest, ignore=ignore)
        return
    for rel in include:
        a, b = os.path.join(src, rel), os.path.join(dest, rel)
        os.makedirs(os.path.dirname(b), exist_ok=True)
        if os.path.isdir(a):
            shutil.copytree(a, b, ignore=ignore)
        elif os.path.isfile(a):
            shutil.copy2(a, b)
        else:
            print(f"   !! include path missing upstream: {rel}", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", action="append", help="plugin name to sync (repeatable)")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    lock = json.load(open(LOCK))
    todo = [s for s in lock["skills"] if s.get("repo") and (not a.only or s["plugin"] in a.only)]
    by_repo = defaultdict(list)
    for s in todo:
        by_repo[s["repo"]].append(s)

    for repo, skills in by_repo.items():
        print(f"\n== {repo}")
        if a.dry_run:
            for s in skills:
                print(f"   would sync {s['path']} -> plugins/{s['plugin']}/skills/{s['skill']}")
            continue
        with tempfile.TemporaryDirectory() as tmp:
            checkout = os.path.join(tmp, "repo")
            sha = fetch(repo, sorted({s["path"] for s in skills}), checkout)
            for s in skills:
                src = os.path.normpath(os.path.join(checkout, s["path"]))
                if not os.path.isfile(os.path.join(src, "SKILL.md")):
                    print(f"   !! {s['path']} has no SKILL.md upstream; skipped", file=sys.stderr)
                    continue
                dest = os.path.join(ROOT, "plugins", s["plugin"], "skills", s["skill"])
                copy_skill(src, dest, s.get("exclude"), s.get("include"))
                for name in LEGAL:  # keep upstream attribution with the copy
                    up = os.path.join(checkout, name)
                    if os.path.isfile(up) and not os.path.exists(os.path.join(dest, name)):
                        shutil.copy2(up, os.path.join(dest, name))
                s["commit"] = sha
                print(f"   ok {s['skill']:<28} @ {sha[:10]}")

    if not a.dry_run:
        with open(LOCK, "w") as f:
            json.dump(lock, f, indent=2)
            f.write("\n")


if __name__ == "__main__":
    main()
