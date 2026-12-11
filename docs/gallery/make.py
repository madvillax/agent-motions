# /// script
# requires-python = ">=3.10"
# dependencies = ["pillow>=10", "numpy>=1.24"]
# ///
"""Rebuild the README gallery (docs/images/) from this setup's own engines and tools.

    uv run docs/gallery/make.py            # everything
    uv run docs/gallery/make.py captions   # one or more of: threejs manim ui captions music formats
                                           #   stickman opuscar capabilities catalog hero

Needs Chrome or Chromium (set CHROME=/path if it is not found), FFmpeg, uv. Manim is run through uvx.
All text in the images is set in Questrial (assets/fonts/questrial, SIL OFL). Questrial has one weight,
so bold is switched off rather than faked by the browser.
Nothing here is mocked: the 3D frame is the Three.js starter, the maths frame is the Manim starter,
the captions are burned by captions/burn.py from real Whisper timings, the beat grid is music/beats.py
run on a synthesised 120 BPM track. The stickman and Lemo-Opuscar style sheets use those projects' own
preview pictures (pinned in data/styles.json, fetched from jsDelivr), with their licences and credits.
"""
import html as htmllib
import json
import os
import shutil
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor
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


def fetch_previews(src, ids):
    """Download upstream preview pictures (pinned commit) into .build/cache; returns {id: local path}."""
    cache = BUILD / "cache" / src["repo"].replace("/", "_")
    cache.mkdir(parents=True, exist_ok=True)

    def one(i):
        rel = src["path"].format(id=i)
        dst = cache / Path(rel).name
        if not dst.exists() or dst.stat().st_size == 0:
            url = f"https://cdn.jsdelivr.net/gh/{src['repo']}@{src['commit']}/{rel}"
            with urllib.request.urlopen(url, timeout=60) as r:
                dst.write_bytes(r.read())
        return i, dst

    with ThreadPoolExecutor(8) as pool:
        return dict(pool.map(one, ids))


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
    data = styles_data()
    stick = fetch_previews(data["stickman"], ["b9"])["b9"]
    opus = fetch_previews(data["opuscar"], ["ukiyoe"])["ukiyoe"]
    tiles = [(ROOT / "plugins/anidoodle/skills/anidoodle/assets/styles.jpg", "50% 50%"),
             (OUT / "3d-threejs.jpg", "50% 50%"),
             (stick, "50% 50%"),
             (OUT / "product-ui.jpg", "88% 45%"),
             (opus, "50% 50%"),
             (OUT / "maths-manim.jpg", "50% 60%"),
             (ROOT / "plugins/launch-motion/skills/product-launch-motion/legacy/still-1.jpg", "35% 50%"),
             (BUILD / "cap-pop.png", "50% 66%")]
    imgs = "".join(f'<div class="c" style="background-image:url({p.as_uri()});background-position:{pos}"></div>' for p, pos in tiles)
    html = f"""<!doctype html><meta charset="utf-8"><style>
      body{{margin:0;width:1600px;height:560px;background:#0A0A0B;color:#F5F5F4;font-family:Inter,-apple-system,"Helvetica Neue",Arial,sans-serif;overflow:hidden}}
      .t{{position:absolute;left:64px;top:64px;width:520px}}
      h1{{margin:0;font-size:84px;letter-spacing:-.035em;font-weight:800}} h1 span{{color:#7C8CFF}}
      p{{font-size:26px;line-height:1.4;color:#B5B5BD;margin:20px 0 0}}
      .chips{{margin-top:30px;display:flex;flex-wrap:wrap;gap:10px}} .chips b{{font-weight:600;font-size:17px;padding:8px 14px;border:1px solid #2A2A31;border-radius:999px;color:#D0D0D6}}
      .g{{position:absolute;left:620px;top:40px;width:940px;height:480px;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:1fr 1fr;gap:12px}}
      .c{{border-radius:14px;background-size:cover;border:1px solid #26262C}}</style>
      <div class="t"><h1>agent-<span>motions</span></h1>
      <p>An open-source setup for making AI-generated content with coding agents.</p>
      <div class="chips"><b>Video</b><b>2D &amp; 3D animation</b><b>157 styles</b><b>Stills</b><b>Scripts &amp; copy</b><b>Voice &amp; music</b><b>Captions</b><b>Shorts &amp; longform</b><b>Launch &amp; marketing</b></div></div>
      <div class="g">{imgs}</div>"""
    shot(page("hero.html", html), BUILD / "hero.png", 1600, 560)
    to_jpg(BUILD / "hero.png", OUT / "hero.jpg")


