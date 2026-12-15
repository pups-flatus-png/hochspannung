# Rules compliance matrix (Sprint 01, 15 Dec 2026)

Purpose: for every official rule, where the engine implements it, which test covers it, and what is still unproven.
Source of the engine: `engine/engine.js` (core, 429 lines) and `engine/maprules.js` (map exceptions). Tests: `engine/engine.test.mjs`, `engine/maps.test.mjs` (run with `node tools/gm-test.mjs`).

**How reliable this is.** "Memory-checked" means I compared the engine's tables with the published base-game values *from memory*; no rulebook is in the repository. Rows marked **CHECK** need one comparison against your physical rulebook (the edition you want to follow, see Open questions). "Tested" means an automated test asserts it; the tests were written by the same hand as the engine, so they prove internal agreement, not official compliance.

## Core rules

| Rule | Engine | Status | Coverage (test title) |
|---|---|---|---|
| Player counts 2-6; regions in play (2-3: 3, 4: 4, 5-6: 5); plants removed at start (2-3: 8, 4: 4, 5-6: 0) | `RULES_N` | Memory-checked | 'end and Step 2 targets by player count'; 'new game: ... removal by player count' |
| Step 2 at 10/7/7/7/6 cities, game end at 21/17/17/15/14 | `RULES_N` | Memory-checked | 'end and Step 2 targets by player count'; 'Step 2 starts at the threshold' |
| Plant 13 on top of the deck, Step 3 card at the bottom, market of 8 | `createEngine` | Tested | 'new game: plant 13 on top ...' |
| Plant list 3-40, 42, 44, 46, 50 (type, fuel needed, cities) | map JSON `plants` | Memory-checked (Germany) | none directly; only Germany compared |
| Round 1 order random; later order by cities then biggest plant | engine order logic | Tested | 'after the round-1 auction the order is re-determined by biggest plant'; round-1 passing refused |
| Auction: opening bid at least plant number, raise must beat bid, winner pays, market refills, sorted | auction fsm | Tested | 'auction: raise must beat the bid ...'; 'round 1: passing is refused ...' |
| Plant limit 3 (4 with 2 players), discard on 4th/5th | `maxPlants` | Tested | 'plant limit: 4 in a 2-player game ...' |
| Nobody buys: lowest plant removed (rounds > 1) | auction end | Tested | 'nobody buys (round > 1) ...' |
| Plant discount token (opens at 1 EUR) | engine `discount` | Tested; edition **CHECK** | 'the discount plant opens at 1 EUR ...' |
| Resource market: slot prices (coal/oil/garbage 1-8 x3, uranium 1-8,10,12,14,16) | map `market.prices` | Memory-checked (Germany) | 'buyCost sums the slot prices ...' |
| Buy resources in reverse order, storage twice the need per plant, hybrids mix coal and oil | resource fsm | Tested | 'storage: 2x need per plant ...'; 'hybrid fires on a coal/oil mix' |
| Resupply table per player count and step | `RESUPPLY` | Memory-checked (all 5 counts x 3 steps x 4 fuels) | 'resupply is limited by the supply' |
| Build: slot costs 10/15/20, connection cost = shortest path, one city per player, slots by step | build fsm | Tested | 'first city costs only the slot ...'; 'connection cost is the shortest path (Dijkstra)' |
| Bureaucracy: income table 10..150 by powered cities | `PAY` | Memory-checked | 'payout table rises ...'; 'income follows the payout table' |
| Step 2: remove lowest plant, two slots per city; Step 3: card drawn in each phase, market shrinks to 6 | engine step logic | Tested (4 placements of the card) | five 'Step 3' tests |
| Obsolete plants removed when a network outgrows them | bureaucracy | Tested | 'plants numbered at or below the largest network are removed' |
| Game end right after phase 4 (no final income); winner: powered cities, then money, then built cities | end fsm | Tested | 'game ends right after phase 4 ...'; 'tie-break ...'; 'simultaneous thresholds ...' |
| Determinism, no state mutation | `apply` | Tested | 'same seed -> identical game'; 'apply never mutates its input state' |

## Map exceptions (`engine/maprules.js`)

