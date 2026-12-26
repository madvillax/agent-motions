#!/usr/bin/env python3
"""Final audio mix: music ducked under voice-over, SFX on cue, loudness to platform spec.

    python3 mix.py --music music.wav --vo vo.wav -o mix.wav
    python3 mix.py --music music.wav --vo vo.wav --sfx whoosh.wav@1.20 --sfx hit.wav@3.0:-4 --video cut.mp4 -o final.mp4
    python3 mix.py --music music.wav --sfx-cues cues.json --video cut.mp4 -o final.mp4 --lufs -16

--sfx FILE@SECONDS[:GAIN_DB]   repeatable. --sfx-cues JSON: [{"file": "...", "at": 1.2, "gain": -3}]
With --video the mix is cut to the video length and muxed (video stream copied).
Ducking: sidechain compression keyed by the voice, so music dips only while someone speaks.
Standard library + ffmpeg.
"""
import argparse
import json
import subprocess


def length(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                check=True, capture_output=True, text=True).stdout.strip())


def parse_sfx(spec):
    f, _, rest = spec.rpartition("@")
    at, _, gain = rest.partition(":")
    return {"file": f, "at": float(at), "gain": float(gain or 0)}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--music")
    ap.add_argument("--vo", help="voice-over stem")
    ap.add_argument("--sfx", action="append", default=[], type=parse_sfx)
    ap.add_argument("--sfx-cues", help="JSON list of {file, at, gain}")
    ap.add_argument("--video", help="mux the mix onto this video")
    ap.add_argument("-o", "--out", required=True)
    ap.add_argument("--music-db", type=float, default=-6, help="music bed level before ducking (dB)")
    ap.add_argument("--duck", type=float, default=5, help="ducking ratio (higher = music dips more)")
    ap.add_argument("--lufs", type=float, default=-14, help="integrated loudness target (-14 social/YouTube, -16 podcasts, -23 broadcast)")
    a = ap.parse_args()

    sfx = a.sfx + (json.load(open(a.sfx_cues)) if a.sfx_cues else [])
    if not (a.music or a.vo or sfx):
        ap.error("give at least one of --music, --vo, --sfx")

    inputs, graph, mix = [], [], []
    def add(path):
        inputs.extend(["-i", path])
        return len(inputs) // 2 - 1

    if a.video:
        add(a.video)
    if a.vo:
        v = add(a.vo)
        graph.append(f"[{v}:a]aformat=sample_rates=48000:channel_layouts=stereo,asplit=2[vo][key]")
    if a.music:
        m = add(a.music)
        graph.append(f"[{m}:a]aformat=sample_rates=48000:channel_layouts=stereo,volume={a.music_db}dB[bed]")
        if a.vo:
            graph.append(f"[bed][key]sidechaincompress=threshold=0.02:ratio={a.duck}:attack=15:release=350:makeup=1[music]")
        else:
            graph.append("[bed]anull[music]")
        mix.append("[music]")
    elif a.vo:
        graph.append("[key]anullsink")
    if a.vo:
        mix.append("[vo]")
    for n, s in enumerate(sfx):
        i = add(s["file"])
        ms = int(round(s["at"] * 1000))
        graph.append(f"[{i}:a]aformat=sample_rates=48000:channel_layouts=stereo,adelay={ms}|{ms},volume={s.get('gain', 0)}dB[s{n}]")
        mix.append(f"[s{n}]")

    tail = f"amix=inputs={len(mix)}:normalize=0:duration=longest" if len(mix) > 1 else "anull"
    # pad first: audio shorter than the picture would otherwise cut the video short (-shortest)
    trim = f",apad,atrim=duration={length(a.video):.3f}" if a.video else ""
    graph.append(f"{''.join(mix)}{tail}{trim},loudnorm=I={a.lufs}:TP=-1:LRA=11,aresample=48000[out]")

    cmd = ["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(graph)]
    if a.video:
        cmd += ["-map", "0:v", "-map", "[out]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
                "-movflags", "+faststart", a.out]
    else:
        cmd += ["-map", "[out]", a.out]
    subprocess.run(cmd, check=True)
    print(f"{a.out}: music={'yes' if a.music else 'no'} vo={'ducked' if a.vo and a.music else 'yes' if a.vo else 'no'} "
          f"sfx={len(sfx)} target {a.lufs} LUFS")


if __name__ == "__main__":
    main()