SHEET_CSS = """
  body{margin:0;width:1600px;background:#0A0A0B;color:#F5F5F4;overflow:hidden}
  .wrap{padding:40px 64px 44px}
  h2{margin:0;font-size:34px} h2 span{color:#8A8A93}
  .note{margin:10px 0 0;font-size:17px;color:#8A8A93}
  .grp{margin-top:30px} .grp h3{margin:0 0 12px;font-size:20px;color:#B5B5BD;letter-spacing:.02em}
  .grp h3 b{color:#7C8CFF}
  .row{display:grid;gap:12px}
  figure{margin:0} figure img{width:100%;display:block;border-radius:8px;border:1px solid #26262C;background:#15151A}
  figcaption{margin-top:7px;font-size:14px;color:#D0D0D6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  figcaption i{font-style:normal;color:#7C8CFF;margin-right:6px}
"""


def tile(path, label, code=""):
    code = f"<i>{htmllib.escape(code)}</i>" if code else ""
    label = htmllib.escape(htmllib.unescape(label))  # some upstream names arrive HTML-escaped already
    return f'<figure><img src="{path.as_uri()}"><figcaption>{code}{label}</figcaption></figure>'


def sheet(name, body, out_name, width_out=1600):
    p = page(f"{name}.html", f'<!doctype html><meta charset="utf-8"><style>{SHEET_CSS}</style><div class="wrap" id="w">{body}</div>')
    # height follows the content: render tall, then crop below the last row that differs from the empty background
    shot(p, BUILD / f"{name}.png", 1600, 3000)
    im = Image.open(BUILD / f"{name}.png").convert("RGB")
    a = np.array(im).astype(int)
    rows = np.where(np.abs(a - a[-1, -1]).max(axis=(1, 2)) > 12)[0]
    im.crop((0, 0, 1600, min(im.height, int(rows.max()) + 44))).save(BUILD / f"{name}.png")
    to_jpg(BUILD / f"{name}.png", OUT / out_name, width_out)


def styles_data():
    return json.loads((GAL / "data/styles.json").read_text())


def stickman():
    src = styles_data()["stickman"]
    files = fetch_previews(src, [st["id"] for g in src["groups"] for st in g["styles"]])
    groups = "".join(
        f'<div class="grp"><h3>{htmllib.escape(g["name"])}</h3><div class="row" style="grid-template-columns:repeat(5,minmax(0,1fr))">'
        + "".join(tile(files[st["id"]], st["name"], st["id"].upper()) for st in g["styles"]) + "</div></div>"
        for g in src["groups"])
    body = (f'<h2>20 stickman and whiteboard styles <span>· stickman plugin (optional)</span></h2>'
            f'<p class="note">Preview pictures from stickman-video-director by kaomei, © {htmllib.escape(src["credit"])}, MIT.</p>{groups}')
    sheet("stickman", body, "styles-stickman.jpg")


def opuscar():
    src = styles_data()["opuscar"]
    shown = [st for c in src["categories"] for st in c["styles"] if st["id"] not in src["excluded"]]
    files = fetch_previews(src, [st["id"] for st in shown])
    cats = []
    for n, c in enumerate(src["categories"], 1):
        keep = [st for st in c["styles"] if st["id"] not in src["excluded"]]
        cats.append(f'<div class="grp"><h3><b>{n:02d}</b> {htmllib.escape(c["name"])}</h3>'
                    '<div class="row" style="grid-template-columns:repeat(8,minmax(0,1fr))">'
                    + "".join(tile(files[st["id"]], st["name"]) for st in keep) + "</div></div>")
    body = (f'<h2>{len(shown)} of the 99 Lemo-Opuscar film styles <span>· lemo-opuscar plugin (optional)</span></h2>'
            f'<p class="note">Posters from Lemo-Opuscar by Lemomo (LemoLab), CC BY 4.0. Not shown: {len(src["excluded"])} '
            'whose pictures carry third-party material with its own terms.</p>' + "".join(cats))
    sheet("opuscar", body, "styles-opuscar.jpg")


