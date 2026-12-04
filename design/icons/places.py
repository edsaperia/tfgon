"""The 64 TFGON place icons: one recipe per place, on the 64-unit grid (see STYLE.md).

Each function returns (label, motif, parts). Coordinates: x right, y down, 0..64; keep inside 4..60.
Ground line for buildings is y=58. Parts are drawn in order: facets first (all together), then lines, cuts and dots.
"""
import math
from iconkit import *

# ---------- extra helpers ----------
def rot(pts, deg, cx=32, cy=32):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]
def battlements(x0, x1, y, h=3, n=None):
    """Top edge from (x0,y) to (x1,y) with merlons h tall; returns points left to right (y is the merlon top)."""
    n = n or max(2, int((x1 - x0) // 5)) | 1        # odd count, merlons at both ends
    w = (x1 - x0) / n; pts = []
    for i in range(n):
        top = y if i % 2 == 0 else y + h
        pts += [(x0 + i * w, top), (x0 + (i + 1) * w, top)]
    return pts
def castle_block(x0, y, x1, base=58, h=3, n=None):
    return [(x0, base)] + battlements(x0, x1, y, h, n) + [(x1, base)]
def arch_cut(x0, x1, top, bottom=58, pointed=False):
    """An ink doorway or window: straight sides with a round or pointed head."""
    cx, r = (x0 + x1) / 2, (x1 - x0) / 2
    head = [((x0 + x1) / 2, top - r * 1.3)] if pointed else arc_pts(cx, top, r, r, 180, 360, 6)[1:-1]
    return cut([(x0, bottom), (x0, top)] + head + [(x1, top), (x1, bottom)])
def slit(x, y0, y1, w=2): return cut(rect(x, y0, x + w, y1))
def band(y0, y1, x0=4, x1=60): return cut(rect(x0, y0, x1, y1))
def ellipse_band(cx, cy, rx, ry, y0, y1, n=6):
    def half(y): return rx * math.sqrt(max(0, 1 - ((y - cy) / ry) ** 2))
    ys = [y0 + (y1 - y0) * i / n for i in range(n + 1)]
    return cut([(cx - half(y), y) for y in ys] + [(cx + half(y), y) for y in reversed(ys)])
def spike(x, y, w, h): return [(x - w / 2, y), (x, y - h), (x + w / 2, y)]
def rounded_rect(x0, y0, x1, y1, r, n=4):
    return (arc_pts(x0 + r, y0 + r, r, r, 180, 270, n) + arc_pts(x1 - r, y0 + r, r, r, 270, 360, n)
            + arc_pts(x1 - r, y1 - r, r, r, 0, 90, n) + arc_pts(x0 + r, y1 - r, r, r, 90, 180, n))
def strip(outer, inner): return outer + list(reversed(inner))
def water(y=59, colour=BLUE): return line([(4, y), (60, y)], colour, 2)

PLACES = {}
def place(slug, label, motif, alt=None):
    def deco(fn):
        PLACES[slug] = dict(slug=slug, label=label, motif=motif, alt=alt, fn=fn); return fn
    return deco

# ---------- the places ----------
@place("aberdeen", "Aberdeen", "Marischal College, the granite Gothic façade with its forest of pinnacles", "Brig o' Balgownie")
def _():
    body = [(6, 58), (6, 30), (25, 30), (25, 16), (39, 16), (39, 30), (58, 30), (58, 58)]
    parts = [facets(body)] + [facets(spike(x, 30.5, 3.4, 8)) for x in (8, 14, 20, 44, 50, 56)]
    parts += [facets(spike(x, 16.5, 3.4, 9)) for x in (26.7, 32, 37.3)]
    return parts + [slit(x, 36, 50) for x in (10, 17, 45, 52)] + [arch_cut(29, 35, 46), slit(31, 21, 28)]

@place("aldershot", "Aldershot", "the Wellington Statue: the Duke on horseback")
def _():
    horse = [(13, 36), (20, 31), (40, 31), (46, 22), (52, 22), (55, 27), (50, 30), (46, 36), (44, 44),
             (46, 54), (42, 54), (40, 45), (22, 45), (21, 54), (17, 54), (17, 44)]
    rider = [(27, 31), (29, 18), (33, 15), (36, 18), (36, 31)]
    return [facets(horse, 8), facets(rider, 7), facets(ngon(32, 11, 3.6, n=8), 9),
            facets([(26, 9), (32, 4), (38, 9)], 9), facets(rect(10, 54, 54, 59), 9),
            line([(13, 36), (8, 40), (9, 48)], None, 2.2)]

@place("barnsley", "Barnsley", "Barnsley Town Hall, the white 1930s tower")
def _():
    body = [(8, 58), (8, 38), (24, 38), (24, 16), (27, 16), (27, 10), (30, 10), (30, 5), (34, 5), (34, 10), (37, 10), (37, 16), (40, 16), (40, 38), (56, 38), (56, 58)]
    return [facets(body)] + [slit(x, 44, 58) for x in (12, 18, 44, 50)] + [slit(31, 20, 32), arch_cut(28, 36, 48)]

@place("basildon", "Basildon", "Brooke House, the tower block on stilts")
def _():
    parts = [facets(rect(20, 6, 44, 46)), facets(rect(21, 46, 25, 57)), facets(rect(30, 46, 34, 57)), facets(rect(39, 46, 43, 57))]
    parts += [band(y, y + 2, 22, 42) for y in (11, 18, 25, 32, 39)]
    return parts + [line([(8, 58), (56, 58)], None, 2)]

@place("belfast", "Belfast", "Samson and Goliath, the shipyard gantry cranes")
def _():
    return [facets(rect(4, 16, 32, 23)), facets(rect(6, 23, 10, 58)), facets(rect(26, 23, 30, 58)),
            facets(rect(33, 10, 60, 17)), facets(rect(35, 17, 39, 58)), facets(rect(55, 17, 59, 58)),
            line([(4, 59), (60, 59)], BLUE, 2)]

@place("birkenhead", "Birkenhead", "the Grand Entrance to Birkenhead Park")
def _():
    body = [(8, 58), (8, 26), (14, 26), (14, 18), (50, 18), (50, 26), (56, 26), (56, 58)]
    return [facets(body), arch_cut(26, 38, 36), arch_cut(12, 20, 42), arch_cut(44, 52, 42), band(23, 25, 14, 50)]

@place("birmingham", "Birmingham", "the Library of Birmingham, stacked boxes with a filigree of rings")
def _():
    parts = [facets(rect(10, 44, 54, 58)), facets(rect(6, 28, 50, 44)), facets(rect(14, 16, 46, 28)), facets(rect(24, 8, 36, 16))]
    for y in (32, 39):
        parts += [hole(x, y, 2.2, 8) for x in range(10, 48, 7)]
    parts += [hole(x, 22, 2.2, 8) for x in range(18, 46, 7)]
    return parts

@place("blackburn", "Blackburn", "Blackburn Cathedral's lantern tower and spike")
def _():
    nave = [(6, 58), (6, 42), (26, 36), (26, 22), (29, 22), (32, 4), (35, 22), (38, 22), (38, 36), (58, 42), (58, 58)]
    return [facets(nave), facets(spike(26, 22.5, 3, 6)), facets(spike(38, 22.5, 3, 6)),
            slit(31, 26, 34), slit(12, 46, 56), slit(20, 44, 56), slit(42, 44, 56), slit(50, 46, 56)]

@place("blackpool", "Blackpool", "Blackpool Tower")
def _():
    tower = [(17, 50), (27, 20), (27, 14), (37, 14), (37, 20), (47, 50)]
    return [facets(tower, 8), facets(rect(24, 10, 40, 14)), facets(rect(8, 50, 56, 58)),
            cut([(24, 50), (32, 26), (40, 50)]), line([(32, 10), (32, 4)], None, 2),
            slit(12, 52, 56), slit(18, 52, 56), slit(44, 52, 56), slit(50, 52, 56)]

@place("bournemouth", "Bournemouth", "a row of beach huts")
def _():
    parts = []
    for x in (6, 19, 32, 45):
        parts.append(facets([(x, 54), (x, 32), (x + 6.5, 24), (x + 13, 32), (x + 13, 54)], 8))
    parts.append(facets(rect(4, 54, 60, 58), 9))
    parts += [arch_cut(x + 4, x + 9, 40, 54) for x in (6, 19, 32, 45)]
    return parts

@place("bradford", "Bradford", "Salts Mill and its Italianate chimney, Saltaire", "Bradford City Hall's clock tower")
def _():
    parts = [facets(rect(4, 32, 46, 58)), facets(rect(48, 10, 56, 58)), facets(rect(46, 5, 58, 10))]
    for y in (37, 45):
        parts += [slit(x, y, y + 4, 3) for x in range(8, 44, 6)]
    return parts + [slit(51, 14, 20)]

@place("brighton", "Brighton", "the Royal Pavilion's onion domes")
def _():
    onion = [(22, 40), (21, 33), (25, 25), (31, 18), (32, 14), (33, 18), (39, 25), (43, 33), (42, 40)]
    small = [(-6, 0), (-6.5, -4), (-3, -9), (0, -12), (3, -9), (6.5, -4), (6, 0)]
    parts = [facets(rect(10, 40, 54, 58)), facets(onion, 8)]
    parts += [facets(move(small, 15, 40), 7), facets(move(small, 49, 40), 7)]
    parts += [facets(rect(6, 30, 10, 58), 9), facets(rect(54, 30, 58, 58), 9), facets(spike(8, 30, 4, 5)), facets(spike(56, 30, 4, 5))]
    parts += [arch_cut(x, x + 4, 48) for x in (14, 22, 30, 38, 46)]
    return parts + [line([(32, 14), (32, 7)], None, 2)]

@place("bristol", "Bristol", "the Clifton Suspension Bridge")
def _():
    pylon = lambda x: [(x - 4, 44), (x - 3.2, 14), (x + 3.2, 14), (x + 4, 44)]
    def cable(x): return 14 + (x - 15) * (49 - x) / 34 * 0.95
    parts = [facets(pylon(15)), facets(pylon(49)), facets(rect(4, 42, 60, 46)),
             facets([(4, 46), (13, 46), (9, 60), (4, 60)]), facets([(60, 46), (51, 46), (55, 60), (60, 60)])]
    parts += [arch_cut(13, 17, 26, 42), arch_cut(47, 51, 26, 42)]
    parts += [line([(x, cable(x)), (x, 42)], None, 1.6) for x in (21, 27, 32, 37, 43)]
    parts += [line([(4, 32), (15, 15)] + [(x, cable(x)) for x in range(17, 48, 2)] + [(49, 15), (60, 32)], None, 2.2)]
    return parts

@place("burnley", "Burnley", "the Singing Ringing Tree on the moors above the town")
def _():
    parts = [facets([(4, 58), (14, 50), (32, 47), (50, 50), (60, 58)], 9), line([(30, 47), (31, 40)], None, 2.4)]
    rows = [(42, 34), (37, 32), (32, 29), (27, 25), (22, 20), (17, 14), (13, 7)]
    for k, (y, w) in enumerate(rows):
        dx = k * 1.6
        parts.append(line([(32 + dx - w / 2, y), (32 + dx, y - 2.2), (32 + dx + w / 2, y)], NEON[k % 4], 2.4))
    return parts

@place("cambridge", "Cambridge", "King's College Chapel")
def _():
    body = [(6, 58), (6, 10), (12, 4), (12, 26), (52, 26), (52, 4), (58, 10), (58, 58)]
    parts = [facets(body)] + [facets(spike(x, 26.5, 3, 6)) for x in (20, 28, 36, 44)]
    return parts + [arch_cut(x, x + 4, 34, 52, pointed=True) for x in (16, 24, 32, 40)] + [arch_cut(44.5, 48.5, 34, 52, pointed=True)]

@place("cardiff", "Cardiff", "the Norman shell keep on its mound at Cardiff Castle")
def _():
    motte = [(4, 58), (16, 42), (48, 42), (60, 58)]
    keep = [(18, 42)] + battlements(18, 46, 24, 3, 7) + [(46, 42)]
    gate = [(28, 42)] + battlements(28, 36, 16, 3, 3) + [(36, 42)]
    return [facets(motte, 9), facets(keep, 8), facets(gate, 8), arch_cut(30, 34, 36, 42), slit(22, 31, 36), slit(40, 31, 36)]

@place("chatham", "Chatham", "a ship of the line, built at the Historic Dockyard")
def _():
    hull = [(4, 38), (12, 40), (52, 40), (60, 36), (56, 52), (10, 52)]
    parts = [facets(hull, 8)]
    for x in (18, 32, 46):
        parts += [facets([(x - 6, 14), (x + 6, 14), (x + 7, 23), (x - 7, 23)], 8), facets([(x - 7, 25), (x + 7, 25), (x + 8, 36), (x - 8, 36)], 8)]
    parts += [line([(x, 40), (x, 7)], None, 2) for x in (18, 32, 46)]
    parts += [cut(rect(x, 44, x + 3, 47)) for x in range(14, 52, 6)]
    return parts + [line([(4, 58), (60, 58)], BLUE, 2)]

@place("coventry", "Coventry", "the cathedral spire above the old cathedral's ruins")
def _():
    ruin = [(4, 58), (4, 38), (10, 34), (16, 38), (22, 34), (28, 38), (34, 34), (40, 38), (40, 58)]
    spire = [(42, 58), (42, 26), (47, 4), (52, 26), (52, 58)]
    return [facets(ruin), facets(spire), arch_cut(8, 13, 44, 54, True), arch_cut(19, 24, 44, 54, True), arch_cut(30, 35, 44, 54, True), slit(46, 32, 40)]

@place("crawley", "Crawley", "an aeroplane climbing out of Gatwick")
def _():
    fus = [(30, 6), (34, 6), (35.5, 44), (32, 58), (28.5, 44)]
    wings = [(6, 34), (30, 24), (34, 24), (58, 34), (58, 38), (34, 33), (30, 33), (6, 38)]
    tail = [(22, 54), (30, 49), (34, 49), (42, 54), (42, 56), (22, 56)]
    return [facets(rot(p, 40), 8) for p in (fus, wings, tail)]

@place("derby", "Derby", "the Derby Ram")
def _():
    face = [(26, 18), (38, 18), (40, 30), (36, 48), (32, 52), (28, 48), (24, 30)]
    horn = [(26, 20), (17, 13), (9, 17), (6, 27), (10, 36), (17, 37), (20, 31), (16, 28), (14, 24), (18, 21), (24, 25)]
    ear = [(24, 28), (14, 40), (22, 36)]
    return [facets(face, 8), facets(horn, 7), facets(mirror(horn), 7), facets(ear, 9), facets(mirror(ear), 9),
            hole(29, 32, 1.8, 8), hole(35, 32, 1.8, 8), cut([(30, 46), (34, 46), (32, 49)])]

@place("doncaster", "Doncaster", "the streamlined steam locomotive Mallard, built in Doncaster")
def _():
    body = [(4, 46), (6, 34), (14, 27), (24, 25), (46, 25), (46, 19), (58, 19), (58, 46)]
    parts = [facets(body)]
    parts += [facets(ngon(x, 50, 5, n=10), 9) for x in (16, 28, 40)] + [facets(ngon(52, 51, 4, n=8), 9)]
    parts += [hole(x, 50, 1.6, 6) for x in (16, 28, 40)] + [cut(rect(49, 23, 55, 29)), band(36, 38, 8, 58)]
    return parts + [line([(4, 57), (60, 57)], None, 2)]

@place("dundee", "Dundee", "V&A Dundee, its stacked and twisted walls like a ship's prow")
def _():
    left = [(4, 14), (31, 14), (27, 56), (12, 56)]
    right = [(33, 14), (60, 14), (52, 56), (37, 56)]
    parts = [facets(left), facets(right)]
    return parts + [band(y, y + 1.6) for y in (20, 27, 34, 41, 48)]

@place("edinburgh", "Edinburgh", "Edinburgh Castle on its rock")
def _():
    rock = [(4, 58), (8, 46), (16, 38), (30, 36), (44, 37), (54, 43), (60, 58)]
    return [facets(rock, 9), facets(castle_block(12, 26, 28, 38, 3, 5), 8), facets(castle_block(28, 16, 40, 37, 3, 3), 8),
            facets(castle_block(40, 26, 52, 39, 3, 3), 8), slit(33, 22, 30), slit(17, 31, 36), slit(45, 31, 36)]

@place("exeter", "Exeter", "Exeter Cathedral's two Norman towers, seen from the side")
def _():
    nave = [(4, 58), (4, 34), (8, 28), (56, 28), (60, 34), (60, 58)]
    return [facets(nave), facets(castle_block(18, 10, 28, 30, 2.5, 3), 8), facets(castle_block(36, 10, 46, 30, 2.5, 3), 8),
            arch_cut(21, 25, 16, 24), arch_cut(39, 43, 16, 24)] + [arch_cut(x, x + 4, 40, 52) for x in (8, 16, 30, 48)]

@place("glasgow", "Glasgow", "the Armadillo, the auditorium of overlapping shells by the Clyde")
def _():
    parts = []
    for cx, rx, ry in ((22, 16, 42), (30, 15, 35), (38, 13, 28), (46, 11, 21)):
        parts.append(facets(arc_pts(cx, 58, rx, ry, 180, 360, 8), 8))
    parts += [line(arc_pts(cx, 58, rx, ry, 270, 360, 5), INK, 1.4) for cx, rx, ry in ((22, 16, 42), (30, 15, 35), (38, 13, 28))]
    return parts

@place("gloucester", "Gloucester", "Gloucester Cathedral's pinnacled tower")
def _():
    nave = [(4, 58), (4, 44), (22, 40), (22, 12), (42, 12), (42, 40), (60, 44), (60, 58)]
    parts = [facets(nave)] + [facets(rect(x, 5, x + 3, 12), 9) for x in (22, 39)] + [facets(spike(x, 12.5, 3, 4)) for x in (28, 36)]
    return parts + [arch_cut(26, 30, 20, 36, True), arch_cut(34, 38, 20, 36, True), slit(10, 48, 56), slit(52, 48, 56)]

@place("huddersfield", "Huddersfield", "the Victoria Tower on Castle Hill")
def _():
    hill = [(4, 58), (14, 46), (50, 46), (60, 58)]
    tower = [(25, 46)] + battlements(25, 39, 14, 3, 5) + [(39, 46)]
    return [facets(hill, 9), facets(tower, 8), facets(castle_block(25, 6, 30, 14, 2, 1), 9), slit(31, 22, 30), slit(31, 34, 40)]

@place("hull", "Hull", "The Deep, the wedge-shaped aquarium over the Humber")
def _():
    deep = [(4, 52), (10, 24), (28, 12), (60, 44), (60, 52)]
    return [facets(deep), cut([(14, 28), (28, 18), (52, 42), (48, 44)]), line([(4, 57), (60, 57)], BLUE, 2)]

@place("ipswich", "Ipswich", "the Orwell Bridge", "the Ancient House")
def _():
    parts = [facets(rect(4, 24, 60, 30), 8)]
    parts += [facets([(x - 4.5, 30), (x + 4.5, 30), (x + 1.6, 55), (x - 1.6, 55)], 8) for x in (14, 32, 50)]
    return parts + [line([(4, 57), (60, 57)], BLUE, 2), band(26, 27.6)]

@place("leeds", "Leeds", "Leeds Town Hall's clock tower")
def _():
    body = [(6, 58), (6, 40), (24, 40), (24, 22), (26, 22), (26, 14), (38, 14), (38, 22), (40, 22), (40, 40), (58, 40), (58, 58)]
    parts = [facets(body), facets(dome(32, 14.5, 6, 6, 6), 8), line([(32, 8.5), (32, 4)], None, 2)]
    return parts + [hole(32, 30, 3.2, 10)] + [slit(x, 44, 58) for x in (10, 16, 22, 41, 47, 53)]

@place("leicester", "Leicester", "a rocket from the National Space Centre", "the Haymarket Memorial Clock Tower")
def _():
    rocket = [(32, 4), (37, 13), (38, 42), (45, 54), (38, 52), (36, 57), (28, 57), (26, 52), (19, 54), (26, 42), (27, 13)]
    return [facets(rocket, 8), hole(32, 24, 3, 10), band(34, 36, 27.5, 36.5)]

@place("liverpool", "Liverpool", "the Royal Liver Building and its Liver Birds")
def _():
    body = [(10, 58), (10, 30), (16, 30), (16, 16), (26, 16), (26, 30), (38, 30), (38, 16), (48, 16), (48, 30), (54, 30), (54, 58)]
    bird = [(-4, 0), (-1, -4), (1, -7), (2, -4), (4, -3), (1, -1), (2, 0)]
    parts = [facets(body), facets(dome(21, 16.5, 4, 5, 6), 8), facets(dome(43, 16.5, 4, 5, 6), 8),
             facets(move(bird, 21, 11), 9), facets(move(mirror(bird, 0), 43, 11), 9)]
    return parts + [hole(21, 23, 2.6, 10), hole(43, 23, 2.6, 10)] + [slit(x, 36, 52) for x in (16, 24, 32, 40, 48)]

@place("london", "London", "the Elizabeth Tower (Big Ben)")
def _():
    tower = [(26, 60), (26, 30), (23, 30), (23, 18), (25, 18), (25, 13), (32, 2), (39, 13), (39, 18), (41, 18), (41, 30), (38, 30), (38, 60)]
    return [facets(tower, 7), hole(32, 24, 4.4, 12), line([(32, 24), (32, 21), (32, 24), (34.4, 24)], YELLOW, 1.4),
            slit(29, 36, 56), slit(33, 36, 56)]

@place("luton", "Luton", "a straw boater: Luton's hat-making heritage")
def _():
    crown = [(18, 20), (46, 20), (45, 40), (19, 40)]
    brim = [(4, 41), (12, 38), (52, 38), (60, 41), (52, 45), (12, 45)]
    return [facets(crown, 8), facets(brim, 8), band(31, 35.5, 18.4, 45.6), line([(18, 20), (46, 20)], None, 2)]

@place("manchester", "Manchester", "the worker bee")
def _():
    wing = arc_pts(16, 22, 12, 8, 0, 360, 10)
    wing = rot(wing, -28, 16, 22)
    parts = [facets(wing, 8), facets(mirror(wing), 8), facets(ngon(32, 39, 11, 15, 12), 8), facets(ngon(32, 19, 8, 7, 10), 8),
             facets([(29, 53), (35, 53), (32, 60)], 9)]
    parts += [ellipse_band(32, 39, 11, 15, y, y + 3) for y in (31, 38, 45)]
    parts += [line([(28, 13), (22, 5)], None, 2), line([(36, 13), (42, 5)], None, 2), hole(28.5, 19, 1.7, 6), hole(35.5, 19, 1.7, 6)]
    return parts

@place("mansfield", "Mansfield", "the railway viaduct that strides across the town")
def _():
    parts = [facets(rect(4, 22, 60, 52))]
    parts += [arch_cut(x, x + 7, 34, 52) for x in (7, 18, 29, 40, 51)]
    return parts + [band(26, 27.6), line([(4, 57), (60, 57)], None, 2)]

@place("middlesbrough", "Middlesbrough", "the Transporter Bridge and its gondola")
def _():
    parts = [facets(rect(4, 10, 60, 18), 8), facets([(6, 18), (13, 18), (15, 58), (4, 58)], 8), facets([(51, 18), (58, 18), (60, 58), (49, 58)], 8),
             facets(rect(25, 40, 39, 47), 8)]
    parts += [line([(x, 18), (x + 4, 10)], INK, 1.4) for x in range(8, 58, 6)]
    return parts + [line([(28, 18), (28, 40)], None, 1.6), line([(36, 18), (36, 40)], None, 1.6), line([(4, 59), (60, 59)], BLUE, 2)]

@place("milton-keynes", "Milton Keynes", "the Concrete Cows")
def _():
    body = [(12, 26), (44, 26), (48, 30), (48, 42), (12, 42), (10, 32)]
    head = [(44, 24), (54, 21), (58, 28), (53, 33), (48, 30)]
    parts = [facets(body, 8), facets(head, 8)] + [facets(rect(x, 42, x + 4, 56), 9) for x in (13, 21, 37, 43)]
    return parts + [line([(10, 30), (6, 40)], None, 2), line([(50, 22), (48, 16)], None, 2), hole(54, 26, 1.4, 6), cut(rect(20, 30, 28, 36))]

@place("newcastle", "Newcastle", "the Tyne Bridge")
def _():
    def arch(x, off): return 42 - (42 - 13) * (1 - ((x - 32) / 21) ** 2) + off
    xs = [11 + i * 3.5 for i in range(13)]
    outer = [(x, arch(x, -2.4)) for x in xs]; inner = [(x, min(arch(x, 2.4), 40)) for x in xs]
    parts = [facets(strip(outer, inner), 8), facets(rect(3, 30, 11, 57), 8), facets(rect(53, 30, 61, 57), 8), facets(rect(2, 40, 62, 45), 8)]
    parts += [line([(x, arch(x, 2)), (x, 40)], None, 1.6) for x in (19, 25.5, 32, 38.5, 45)]
    return parts + [slit(6, 34, 38), slit(56, 34, 38)]

@place("newport", "Newport", "the Steel Wave sculpture on the riverfront", "the Newport Transporter Bridge")
def _():
    wave = [(6, 56), (9, 42), (16, 29), (27, 18), (41, 12), (54, 14), (59, 22), (53, 21), (45, 22), (37, 29), (32, 41), (33, 56)]
    return [facets(wave, 8), line([(4, 58), (60, 58)], None, 2)]

@place("northampton", "Northampton", "a brogue: Northampton's shoemaking heritage")
def _():
    shoe = [(6, 46), (9, 32), (19, 29), (30, 35), (44, 38), (56, 42), (58, 48), (6, 48)]
    parts = [facets(shoe, 8), facets(rect(6, 48, 58, 52), 9), facets(rect(6, 52, 16, 57), 9)]
    return parts + [line([(22, 33), (28, 31)], INK, 1.6), line([(25, 35), (31, 33)], INK, 1.6), hole(40, 42, 1.2, 6), hole(45, 43, 1.2, 6), hole(50, 44, 1.2, 6)]

@place("norwich", "Norwich", "Norwich Castle's square Norman keep")
def _():
    keep = castle_block(10, 16, 54, 58, 3, 9)
    parts = [facets(keep)] + [arch_cut(x, x + 4, 28, 36) for x in (15, 23, 31, 39, 47)]
    return parts + [arch_cut(x, x + 4, 44, 52) for x in (15, 23, 39, 47)] + [arch_cut(29, 35, 46)]

@place("nottingham", "Nottingham", "the Robin Hood statue, drawing his bow")
def _():
    body = [(27, 22), (35, 22), (37, 40), (25, 40)]
    parts = [facets(body, 8), facets([(25, 40), (30, 40), (25, 56), (21, 56)], 8), facets([(32, 40), (37, 40), (41, 56), (37, 56)], 8),
             facets(ngon(31, 16, 4.4, n=8), 9), facets([(25, 13), (38, 9), (35, 14)], 9), facets([(34, 24), (48, 27), (48, 30), (34, 28)], 9),
             facets(rect(16, 56, 46, 60), 9)]
    return parts + [line(arc_pts(42, 28, 9, 22, -70, 70, 8), None, 2.2), line([(45, 7.5), (45, 48.5)], None, 1.4), line([(20, 26), (52, 28)], None, 1.6)]

@place("oxford", "Oxford", "the Radcliffe Camera")
def _():
    parts = [facets(rect(10, 48, 54, 58)), facets(rect(14, 32, 50, 48)), facets(dome(32, 32.5, 15, 15, 10), 8), facets(rect(29, 12, 35, 18), 9),
             facets(dome(32, 12.5, 3, 3, 4), 9)]
    return parts + [slit(x, 36, 46) for x in (17, 23, 29, 35, 41, 47)] + [band(48, 49.5, 10, 54)]

@place("peterborough", "Peterborough", "Peterborough Cathedral's west front of three great arches")
def _():
    front = [(6, 58), (6, 22), (14, 12), (22, 22), (32, 9), (42, 22), (50, 12), (58, 22), (58, 58)]
    return [facets(front)] + [arch_cut(x, x + 11, 34, 58, True) for x in (8.5, 26.5, 44.5)]

@place("plymouth", "Plymouth", "Smeaton's Tower, the striped lighthouse on the Hoe")
def _():
    tower = [(23, 54), (27, 19), (37, 19), (41, 54)]
    parts = [facets(tower, 8), facets(rect(28, 11, 36, 19), 9), facets([(27, 11), (32, 4), (37, 11)], 9), facets(rect(18, 54, 46, 58), 9)]
    def half(y): return 4.95 + (y - 19) * (9 - 5) / 35
    parts += [cut([(32 - half(y), y), (32 + half(y), y), (32 + half(y + 4), y + 4), (32 - half(y + 4), y + 4)]) for y in (25, 35, 45)]
    return parts + [line([(25, 19), (39, 19)], None, 2), cut(rect(30, 13, 34, 17))]

@place("portsmouth", "Portsmouth", "the Spinnaker Tower")
def _():
    mast = [(27, 58), (30, 14), (32, 2), (34, 14), (33, 58)]
    sail = [(33, 16)] + arc_pts(31, 37, 21, 23, -70, 72, 8)[1:] + [(38, 58), (33, 58)]
    hollow = [(34, 22)] + arc_pts(31, 37, 14, 16, -62, 66, 6)[1:] + [(34, 51)]
    return [facets(mast, 8), facets(sail, 8), cut(hollow), facets(rect(22, 13, 44, 18), 9), line([(16, 58), (48, 58)], None, 2)]

@place("preston", "Preston", "Preston Bus Station, the Brutalist sweep of curved balconies")
def _():
    parts = [facets(rounded_rect(4, 20, 60, 54, 7), 8)]
    return parts + [band(y, y + 2, 5, 59) for y in (27, 34, 41)] + [line([(4, 58), (60, 58)], None, 2)]

@place("reading", "Reading", "the Maiwand Lion in Forbury Gardens")
def _():
    body = [(12, 32), (38, 30), (44, 38), (44, 47), (12, 47), (9, 39)]
    mane = ngon(47, 25, 12, 13, 12, 0.3)
    face = [(48, 20), (56, 22), (58, 28), (54, 32), (48, 30)]
    parts = [facets(body, 8), facets(mane, 8), facets(face, 9)] + [facets(rect(x, 47, x + 4, 53), 9) for x in (13, 21, 33, 40)]
    parts += [facets(rect(7, 53, 53, 59), 9)]
    return parts + [line([(10, 37), (5, 28), (9, 21)], None, 2.2), cut([(53, 27), (59, 29), (54, 31)]), hole(51, 24, 1.4, 6)]

@place("sheffield", "Sheffield", "Park Hill, the stepped deck-access flats above the station")
def _():
    block = [(4, 54), (4, 14), (20, 14), (20, 20), (36, 20), (36, 26), (52, 26), (52, 32), (60, 32), (60, 54)]
    return [facets(block, 8)] + [band(y, y + 1.6, 4, 60) for y in (38, 46)] + [band(y, y + 1.6, 4, 36) for y in (30,)] + [band(22, 23.6, 4, 20)] + [line([(4, 58), (60, 58)], None, 2)]

@place("slough", "Slough", "William Herschel's great telescope; Herschel lived and worked in Slough")
def _():
    tube = rot(rect(4, 28.5, 52, 35.5), -38, 30, 34)
    parts = [facets(tube, 8), facets(rect(14, 54, 50, 58), 9)]
    return parts + [line([(16, 54), (34, 8), (50, 54)], None, 2), line([(22, 38), (44, 38)], None, 1.6), line([(26, 26), (40, 26)], None, 1.6)]

@place("southampton", "Southampton", "the Bargate, the medieval town gate")
def _():
    gate = castle_block(16, 18, 48, 58, 3, 7)
    parts = [facets(gate), facets(castle_block(8, 26, 16, 58, 3, 3), 8), facets(castle_block(48, 26, 56, 58, 3, 3), 8)]
    return parts + [arch_cut(26, 38, 42, 58, True), slit(22, 26, 32), slit(40, 26, 32), slit(11, 34, 40), slit(51, 34, 40)]

@place("southend", "Southend", "Southend Pier, the longest pleasure pier in the world, running out to sea")
def _():
    deck = [(4, 49), (54, 28), (56, 30), (4, 55)]
    parts = [facets(deck, 7), facets(rect(50, 21, 60, 29), 8), facets([(49, 21), (55, 16), (61, 21)], 9)]
    parts += [line([(x, 49 - (x - 4) * 21 / 50 + 2), (x, 60 - (x - 4) * 0.2)], None, 1.6) for x in (10, 20, 30, 40)]
    return parts + [line([(4, 60), (60, 44)], BLUE, 1.6)]

@place("stoke", "Stoke", "a bottle kiln from the Potteries")
def _():
    kiln = [(14, 58), (13, 44), (18, 30), (26, 19), (28, 8), (36, 8), (38, 19), (46, 30), (51, 44), (50, 58)]
    return [facets(kiln, 8), facets(rect(26, 5, 38, 8), 9), arch_cut(28, 36, 48)]

@place("sunderland", "Sunderland", "Penshaw Monument, the Greek temple on its hill")
def _():
    hill = [(4, 58), (16, 47), (48, 47), (60, 58)]
    parts = [facets(hill, 9), facets([(9, 20), (32, 11), (55, 20)], 9), facets(rect(9, 20, 55, 27), 8), facets(rect(9, 44, 55, 47), 9)]
    return parts + [facets(rect(x, 27, x + 3.4, 44), 9) for x in (11, 19, 27, 34, 42, 50)]

@place("swansea", "Swansea", "the Mumbles lighthouse on its islands at the end of Swansea Bay")
def _():
    rocks = [(16, 58), (20, 46), (32, 43), (44, 47), (48, 58)]
    parts = [facets(rocks, 9), facets(rect(26, 28, 38, 44), 8), facets(rect(28, 20, 36, 28), 9), facets(dome(32, 20.5, 4, 4, 4), 9),
             facets([(4, 58), (8, 52), (13, 58)], 9)]
    return parts + [line([(24, 28), (40, 28)], None, 2), cut(rect(30, 22, 34, 26)), line([(50, 52), (60, 48)], BLUE, 1.6), line([(4, 47), (14, 43)], BLUE, 1.6)]

@place("swindon", "Swindon", "the Magic Roundabout: five mini-roundabouts around one")
def _():
    parts = [facets(ngon(32, 32, 9, n=10), 8)]
    centres = [(32 + 21 * math.cos(math.radians(-90 + 72 * k)), 32 + 21 * math.sin(math.radians(-90 + 72 * k))) for k in range(5)]
    parts += [facets(ngon(x, y, 6, n=8), 9) for x, y in centres]
    parts += [hole(32, 32, 3.4, 10)] + [hole(x, y, 2, 8) for x, y in centres]
    return parts + [line([centres[k], centres[(k + 1) % 5]], None, 1.6) for k in range(5)]

@place("telford", "Telford", "the Iron Bridge over the Severn gorge")
def _():
    outer = arc_pts(32, 52, 23, 26, 180, 360, 12); inner = arc_pts(32, 52, 19, 22, 180, 360, 12)
    parts = [facets(strip(outer, inner), 8), facets(rect(4, 24, 60, 28), 8), facets(rect(4, 28, 10, 58), 9), facets(rect(54, 28, 60, 58), 9)]
    parts += [line(ngon(x, 32, 3.4, n=10) + [ngon(x, 32, 3.4, n=10)[0]], None, 1.4) for x in (15, 49)]
    return parts + [line([(4, 59), (60, 59)], BLUE, 2)]

@place("wakefield", "Wakefield", "The Hepworth Wakefield, a cluster of angled blocks by the river")
def _():
    blocks = [[(6, 56), (6, 30), (18, 24), (18, 56)], [(18, 56), (18, 18), (34, 26), (34, 56)],
              [(34, 56), (34, 26), (46, 17), (46, 56)], [(46, 56), (46, 30), (58, 25), (58, 56)]]
    return [facets(b, 8) for b in blocks] + [cut(rect(10, 40, 14, 46)), cut(rect(38, 34, 42, 40)), line([(4, 59), (60, 59)], BLUE, 2)]

@place("warrington", "Warrington", "the Golden Gates at the Town Hall")
def _():
    parts = [facets(rect(6, 16, 12, 58), 9), facets(rect(52, 16, 58, 58), 9), facets(spike(9, 16, 6, 7)), facets(spike(55, 16, 6, 7)),
             facets(ngon(32, 18, 5, n=8), 9)]
    parts += [line([(x, 58), (x, 24 + abs(x - 32) * 0.18)], YELLOW, 1.6) for x in range(15, 50, 4)]
    return parts + [line(arc_pts(32, 30, 20, 9, 180, 360, 8), YELLOW, 2), line([(12, 44), (52, 44)], YELLOW, 2)]

@place("wigan", "Wigan", "Wigan Pier, the canalside warehouses, with a narrowboat")
def _():
    house = [(8, 44), (8, 18), (26, 8), (44, 18), (44, 44)]
    parts = [facets(house), facets([(14, 48), (58, 48), (55, 55), (17, 55)], 8), facets(rect(30, 42, 52, 48), 9)]
    return parts + [arch_cut(x, x + 4, 24, 32) for x in (13, 24, 35)] + [arch_cut(22, 30, 36, 44)] + [line([(4, 58), (60, 58)], BLUE, 2), cut(rect(34, 44, 38, 47)), cut(rect(42, 44, 46, 47))]

@place("worthing", "Worthing", "Worthing Pier and its Art Deco pavilion")
def _():
    parts = [facets(rounded_rect(14, 22, 50, 40, 6), 8), facets(rect(26, 15, 38, 22), 9), facets(rect(4, 40, 60, 44), 8)]
    parts += [line([(x, 44), (x, 58)], None, 1.6) for x in (8, 18, 28, 36, 46, 56)]
    return parts + [band(29, 31, 15, 49), line([(4, 59), (60, 59)], BLUE, 1.6)]

@place("york", "York", "York Minster's west front")
def _():
    front = [(8, 58), (8, 8), (20, 8), (20, 26), (24, 26), (24, 14), (40, 14), (40, 26), (44, 26), (44, 8), (56, 8), (56, 58)]
    parts = [facets(front)] + [facets(spike(x, 8.5, 3, 5)) for x in (9.5, 18.5, 45.5, 54.5)]
    return parts + [arch_cut(26, 38, 34, 46, True), arch_cut(28, 36, 50), slit(13, 18, 30), slit(49, 18, 30)]

@place("newspeak-house", "Newspeak House", "Newspeak House's own logo, the hollowed-out book, in neon facets (Ed, 2026-12-04: adapting it is his call)")
def _():
    # Corners measured from the logo on newspeak.house (book-logo-white.png, 238 px), scaled to the grid,
    # then fitted into the 4..60 safe area.
    fit = lambda pts: scale(pts, 0.88, 32, 33.5)
    cover = [(2, 22), (33.6, 9), (62, 27), (30, 40)]
    spine = [(2, 22), (30, 40), (29, 57.5), (17, 52.5), (8, 47.5), (3, 40.5), (1.5, 31)]
    pages = [(30, 40), (62, 27), (62, 45.5), (29, 57.5)]
    hole_out = [(18, 20.5), (33, 13), (45, 21.5), (31, 29.5)]
    hole_floor = [(21.5, 24), (33, 18.5), (41.5, 24.5), (31.5, 29.5)]
    parts = [facets(fit(cover), 9), facets(fit(spine), 8), facets(fit(pages), 8)]
    parts += [line(fit([(2, 22), (30, 40), (62, 27)]), INK, 1.6), line(fit([(30, 40), (29, 57.5)]), INK, 1.4)]   # face edges, as in the logo
    parts += [cut(fit(hole_floor)), line(fit(hole_out + [hole_out[0]]), INK, 1.6)]
    parts += [line(fit([hole_out[k], hole_floor[k]]), INK, 1.4) for k in range(3)]
    parts += [line(fit([(29.8, 44.4 + k * 4.4), (62, 31.6 + k * 4.6)]), INK, 1.4) for k in range(3)]   # page edges
    parts += [line(fit([(10.4, 27.4), (7.5, 46.5)]), INK, 1.6), line(fit([(21.6, 34.6), (19.5, 53)]), INK, 1.6)]  # bands across the spine
    return parts
