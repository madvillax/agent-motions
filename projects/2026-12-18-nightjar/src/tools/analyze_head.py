"""Measure the head dump (ck/head_dump.json): eye opening and lid margins, mouth slit pairs, face profile, ears, hair cap."""
import json, math, sys
P = sys.argv[1]
D = json.load(open(P + '/head_dump.json')); LM = json.load(open(P + '/landmarks.json'))
def tri(l): return [l[i:i+3] for i in range(0, len(l), 3)]
B = D['Body']; V = tri(B['V']); N = tri(B['N']); F = B['F']; wH = B['wH']
sub = lambda a, b: [a[0]-b[0], a[1]-b[1], a[2]-b[2]]
dot = lambda a, b: a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def nrm(a):
    l = math.sqrt(dot(a, a)) or 1.0; return [a[0]/l, a[1]/l, a[2]/l]
c = LM['eye']; r = LM['eyeR']
print('eye', c, 'r', r, 'nv', len(V), 'nf', len(F))
# ---- skin coverage near the left eye, front projection (x,z), 0.25 mm cells
G = 0.00025; W = 0.026; H = 0.022; nx = int(2*W/G); nz = int(2*H/G)
cov = [[None]*nx for _ in range(nz)]
for f in F:
    pts = [V[i] for i in f]; cen = [sum(p[k] for p in pts)/len(pts) for k in range(3)]
    if abs(cen[0]-c[0]) > W+0.012 or abs(cen[2]-c[2]) > H+0.012 or cen[1] > c[1]+0.004: continue
    nf = nrm([sum(N[i][k] for i in f) for k in range(3)]); s = dot(nf, nrm(sub(cen, c)))
    if s < 0.12: continue
    for t in range(1, len(f)-1):
        a, b, d = pts[0], pts[t], pts[t+1]
        x0 = min(a[0], b[0], d[0]); x1 = max(a[0], b[0], d[0]); z0 = min(a[2], b[2], d[2]); z1 = max(a[2], b[2], d[2])
        den = (b[2]-d[2])*(a[0]-d[0]) + (d[0]-b[0])*(a[2]-d[2])
        if abs(den) < 1e-14: continue
        for iz in range(max(0, int((z0-c[2]+H)/G)), min(nz, int((z1-c[2]+H)/G)+2)):
            pz = c[2]-H+(iz+0.5)*G
            for ix in range(max(0, int((x0-c[0]+W)/G)), min(nx, int((x1-c[0]+W)/G)+2)):
                px = c[0]-W+(ix+0.5)*G
                l1 = ((b[2]-d[2])*(px-d[0]) + (d[0]-b[0])*(pz-d[2]))/den; l2 = ((d[2]-a[2])*(px-d[0]) + (a[0]-d[0])*(pz-d[2]))/den; l3 = 1-l1-l2
                if l1 < -1e-4 or l2 < -1e-4 or l3 < -1e-4: continue
                y = l1*a[1]+l2*b[1]+l3*d[1]
                if cov[iz][ix] is None or y < cov[iz][ix]: cov[iz][ix] = y
# flood the opening from a seed below the eye centre
hole = [[False]*nx for _ in range(nz)]; seed = (int((H-0.002)/G), int(W/G)); st = [seed]; leak = False
if cov[seed[0]][seed[1]] is not None: print('seed covered!')
while st:
    iz, ix = st.pop()
    if iz < 0 or iz >= nz or ix < 0 or ix >= nx: leak = True; continue
    if hole[iz][ix] or cov[iz][ix] is not None: continue
    hole[iz][ix] = True; st += [(iz+1, ix), (iz-1, ix), (iz, ix+1), (iz, ix-1)]
print('leak', leak)
for iz in range(nz-1, -1, -4):
    print(''.join(('.' if hole[iz][ix] else ('#' if cov[iz][ix] is not None else ' ')) for ix in range(0, nx, 4)), '%+.0f' % ((iz*G-H)*1000))
print('margins: dx mm | bottom dz, top dz | y at bottom, y at top (mm rel eye) | rho bottom, rho top')
tab = []
for dxm in range(-18, 22, 2):
    ix = int((dxm/1000.0+W)/G); col = [iz for iz in range(nz) if hole[iz][ix]]
    if not col: continue
    b, t = min(col), max(col); yb = next((cov[i][ix] for i in range(b-1, max(-1, b-9), -1) if cov[i][ix] is not None), None); yt = next((cov[i][ix] for i in range(t+1, min(nz, t+9)) if cov[i][ix] is not None), None)
    zb = b*G-H; zt = (t+1)*G-H; row = [dxm, round(zb*1000, 2), round(zt*1000, 2)]
    for y, z in ((yb, zb), (yt, zt)):
        row.append(None if y is None else round((y-c[1])*1000, 2))
    for y, z in ((yb, zb), (yt, zt)):
        row.append(None if y is None else round(math.sqrt((dxm/1000.0)**2+(y-c[1])**2+z*z)*1000, 2))
    tab.append(row); print(row)
