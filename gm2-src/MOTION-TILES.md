# GM2: Tile-Loop Motion Spec (v1, 2026-11-30)

Source: a 12 s phone recording of Anna Boyarhinova's "Geometric Animation in Bauhaus" (Pinterest), measured from frames at 5 fps (±0.2 s).
**We adopt the motion grammar, not the artwork.** Tile motifs, layout and colour order are our own, built from `bauhaus/` primitives and the `HC`/`PAL` palette.
This extends `GAME-FEEL.md` (its `t.*` / `e.*` tokens) and the Bauhaus brief's "kinetic geometry: shapes slide, rotate and snap on the grid".

## 1. What the reference does (measured)

| Observation | Measured |
|---|---|
| Whole piece is one seamless loop | 8.0 s (the eye tile is a slit at 0.0 s and closes again at ~7.8 s) |
| Rhythm | **move, hold, move.** Moves take 0.4–0.9 s; holds take 0.6–1.2 s. Nothing drifts continuously |
| Easing | Strong mechanical in-out (slow start, snap through the middle, soft stop). Only the eye opening overshoots slightly |
| Simultaneity | About 4–5 of ~16 visible tiles are moving in any frame (≈ 25–30 %) |
| Motion stays in the tile | Shapes move inside their square, or cross exactly one tile edge as a wipe. Nothing travels farther |
| Palette | Red, yellow, charcoal, cream, plus blue as a rare accent (~1 tile in 6) |

## 2. Motion identity (three constants)

| Constant | Value | Source |
|---|---|---|
| Signature easing | `MECH = cubic-bezier(.7,0,.2,1)`, used for ≥ 80 % of moves | already in `r15/moments.js` and `home.js` |
| Accent easing | `e.pop = cubic-bezier(.2,1.4,.4,1)` (opening, landing) | already in `moments.js:192` |
| Durations | `t.snap` 400 ms · `t.turn` 700 ms · `t.sweep` 900 ms | new; the beat grid below |
| Beat | 400 ms grid. Every start and stop lands on a beat; the loop is 20 beats = 8000 ms | measured |

Personality: **Corporate-mechanical with one playful accent.** It has no bounce, apart from `e.pop` on openings.

## 3. Tile verbs (the vocabulary)

Each tile is a pure function `pose(t)` over the 8000 ms loop. A tile has one verb and 1–3 moves per loop; the rest of the loop is holding.

