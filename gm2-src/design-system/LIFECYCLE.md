# Design lifecycle register (DEC-150)

States, in order: **EXPLORATION** (ideas, no commitment) → **PROTOTYPE** (interactive, isolated, not in the game) → **REVIEW** (waiting for your verdict) → **APPROVED** (you chose it; may not be built) → **INTEGRATION** (built into the game, not yet checked on the iPad) → **VERIFIED** (you checked it on the iPad) → **LOCKED** (no redesign without your explicit authorisation). **SUPERSEDED** is a side state: replaced by another design; the work moves to `prototypes/_archive/` (moved, never deleted, history stays in git once committed).

Rules: only you move a design to APPROVED, VERIFIED or LOCKED. Bug fixes, accessibility corrections and performance work that keep the design intent are always allowed, also on LOCKED designs. Never mark VERIFIED from desktop checks. This file is the only manual record of states; Mission Control shows it as "recorded".

As of 2026-12-15 **no design is VERIFIED or LOCKED**, because no iPad verification has happened yet (BACKLOG GM-01).

| Design | State | Decisions | Where | Next gate |
|---|---|---|---|---|
| Bauhaus identity, palette, material philosophy | APPROVED | DEC-001, 003, 004 | `CLAUDE.md`, `bauhaus/r15/tokens.js` | Your call: lock it? |
| Motion direction "Mechanical" | APPROVED | DEC-118/119 | `MOTION_LIBRARY.md` | Apply in 2.2 motion pass |
| Opening film (recreated, own ending) | INTEGRATION | DEC-146, 147 | `bauhaus/r15/intro16/`, `prototypes/intro-replica/` | iPad check, GM-49 |
| Start menu, three doors | INTEGRATION | DEC-118 | `home.js`, `r16.css` | iPad check, GM-05 |
| Endgame: warning, notice, Scorecard, poster | INTEGRATION | DEC-124, 131, 136 | `ending.js`, `endkit.js`, `prototypes/endgame-studio/` | iPad check, GM-19 |
| Shared phase grid | INTEGRATION (fuel screen only) | DEC-144 | `screen.js`, `res19.css` | Your verdict, then other phases, GM-45 |
| Rival dossier in the build phase | INTEGRATION | DEC-138 | `screen.js`, `prototypes/rival-field/` | iPad check, GM-25 |
| Rolling counters, promo effect log | INTEGRATION | DEC-142 | `roll15.js`, `promo15.js` | iPad check, GM-42/46 |
| Fuel summary side panel | INTEGRATION | DEC-148 | `screen.js`, `r16.css` | iPad check |
| Exploded city / "what if" gesture | EXPLORATION | DEC-031, 086 | none | Your decision, GM-07 |
| Three motion-identity films | SUPERSEDED | DEC-145 by DEC-146 | `prototypes/_archive/motion-identity/` | Archived 15 Dec, kept for reference. No code imports it (checked 15 Dec); the 14 Dec note that its `film.js` supplies the map stage is outdated |

Prototypes without a row are unclassified. Mission Control lists every prototype folder; add a row here when you want one tracked.
