# GM2 — Phase 2 Gate: Concepts (2026-11-23)

**Review it here:** run `python3 -m http.server 8779` (or the test server) inside `gm2-src/`, then open `http://localhost:8779/studio.html`. Everything in this report is live on that page.

## 1. What was done
- **Tools:** installed Playwright + WebKit, ffmpeg, yt-dlp, fontTools and Pillow in `~/.gm2-venv`. Vendored Barlow Condensed 600/700 (OFL).
- **Data:** the Germany map was extracted from `gridmaster2.html` by running its own `loadMap` in WebKit (42 cities, 75 links, plants, runtime price ladders) → `studio/data-de.js`.
- **One seeded 4-player mid-game state** (`studio/state.js`) is reused everywhere: round 5, Step 2, resource phase, you (Kohle & Stahl) to buy after Atomix. There are also 2–6-player variants and stress variants (long names, 9999 €).
- **Rendering:** a dependency-free WebGL2 renderer (`studio/gl.js`, about 350 lines). It has instancing, PCF soft shadows, a matte wrap-diffuse material, procedural patchwork terrain and planning-paper shaders, player-coloured emission, and it renders only when something changes.
- **Procedural world kit** (`studio/geo.js`, `studio/world.js`):
  - a coastline slab on a planning table, and forests;
  - city plinths with three slot sockets, and Townscaper-style skylines with four growth stages;
  - pylons, cables and ground strips;
  - plant models for coal, oil, garbage, uranium, hybrid, eco and fusion;
  - resource figures, an auction stage, and a player-owned orbit camera with soft limits.
- **Three art directions × two variants** (`studio/looks.js`): A Painted Diorama (day / dusk), B Plan Table maquette (paper / blueprint), C Industrial Night Grid (blue hour / night).
- **Three layout concepts** (`studio/concepts.js` + `.css`): **1 Station camera**, **2 Board + edge drawers**, **3 Control desk**. Each works in landscape and portrait, on all five iPads, with 2–6 players.
- **Interaction prototypes for every phase** (`studio/game.js`), all on the same HUD components (`studio/hud.js`):
  - **Resources:** drag with spring inertia and tilt, tap to auto-place, hold to scoop, return a unit by tapping it, a live price ladder showing what you can afford and store, reasons on refusal, a needs card, and buy with a coin flight.
  - **Auction:** the plant rises on the 3D stage, the camera flies there, you push the chip stack to raise, rivals respond at a readable pace, and the winner gets a flight to their mat. A fourth plant triggers the scrap prompt.
  - **Build:** cost tags float over every reachable city (decluttered), with finger or Pencil tracing from your network. The plan list shows the breakdown; pylons grow along the route and the skyline rises.
  - **Power:** tap plants to fire. The world shifts to dusk, power flows city to city, the lights come on, and income lands as counted coins.
  - **Rivals:** tap a rival chip for their plants, storage and network without leaving the board.
- **Animation director** (`studio/director.js`): 1×, 2×, instant and ¼× slow-mo; reduced motion; skip; named cue points (`gm2:cue` events such as `auction.win`, `city.lightup`, `income.land`) that nothing listens to.
- **Studio page** (`studio.html`): concept comparison, art directions, feel prototype, rendering proposal, and a palette and contrast check. It has device and orientation presets, player counts, stress states, tiers, speed, a perf overlay, and replay buttons for every sequence.
- **References:** the Phase 2 refresh is in `references/REFERENCES.md` (Everdell, Cities: Skylines II info views, measured three.js sizes).

## 2. Evidence
| Check | Result | Where |
|---|---|---|
| Overlap test (WebKit, touch on): 5 iPads × 2 orientations × 3 concepts × 4 phases × {4 players, 6 players + long names + 9999 €}, each phase also mid-interaction (plant opened, 3 cities planned, basket filled) | **420 cases, 0 failing** (the first run found 210; all fixed) | `tests/gm2_overlap.py`, `tests/out/overlap-report.json` |
| Latency: synthetic touch → first visual change, 29 elements across all phases | **0 flagged.** Worst synchronous handler 3–4 ms; every element shows a press state in the same frame. The first run flagged rival chips and cost tags, which had no touch-down feedback; fixed. | `tests/gm2_latency.py`, `tests/out/latency-report.json` |
| Frame time, heaviest sequence (powering), headless WebKit on this Mac at DPR 2 | high: p50 17 ms / p95 18 ms (1 frame > 20 ms in 148); medium and low: p95 19 ms, 0 frames > 20 ms. Render CPU 1–3 ms, 54 draw calls, 33–67k triangles | `tests/gm2_perf.py`, `tests/out/perf-report.json` |
| Contrast | All text pairs pass AA after two fixes made from the measurements: ink on orange (4.95:1) instead of white (3.06:1), and `--ink-3` darkened from 3.3:1 to 5.5:1 | Studio → Palette & type |
| Screenshots (own renders) | 24 images, every iPad × orientation for the desk, all concepts in both orientations, plus phase states, stress state and looks | `studio/shots/` |

