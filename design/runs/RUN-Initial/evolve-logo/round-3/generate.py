#!/usr/bin/env python3
"""Round 3 generator for the logo evolution. Deterministic (seeded). Writes A..H .svg and meta.json here."""
import json, math, random, os
OUT = os.path.dirname(os.path.abspath(__file__))
SEG = [((90,42),(90,24),(38,22),(38,46)), ((38,46),(38,68),(90,60),(90,84)), ((90,84),(90,108),(38,104),(38,86))]

def bez(p, t):
    a,b,c,d = p; u = 1-t
    return (u**3*a[0]+3*u*u*t*b[0]+3*u*t*t*c[0]+t**3*d[0], u**3*a[1]+3*u*u*t*b[1]+3*u*t*t*c[1]+t**3*d[1])

def centerline(n=40):
    pts = []
    for si, seg in enumerate(SEG):
        for i in range(n + (1 if si == 2 else 0)):
            pts.append(bez(seg, i/n))
    # normals
    res = []
    for i, p in enumerate(pts):
        a = pts[max(i-1, 0)]; b = pts[min(i+1, len(pts)-1)]
        dx, dy = b[0]-a[0], b[1]-a[1]; L = math.hypot(dx, dy) or 1
        res.append((p[0], p[1], -dy/L, dx/L))
    return res
CL = centerline()
N = len(CL)

def noise(seed, amp=1.0, k=3):
    r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in range(k)]; fr = [r.uniform(2, 7) for _ in range(k)]
    return lambda s: amp * sum(math.sin(fr[j]*s*6.28+ph[j]) for j in range(k)) / k

def smooth(points, closed=True):
    n = len(points); d = ''
    get = (lambda i: points[i % n]) if closed else (lambda i: points[min(max(i, 0), n-1)])
    d = f'M{points[0][0]:.1f} {points[0][1]:.1f}'
    rng = range(n) if closed else range(n-1)
    for i in rng:
        p0, p1, p2, p3 = get(i-1), get(i), get(i+1), get(i+2)
        c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6); c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        d += f'C{c1[0]:.1f} {c1[1]:.1f} {c2[0]:.1f} {c2[1]:.1f} {p2[0]:.1f} {p2[1]:.1f}'
    return d + ('Z' if closed else '')

def band(hw, step=2, off=0.0):
    """closed outline around the S centerline with half-width hw(s) and optional centre offset"""
    idx = list(range(0, N, step));
    if idx[-1] != N-1: idx.append(N-1)
    L, R = [], []
    for i in idx:
        x, y, nx, ny = CL[i]; s = i/(N-1); w = hw(s)
        L.append((x+nx*(w+off), y+ny*(w+off))); R.append((x-nx*(w-off), y-ny*(w-off)))
    return L + R[::-1]

def line(off, step=2, fn=lambda s: 0):
    idx = list(range(0, N, step));
    if idx[-1] != N-1: idx.append(N-1)
    return [(CL[i][0]+CL[i][2]*(off+fn(i/(N-1))), CL[i][1]+CL[i][3]*(off+fn(i/(N-1)))) for i in idx]

SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">{}</svg>\n'
def mask(mid, w=23):
    return f'<mask id="{mid}" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><path d="M90 42C90 24 38 22 38 46C38 68 90 60 90 84C90 108 38 104 38 86" fill="none" stroke="#fff" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/></mask>'

def range_path(seed, base, amp, col):
    n = noise(seed, amp, 4); pts = [(x, base - abs(n(x/128))*1.4 - amp*0.4) for x in range(10, 120, 5)]
    return f'<path d="M10 130L{" L".join(f"{x:.1f} {y:.1f}" for x, y in pts)}L120 130Z" fill="{col}"/>'
V = {}
# 1 elite: round 2 A unchanged
import importlib.util, re
r2 = open(os.path.join(os.path.dirname(OUT), 'round-2', 'A.svg')).read()
V['A'] = ('Topographic island (elite)', 'Last round\'s favourite, unchanged, as the baseline to compare against.', ['elite'], re.sub(r'^<svg[^>]*>|</svg>\s*$', '', r2.strip()), ['2A'])
# 2 open contours (A: pull + simplify): a few broken thin contours
body = ''
for k, (hwk, col) in enumerate(((13, '#1f1f1f'), (8.5, '#4b5f57'), (4, '#7d9487'))):
    n = noise(120+k, 1.2); pts = band(lambda s, hwk=hwk, n=n: hwk + n(s), step=3)
    d = smooth(pts)
    body += f'<path d="{d}" fill="none" stroke="{col}" stroke-width="1.3" stroke-dasharray="{ [46, 30, 18][k] } {[9, 7, 5][k]}" stroke-linecap="round"/>'
V['B'] = ('Open contours', 'Three thin contour lines that trace an S but break in places, so the shape is suggested more than drawn.', ['pull', 'simplify'], body, ['2A'])
# 3 ridge field: lines swell where the S passes, no outline
cps = [(CL[i][0], CL[i][1]) for i in range(0, N, 3)]
def hgt(x, y): return sum(13*math.exp(-((x-cx)**2+(y-cy)**2)/(2*6.5**2)) for cx, cy in cps)
body = '<defs><mask id="mC" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><ellipse cx="64" cy="64" rx="40" ry="50" fill="#fff"/></mask></defs><g mask="url(#mC)">'
for j in range(20):
    y0 = 14 + j*5.0
    pts = [(x, y0 - hgt(x, y0)) for x in range(12, 117, 2)]
    d = 'M12 132' + ''.join(f'L{x:.1f} {y:.1f}' for x, y in pts) + 'L116 132Z'
    body += f'<path d="{d}" fill="#fff" stroke="#1f1f1f" stroke-width="1" stroke-linejoin="round"/>'
