import sys
import numpy as np
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA'))
alpha = a[..., 3]
print('alpha>0 bbox', np.argwhere(alpha > 128).min(0), np.argwhere(alpha > 128).max(0), 'coverage', (alpha > 128).mean())
# preview: subject over magenta, half size
bg = np.zeros_like(a[..., :3]); bg[:] = (255, 0, 200)
f = alpha[..., None] / 255.0
comp = (a[..., :3] * f + bg * (1 - f)).astype(np.uint8)
Image.fromarray(comp).resize((887, 400)).save(sys.argv[2])
