#!/usr/bin/env python3
"""Fit a music track to an exact video length, ending on a downbeat.

    python3 fit.py track.mp3 30 -o music.30s.wav                       # trim or loop to 30 s
    python3 fit.py track.mp3 30 --beats track.beats.json               # end on the last downbeat <= 30 s, fade into it
    python3 fit.py track.mp3 45 --start 12.4                           # start at the chorus
    python3 fit.py track.mp3 30 --beats track.beats.json --hit 29.5    # put the strongest drop at 29.5 s (logo slam)

Shorter tracks are looped with a crossfade. Standard library + ffmpeg.
"""
import argparse
import json
import subprocess


def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                check=True, capture_output=True, text=True).stdout.strip())


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("track")
    ap.add_argument("length", type=float, help="target length in seconds")
    ap.add_argument("-o", "--out", default=None)
    ap.add_argument("--start", type=float, default=None, help="where in the track to start (s)")
    ap.add_argument("--beats", help="beats.json from beats.py: snap start/end to downbeats")
    ap.add_argument("--hit", type=float, help="video time (s) where the first drop should land; needs --beats")
    ap.add_argument("--fade", type=float, default=1.5, help="fade-out length (s); 0 for a hard button ending")
    a = ap.parse_args()

    src_len = duration(a.track)
    start = a.start or 0.0
    grid = json.load(open(a.beats)) if a.beats else None
    if grid and a.hit is not None and grid.get("drops"):
        start = max(0.0, grid["drops"][0] - a.hit)
    if grid and grid["downbeats"] and a.start is None and a.hit is None:
        start = min(grid["downbeats"], key=lambda t: abs(t - start))
    out = a.out or f"music.{a.length:g}s.wav"

    avail = src_len - start
    if avail >= a.length:
        fade_start = a.length - a.fade
        if grid and a.fade > 0:  # finish the fade on a downbeat when one is near
            ends = [t - start for t in grid["downbeats"] if 0 < t - start <= a.length]
            if ends and a.length - ends[-1] < 2.5:
                fade_start = ends[-1] - a.fade
        filt = f"atrim=start={start}:duration={a.length},asetpts=PTS-STARTPTS"
        if a.fade > 0:
            filt += f",afade=t=out:st={max(0, fade_start):.3f}:d={a.fade}"
        cmd = ["ffmpeg", "-v", "error", "-y", "-i", a.track, "-af", filt, out]
    else:  # loop with a 1 s crossfade until long enough
        copies = int(a.length // max(avail - 1, 0.5)) + 2
        inputs, chain = [], ""
        for i in range(copies):
            inputs += ["-ss", str(start), "-i", a.track]
        prev = "[0:a]"
        for i in range(1, copies):
            chain += f"{prev}[{i}:a]acrossfade=d=1:c1=tri:c2=tri[x{i}];"
            prev = f"[x{i}]"
        chain += f"{prev}atrim=duration={a.length}"
        if a.fade > 0:
            chain += f",afade=t=out:st={a.length - a.fade:.3f}:d={a.fade}"
        chain += "[o]"
        cmd = ["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", chain, "-map", "[o]", out]
    subprocess.run(cmd, check=True)
    print(f"{out}: {a.length:g}s from {a.track} (start {start:.2f}s{', looped' if avail < a.length else ''})")


if __name__ == "__main__":
    main()
