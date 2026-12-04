# TFGON place icons: style guide

The icons that sit beside each event on the TFGON site: one for each of the UK's 63 Primary Urban Areas (Centre for Cities' definition) and one for Newspeak House. They are low-poly like the logo (mark I8): neon triangular facets, no outlines, on the site's dark background. Ed chose the low-poly style on 2026-12-04 (question 71 b).

This guide is for anyone adding an icon later. Follow it and the new icon will sit with the others.

## 1. Grid

- **Canvas:** `viewBox="0 0 64 64"`. One unit is 0.75 px at the 48 px display size.
- **Safe area:** draw inside **4–60** on both axes. Only water lines and plinths may reach 59–60.
- **Ground line:** buildings stand on **y = 58**. Water and road lines sit at y = 57–59.
- **Fill the box:** the main shape should touch at least two opposite sides of the safe area, so icons look the same size in a list. Tall motifs go from about y = 4 to 58, and wide ones from x = 4 to 60.

## 2. Construction: facets

Each solid shape is a polygon, split into triangles called **facets**:

1. The polygon is triangulated exactly (ear clipping), so nothing spills outside the outline.
2. Interior points are scattered with a fixed seed, so facets come out about **9 units** across (the `size` argument, 7–9 for small parts). Edges are then flipped towards even triangles.
3. Any facet whose longest edge is over about 19 units is split at the middle of that edge, so thin bars become chains of facets rather than long slivers.

**Colour:** each facet takes one of the four neons: pink `#FF2E88`, yellow `#FFE41F`, green `#22F2A0` or blue `#1EBEFF`. **No two facets that touch along an edge share a colour**, even across separate shapes. The four colours are kept in near-equal shares. Colouring is deterministic: the seed comes from the file name, so rebuilding gives the same icon.

**Facet size to aim for:**

| Part | Facets across | `size` |
|---|---|---|
| Main mass (a tower, a hull) | 3–6 | 8–9 |
| Small parts (a dome, a head) | 1–3 | 8–9 |
| Whole icon | 20–70 facets | |

More than about 100 facets turns to confetti at 48 px. Fewer than about 12 stops looking low-poly.

Each facet is drawn with a 0.3-unit stroke in its own colour, which hides the hairline seams browsers leave between triangles. This is not an outline: never put a stroke around a whole shape or silhouette.

## 3. Thin details

- **Neon lines:** for parts too thin to facet, such as cables, hangers, masts, railings, antennae, bow strings or gate bars. Use **one neon colour**, **1.6–2.4 units** wide, with round caps. Use the icon's accent colour unless the detail is water (blue), the gates of Warrington (yellow) or the Burnley tree's rows (cycling the four colours).
- **Ink cut-outs:** windows, doors, arches, clock faces, stripes and portholes are holes in **ink `#1E2A36`** drawn over the facets. They are the same colour as the page, so they read as openings. Keep them at least **2 units** across.
- **Ink lines:** a 1.4-unit ink line may separate two overlapping masses, as on the Glasgow Armadillo's shells or the Middlesbrough truss.

## 4. Size limits

- **Minimum feature:** **2 units** for any solid part or cut-out (1.5 px at 48 px). Lines are **1.4 units** at least (about 1 px).
- **At 48 px** (the list size) every icon must be recognisable as its motif. Check it on the contact sheet.
- **At 24 px** the silhouette carries the icon: facets blur into a speckle of colour, and lines and small cut-outs drop out. A silhouette that still reads at 24 px (a tower, a bridge, a bee) is a strong icon. One that needs its details (Southend's pier, Swansea's lighthouse) is weak, and the list should not go below 48 px.

## 5. Not allowed

- **No text or lettering**, not even a single letter.
- **No trademarks:** no football club crests, company logos, brand marks or product shapes. A building that houses a company is fine as a building, but never with its sign.
- **No gradients, shadows, glows or transparency.** Flat neon facets only.
- **No stroke around the whole silhouette**, and no outlined (line-art) icons.
- **No outside references:** no `href`, fonts, images or `url()`.
- **No people's faces or private places.** Statues of public figures are fine as silhouettes.

## 6. Choosing a motif

- Pick **a public landmark or a long-standing civic symbol** a UK reader would recognise: a bridge, tower, cathedral, pier, building or natural feature, or an emblem like Manchester's bee or the Derby Ram.
- **Make it distinguishable from the other icons at 48 px.** Before adding a bridge or a tower, look at the ones already in the set. Change the motif or the composition (a side view, a different silhouette, an object instead of a building) so no two icons look alike. The set already has suspension, arch, iron, cantilever and transporter bridges, and towers with spires, domes, clocks and battlements.
- **One motif per place.** Where it was a judgement call, the table below gives an alternative.
- **The one exception is Newspeak House**, whose icon adapts its own logo (the hollowed-out book). Newspeak House is Ed's organisation and he chose this (2026-12-04). Don't adapt any other organisation's logo.

