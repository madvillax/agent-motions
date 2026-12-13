import sys
import numpy as np
from PIL import Image, ImageDraw
im = Image.open(sys.argv[1]).convert('RGB')
x0, y0, x1, y1 = map(int, sys.argv[3:7])
c = im.crop((x0, y0, x1, y1))
# brighten for visibility
a = np.asarray(c).astype(float); a = np.clip(a * 2.2 + 10, 0, 255).astype(np.uint8)
c = Image.fromarray(a)
d = ImageDraw.Draw(c)
for x in range(x0 - x0 % 50 + 50, x1, 50):
    d.line([(x - x0, 0), (x - x0, y1 - y0)], fill=(0, 255, 255) if x % 100 == 0 else (0, 120, 120), width=1)
    if x % 100 == 0: d.text((x - x0 + 2, 2), str(x), fill=(255, 255, 0))
for y in range(y0 - y0 % 50 + 50, y1, 50):
    d.line([(0, y - y0), (x1 - x0, y - y0)], fill=(0, 255, 255) if y % 100 == 0 else (0, 120, 120), width=1)
    if y % 100 == 0: d.text((2, y - y0 + 2), str(y), fill=(255, 255, 0))
c.save(sys.argv[2])
