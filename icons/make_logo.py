import math, sys, pymupdf as fitz

W = 512
out = []
A = out.append

def star5(cx, cy, r, fill):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.382
        pts.append(f"{cx + rr * math.cos(a):.2f},{cy + rr * math.sin(a):.2f}")
    return f'<polygon points="{" ".join(pts)}" fill="{fill}"/>'

def tri(cx, cy, r, up):
    s = 1 if up else -1
    p = [(cx, cy - s * r), (cx + r * math.cos(math.pi / 6), cy + s * r / 2), (cx - r * math.cos(math.pi / 6), cy + s * r / 2)]
    return " ".join(f"{x:.2f},{y:.2f}" for x, y in p)

FW, FH = 116, 80

def band(x0, y0, ya, yb, dy, fill):
    M = 60
    top = [(x0 + FW * k / M, y0 + ya + dy(k / M)) for k in range(M + 1)]
    bot = [(x0 + FW * k / M, y0 + yb + dy(k / M)) for k in range(M, -1, -1)]
    return f'<path d="M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in top + bot) + f' Z" fill="{fill}"/>'

def wavy_flag(kind, x0, y0, phase):
    def dy(u):
        return 7.5 * u * math.sin(2 * math.pi * (1.15 * u) + phase) + 4 * u * u
    if kind == 'il':
        b = '#0038b8'
        A(band(x0, y0, 0, FH, dy, '#ffffff'))
        A(band(x0, y0, 7, 18, dy, b))
        A(band(x0, y0, FH - 18, FH - 7, dy, b))
        u = 0.5; cy = y0 + FH / 2 + dy(u)
        for up in (True, False):
            A(f'<polygon points="{tri(x0 + FW/2, cy, 18, up)}" fill="none" stroke="{b}" stroke-width="4.2" transform="rotate({math.degrees(math.atan(7.5*2*math.pi*1.15*u*math.cos(2*math.pi*1.15*u+phase)/FW)):.1f} {x0+FW/2:.1f} {cy:.1f})"/>')
    else:
        A(band(x0, y0, 0, FH, dy, '#003399'))
        for i in range(12):
            a = i * math.pi / 6
            sx = FW/2 + 25 * math.sin(a)
            A(star5(x0 + sx, y0 + FH/2 - 25 * math.cos(a) + dy(sx / FW), 5.4, '#FFCC00'))
    # shading
    M = 60
    topp = [(x0 + FW * k / M, y0 + dy(k / M)) for k in range(M + 1)]
    path = 'M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in topp) + ' L' + ' L'.join(f'{x:.2f},{y + FH:.2f}' for x, y in reversed(topp)) + ' Z'
    stops = []
    for k in range(21):
        u = k / 20
        sl = math.cos(2 * math.pi * 1.15 * u + phase) * min(1, u * 3)
        col, op = ('#ffffff', 0.22 * sl) if sl > 0 else ('#000000', -0.30 * sl)
        stops.append(f'<stop offset="{u:.2f}" stop-color="{col}" stop-opacity="{op:.3f}"/>')
    A(f'<defs><linearGradient id="{kind}s" gradientUnits="userSpaceOnUse" x1="{x0}" y1="0" x2="{x0+FW}" y2="0">{"".join(stops)}</linearGradient></defs>')
    A(f'<path d="{path}" fill="url(#{kind}s)"/>')

