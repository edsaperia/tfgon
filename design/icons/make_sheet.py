"""Contact sheet for the place icons: every icon at 48 px, labelled, on the site's dark background.

Run: python3 design/icons/make_sheet.py [--size N] [--out file.png]
Writes contact-sheet.html next to the icons and a 2x PNG screenshot (default contact-sheet.png).
Also shows the coordinator's four drafts beside their replacements, and a 24 px row.
"""
import argparse, pathlib, subprocess, sys, json
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from places import PLACES

HERE = pathlib.Path(__file__).parent
ap = argparse.ArgumentParser(); ap.add_argument("--size", type=int, default=48); ap.add_argument("--out", default="contact-sheet.png")
a = ap.parse_args(); S = a.size
cells = "".join(f'<figure><img src="{s}.svg" width="{S}" height="{S}" alt=""><figcaption>{p["label"]}</figcaption></figure>' for s, p in PLACES.items())
drafts = "".join(f'<figure class="pair"><div><img src="../../reference/event-icons/{s}-poly.svg" width="{S}" height="{S}" alt=""><img src="{s}.svg" width="{S}" height="{S}" alt=""></div><figcaption>{s.title()}: draft → new</figcaption></figure>' for s in ("london", "manchester", "newcastle", "bristol"))
nh = f'<figure class="pair"><div><img src="reference/newspeak-house-logo.png" width="{S}" height="{S}" alt=""><img src="newspeak-house.svg" width="{S}" height="{S}" alt=""></div><figcaption>Newspeak House: its logo → icon</figcaption></figure>'
small = "".join(f'<img src="{s}.svg" width="24" height="24" alt="" title="{p["label"]}">' for s, p in PLACES.items())
html = f"""<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>TFGON place icons</title>
<style>
@font-face {{ font-family: Outfit; font-weight: 400; src: url(../fonts/outfit/outfit-latin-400-normal.woff2) format("woff2"); }}
@font-face {{ font-family: Outfit; font-weight: 700; src: url(../fonts/outfit/outfit-latin-700-normal.woff2) format("woff2"); }}
body {{ margin: 0; background: #1E2A36; color: #fff; font: 13px/1.3 Outfit, system-ui, sans-serif; padding: 28px; width: {8 * max(S + 60, 110)}px; }}
h1 {{ font-size: 24px; margin: 0 0 4px; }} h2 {{ font-size: 16px; margin: 28px 0 12px; }} p {{ color: #C9D3DD; margin: 0 0 18px; }}
.grid {{ display: grid; grid-template-columns: repeat(8, 1fr); gap: 18px 10px; }}
figure {{ margin: 0; text-align: center; }} figcaption {{ margin-top: 6px; color: #DDE3E9; }}
.pairs {{ display: flex; gap: 40px; }} .pair div {{ display: flex; gap: 14px; justify-content: center; }}
.small {{ display: flex; flex-wrap: wrap; gap: 10px; }}
</style></head><body>
<h1>TFGON place icons</h1><p>{len(PLACES)} icons: the 63 Primary Urban Areas and Newspeak House, shown at {S} px on the site's background.</p>
<div class="grid">{cells}</div>
<h2>The coordinator's drafts beside their replacements, and Newspeak House's logo beside its icon</h2><div class="pairs">{drafts}{nh}</div>
<h2>At 24 px</h2><div class="small">{small}</div>
</body></html>"""
(HERE / "contact-sheet.html").write_text(html)
js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:1200,height:800}},deviceScaleFactor:2}});
const outside=[];p.on('request',r=>{{if(!r.url().startsWith('file:'))outside.push(r.url())}});
await p.goto('file://{(HERE / "contact-sheet.html").resolve()}');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300);
const w=await p.evaluate(()=>document.body.scrollWidth);await p.setViewportSize({{width:w,height:800}});
await p.screenshot({{path:'{(HERE / a.out).resolve()}',fullPage:true}});console.log('outside requests:',outside.length?outside:'none');await b.close()}})()"""
subprocess.run(["node", "-e", js], check=True)
