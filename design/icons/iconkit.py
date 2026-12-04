"""TFGON place-icon engine: low-poly icons on a 64-unit grid (see STYLE.md).

An icon is a list of parts, drawn in order:
  facets(polygon)          a filled shape, split into triangular facets coloured in the four neons
  line(points, colour, w)  a thin detail (cable, mast, railing) in one neon colour
  cut(polygon) / hole(...) an ink #1E2A36 cut-out (window, clock face, stripe) drawn on top
Faceting: the polygon is triangulated exactly (ear clipping), interior points are added so that
facets come out roughly FACET units across, then edges are flipped towards even triangles.
Colouring: greedy over all facets of the icon, so no two facets that touch along an edge
(even across different shapes) share a colour, with the four colours kept in near-equal shares.
"""
import math, random

PINK, YELLOW, GREEN, BLUE = "#FF2E88", "#FFE41F", "#22F2A0", "#1EBEFF"
NEON = [PINK, YELLOW, GREEN, BLUE]
INK = "#1E2A36"
GRID, SAFE = 64, (4, 60)          # draw inside 4..60 on both axes
FACET = 9.0                       # target facet size in grid units
MIN_FEATURE = 2.0                 # thinnest solid part or line: 2 units = 1.5 px at 48 px

# ---------- shape helpers ----------
def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def ngon(cx, cy, rx, ry=None, n=12, rot=-math.pi / 2):
    ry = rx if ry is None else ry
    return [(cx + rx * math.cos(rot + 2 * math.pi * i / n), cy + ry * math.sin(rot + 2 * math.pi * i / n)) for i in range(n)]
