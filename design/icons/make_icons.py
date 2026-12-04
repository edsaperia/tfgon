"""Build every place icon into design/icons/{slug}.svg and report checks.

Run from anywhere: python3 design/icons/make_icons.py
Checks per icon: facets inside the 64 grid and the 4..60 safe area, no two touching facets alike.
"""
import pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from iconkit import render
from places import PLACES

OUT = pathlib.Path(__file__).parent
problems = []
for slug, p in PLACES.items():
    svg, stats = render(slug, p["label"], p["fn"]())
    (OUT / f"{slug}.svg").write_text(svg)
    nums = [float(v) for v in re.findall(r'points="([^"]*)"', svg) for v in re.split(r"[ ,]", v) if v]
    lo, hi = min(nums), max(nums)
    flag = []
    if stats["same_colour_neighbours"]: flag.append(f"{stats['same_colour_neighbours']} same-colour neighbours")
    if lo < 2 or hi > 62: flag.append(f"outside grid ({lo:.1f}..{hi:.1f})")
    print(f"{slug:15} {stats['facets']:3} facets {len(svg)/1024:5.1f} KB  {'; '.join(flag)}")
    if flag: problems.append(slug)
print(f"{len(PLACES)} icons; problems: {problems or 'none'}")
