# Split the user's painting into depth layers for the Baku 2.5D scene.
#   uv run --with numpy --with pillow --with opencv-python-headless python3 -I src/tools/layers.py <project>
# In:  assets/art/hero.png (cropped painting), assets/art/hero-subject.png (Vision foreground cut-out)
# Out: assets/art/layers/{bg,body,hand}.png (RGBA, 2x Lanczos), rim.png (backlight edge map)
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

P = Path(sys.argv[1])
art = P / "assets/art"
out = art / "layers"
out.mkdir(parents=True, exist_ok=True)

rgb = np.asarray(Image.open(art / "hero.png").convert("RGB"))
H, W, _ = rgb.shape
subj = np.asarray(Image.open(art / "hero-subject.png").convert("RGBA"))[..., 3].astype(np.float32) / 255.0

def poly(points, blur=2.0):
    im = Image.new("L", (W, H), 0)
    ImageDraw.Draw(im).polygon(points, fill=255)
    if blur:
        im = im.filter(ImageFilter.GaussianBlur(blur))
    return np.asarray(im).astype(np.float32) / 255.0

# hand + gun + cuff: the foreground plane (pixel coords of hero.png)
HAND = [(540, 360), (805, 360), (850, 440), (885, 492), (925, 545), (965, 582), (1000, 606),
        (1085, 622), (1150, 636), (1212, 690), (1218, 800), (540, 800)]
# where the body continues behind the hand (jaw, neck, shirt, jacket)
BEHIND = [(952, 430), (1240, 430), (1240, 800), (1000, 800), (972, 600)]

hand_poly = poly(HAND, 1.5)
hand_a = subj * hand_poly
behind = poly(BEHIND, 1.5)

# body: the subject minus the hand, plus the region behind the hand where the body continues
body_a = np.clip(subj * (1 - hand_poly) + behind * (hand_poly > 0.02) * (subj > 0.5), 0, 1)
hole = ((hand_poly > 0.02) & (behind > 0.5)).astype(np.uint8) * 255
hole = cv2.dilate(hole, np.ones((7, 7), np.uint8))
# behind the hand is neck shadow and jacket: fill dark (jacket median), lighter only next to the shirt
jacket = np.median(rgb[700:800, 1300:1500].reshape(-1, 3), 0)
inp = cv2.inpaint(rgb, hole, 12, cv2.INPAINT_TELEA).astype(np.float32)
dark = np.ones_like(inp) * jacket
k = cv2.GaussianBlur((hole > 0).astype(np.float32), (0, 0), 10)[..., None]
fillc = dark * 0.85 + inp * 0.15
body_rgb = (rgb * (1 - k) + fillc * k).astype(np.uint8)

# background: paint out the whole subject, then extend 15% on every side
sub = cv2.dilate((subj > 0.05).astype(np.uint8) * 255, np.ones((15, 15), np.uint8))
small = cv2.resize(rgb, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
msmall = cv2.resize(sub, (W // 4, H // 4), interpolation=cv2.INTER_NEAREST)
fill = cv2.inpaint(small, msmall, 25, cv2.INPAINT_TELEA)
fill = cv2.GaussianBlur(cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC), (0, 0), 8)
m = cv2.GaussianBlur(sub.astype(np.float32) / 255.0, (0, 0), 6)[..., None]
bg = (rgb * (1 - m) + fill * m).astype(np.uint8)
padx, pady = int(W * 0.15), int(H * 0.15)
bg = cv2.copyMakeBorder(bg, pady, pady, padx, padx, cv2.BORDER_REFLECT)
edge = np.zeros(bg.shape[:2], np.float32)
edge[pady:-pady, padx:-padx] = 1
edge = cv2.GaussianBlur(edge, (0, 0), 40)[..., None]
bg = (bg * edge + cv2.GaussianBlur(bg, (0, 0), 30) * (1 - edge) * 0.8).astype(np.uint8)

# rim: the body's top and right edges, where a light from behind and above-right would catch
a = cv2.GaussianBlur(body_a, (0, 0), 1.2)
gx = cv2.Sobel(a, cv2.CV_32F, 1, 0, ksize=5)
gy = cv2.Sobel(a, cv2.CV_32F, 0, 1, ksize=5)
mag = np.sqrt(gx * gx + gy * gy) + 1e-6
outward = np.stack([-gx / mag, -gy / mag], -1)          # points out of the figure
light = np.array([0.62, -0.78])                           # right and up in image coords
facing = np.clip((outward @ light), 0, 1) ** 1.5
band = np.clip(body_a - cv2.erode(body_a, np.ones((23, 23), np.uint8)), 0, 1)
rim = cv2.GaussianBlur(band * facing * (mag > 0.01), (0, 0), 6.0) * body_a
rim = np.clip(rim / max(rim.max(), 1e-6) * 1.3, 0, 1)

def save_rgba(name, color, alpha, scale=2):
    im = Image.fromarray(np.dstack([color, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)]), "RGBA")
    im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=2, percent=40, threshold=2))
    im.save(out / name)

save_rgba("body.png", body_rgb, body_a)
save_rgba("hand.png", rgb, hand_a)
Image.fromarray(bg).resize((bg.shape[1] * 2, bg.shape[0] * 2), Image.LANCZOS).save(out / "bg.png")
Image.fromarray((rim * 255).astype(np.uint8)).resize((W * 2, H * 2), Image.LANCZOS).save(out / "rim.png")

# checks: layers over magenta, and the rim over the painting
def over(color, alpha, bgc=(255, 0, 200)):
    f = np.clip(alpha, 0, 1)[..., None]
    return (color * f + np.array(bgc) * (1 - f)).astype(np.uint8)
check = np.vstack([np.hstack([over(body_rgb, body_a), over(rgb, hand_a)]),
                   np.hstack([cv2.resize(bg, (W, H)), np.clip(rgb * 0.5 + rim[..., None] * 255, 0, 255).astype(np.uint8)])])
Image.fromarray(check).resize((W, H)).save(P / "stills/layers-check.png")
print("ok", W, H, "hand px", int((hand_a > 0.5).sum()), "body px", int((body_a > 0.5).sum()))