CAPS = [  # (count, what, where)
    ("157", "animation styles", "32 hand-drawn · 20 stickman · 99 code-made films · 6 house looks"),
    ("~450", "motion blocks", "transitions, titles, kinetic type, charts, maps, overlays (HyperFrames)"),
    ("40", "3D shot recipes", "product, logo, maps, data, x-ray, worlds in Blender, plus Three.js"),
    ("6", "render engines", "HyperFrames, Remotion, Three.js, Blender, Manim, anidoodle"),
    ("9 + 7", "script kinds + copy formats", "shorts to documentaries; posts, threads, ads, YouTube"),
    ("4", "caption styles", "pop, karaoke, clean, boxed; English, Hindi and more"),
    ("21", "music vocabularies", "scored in code; beat grids, drops, fitting, ducking"),
    ("6", "delivery formats", "9:16, 4:5, 1:1, 16:9, 4K, 24 fps cinema at -14 LUFS"),
    ("5", "workflows", "shorts, longform, product launch, animated story, marketing"),
    ("8", "project templates", "from YouTube Shorts to documentaries and SaaS demos"),
    ("40", "UGC hooks", "app-short openings that went viral, with templates"),
    ("42", "bundled skills", "plus Remotion, MiniMax H3, stickman and Lemo-Opuscar from upstream"),
]


def capabilities():
    cards = "".join(f'<div class="k"><div class="n">{n}</div><div class="w">{htmllib.escape(w)}</div>'
                    f'<div class="d">{htmllib.escape(d)}</div></div>' for n, w, d in CAPS)
    html = f"""<!doctype html><meta charset="utf-8"><style>
      body{{margin:0;width:1600px;height:708px;background:#0A0A0B;color:#F5F5F4;overflow:hidden}}
      h2{{margin:0;position:absolute;left:64px;top:40px;font-size:34px}} h2 span{{color:#8A8A93}}
      .g{{position:absolute;left:64px;right:64px;top:118px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px}}
      .k{{border:1px solid #26262C;border-radius:16px;padding:22px 24px;background:#111115;height:170px;box-sizing:border-box}}
      .n{{font-size:46px;color:#7C8CFF;line-height:1}} .w{{font-size:21px;margin-top:12px}}
      .d{{font-size:15px;color:#8A8A93;margin-top:8px;line-height:1.4}}</style>
      <h2>What the setup can make <span>· one repo, any coding agent</span></h2><div class="g">{cards}</div>"""
    shot(page("capabilities.html", html), BUILD / "capabilities.png", 1600, 708)
    to_jpg(BUILD / "capabilities.png", OUT / "capabilities.jpg")


# anidoodle's own sheet (assets/styles.jpg) is an 8x4 grid of 392 px squares on a 400 x 444 pitch, in this order
ANIDOODLE_SHEET = ["ranunculus", "colouredPencil", "koi", "scrapbook", "pixelArt", "sumiE", "woodcut", "toyBrick",
                   "pocketWatch", "brokenColour", "scratchboard", "isometric", "balloon", "paintedOil", "embroidery", "halftone",
                   "wren", "midCentury", "stipple", "lowPoly", "moonPhases", "charcoalErasure", "rubberHose", "flatVector",
                   "fox", "paperCraft", "lighthouse", "blueprint", "mellan", "storybook", "folkTale", "dreamGlaze"]