| Verb | What moves | Move | Easing | Hold | Rest pose (reduced motion) |
|---|---|---|---|---|---|
| **eclipse** | A mask disc slides across a disc: dark → cream dome → dark → blue bowl | 600 ms | MECH | 800–1200 ms | Half dome |
| **blink** | A vesica opens from a slit; 2–3 inner dots step once each while it is open | open 400 ms, close 300 ms | open `e.pop`, close ease-in `(.4,0,1,1)` | Open for most of the loop | Open |
| **turn** | A half-disc rotates 180° inside an open ring arc; the arc counter-rotates 90° starting 120 ms later | 700 ms | MECH | 1200 ms | Half-disc flat at the bottom |
| **snap** | A square, diamond or star steps 45° or 90° | 400 ms | MECH | 800 ms+ | 0° |
| **sweep** | A quarter- or half-circle wipes across one tile edge into the neighbour | 900 ms | MECH | Until its next turn | Fully in its own tile |
| **hop** | A small dot jumps to another of 4 anchor spots on a 12 % arc | 400 ms | MECH | 1–2 beats | Lower-left anchor |
| **swap** | A triangle pair trades colours by collapsing to scaleX 0 at the midpoint | 400 ms (200 + 200) | MECH | 1200 ms+ | Original colours |
| **rise** | Strips fill from bottom to top (the brief's "strips powering up") | 120 ms per strip, 50 ms stagger | MECH | Full | Full |

`rise` is the bridge to gameplay: the same verb drives city power-up in the Power phase.

## 4. Choreography

1. **Rule of 1/3:** at most ⌈n/3⌉ tiles are moving at any time; aim for ≈ 25 %. A scheduler gives each tile a phase offset `k × 400 ms` (k from a seeded shuffle) and checks the cap per beat.
2. **Neighbours rarely move together (soft):** at most 10 % of moving time may overlap with an edge neighbour (the demo grid gets ≈ 4 %). A `sweep` reserves both of its tiles. *Measured in the studio:* a hard rule with a 1-beat gap cannot be met in a dense 4×4 grid (the best found was 27 % overlap), and the reference itself breaks it. Only the ⅓ cap is hard.
3. **Seamless loop:** every tile returns to its t=0 pose at 8000 ms. Test this with `pose(0) ≡ pose(8000)` for every verb.
4. **Hero first:** on entrance, the grid builds in tile by tile (`t.stagger` 50 ms, diagonal from top-left, total ≤ 600 ms). Only then do loops start, one beat after the last tile lands.
5. **Content wins:** tiles under text or a button are frozen at their rest pose. Loops only run in the free tiles.

## 5. Where it goes (candidates, your call)

| Surface | Use | Why it fits |
|---|---|---|
| **Phase gate** | The gate's shape area becomes a 3×3 tile cluster that `snap`s and `turn`s while the gate is up | The brief says "gate: keep, animate the shape more" |
| **Round poster** | A tile band beside the giant round number | "Poster mode for big moments" |
| **Win poster** | The winner's colour fills the tiles one by one (`rise` and `eclipse` in the winner colour) | Gives the win a kinetic signature without falling shapes (the brief removed those) |
| **Screen transition** | A tile wipe: tiles `sweep` closed over 600 ms, then open on the new screen | Replaces cross-fades with the square language |
| **Turn order** ✅ | `swap`: each mark collapses to a line and opens as the player now in that place (400 ms, 50 ms stagger) | Approved and wired into r15 (`bauhaus/r15/screen.js`, `r15.css`), 2026-11-30 |
| **Resources** ✅ | `hop`: bought units hop into the plant on an arc; the red triangle price marker hops one step per unit; cost counts up on landing | Approved and wired into r15 (`bauhaus/r15/screen.js`, `r15.css`), 2026-11-30 |
| **Rival deciding** ✅ | `turn`: half-disc turns in its ring (700 ms move, 300 ms hold) instead of a spinner; outer arc runs down the bid window | Approved and wired into r15 (`bauhaus/r15/screen.js`, `r15.css`), 2026-11-30 |
| Power, phase gate, eye toggle, round/win posters | Shown in studio 04/05, **not approved yet** | Awaiting review |
| ~~Board / 3D map~~ | **Not used** | The board must stay calm, and the renderer idles when nothing moves (GAME-FEEL §2.6) |

## 6. Implementation rules (house patterns)

- **One rAF driver per surface** that samples `pose(t)` for every tile and writes SVG `transform` **attributes**. Safari does not allow CSS transforms on SVG children (HANDOVER design rules); `home.js` already uses this pattern with its `u(t)` + `requestAnimationFrame(loop)`.
- WAAPI (`el.animate`) is only for HTML wrappers: entrance and the transition wipe.
- Stop the loop when the surface unmounts or `document.hidden` is true. Cap it at 24 tiles; animate only transform and clip, with no filters.
- **Reduced motion** (`D.reduced`): render every tile at its rest pose once and never start the rAF ("Reduced shows every finished picture at once").
- Emit `cue:tiles.enter` and `cue:tiles.wipe` for the future sound layer. Nothing plays them (no sound for now).

## 7. Acceptance

- [ ] Studio page: each verb with Replay, plus a 4×4 demo grid, in light and dark (HANDOVER "Studio format")
- [ ] At most ⌈n/3⌉ tiles move per beat (asserted in the scheduler)
- [ ] `pose(0) ≡ pose(8000)` for every verb (self-check in the studio page)
- [ ] 60 fps on A-series with 24 tiles; the 3D renderer still idles
- [ ] Reduced motion shows rest poses only, with no rAF running
- [x] Your review, first pass: turn-order `swap`, resources `hop` (with price marker), rival-deciding `turn` (§5)