json.dump(tab, open(P + '/eye_margins.json', 'w'))
# closest skin approach to the eye centre
near = sorted((math.dist(V[i], c), i) for i in range(len(V)) if V[i][0] > 0 and math.dist(V[i], c) < 0.02)
print('closest verts rho mm:', [round(d*1000, 2) for d, i in near[:12]])
# ---- mouth slit: coincident pairs
mz = LM['mouthZ']; nb = [i for i, p in enumerate(V) if abs(p[0]) < 0.04 and abs(p[2]-mz) < 0.014 and p[1] < -0.04]
pairs = []
for ia in range(len(nb)):
    for ib in range(ia+1, len(nb)):
        a, b = nb[ia], nb[ib]
        if math.dist(V[a], V[b]) < 0.00045: pairs.append((a, b) if V[a][2] > V[b][2] else (b, a))
pairs.sort(key=lambda q: V[q[0]][0])
print('mouth pairs (x, y, zU, zL mm):', [[round(V[u][0]*1000, 1), round(V[u][1]*1000, 1), round(V[u][2]*1000, 2), round(V[l][2]*1000, 2)] for u, l in pairs])
front = min(V[u][1] for u, l in pairs) if pairs else -0.09
rows = {}
for i in nb:
    p = V[i]
    if abs(p[0]) < 0.02 and p[1] > front+0.0012 and abs(p[2]-mz) < 0.006: rows.setdefault(round(p[2]*1000, 1), []).append(round(p[1]*1000, 1))
print('mouth interior rows z -> y list:', {k: sorted(set(v)) for k, v in sorted(rows.items())})
# ---- profiles
def prof(x0, half=0.005):
    out = []
    z = 1.575
    while z < 1.795:
        ys = [p[1] for p in V if abs(p[0]-x0) < half and abs(p[2]-z) < 0.0035]
        out.append([round(z, 3), round(min(ys)*1000, 1) if ys else None]); z += 0.006
    return out
print('profile x=0 (z, front y mm):', prof(0.0))
print('profile x=eye:', prof(c[0]))
print('profile x=0.055:', prof(0.055))
# widths
for z in (1.60, 1.62, 1.64, 1.66, 1.68, 1.70, 1.72, 1.74, 1.76):
    xs = [abs(p[0]) for p in V if abs(p[2]-z) < 0.004]; print('z', z, 'max|x|', round(max(xs)*1000, 1), end=' | ')
print()
ear = [p for p in V if p[0] > 0.066 and 1.60 < p[2] < 1.75]
print('ear bbox', [round(min(p[k] for p in ear)*1000, 1) for k in range(3)], [round(max(p[k] for p in ear)*1000, 1) for k in range(3)], len(ear))
# ---- hair cap
Hc = tri(D['HairCap']['V']); ch = [0.0, 0.02, 1.70]
print('cap bbox', [round(min(p[k] for p in Hc)*1000, 1) for k in range(3)], [round(max(p[k] for p in Hc)*1000, 1) for k in range(3)])
def sph(p):
    d = sub(p, ch); rr = math.sqrt(dot(d, d)); return math.degrees(math.atan2(d[0], -d[1])), math.degrees(math.asin(d[2]/rr)), rr
cs = [sph(p) for p in Hc]; bs = [sph(p) for p in V if p[2] > 1.60]
print('az: cap min el | cap radius at el 20,50,80 | skull radius at el 20,50,80 (mm)')
for az in range(-180, 181, 30):
    def da(a): return abs((a-az+180) % 360-180)
    sel = [q for q in cs if da(q[0]) < 13]
    def rad_at(src, el):
        s2 = [q[2] for q in src if da(q[0]) < 16 and abs(q[1]-el) < 9]; return round(max(s2)*1000) if s2 else None
    print(az, round(min(q[1] for q in sel)) if sel else None, [rad_at(cs, e) for e in (20, 50, 80)], [rad_at(bs, e) for e in (20, 50, 80)])
