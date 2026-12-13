#!/usr/bin/env python3
"""Lay voice phrases from a clip over the music and re-mux the Short (the picture is copied, not re-encoded).

  python3 src/tools/add-voice.py <clip> <clipStart:clipEnd@timeInShort[+dB]> [more phrases...] [--out file.mp4]

Each phrase is cut from the clip, placed at its time in the Short, and the music dips under it.
All phrases share one gain so the delivery keeps its own dynamics; add +dB (or -dB) to one phrase to lift a whisper.
"""
import os, re, subprocess, sys

P = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
O = os.path.abspath(os.path.join(P, "..", "..", "output", "doom-lavender-buds"))
G = os.path.join(P, "generated-assets")
VOICE_MEAN = -15.0      # dB RMS the spoken phrases are brought to
DUCK, BED = 0.36, 0.14  # music loses DUCK under a phrase and BED across the whole passage (about -6 dB together)

def run(*a): return subprocess.run(a, check=True, capture_output=True, text=True)
def mean_db(path, af="anull"):
    e = run("ffmpeg", "-v", "info", "-i", path, "-af", af + ",volumedetect", "-f", "null", "-").stderr
    return float(re.search(r"mean_volume: (-?[\d.]+) dB", e).group(1))

args = sys.argv[1:]; out = os.path.join(O, "doom-lavender-buds-short.mp4")
if "--out" in args: i = args.index("--out"); out = args[i + 1]; del args[i:i + 2]
clip, phrases = args[0], [tuple(float(x or 0) for x in re.match(r"([\d.]+):([\d.]+)@([\d.]+)([+-][\d.]+)?$", a).groups()) for a in args[1:]]

# 1. the voice stem: every phrase cut, faded and delayed to its place, on a silent track as long as the Short
dur = float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", os.path.join(G, "mix.wav")).stdout)
cat = "".join(f"[0:a]atrim={s}:{e},asetpts=PTS-STARTPTS[c{i}];" for i, (s, e, _, _) in enumerate(phrases))
cat += "".join(f"[c{i}]" for i in range(len(phrases))) + f"concat=n={len(phrases)}:v=0:a=1,pan=mono|c0=0.5*c0+0.5*c1,silenceremove=stop_periods=-1:stop_duration=0.15:stop_threshold=-45dB"
raw = subprocess.run(["ffmpeg", "-v", "info", "-i", clip, "-filter_complex", cat + ",volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
gain = min(24.0, VOICE_MEAN - float(re.search(r"mean_volume: (-?[\d.]+) dB", raw).group(1)))
fc = ""
for i, (s, e, at, trim) in enumerate(phrases):
    d = e - s
    fc += (f"[0:a]atrim={s}:{e},asetpts=PTS-STARTPTS,pan=mono|c0=0.5*c0+0.5*c1,highpass=f=70,afade=t=in:d=0.03,afade=t=out:st={max(0, d - 0.12):.3f}:d=0.12,"
           f"volume={gain + trim:.2f}dB,adelay={int(at * 1000)}:all=1[p{i}];")
fc += "".join(f"[p{i}]" for i in range(len(phrases))) + f"amix=inputs={len(phrases)}:normalize=0:duration=longest,apad=whole_dur={dur},pan=stereo|c0=c0|c1=c0[v]"
voice = os.path.join(G, "voice-line.wav")
run("ffmpeg", "-y", "-v", "error", "-i", clip, "-filter_complex", fc, "-map", "[v]", "-ar", "48000", "-t", str(dur), voice)

# 2. the music dips under each phrase, and a little across the whole passage so it does not pump
first, last = min(p[2] for p in phrases), max(p[2] + p[1] - p[0] for p in phrases)
win = lambda a, b, up=0.15, down=0.35: f"clip((t-{a - up:.3f})/{up},0,1)*clip(({b + down:.3f}-t)/{down},0,1)"
duck = "+".join(win(at, at + e - s) for s, e, at, _ in phrases)
vol = f"1-{BED}*{win(first, last, 0.2, 0.6)}-{DUCK}*min(1,{duck})"
mixed = os.path.join(G, "mix-voice.wav")
run("ffmpeg", "-y", "-v", "error", "-i", os.path.join(G, "mix.wav"), "-i", voice, "-filter_complex",
    f"[0:a]volume='{vol}':eval=frame[m];[m][1:a]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.84:level=false[a]", "-map", "[a]", "-ar", "48000", mixed)

# 3. same picture, new sound
src = os.path.join(O, "doom-lavender-buds-short.mp4"); tmp = os.path.join(G, ".remux.mp4")
run("ffmpeg", "-y", "-v", "error", "-i", src, "-i", mixed, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", tmp)
os.replace(tmp, out)
print(f"{len(phrases)} phrases, {first:.2f}-{last:.2f} s, voice gain {gain:+.1f} dB -> {out}")
for s, e, at, _ in phrases:
    w = f"atrim={at}:{at + e - s}"
    print(f"  {at:6.2f} s: voice {mean_db(voice, w):6.1f} dB, music under it {mean_db(os.path.join(G, 'mix.wav'), w + f',volume={1 - BED - DUCK}'):6.1f} dB")
