# Testing

One command: `node tools/gm-test.mjs` (from `hochspannung/`). Needs Node and local Google Chrome. Writes `tests/out/gm-test-report.json` (git-ignored; Mission Control reads it).

| Command | What it runs | Time |
|---|---|---|
| `node tools/gm-test.mjs` | 54 engine and map rule tests; service-worker manifest is current and its files exist; all 19 maps boot in headless Chrome on the right map without errors; service worker installs, updates and keeps staging stores apart | about 3 min |
| `... --ui` | plus the hot-seat interface test `tests/r15-ui.html` on de, ind, na (2-3 min each) | about 12 min |
| `... --ui --maps de,fr,au` or `--maps all` | choose the maps (`all` is about an hour) | |
| `... --perf` | plus the desktop frame-time baseline (1x and 4x CPU slowdown) | about 2 min |
| `... --no-browser` | engine and manifest only | 5 s |

Other tools: `node tools/swmanifest.mjs` (regenerates `sw-manifest15.js`, run it whenever a file is added or removed), `node tools/stage.mjs` (staging copy, see `ARCHITECTURE.md`), `engine/aibench.mjs` (AI strength), `python3 tools/graph_sync.py` (code graph).

## What each result proves
- `--perf` now runs `tools/gm-perf.mjs`: real games played with trusted clicks (auction, fuel, build with city picking, bureaucracy), 4 and 6 players, with and without 4x CPU slowdown, tagged by phase; it measures frame times, dropped frames, tap-to-paint latency, long tasks and engine time per action. Pan and zoom do not exist in the game. Rival decision time is not separable on the page (it shows as long tasks). Still desktop emulation only. The older note: the first baseline sampled about 6 s of a mostly idle board scene; frame times sit at the 60 Hz cap. They are a smoke baseline, not a load test, and say nothing about GPU cost or the iPad. Real numbers come from the staging build with `?perf=1` on the iPad during play.
- **Desktop only.** Headless Chrome with an Apple GPU is not an iPad (Safari engine, different memory limits, touch). A green run proves nothing about the iPad. Device status is recorded only from `IPAD-CHECKLIST.md` results that you report.
- Engine tests are written by the same hand as the engine: they prove internal agreement. Official compliance is tracked in `RULES-MATRIX.md`.
- The map boot test checks that each map loads and starts without script errors. It does not play the map.

## Gates
Before any release: `node tools/gm-test.mjs` green; for a change to flow or layout also `--ui`; the iPad checklist for the affected areas; `GM2_BUILD` bumped in `version15.js`.

## Known gaps
UI hot-seat test covers 3 maps by default; no automated layout-overlap test for r15 (masterprompt: overlap is a test failure); no AI strength test in the command; the older `tests/*.py` and `gm2-src/tests/*.py` scripts target earlier rounds and need Playwright, which is not installed.
