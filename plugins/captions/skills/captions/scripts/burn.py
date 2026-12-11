# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10.1"]
# ///
"""Burn styled, word-timed captions into a video. Works with any FFmpeg build
(no libass / drawtext needed): each caption state is drawn as a transparent PNG
and laid over the video with the overlay filter.

    uv run burn.py video.mp4 words.pages.json -o video.captioned.mp4 --style pop
    uv run burn.py video.mp4 words.pages.json --style karaoke --font assets/brand/Inter-Bold.ttf --highlight "#7CFF6B"

Styles:
    pop      1-3 words, heavy outline, active word coloured and lifted  (shorts)
    karaoke  whole phrase, spoken words bright, upcoming dim, active coloured
    clean    plain sentence-case lines with a soft shadow               (longform)
    boxed    lines on a rounded translucent box                          (talking heads, busy footage)
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageColor, ImageDraw, ImageFilter, ImageFont

FONT_CANDIDATES = [
    "/System/Library/Fonts/Supplemental/Arial Black.ttf",
    "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
    "/Library/Fonts/Arial Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
]


def probe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=width,height:format=duration", "-of", "json", path],
                         check=True, capture_output=True, text=True).stdout
    d = json.loads(out)
    s = d["streams"][0]
    return s["width"], s["height"], float(d["format"]["duration"])


def load_font(path, size):
    for p in [path] + FONT_CANDIDATES if path else FONT_CANDIDATES:
        if p and os.path.exists(p):
            return ImageFont.truetype(p, size)
    print("warning: no TTF font found, using Pillow default; pass --font", file=sys.stderr)
    return ImageFont.load_default(size)


class Painter:
    def __init__(self, W, H, a):
        self.W, self.H, self.a = W, H, a
        vertical = H > W
        base = a.size or round((W if vertical else H) * {"pop": 0.085, "karaoke": 0.065}.get(a.style, 0.055 if vertical else 0.05))
        self.base = base
        self.margin = round(W * 0.06)
        self.anchor_y = H * (a.y if a.y is not None else (0.68 if vertical else 0.86))
        self.fill = ImageColor.getrgb(a.color)
        self.hi = ImageColor.getrgb(a.highlight)
        self.stroke = ImageColor.getrgb(a.stroke_color)

    def fit_font(self, page):
        """Largest size <= base at which every line fits inside the margins."""
        size = self.base
        while size > 12:
            f = load_font(self.a.font, size)
            widest = max(self.line_width(page, line, f) for line in page["lines"])
            if widest <= self.W - 2 * self.margin:
                return f
            size = int(size * 0.92)
        return load_font(self.a.font, size)

    @staticmethod
    def line_width(page, line, f):
        return f.getlength(" ".join(page["words"][i]["text"] for i in line))

    def render(self, page, active):
        """Draw one caption state. active = index of the word being spoken, or None."""
        a, W, H = self.a, self.W, self.H
        img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        f = self.fit_font(page)
        asc, desc = f.getmetrics()
        lh = round((asc + desc) * 1.12)
        block_h = lh * len(page["lines"])
        y0 = round(self.anchor_y - block_h / 2)
        space = f.getlength(" ")
        sw = max(2, round(f.size * 0.09)) if a.style in ("pop", "karaoke") else max(1, round(f.size * 0.03)) if a.style == "clean" else 0

        boxes = []
        for li, line in enumerate(page["lines"]):
            lw = self.line_width(page, line, f)
            x = (W - lw) / 2
            y = y0 + li * lh
            boxes.append((x, y, lw))

        if a.style == "boxed":
            d = ImageDraw.Draw(img)
            pad = round(f.size * 0.35)
            for x, y, lw in boxes:
                d.rounded_rectangle([x - pad, y - pad * 0.4, x + lw + pad, y + lh - pad * 0.1],
                                    radius=pad, fill=(0, 0, 0, round(255 * 0.62)))

        if a.style == "clean":  # soft drop shadow layer
            sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            sd = ImageDraw.Draw(sh)
            off = max(2, round(f.size * 0.05))
            for (x, y, _), line in zip(boxes, page["lines"]):
                sd.text((x + off, y + off), " ".join(page["words"][i]["text"] for i in line), font=f,
                        fill=(0, 0, 0, 170))
            img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(off)))

        d = ImageDraw.Draw(img)
        for (x, y, _), line in zip(boxes, page["lines"]):
            for i in line:
                t = page["words"][i]["text"]
                colour, lift = self.fill + (255,), 0
                if active is not None and a.style in ("pop", "karaoke"):
                    if i == active:
                        colour, lift = self.hi + (255,), round(f.size * 0.06) if a.style == "pop" else 0
                    elif a.style == "karaoke" and i > active:
                        colour = self.fill + (round(255 * 0.45),)
                d.text((x, y - lift), t, font=f, fill=colour, stroke_width=sw, stroke_fill=self.stroke + (colour[3],))
                x += f.getlength(t) + space
        return img


def states(pages, style):
    """Timeline of (start, end, page_index, active_word) with gaps left empty."""
    out = []
    for pi, p in enumerate(pages):
        if style in ("clean", "boxed"):
            out.append((p["start"], p["end"], pi, None))
            continue
        ws = p["words"]
        for wi, w in enumerate(ws):
            s = p["start"] if wi == 0 else w["start"]
            e = ws[wi + 1]["start"] if wi + 1 < len(ws) else p["end"]
            if e > s:
                out.append((s, e, pi, wi))
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("video")
    ap.add_argument("pages", help="*.pages.json from captions.py")
    ap.add_argument("-o", "--out")
    ap.add_argument("--style", choices=["pop", "karaoke", "clean", "boxed"], default="pop")
    ap.add_argument("--font", help="TTF/OTF path (use the brand font)")
    ap.add_argument("--size", type=int, help="font size in px (default scales with the frame)")
    ap.add_argument("--y", type=float, help="vertical centre as a fraction of height (default 0.68 vertical, 0.86 wide)")
    ap.add_argument("--color", default="#FFFFFF")
    ap.add_argument("--highlight", default="#FFE600")
    ap.add_argument("--stroke-color", default="#000000")
    ap.add_argument("--crf", type=int, default=18)
    ap.add_argument("--keep-frames", action="store_true", help="keep the PNG states for inspection")
    a = ap.parse_args()

    W, H, dur = probe(a.video)
    pages = json.load(open(a.pages, encoding="utf-8"))["pages"]
    out = a.out or os.path.splitext(a.video)[0] + ".captioned.mp4"
    painter = Painter(W, H, a)

    tmp = tempfile.mkdtemp(prefix="captions-")
    blank = os.path.join(tmp, "blank.png")
    Image.new("RGBA", (W, H), (0, 0, 0, 0)).save(blank)
    lines, t, cache = ["ffconcat version 1.0"], 0.0, {}

    def add(path, d):
        lines.extend([f"file '{path}'", f"duration {d:.3f}"])

    for s, e, pi, wi in states(pages, a.style):
        s, e = max(s, t), min(e, dur)
        if e <= s:
            continue
        if s - t > 0.001:
            add(blank, s - t)
        key = (pi, wi)
        if key not in cache:
            cache[key] = os.path.join(tmp, f"p{pi:04d}_{-1 if wi is None else wi:03d}.png")
            painter.render(pages[pi], wi).save(cache[key], optimize=False, compress_level=1)
        add(cache[key], e - s)
        t = e
    if dur - t > 0.001:
        add(blank, dur - t)
    lines.append(f"file '{blank}'")  # concat needs a final entry to honour the last duration
    listing = os.path.join(tmp, "captions.ffconcat")
    open(listing, "w").write("\n".join(lines) + "\n")

    cmd = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", a.video,
           "-f", "concat", "-safe", "0", "-i", listing,
           "-filter_complex", "[1:v]format=rgba[c];[0:v][c]overlay=0:0:eof_action=pass:format=auto,format=yuv420p[v]",
           "-map", "[v]", "-map", "0:a?", "-c:v", "libx264", "-preset", "medium", "-crf", str(a.crf),
           "-c:a", "copy", "-movflags", "+faststart", out]
    subprocess.run(cmd, check=True)
    print(f"{out}: {len(cache)} caption states over {dur:.1f}s ({a.style})")
    if a.keep_frames:
        print(f"frames kept in {tmp}")
    else:
        shutil.rmtree(tmp)


if __name__ == "__main__":
    main()