## 7. Practicalities

- **File name:** `{slug}.svg`, lowercase, hyphenated (`milton-keynes.svg`, `newspeak-house.svg`).
- **Accessibility:** the icon is decorative, because the event's name is beside it. Use `<img src="icons/leeds.svg" alt="">` with **empty `alt`**. Each file still has an `aria-label` with the place name, for anyone who opens it on its own.
- **Background:** the icons are made for the site's dark background `#1E2A36`. On white, yellow and green facets fail even the 3:1 contrast standard for shapes. Put them on an ink tile, like the logo, if they are ever used on white.
- **Online meetings** use the logo (`docs/img/mark-plain.svg`), not a place icon.

## 8. The generator

- `iconkit.py`: the engine (faceting, colouring, rendering). It replaces the drafts' `reference/event-icons/make.py`.
- `places.py`: one short recipe per place.
- `make_icons.py`: builds every SVG and checks it (grid, safe area, no two touching facets alike).
- `make_sheet.py`: builds `contact-sheet.html` and `contact-sheet.png` (2×, 48 px, labelled, with a 24 px row).

```
python3 design/icons/make_icons.py
python3 design/icons/make_sheet.py
```

They need only Python 3 and, for the contact sheet, Node with Playwright.

### Worked example: adding a place

Say Lincoln is added, with the cathedral's three towers on its hill. Add a recipe to `places.py`:

```python
@place("lincoln", "Lincoln", "Lincoln Cathedral's three towers on the hill", "the Steep Hill street")
def _():
    hill = [(4, 58), (14, 46), (50, 46), (60, 58)]                      # 1. masses as polygons
    front = [(10, 46), (10, 20), (20, 20), (20, 30), (44, 30), (44, 20), (54, 20), (54, 46)]
    parts = [facets(hill, 9), facets(front), facets(castle_block(26, 10, 38, 30, 2.5, 3), 8)]
    parts += [facets(spike(x, 20.5, 3, 5)) for x in (11.5, 18.5, 45.5, 52.5)]   # 2. small parts
    parts += [arch_cut(28, 36, 36, 46, pointed=True), slit(14, 26, 34), slit(48, 26, 34)]  # 3. ink cut-outs
    return parts
```

1. Draw the main masses as polygons on the grid. Helpers include `rect`, `ngon`, `dome`, `arc_pts`, `spike`, `battlements`, `castle_block`, `rounded_rect`, `rot` and `mirror`.
2. Add small parts. Neighbouring shapes are coloured together, so they never clash.
3. Add thin details with `line(...)`, and openings with `cut(...)`, `hole(...)`, `slit(...)` or `arch_cut(...)`.
4. Run `make_icons.py`. It must report `problems: none`.
5. Run `make_sheet.py` and look at the new icon at 48 and 24 px, beside the others. If it looks like another icon, change the composition.
6. Add a row to the table below. Nothing else needs changing: the site reads icons by slug.

## 9. The set: one motif per place

The list is Centre for Cities' 63 Primary Urban Areas, plus Newspeak House.

