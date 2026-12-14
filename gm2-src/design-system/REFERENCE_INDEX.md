# Reference Index (Design Reference System)

**Built 2026-12-09. 64 references.** One row each. To use the index, grep it by tag or ID, then open only the linked card.
Paths are relative to `gm2-src/`. Card = `design-system/references/<ID>.md`.

**Status:** `exp` exploratory · `appr` approved, not built · `impl` implemented (somewhere in the game or a prototype) · `part` partly implemented · `rej` rejected · `sup` superseded.
**Access:** `ok` the source is in the repo and inspectable · `notes` only the analysis exists here · `none` the source is not reachable (see the gaps below).

**Tag vocabulary** (extend it, don't invent synonyms):
`board` `map` `city` `build` `route` `power` `auction` `market` `resources` `setup` `opening` `transition` `gate` `poster` `win` `stats` `hud` `tap` `drag` `camera` · `material` `light` `shadow` `colour` `type` `shape` `icon` `texture` · `motion` `timing` `easing` `stagger` `overshoot` `loop` · `tactile` `ceremony` `ambient` `perf` `a11y`

## A. User-supplied references (source in repo)

| ID | Title | Tags | Status | Access | Card |
|---|---|---|---|---|---|
| REF-001 | Tactile map plates (6 stills) | map board material tactile shadow | impl | ok | [card](references/REF-001.md) |
| REF-002 | House placement stills: light cube, stacked floors, low-poly | build city material colour | part | ok | [card](references/REF-002.md) |
| REF-003 | Flat isometric tile build-out loop | build city stagger motion loop | part | ok | [card](references/REF-003.md) |
| REF-004 | Blueprint world: light travels, materialises | build route power light motion | impl | ok | [card](references/REF-004.md) |
| REF-005 | Clay houses: unfold, roof rim lands last | build city overshoot shadow tactile | part | ok | [card](references/REF-005.md) |
| REF-006 | Powered city: rings contract, beam falls | power city light loop ambient | part | ok | [card](references/REF-006.md) |
| REF-007 | Bauhaus title sequence: hero carries over | transition gate poster opening material | exp | ok | [card](references/REF-007.md) |
| REF-008 | Dive into the network (electrons, iris) | transition opening route power camera | exp | ok | [card](references/REF-008.md) |
| REF-009 | Bauhaus tile grid (Boyarhinova) | tap transition loop shape timing | part | ok | [card](references/REF-009.md) |
| REF-010 | Geometric activation burst | tap power ceremony shape | exp | ok | [card](references/REF-010.md) |
| REF-011 | Haptic pillar: cube lifts, ripple, recess | tactile city resources board | part | ok | [card](references/REF-011.md) |
| REF-012 | Dots assemble into a word | stats win stagger | exp | ok | [card](references/REF-012.md) |
| REF-013 | Quantised dot grid scan | stats transition loop | exp | ok | [card](references/REF-013.md) |
| REF-014 | Bauhaus elements (12 shapes) | shape icon | exp | ok | [card](references/REF-014.md) |
| REF-015 | Shape catalogue (42 tiles) | shape tap transition | exp | ok | [card](references/REF-015.md) |
| REF-016 | Red/blue overprint | colour shape route | exp | ok | [card](references/REF-016.md) |
| REF-017 | Reel: 7 hero sections (kopp) | opening transition poster type motion | exp | ok | [card](references/REF-017.md) |
| REF-018 | Reel: 20 motion design effects | motion timing easing overshoot transition type stats | exp | ok | [card](references/REF-018.md) |
| REF-019 | Reel: 5 UI/animation libraries (sites read 2026-12-09) | motion tap hud perf | exp | ok (4 of 5 sites read; motion-primitives via GitHub) | [card](references/REF-019.md) |
| REF-020 | Reel: AI-generated motion piece | motion light opening stats ceremony | exp | ok | [card](references/REF-020.md) |
| REF-021 | Reel: 11 buttons (kopp) | tap hud motion shape | exp | ok | [card](references/REF-021.md) |
| REF-022 | Reel: 19 landing-page web effects | motion stats hud transition map | exp | ok | [card](references/REF-022.md) |
| REF-023 | Reel: 10 niche design hacks | colour shape hud a11y perf | exp | ok | [card](references/REF-023.md) |
| REF-024 | Reel: 10 UI/UX tips | tap motion hud a11y timing | part | ok | [card](references/REF-024.md) |
| REF-025 | hoverstat.es: alternative web design (interaction feed) | tap motion type opening | exp | ok (listing) | [card](references/REF-025.md) |
| REF-026 | landing.love: landing-page gallery | — | exp | none (403) | [card](references/REF-026.md) |
| REF-027 | siteinspire: curated web design showcase | type shape poster | exp | ok (listing) | [card](references/REF-027.md) |
| REF-028 | minimal.gallery: minimal web design inspiration | type hud shape | exp | ok (listing) | [card](references/REF-028.md) |
| REF-029 | Dark Mode Design: dark website gallery | colour light | exp | ok (listing) | [card](references/REF-029.md) |
| REF-030 | Land-book Motion: animated landing pages | — | exp | none (403) | [card](references/REF-030.md) |
| REF-031 | One Page Love: one-page website gallery | hud stats | exp | ok (listing) | [card](references/REF-031.md) |
| REF-032 | Ferrari Luce interface film (official, LoveFrom) | tap tactile light motion timing easing stats ceremony hud | exp | ok (frames 1 + 10 fps) | [card](references/REF-032.md) |
| REF-033 | Ferrari Luce hands-on (PRNDL) | tactile tap hud | exp | ok (frames; audio not transcribed) | [card](references/REF-033.md) |
| REF-034 | Ferrari Luce exhibition b-roll (exploded parts) | material shape texture | exp | ok (frames) | [card](references/REF-034.md) |
| REF-035 | Plant landing on a snug plinth (4 stills) | board city build material shape tactile shadow light | part | ok | [card](references/REF-035.md) |
| REF-036 | "Abstract Figures" motion film (Defrance, Le Masson) | motion shape geometry shadow colour | exp | ok (frames at 3 and 10 fps) | [card](references/REF-036.md) |

## B. Researched library (analysis in `references/REFERENCES.md`, no captures)

All are `notes` access: the facts come from web summaries, not measured footage.

| ID | Title | Tags | Status | Section |
|---|---|---|---|---|
| REF-101 | Scythe: Digital Edition | hud board tactile | appr | REFERENCES §A |
| REF-102 | Terraforming Mars digital | board motion hud | appr | §A |
| REF-103 | Wingspan digital | motion stagger overshoot | appr | §A |
| REF-104 | Root digital | camera a11y | appr | §A |
| REF-105 | Spirit Island digital | hud route | impl | §A (preview before commit) |
| REF-106 | Everdell digital | hud board | appr | Phase 2 refresh |
| REF-107 | Townscaper | build overshoot city | impl | §B |
| REF-108 | Dorfromantik | build light colour | sup | §B (painted look dropped) |
| REF-109 | Islanders | build route hud | impl | §B (cost before placing) |
| REF-110 | Mini Metro / Mini Motorways | route map drag | part | §B |
| REF-111 | Frostpunk 2 | hud a11y | appr | §B |
| REF-112 | Cities: Skylines II info views | map build | impl | Phase 2 refresh |
| REF-113 | Juice It / Don't Juice It (GDC) | motion ceremony | appr | §C |
| REF-114 | Game UI Database | hud gate | exp | §C |
| REF-115 | three.js / WebGPU on iPad | perf | appr | §D |
| REF-116 | Stylised outlines and shading | material light perf | exp | §D, Phase 4 refresh |
| REF-117 | Mobile bloom (dual filter) | light perf | appr | Phase 4 refresh |
| REF-118 | Stylised coast water | map material | exp | Phase 4 refresh |
| REF-119 | ENTSO-E and Swissgrid schematics | map route | part | §F |
| REF-120 | Nordic village lighting presets | light | exp | §E |

## C. Aesthetics Bible clusters (Claude Doc, 2026-11-18; source images not reachable)

The analyses are in the [Aesthetics Bible](https://claude.ai/artifact/TVBJguxXimNfwx7e3xddzK) §1, §5, §6 and §8. Its 95 source images were uploads to a claude.ai project, and **none of them is in this repo**. Card: [REF-2xx](references/REF-2xx-aesthetics-bible.md).

| ID | Cluster | Tags | Status |
|---|---|---|---|
| REF-201 | A · Modernist energy posters | poster colour texture ceremony | exp |
| REF-202 | B · Diagrams and transit maps | map route type | part |
| REF-203 | C · Isometric systems | board power | exp |
| REF-204 | D · Instrument and HUD | hud type | sup |
| REF-205 | E · Quiet monochrome | ambient motion icon | exp |
| REF-206 | F · Tabletop and product UI | hud tap market | exp |
| REF-207 | G · Devices and dials (Braun) | tap hud shape tactile | exp |
| REF-208 | H · Art Deco gold | ceremony win | sup |
| REF-209 | I · Raw current | power light ceremony | exp |

## Gaps and duplicates

- **Unreachable:** the Aesthetics Bible's 95 source files (REF-201–209). If you want them inspected, drop them into `design-system/references/_private/bible/`.
- **Never captured:** the gameplay footage for REF-101–104 (YouTube blocks yt-dlp here). The ask from `GATE-2.md` still stands: about 2 minutes each of Scythe, TM and Wingspan recorded on your iPad.
- **Reels REF-017–024 (added 2026-12-09):** sources stay in `~/Downloads/`; move them to `studio/refs/motion/` if you want them kept with the others. Audio was not transcribed (no speech-to-text installed); captions were read instead. Links promised in the reels ("comment HERO/BUTTON") and the sites in REF-019 were not opened at first; they were read on 2026-12-09 (see the REF-019 card and the Motion & Layout Studio). REF-017's item 7 is cut off by the end of the recording.
- **Gallery links REF-025–031 (added 2026-12-09):** only each site's home page was read; the sites they feature were not opened. landing.love (REF-026) and land-book.com/motion (REF-030) refuse automated reading (403): send screenshots or recordings.
- **Duplicates:** the three `ScreenRecording_11-24-2026 …mov` files in the project root are copies of `studio/refs/motion/03-*` (same size and duration). `…22-41-43_1 2.mov` duplicates `…22-41-43_1.mov`.
- **Not git-ignored:** `studio/refs/` holds third-party material and is untracked but not ignored. Committing it by accident would break the "no third-party images in the repo" rule in `references/REFERENCES.md`.
