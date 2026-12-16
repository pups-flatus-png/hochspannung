# AI strength benchmark

Command (from `gm2-src/`):

```bash
node engine/aibench.mjs 570 expert <baseline ai15.js> all 2,3,4,5,6
```

It plays seeded, mirrored, parallel games of today's `bauhaus/r15/ai15.js` against a baseline copy (get one with `git show <commit>:gm2-src/bauhaus/r15/ai15.js > /some/path.js`) in mixed tables; 50 % is equal strength. 570 Expert games take about an hour on the Mac, because the challenger searches; without search (`expert -` against `-`) it is seconds. One illegal move fails the run.

**Re-run** after any change to `ai15.js` or `engine/engine.js`, and add a row. A win rate clearly below 0.50 against the previous release, or any illegal move, is a regression to explain before release.

| Date | Commit | Level, map, games | Win rate new : old | Avg cities powered new : old | Avg rounds | Illegal |
|---|---|---|---|---|---|---|
| 2026-12-15 | after `b653e86` | expert, de, 200 | 0.79 : 0.21 | 13.60 : 9.73 | 10.1 | 0 |

### 2026-12-17: search AI
The heuristics propose moves; each candidate is played out to the end of the game (Expert: 8 worlds, all phases; Hard: 6 worlds, building only) from worlds that keep only what the table can see. All 19 maps, 2–6 players, 0 illegal moves.

| Match | Games | Win rate of the first (95 % interval) |
|---|---|---|
| new Expert vs previous Expert (`49d7cd6`), fresh seeds | 570 | 0.826 ± 0.031; by players 0.75–0.90, by map 0.67–0.90 |
| new Hard vs previous Hard (`49d7cd6`) | 380 | 0.768 ± 0.040 |
| new Expert vs new Hard | 190 | 0.621 ± 0.068 |

Think time per Expert move: 0.26 s average and 1.4 s worst in Node with all cores busy; 0.16 s average, 0.66 s worst in Chrome on the Mac (worker, Germany, rounds 1–5). Not measured on the iPad.

Tried and not kept: fuel search for Hard on its old heuristics (0.518 ± 0.048); Hard with search on its old heuristics (0.555 ± 0.043).
