# /// script
# requires-python = ">=3.10"
# dependencies = ["numpy>=1.24"]
# ///
"""Beat grid for cutting video to music: tempo, beats, downbeats, bars and drops.

    uv run beats.py track.mp3                     # -> track.beats.json + summary
    uv run beats.py track.mp3 --cuts 2            # also list a cut every 2 beats
    uv run beats.py track.mp3 --bpm 128           # force tempo when you know it

Output JSON: {bpm, duration, beats[], downbeats[], bars[{start,end,energy}], drops[], cuts[]}
Times are in seconds. Method: spectral-flux onsets -> tempo by autocorrelation ->
dynamic-programming beat tracking -> 4/4 downbeat phase by low-end energy ->
drops where bar energy jumps against the bars before it. Good on music with a clear pulse; check by ear.
"""
import argparse
import json
import os
import subprocess

import numpy as np

SR, HOP, NFFT = 22050, 512, 2048
LATENCY = 0.03  # s; onsets register as a hit enters the analysis window, ~30 ms before it lands (measured)


def load(path):
    raw = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", str(SR),
                          "-f", "f32le", "-"], check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def spectrogram(y):
    pad = np.pad(y, NFFT // 2)
    n = 1 + (len(pad) - NFFT) // HOP
    idx = np.arange(NFFT)[None, :] + HOP * np.arange(n)[:, None]
    return np.abs(np.fft.rfft(pad[idx] * np.hanning(NFFT), axis=1))  # frames x bins


def log_bands(S, n=40):
    """Average the spectrum into n bands spaced evenly in pitch, so a kick's few low bins
    weigh as much as a hi-hat's hundreds of high ones."""
    edges = np.unique(np.geomspace(2, S.shape[1] - 1, n + 1).astype(int))
    return np.stack([S[:, a:b].mean(axis=1) for a, b in zip(edges[:-1], edges[1:])], axis=1)


def onset_envelope(S):
    logS = np.log1p(100 * log_bands(S))
    flux = np.maximum(0, np.diff(logS, axis=0, prepend=0)).sum(axis=1)  # sound at 0 s counts as an onset
    flux -= np.convolve(flux, np.ones(16) / 16, mode="same")  # remove slow trend
    flux = np.maximum(flux, 0)
    return flux / (flux.max() + 1e-9)


def estimate_bpm(env, lo=70, hi=180):
    fps = SR / HOP
    g = np.exp(-0.5 * (np.arange(-6, 7) / 2.0) ** 2)  # smooth spikes so fractional-frame periods still line up
    sm = np.convolve(env, g / g.sum(), mode="same")
    sm = sm - sm.mean()
    ac = np.correlate(sm, sm, mode="full")[len(sm) - 1:]
    ac = ac / (len(sm) - np.arange(len(ac)))  # unbiased: long lags are not penalised
    lags = np.arange(len(ac))
    bpm = 60 * fps / np.maximum(lags, 1)
    ok = (bpm >= lo) & (bpm <= hi)
    prior = np.exp(-0.5 * (np.log2(bpm / 120) / 0.9) ** 2)  # mild preference near 120
    score = np.where(ok, ac * prior, 0)
    # reward lags whose double also correlates (true beat period, not a half-beat)
    dbl = np.zeros_like(score)
    dbl[: len(ac) // 2] = ac[np.arange(len(ac) // 2) * 2]
    score = score + 0.5 * np.where(ok, dbl, 0)
    if score.max() <= 0:
        return None  # no steady pulse between lo and hi BPM
    lag = int(np.argmax(score))
    # parabolic refinement
    if 1 <= lag < len(score) - 1:
        a, b, c = score[lag - 1], score[lag], score[lag + 1]
        lag = lag + 0.5 * (a - c) / (a - 2 * b + c + 1e-12)
    return 60 * fps / lag


def track_beats(env, bpm, tightness=100):
    """Ellis (2007) dynamic-programming beat tracker."""
    fps = SR / HOP
    period = 60 * fps / bpm
    local = np.convolve(env, np.exp(-0.5 * (np.arange(-period, period + 1) * 32 / period) ** 2), mode="same")
    score, back = local.copy(), -np.ones(len(env), dtype=int)
    window = np.arange(-int(round(2 * period)), -int(round(period / 2)) + 1)
    txcost = -tightness * np.log(-window / period) ** 2
    for i in range(len(env)):
        cand = i + window
        valid = cand >= 0
        if not valid.any():
            continue
        vals = score[cand[valid]] + txcost[valid]
        k = int(np.argmax(vals))
        score[i] = local[i] + vals[k]
        back[i] = cand[valid][k]
    # start from the best-scoring frame in the last period, walk back
    tail = len(env) - int(period) - 1
    i = int(np.argmax(score[max(tail, 0):]) + max(tail, 0))
    beats = []
    while i >= 0:
        beats.append(i)
        i = back[i]
    beats = np.array(beats[::-1])
    # trim weak beats at the edges (silence before/after the music)
    strength = local[beats]
    keep = strength > 0.2 * np.median(strength)
    first, last = np.argmax(keep), len(keep) - np.argmax(keep[::-1])
    return np.clip(beats[first:last] / fps + LATENCY, 0, None)


def downbeat_phase(beat_times, S):
    """Pick which of every 4 beats carries the most low-end (kick/bass) energy."""
    fps = SR / HOP
    lowbins = slice(1, int(150 / (SR / NFFT)) + 1)
    low = S[:, lowbins].sum(axis=1)
    frames = np.clip((beat_times * fps).astype(int), 0, len(low) - 1)
    e = low[frames]
    return int(np.argmax([e[p::4].mean() if len(e[p::4]) else 0 for p in range(4)]))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("audio")
    ap.add_argument("-o", "--out")
    ap.add_argument("--bpm", type=float, help="known tempo; skips estimation")
    ap.add_argument("--cuts", type=int, default=0, help="also list a cut point every N beats")
    a = ap.parse_args()

    y = load(a.audio)
    duration = len(y) / SR
    S = spectrogram(y)
    env = onset_envelope(S)
    bpm = a.bpm or estimate_bpm(env)
    if not bpm:
        raise SystemExit(f"{a.audio}: no steady beat found (silence, speech or free time?); pass --bpm if you know it")
    beats = track_beats(env, bpm)
    if len(beats) > 8:  # refine tempo from the tracked grid
        bpm = 60 / np.polyfit(np.arange(len(beats)), beats, 1)[0]  # slope of the grid, not frame-rounded gaps
    phase = downbeat_phase(beats, S) if len(beats) >= 8 else 0
    downbeats = beats[phase::4]

    rms = np.sqrt(np.convolve(y.astype(np.float64) ** 2, np.ones(HOP) / HOP, mode="same")[::HOP])
    bars = []
    for i in range(len(downbeats)):
        s = downbeats[i]
        e = downbeats[i + 1] if i + 1 < len(downbeats) else min(duration, s + 240 / bpm)
        seg = rms[int(s * SR / HOP): max(int(e * SR / HOP), int(s * SR / HOP) + 1)]
        bars.append({"start": round(float(s), 3), "end": round(float(e), 3), "energy": round(float(seg.mean()), 5)})
    drops = []
    bar_len = 240 / bpm
    full = [b for b in bars if b["end"] - b["start"] > 0.75 * bar_len]  # ignore a clipped last bar
    last_drop = 0
    for i in range(1, len(full)):  # compare with up to 4 bars before, none from before the last drop
        lo = max(0, i - 4, last_drop)
        if lo >= i:
            continue
        before = np.mean([b["energy"] for b in full[lo:i]])
        if full[i]["energy"] > 1.35 * before and full[i]["energy"] >= np.median([b["energy"] for b in full]):
            if not drops or full[i]["start"] - drops[-1] > 2 * bar_len:
                drops.append(full[i]["start"])
                last_drop = i

    doc = {
        "bpm": round(float(bpm), 2), "duration": round(duration, 3),
        "beats": [round(float(t), 3) for t in beats],
        "downbeats": [round(float(t), 3) for t in downbeats],
        "bars": bars, "drops": drops,
        "cuts": [round(float(t), 3) for t in beats[:: a.cuts]] if a.cuts else [],
    }
    out = a.out or os.path.splitext(a.audio)[0] + ".beats.json"
    json.dump(doc, open(out, "w"), indent=1)
    print(f"{out}: {doc['bpm']} BPM, {len(beats)} beats, {len(downbeats)} bars, "
          f"first downbeat {doc['downbeats'][0] if downbeats.size else '-'}s, drops at {drops[:6]}")


if __name__ == "__main__":
    main()