# a small frame for each house look (they have no picture of their own): palette, type and layout from styles/<id>.md
HOUSE_TILES = {
    "cartoon": '<div class="h" style="background:#FFE3A3"><i style="left:8%;top:18%;width:34%;height:46%;background:#FF7A59;border-radius:50%;border:5px solid #B5432B"></i><i style="right:10%;top:12%;width:26%;height:34%;background:#5CC8A8;border-radius:40%;border:5px solid #2E7D66"></i><i style="left:44%;bottom:10%;width:30%;height:22%;background:#7C8CFF;border-radius:30px;border:5px solid #3E4AB0"></i><b style="left:8%;bottom:8%;color:#5A2E12;font-size:30px">Hello!</b></div>',
    "cinematic": '<div class="h" style="background:linear-gradient(115deg,#0B2A33 0%,#145A63 45%,#D9853B 100%)"><i style="left:0;right:0;top:0;height:13%;background:#000"></i><i style="left:0;right:0;bottom:0;height:13%;background:#000"></i><b style="left:0;right:0;top:44%;text-align:center;color:#F6E7D2;font-size:20px;letter-spacing:.45em">THE LONG DARK</b></div>',
    "claymation": '<div class="h" style="background:#F3E6D8"><i style="left:12%;bottom:16%;width:30%;height:42%;background:#F29E8E;border-radius:46% 46% 30% 30%;box-shadow:inset -8px -10px 0 #D97B6B,0 8px 10px rgba(0,0,0,.18)"></i><i style="left:48%;bottom:16%;width:22%;height:30%;background:#9CC9E8;border-radius:50%;box-shadow:inset -7px -8px 0 #75A9CC,0 8px 10px rgba(0,0,0,.18)"></i><i style="right:9%;bottom:16%;width:16%;height:50%;background:#F7D774;border-radius:40px;box-shadow:inset -6px -8px 0 #DDB84E,0 8px 10px rgba(0,0,0,.18)"></i><i style="left:0;right:0;bottom:0;height:16%;background:#CDB79E"></i></div>',
    "documentary": '<div class="h" style="background:radial-gradient(circle at 60% 40%,#B59B76,#5B4A35)"><i style="left:14%;top:16%;width:44%;height:52%;background:#D8C7A6;border:6px solid #F1E8D6;transform:rotate(-4deg);box-shadow:0 6px 12px rgba(0,0,0,.35)"></i><i style="left:6%;bottom:10%;width:62%;height:17%;background:rgba(20,16,12,.82)"></i><b style="left:9%;bottom:13%;color:#F1E8D6;font-size:18px">Lisbon, 1755</b></div>',
    "minimal-tech": '<div class="h" style="background:#0A0A0B"><i style="left:46%;top:20%;width:46%;height:60%;background:#1C1C1F;border:1px solid #2A2A2E;border-radius:10px"></i><i style="left:51%;top:32%;width:30%;height:6%;background:#2A2A2E;border-radius:4px"></i><i style="left:51%;top:44%;width:22%;height:6%;background:#7C8CFF;border-radius:4px"></i><b style="left:8%;top:34%;color:#F5F5F4;font-size:27px;line-height:1.1">Ship<br>faster.</b></div>',
    "motion-graphics": '<div class="h" style="background:#111"><i style="left:0;top:0;width:38%;height:100%;background:#FF3D5A"></i><i style="right:8%;bottom:14%;width:9%;height:30%;background:#FFD23F"></i><i style="right:20%;bottom:14%;width:9%;height:52%;background:#FFD23F"></i><i style="right:32%;bottom:14%;width:9%;height:18%;background:#FFD23F"></i><b style="left:6%;bottom:8%;color:#fff;font-size:58px;line-height:.9">3X</b></div>',
}


