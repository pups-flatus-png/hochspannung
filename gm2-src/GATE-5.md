# GM2 — Phase 5 Gate: Interaction and HUD (2026-11-23)

**Play it here:** `play.html` (serve `gm2-src/`). The new-game screen lets you choose 2–6 players, 1–4 of them on this iPad (pass-and-play), and the computer level (easy, normal, hard). **Continue** resumes the autosave.

## 1. What was done
- **The engine drives the Control desk.**
  - `studio/play.js` is the controller. It turns engine state into the HUD's view model (per-plant storage worked out from each player's fuel pool, buyable and future plants, done markers, rival history).
  - Every commit you make (open, raise, drop, pass, scrap, buy, build, power) is an engine action, checked by `validate` and applied with `apply`. Build costs and power plans come from the engine's own queries, so what the HUD promises is exactly what the rules allow.
- **AI turns are animated from the engine's events:**
  - the auction arena (thinking ring, raises, OUTBID, folding, Going once / twice / SOLD, the card flying to the winner);
  - rivals' fuel flying from the rack into the right plant slot on their mat;
  - rival construction (pylons and city growth);
  - payday chips;
  - banners for phase, round and Step changes and for the final round.
- **`play.html`, the game itself:**
  - full screen on the real viewport, re-laid out on rotation;
  - **pass-and-play handover** ("Pass the iPad to …", with each seat's UI starting clean);
  - **autosave after every move**, with Continue on the start screen (the engine state is plain JSON);
  - a game-over card with the ranking (powered cities, cash, cities);
  - a menu with **animation speed (1×, 2×, Instant) and reduced motion**;
  - a designed **"needs more room"** state for Split View or Stage Manager windows smaller than 700 × 520.
- **Keyboard (Magic Keyboard):**

  | Key | Does |
  |---|---|
  | Enter | Primary commit |
  | Backspace | Undo |
  | Esc | Close / cancel |
  | 1–8 | Pick a plant or build option |
  | + | Raise the bid |
  | R | Rivals board |
  | Space | Skip the animation |

  Every control keeps a visible focus ring.
- **Bugs fixed on the way:**
  - the game-over card was missing (the end phase had no bay labels);
  - stacked handover overlays;
  - a pass-and-play stall in the bureaucracy (the second seat inherited "Payday done").
  - In the HUD, the orange action button lost its soft glow halo, which didn't fit the flat Teenage Engineering language.

## 2. Evidence
| Check | Result | Where |
|---|---|---|
| Complete games through the real HUD (your seat autoplayed through the same commit paths a player uses) | **6/6 end cleanly**: 2, 3, 4, 5 and 6 players, easy to hard, plus a 4-player game with 2 humans (pass-and-play). 263–709 engine actions per game, **0 page errors**. | `tests/gm2_play.py`, `tests/out/play-e2e.json` |
| Overlap on the real game flow: every iPad × both orientations, 4 and 6 players, checked at human turns | **443 checks, 0 failing** | `tests/gm2_play_ui.py`, `tests/out/play-ui-report.json` |
| Touch latency on the real game flow | **170 probes, worst handler 4 ms, 0 flagged** | same report |
| Studio overlap and latency (regression) | still 420 / 0 and 0 flagged | earlier suites |
| A game at 1× speed (frames) | new-game screen, auction spotlight with rival seats, rivals buying into their mats, building, phase banners | `studio/shots/play/` |

## 3. Departures and open points
- **"Phase changes only via Continue"** (a rule you confirmed in HANDOVER.md for the old GM2): the new game shows a short **phase banner** and continues, because the AI plays in between and you act whenever it's your move. Should a Continue tap be required at every phase change?
- **Pace at 1×** is deliberately unhurried: about 35 seconds of AI play per round with 4 players (thinking rings, flights, construction). 2× and Instant are in the menu, and Space skips.
- **Apple Pencil hover** uses the pointer hover states (build-option previews, cards); there are no Pencil-specific features yet.
- **"Undo before commit"** exists in every phase (basket, build plan, bid). There's no undo *after* a commit; that would need a rewind through the engine log, which is possible because the engine is deterministic.

## 4. Decisions needed from you
1. **Continue gate at phase changes:** *my recommendation is banners only, with a setting "Pause between phases" for players who want it.*
2. **Default animation speed:** *my recommendation is 1× for your own moves and 2× for AI turns, so you watch rivals without waiting.*
3. **Commit:** Phases 1–5 are still uncommitted. *My recommendation:* the branch `gm2-rethink`, one commit per phase.

## 5. On-device checklist (iPad)
1. Open `play.html`, start 1 player against 3 normal AIs. Is it clear what to do in round 1?
2. Drag coal onto your plant, push the chip stack in an auction, trace a route in Build. Does any of it feel laggy?
3. Rotate the iPad mid-game. Does the layout re-flow and the game continue?
4. Put Grid Master 2 in Split View at a third of the width. Do you see the "needs more room" state, and does the game resume when you widen it?
5. Close Safari during a game and reopen it. Does **Continue** bring you back to the same move?
6. With 2 people, does the "Pass the iPad" handover appear at the right moments?

## 6. Phase 6 plan (Cinematics)
- Animate every remaining rule event at full craft:
  - plant firing in the yards (smoke, steam, turbines);
  - resupply by truck, train and tanker (the vehicles from Phase 4, now moving);
  - the Step 2 and Step 3 world moments (time of day, new city slots light up);
  - the game-end reveal (the winning network illuminates);
  - ambient life (day/night cycle, light traffic), within the tier budget.
- Every sequence can be replayed on the studio page at 1×, slow-mo and reduced motion.
- Record a video of every sequence and compare the timings with GAME-FEEL.md.
- Frame-time report for the heaviest sequence per tier.

---

## Addendum: your review of Phase 5 (questionnaire) and the response
**Verdict:** *not fun yet.* Your key findings:
- **Readability:** large areas of screen with tiny fonts and symbols. Your #1 priority, and "much bigger".
- **Too much at once:** one focus at a time.
- **Too fast:** computer turns should be slower, with pauses.
- **Phases not felt:** a central phase progression at every phase and round, pausing for Continue.
- **No shared market:** your plants and the rivals' sit in different places, so it doesn't feel like one market everyone buys from. You'd like all companies' plants around a central exchange.
- **Build should be map-first.**
- **Payday went unnoticed.**
- **Rivals only partly understood.**
- **The start screen feels like a chore:** too plain, and you want to pick the map.
- **Next step:** concepts first.

**Response: two play-screen concepts** (`studio.html#table`, screenshots in `studio/shots/table/`), both on a real seeded engine game:
- **Shared by both:**
  - ≈2× type (17 px body, 22–56 px numbers), 56–64 px touch targets, far fewer elements;
  - a **central phase gate** (round, the four phases with progress, a one-line rule, order of play, a big Continue) that waits for you;
  - **one shared exchange in the middle with every company's plants around it**, so purchases fly from the centre to the buyer's plant slot, slowly and with a caption ("bought 2 oil") and a pause per rival;
  - **map-first build** (large price pins on reachable cities: tap to preview the route, tap again to add);
  - **payday** as a large central moment.
- **A · Round table:** rival seats across the top (plants, storage, cash), the shared piece (exchange, plant on auction, payday) in the middle, your seat large at the bottom with a big commit.
- **B · Focus card:** one large central card holds the decision (the exchange, or the plant and your bid) next to your plants; rival seats above.

No page errors across all moments, both orientations.
