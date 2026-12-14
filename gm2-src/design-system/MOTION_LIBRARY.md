# Motion Library

Patterns (`P-M##`) distilled from the references. Tokens are not redefined here: timing and easing tokens live in `GAME-FEEL.md` §2.1–2.2 (`t.*`, `e.*`) and the beat grid in `MOTION-TILES.md` §2 (`MECH`, `e.pop`, 400 ms beat). Durations marked *measured* come from frames; the rest are proposals.

## Pattern table
| ID | Pattern | Choreography | Timing | Easing | Refs | Status | Where it lives |
|---|---|---|---|---|---|---|---|
| P-M01 | **Light travels, then matter responds** | Emissive packet runs the route → arrives → target lights or materialises | packet ~0.5 s per link; materialise ~0.3 s (*measured* REF-004) | ease-out, no bounce | REF-004, REF-006, REF-202, REF-209 | impl (routes, Power) | `placement.js`, `r15/moments.js` |
| P-M02 | **Line → outline → solid** | Stroke draws → closes into an outline/footprint → body extrudes from it | rim ~0.4 s, extrude ~0.4–0.5 s (*measured* REF-003) | MECH | REF-003, REF-004, REF-007 | impl (opening outline and body, `draft15.js`, DEC-134); part (socket ring) | proposed for map appear, plant build |
| P-M03 | **Rise from the socket, soft overshoot, cap lands last** | Body rises straight up as glowing block → takes on colour → lands with a soft overshoot; an identity part settles ~0.2 s later | body ~0.6–1.2 s; cap +0.2 s; next piece +0.3 s (*measured* REF-005) | `e.heavy` spring; `e.pop` at most once | REF-005, REF-002 | part (Magnetic Lock; cap-last not built) | `placement.js` Magnetic Lock |
| P-M04 | **Contact ripple and recess** | On landing, concentric rings ripple outward and fray; the socket stays visibly recessed | ripple ~0.3 s | decelerating | REF-011 | impl | `placement.js` ripple rings |
| P-M05 | **Contract, strike, release** | Rings contract onto a point → beam falls → rings expand and fade | ~1.9 s loop (REF-006) | in-out | REF-006 | part (beam only) | `r15/moments.js` `beamK` (900 ms) |
| P-M06 | **Hero carries over** | One element stays fixed while the next screen assembles around it; no cross-fade | hold, then a short weighted move | MECH | REF-007 | impl (opening map → New game door, `draft15.js`) | candidates: round square across gates, setup steps |
| P-M07 | **Tile verbs** (eclipse, blink, turn, snap, sweep, hop, swap, rise) | Move-hold-move on a beat grid; ≤ ⅓ tiles moving | 400 / 700 / 900 ms; 8 s loop (*measured* REF-009) | MECH, `e.pop` for openings | REF-009, REF-015 | part (swap, hop, turn) | `r15/screen.js`, `r15.css` |
| P-M08 | **Activation burst** | Dot → square turns 45° → inversion → chevrons push out → rest | snaps 150–250 ms; whole 0.6–0.8 s | MECH | REF-010, REF-208 | exp | candidates: plant fires, commit, your turn |
| P-M09 | **Assemble from the counted things** | Items fly from where they came from and build the figure or bar | ~1.3 s with staggered arrivals; scatter ~0.5 s | ease-out | REF-012, REF-202 | exp | candidate: win stats |
| P-M10 | **Quantised scan** | Cells switch on column by column and change size in grid steps only | ~0.7 s scan | steps | REF-013 | exp (ask first) | — |
| P-M11 | **Dive and iris** | Fast dive into one element, slow drift inside, iris opens onto the next scene | whoosh 0.2–0.3 s | in-out | REF-008, REF-013 | exp | candidate: menu → table |
| P-M12 | **Overlapping build stagger** | Each item starts before the previous one finishes | 0.3–0.4 s offsets (*measured* REF-003); group ≤ `t.phase` | — | REF-003, REF-103 | part (build-out, power-up) | `r15` start and win sequences |
| P-M13 | **Shadow follows height** | Shadow widens, softens and lightens with height; crisp on contact | tied to position | — | REF-005 | impl | placement board |
| P-M14 | **Network pull-back** | Camera retreats until the whole network reads as one shape around one node | ~1.5–2.5 s | `e.inout` | REF-202 | exp | candidate: end-game camera |
| P-M16 | **Expand the same element** | The tapped object itself grows into its detail view and shrinks back into its slot; no new panel appears | 350–650 ms (`t.travel`) | `e.inout` | REF-024 #2, REF-017 #1–2 | part (DEC-027): Market and Menu panels open out of their keys (`open()`/`close()`, 320/180 ms); the chosen plant's number grows out of its card into the bid panel (`grow()`, 320 ms) | still open: rival mark → rival card, round poster → desk slot |
| P-M17 | **Mask reveal, not fade** | Content enters behind a moving edge: letters slide up inside their line, a quarter-circle or square wipes the screen | 400–600 ms; letters staggered 30–50 ms | MECH | REF-017 #6, REF-018 #6 #12, REF-022 #19, REF-024 #5 | part (DEC-027): panel reveals are clip-path masks | still open: wordmark, win name, phase wipe (with REF-014 shapes) |
| P-M18 | **Count-up and split-flap** | Numbers roll or flap to their value; size of the change sets the duration | `t.count` 300–600 ms | ease-out | REF-018 #4, REF-022 #9, REF-020, REF-019 (per-digit odometer, studio `#count`) | part (round-1 order flaps; resource cost counts up; your cash counts, DEC-027) | `r15/moments.js`, `r15.css`, `count()` in `bauhaus/r15/feel15.js` |
| P-M19 | **Icon swap by crossfade + scale** | Old icon shrinks and fades as the new one grows in; no hard swap | 150–200 ms | ease-out | REF-024 #3, REF-023 #7 | part (DEC-027): commit-key label rises into place on change; menu bars fold into a cross | still open: toggles, eye toggle, phase icons. Blur left out on iPad (cost) |
| P-M20 | **Frequency damping** | The more often an action happens, the less it animates: first-time and payoff moments get the full sequence, repeated ones a short form | full → short after the first time in a game | — | REF-024 #10, REF-113 | part (DEC-027): the confirm outline halves after its third use per move type; rival bids fly and sale banners hold at 60 % after the third (`dampMs()`) | still open: other rival turns, fuel hops |
| P-M21 | **FLIP reorder** | Items glide from their old position to their new one when a list or row reorders | 300–400 ms, stagger 40 ms | MECH | REF-022 #16 | impl (already in r15: market cards travel to their new places after a sale, the row closes up after a plant is given up, `screen.js`) | turn-order reshuffle uses the fold `swap` verb instead (MOTION-TILES) |
| P-M22 | **Stack landing** | Each card lands on top of the last with a small settle | 220 ms each (`t.settle`) | `e.light` | REF-022 #4, REF-018 #2 | exp | plant market deal, discarded-plant pile |
| P-M23 | **Light handed over** | One light goes out as the next comes on; the sum stays constant | 400 ms crossfade | `e.io` | REF-032 L03, L27 | exp | turn hand-over, Power propagation (Luce LS19, LS26) |
| P-M24 | **Pointer prints its scale** | Marks appear exactly as the pointer reaches them (delay = inverse easing) | 1.3–1.5 s | `e.io` | REF-032 L05 | exp | fuel price ladder on Resources open (LS12) |
| P-M25 | **Face rises in the housing** | New content rises from inside a fixed, clipped frame | 320 ms in / 220 ms out | `e.out` / `e.in` | REF-032 L17 | exp | plant card detail (LS08) |
| P-M26 | **Hands survive the change** | The same pointer turns to its new meaning while markings crossfade beneath | 600 ms hand, 200 ms marks | `e.io` | REF-032 L18 | exp | round/phase dial (LS25) |
| P-M27 | **Accelerating payoff** | Payout counts ease-in and stops hard; ordinary updates decelerate | ~1.4 s | t² | REF-032 L24, L26 | exp | income payout, plant capacity (LS11, LS20) |
| P-M28 | **Housing taken over** | A shared instrument changes ground and label for the active mode, then returns | 300 ms ground + count | `e.io` | REF-032 L22 | impl | the cash plate counts the income in Power (DEC-113, `screen.js` powerSeq) |
| P-M29 | **Phase glyph morph** | One glyph tracks the round: circle (Auction) → square (Resources) → triangle (Build) → diamond (Power); matched 24-point clip-path polygons, no morph library | ~0.5 s per change | MECH (quarter turn in Mechanical) | REF-018 #8, REF-014, REF-019 (anime morphTo, rebuilt) | exp | studio `#morph`, phase track in all in-game screens |
| P-M30 | **Iris from the first city** | Endgame: the table is dark; a circle opens from the winner's first city, the network lights ring by ring, then the name rises | ~1.6 s iris | in-out | REF-017 #7 (title only), DEC-010 | rejected as the ending (DEC-124) | studio `#h-circle`, `#s-end`; clip-path circle (measure on iPad) |
| P-M31 | **Network-ordered stagger** | Delays follow graph distance from the source over a company's own links, so light and motion travel the way current would | 70 ms × hops (Electric) | — | REF-004, REF-019 (anime stagger, rebuilt) | exp | studio Electric Modernism direction, `#s-bureau` |
| P-M15 | **Raw-current strike** | A column flares and narrows to a hairline; once, never looped | < 1 s | sharp in, slow out | REF-209 | exp | candidate: Step 3, first firing |