**What I saw in the screenshots myself:**
- **Desk:** the world reads as a miniature. The console shows money, plants with storage slots, the full exchange ladder (next unit outlined, affordable units shaded, unaffordable hatched) and the needs card together.
- **Drag sequence:** valid plants glow, the hovered card lifts, the dropped unit is marked pending, the money preview reads 47 → 43 € with a −4 € chip, and the next price moves along.
- **6-player stress state:** compact chips, long names truncated with an ellipsis, 9999 € fits.

**Honest weaknesses:**
- The **dusk shift reads muddy** (pink-brown) rather than beautiful.
- **Pylons** still read slightly fence-like at full-map zoom.
- **Lit cities** are hard to see at desk zoom.
- **Station's Exchange framing** looks at an arbitrary patch of the map.
- **A-dusk and C-night** are too dark for play.

All of these are Phase 4 craft work. This is concept fidelity, not final quality.

## 3. Where I departed from earlier decisions, and why
- **The desk console uses ~36 % of landscape height**, against the PRINCIPLES.md §1.1 limit of ≤ 18 %. The defining-screen test (afford, price, destination and turn in one still frame) needs the market, mat and commit visible together. The world keeps 534 pt in landscape. **Proposal:** the desk collapses to a ~170 pt strip in Build and Power, where the map matters more. That needs your OK, because it changes a principle.
- **"Grid Plan" lives on as an info view** (cost tags now, plan ribbons later), not as the main look.
- **No three.js for the prototypes.** They use raw WebGL2, which keeps the "no library before approval" rule and doubles as evidence for the rendering proposal.

## 4. Decisions needed from you (my recommendation first)
1. **Layout: 3 · Control desk**, plus Station's camera flights for payoffs (auction stage, powering) and Drawers' rival pop-over. *Why:* it's the only concept that passes the two-second test without navigation. Everdell's reviews show what happens when a beautiful board pushes the decision UI aside. Station forces comparison from memory, and Drawers covers the board and hides the market by default.
2. **Desk height:** accept the departure from the ≤ 18 % rule, with phase-collapsing in Build and Power (above).
3. **Art direction: A · Painted Diorama** as the base, B's plan ribbons as the Grid Plan info view, and C's player-coloured network glow for dusk and powering moments. *Why:* A is the only direction that is warm and legible at play zoom. B is precise but cold as a main look. C is dramatic but you can't read land and regions.
4. **Rendering: stay on raw WebGL2** (17 KB gzip today, against three.js r180 WebGL at 179 KB or WebGPU at 260 KB measured). Add our own outline and bloom passes (~150 lines each) in Phase 4; revisit WebGPU after iPadOS 26 adoption. *Why:* full control of the matte material is what avoids the "plastic" look; WebGPU is iPadOS 26-only, and current three.js WebGPU is reported slower on many-mesh scenes.
5. **Reference footage:** YouTube blocks yt-dlp here. Could you screen-record about 2 minutes each of Scythe, TM and Wingspan on your iPad and drop them in `gm2-src/references/_private/video/` (git-ignored)? Then the game-feel timings get measured instead of proposed.
6. **Commit:** nothing is committed yet (Phase 1 docs and Phase 2 studio, about 3.5 MB of JPEG evidence). Should I commit to a branch `gm2-phase2-concepts`?

## 5. Not done or not verified in Phase 2
- **Rules are prototype-level** (state helpers, a scripted rival AI, no Step 3, no market refill). Phase 3 builds the real engine.
- **Pass-and-play** handover screen and **Apple Pencil hover** are not prototyped. Keyboard covers the market rows (Enter, Backspace), bid stack (arrow keys) and buttons only.
- **Split View / Stage Manager** minimum-size state is not built.
- **Everything ran in desktop WebKit with touch emulation.** Feel, thermals and real touch latency need the iPad.

