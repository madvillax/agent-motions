# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10", "numpy>=1.24"]
# ///
"""Rebuild the README gallery (docs/images/) from this setup's own engines and tools.

    uv run docs/gallery/make.py            # everything
    uv run docs/gallery/make.py captions   # one or more of: threejs manim ui captions music formats hero

Needs Chrome or Chromium (set CHROME=/path if it is not found), FFmpeg, uv. Manim is run through uvx.
All text in the images is set in Questrial (assets/fonts/questrial, SIL OFL). Questrial has one weight,
so bold is switched off rather than faked by the browser.
Nothing here is mocked: the 3D frame is the Three.js starter, the maths frame is the Manim starter,
the captions are burned by captions/burn.py from real Whisper timings, the beat grid is music/beats.py
run on a synthesised 120 BPM track.
"""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
GAL = ROOT / "docs" / "gallery"
OUT = ROOT / "docs" / "images"
BUILD = GAL / ".build"
CAP = ROOT / "plugins/captions/skills/captions/scripts"
MUS = ROOT / "plugins/music/skills/music/scripts"
FONT = ROOT / "assets/fonts/questrial/Questrial-Regular.ttf"
# Injected into every page: Questrial everywhere, its single weight, no synthetic bold.
FONT_CSS = ("@font-face{font-family:Questrial;src:url('%s') format('truetype')}"
            "*{font-family:Questrial,sans-serif!important;font-weight:400!important;font-synthesis:none!important}"
            % FONT.as_uri())


def run(*cmd, **kw):
    print("  $", " ".join(str(c) for c in cmd)[:160])
    subprocess.run([str(c) for c in cmd], check=True, **kw)


def chrome_bin():
    for c in [os.environ.get("CHROME"), "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
              "/Applications/Chromium.app/Contents/MacOS/Chromium", shutil.which("google-chrome"),
              shutil.which("chromium"), shutil.which("chromium-browser")]:
        if c and Path(c).exists():
            return c
    sys.exit("Chrome/Chromium not found; set CHROME=/path/to/chrome")