## Motion directions (Motion & Layout Studio, 2026-12-09; all `exp`, DEC-028 pending)
Three complete token sets, switchable on every study in `prototypes/motion-studio/` (`core.js` `DIRS`).

| Direction | Beat / stagger | Easing | Landing | Order | Closest existing work |
|---|---|---|---|---|---|
| **Mechanical Bauhaus** | 400 / 100 ms, hold 140 ms | `cubic-bezier(.7,0,.2,1)` | 3.5 % spring, 3 px knock | grid | DEC-005, P-M07 tile verbs |
| **Architectural Precision** | 600 / 45 ms | `cubic-bezier(.16,1,.3,1)` | none | left to right | P-M02, DEC-027 panel masks |
| **Electric Modernism** | 320 / 70 ms | `cubic-bezier(.05,.7,.1,1)` | 9 % spring, 1.5 px knock | network (P-M31) | P-M01, Power phase |

## Complements and tensions from the 2026-12-09 reels
- REF-017/018/021/022 confirm patterns GM2 already has (overshoot, stamp shake, split-flap, Cover Flow carousel, stage the focus) and add four new techniques: expand-the-same-element, mask reveal, FLIP reorder, frequency damping.
- **Excluded by the design language:** liquid, glitch, CRT, holographic foil, liquid glass, chrome, abstract video, flow fields. They are decoration (principles 1, 3, 5).
- **Hover:** most web effects in REF-021/022 rely on hover. iPad has none (except Pencil hover), so each needs a press, drag or state translation before use.

## Resolved conflicts
- Calm ease-out (REF-004) vs soft overshoot (REF-005): **overshoot on landing** for pieces (DEC-013); ease-out for light and UI travel.
- "No bounce" (Bible §6) vs stamp shake: **shake kept** for the stamp (DEC-009).

## Rules that apply to every pattern
P15–P20 in `DESIGN_PRINCIPLES.md`: respond in ≤ 1 frame, skippable, calm board, beat grid on the flat layer, reduced motion shows end states, silent `cue:` points.
