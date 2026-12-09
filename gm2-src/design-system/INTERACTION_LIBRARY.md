# Interaction Library

Patterns (`P-I##`) for touch on iPad. **"Haptic" here means felt through motion, light and shadow.** iPadOS Safari exposes no vibration API to web apps, and the game is silent (DEC-002), so every tactile quality has to be visual and kinetic.

| ID | Pattern | Mechanics | Feedback | Refs | Status |
|---|---|---|---|---|---|
| P-I01 | **Magnetic Lock** | A piece hovers over a valid socket, is drawn in and seats with a fixed-step physics settle | Shadow tightens as it descends (P-M13); landing ripple (P-M04); windows light before the drop | REF-005, REF-011 | impl (`placement.js` §Magnetic Lock) |
| P-I02 | **Preview before commit** | Selecting a city shows the route breathing in its channels and the cost on a round terminal at the link midpoint | Cost in ink beside the glow; only affordable cities get a plate | REF-105, REF-109, REF-112 | impl (DEC-017, DEC-024) |
| P-I03 | **Respond first** | Press acknowledged on the next frame (scale 0.97, shadow change); the meaning follows | `t.ack` ≤ 16 ms | GAME-FEEL §2.3 | appr |
| P-I04 | **Geometric tap gesture** | The control answers with one shape move clipped to itself: circle → half-disc, square turns 45°, a shape slides in from the edge | 150–250 ms, snap then rest | REF-009, REF-015 | exp |
| P-I05 | **Bid dial** | Drag a control dot round a ring of +1 € stages; your money is the end stop; tap the centre for +1, press to commit | Large figure in the centre | REF-207, REF-025 | exp (Bible idea; redraw in Bauhaus first) |
| P-I06 | **Fixed action rail** | Primary action, Pass and Done in one slim rail on the handed edge in landscape | Thumb zone stays fixed across phases | REF-206; PRINCIPLES §8 | exp |
| P-I07 | **Anchored detail card** | Tapping a rival's mark opens a small card anchored to it; the map stays visible | No modal | REF-206, REF-204 | part (r6 rival cards; anchoring unverified) |
| P-I08 | **Dimmed, not hidden** | An illegal option stays visible; tapping it explains why in one line | Distinct shape per failure | REF-111; P4 | appr |
| P-I09 | **Gate and Continue** | Every phase gate and poster waits for Continue; one entry direction per kind | Poster lifts up; phases slide left to right | DEC-007 | impl |
| P-I10 | **Watch or Fast rival turns** | Rival moves are shown at a readable pace or fast; a tap fast-forwards | — | REF-104; DEC-008 | impl |
| P-I11 | **Player-owned camera** | Phase cameras suggest a framing and fly only if the player has not moved the camera; any touch cancels a flight. Placement uses a low (~34°) side view | — | GAME-FEEL §2.4; DEC-023 | impl |
| P-I12 | **Lift from the slot** | A fuel unit lifts out of its market slot (ripple on take-off), arcs to the plant and lands with weight | `hop` on the flat layer; ripple on the board | REF-011; DEC-015 | part (`hop` built) |
| P-I13 | **Draw a route** | Drag from your network; the path snaps to cities with a live cost tag | Reachable cities brighten | REF-110 | exp |
| P-I15 | **Pulse to confirm** | On commit, a check (or the stamp's corner keys) draws, then one pulse | Once, ~380 ms; never looped; half size after the third in a game | REF-024 #1, REF-021 #8 | impl (DEC-027): red outline from the committed key, `confirm()` in `bauhaus/r15/feel15.js`; navigation keys excluded |
| P-I16 | **Rubber band at the limits** | Camera pan, zoom and carousels stretch past their limit, then spring back | Shows where the edge is without a wall | REF-024 #4; PRINCIPLES §6 | impl (camera, `soft()` in `studio/world.js`), exp (carousels: none in the game today) |
| P-I17 | **Proximity swell** | Items swell as the finger drags near them, like a dock; release picks the largest | Replaces hover magnification on touch | REF-022 #6 #12 | exp |
| P-I18 | **Press-and-hold preview** | Holding a rival mark or a plant previews its network or details; release closes | Touch translation of hover reveal | REF-022 #14 | exp |
| P-I19 | **Response budget** | Every input shows a change within 400 ms (Doherty); the touch itself within one frame (P-I03) | — | REF-024 #9 | impl (DEC-027): press state on pointerdown, keys sink a constant ~4 px, red keys close their shadow; `refuse()` nudges a refused key. `bauhaus/r15/feel15.js` |
| P-I20 | **Detents that click** | Continuous drag, discrete result: value changes on the detent, 5° overshoot | Figure set instantly, no tween | REF-032 L09, L11 | exp (Luce LS04, LS05; extends P-I05) |
| P-I21 | **Arm, then commit** | Irreversible tap needs a second tap within 2.5 s; first tap shows a red armed state | Rim + label change; auto-disarm | REF-032 L21 | exp (LS03) |
| P-I22 | **Feedback at the hand** | Value pill rides directly above the control that changes it; colour = limit | Pill moves with value | REF-032 L20 | exp (LS28) |
| P-I23 | **Cause before effect** | The effect starts only after the press bottoms (~60 ms later), never with it | Key travel, then lamp/panel | REF-032 L07–L08, L17 | exp (LS02, LS27) |
| P-I24 | **Conditions, not progress** | Show the conditions for the next step as lines that fill; the action enables when all are met | Square fills; key outline → ink | REF-032 L23 | exp (LS21) |
| P-I25 | **Lever with resistance** | Switch travel slows before the snap, then settles | 300 ms, snap at 60–85 % | REF-033 (interpretation) | exp (LS01) |
| P-I26 | **Hold to confirm** | Irreversible commits (discard a plant, end the game early) fill while held and drain back if released early | Fill 1.2 s, drain 0.3 s | REF-019 (kokonut Hold Button) | exp (not built in the studio) |
| P-I14 | **Undo before commit** | Every choice is reversible until committed, including resource buys | — | REF-104; HANDOVER | appr |

**Laws in force:** Fitts (big, near targets: the action rail and 44 pt minimum) and Hick (one decision at a time, P2) are restated by REF-024 #7–8; nothing new to adopt.

**Targets and sizes:** taps ≥ 44 pt; small cities get a halo hit area; no precision taps on the map (Bible §7, agrees with masterprompt).