## 6. On-device checklist (iPad, Safari, Add to Home Screen not needed for the studio)
1. Open `studio.html#feel` and drag coal onto plant 8. Does the lift feel immediate? Does the landing have weight, or does it feel floaty?
2. Hold on the coal row. Does scooping feel controllable, or too fast?
3. Switch Phase to Auction, tap plant 28, then push the chip stack up. Is the step size (18 pt per +1 €) comfortable with a thumb?
4. In Build, drag from Dortmund to Kassel. Is it clear the route snaps to cities? Do the tags stay readable while panning?
5. Pinch, twist and pan the map with two hands. Does anything fight you?
6. Turn on Perf overlay during "Power up". Is it smooth on your iPad? Note the model.
7. Rotate to portrait. Does the desk still let you see what you can afford?

## 7. Phase 3 plan (Engine)
- Port the rules engine from the original **v293** FSM (and its `tests/rules.py` cases) into a pure, DOM-free ES module. It gets a seeded RNG, serialisable state and a typed event stream (`PlantAuctioned`, `BidPlaced`, `ResourcesBought`, `CityConnected`, `PlantFired`, `IncomePaid`, `StepChanged`, …).
- Build a strict state machine for setup → phases 1–5 → Steps 1–3 → game end, where illegal actions are impossible by construction.
- Write unit tests for every rule area in masterprompt §6, including the edge cases (nobody buys a plant, resource shortage, a Step 3 card mid-phase, simultaneous end thresholds, tie-breaks).
- Bring the weighted-score AI across at 2–3 difficulties on the engine API, then run **≥ 200 AI-only simulated games** with zero errors.
- Report: tests, simulation statistics (game length, win rates by seat and difficulty), and the gaps found against v293.

---

