# Design Principles (consolidated, 2026-12-09)

These are the approved principles only. Each line names its source. Ideas that are still exploratory live in the libraries, not here.
**Governing text:** the seven principles and five validation questions in `/CLAUDE.md` ("Foundational Design Philosophy"). They are not repeated here. Every principle below refines one of them (shown as F1–F7).

## Precedence when using references
1. Your explicit instructions and approved decisions (`DECISION_LOG.md`).
2. Gameplay integrity, usability, performance (masterprompt; iPad targets).
3. GM2's established identity: the Foundational Design Philosophy plus the decisions above. *The Aesthetics Bible's identity (§2–4, §7) is superseded (DEC-003); its observations and ideas count only as references (level 5).*
4. Approved reference-derived principles (this file).
5. Exploratory references and experiments.

This nests inside the project hierarchy in `/CLAUDE.md`: on aesthetics the Foundational Design Philosophy wins; on rules and function the masterprompt wins.

## Screen and hierarchy
| # | Principle | Refines | Source |
|---|---|---|---|
| P1 | The world is the interface. The board fills the screen; the HUD lives on the edges and takes at most ~18 % of the short axis in landscape. | F1 | `references/PRINCIPLES.md` §1.1; REF-101, REF-111 |
| P2 | One decision at a time: exactly one primary action on screen. | F1 | PRINCIPLES §1.2; REF-114 |
| P3 | Preview before commit: cost, result and what remains are shown on the board before the player commits. | F1, F4 | PRINCIPLES §1.3; REF-105, REF-109; DEC-017 |
| P4 | Failure states are the most legible states, each with its own shape and wording. Illegal options are dimmed, not hidden, and say why in one line. | F4 | PRINCIPLES §1.4; Bible §7 |
| P5 | The game never rushes: Continue on every gate, no auto-advance by default, rival turns at Watch or Fast. | F6 | DEC-007, DEC-008 |
| P6 | Show the result, not the formula ("You pay 23 €"); the breakdown is one tap away. | F1 | Bible §7 (agrees with F1) |

## Material and light
| # | Principle | Refines | Source |
|---|---|---|---|
| P7 | Information as relief: rails raised, sockets recessed, borders as seams. Height and contact shadow make the map an object. | F3 | REF-001; DEC-011 |
| P8 | Matte, no specular hotspots, no bevel shading as decoration. | F3 | PRINCIPLES §3; REF-001 |
| P9 | Shadows follow height: wider, softer and lighter as a piece rises, crisp on contact. | F3, F6 | studio log 1 Dec; REF-005 |
| P10 | Energy arrives as light before matter responds: current runs along the route, then the city lights. | F5 | REF-004, REF-006; DEC-013 |
| P11 | Light is the reward. Powered things brighten; nothing grows bigger to celebrate. | F5 | Bible §6 (agrees with F5) |

## Colour, shape, type
| # | Principle | Refines | Source |
|---|---|---|---|
| P12 | Refined primaries carry function: identity, ownership, state. Never colour alone: pair it with a shape, emblem or pattern. | F4 | DEC-004; PRINCIPLES §2 |
| P13 | Red stays on controls and the plinth edge, never on the map. | F4 | DEC-020 |
| P14 | Lettering is set at fixed screen sizes and is never squeezed; text that does not fit is shortened, then iconised, then hidden. | F1 | DEC-019; HANDOVER design rules |

## Motion
| # | Principle | Refines | Source |
|---|---|---|---|
| P15 | Respond first (≤ 1 frame), then let the meaning play out. Input is never blocked by decoration; everything is skippable. | F6 | PRINCIPLES §5; GAME-FEEL §2.5 |
| P16 | Weight through sequence: heavy things land with a soft overshoot and settle; the identity part may land last. | F6 | DEC-013; REF-005 |
| P17 | Calm by default, juice only at payoff moments. Ambient motion never runs on the 3D board. | F5, F6 | PRINCIPLES §5; REF-113; MOTION-TILES §5 |
| P18 | Flat UI motion is kinetic geometry on a 400 ms beat: move, hold, move; clipped to its tile; at most a third of tiles moving. | F2, F6 | DEC-005, DEC-015; REF-009 |
| P19 | Reduced motion shows every finished state at once; no state change is ever motion-only. | a11y | PRINCIPLES §5; MOTION-TILES §6 |
| P20 | Silent. Every sequence emits a named `cue:` point and plays nothing. | — | DEC-002 |

## Superseded (kept so they are not revived by accident)
- `references/PRINCIPLES.md` §2 "painted miniature diorama" and warm key light → replaced by Bauhaus + porcelain/ivory + neutral grade (DEC-001, DEC-018).
- Aesthetics Bible §2–4: "night console", gold as the only signal, Orbitron/Barlow, dark default (DEC-003).
- Aesthetics Bible §6 "no bounce, overshoot or shake" → DEC-013 and DEC-009.
