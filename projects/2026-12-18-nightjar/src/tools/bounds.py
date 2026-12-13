import sys
import numpy as np
from PIL import Image
im = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float)
h, w, _ = im.shape
lum = im.mean(2)
rows = lum.mean(1); cols = lum.mean(0)
print('size', w, h)
print('row means top 0-100 step 5:', [int(rows[i]) for i in range(0, 100, 5)])
print('row means bottom:', [(i, int(rows[i])) for i in range(h-12, h)])
print('col means right:', [(i, int(cols[i])) for i in range(w-12, w)])
print('col means left:', [(i, int(cols[i])) for i in range(0, 8)])
# max per row in top band to find the bar edge
print('row max top:', [(i, int(lum[i].max())) for i in range(60, 90)])
