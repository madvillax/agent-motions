"""Paint the face feature map from the measured landmarks (ck/face_lm.json).
R = ink (brows, lash line and eye rim, lid crease, mouth line, nostrils), G = lip tint, B = shadow accents.
The map is a front projection of the rest head: x in [X0, X0+W], z in [Z0, Z0+H]. Nothing here comes from a picture."""
import json, math, random, sys
from PIL import Image, ImageDraw, ImageFilter
ck, out = sys.argv[1], sys.argv[2]
FL = json.load(open(ck + '/face_lm.json'))
X0, Z0, W, H = FL['map']; S = 1024; SS = 4; N = S * SS; mm = N / (W * 1000.0)
P = lambda x, z: ((x - X0) / W * N, (1 - (z - Z0) / H) * N)
R = Image.new('L', (N, N), 0); G = Image.new('L', (N, N), 0); B = Image.new('L', (N, N), 0)
dR, dG, dB = ImageDraw.Draw(R), ImageDraw.Draw(G), ImageDraw.Draw(B)
ex, ey, ez = FL['eye']; T1 = FL['T1']; n = len(T1)
ss = lambda a, b, t: (lambda u: u * u * (3 - 2 * u))(min(1.0, max(0.0, (t - a) / (b - a))))
def ell(d, cx, cz, rx, rz, rot, fill):
    pts = []
    for i in range(28):
        a = i / 28 * 2 * math.pi; x = rx * math.cos(a); z = rz * math.sin(a)
        pts.append(P(cx + x * math.cos(rot) - z * math.sin(rot), cz + x * math.sin(rot) + z * math.cos(rot)))
    d.polygon(pts, fill=fill)
def interp(tab, x):
    for (x0, z0), (x1, z1) in zip(tab, tab[1:]):
        if x0 <= x <= x1: return z0 + (z1 - z0) * (x - x0) / (x1 - x0)
    return tab[0][1] if x < tab[0][0] else tab[-1][1]
BLO = [(0.0102, 1.6908), (0.0190, 1.6914), (0.0300, 1.6926), (0.0410, 1.6946), (0.0490, 1.6958), (0.0575, 1.6952)]      # brow, lower edge (inner to tail)
BUP = [(0.0112, 1.6962), (0.0150, 1.6980), (0.0240, 1.6990), (0.0360, 1.7000), (0.0450, 1.7006), (0.0525, 1.6988), (0.0575, 1.6962)]      # upper edge
for sg in (1, -1):
    top = [(ex + t['dx'], ez + t['rt'] * math.sin(t['pt'])) for t in T1]; bot = [(ex + t['dx'], ez + t['rb'] * math.sin(t['pb'])) for t in T1]
    lash = [0.00045 + 0.00055 * ss(0.3, 0.8, i / (n - 1)) for i in range(n)]
    # eye rim and lash line: the opening itself, a little wider at the top and toward the outer corner
    dR.polygon([P(sg * x, z + lash[i]) for i, (x, z) in enumerate(top)] + [P(sg * x, z - 0.0002) for x, z in reversed(bot)], fill=255)
    cx, cz = top[-1]; dR.polygon([P(sg * top[-3][0], top[-3][1] + lash[-3]), P(sg * (cx + 0.0024), cz + 0.0013), P(sg * top[-2][0], bot[-2][1])], fill=255)     # outer flick
    # lid crease
    cr = [(x, z + 0.0018 + 0.0010 * math.sin(math.pi * i / (n - 1))) for i, (x, z) in enumerate(top)][2:-1]
    dR.line([P(sg * x, z) for x, z in cr], fill=150, width=max(1, int(0.42 * mm)), joint='curve')
    # shadows: under the lower lid, beside the nose bridge, under the brow
    dB.polygon([P(sg * x, z - 0.0003) for x, z in bot[1:-1]] + [P(sg * x, z - 0.0036) for x, z in reversed(bot[1:-1])], fill=125)
    ell(dB, sg * (ex - 0.0155), ez + 0.002, 0.0038, 0.0065, 0, 105)
    dB.polygon([P(sg * x, z + 0.0006) for x, z in cr] + [P(sg * x, interp(BLO, x)) for x, z in reversed(cr)], fill=60)
    # brow: a heavy angular shape with broken upper edge
    dR.polygon([P(sg * x, z) for x, z in BLO + BUP[::-1]], fill=255)
    rnd = random.Random(11)
    for i in range(26):
        t = rnd.random(); x = 0.0105 + t * 0.044; zu = interp(BUP, x); ang = math.radians(rnd.uniform(20, 46) + 30 * (1 - min(1, t * 4))); ln = rnd.uniform(0.0011, 0.0023)
        dR.line([P(sg * x, zu - 0.0008), P(sg * (x + ln * math.cos(ang)), zu - 0.0008 + ln * math.sin(ang))], fill=255, width=max(1, int(0.40 * mm)))
    ell(dR, sg * 0.0088, 1.6402, 0.0019, 0.0008, sg * math.radians(20), 215)            # nostril
# mouth: line, lips, corners
ML = [(0.0, 1.62013), (0.0022, 1.62041), (0.0050, 1.62113), (0.0076, 1.62146), (0.0110, 1.62145), (0.0153, 1.62147), (0.0197, 1.62152), (0.0215, 1.62145)]
line = [(-x, z) for x, z in ML[:0:-1]] + ML
zm = 1.6214
upT = [(-0.0215, 0.0002), (-0.016, 0.0022), (-0.0105, 0.0040), (-0.0055, 0.0052), (0.0, 0.0041), (0.0055, 0.0052), (0.0105, 0.0040), (0.016, 0.0022), (0.0215, 0.0002)]
loB = [(-0.0195, -0.0006), (-0.015, -0.0034), (-0.009, -0.0058), (0.0, -0.0066), (0.009, -0.0058), (0.015, -0.0034), (0.0195, -0.0006)]
up = [P(x, z) for x, z in line] + [P(x, zm + d) for x, d in reversed(upT)]; lo = [P(x, z) for x, z in line] + [P(x, zm + d) for x, d in reversed(loB)]
dG.polygon(up, fill=255); dG.polygon(lo, fill=200); dB.polygon(up, fill=85)
dR.line([P(x, z) for x, z in line], fill=235, width=max(1, int(0.55 * mm)), joint='curve')
for sg in (1, -1): dR.line([P(sg * 0.0213, 1.62148), P(sg * 0.0236, 1.6204)], fill=165, width=max(1, int(0.5 * mm)))
ell(dB, 0, 1.6372, 0.0115, 0.0022, 0, 120); ell(dB, 0, 1.6118, 0.0085, 0.0020, 0, 85)
R = R.filter(ImageFilter.GaussianBlur(0.10 * mm)); G = G.filter(ImageFilter.GaussianBlur(0.30 * mm)); B = B.filter(ImageFilter.GaussianBlur(1.0 * mm))
Image.merge('RGB', [c.resize((S, S), Image.LANCZOS) for c in (R, G, B)]).save(out)
print('wrote', out)