def shot(url, out, w, h, wait_ms=6000):
    """Screenshot a page at exactly w x h."""
    run(chrome_bin(), "--headless=new", "--hide-scrollbars", "--force-device-scale-factor=1", "--allow-file-access-from-files",
        "--use-angle=swiftshader", "--enable-unsafe-swiftshader", f"--window-size={w},{h}",
        f"--virtual-time-budget={wait_ms}", f"--screenshot={out}", url,
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def to_jpg(src, dst, width=None, q=84):
    im = Image.open(src).convert("RGB")
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(dst, "JPEG", quality=q, optimize=True, progressive=True)
    print(f"  -> {dst.relative_to(ROOT)} {im.size[0]}x{im.size[1]} {dst.stat().st_size // 1024} KB")


def page(name, html):
    p = BUILD / name
    p.write_text(html.replace("<style>", "<style>" + FONT_CSS, 1))
    return p.as_uri()


def static_page(name):
    """A page from pages/, copied into the build with the font CSS added."""
    return page(name, (GAL / "pages" / name).read_text())


def threejs():
    url = (ROOT / "engines/threejs/starter/index.html").as_uri()
    shot(url + "#t=3.2&w=1600&h=900", BUILD / "three.png", 1600, 900, 9000)
    to_jpg(BUILD / "three.png", OUT / "3d-threejs.jpg")
    shot(url + "#t=1.4&w=1080&h=1920", BUILD / "three-tall.png", 1080, 1920, 9000)


def manim():
    media = BUILD / "manim"
    # Render the unchanged starter scene with Questrial as the default Text font (Pango needs it registered).
    wrapper = BUILD / "manim_questrial.py"
    wrapper.write_text(f"""import sys
import manimpango
manimpango.register_font({str(FONT)!r})
sys.path.insert(0, {str(ROOT / "engines/manim/starter")!r})
from manim import Text
Text.set_default(font="Questrial")
from scene import Explainer as Starter


class Explainer(Starter):
    pass
""")
    run("uvx", "--python", "3.12", "--from", "manim", "manim", "-s", "-qh", "--format", "png", "-o", "explainer",
        wrapper, "Explainer", "--media_dir", media, stdout=subprocess.DEVNULL)
    to_jpg(next(media.rglob("explainer*.png")), OUT / "maths-manim.jpg", 1600)


def ui():
    shot(static_page("launch-ui.html"), BUILD / "ui.png", 1600, 900)
    to_jpg(BUILD / "ui.png", OUT / "product-ui.jpg")


def captions():
    words = GAL / "data/words.json"  # faster-whisper timings of the example project's voice-over
    # A bright, busy 9:16 background (a crop of anidoodle's style sheet) is the hard case for legibility.
    sheet = Image.open(ROOT / "plugins/anidoodle/skills/anidoodle/assets/styles.jpg").convert("RGB")
    h = sheet.height
    sheet.crop((1610, 0, 1610 + round(h * 9 / 16), h)).resize((1080, 1920), Image.LANCZOS).save(BUILD / "cap-bg.png")
    bg = BUILD / "cap-bg.mp4"
    run("ffmpeg", "-v", "error", "-y", "-loop", "1", "-i", BUILD / "cap-bg.png", "-t", "6", "-r", "30",
        "-pix_fmt", "yuv420p", bg)
    presets = {"pop": "short", "karaoke": "karaoke", "clean": "long", "boxed": "long"}
    t = 5.15  # "pulls" is the active word
    tiles = []
    for style, preset in presets.items():
        prefix = BUILD / f"words-{preset}"
        run(sys.executable, CAP / "captions.py", words, "--preset", preset, "--out", prefix, "--formats", "pages")
        vid = BUILD / f"cap-{style}.mp4"
        run("uv", "run", "-q", CAP / "burn.py", bg, f"{prefix}.pages.json", "--style", style, "--font", FONT, "-o", vid)
        png = BUILD / f"cap-{style}.png"
        run("ffmpeg", "-v", "error", "-y", "-ss", str(t), "-i", vid, "-frames:v", "1", png)
        tiles.append((style, png))
    cells = "".join(f'<figure><img src="{p.as_uri()}"><figcaption>{s}</figcaption></figure>' for s, p in tiles)
    html = f"""<!doctype html><meta charset="utf-8"><style>
      body{{margin:0;width:1600px;height:900px;background:#0A0A0B;color:#F5F5F4;font-family:Inter,-apple-system,"Helvetica Neue",Arial,sans-serif;overflow:hidden}}
      h2{{margin:0;position:absolute;left:64px;top:36px;font-size:32px;font-weight:750}} h2 span{{color:#8A8A93;font-weight:500}}
      .g{{position:absolute;left:64px;right:64px;top:110px;display:flex;justify-content:space-between}}
      figure{{margin:0;display:flex;flex-direction:column;align-items:center;gap:14px}}
      img{{width:330px;height:587px;object-fit:cover;border-radius:16px;border:1px solid #26262C}}
      figcaption{{font-size:24px;font-weight:700}}</style>
      <h2>Four caption styles <span>· word timings from local Whisper, burned in by captions/burn.py</span></h2>
      <div class="g">{cells}</div>"""
    shot(page("captions.html", html), BUILD / "captions.png", 1600, 900)
    to_jpg(BUILD / "captions.png", OUT / "captions-styles.jpg")


def music():
    wav = BUILD / "track120.wav"
    # 16 s at 120 BPM: kick on every beat (accent on the bar's first beat), offbeat hats from 4 s,
    # bass and full level from the drop at 8 s. Deterministic: random() is seeded by ffmpeg.
    expr = ("(0.45+0.55*gte(t,8))*("
            "(1+0.5*lt(mod(t,2),0.5))*0.6*sin(2*PI*55*t)*exp(-10*mod(t,0.5))"
            "+0.12*gte(t,4)*(random(0)*2-1)*exp(-60*mod(t+0.25,0.5))"
            "+0.22*gte(t,8)*sin(2*PI*110*t))")
    run("ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"aevalsrc='{expr}':s=44100:d=16", "-ac", "1", wav)
    beats_json = BUILD / "track120.beats.json"
    run("uv", "run", "-q", MUS / "beats.py", wav, "-o", beats_json, "--cuts", "8")
    b = json.loads(beats_json.read_text())
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(wav), "-f", "f32le", "-ac", "1", "-ar", "8000", "-"],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(pcm, np.float32)
    hop = 80  # 10 ms
    env = np.sqrt(np.mean(x[: len(x) // hop * hop].reshape(-1, hop) ** 2, axis=1))
    env = (env / env.max()).round(3).tolist()
    data = json.dumps({"env": env, "dur": b["duration"], "beats": b["beats"], "down": b["downbeats"],
                       "drops": b.get("drops", []), "bpm": b["bpm"]})
    html = """<!doctype html><meta charset="utf-8"><style>
      body{margin:0;width:1600px;height:720px;background:#0A0A0B;color:#F5F5F4;font-family:Inter,-apple-system,"Helvetica Neue",Arial,sans-serif;overflow:hidden}
      h2{margin:0;position:absolute;left:64px;top:36px;font-size:32px;font-weight:750} h2 span{color:#8A8A93;font-weight:500}
      .k{position:absolute;left:64px;bottom:34px;font-size:18px;color:#8A8A93;display:flex;gap:28px}
      .k i{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:8px;vertical-align:-1px}</style>
      <h2 id="t"></h2><svg id="s" width="1600" height="720" style="position:absolute;left:0;top:0"></svg>
      <div class="k"><span><i style="background:#3A3A44"></i>loudness</span><span><i style="background:#8A8A93"></i>beat</span>
      <span><i style="background:#7C8CFF"></i>downbeat (cut here)</span><span><i style="background:#FFB86B"></i>drop (land the reveal here)</span></div>
      <script>const D=__DATA__;
      const L=64,R=1536,T=140,B=600,mid=(T+B)/2-20,x=t=>L+(R-L)*t/D.dur,ns="http://www.w3.org/2000/svg",s=document.getElementById("s");
      const el=(n,a)=>{const e=document.createElementNS(ns,n);for(const k in a)e.setAttribute(k,a[k]);s.appendChild(e);return e};
      document.getElementById("t").innerHTML=`Beat grid from music/beats.py <span>· ${D.bpm.toFixed(1)} BPM, ${D.down.length} downbeats, drop at ${D.drops.length?D.drops[0].toFixed(1)+" s":"none"}</span>`;
      const w=(R-L)/D.env.length;D.env.forEach((v,i)=>{const h=Math.max(1,v*170);el("rect",{x:L+i*w,y:mid-h,width:Math.max(1,w-0.6),height:2*h,fill:"#3A3A44"})});
      D.beats.forEach(t=>el("line",{x1:x(t),x2:x(t),y1:B-40,y2:B-10,stroke:"#8A8A93","stroke-width":2}));
      D.down.forEach(t=>el("line",{x1:x(t),x2:x(t),y1:T,y2:B-10,stroke:"#7C8CFF","stroke-width":2,"stroke-dasharray":"6 6",opacity:.8}));
      D.drops.forEach(t=>{el("line",{x1:x(t),x2:x(t),y1:T-10,y2:B,stroke:"#FFB86B","stroke-width":4});
        const tx=el("text",{x:x(t)+12,y:T+16,fill:"#FFB86B","font-size":22,"font-weight":700});tx.textContent="drop"});
      for(let s2=0;s2<=D.dur;s2+=2){const tx=el("text",{x:x(s2),y:B+34,fill:"#8A8A93","font-size":16,"text-anchor":"middle"});tx.textContent=s2+" s"}
      </script>""".replace("__DATA__", data)
    shot(page("music.html", html), BUILD / "music.png", 1600, 720)
    to_jpg(BUILD / "music.png", OUT / "music-beats.jpg")


def formats():
    shot(static_page("formats.html"), BUILD / "formats.png", 1600, 720)
    to_jpg(BUILD / "formats.png", OUT / "formats.jpg")


def hero():
    if not (BUILD / "cap-pop.png").exists():
        captions()
    tiles = [(ROOT / "plugins/anidoodle/skills/anidoodle/assets/styles.jpg", "50% 50%"),
             (OUT / "3d-threejs.jpg", "50% 50%"),
             (ROOT / "plugins/launch-motion/skills/product-launch-motion/legacy/still-1.jpg", "35% 50%"),
             (OUT / "product-ui.jpg", "88% 45%"),
             (OUT / "maths-manim.jpg", "50% 60%"),
             (BUILD / "cap-pop.png", "50% 66%")]
    imgs = "".join(f'<div class="c" style="background-image:url({p.as_uri()});background-position:{pos}"></div>' for p, pos in tiles)
    html = f"""<!doctype html><meta charset="utf-8"><style>
      body{{margin:0;width:1600px;height:560px;background:#0A0A0B;color:#F5F5F4;font-family:Inter,-apple-system,"Helvetica Neue",Arial,sans-serif;overflow:hidden}}
      .t{{position:absolute;left:64px;top:70px;width:560px}}
      h1{{margin:0;font-size:84px;letter-spacing:-.035em;font-weight:800}} h1 span{{color:#7C8CFF}}
      p{{font-size:26px;line-height:1.4;color:#B5B5BD;margin:20px 0 0}}
      .chips{{margin-top:30px;display:flex;flex-wrap:wrap;gap:10px}} .chips b{{font-weight:600;font-size:17px;padding:8px 14px;border:1px solid #2A2A31;border-radius:999px;color:#D0D0D6}}
      .g{{position:absolute;left:680px;top:40px;width:880px;height:480px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr 1fr;gap:14px}}
      .c{{border-radius:14px;background-size:cover;border:1px solid #26262C}}</style>
      <div class="t"><h1>agent-<span>motions</span></h1>
      <p>An open-source setup for making AI-generated content with coding agents.</p>
      <div class="chips"><b>Video</b><b>2D &amp; 3D animation</b><b>Stills</b><b>Voice &amp; music</b><b>Captions</b><b>Shorts &amp; longform</b><b>Launch &amp; marketing</b></div></div>
      <div class="g">{imgs}</div>"""
    shot(page("hero.html", html), BUILD / "hero.png", 1600, 560)
    to_jpg(BUILD / "hero.png", OUT / "hero.jpg")


STEPS = {"threejs": threejs, "manim": manim, "ui": ui, "captions": captions, "music": music,
         "formats": formats, "hero": hero}

if __name__ == "__main__":
    BUILD.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or list(STEPS):
        print(f"[{name}]")
        STEPS[name]()
