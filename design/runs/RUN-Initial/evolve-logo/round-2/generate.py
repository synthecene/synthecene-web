#!/usr/bin/env python3
"""Round 2 generator for the logo evolution. Deterministic (seeded). Writes A..H .svg and meta.json here."""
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
V = {}
# A: topographic island, contour rings of an S-shaped landmass
body = '<rect width="128" height="128" fill="none"/>'
cols = ['#1f1f1f', '#3d4540', '#5c6a62', '#7d8e84', '#a3b3a9', '#c8d4cb']
for k in range(6):
    n = noise(10+k, 1.4)
    pts = band(lambda s, k=k, n=n: 14.5 - 2.4*k + n(s), step=3)
    body += f'<path d="{smooth(pts)}" fill="{"#eef2ee" if k==0 else "none"}" stroke="{cols[k]}" stroke-width="1.5" stroke-linejoin="round"/>'
V['A'] = ('Topographic island', 'An S-shaped landmass drawn as wobbly contour rings, deep green-gray at the coast, pale at the summit.', ['wildcard','reframe'], body)
# B: ridge lines clipped to S
body = mask('mB')
body += '<g mask="url(#mB)">'
r = random.Random(7); peaks = [(r.uniform(20, 108), r.uniform(6, 17), r.uniform(7, 14)) for _ in range(7)]
for j in range(19):
    y0 = 18 + j*5.2; pts = [(x, y0 - sum(h*math.exp(-((x-c)/w)**2) for c, h, w in peaks)*(0.35+0.65*math.sin(math.pi*(j+1)/20))) for x in range(14, 116, 3)]
    d = 'M14 130' + ''.join(f'L{x:.1f} {y:.1f}' for x, y in pts) + 'L116 130Z'
    body += f'<path d="{d}" fill="#fff" stroke="#1f1f1f" stroke-width="1.1" stroke-linejoin="round"/>'
body += '</g>'
V['B'] = ('Ridge lines', 'Stacked mountain-ridge profiles, each hiding the one behind, seen through an S-shaped window.', ['wildcard','crossover'], body)
# C: layered mountain ranges in S window, slate-blue tones
body = mask('mC', 25) + '<g mask="url(#mC)">'
def range_path(seed, base, amp, col):
    n = noise(seed, amp, 4); pts = [(x, base - abs(n(x/128))*1.4 - amp*0.4) for x in range(10, 120, 5)]
    return f'<path d="M10 130L{" L".join(f"{x:.1f} {y:.1f}" for x, y in pts)}L120 130Z" fill="{col}"/>'
body += '<rect width="128" height="128" fill="#e6ecf1"/>' + range_path(31, 48, 20, '#c3d0da') + range_path(32, 70, 22, '#8aa2b5') + range_path(33, 92, 24, '#556f84') + range_path(34, 112, 20, '#2f4353') + '</g>'
V['C'] = ('Mountain layers', 'Four ranges fading from pale mist to dark slate, filling an S-shaped window; a softer blue-gray palette.', ['wildcard','reframe','relax-colour'], body)
# D: flowing strata, five wavy parallel lines flaring at the ends
body = ''
scol = ['#d9c7a3', '#c49a6c', '#8f8a6a', '#7d9487', '#4b5f57']
for j in range(5):
    o = (j-2)*5.2; n = noise(40+j, 2.2)
    pts = line(o, step=2, fn=lambda s, n=n, o=o: n(s) + o*0.5*(math.cos(math.pi*2*s)**4))
    body += f'<path d="{smooth(pts, False)}" fill="none" stroke="{scol[j]}" stroke-width="4.4" stroke-linecap="round"/>'
