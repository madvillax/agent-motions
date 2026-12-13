"""Radius maps for the hair: distance from the head centre to the skull and to the stock hair cap, on an (azimuth, elevation) grid.
Azimuth 0 = front (-Y), positive toward +X (the character's left); elevation up from the horizontal."""
import json, math, sys
P = sys.argv[1]; D = json.load(open(P + '/head_dump.json'))
tri = lambda l: [l[i:i+3] for i in range(0, len(l), 3)]
ch = [0.0, 0.02, 1.70]; STEP = 6; AZ = list(range(-180, 181, STEP)); EL = list(range(-60, 91, STEP))
sub = lambda a, b: (a[0]-b[0], a[1]-b[1], a[2]-b[2]); dot = lambda a, b: a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
cross = lambda a, b: (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
def nrm(a):
    l = math.sqrt(dot(a, a)) or 1.0; return (a[0]/l, a[1]/l, a[2]/l)
rays = [[(math.sin(math.radians(a))*math.cos(math.radians(e)), -math.cos(math.radians(a))*math.cos(math.radians(e)), math.sin(math.radians(e))) for a in AZ] for e in EL]
def cast(V, F, ok):
    M = [[None]*len(AZ) for _ in EL]
    for f in F:
        if not ok(f): continue
        for t in range(1, len(f)-1):
            a, b, c = sub(V[f[0]], ch), sub(V[f[t]], ch), sub(V[f[t+1]], ch)
            cen = nrm(((a[0]+b[0]+c[0]), (a[1]+b[1]+c[1]), (a[2]+b[2]+c[2])))
            cmin = min(dot(nrm(a), cen), dot(nrm(b), cen), dot(nrm(c), cen)) - 0.01
            e1 = sub(b, a); e2 = sub(c, a)
            for ie, row in enumerate(rays):
                for ia, d in enumerate(row):
                    if dot(d, cen) < cmin: continue
                    h = cross(d, e2); det = dot(e1, h)
                    if abs(det) < 1e-12: continue
                    s = (-a[0], -a[1], -a[2]); u = dot(s, h)/det
                    if u < -1e-6 or u > 1+1e-6: continue
                    q = cross(s, e1); v = dot(d, q)/det
                    if v < -1e-6 or u+v > 1+1e-6: continue
                    tt = dot(e2, q)/det
                    if tt > 0 and (M[ie][ia] is None or tt > M[ie][ia]): M[ie][ia] = round(tt, 5)
    return M
Bv = tri(D['Body']['V']); Cv = tri(D['HairCap']['V'])
Rs = cast(Bv, D['Body']['F'], lambda f: all(Bv[i][2] > 1.56 and abs(Bv[i][0]) < 0.09 for i in f))
Rc = cast(Cv, D['HairCap']['F'], lambda f: True)
hl = []
for ia in range(len(AZ)):
    col = [EL[ie] for ie in range(len(EL)) if Rc[ie][ia] is not None]; hl.append(min(col) if col else None)
json.dump({'ch': ch, 'az0': -180, 'el0': -60, 'step': STEP, 'Rs': Rs, 'Rc': Rc, 'hairline': hl}, open(P + '/hair_maps.json', 'w'))
print('hairline el by az:', {AZ[i]: hl[i] for i in range(0, len(AZ), 5)})
for e in (0, 30, 60, 84):
    ie = EL.index(e); print('el', e, 'cap-skull mm:', [None if Rc[ie][ia] is None or Rs[ie][ia] is None else round((Rc[ie][ia]-Rs[ie][ia])*1000) for ia in range(0, len(AZ), 5)])
# ---- finer front hairline: lowest elevation (1.5 deg steps) at which a ray meets the cap, for the front half
tris = []
for f in D['HairCap']['F']:
    for t in range(1, len(f)-1):
        a, b, c = sub(Cv[f[0]], ch), sub(Cv[f[t]], ch), sub(Cv[f[t+1]], ch); cen = nrm((a[0]+b[0]+c[0], a[1]+b[1]+c[1], a[2]+b[2]+c[2]))
        tris.append((a, sub(b, a), sub(c, a), cen, min(dot(nrm(a), cen), dot(nrm(b), cen), dot(nrm(c), cen)) - 0.01))
def hits(d):
    for a, e1, e2, cen, cmin in tris:
        if dot(d, cen) < cmin: continue
        h = cross(d, e2); det = dot(e1, h)
        if abs(det) < 1e-12: continue
        s = (-a[0], -a[1], -a[2]); u = dot(s, h)/det
        if u < 0 or u > 1: continue
        q = cross(s, e1); v = dot(d, q)/det
        if v < 0 or u+v > 1: continue
        if dot(e2, q)/det > 0: return True
    return False
fine = {}
for az in range(-96, 97, 6):
    el = -30.0; found = None
    while el <= 60:
        d = (math.sin(math.radians(az))*math.cos(math.radians(el)), -math.cos(math.radians(az))*math.cos(math.radians(el)), math.sin(math.radians(el)))
        if hits(d): found = el; break
        el += 1.5
    fine[az] = found
M = json.load(open(P + '/hair_maps.json')); M['fine'] = fine; json.dump(M, open(P + '/hair_maps.json', 'w'))
print('fine hairline:', fine)
