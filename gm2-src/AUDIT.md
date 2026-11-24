# GM2 — Phase 1 Code Audit

Checked 2026-11-23 against `main` @ `8c07da0`. Everything below comes from reading `gm2-src/` and `gm2-src/HANDOVER.md`. I did **not** run the app in a browser for this audit (see "Tooling" below).

## 1. What exists

| Item | Fact |
|---|---|
| Source | `gm2-src/gridmaster2.html`: one file, 4.58 MB, 7,255 lines, one `<script>` (4.29 MB) and one `<style>` (290 KB). `APPV='2.0'`. |
| Payload | One line (`GEO_HI`, line 3500) is 3.58 MB of map geometry. Base64 payloads (fonts, relief images) total about 2.35 MB; the two overlap. The game logic itself is well under 1 MB. |
| Origin | A copy of Grid Master v209 (14 Nov 2026). The original has since reached v293, with an FSM engine, validators and `tests/rules.py`. **GM2 has none of those later engine improvements.** |
| Build | `build.py` writes `gm2/` (index.html, sw.js, manifest, icons). Cache `gridmaster2-vN`; storage keys start with `gm2-`. |
| Release | Bump `APPV` and `CACHE`, build, run tests, push (GitHub Pages), republish the Artifact. I'm keeping this as-is unless you approve a change. |
| Fonts | Orbitron, Barlow, Saira Condensed, IBM Plex Mono (all OFL, vendored). |
| Content | 15 maps (de, au, br, bw, bx, ce, cn, es, ind, jp, kr, ne, qc, ru, uk), several plant decks, map rule variants (Russia, Paris, China, nuclear phase-out …), 4 AI levels with personalities, daily challenge, achievements, leaderboard through the Artifact DB, DE/EN. |
| Tests | `gm2-src/tests/`: Playwright scripts for the header overlap (`hdrcheck.py`), phase gate, landscape screenshots and map boot. Fixtures `midgame.json`, `endgame.json`, `history.json`. **There are no rule unit tests for GM2.** |

## 2. Architecture as it stands

- **Rules are mostly DOM-free but not pure.** About 880 lines (DATA, Versteigerung, Rohstoffe & Bauen, Bürokratie, KI) never touch the DOM. But:
  - they share one global mutable `S`, and helpers read globals such as `MAPID`, `STEP2_AT` and `MAPS`;
  - randomness is unseeded `Math.random` (`rnd`, `shuffle`, deck setup, AI noise and pass chance), so **games are not reproducible or replayable**;
  - German log strings are written inside rule functions;
  - phases call each other directly (`nextChooser → endAuctionPhase`, `award → …`) instead of emitting events, so animation has to infer what happened from state diffs;
  - the rules section contains a UI helper (`gateHTML`).
- **Rendering is SVG + DOM, with no WebGL.** Seven `getContext` calls drive canvas effects (heat map / grid pulses). 26 `requestAnimationFrame` loops are scattered across modules, with no central clock or director.
- **CSS is about 60 stacked override layers** (`v2 … v209` comment blocks), each fixing the one before. This is the main source of past layout collisions and can't be patched safely.
- **The layout targets iPhone, iPad and Mac at once.** Much of the CSS handles iPhone portrait and landscape and Mac sizes, which GM2 no longer needs.

## 3. Rules in the data and AI worth keeping (as a spec, not as code)

`newGame` (deluxe/paris/expansion deck building, removal counts per player count), `determineOrder`, the auction (`minBid` discount rule, `doOpen`, `bidRaise`, `bidDrop`, `award`, the Russia first-pass rule), `buyCost`/`supply`/`caps`/`canHold` (hybrid storage), `linkPath`/`distFrom` (shortest-path connection cost), `powerOptions`/`bestPower`/`payout`, `startStep3`/`removeLowCities`, and the AI value functions (`aiPlantValue`, `aiReserve`, `smartCeiling`, `simBuild`, `expertTarget`).

There's one difference to note: **the newer original (v293) has an FSM with validators and rule tests.** For Phase 3 I recommend porting from v293's engine and test cases rather than from GM2's v209 copy. The decision for you is listed in the gate report.

## 4. What to keep, rewrite or drop

| Keep | Rewrite | Drop |
|---|---|---|
| Map geometry and city graphs (`GEO_HI`, `MAPS`), extracted into data files | Rules engine: pure module, seeded RNG, typed events, state machine | All 60 CSS override layers |
| Plant decks and expansion rule data | Rendering: 3D scene and a separate DOM/SVG HUD | iPhone and Mac layouts |
| AI heuristics (as a reference) | Animation: one director with one clock | Scattered rAF loops |
| Fonts and licences | Tests: WebKit, iPad viewports, overlap and latency harness | — |
| Storage-key and cache separation, release flow | Save format (versioned, event-log based) | — |

## 5. Conflicts found

- **Company names:** GM2's `newGame` uses *Rheinstrom AG, Ostwatt, Südnetz, Nordlicht Energie, Westfalen Volt*. `PRODUCT.md` (original) lists the Founders' Era roster *EcoStar, Kohle & Stahl, Atomix, Petronord, Netzbau, Recycla*. Both need settling before the faction design work in Phase 7.
- **HANDOVER rules versus the new mission:** "phase changes only via Weiter", "AI personalities hidden" and "no sound in the opening" still fit. "Gold as the only accent, Orbitron/Barlow, Night grid map" is a design rule you confirmed for GM2 v2. **The masterprompt now says everything is open, so I'm treating it as input, not a constraint.**

## 6. Tooling (this Mac, today)

- Web search works, and pages can be read through the web-fetch agent. The built-in browser can open and screenshot public pages.
- **Playwright is not installed** (HANDOVER says it is preinstalled, which isn't true on this machine), and **WebKit isn't either**. Every test in section 10 of the masterprompt needs `pip install playwright && playwright install webkit`. I haven't installed it.
- **ffmpeg and yt-dlp are missing**, so `watch-video` can't analyse footage. Teardown timings are therefore *proposed from established practice and not measured* until you either let me install them or send recordings.
- `gh` CLI is missing. Git over HTTPS works (I cloned the repo into `Grid Master/hochspannung`).
