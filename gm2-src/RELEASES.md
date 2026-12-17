# Releases

Append-only, newest first. One line per release: build stamp (date from the stamp), what changed (DEC and GM ids), where it went, what was verified where. "Desktop" means Chrome on the Mac; "iPad" is written only when you checked it.
Seeded 2026-12-15 from `../BACKLOG.md` and `HANDOVER.md`; earlier releases are in git history. Detail of changes: `prototypes/studio/index.html` (`const LOG`).

| Build | Date | Channel | Contents | Verified |
|---|---|---|---|---|
| 1797496079a (source `9a51022`) | 2026-12-17 | **staging** and **production** | Endgame poster redesigned as a drawing sheet (GM-92, DEC-181); auction plant cards fill the desk height (GM-45) | desktop: `gm-test` without `--ui` (60/60, 19 maps boot, service worker); poster drawn in Chrome (4 and 6 players, EN and DE), auction at 1180×820; power screen not checked; iPad NOT yet |
| 1797493963a (source `7b1d47d`, staging commit `df55d15`) | 2026-12-17 | **staging** | Current production build on staging: lock-on order ring then beams (DEC-180), poster preview (GM-91), German Continue keys (GM-90), stronger rivals back on staging | desktop: `gm-test --ui --maps de` passes, lock-on watched at slow speed in headless Chrome, live `staging-info.json`; iPad NOT yet |
| 1797493963a (source `60cdee5`) | 2026-12-17 | **production** | All staged work since the last production release (64 commits: openings, map drawer, promo cards, stronger rivals, statistics, poster preview, build-lock beams and more) | desktop: `gm-test` (engine 60/60, manifest, 19 maps boot, service worker); build-lock beams and poster preview NOT looked at on screen; iPad NOT yet |
| 1797464822a (source `d8bc12d`, staging commit `2f4c490`) | 2026-12-17 | **staging** | Stronger rivals on Hard and Expert: they search ahead in a worker (Expert 83 % vs old Expert, Hard 77 % vs old Hard) | desktop: tests (without `--ui`), worker checked in Chrome on the Mac; iPad NOT yet |
| 1797456065a (source `8b6819b`, staging commit `1df277a`) | 2026-12-16 | **staging** | Opening builds slower with a pulse from the red square (DEC-178); powering plan hands back to the 3D board without the flicker (DEC-177) | desktop: tests (without `--ui`), both checked in headless Chrome, live `staging-info.json`; iPad NOT yet |
| 1797455169a (source `837183a`, staging commit `efdc933`) | 2026-12-16 | **staging** | Start screen Quadrat (DEC-175), running dotted line around the chosen city (DEC-176), receipt inside the cash card, company symbols centred | desktop: tests incl. `--ui` on de on the exact commit; iPad NOT yet |
| 1797454918a (source `5e6e88c`, staging commit `abfd5b6`) | 2026-12-16 | **staging** | Map selection: maps fit their sheets, neighbour names above; bid banner not cut off with six plants on sale. Includes 1797454573a (red-square opening again, faster engine) | desktop: tests incl. `--ui` on de on the exact commit, all 19 sheets and the six-plant auction looked at in headless Chrome; iPad NOT yet |
| 1797455169a (source `837183a`, staging commit `9e267b2`) | 2026-12-16 | **staging** | Start screen Quadrat, running dotted line around the chosen city, receipt inside the cash card, company symbols centred | desktop: tests and the four changes looked at on the Mac; iPad NOT yet |
| 1797455516a (source `f28c42b`, staging commit `eac39ef`) | 2026-12-16 | **staging** | End screen: Statistics button (this game, all games); plant numbers fixed in the statistics sheet | desktop: tests, and both tabs tried on a finished game on the Mac; iPad NOT yet |
| 1797454016a (source `49d7cd6`, staging commit `813d783`) | 2026-12-16 | **staging** | Opponent cards fit without scrolling on the fuel screen; AI crash ("Der Tisch hängt") with the Flux generator on nuclear-free maps fixed | desktop: map tests on the clean commit, cards at 1180×720; iPad NOT yet |
| 1797453124a (source `0770116`, staging commit `1309e0f`) | 2026-12-16 | **staging** | Studio picks of DEC-172: Faltwerk opening, cast slab, company shapes, lit well, plan drawer; keys show their whole text (GM-89); fewer forced layouts (GM-66) | desktop: tests incl. `--ui` on de, opening played through in headless Chrome, live `staging-info.json`; iPad NOT yet |
| 1797452708a (source `e6b26b2`, staging commit `4233d79`) | 2026-12-16 | **staging** | Fuel market: cash and receipt stay above the rivals; promo auction keeps one size, bidding greyed on rivals’ turns | desktop: tests (without `--ui`), both checked in WebKit before commit, live `version15.js`; iPad NOT yet |
| 1797450699a (source `27cf0c0`, staging commit `927b79e`) | 2026-12-16 | **staging** | Fuel market: Confirm and Buy nothing no longer go dead after the rivals have bought (the pause before your turn held the turn loop) | desktop: a buy during the pause dropped before and accepted after, Korea and Northern Europe in headless Chrome, live `version15.js`; iPad NOT yet |
| 1797450334a (source `9bba72e`, staging commit `d63bbb6`) | 2026-12-16 | **staging** | Lines over water run on a cable bridge instead of a strip of land; region names as map lettering (DEC-171) | desktop: tests (without `--ui`) before commit, Northern Europe played in Chrome, live `staging-info.json`; iPad NOT yet |
| 1797449899a (source `b73d166`, staging commit `b6271e3`) | 2026-12-16 | **staging** | Map selection: rules open faster, one size, Baden-Württemberg's second row no longer cut off (GM-88) | desktop: tests (without `--ui`), rules opened in EN and DE before the bump, live `staging-info.json`; iPad NOT yet |
| 1797428071a (source `2095e06`, staging commit `9531995`) | 2026-12-16 | **staging** | Power: rivals power their grids on a top-down home-style map (DEC-170) | desktop: tests, played on Germany in headless Chrome with enlarged rival networks, live `staging-info.json`; iPad NOT yet |
| 1797426604a (source `b07bcde`, staging commit `16b8477`) | 2026-12-16 | **staging** | Korea: a fuel that cannot be bought (full, no cash, not burned) says why instead of leaving only Buy nothing | desktop: tests, replayed on Korea in headless Chrome; iPad NOT yet |
| 1797425728a (source `fde2fcf`, staging commit `0f515eb`) | 2026-12-16 | **staging** | Powering: Best setup button replaces the two checklist boxes (DEC-169) | desktop: played to powering in headless Chrome, select, adjust, confirm; iPad NOT yet |
| 1797424758a (source `4ef68f0`, staging commit `a88a92f`) | 2026-12-16 | **staging** | 404 on launch: opening film's `intro16/home.html` was missing from the build; truncated `version15.js` repaired | desktop: tests, live film iframe loads `home.html`; iPad NOT yet |
| 1797424501a (source `437d086`, staging commit `113a707`) | 2026-12-16 | **staging** | End of phase: Continue shows before the next screen is built (greyed Confirm purchase) | desktop: replayed on Korea in headless Chrome, live `staging-info.json`; iPad NOT yet |
| 1797422392a (source `06caa7e`, staging commit `a398f51`) | 2026-12-16 | **staging** | Bidding order shown during auctions (DEC-168) | desktop: rendered in headless Chrome, live `staging-info.json`; iPad NOT yet |
| 1797422088a (source `bf6806f`, staging commit `ee7b697`) | 2026-12-16 | **staging** | Round poster: Continue button shows right away | desktop: syntax check, live `staging-info.json`; iPad NOT yet |
| 1797422052a (source `db36a86`, staging commit `d2f3658`) | 2026-12-16 | **staging** | Round summary: plant numbers and fuel costs survive reopening a game | desktop: save round-trip check, live `staging-info.json`; iPad NOT yet |
| 1797421668a (source `9d51e60`, staging commit `38e72eb`) | 2026-12-16 | **staging** | Turn-change wipe removed, fixes the flickering desk (DEC-167) | desktop: syntax check, live `staging-info.json`; iPad NOT yet |
| 1797419964a (source `d5938fc`, staging commit `5c4eaa5`) | 2026-12-16 | **staging** and production (production from `6423ae9`) | Korea fuel markets in the vertical design (DEC-165); quiet rival colours reverted (DEC-166) | desktop: tests, live `staging-info.json` and production `version15.js` show the build; iPad NOT yet |
| 1797417535a (source `7afad6d`, staging commit `7054f77`) | 2026-12-16 | **staging** | Decision Studio picks: GM-75, 77, 67, 69, 38, 07, 59 (DEC-164); also the fixes in `ff27ecb` | desktop: tests (`--ui` on de, ind, na before the version bump), live `staging-info.json` shows the build; iPad NOT yet |
| 1797409982a (source `5c28e27`, staging commit `d275925`) | 2026-12-16 | **staging** | Map selection: each map rule unfolds from its own chip (GM-78, DEC-162) | desktop: tests incl. `--ui`, live `staging-info.json` shows the build; iPad NOT yet |
| 1797403846a (source `49b1d55`, staging commit `5084a69`) | 2026-12-16 | **staging** | GM-35, 36, 37, 43, 48, 68, 70, 71, 72, 73, 74, 78, 80 (DEC-159) | desktop: full test incl. `--ui --maps all` before the bump, tests again after it, live `staging-info.json` shows the build; iPad NOT yet |
| 1797329123a (source `5bede0c`, staging commit `6e22aad`) | 2026-12-15 | **staging**, first publication | Production game plus unpublished commits `5e49aa5`, `9ad2dba` and the new service worker | desktop only (headless Chrome; live URL loads, `stg:` saves, `gm2s15-` cache); iPad and Safari NOT yet |
| 1797329123a | 2026-12-15 | production (live matches `main`) | Opening falls back after 3.5 s; China card width | desktop |
| 1797274872a | 2026-12-14 | production | Fuel screen on one grid (DEC-144, GM-45) | desktop |
| 1797273886a | 2026-12-14 | production | Counters roll, Australia uranium price, promo bids and effects (DEC-142/143; GM-39 to GM-47) | desktop |
| 1797264722a | 2026-12-14 | production | Intro A (DEC-140, GM-32) | desktop |
| 1797255740a | 2026-12-14 | production | Show-map button, no jump after resource buying (DEC-139, GM-33/34) | desktop |
| 1797255295a | 2026-12-14 | production | Rival dossier (DEC-138, GM-25) | desktop |
| 1797254228a | 2026-12-14 | production | New endgame, Scorecard (DEC-136, GM-19) | desktop |
| 1797253312a | 2026-12-14 | production | Opening film DEC-134 (superseded by GM-32) | desktop |

