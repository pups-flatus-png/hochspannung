# Application Map

Which references and patterns inform each screen, component and phase. **Bold** = implemented or approved; plain = exploratory candidates; *open* = an unexplored opportunity no reference covers yet.

| Area | Screen / component | Informed by | Patterns | Open opportunities |
|---|---|---|---|---|
| Opening | Start sequence, logo, menu | REF-007, REF-008, REF-201, REF-017, REF-020 | P-M11 dive/iris, P-M06 hero carries over, P-M17 masked wordmark | Menu → table as one continuous move instead of a cut |
| Opening | Five candidate openings, each with its first tap (DEC-037, `prototypes/opening-studio/`) | Kit REF-034/011/001/017 · Instrument REF-032/207/033/021 · Poster REF-201/014/016/009/017 · Line-Outline-Body REF-007/004/003/202 · Current First REF-012/013/006/209/020 | P-M17, P-M06, P-M16, P-M02, P-M09, P-M11, LS25 | Chosen: Line-Outline-Body, built as a drawing (DEC-119) |
| Home menu | Wordmark, map caption | REF-201 | Logo as the G (DEC-036, impl in home.js + r16.css) | — |
| Setup | Mode blocks, company, map carousel | REF-007, REF-001 | P-M06 (chosen item stays while the next step builds) | *Company reveal as a poster in the refined primaries* |
| Gates | Round poster, phase gate | REF-007, REF-009, REF-201, REF-017, REF-018, REF-021 | **P-I09**, P-M07 tile cluster (DEC-016 pending), P-M16 poster shrinks into its slot, P-M17 wipe; Continue as an arrow shift (REF-021 #5) | Round square carries over between gates |
| Auction | Market row, bid panel, sale banner | REF-207, REF-205, REF-022, REF-024, REF-025 | P-I05 bid dial, "lighthouse" turn indicator, P-M22 stack landing, P-M21 FLIP after a sale, P-M16 card → detail, P-I15 pulse on a won plant | *Affordability shown on each plant before you bid* |
| Resources | Fuel ladders, plant storage | REF-011, REF-009 | **P-M07 `hop`**, P-I12 lift from the slot | Ripple on take-off on the 3D layer |
| Build | City placement | REF-001, REF-002, REF-005, REF-011 | **P-I01 Magnetic Lock**, **P-M03**, **P-M04**, **P-M13**, **P-I11** low camera | Cap/roof-rim lands last (P-M03) |
| Build | Route preview and cost | REF-105, REF-109, REF-112, REF-202 | **P-I02**, **P-M01** | P-I13 draw a route with a finger |
| Build | Network build-out (several cities) | REF-003 | P-M12 stagger, P-M02 | — |
| Power | Plants fire, cities light | REF-004, REF-006, REF-010, REF-209 | **P-M01**, **P-M05 (beam)**, P-M08 activation, P-M15 strike | Contracting rings; an idle "powered" state if it stays calm |
| Bureaucracy | Income, resupply | REF-203, Bible "payout as nightfall" | P-M01, P11 light is the reward | *Resupply as units arriving at the market* |
| Desk / HUD | Cash plate, company card, rival cards | REF-101, REF-204, REF-206, REF-018, REF-023, REF-024 | P-I07, P-I06 action rail, **P-M18 count-up**, P-I18 hold to preview a rival, craft rules (VISUAL_LIBRARY) | — |
| Win / stats | Four candidate endings and the notice before the last move (DEC-124, `prototypes/endgame-studio/`) | Elevation REF-007/003 · Load REF-201/009 · Balance REF-012/202 · Every Sheet REF-007/003 | P-M02, P-M06, P-M14, P-M17, P-M18 | Open: choice in GM-19; the ring-by-ring finale (DEC-010) is no longer the direction |
| Taps | Buttons, cards, toggles | REF-009, REF-010, REF-015, REF-021, REF-024 | **P-I03**, P-I04 geometric gesture, P-M19 icon swap, P-I15 pulse, P-M20 frequency damping | — |
| Icons | Fuel, phases, actions | REF-014, REF-016 | Shape alphabet | Fuel marks awaiting review |
| Board material | Plate, regions, sockets | REF-001, REF-023 | **P7–P9** | Coloured shadow test (REF-005); OKLCH lightness check of region pigments |
| Turn order | Order strip | REF-022 | **P-M07 `swap`**, P-M21 FLIP | — |
| Whole app | Viewport, layout | REF-023 | `dvh` audit | — |

**Luce studies (REF-032–034, all `exp`, studio `prototypes/luce/`):** Auction → LS04 bid dial detents, LS03 arm-then-commit Pass, LS28 bid pill at the toggle, LS16 bid turns red past cash, LS08 plant detail rises in its card. Resources → LS12 price ladder printed by its marker. Build → LS13 affordable sockets breathe, LS06 socket price per Step. Power → LS19 energy along the network, LS20 capacity builds then cities light. Bureaucracy → LS07 cash plate taken over, LS11 accelerating payout. Desk / HUD → LS10 figure and bar as one value, LS18 wake order, LS24 rival card turns to you, LS09 rival ground on their turn, LS25 round/phase dial, LS26 turn hand-over, LS27 phase plate answers Continue. Taps → LS02 cause before effect, LS17 only the next action blinks, LS21 conditions before Continue. Setup → LS15 one lit choice, LS22 company seats without bounce. Start → LS14 wordmark lit from within. Settings → LS01 lever switch, LS05 stepped selector. How to play → LS23 exploded city piece.

## Motion & Layout Studio proposals (2026-12-09, all exp)
`prototypes/motion-studio/index.html#<id>`: Opening `s-open` (P-M17 wordmark, living plate) · Mode `s-mode` (P-M16 plinth) · Map `s-map` (FLIP carousel) · Auction `s-auction` (P-M22 deal, flip, P-I05 dial) · Resources `s-res` (P-M07 hop with trail, P-M18) · Build `s-build` (P-M01 line draw, P-M03 lock) · Bureaucracy `s-bureau` (P-M08 burst, P-M31, P-M18 odometer) · Endgame `s-end` (P-M30 iris, P-M21 FLIP standings). Phase track uses P-M29 on every in-game screen.

## Contradictions and tensions to watch
- Dark-space references (REF-008, REF-006, REF-011) vs the light paper world: use their grammar on paper, never a dark resting scene.
- REF-004's all-blue palette and REF-208's gold vs the refined primaries: take motion, not colour.
- REF-013 arrived without a comment: confirm intent before using it.
- REF-025–031 are gallery sites: search tools, not references in themselves. Only REF-025 (hoverstat.es) carries an interaction idea (dial, focus-as-you-act). REF-031 fits a future landing page or store listing, not the game.
- REF-017–024 are web and marketing reels: take the technique, never the look. Hover effects need touch translations. REF-019 is a list of libraries; adding any of them needs your approval.
- REF-032–034 (Ferrari Luce): take behaviours only. No black leather ground, chrome, round automotive gauges or brand yellow; the studio's reference panes are neutral grey on purpose. The film's ceremony timings (2.5 s wake) are too slow for a turn-based board game: GM2 versions stay under ~700 ms unless they are a payoff.