A(f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{W}" viewBox="0 0 {W} {W}">')
A('''<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9a8"/><stop offset="0.55" stop-color="#ffb37a"/><stop offset="1" stop-color="#f27d5b"/></linearGradient>
<radialGradient id="sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff6d8"/><stop offset="0.6" stop-color="#ffe7b0" stop-opacity="0.9"/><stop offset="1" stop-color="#ffd9a8" stop-opacity="0"/></radialGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fd0ff"/><stop offset="0.5" stop-color="#4d8fd6"/><stop offset="1" stop-color="#1f4f94"/></linearGradient>
<linearGradient id="col" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9ecf1"/><stop offset="1" stop-color="#b8c0cc"/></linearGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3550"/><stop offset="1" stop-color="#151b2c"/></linearGradient>
</defs>''')
A(f'<rect width="{W}" height="{W}" fill="url(#sky)"/>')
A('<circle cx="390" cy="300" r="150" fill="url(#sun)"/>')
# distant skyline silhouettes
A('<path d="M0 440 V352 h40 v-28 h34 v40 h30 v-62 h38 V440 Z" fill="#e7836a" opacity="0.75"/>')
A('<path d="M512 440 V340 h-36 v-40 h-30 v52 h-28 v-30 h-30 V440 Z" fill="#e7836a" opacity="0.75"/>')

# building
bx0, bx1 = 150, 362
top, base = 214, 440
floors = 5
fh = (base - top) / floors
# glass
A(f'<rect x="{bx0+6}" y="{top}" width="{bx1-bx0-12}" height="{base-top}" fill="url(#glass)"/>')
# reflections
A(f'<polygon points="{bx0+40},{top} {bx0+78},{top} {bx0+8},{base} {bx0+6},{base} {bx0+6},{top+150}" fill="#ffffff" opacity="0.16"/>')
A(f'<polygon points="{bx0+100},{top} {bx0+118},{top} {bx0+60},{base} {bx0+42},{base}" fill="#ffffff" opacity="0.10"/>')
# mullions
for k in range(1, 6):
    x = bx0 + 6 + k * (bx1 - bx0 - 12) / 6
    A(f'<line x1="{x:.1f}" y1="{top}" x2="{x:.1f}" y2="{base}" stroke="#1b3d70" stroke-width="2" opacity="0.6"/>')
# columns
for x in (bx0, (bx0 + bx1) / 2 - 7, bx1 - 14):
    A(f'<rect x="{x:.1f}" y="{top}" width="14" height="{base-top}" fill="url(#col)"/>')
# slabs (cantilevered edges)
for k in range(floors + 1):
    y = top + k * fh
    A(f'<rect x="{bx0-10}" y="{y-5:.1f}" width="{bx1-bx0+20}" height="10" rx="2" fill="#f4f5f7"/>')
    A(f'<rect x="{bx0-10}" y="{y+3:.1f}" width="{bx1-bx0+20}" height="2.5" fill="#aab3c0"/>')
# roof parapet
A(f'<rect x="{bx0-10}" y="{top-14}" width="{bx1-bx0+20}" height="10" rx="2" fill="#dfe3e9"/>')
# entrance
A(f'<rect x="{(bx0+bx1)/2-24}" y="{base-34}" width="48" height="34" fill="#18325e"/>')
A(f'<rect x="{(bx0+bx1)/2-30}" y="{base-40}" width="60" height="7" rx="2" fill="#f4f5f7"/>')
# ground
A(f'<rect x="0" y="{base}" width="{W}" height="{W-base}" fill="url(#ground)"/>')
A(f'<rect x="0" y="{base}" width="{W}" height="4" fill="#3c4766"/>')
# small trees
for tx in (110, 404):
    A(f'<rect x="{tx-2}" y="{base-18}" width="4" height="18" fill="#3a2a22"/><circle cx="{tx}" cy="{base-26}" r="14" fill="#2f8f62"/><circle cx="{tx-5}" cy="{base-30}" r="6" fill="#47b07c"/>')

# flagpoles on the roof
poles = [(166, 'il', 0.0), (300, 'eu', 0.9)]
for px, fid, ph in poles:
    A(f'<rect x="{px-2.5}" y="58" width="5" height="{top-14-58}" fill="#d9dde3"/>')
    A(f'<rect x="{px-2.5}" y="58" width="2" height="{top-14-58}" fill="#ffffff" opacity="0.7"/>')
    A(f'<circle cx="{px}" cy="56" r="6" fill="#f2c94c"/>')
    wavy_flag(fid, px + 2.5, 64, ph)
A('</svg>')

svg = "\n".join(out)
open('logo2.svg', 'w').write(svg)
print('ok')