Staging builds are not listed here; they are built by `node tools/stage.mjs` and carry the same build name.

## Staging publication (established 15 Dec: repo created, first build `6e22aad` published and reachable)

**Pages today (verified 15 Dec from the public Actions and Deployments API):** the site `https://pups-flatus-png.github.io/hochspannung/` is built by GitHub's legacy "pages build and deployment" workflow from branch `main`. Remote branches: `main` (production), `gm2-bauhaus` (also holds the two unpublished commits), `gm2-3d-proto`. Pushing `gm2-bauhaus` does not publish. The `/pages` settings endpoint needs a login, so the setting itself is read from its effect only.

**Design: a separate repository `hochspannung-staging`.** Why: it contains only generated output, so an unrelated commit can never be published through it; the staging URL never changes; rollback is one `git revert`; no source is duplicated (the content is generated from this repo by `tools/stage.mjs`); production Pages and its security settings stay untouched.
- Production URL: unchanged (`.../hochspannung/game15.html`). Staging URL: `https://pups-flatus-png.github.io/hochspannung-staging/game15.html`.
- Same browser origin as production: the saves (`stg:` prefix) and caches (`gm2s15-`) are kept apart by the build itself; `tools/gm-test.mjs` checks the service-worker half.
- Mac and iPad: open the same URL; the iPad can Add to Home Screen (installed staging app has its own manifest id and name).

