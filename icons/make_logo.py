import math, sys

W = 512
PAD = float(sys.argv[1]) if len(sys.argv) > 1 else 0   # extra margin for the maskable variant
out = []
A = out.append
BG = '#0f2a4d'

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

class Flag:
    """Emoji-style flag: whole cloth ripples (one smooth wave), no pole."""
    def __init__(self, x0, y0, w, h, amp, phase, tilt):
        self.x0, self.y0, self.w, self.h, self.amp, self.ph, self.tilt = x0, y0, w, h, amp, phase, tilt
    def dy(self, u):
        return self.amp * math.sin(2 * math.pi * u + self.ph) + self.tilt * (u - 0.5)
    def pt(self, u, v):   # u,v in 0..1 → canvas point
        return self.x0 + u * self.w, self.y0 + v * self.h + self.dy(u)
    def band(self, va, vb, fill, extra=''):
        M = 64
        top = [self.pt(k / M, va) for k in range(M + 1)]
        bot = [self.pt(k / M, vb) for k in range(M, -1, -1)]
        return f'<path d="M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in top + bot) + f' Z" fill="{fill}" {extra}/>'
    def slope_deg(self, u):
        d = (self.dy(u + 0.01) - self.dy(u - 0.01)) / (0.02 * self.w)
        return math.degrees(math.atan(d))
    def shade(self, fid):
        stops = []
        for k in range(25):
            u = k / 24
            sl = math.cos(2 * math.pi * u + self.ph)
            col, op = ('#ffffff', 0.18 * sl) if sl > 0 else ('#000000', -0.22 * sl)
            stops.append(f'<stop offset="{u:.3f}" stop-color="{col}" stop-opacity="{op:.3f}"/>')
        A(f'<defs><linearGradient id="{fid}" gradientUnits="userSpaceOnUse" x1="{self.x0}" y1="0" x2="{self.x0 + self.w}" y2="0">{"".join(stops)}</linearGradient></defs>')
        A(self.band(0, 1, f'url(#{fid})'))
    def shadow(self, dx, dyy, op):
        A(f'<g transform="translate({dx},{dyy})" opacity="{op}">' + self.band(0, 1, '#000') + '</g>')

A(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{W}" viewBox="{-PAD} {-PAD} {W + 2*PAD} {W + 2*PAD}">')
A(f'<rect x="{-PAD}" y="{-PAD}" width="{W + 2*PAD}" height="{W + 2*PAD}" fill="{BG}"/>')

# ---- white line-art building (RC frame) ----
L = 'stroke="#ffffff" stroke-linecap="round" stroke-linejoin="round" fill="none"'
x0, x1, yt, yb = 124, 388, 232, 456
floors, bays = 4, 3
fh, bw = (yb - yt) / floors, (x1 - x0) / bays
A(f'<g {L} stroke-width="9">')
A(f'<rect x="{x0}" y="{yt}" width="{x1-x0}" height="{yb-yt}"/>')
for k in range(1, floors):
    A(f'<line x1="{x0-14}" y1="{yt+k*fh:.1f}" x2="{x1+14}" y2="{yt+k*fh:.1f}"/>')
A(f'<line x1="{x0-14}" y1="{yt}" x2="{x1+14}" y2="{yt}"/>')
for k in range(1, bays):
    A(f'<line x1="{x0+k*bw:.1f}" y1="{yt}" x2="{x0+k*bw:.1f}" y2="{yb}"/>')
A(f'<line x1="{x0-40}" y1="{yb}" x2="{x1+40}" y2="{yb}"/>')
A('</g>')
# windows (thin)
A(f'<g {L} stroke-width="4" opacity="0.55">')
for f in range(floors):
    for b in range(bays):
        if f == floors - 1 and b == 1:
            continue
        wx, wy = x0 + b * bw + 14, yt + f * fh + 12
        A(f'<rect x="{wx:.1f}" y="{wy:.1f}" width="{bw-28:.1f}" height="{fh-24:.1f}" rx="3"/>')
A('</g>')
# entrance
A(f'<path d="M{x0+bw+18:.1f} {yb} V{yb-fh+12:.1f} H{x0+2*bw-18:.1f} V{yb}" {L} stroke-width="6"/>')

# ---- flags: EU behind, Israel in front ----
eu = Flag(48, 40, 236, 158, 11, 0.4, 8)
eu.shadow(6, 8, 0.25)
A(eu.band(0, 1, '#003399'))
for i in range(12):
    a = i * math.pi / 6
    u = 0.5 + 0.235 * math.sin(a)
    v = 0.5 - 0.35 * math.cos(a)
    x, y = eu.pt(u, v)
    A(star5(x, y, 12, '#FFCC00'))
eu.shade('eus')

il = Flag(204, 104, 234, 170, 11, 1.3, -6)
il.shadow(7, 9, 0.35)
A(il.band(0, 1, '#ffffff'))
A(il.band(15/160, 40/160, '#0038b8'))
A(il.band(120/160, 145/160, '#0038b8'))
cx, cy = il.pt(0.5, 0.5)
rot = il.slope_deg(0.5)
for up in (True, False):
    A(f'<polygon points="{tri(cx, cy, 25, up)}" fill="none" stroke="#0038b8" stroke-width="5.8" transform="rotate({rot:.1f} {cx:.1f} {cy:.1f})"/>')
il.shade('ils')

A('</svg>')
open(sys.argv[2] if len(sys.argv) > 2 else 'logo3.svg', 'w').write("\n".join(out))
print('ok')