def arc_pts(cx, cy, rx, ry, a0, a1, n):
    return [(cx + rx * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + ry * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
def dome(cx, base, rx, ry, n=8):
    """A dome sitting on y=base: half ellipse from left to right over the top."""
    return arc_pts(cx, base, rx, ry, 180, 360, n)
def mirror(pts, cx=32): return [(2 * cx - x, y) for x, y in pts]
def sym(half, cx=32):
    """Close a left half-outline (top to bottom, x <= cx) into a symmetric polygon."""
    return half + [(2 * cx - x, y) for x, y in reversed(half)]
def move(pts, dx=0, dy=0): return [(x + dx, y + dy) for x, y in pts]
def scale(pts, s, cx=32, cy=32): return [(cx + (x - cx) * s, cy + (y - cy) * s) for x, y in pts]

# ---------- geometry ----------
def area(p): return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(p, p[1:] + p[:1])) / 2
def cross(o, a, b): return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
def inside(p, poly):
    x, y = p; c = False
    for (x1, y1), (x2, y2) in zip(poly, poly[1:] + poly[:1]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

def clean(poly):
    out = []
    for p in poly:
        p = (round(p[0], 3), round(p[1], 3))
        if not out or math.dist(out[-1], p) > 1e-6: out.append(p)
    if len(out) > 1 and math.dist(out[0], out[-1]) < 1e-6: out.pop()
    # drop collinear points
    res = [out[i] for i in range(len(out)) if abs(cross(out[i - 1], out[i], out[(i + 1) % len(out)])) > 1e-6]
    return res

def ear_clip(poly):
    pts = clean(poly)
    if area(pts) < 0: pts.reverse()
    tris = []
    def in_tri(p, a, b, c): return cross(a, b, p) > 1e-9 and cross(b, c, p) > 1e-9 and cross(c, a, p) > 1e-9
    guard = 0
    while len(pts) > 3 and guard < 10000:
        guard += 1
        # a vertex lying on the straight line between its neighbours adds nothing: drop it
        flat = [i for i in range(len(pts)) if abs(cross(pts[i - 1], pts[i], pts[(i + 1) % len(pts)])) <= 1e-9]
        if flat: pts.pop(flat[0]); continue
        best = None
        for i in range(len(pts)):
            a, b, c = pts[i - 1], pts[i], pts[(i + 1) % len(pts)]
            if cross(a, b, c) <= 1e-9: continue
            if any(in_tri(q, a, b, c) for q in pts if q not in (a, b, c)): continue
            # prefer the fattest ear, for even facets
            s = min(math.dist(a, b), math.dist(b, c), math.dist(c, a)) / max(math.dist(a, b), math.dist(b, c), math.dist(c, a))
            if best is None or s > best[0]: best = (s, i)
        if best is None: raise ValueError(f"cannot triangulate polygon {poly}")
        i = best[1]; tris.append((pts[i - 1], pts[i], pts[(i + 1) % len(pts)])); pts.pop(i)
    tris.append(tuple(pts))
    return tris

def circum(a, b, c):
    ax, ay = a; bx, by = b; cx, cy = c
    d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    if abs(d) < 1e-12: return (0, 0), float("inf")
    ux = ((ax*ax + ay*ay) * (by - cy) + (bx*bx + by*by) * (cy - ay) + (cx*cx + cy*cy) * (ay - by)) / d
    uy = ((ax*ax + ay*ay) * (cx - bx) + (bx*bx + by*by) * (ax - cx) + (cx*cx + cy*cy) * (bx - ax)) / d
    return (ux, uy), (ax - ux) ** 2 + (ay - uy) ** 2

def contains(t, p):
    (ax, ay), (bx, by), (cx, cy) = t
    d1 = (p[0] - bx) * (ay - by) - (ax - bx) * (p[1] - by)
    d2 = (p[0] - cx) * (by - cy) - (bx - cx) * (p[1] - cy)
    d3 = (p[0] - ax) * (cy - ay) - (cx - ax) * (p[1] - ay)
    return not ((d1 < 0 or d2 < 0 or d3 < 0) and (d1 > 0 or d2 > 0 or d3 > 0))

def facet(poly, rng, size=FACET):
    poly = clean(poly)
    tris = ear_clip(poly)
    a = abs(area(poly))
    want = int(a / (size * size * 0.55)) - max(0, len(poly) - 3) // 2
    edge_d = size * 0.45
    pts = []
    xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    tries = 0
    def seg_d(p, a, b):
        ax, ay = a; bx, by = b; t = max(0, min(1, ((p[0]-ax)*(bx-ax) + (p[1]-ay)*(by-ay)) / max(1e-9, (bx-ax)**2 + (by-ay)**2)))
        return math.dist(p, (ax + t*(bx-ax), ay + t*(by-ay)))
    while len(pts) < want and tries < 3000:
        tries += 1
        p = (rng.uniform(min(xs), max(xs)), rng.uniform(min(ys), max(ys)))
        if not inside(p, poly): continue
        if any(seg_d(p, poly[i], poly[(i + 1) % len(poly)]) < edge_d for i in range(len(poly))): continue
        if any(math.dist(p, q) < size * 0.8 for q in pts): continue
        pts.append(p)
    for p in pts:
        for i, t in enumerate(tris):
            if contains(t, p):
                a_, b_, c_ = t; tris[i:i + 1] = [(a_, b_, p), (b_, c_, p), (c_, a_, p)]; break
    boundary = {frozenset(e) for e in zip(poly, poly[1:] + poly[:1])}
    for _ in range(40):
        flipped = False
        for i in range(len(tris)):
            for j in range(i + 1, len(tris)):
                sh = set(tris[i]) & set(tris[j])
                if len(sh) != 2 or frozenset(sh) in boundary: continue
                a_, b_ = sh; c_ = (set(tris[i]) - sh).pop(); d_ = (set(tris[j]) - sh).pop()
                (ux, uy), r2 = circum(a_, b_, c_)
                if (d_[0] - ux) ** 2 + (d_[1] - uy) ** 2 < r2 - 1e-6:
                    if (cross(c_, d_, a_) > 0) != (cross(c_, d_, b_) > 0) and (cross(a_, b_, c_) > 0) != (cross(a_, b_, d_) > 0):
                        tris[i] = (c_, d_, a_); tris[j] = (c_, d_, b_); flipped = True
        if not flipped: break
    # split long slivers (thin bars, masts) at the middle of their longest edge, so every facet stays near FACET size
    out, guard = [], 0
    stack = list(tris)
    while stack and guard < 2000:
        guard += 1
        t = stack.pop()
        e = max(((t[i], t[(i + 1) % 3], t[(i + 2) % 3]) for i in range(3)), key=lambda e: math.dist(e[0], e[1]))
        if math.dist(e[0], e[1]) > size * 2.1 and abs(area(list(t))) > 1.5:
            m = ((e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2)
            stack += [(e[0], m, e[2]), (m, e[1], e[2])]
        else:
            out.append(t)
    return out + stack

def _edges_touch(e1, e2):
    (a, b), (c, d) = e1, e2
    L = math.dist(a, b)
    if L < 1e-6: return False
    if abs(cross(a, b, c)) / L > 0.15 or abs(cross(a, b, d)) / L > 0.15: return False
    ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
    t = sorted([0, L]); s = sorted([(c[0]-a[0])*ux + (c[1]-a[1])*uy, (d[0]-a[0])*ux + (d[1]-a[1])*uy])
    return min(t[1], s[1]) - max(t[0], s[0]) > 0.4

def colour_facets(tris, rng, first=None):
    edges = [[(t[0], t[1]), (t[1], t[2]), (t[2], t[0])] for t in tris]
    nb = {i: set() for i in range(len(tris))}
    for i in range(len(tris)):
        for j in range(i + 1, len(tris)):
            if any(_edges_touch(e, f) for e in edges[i] for f in edges[j]):
                nb[i].add(j); nb[j].add(i)
    order = sorted(range(len(tris)), key=lambda i: (round(sum(p[1] for p in tris[i]) / 3 / 6), sum(p[0] for p in tris[i])))
    col, counts = {}, {c: 0 for c in NEON}
    for i in order:
        opts = [c for c in NEON if c not in {col.get(j) for j in nb[i]}] or NEON
        rng.shuffle(opts)
        col[i] = min(opts, key=lambda c: counts[c]); counts[col[i]] += 1
    return col, nb

# ---------- parts ----------
def facets(poly, size=FACET): return ("facets", poly, size)
def line(points, colour=None, w=2.0): return ("line", points, colour, w)
def cut(poly): return ("cut", poly)
def hole(cx, cy, r, n=10): return ("cut", ngon(cx, cy, r, r, n))
def dot(cx, cy, r, colour): return ("dot", (cx, cy, r), colour)

def fmt(v): return f"{v:.1f}".rstrip("0").rstrip(".")
def pts_attr(p): return " ".join(f"{fmt(x)},{fmt(y)}" for x, y in p)

def render(slug, label, parts, accent=None, seed=None):
    base = seed if seed is not None else sum(map(ord, slug))
    rng = random.Random(base)
    tris = []
    for part in parts:
        if part[0] == "facets": tris += facet(part[1], rng, part[2])
    # colour; retry with the next seed until no two touching facets share a colour (deterministic)
    for attempt in range(200):
        col, nb = colour_facets(tris, random.Random(base * 1000 + attempt))
        if not any(col[i] == col[j] for i in nb for j in nb[i]): break
    accent = accent or NEON[sum(map(ord, slug)) % 4]
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="{label}">']
    k = 0
    for part in parts:
        kind = part[0]
        if kind == "line":
            _, p, c, w = part
            out.append(f'<polyline points="{pts_attr(p)}" fill="none" stroke="{c or accent}" stroke-width="{fmt(w)}" stroke-linecap="round" stroke-linejoin="round"/>')
        elif kind == "cut":
            out.append(f'<polygon points="{pts_attr(part[1])}" fill="{INK}"/>')
        elif kind == "dot":
            (x, y, r), c = part[1], part[2]
            out.append(f'<circle cx="{fmt(x)}" cy="{fmt(y)}" r="{fmt(r)}" fill="{c}"/>')
    # facets go underneath everything else
    facet_svg = [f'<polygon points="{pts_attr(t)}" fill="{col[i]}" stroke="{col[i]}" stroke-width="0.3" stroke-linejoin="round"/>' for i, t in enumerate(tris)]
    lines_after = [s for s in out[1:]]
    # keep the order: lines and dots marked as "under" are not needed; cuts and lines draw over facets
    svg = out[0] + "".join(facet_svg) + "".join(lines_after) + "</svg>\n"
    stats = dict(facets=len(tris), same_colour_neighbours=sum(1 for i in nb for j in nb[i] if col[i] == col[j]) // 2)
    return svg, stats
