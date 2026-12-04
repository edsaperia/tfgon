import math, os
P = dict(pink="#FF2E88", yellow="#FFE41F", green="#22F2A0", blue="#1EBEFF")
PAL = [P["pink"], P["yellow"], P["green"], P["blue"]]

def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def ngon(cx, cy, rx, ry, n, rot=0):
    return [(cx + rx * math.cos(rot + 2 * math.pi * i / n), cy + ry * math.sin(rot + 2 * math.pi * i / n)) for i in range(n)]
def arch_y(x, x0=10, x1=54, base=42, peak=12):
    t = (x - x0) / (x1 - x0); c = 2 * peak - base
    return (1 - t) ** 2 * base + 2 * t * (1 - t) * c + t * t * base
def cable_y(x, x0=14, x1=50, top=16, ctrl=46):
    t = (x - x0) / (x1 - x0)
    return (1 - t) ** 2 * top + 2 * t * (1 - t) * ctrl + t * t * top

# Each icon: shapes (polygons), strips (pairs of point lists), lines, circles; and a main colour for the line style.
def london():
    return dict(colour=P["pink"],
        polys=[rect(26, 30, 38, 61), rect(23, 16, 41, 30), [(23, 16), (32, 3), (41, 16)]],
        strips=[], lines=[((32, 3), (32, 0.5)), ((20, 61), (44, 61))],
        clock=(32, 23, 4.6))
def manchester():
    wl = [(29, 29), (15, 17), (9, 24), (23, 33)]
    wr = [(64 - x, y) for x, y in wl]
    return dict(colour=P["yellow"],
        polys=[wl, wr, ngon(32, 41, 10, 14, 10, math.pi / 10), ngon(32, 21, 6, 6, 6)],
        strips=[], lines=[((29, 16), (24, 8)), ((35, 16), (40, 8))],
        stripes=[(32, 37, 9.4), (32, 45, 8.6)])
def newcastle():
    xs = list(range(12, 53, 4))
    outer = [(x, arch_y(x) - 2.2) for x in xs]
    inner = [(x, min(arch_y(x) + 2.2, 41)) for x in xs]
    hangers = [((x, arch_y(x) + 2), (x, 40)) for x in (19, 25.5, 32, 38.5, 45)]
    return dict(colour=P["green"],
        polys=[rect(3, 30, 12, 58), rect(52, 30, 61, 58), rect(1, 40, 63, 45)],
        strips=[(outer, inner)], lines=hangers + [((6, 61), (58, 61))])
def bristol():
    hang = [((x, cable_y(x)), (x, 40)) for x in (20, 26, 32, 38, 44)]
    return dict(colour=P["blue"],
        polys=[rect(10, 11, 18, 41), rect(46, 11, 54, 41), rect(1, 40, 63, 44),
               [(1, 44), (12, 44), (8, 62), (1, 62)], [(63, 44), (52, 44), (56, 62), (63, 62)]],
        strips=[], lines=hang,
        cable=[(1, 30), (14, 16)] + [(x, cable_y(x)) for x in range(16, 49, 2)] + [(50, 16), (63, 30)])

ICONS = dict(london=london(), manchester=manchester(), newcastle=newcastle(), bristol=bristol())

def pts(p): return " ".join(f"{x:.2f},{y:.2f}" for x, y in p)
def centroid(p): return (sum(x for x, _ in p) / len(p), sum(y for _, y in p) / len(p))

def line_svg(ic):
    c = ic["colour"]; out = []
    st = f'fill="none" stroke="{c}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"'
    for p in ic["polys"]: out.append(f'<polygon points="{pts(p)}" {st}/>')
    for o, i in ic["strips"]: out.append(f'<polygon points="{pts(o + i[::-1])}" {st}/>')
    for a, b in ic["lines"]: out.append(f'<line x1="{a[0]:.2f}" y1="{a[1]:.2f}" x2="{b[0]:.2f}" y2="{b[1]:.2f}" {st}/>')
    if "clock" in ic:
        x, y, r = ic["clock"]; out.append(f'<circle cx="{x}" cy="{y}" r="{r}" {st}/>')
    if "stripes" in ic:
        for x, y, w in ic["stripes"]: out.append(f'<line x1="{x-w+1}" y1="{y}" x2="{x+w-1}" y2="{y}" {st}/>')
    if "cable" in ic: out.append(f'<polyline points="{pts(ic["cable"])}" {st}/>')
    return out

def poly_svg(ic, seed):
    out = []; k = seed
    def tri(a, b, cc):
        nonlocal k
        col = PAL[k % 4]; k += 1
        out.append(f'<polygon points="{pts([a, b, cc])}" fill="{col}" stroke="{col}" stroke-width="0.3" stroke-linejoin="round"/>')
    for p in ic["polys"]:
        cx = centroid(p)
        for i in range(len(p)): tri(p[i], p[(i + 1) % len(p)], cx)
        k += 1
    for o, i in ic["strips"]:
        for j in range(len(o) - 1):
            tri(o[j], o[j + 1], i[j]); tri(o[j + 1], i[j + 1], i[j])
    ink = "#1E2A36"
    for a, b in ic["lines"]:
        out.append(f'<line x1="{a[0]:.2f}" y1="{a[1]:.2f}" x2="{b[0]:.2f}" y2="{b[1]:.2f}" stroke="{ic["colour"]}" stroke-width="2" stroke-linecap="round"/>')
    if "clock" in ic:
        x, y, r = ic["clock"]
        out.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{ink}"/><path d="M{x} {y} L{x} {y-3} M{x} {y} L{x+2.4} {y}" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>')
    if "stripes" in ic:
        for x, y, w in ic["stripes"]: out.append(f'<line x1="{x-w}" y1="{y}" x2="{x+w}" y2="{y}" stroke="{ink}" stroke-width="2.6"/>')
    if "cable" in ic: out.append(f'<polyline points="{pts(ic["cable"])}" fill="none" stroke="{ic["colour"]}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>')
    return out

def svg(body, label): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="{label}">' + "".join(body) + "</svg>"

os.makedirs("out", exist_ok=True)
for n, (name, ic) in enumerate(ICONS.items()):
    open(f"out/{name}-line.svg", "w").write(svg(line_svg(ic), name))
    open(f"out/{name}-poly.svg", "w").write(svg(poly_svg(ic, n), name))
print("ok")