def catalog():
    """Every style in styles/catalog.json, numbered, in one picture."""
    cat = json.loads((ROOT / "styles/catalog.json").read_text())
    data = styles_data()
    # anidoodle: cut each style's square out of its sheet
    sheet_img = Image.open(ROOT / "plugins/anidoodle/skills/anidoodle/assets/styles.jpg").convert("RGB")
    ad_dir = BUILD / "cache" / "anidoodle"
    ad_dir.mkdir(parents=True, exist_ok=True)
    ad = {}
    for i, sid in enumerate(ANIDOODLE_SHEET):
        c, r = i % 8, i // 8
        f = ad_dir / f"{sid}.jpg"
        sheet_img.crop((4 + 400 * c, 4 + 444 * r, 396 + 400 * c, 396 + 444 * r)).save(f, quality=90)
        ad[sid] = f
    st = fetch_previews(data["stickman"], [s["id"].lower() for s in cat["styles"] if s["source"] == "stickman"])
    excluded = data["opuscar"]["excluded"]
    op = fetch_previews(data["opuscar"], [s["id"] for s in cat["styles"] if s["source"] == "lemo-opuscar" and s["id"] not in excluded])

    def picture(s):
        if s["source"] == "house":
            return HOUSE_TILES[s["id"]]
        path = {"anidoodle": lambda: ad.get(s["id"]), "stickman": lambda: st.get(s["id"].lower()),
                "lemo-opuscar": lambda: op.get(s["id"])}[s["source"]]()
        if path is None:
            return '<div class="h none"><span>picture not shown:<br>third-party material</span></div>'
        return f'<div class="h"><img src="{path.as_uri()}"></div>'

    sections = []
    for key, src in cat["sources"].items():
        rows = [s for s in cat["styles"] if s["source"] == key]
        tiles = "".join(
            f'<figure>{picture(s)}<em>{s["n"]}</em><figcaption>{htmllib.escape(htmllib.unescape(s["name"]))}</figcaption></figure>'
            for s in rows)
        opt = ' <span>optional plugin</span>' if src["optional"] else ""
        sections.append(f'<section><h3><b>{rows[0]["n"]}–{rows[-1]["n"]}</b> {htmllib.escape(src["label"])}{opt}</h3>'
                        f'<div class="grid">{tiles}</div></section>')
    css = """
      body{margin:0;width:1600px;background:#0A0A0B;color:#F5F5F4;overflow:hidden}
      .wrap{padding:48px 48px 52px}
      h2{margin:0;font-size:56px} h2 span{color:#8A8A93}
      .lead{margin:14px 0 0;font-size:25px;line-height:1.35;color:#B5B5BD} .lead code{color:#7C8CFF;font-family:inherit}
      section{margin-top:50px} h3{margin:0 0 18px;font-size:34px;color:#E4E4E8}
      h3 b{color:#7C8CFF;margin-right:10px} h3 span{font-size:19px;color:#8A8A93;border:1px solid #33333A;border-radius:99px;padding:4px 12px;margin-left:10px;vertical-align:5px}
      .grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:18px 14px}
      figure{margin:0;position:relative}
      .h{position:relative;aspect-ratio:4/3;border-radius:12px;overflow:hidden;background:#15151A;border:1px solid #26262C}
      .h img{width:100%;height:100%;object-fit:cover;display:block}
      .h i,.h b{position:absolute;display:block;font-style:normal;font-weight:400}
      .none{display:flex;align-items:center;justify-content:center;text-align:center;background:repeating-linear-gradient(135deg,#15151A 0 12px,#191920 12px 24px)}
      .none span{font-size:17px;color:#6E6E78;line-height:1.35}
      em{position:absolute;left:8px;top:8px;font-style:normal;font-size:32px;line-height:1;padding:6px 11px 5px;border-radius:10px;background:rgba(10,10,11,.88);color:#fff;border:2px solid rgba(255,255,255,.22)}
      figcaption{margin-top:8px;font-size:21px;color:#E4E4E8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    """
    n = len(cat["styles"])
    html = (f'<!doctype html><meta charset="utf-8"><style>{css}</style><div class="wrap">'
            f'<h2>{n} animation styles <span>· one number each</span></h2>'
            f'<p class="lead">Ask for a style by its number: <code>make a 30 s reel in style 81</code>. '
            f'The agent looks it up with <code>node scripts/style.ts 81</code>; the full list is styles/CATALOG.md.</p>'
            + "".join(sections) + "</div>")
    p = page("catalog.html", html)
    shot(p, BUILD / "catalog.png", 1600, 7800)
    im = Image.open(BUILD / "catalog.png").convert("RGB")
    a = np.array(im).astype(int)
    rows = np.where(np.abs(a - a[-1, -1]).max(axis=(1, 2)) > 12)[0]
    im.crop((0, 0, 1600, min(im.height, int(rows.max()) + 60))).save(BUILD / "catalog.png")
    to_jpg(BUILD / "catalog.png", OUT / "styles-all.jpg", q=82)


STEPS = {"threejs": threejs, "manim": manim, "ui": ui, "captions": captions, "music": music,
         "formats": formats, "stickman": stickman, "opuscar": opuscar, "capabilities": capabilities, "catalog": catalog, "hero": hero}

if __name__ == "__main__":
    BUILD.mkdir(parents=True, exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    for name in sys.argv[1:] or list(STEPS):
        print(f"[{name}]")
        STEPS[name]()
