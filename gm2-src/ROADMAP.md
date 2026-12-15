# Grid Master roadmap

The plan, one page. Tasks live in `../BACKLOG.md` (IDs `GM-nn`), decisions in `design-system/DECISION_LOG.md` (DEC-149 to 156 approved this plan), design states in `design-system/LIFECYCLE.md`, test results in `tests/out/gm-test-report.json`. Nothing is repeated here that is written there. Mission Control (`mission-control/index.html`) reads all of them.

## Vision
A premium digital strategy game with its own identity: Core Game Excellence, Signature Design & Experience, Strategic Depth, Intelligent Opponents, Platform & Longevity. iPad-only, landscape-first, Contemporary Bauhaus and Material Fidelity (`../CLAUDE.md`, `../grid-master-2-masterprompt.md`). Reference rulebook and edition: **not yet named** (see `RULES-MATRIX.md`, open question).

## Two permanent tracks (DEC-149)
- **Track A, Engineering:** rules, architecture, performance, devices, tests, deployment, AI, debt. Eligible tasks run in BATCH.
- **Track B, Creative Lab:** visual, motion, intro and ending, board and interaction concepts, Founders mechanics, experimental modes. Built as isolated prototypes under `prototypes/` (or a review studio). Never blocked by Track A. Reaches the game only with your approval **and** technical readiness; states in `LIFECYCLE.md`.

## Milestones
Status of a milestone = status of its tasks. Items without a `GM-` id are not in the backlog yet: add them when they are scheduled, not before.

- **2.1 Foundation** (Track A: verify and harden): GM-01, GM-08, GM-50 to GM-57; prepared for later: GM-58 to GM-62. Also GM-35, GM-36, GM-37, GM-48.
- **2.2 Signature Experience** (Track B into the game): GM-45 (grid on all phase screens), GM-38 (no-jump transitions), GM-49 (intro), GM-19/GM-31 (endgame finish), GM-07, motion language tokens, material pass with quality tiers, accessibility pass (DEC-155).
- **2.3 Intelligence:** AI benchmark results (GM-60), stronger auction, routing and endgame play, difficulty ladder by measured strength, think-time budget on the iPad, post-game analysis.
- **3.0 Founders Era** (by readiness, not by date, DEC-153): design and prototypes start now in Track B; engine hooks (GM-61) wait for the test command, the action log (GM-58) and a measured AI.
- **3.1 Connected:** architecture undecided (DEC-154); keep the engine deterministic and serialisable; first step is a spike, not a build.
- **4.0 Living World:** ambient world, live content, map tooling. Unscoped.

## Sprints
- **Current sprint (Sprint 01, Foundation), closing:** GM-50 to GM-57. Gates still open: (1) commits validated, (2) `hochspannung-staging` repository created, (3) first staging build published and reachable, (4) Safari and physical iPad verification (GM-51, GM-54, GM-63). Not complete until all four hold.
- **Next sprint (Sprint 02, preparation, not started):** continuing workstreams GM-62 (map data), GM-65 (rulebook compliance), GM-64 (flaky `na` test), GM-66 (performance); then GM-58 to GM-61, GM-35, GM-36, GM-37, GM-48.

## Dependencies that matter
- GM-51 before GM-54: no iPad check without a test channel.
- GM-54 before GM-66: optimisation targets come from iPad numbers.
- GM-53 before GM-58: engine changes need the test command first.
- GM-58 before GM-61: Founders hooks need replayable games.
- GM-60 before GM-61: abilities need a measured AI.
- GM-45 before GM-38: one grid before removing jumps.
- GM-59 before GM-58: the action log changes what is saved.

## Gates
- **Track A task:** unit and map tests green (`node tools/gm-test.mjs`), targeted check, build bump on release.
- **Track B design:** DISCOVER, EXPLORE, PROTOTYPE, your APPROVE, then IMPLEMENT, VALIDATE, RELEASE.
- **Milestone release:** iPad check by you (DEC-151), RELEASES.md line, your "Publish".

## Open decisions
GM-07 (exploded city), GM-09 (questionnaire), GM-38 picks, reference rulebook and edition, what to do with the untracked paths (GM-50), whether to lock the Bauhaus identity.
