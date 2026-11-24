# GM2 — Phase 3 Gate: Engine (2026-11-23)

## 1. What was done
- **`engine/engine.js`** (≈260 lines): a pure rules engine, ported from the original Grid Master **v293**.
  - It has no DOM, no timers and no globals.
  - `createEngine(map)` returns `newGame`, `validate`, `apply`, `actor` and read-only `queries`.
  - State is plain JSON. The seeded random generator (mulberry32) lives inside the state, so every game can be replayed from its seed and serialised at any point.
  - `apply` never mutates its input.
- **Strict state machine.** It runs SELECT → BID → DISCARD → BUY → BUILD → BUREAU → (next round) / GAME_OVER, with legal transitions listed explicitly.
  - **Illegal actions are impossible by construction**: `apply` refuses anything `validate` rejects, with a reason. Examples: out of turn, below the minimum bid, above your cash, beyond your storage, a city you can't build in, firing without fuel.
  - After every action the engine checks its **invariants**: no negative money, no negative storage, nothing beyond storage, no duplicate city, slot limits per Step, market bounds, supply never negative, the market sorted.
- **Typed event stream.** This is what the animation director (Phase 6) will play back. The engine never waits for rendering.
  - Events: `GameStarted, PhaseChanged, OrderDetermined, PlantAuctioned, BidPlaced, BidDropped, PlantWon, PlantPassed, PlantDiscarded, PlantDrawn, PlantRemoved, PlantReturned, Step3Drawn, StepChanged, ResourcesBought, CityConnected (with its path), PlantFired, IncomePaid, ResupplyDelivered, RoundStarted, EndTriggered, FinalCount, GameEnded`.
- **Rules covered (base game, standard deck, Germany, 2–6 players):**
  - **Setup:** the plant-removal count by player count, plant 13 on top, the Step 3 card at the bottom, and the connected region pick.
  - **Turn order:** random in round 1, re-sorted after the round-1 auction, then by cities and biggest plant. Bidding goes clockwise by seat.
  - **Auction:**
    - Recharged discount (the smallest plant opens at 1 €, and leaves the market if unsold).
    - You must buy in round 1.
    - Raise and drop.
    - At most 3 plants, with a discard (excess fuel is dropped).
    - If nobody buys, the lowest plant leaves.
    - Obsolete plants are removed.
  - **Resources:** reverse order, the price-slot arithmetic, storage at 2× need, and hybrid coal/oil.
  - **Building:** reverse order; slot costs 10/15/20, limited per Step; the shortest connection (Dijkstra); the first city costs the slot only.
  - **Bureaucracy:** firing, including hybrid mixes; the payout table; resupply by player count and Step, limited by the supply; plant-market rotation.
  - **Steps:** Step 2 at the threshold. The Step 3 card can arrive during the auction (it waits until the auction ends), in phase 4 or in phase 5.
  - **Game end:** right after phase 4 with no final income; ranking by powered cities, then money, then cities; an idle-game safety rule.
- **`engine/ai.js`:** a weighted-score AI with three levels (easy, normal, hard), using only the public engine API. Every AI move goes through `validate`, and its "noise" is hashed from the seed, so simulations replay exactly.
- **`engine/engine.test.mjs`:** 30 rule tests. **`engine/sim.mjs`:** AI-only simulations with a report.

## 2. Evidence
| Check | Result |
|---|---|
| Unit tests (`node --test gm2-src/engine/engine.test.mjs`) | **30 / 30 pass** in 1.2 s |
| AI-only simulation (`node gm2-src/engine/sim.mjs 500 2026`) | **500 games, 0 errors, 0 illegal AI moves**, about 289,000 events in 5.8 s. Invariants were checked after every action. |
| Game length (rounds, average / min / max) | 2 players 12.2 / 9 / 19 · 3 players 9.3 / 8 / 12 · 4 players 9.5 / 8 / 12 · 5 players 8.7 / 7 / 11 · 6 players 8.2 / 7 / 10 |
| Step 3 reached | 499 / 500 |
| AI levels in mixed tables | hard 387 · normal 95 · easy 18 wins (500 games) |
| Report | `tests/out/sim-report.json` |

**Tests cover the edge cases in masterprompt §6:**
- nobody buys a plant;
- plants discarded below the city count;
- a resource shortage (both buying and resupply);
- the Step 3 card drawn during the auction, in phase 4 and in phase 5;
- an empty deck in Step 3;
- Step 2 and the game end triggering in the same build phase;
- tie-breaks;
- determinism and the JSON round trip.

## 3. What the simulations changed (AI tuning, worth knowing)
- **The first AI had its levels inverted (easy won most).** Head-to-head sweeps showed that **disciplined bidding is the strongest single trait**:
  - bidding at 0.78× the estimated plant value wins 66 % against the baseline;
  - overbidding wins 18 %;
  - stocking up on cheap fuel *hurts*.

  The levels are now built on that.
- **Early games were too slow.** In round 1 the AIs bid each other up until they had 3–8 € left, so they couldn't build. The largest network averaged 1.7 cities in round 3, 21 % of games skipped Step 2, and 17 % ended through the idle rule. Two changes fixed it: round-1 bids are capped so 22 € stays for a first city and fuel, and leaders race to the end threshold in Step 3. Step 2 is now skipped in 3 % of games and idle endings are 0.

## 4. Departures and gaps (deliberate)
- **Base game only.** The 14 other maps, the expansion rules (Russia, China, Benelux, …), the nuclear phase-out option, promo cards and Founders' Era companies aren't ported yet. The engine is built so a map brings its own table; I'd add them in Phase 7 with the factions.
- **The AI is a rewrite, not a port.** v293's AI is about 290 lines tied to global state. GM2's takes the same ideas (plant value, reserve, end-game timing) on the clean API. It is tuned by simulation, not by playing against people.
- **At most 3 plants for every player count**, as in v293. Recharged lets a 2-player game hold 4, which is one constant if you want it.
- **The engine isn't connected to the studio UI yet.** The studio still runs its prototype logic. Connecting the two is Phase 5.

## 5. Decisions needed from you
1. **Difficulty spread:** *my recommendation is to keep it, and add a fourth "expert" level later only if hard feels beatable.* Hard currently wins 77 % of mixed tables. That makes the levels clearly different, but Normal may feel weak to a rule-literate player.
2. **2-player plant limit:** *my recommendation is 4 plants, matching Recharged.* Keep 3 like v293, or switch to 4?
3. **Expansion maps:** *my recommendation is Phase 7, together with the factions.* Port them then, or earlier?
4. **Commit:** Phases 1–3 are still uncommitted. *My recommendation:* a branch `gm2-rethink` with one commit per phase. Should I commit?

## 6. Phase 4 plan (World)
- Refresh the reference library (city-builder lighting, stylised water, outline and bloom in raw WebGL2).
- Build the world in the chosen direction (Painted Diorama, with dusk for powering):
  - terrain with height, rivers and coast water;
  - city growth stages, with an architectural kit per region;
  - all seven plant models at final quality;
  - resource figures and vehicles (truck, train, tanker), plus our own outline and bloom passes;
  - quality tiers.
- Build a studio page with a free camera, plus screenshots at all iPad sizes in both orientations.
- Fix the craft notes still open from Phase 2: the dusk palette, pylons reading as fences at full zoom, lit cities hard to see.
