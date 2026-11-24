# GM2 — Phase 4 Gate: World (2026-11-23)

**Review it here:** `studio.html#world` (free camera: drag to pan, pinch or ctrl-wheel to zoom, right-drag or two-finger twist to rotate). The studio toolbar has the device, orientation, look (Painted Diorama day or dusk, and the others), quality tier, and a perf overlay.

## 1. What was done
- **References refreshed:** bloom on mobile GPUs, screen-space outlines, stylised coast water. See `references/REFERENCES.md` → *Phase 4 refresh*.
- **Our own post-processing (raw WebGL2, High tier only):**
  - the scene renders multisampled offscreen, and depth is kept;
  - a soft **depth-edge outline** in each look's ink colour, so the miniatures read as printed and illustrated rather than cartoon;
  - **quarter-resolution bloom** (bright pass plus separable blur), strong at dusk for lit windows and glowing cables, almost invisible by day;
  - a gentle vignette;
  - one composite pass, as the mobile-GPU references advise.
- **Quality tiers:**

  | Tier | Post-processing | Shadows | Trees | Resolution cap |
  |---|---|---|---|---|
  | High | yes | 2048 | 1400 | 2× |
  | Medium | none | 1024 | 700 | 2× |
  | Low | none | off | 250 | 1.5× |
- **Terrain dressing:**
  - **Rivers** (Rhine, Elbe, Danube, Weser, Main), drawn from real coordinates through the same projection as the cities, widening downstream and kept clear of trees.
  - The **North Sea and Baltic** as a water plate below the land, with lighter shallows towards the coast and static ripple lines; there's no animated water, so the renderer still idles.
  - **Hills:** Black Forest, Swabian Jura, the Alps foothills with snow caps, the Harz, the Thuringian Forest and the Erzgebirge.
  - **Regional architecture** in the Painted Diorama: brick north, grey east, brick and half-timber west and centre, white walls with red roofs in the south. Each city still grows through its four stages.
- **Plant yards:** every company's plants stand as miniatures on a pad beside its home city, edged in the company colour (Kohle & Stahl's brick coal halls by the Ruhr, Atomix's cooling towers by Hannover). They update when plants change hands.
- **Vehicles (models, placed statically):** two tankers at sea, a locomotive with coal wagons on rails in the Ruhr, and trucks at Leipzig. They move in Phase 6.
- **Pylon detail by distance:** zoomed out, each network becomes a clean, wider coloured ribbon; zoomed in you see the pylons and cables. This fixes the "fences at full zoom" note from Phase 2.
- **Fog starts relative to the camera**, so far framings, like portrait, stay crisp.
- **Engine:** the 2-player game now allows 4 plants (the recommendation from the Phase 3 gate), with a new test.

## 2. Evidence
| Check | Result | Where |
|---|---|---|
| World screenshots, every iPad × orientation (10), plus dusk | captured and reviewed (portrait framing fixed twice: cropped, then hazy) | `studio/shots/world/` |
| Frame time while orbiting the camera, headless WebKit at 2× resolution | High (with post-processing) p50 17 / p95 18 ms · Medium p95 20 · Low p95 18; 68 draw calls, 44–77k triangles | `tests/out/world-perf.json` |
| HUD overlap after the world changes | 420 cases, 0 failing | `tests/gm2_overlap.py` |
| Engine tests | 31 / 31 | `engine/engine.test.mjs` |

**What I saw myself:**
- **By day:** the map reads as a painted miniature. Rivers lead the eye, the north coast has sea and ships, the southern hills give relief, and roofs change colour by region.
- **At dusk:** a real blue hour, with networks glowing in company colours and bloom on lit cities.

**Still weak:**
- The hills are a little bulbous and pale.
- The plant-yard pads are hard to see at full-map zoom.
- The sea ends in a straight line on the table, like a tray edge.

These are Phase 8 polish items unless you want them earlier.

## 3. Departures
- **No height-field terrain.** The board stays a flat printed slab with hill props on top. A displaced terrain would fight the Grid Plan readability (cost tags, routes) and costs triangles on A-series iPads.
- **The sea is a stylised plate**, not a real coastline beyond the border. Neighbouring countries aren't modelled, so the board stays a planning table.

## 4. Decisions needed from you
1. **Plant yards on the map:** keep them? *My recommendation is yes.* They give each company a physical home and are where the Phase 6 firing animation (smoke, steam, turbines) will happen.
2. **Outline strength:** the ink line is currently soft (45 %). *My recommendation is to keep it.* A stronger line looks more illustrated but busier.
3. **Commit:** Phases 1–4 are still uncommitted. *My recommendation:* the branch `gm2-rethink`, one commit per phase.

## 5. On-device checklist (iPad)
1. Open `studio.html#world` and set **Tier: High**. Is panning and pinching smooth? Turn on Perf overlay and note the model and the CPU ms.
2. Set **Tier: Medium** on an A-series iPad (mini or base). Is it smooth?
3. Zoom from full map to one city. Do pylons appear at the right moment, or does the switch feel abrupt?
4. Set **Look: Painted Diorama · Dusk**. Is the bloom pleasant or too strong on your screen?
5. After 5 minutes on High, does the iPad get noticeably warm? (The renderer should idle when nothing moves.)

## 6. Phase 5 plan (Interaction and HUD)
- Wire the **engine** into the Control desk. The studio's prototype logic goes; every action goes through `validate`/`apply`, and the UI plays back the event stream.
- Build a **full playable game against the AI** (2–6 players), with turn handover for pass-and-play.
- Finish the gestures: two-finger shortcuts, Pencil hover, keyboard shortcuts, and undo before commit everywhere.
- Re-run the overlap and latency reports on the real game flow, and build the Split View / minimum-size state.

---

## Addendum: your world review (10 questions)
| # | Your answer | Change |
|---|---|---|
| 1 | Nice but generic | Identity comes from changes 2, 3 and 6 together, plus deeper shadows |
| 2 | Too pale | A richer day palette: deeper greens and warm ochre in the field patchwork, darker trees, lower ambient light and stronger key light, deeper shadows (`shadowK`) |
| 3 | Flatter, defined hills | A new **faceted hill** (7-sided, flat-shaded crisp facets, low height); snow caps only in the Alps foothills |
| 4 | Rivers right | Unchanged |
| 5 | Disregard the sea | Sea plate and ships removed; the board is the land only, on every map |
| 6 | More regional | **Regional landmarks** in play cities: Köln twin spires, Berlin TV tower, Ruhr brick chimneys (Duisburg, Essen, Dortmund), north and west brick churches with copper spires, Bavarian onion domes (München and the south-east), white churches with dark spires in the south-west, long slab blocks in the east, half-timbered façades in the centre. All are generic original shapes, not replicas of real buildings. |
| 7 | Seamless grid-to-city; unsure about the double ribbon; likes the masts | Ground strip removed. **Masts at every zoom.** Each line **drops from its last mast straight into the company's socket** in the city, so there's no gap between grid and town. Zoomed out, cables get thicker instead of being swapped for a ribbon. Construction strings the drop into the new city too. |
| 8 | Plant yards as a close-up detail | Yards show only when zoomed in (closer than 12.5 units) |
| 9 | Vehicles only when moving | Models kept but not placed; Phase 6 puts them on the board when they animate |
| 10 | Bloom and outline right | Unchanged |

**Re-verified:** World screenshots at all 10 iPad framings re-captured (`studio/shots/world/`). Frame time p95 is 17–19 ms on all tiers; there was one 85 ms spike on High during the camera sweep, which I'll watch on device. The construction sequence works with the new cable drops.
