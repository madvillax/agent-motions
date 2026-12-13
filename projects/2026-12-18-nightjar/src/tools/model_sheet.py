#!/usr/bin/env python3
"""Lay the rendered views out as a model sheet, in the same order as the user's reference sheet.
   python3 src/tools/model_sheet.py <stills dir> <out.png>
Needs the 16 stills written by shots.js (t_*, d_*, x_*, bust). Pillow only."""
import sys
from PIL import Image, ImageDraw, ImageFont
src, out = sys.argv[1], sys.argv[2]
W, H = 3344, 1882
BG, INK, DIM, RULE = (36, 34, 40), (226, 220, 212), (150, 144, 140), (88, 84, 90)
im = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(im)

def font(sz, bold=False):
    for path, idx in (('/System/Library/Fonts/HelveticaNeue.ttc', 1 if bold else 0), ('/System/Library/Fonts/Helvetica.ttc', 1 if bold else 0)):
        try: return ImageFont.truetype(path, sz, index=idx)
        except Exception: pass
    return ImageFont.load_default()
F_T, F_H, F_S, F_L, F_F = font(31, True), font(23, True), font(21), font(20), font(18)

def text(x, y, s, f, fill=INK, track=4, anchor='l'):
    """letter-spaced text; returns its width"""
    w = sum(d.textlength(c, font=f) + track for c in s) - track
    cx = x if anchor == 'l' else x - w / 2 if anchor == 'm' else x - w
    for c in s: d.text((cx, y), c, font=f, fill=fill); cx += d.textlength(c, font=f) + track
    return w
def header(x, y, title, sub, x2):
    w = text(x, y, title, F_H, INK, 5)
    if sub: w += 16 + text(x + w + 16, y + 1, sub, F_S, DIM, 4)
    d.line([(x + w + 28, y + 14), (x2, y + 14)], fill=RULE, width=2)
def put(name, x, y, frame=False, label=None, ly=None, fade=None):
    p = Image.open(f'{src}/{name}.png').convert('RGB')
    if fade:                                   # busts melt into the page at the sides and the bottom, as on a drawn sheet
        side, bottom = fade; m = Image.new('L', p.size, 255); px = m.load()
        for yy in range(p.height):
            fy = min(1.0, (p.height - 1 - yy) / bottom)
            for xx in range(p.width): px[xx, yy] = int(255 * min(1.0, xx / side, (p.width - 1 - xx) / side) * fy)
        im.paste(p, (x, y), m)
    else: im.paste(p, (x, y))
    if frame: d.rectangle([x - 1, y - 1, x + p.width, y + p.height], outline=RULE, width=2)
    if label: text(x + p.width / 2, ly if ly is not None else y + p.height + 16, label, F_L, INK, 4, 'm')
    return p.size

text(74, 20, 'NIGHTJAR  \u00b7  3D CHARACTER MODEL SHEET', F_T, INK, 8)
text(W - 62, 28, 'BUILT IN BAKU (HEADLESS BLENDER)  \u00b7  ORIGINAL FACE, SHEET COSTUME AND PALETTE', F_F, DIM, 5, 'r')
d.line([(74, 68), (W - 62, 68)], fill=RULE, width=2)

header(74, 86, 'TURNAROUND', '(FULL BODY)', 1840)
for name, cx, lab in (('t_front', 362, 'FRONT'), ('t_34', 790, '3/4'), ('t_side', 1190, 'SIDE'), ('t_back', 1620, 'BACK')):
    put(name, cx - 220, 116, label=lab, ly=1076)
d.line([(1894, 100), (1894, 1100)], fill=RULE, width=2)

header(1936, 86, 'HEAD & COSTUME DETAILS', '', W - 62)
put('d_hair', 1936, 138, True, 'HAIR DESIGN (SHAPE & TEXTURE)'); put('d_hairback', 2550, 138, True, 'HAIR (BACK)'); put('d_eye', 2896, 138, True, 'EYE / BROW DETAIL')
put('d_lapel', 1936, 498, True, 'LAPEL & BOW TIE'); put('d_cuff', 2512, 498, True, 'CUFF DETAIL'); put('d_pocket', 2898, 498, True, 'POCKET SQUARE')

header(1936, 874, 'COLOR PALETTE', '(AS BUILT: THE SHADER RAMPS)', W - 62)
PAL = (('SKIN (SHADOW TO LIGHT)', 1940, 2304, ['#3a2022', '#6e3a31', '#a7623f', '#cc874f', '#e8b37c']),
       ('HAIR', 2344, 2628, ['#150c0d', '#2a1512', '#3d1f19', '#713922', '#a15f30', '#c07a3c']),
       ('TUXEDO / FABRIC', 2668, 3012, ['#070506', '#130c0d', '#201617', '#2e2122', '#3f2f2e']),
       ('SHIRT / ACCENT', 3052, W - 62, ['#a59079', '#e4d2ba', '#f6ecdb']))
for lab, x0, x1, cols in PAL:
    sw = (x1 - x0) / len(cols)
    for i, c in enumerate(cols): d.rectangle([x0 + i * sw, 926, x0 + (i + 1) * sw, 1006], fill=c)
    d.rectangle([x0 - 1, 925, x1, 1006], outline=RULE, width=2)
    d.line([(x0, 1022), (x0, 1030), (x1, 1030), (x1, 1022)], fill=RULE, width=2)
    text((x0 + x1) / 2, 1048, lab, F_F, INK, 4, 'm')

d.line([(74, 1130), (W - 62, 1130)], fill=RULE, width=2)
header(74, 1150, 'EXPRESSIONS', '(HEAD CLOSEUPS: ONE RIG DIAL EACH, AT 1.0)', 2456)
for name, cx, lab in (('x_neutral', 322, 'NEUTRAL'), ('x_focused', 820, 'FOCUSED'), ('x_angry', 1308, 'ANGRY'), ('x_suspicious', 1804, 'SUSPICIOUS'), ('x_smile', 2276, 'SUBTLE SMILE')):
    put(name, cx - 240, 1190, label=lab, ly=1778, fade=(70, 110))
d.line([(2514, 1156), (2514, 1846)], fill=RULE, width=2)
header(2552, 1150, 'CINEMATIC BUST', '(LIGHTING REFERENCE)', W - 62)
put('bust', 2552, 1190, True)
text(74, 1846, 'src/char3.blend  \u00b7  67 bones  \u00b7  18 face shape keys on 24 rig dials  \u00b7  IK/FK arms and legs  \u00b7  procedural painted shaders, no image projection', F_F, DIM, 3)
im.save(out); print('wrote', out, im.size)