V['D'] = ('Flowing strata', 'Five wavy parallel bands, like sediment layers, flaring apart at the ends; earthy sand, clay and sage.', ['rhythm','relax-colour'], body)
# E: pebble stack
def blob(cx, cy, rx, ry, rot, seed, amp=0.07):
    n = noise(seed, amp, 3); pts = []
    for i in range(12):
        a = i/12*6.283; rr = 1+n(i/12)
        x, y = rx*rr*math.cos(a), ry*rr*math.sin(a); c, s_ = math.cos(rot), math.sin(rot)
        pts.append((cx + x*c - y*s_, cy + x*s_ + y*c))
    return smooth(pts)
body = f'<path d="{blob(58,96,36,15,0.0,61)}" fill="#8e8579"/><path d="{blob(72,64,32,16,-0.12,62)}" fill="#b5ab9e"/><path d="{blob(56,34,30,14,0.1,63)}" fill="#d6cec2"/>'
body += f'<path d="{blob(52,29,15,4,0.1,64,0.04)}" fill="#fff" opacity=".45"/><path d="{blob(68,59,15,4,-0.12,65,0.04)}" fill="#fff" opacity=".3"/>'
V['E'] = ('Pebble stack', 'Three smooth stones stacked and shifted so they zig-zag into an S; warm stone grays.', ['wildcard','relax-colour'], body)
# F: calligraphic S with wood-grain contour lines
hw = lambda s: 2.5 + 12*math.sin(math.pi*s)**0.8
body = f'<path d="{smooth(band(hw, step=2))}" fill="#1f1f1f"/>'
for f in (-0.55, 0, 0.55):
    pts = [(CL[i][0]+CL[i][2]*f*hw(i/(N-1)), CL[i][1]+CL[i][3]*f*hw(i/(N-1))) for i in range(6, N-6, 2)]
    body += f'<path d="{smooth(pts, False)}" fill="none" stroke="#fff" stroke-width="1.1" opacity=".55" stroke-linecap="round"/>'
V['F'] = ('Grain stroke', 'One brush-like S, thin at the ends and full in the middle, with fine grain lines running inside it.', ['push','rhythm'], body)
# G: ridge ribbon with mountainous edge and slate-blue gradient
n1, n2 = noise(71, 3.2, 5), noise(72, 3.2, 5)
pts = band(lambda s: 10 + n1(s) + abs(n2(s))*0.8, step=2)
body = '<defs><linearGradient id="gG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26323d"/><stop offset=".55" stop-color="#5f7a8f"/><stop offset="1" stop-color="#b9c8d3"/></linearGradient></defs>' + f'<path d="{smooth(pts)}" fill="url(#gG)"/>'
V['G'] = ('Ridge ribbon', 'An S ribbon with a craggy, irregular edge like a mountain profile, shading from dark slate to pale mist.', ['reframe','push','relax-colour'], body)
# H: contour field in S window
body = mask('mH', 25) + '<g mask="url(#mH)">'
for (cx, cy, c) in ((48, 40, '#1f1f1f'), (80, 88, '#4a5a52')):
    for k in range(1, 12):
        n = noise(90+k+int(cx), 0.09, 3); pts = [(cx+(5*k)*(1+n(i/16))*math.cos(i/16*6.283), cy+(5*k)*(1+n(i/16))*math.sin(i/16*6.283)) for i in range(16)]
        body += f'<path d="{smooth(pts)}" fill="none" stroke="{c}" stroke-width="1.2"/>'
body += '</g>'
V['H'] = ('Contour field', 'Two sets of rippling map contours, one around each end of the S, seen through an S-shaped window.', ['wildcard','crossover'], body)
meta = []
for k, (name, cap, muts, body) in V.items():
    open(os.path.join(OUT, k+'.svg'), 'w').write(SVG.format(body))
    meta.append({"id": k, "name": name, "caption": cap, "round": 2, "parents": [], "mutations": muts, "file": k+'.svg'})
json.dump({"subject": "Synthecene logo mark", "round": 2, "variants": meta}, open(os.path.join(OUT, 'meta.json'), 'w'), indent=2)
print('ok', len(meta))