## Addendum: review round 1 (your feedback on the studio)
| Your feedback | What changed | Evidence |
|---|---|---|
| Bidding must be more exciting | A bidding **arena**: rival seats with a "thinking" ring; chips in the bidder's colour fly into a central **pot**; the price ticker punches up; an **OUTBID** stamp and a shake when you lose the lead; folding rivals grey out with a PASS stamp; a **heat bar** shows how far the bid has climbed above face value and where it starts eating your fuel and build money; a **"Going once… twice… SOLD"** finish, then the card flies to the winner. Quick-raise buttons +1/+2/+5 sit next to the chip push. | `shots/auction-bidding-sequence.jpg` |
| The plant shouldn't be attached to the map | The map stage is removed. The auctioned plant now appears in a **spotlight**: the map dims, the card lifts and flips into it, and the plant grows on its own **turntable** (a separate small 3D view) next to a spec sheet. | `shots/desk-auction-open.jpg` |
| Plant cards should be easy to digest | Cards now read as **fuel in → cities out**: one fuel figure per unit burned, one lamp per city you can count. In the spotlight the spec sheet stages in: fuel figures drop in, lamps light one by one, then storage, fuel cost now (with what's left in the market), and **"for you"** (+2 cities vs scrapping plant 8). | all shots |
| Better overview of rivals' plants and resources | **Rival chips** show each plant as a mini tile with fuel-readiness dots and "cities ready / owned". **Tap any chip** to open the **rivals board**: cash (= max bid), cities powered now against capacity, plants with storage, the fuel each still needs, their last action, with their networks lit on the map. The **exchange** rows show how much of each fuel rivals still need ("rivals 1", with emblems). | `shots/rivals-board.jpg` |
| The build phase feels distant and not strategic | A **power-capacity** bar ("3 more cities pay income"); **"Your best moves"**, ranked, each with its reasons (*Cheapest*, *Last slot · Atomix 8 € away*, *Gateway · 5 cheap neighbours*, *Beyond your power capacity*), cost split into line + slot, and income gain per round; tap once to preview the route on the map, twice to add it. The camera frames your network and the frontier; only ranked candidates get price tags, and "all options" is one tap away. | `shots/build-strategic-options.jpg` |
| Powering should be longer and more rewarding, maybe a camera pan | A 5–6 s **cinematic**: plants burn their fuel; blue hour falls; the camera dives to your first city, then follows a **current orb** along each cable, lighting it in your colour; each city **bursts** on (expanding ring, rising light beam, windows, then a warm light pool); a counter ticks "n / N cities powered"; the camera **pulls back over your whole grid** while a glow wave runs through every cable; then income lands as counted coins. Tap to skip; reduced motion cross-fades. | `shots/power-flyover-sequence.jpg` |

**Bugs fixed along the way:** money could go negative. The resource buy didn't re-price at commit time after rivals moved the market, and a double tap ran the rivals' turns twice; both are guarded now. A fourth plant could be kept: scrapping is now enforced before anything else can be committed.

**Re-verified:** overlap test 420 cases, 0 failing (one regression round from the taller rival chips and a spotlight left open across phases, fixed); latency 32 probes, 0 flagged.

**Still open:** the powering finale would gain a lot from bloom (Phase 6). The heat-bar wording needs a playtest. In the build ranking, each reason's weight is my proposal and needs your strategy input.

## Addendum: review round 2
| Your feedback | What changed |
|---|---|
| The desk has a lot of unused space; it doesn't feel like a control desk | The console is now **three recessed instrument bays** at full desk height, with engraved labels that change per phase (*Your plants · cash / Plant market / Bid*, *… / Resource exchange / Buy*, *… / Build options / Build*, *Fire plants / Payday / Power*). The cash bay is an instrument: a large cash readout plus **Cap / Cities / Ready** gauges (Ready turns red when you can't fuel all your cities), with full-size plant cards that stretch to fill. In Auction the market fills its bay, and the action bay is never idle: before you pick a plant it shows **your limit** (cash, what to keep for fuel and one city, a safe maximum bid, the plant you'd scrap). Build shows the plan with cash and cities after. Power shows the fuel each plant burns and an **income curve** (0 → 10 cities, "one city more = +10 €"). |
| Resource icons are tiny and not tangible; make the market a trading desk or stock exchange | Resource figures are now **rendered from the same 3D models as the world** (coal lump, ribbed barrel, tied bag, banded cask) into sprites used everywhere: market, plant cards, drag ghost, rivals board. The market is an **exchange board**: a dark slate trading panel with a **ticker row** per commodity (big 3D token, name, **▲/▼ change since your last move**: uranium ▲ 4 after Atomix bought) and a **physical rack**: piles of figures sitting in price bins on a shelf, with cream price plates, the next unit ringed in orange, and its plate orange. The right column shows the next price large, your room and buying power, and the rivals' demand. |

**Re-verified:** overlap 420 cases, 0 failing; latency 32 probes, 0 flagged; drag-to-plant works on the new rack.
Screenshots: `studio/shots/desk-console-all-phases.jpg`, `studio/shots/exchange-board.jpg`.

## Addendum: review round 3
| Your feedback | What changed |
|---|---|
| It's unclear who does what when rivals buy; keep my plants always visible and show the opponents' setups above | **Opponent rail** across the top of the desk: one mat per rival (emblem, cash, cities fuel-ready / owned, every plant with its real storage slots, last action). Your own mat stays fixed in the console. When a rival buys, their mat lights up ("buying…"), each unit flies from the exchange rack into the empty slot of the plant it's for, the price on the board moves, and a −€ chip drops from their cash. The separate "since your last move" card is gone; history lives on each mat. |
| Building should be slower and more satisfying | The camera flies over the route. The **right-of-way draws** along the ground, **pylons drop in one by one** (heavy landing, dust ring), and **cables string** tower to tower. Then the camera pushes in on the city, the slot stamps, the **city rises building by building** (outskirts first, the tall centre last), the windows flash on, and "−15 € · +1 city" lifts off. About 4 s per city; a tap skips. |
| The plant overview is boring and wastes space | Cards fill the bay. Each has a colour **type key** (flat keycap with the plant glyph), the countable fuel-in / cities-out rows, the storage slots, and a **status strip** ("needs 2 coal" / "✓ ready · powers 3"). Market cards say what you can bid. |
| No fake 3D on a 2D surface; keep the expensive Teenage Engineering language | The rendered sprites and miniatures are **removed from the HUD**. New rule: **depth only in the 3D world; the HUD is flat, crisp and geometric.** Resources are flat glyphs with one strong colour each (graphite coal facet, navy banded barrel, ochre tied bag, lime cask with ink band). The exchange board is a flat black display with keycap columns per price, mono price plates, and the next unit lit orange; there are no shelves, light pools or drop shadows. The drag ghost is a flat keycap, and tactility comes from motion (lift, scale, landing). The auction turntable stays: it's a real 3D view in its own window, not a painted sprite. |

**Re-verified:** overlap 420 cases, 0 failing (the taller mats and the rail caused 60 regressions; all fixed); latency 29 probes, 0 flagged.
Screenshots: `studio/shots/desk-flat-te-console.jpg`, `opponent-rail-rival-buying.jpg`, `build-construction-sequence.jpg`.