| Place | File | Motif | Alternative (judgement calls) |
|---|---|---|---|
| Aberdeen | `aberdeen.svg` | Marischal College, the granite Gothic façade with its forest of pinnacles | Brig o' Balgownie |
| Aldershot | `aldershot.svg` | the Wellington Statue: the Duke on horseback |  |
| Barnsley | `barnsley.svg` | Barnsley Town Hall, the white 1930s tower |  |
| Basildon | `basildon.svg` | Brooke House, the tower block on stilts |  |
| Belfast | `belfast.svg` | Samson and Goliath, the shipyard gantry cranes |  |
| Birkenhead | `birkenhead.svg` | the Grand Entrance to Birkenhead Park |  |
| Birmingham | `birmingham.svg` | the Library of Birmingham, stacked boxes with a filigree of rings |  |
| Blackburn | `blackburn.svg` | Blackburn Cathedral's lantern tower and spike |  |
| Blackpool | `blackpool.svg` | Blackpool Tower |  |
| Bournemouth | `bournemouth.svg` | a row of beach huts |  |
| Bradford | `bradford.svg` | Salts Mill and its Italianate chimney, Saltaire | Bradford City Hall's clock tower |
| Brighton | `brighton.svg` | the Royal Pavilion's onion domes |  |
| Bristol | `bristol.svg` | the Clifton Suspension Bridge |  |
| Burnley | `burnley.svg` | the Singing Ringing Tree on the moors above the town |  |
| Cambridge | `cambridge.svg` | King's College Chapel |  |
| Cardiff | `cardiff.svg` | the Norman shell keep on its mound at Cardiff Castle |  |
| Chatham | `chatham.svg` | a ship of the line, built at the Historic Dockyard |  |
| Coventry | `coventry.svg` | the cathedral spire above the old cathedral's ruins |  |
| Crawley | `crawley.svg` | an aeroplane climbing out of Gatwick |  |
| Derby | `derby.svg` | the Derby Ram |  |
| Doncaster | `doncaster.svg` | the streamlined steam locomotive Mallard, built in Doncaster |  |
| Dundee | `dundee.svg` | V&A Dundee, its stacked and twisted walls like a ship's prow |  |
| Edinburgh | `edinburgh.svg` | Edinburgh Castle on its rock |  |
| Exeter | `exeter.svg` | Exeter Cathedral's two Norman towers, seen from the side |  |
| Glasgow | `glasgow.svg` | the Armadillo, the auditorium of overlapping shells by the Clyde |  |
| Gloucester | `gloucester.svg` | Gloucester Cathedral's pinnacled tower |  |
| Huddersfield | `huddersfield.svg` | the Victoria Tower on Castle Hill |  |
| Hull | `hull.svg` | The Deep, the wedge-shaped aquarium over the Humber |  |
| Ipswich | `ipswich.svg` | the Orwell Bridge | the Ancient House |
| Leeds | `leeds.svg` | Leeds Town Hall's clock tower |  |
| Leicester | `leicester.svg` | a rocket from the National Space Centre | the Haymarket Memorial Clock Tower |
| Liverpool | `liverpool.svg` | the Royal Liver Building and its Liver Birds |  |
| London | `london.svg` | the Elizabeth Tower (Big Ben) |  |
| Luton | `luton.svg` | a straw boater: Luton's hat-making heritage |  |
| Manchester | `manchester.svg` | the worker bee |  |
| Mansfield | `mansfield.svg` | the railway viaduct that strides across the town |  |
| Middlesbrough | `middlesbrough.svg` | the Transporter Bridge and its gondola |  |
| Milton Keynes | `milton-keynes.svg` | the Concrete Cows |  |
| Newcastle | `newcastle.svg` | the Tyne Bridge |  |
| Newport | `newport.svg` | the Steel Wave sculpture on the riverfront | the Newport Transporter Bridge |
| Northampton | `northampton.svg` | a brogue: Northampton's shoemaking heritage |  |
| Norwich | `norwich.svg` | Norwich Castle's square Norman keep |  |
| Nottingham | `nottingham.svg` | the Robin Hood statue, drawing his bow |  |
| Oxford | `oxford.svg` | the Radcliffe Camera |  |
| Peterborough | `peterborough.svg` | Peterborough Cathedral's west front of three great arches |  |
| Plymouth | `plymouth.svg` | Smeaton's Tower, the striped lighthouse on the Hoe |  |
| Portsmouth | `portsmouth.svg` | the Spinnaker Tower |  |
| Preston | `preston.svg` | Preston Bus Station, the Brutalist sweep of curved balconies |  |
| Reading | `reading.svg` | the Maiwand Lion in Forbury Gardens |  |
| Sheffield | `sheffield.svg` | Park Hill, the stepped deck-access flats above the station |  |
| Slough | `slough.svg` | William Herschel's great telescope; Herschel lived and worked in Slough |  |
| Southampton | `southampton.svg` | the Bargate, the medieval town gate |  |
| Southend | `southend.svg` | Southend Pier, the longest pleasure pier in the world, running out to sea |  |
| Stoke | `stoke.svg` | a bottle kiln from the Potteries |  |
| Sunderland | `sunderland.svg` | Penshaw Monument, the Greek temple on its hill |  |
| Swansea | `swansea.svg` | the Mumbles lighthouse on its islands at the end of Swansea Bay |  |
| Swindon | `swindon.svg` | the Magic Roundabout: five mini-roundabouts around one |  |
| Telford | `telford.svg` | the Iron Bridge over the Severn gorge |  |
| Wakefield | `wakefield.svg` | The Hepworth Wakefield, a cluster of angled blocks by the river |  |
| Warrington | `warrington.svg` | the Golden Gates at the Town Hall |  |
| Wigan | `wigan.svg` | Wigan Pier, the canalside warehouses, with a narrowboat |  |
| Worthing | `worthing.svg` | Worthing Pier and its Art Deco pavilion |  |
| York | `york.svg` | York Minster's west front |  |
| Newspeak House | `newspeak-house.svg` | Newspeak House's own logo, the hollowed-out book, redrawn in neon facets (Ed, 2026-12-04: adapting it is his call). The original is in `reference/`. | |
