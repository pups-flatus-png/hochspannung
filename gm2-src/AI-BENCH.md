# AI strength benchmark

Command (from `gm2-src/`, about 8 s on the Mac):

```bash
node engine/aibench.mjs 200 expert - de
```

It plays 200 seeded, mirrored games (3 to 5 seats) of the current `bauhaus/r15/ai15.js` against the same AI without its round-16 planning (DEC-055). One illegal move fails the run.

**Re-run** after any change to `ai15.js` or `engine/engine.js`, and add a row. A drop of the win rate below 0.70, or any illegal move, is a regression to explain before release.

| Date | Commit | Level, map, games | Win rate new : old | Avg cities powered new : old | Avg rounds | Illegal |
|---|---|---|---|---|---|---|
| 2026-12-15 | after `b653e86` | expert, de, 200 | 0.79 : 0.21 | 13.60 : 9.73 | 10.1 | 0 |