**One-time setup (done 15 Dec; kept for the record):**
1. GitHub: create an empty public repository `hochspannung-staging` (public because Pages on a free account needs it; it holds only a copy of the game files).
2. Settings > Pages: Source "Deploy from a branch", branch `main`, folder `/ (root)`.
3. `git clone https://github.com/pups-flatus-png/hochspannung-staging.git ../hochspannung-staging` (next to this repo's parent folder).

**Each staging release (after you say "publish staging"):**
```
node tools/stage.mjs --out ../hochspannung-staging
cd ../hochspannung-staging && git add -A && git commit -m "staging <build>" && git push origin main
```
The build is an allowlist: only the files the service-worker manifest reaches, runtime file types only; any path under `_private`, `references`, `prototypes`, `shots`, `refs`, `reviews`, `tests`, `design-system`, `mission-control`, or any `.md`/`.mp4`, aborts the build. The repository root has a landing page `index.html` showing build, source commit and time (also `staging-info.json`). With `--out`, uncommitted tracked changes abort (so a published build is an exact commit) unless `--allow-dirty`. `stage.mjs` refuses an `--out` that is not a clone of a staging repo (empty or holding `staging-info.json`). **Rollback:** `cd ../hochspannung-staging && git revert --no-edit HEAD && git push origin main`. Check: `https://pups-flatus-png.github.io/hochspannung-staging/staging-info.json` shows the build and source commit; Mission Control reads the live `version15.js`.

**Production:** unchanged routine (your "Publish"). The two local commits are on `gm2-bauhaus` only; they reach production only when `main` is updated, and should first be seen on staging.
