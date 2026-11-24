# GM2 — Reference Teardown and Game-Feel Spec (v1, 2026-11-23)

**Status:** every timing below is *proposed from established practice and the references*, **not measured from footage**. ffmpeg, yt-dlp and Playwright aren't available yet (see `AUDIT.md`). Once captures exist, Phase 2 adds a "measured" column and updates the targets. Sound is out of scope, so every cue here is visual.

## Part 1 — Teardown: what makes Scythe and TM digital feel Tier 1

| Dimension | Scythe Digital | Terraforming Mars digital | What GM2 does |
|---|---|---|---|
| Camera | Painted board at a fixed tilt, zooming to the acting unit | 3D planet you orbit, with a focus zoom on tile placement | A diorama table with a player-owned camera and phase framings that are *suggested*, never forced (PRINCIPLES §6) |
| Component handling | Pieces glide and settle like board pieces [src]; the mat fills and empties | Tiles drop with dust; cubes fly to tracks | Figures arc into plant slots with weight; plants are 3D objects on your mat |
| HUD density | Heavy bottom bar, criticised [src] | Dense side panels, called clunky [src] | Edges only, ≤ 18 % of the short axis, one primary action |
| Turn flow | Clear active faction; AI turns watchable | Generations with a big phase banner | Phase titled in the world (camera plus a title card), with "Weiter" kept as the gate |
| Feedback timing | Calm, no flash effects [src] | Snappy placement, celebratory milestones | Quiet planning, then a staged payoff (§2.3) |
| Menus | Painted art, simple | Functional | Menus are a scene on the same table (Phase 7) |
| Tutorial | Adequate [src] | Weak | Teach by playing round 1 on the board (Root shows per-faction tutorials work [src]) |
| End game | Score reveal | Score track count-up | The winning network lights up, followed by a stats recap |

**The core insight:** neither game is Tier 1 because of HUD design. Both are criticised for it. They feel premium because of **component physicality and the world**. GM2's opportunity is to match the physicality while getting the HUD discipline right, which neither of them does.

## Part 2 — Game-feel spec

### 2.1 Timing tokens (motion tokens for `/tokens`)

| Token | Value | Use |
|---|---|---|
| `t.ack` | ≤ 16 ms (next frame) | Touch acknowledgement: press-scale 0.97, shadow change |
| `t.hover` | 90 ms | Pointer/Pencil hover highlight |
| `t.lift` | 140 ms (range 120–180) | Picking up a figure or card: rise 6–10 pt, shadow spreads |
| `t.settle` | 220 ms | Drop and settle with overshoot |
| `t.micro` | 180–260 ms | Chip, counter and toggle changes |
| `t.count` | 300–600 ms | Number roll (scales with the size of the delta, capped) |
| `t.stagger` | 50 ms per item (40–70), group ≤ 600 ms | Multiple figures, cities, coins |
| `t.travel` | 350–650 ms (by distance) | Figure or plant flights along an arc |
| `t.camera` | 800–1400 ms | Phase camera flights |
| `t.beat` | 0.8–2.5 s | Cinematic beats (auction win, city lights, income) |
| `t.phase` | ≤ 3.0 s total | A whole phase-transition sequence, skippable |

### 2.2 Easing curves

| Name | Curve | Use |
|---|---|---|
| `e.out` | cubic-bezier(.2,.8,.2,1) | Default UI entrance |
| `e.inout` | cubic-bezier(.65,0,.35,1) | Camera, panels |
| `e.lift` | cubic-bezier(.3,1.4,.5,1) | Lift with a slight overshoot |
| `e.heavy` | spring k=380 d=26 m=1.4 | Coal and uranium landing |
| `e.light` | spring k=260 d=18 m=0.6 | Bags, cards, coins |
| `e.anticip` | back-in 1.2 over 80 ms, then `e.out` | Wind-up before a flight |

### 2.3 Juice checklist per action (visual only)

| Action | Immediate (≤ 1 frame) | During | Payoff | Reduced motion |
|---|---|---|---|---|
| **Tap any control** | Press-scale and darken | — | — | Darken only |
| **Pick up a resource** | Figure lifts with a shadow; valid plant slots glow; invalid ones show a ✕ shape | Figure follows the finger with lag of about 40 ms (inertia) and tilts in the direction of motion | — | No tilt or lag |
| **Drop a resource on a plant** | The slot accepts with a ring | Figure lands with `e.heavy` and the slot fills | The live total cost ticks and the market price under it steps up | Snap in and update the numbers |
| **Invalid drop** | Figure turns red-tinted | Springs back to the market along its arc | A one-line reason chip ("Storage full") | Fade back and show the chip |
| **Open an auction** | The card lifts out of the market | Card flies to stage centre, turns, and the 3D plant grows from it | Plant silhouette against the horizon | Cross-fade to the staged plant |
| **Raise a bid** | The chip stack gets pushed forward | The bid number rolls up; other bidders' seats react (lean, glow) | — | Number change only |
| **Win an auction** | — | Plant hovers, then flies to the winner's mat (`t.travel`) | Mat slot clicks shut and money leaves as counted coins | Fade into the mat |
| **Trace a build route** | The first city pulses | The path draws under the finger with a live cost tag; reachable cities glow | — | Same, without the glow pulse |
| **Commit a build** | The commit button presses | Pylons grow along the route with a 50 ms stagger, and the skyline rises a stage | Coins fly out of your pile and the city slot emblem stamps in | Instant line, emblem fade |
| **Fire plants** | Each plant you select lights up | Plants consume figures (smoke, steam, turbines spin), and power flows along the network | Cities light up district by district, and income lands as counted coins | Cities switch on in one fade, numbers count |
| **Resupply** | — | A truck, train or tanker arrives at the market and figures unload with a stagger | Prices settle into their new slots | Figures fade in |
| **Step 2 / Step 3** | — | Time of day shifts and new city slots open with a light sweep | Title card | A title card only |

Every sequence emits a named cue (`cue:auction.win`, `cue:city.lightup`, `cue:income.land` …) for the future sound layer. Nothing listens to those cues yet.

### 2.4 Camera rules
1. Phase framings: auction → plant market close-up with the horizon behind; resources → the market bench beside your mat; build → the map at regional zoom on your network; bureaucracy → a pulled-back map so the whole network can light up.
2. If the player has moved the camera during the current phase, the director **doesn't fly**. It shows an edge arrow ("Market ↗") instead.
3. Any touch during a flight cancels it and keeps the current position.
4. AI turns: the camera frames the AI's action only if it's off-screen and the player hasn't touched the camera for 4 s.

### 2.5 Responsiveness rules
- Input is processed outside the render loop. A tap during a cinematic either queues (if it's a game action) or fast-forwards the sequence (if it's on the world).
- No HUD control is disabled by animation. If the action is illegal it shows why; if it's legal it works.
- Latency budget: synthetic touch to first changed pixel ≤ 16.7 ms on M-series and ≤ 33 ms on A-series. Both are measured in Phase 5.

### 2.6 Quality tiers (targets)
| Tier | Device | Features |
|---|---|---|
| High | M-series | Outline pass, soft shadows, bloom, ambient traffic, weather |
| Medium | A15+ (mini 6, recent base iPad) | Blob shadows, no outline, reduced ambient |
| Low | Older A-series | No post-processing, a static sky, minimal ambient |

The renderer idles (no new frames) whenever nothing moves.