body += '</g>'
V['C'] = ('Ridge field', 'Plain parallel lines that swell into a ridge exactly along an S path; the S is a landform, not an outline.', ['reframe', 'push'], body, ['2B'])
# 4 sliced range: thin S window, sliced into drifting layers
body = '<defs>' + mask('mD', 17) + ''.join(f'<clipPath id="cD{j}"><rect x="0" y="{12+j*17}" width="128" height="15"/></clipPath>' for j in range(6)) + '</defs>'
for j in range(6):
    dx = [-5, 3, -2, 5, -4, 2][j]
    body += f'<g clip-path="url(#cD{j})"><g transform="translate({dx} 0)"><g mask="url(#mD)">' + '<rect width="128" height="128" fill="#e6ecf1"/>' + range_path(31, 48, 20, '#c3d0da') + range_path(32, 70, 22, '#8aa2b5') + range_path(33, 92, 24, '#556f84') + range_path(34, 112, 20, '#2f4353') + '</g></g></g>'
V['D'] = ('Sliced range', 'A slender mountain-landscape S cut into six thin slices that drift sideways, like geological layers slipping.', ['pull', 'rhythm'], body, ['2C'])
# 5 tinted contours: thin island with hypsometric tints
body = ''
tints = ['#2f4a3d', '#4b6b57', '#86a07c', '#c9c58f', '#e9dfc0', '#fbf7ea']
for k in range(6):
    n = noise(140+k, 0.9); pts = band(lambda s, k=k, n=n: 9.5 - 1.5*k + n(s), step=3)
    body += f'<path d="{smooth(pts)}" fill="{tints[k]}" stroke="#2b3a31" stroke-width=".6"/>'
V['E'] = ('Tinted contours', 'A slim S-shaped hill with map-style colour bands from forest green up to pale snow.', ['crossover', 'pull', 'relax-colour'], body, ['2A', '2C'])
# 6 meander: one thin river line with tributaries
body = ''
n = noise(150, 1.6, 4)
pts = band(lambda s: 1.3 + 1.2*math.sin(math.pi*s), step=2, off=0)
body += f'<path d="{smooth(pts)}" fill="#35566a"/>'
r = random.Random(151)
for i in range(8, N-8, 12):
    x, y, nx, ny = CL[i]; side = 1 if (i//12) % 2 == 0 else -1
    L = r.uniform(9, 15); ang = r.uniform(-0.4, 0.4)
    ex, ey = x+side*nx*L*math.cos(ang)+ny*side*3, y+side*ny*L*math.cos(ang)-nx*side*3
    mx, my = x+side*nx*L*0.5, y+side*ny*L*0.5
    body += f'<path d="M{x:.1f} {y:.1f}Q{mx+ny*4:.1f} {my-nx*4:.1f} {ex:.1f} {ey:.1f}" fill="none" stroke="#5f8196" stroke-width=".9" stroke-linecap="round"/>'
V['F'] = ('Meander', 'A single thin river in an S bend with small tributaries branching off, like a map of a watershed.', ['muse', 'pull'], body, ['2A'])
# 7 negative-space hills: the S is the empty channel between two contour mounds
body = '<defs><mask id="mG" maskUnits="userSpaceOnUse" x="0" y="0" width="128" height="128"><circle cx="64" cy="64" r="50" fill="#fff"/><path d="M90 42C90 24 38 22 38 46C38 68 90 60 90 84C90 108 38 104 38 86" fill="none" stroke="#000" stroke-width="12" stroke-linecap="round"/></mask></defs><g mask="url(#mG)">'
for (cx, cy, c) in ((44, 40, '#1f1f1f'), (84, 88, '#4b5f57')):
    for k in range(1, 9):
        n = noise(160+k+cx, 0.07, 3); pts = [(cx+(7.2*k)*(1+n(i/18))*math.cos(i/18*6.283), cy+(7.2*k)*(1+n(i/18))*math.sin(i/18*6.283)) for i in range(18)]
        body += f'<path d="{smooth(pts)}" fill="none" stroke="{c}" stroke-width="1.4"/>'
body += '</g>'
V['G'] = ('Negative-space hills', 'Two mounds of contour lines, one upper left, one lower right; the S is the empty channel between them.', ['muse', 'contrast'], body, ['2B'])
# 8 wildcard: double spiral that flows into an S
def spiral(cx, cy, end_deg, r0, r1, turns):
    te = math.radians(end_deg) + turns*6.283; pts = []
    for i in range(0, 71):
        th = te*i/70; rr = r0 + (r1-r0)*(i/70)**0.9; pts.append((cx+rr*math.cos(th), cy+rr*math.sin(th)))
    return pts
a = [(128-x, y) for x, y in spiral(80, 43, 128, 1.5, 21, 2.3)]
b = [(128-x, 128-y) for x, y in a]
pts = a + b[::-1]
n = noise(170, .5, 3)
body = f'<path d="{smooth(pts, False)}" fill="none" stroke="#2b3a42" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>'
V['H'] = ('Double spiral', 'One hairline that winds inward at both ends like a pair of eddies or contour spirals, and flows through the middle as an S.', ['wildcard'], body, [])
meta = []
for k, (name, cap, muts, body, parents) in V.items():
    open(os.path.join(OUT, k+'.svg'), 'w').write(SVG.format(body))
    meta.append({"id": k, "name": name, "caption": cap, "round": 3, "parents": parents, "mutations": muts, "file": k+'.svg'})
json.dump({"subject": "Synthecene logo mark", "round": 3, "variants": meta}, open(os.path.join(OUT, 'meta.json'), 'w'), indent=2)
print('ok', len(meta))