| Map | Exceptions | Coverage |
|---|---|---|
| Australia (`au`) | Uranium plants are mines, plant 17 out, flat 20 EUR connection, uranium sale, CO2 +2 EUR in Step 3 | Tested |
| Italy (`it`) | Plant 39 stops the uranium refill | Tested |
| Central Europe (`ce`), Spain (`es`), Northern Europe (`ne`), UK (`uk`) | Nuclear-free regions; Wien garbage discount (CE); UK islands surcharge and Step 3 card position; NE regional plants | Tested |
| Korea (`kr`) | Two markets, North has no uranium | Tested |
| India (`ind`) | Price cap per step, garbage burns one more, plant 11 out, outage, one unit per turn | Tested |
| Japan (`jp`) | First house in start city, one free jump | Tested |
| Baden-Wuerttemberg (`bw`) | Cross-border cities from Step 2, Step 2 at 6 cities, no discount | Tested |
| China, Russia, Brazil, Quebec, Spain, France, Benelux, Europe, North America | Own plant decks and markets | Tested as "their own decks and markets" only |
| Germany (`de`) | none; base data only | Plant list and market compared (see core table) |

## Map data verification ledger (workstream GM-62)

Read by Mission Control. One row per map; each cell is a provenance level (see above). The base rules (resupply, payout, Step tables) are in the core table and are MEMORY-checked for all maps. To move a cell to RULEBOOK: `node tools/map-sheet.mjs <id>` writes a printable sheet (`tests/out/map-sheets/<id>.html`) of everything the map file claims; you tick it against your board and tell me; I change the cell and note the date.

| Map | Plants | Market prices | Links and costs | Regions | Start supply | Exceptions |
|---|---|---|---|---|---|---|
| au Australia | UNVERIFIED | UNVERIFIED | UNVERIFIED (35 cities, 47 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| br Brazil | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 90 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| bw Baden-Württemberg | UNVERIFIED | UNVERIFIED | UNVERIFIED (35 cities, 69 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| bx Benelux | UNVERIFIED | UNVERIFIED | UNVERIFIED (35 cities, 74 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| ce Central Europe | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 96 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| cn China | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 83 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| de Germany | MEMORY | MEMORY | UNVERIFIED (42 cities, 75 links) | UNVERIFIED | MEMORY | none in file |
| es Spain & Portugal | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 97 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| eu Europe | UNVERIFIED | UNVERIFIED | UNVERIFIED (49 cities, 99 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| fr France | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 93 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| ind India | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 77 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| it Italy | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 81 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| jp Japan | UNVERIFIED | UNVERIFIED | UNVERIFIED (35 cities, 53 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| kr Korea | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 80 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| na North America | UNVERIFIED | UNVERIFIED | UNVERIFIED (49 cities, 99 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| ne Northern Europe | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 91 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| qc Québec | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 65 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| ru Russia | UNVERIFIED | UNVERIFIED | UNVERIFIED (42 cities, 91 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |
| uk UK & Ireland | UNVERIFIED | UNVERIFIED | UNVERIFIED (40 cities, 74 links) | UNVERIFIED | UNVERIFIED | TESTED (rule only) |

Structural findings from `tools/map-sheet.mjs` (15 Dec; typing slips only, not official values):
- **br:** the link uberlandia-brasilia is listed twice (cost 8 both times). Harmless to routing, a data slip to clean when the map is verified.
- **au, uk:** the link graph is split (7 and 12 cities cannot be reached by links alone). Expected for island maps if the rules join them (Australia flat 20 EUR connection, UK island surcharge, both tested at rule level); confirm against the board when verifying.
- All other maps: no unknown cities, one-way links, isolated cities or empty regions.

## Gaps, in order of risk

1. **Map data is unverified.** City positions, connection costs, regions and start values of all 19 maps are transcribed data. No test compares a map to its official board. One wrong edge changes every game on it. This is the largest open compliance risk.
2. **Only Germany's plant list and market were compared** to the published values; the other 18 maps' decks and prices are assumed.
3. **Country exceptions tested at rule level, not at board level**: the tests check the rule exists, not that the right cities or regions carry it (for example which Korean cities sit in the North).
4. **Edition is not recorded.** The discount token and the Step 3 handling suggest the Recharged edition; promo cards, scenarios and the daily game are additions, off by default (DEC-074).
5. **No test for the player-count region choice** (which regions are allowed per count on each map).

## Open questions for you

- Which edition and rulebook is the reference? One sentence in `ROADMAP.md` fixes it.
- Do you want a one-time comparison of one map per sitting against the board (suggested order: Germany, USA/North America, then the map you play most)?
