# Grid Master (Bauhaus) — Founders' Era context

**Audience:** an external game designer developing the Founders' Era expansion.
**Read from:** the code and project records on 2026-12-10, branch `gm2-bauhaus`, commit `26d72ea` (build `1796929721a`, "Plant deck on the table with a visible draw").
**Status labels used throughout:**

| Label | Meaning |
|---|---|
| **[IMPL]** | In the shipping game today; verified in code. |
| **[APPR]** | Approved by the owner (logged as a `DEC-###`), not necessarily built. |
| **[SPEC]** | Written down in a spec or an earlier version, not built in this game. |
| **[OPEN]** | Unresolved: a decision is needed before building. |

> **The short version for Founders' Era:** the six companies exist as *identities* (name, colour, mark, a bonus line, a malus line, a strategy blurb) and are shown in setup and on the player's cards. **The rules engine applies none of these abilities.** In this game Founders' Era is cosmetic today. A complete ability-and-strategy system was built and balance-tested in the older "night" version of Grid Master (v293), and that spec (`hochspannung/ROSTER.md`) is the closest thing to a ruleset. The owner's current priority is Classic (DEC-078: "Founders Era stays as it is; all work goes into Classic").

---

## 1. Version and architecture

### 1.1 Where things are

| Item | Value |
|---|---|
| Repository | `github.com/pups-flatus-png/hochspannung` |
| Branch / commit | `gm2-bauhaus` @ `26d72ea` (pushed to both `gm2-bauhaus` and `main` when released) |
| Live URL (GitHub Pages) | https://pups-flatus-png.github.io/hochspannung/gm2-src/game15.html |
| Entry page | `gm2-src/game15.html` (PWA: `manifest15.webmanifest`, service worker `sw15.js`) |
| Build stamp | `gm2-src/version15.js`: `GM2_BUILD`, `GM2_NOTE` (shown in the menu; names the offline cache) |
| Local dev server | `python3 -m http.server`-style static serving of `gm2-src/` (the team uses port 8795) |
| Target | iPad only, landscape first, portrait fully playable (DEC-006). Laid out on a fixed 1180 × 820 stage that is scaled to fit the screen (`page.js` `fit()`). |
| Build step | None. Plain ES modules, no bundler, no framework, no dependencies. |
| Sound | None, by decision (DEC-002). Sequences emit named `cue:` points only. |

> `gm2-src/HANDOVER.md` describes the *previous* single-file Grid Master 2 (`gridmaster2.html`, dark "night" look, Orbitron/Barlow). That identity is superseded (DEC-003). The Bauhaus game described here lives in `gm2-src/bauhaus/r15/`.

### 1.2 Layers

```
game15.html ─ page.js (fit to screen, review URL params)
   └─ game.js           game flow: start → setup → round poster → 4 phase screens → … → endgame; save/resume
        ├─ home.js       title poster → home menu (Continue, New game, Quick start, Daily, Scenarios, How to play, Stats, Settings)
        ├─ start.js      setup wizard (6 steps), promo sheet, quick/daily/scenario starts
        ├─ screen.js     one in-game screen per phase: HUD, desk, plant market, fuel market, build list, power; rival playback
        │    ├─ board15.js + gl15.js   the 3D board (own WebGL2 renderer, no three.js)
        │    ├─ promo15.js             promo cards (cards, chips, reminder popover)
        │    └─ ai15.js                rival AI (levels × personas)
        ├─ moments.js    posters and payoff moments (round poster, Step 2/3, finale iris)
        ├─ endgame15.js  results and statistics poster
        ├─ tokens.js     palette, companies (CO_BH), fuels, plant art, phases, marks
        ├─ maps.js / mapdata.js   the 19 maps (names, regions, rules text, outlines) / the chosen map's data
        ├─ i18n.js       English first, German complete (DEC-087)
        └─ scen18.js     scenarios
studio/play.js  ─ createController(): bridges the engine and the HUD (view model, AI turns, event log)
engine/engine.js ─ the rules: pure, deterministic, seeded; createEngine(MAP) → { newGame, validate, apply, actor, queries }
engine/maprules.js ─ per-map rule flags (MAP_RULES)
```

**Data flow.** The HUD never changes state itself. Every commit becomes an engine action → `validate(S, pid, action)` → `apply(S, pid, action)` → typed events (`PlantDrawn`, `PlantWon`, `BidPlaced`, `StepChanged`, `GameEnded`, …). The screen animates from those events. AI turns go through the same `validate/apply` path.

**Persistence (localStorage).** `gm2-14-save` (one saved game: engine state + config), `gm2-14-prefs` (settings), `gm2-14-stats` (records, scenarios, daily), `gm2-15-next` (a new game on another map, carried across a reload), `gm2-18-guide` (guided first game). Changing maps reloads the page, because the map's data is resolved at import time (`mapdata.js`).

### 1.3 Review URL parameters (useful for a designer)

`game15.html?auto=classic|founders` starts a game straight away; `&map=fr|kr|…`; `&players=2..6`; `&level=easy|normal|hard|expert`; `&at=auction|bid|resources|build|power|end&r=N` plays forward to that moment; `&promos` turns all promo cards on; `&guide=0|1`; `&lang=de`; `&seed=N`; `&reduced=1` (reduced motion).

---

## 2. Game mechanics (as the engine plays them) [IMPL]

The base game is a faithful digital Power Grid (Recharged rules). Everything below is in `engine/engine.js`.

### 2.1 Round structure

| Order | Phase (UI name, shape) | Engine FSM state(s) | What happens |
|---|---|---|---|
| 1 | Turn order | — | Ranked by cities connected, ties by the biggest plant. |
| 2 | **Auction** (circle) | `SELECT`, `BID`, `DISCARD` | In turn order each player may open an auction on one plant from the current market or pass. Bids go round clockwise; the winner pays. Over the plant limit → discard one. Round 1: everyone must buy. |
| 3 | **Resources** (square) | `BUY` | Reverse turn order. Buy fuel at the market price ladder; storage = 2× each plant's need. |
| 4 | **Build** (triangle) | `BUILD` | Reverse turn order. Pay connection cost (shortest path over links) + city slot cost. |
| 5 | **Power** / Bureaucracy (diamond) | `BUREAU` | Burn fuel, power cities, collect income; market resupply; plant market update. |
| — | Game over | `OVER` | Ranking. |

### 2.2 Numbers

| Rule | Value (code) |
|---|---|
| Start money | 50 € each (`newGame`) |
| Income by cities powered (0…20) | `PAY = [10, 22, 33, 44, 54, 64, 73, 82, 90, 98, 105, 112, 118, 124, 129, 134, 138, 142, 145, 148, 150]` |
| City slot cost (1st / 2nd / 3rd company) | `SLOT_COST = [10, 15, 20]`, opened by Step 1 / 2 / 3 |
| Plant limit | 3 (4 in a 2-player game, Recharged) |
| Per player count `RULES_N` | 2p: Step 2 at 10 cities, end at 21, 3 regions, remove 8 plants · 3p: 7 / 17 / 3 / 8 · 4p: 7 / 17 / 4 / 4 · 5p: 7 / 15 / 5 / 0 · 6p: 6 / 14 / 5 / 0 |
| Resupply | `RESUPPLY[players][fuel] = [step1, step2, step3]`; many maps override it |
| Plant market | 4 current + 4 future (sorted); the deck is visible as a face-down pile with a count (DEC-097) |
| Step 3 | The Step 3 card (`STEP3 = 99`) sits under the deck; drawn in Auction it is held until the phase ends |
| End and winner | Game ends when someone reaches the end count in Build. Winner: most cities **powered** in the last round, then money, then cities (`rankPlayers`). |

### 2.3 Actions (the whole input surface)

`PASS`, `OPEN {plant, bid}`, `RAISE {bid}`, `DROP`, `DISCARD {plant}`, `BUY {cart, side}`, `BUILD {cities[]}`, `POWER {plants[], sell}`, and for promo cards `XRAISE`, `XDROP`, `SUBPICK`. Every action is validated with a one-line reason when refused (e.g. "raise above cash", "round 1: you must buy a plant"). The HUD shows these reasons; illegal options are dimmed, not hidden (P4).

### 2.4 Map-specific rules [IMPL]

19 maps, all with their official special rules, driven by flags in `engine/maprules.js` (DEC-052). The in-game Rules banner states exactly what is played.

| Map | Special rules (titles as the in-game Rules banner shows them) |
|---|---|
| Germany `de` | none: the base game |
| France `fr` | The Centre is always in play · More uranium from the start |
| Italy `it` | Nuclear phase-out |
| North America `na` | Natural gas instead of garbage · Round 1 order stays |
| Europe `eu` | Natural gas instead of garbage · No discount, hard market |
| Australia `au` | Uranium mines instead of nuclear plants · Uranium is sold, not bought (player chooses Sell / Hold, DEC-054) · General connection |
| Brazil `br` | All garbage plants stay in |
| Baden-Württemberg `bw` | Auction first, then turn order · Nobody buys, two plants go · Cities across the border · Step 2 comes earlier · No discount |
| Benelux `bx` | Eco plants arrive early · Faster market |
| Central Europe `ce` | Nuclear only with cities in Czechia, Slovakia or Hungary · Garbage discount in Vienna |
| China `cn` | Ordered plant deck · A single market · Refills only at round end · No discount, nothing outdated |
| Spain & Portugal `es` | No nuclear power from Portugal alone · Eco plants from Step 2 |
| India `ind` | One unit at a time, price limit · Power outage · Garbage plants burn more |
| Japan `jp` | Six starting cities · One free jump · Small cities |
| Korea `kr` | Two resource markets (South and North side by side, DEC-076/095/096) · Uranium only in the South |
| Northern Europe `ne` | No nuclear power from Norway or Denmark · Regional plants |
| Québec `qc` | Eco plants are protected |
| Russia `ru` | Small plant market · First pass removes a plant · No discount |
| UK & Ireland `uk` | Two islands, two networks · No nuclear power from the Republic of Ireland alone · Step 3 comes earlier |

### 2.5 Promo cards [IMPL]

Nine cards (`PROMOS` in the engine, DEC-057/074/091), off by default, chosen one by one in setup: Flux generator 33⅓, Substation, Amusement park, Supply contract, Warehouse, and four more events and standing rules. Kinds: *Power plant*, *Auctioned, yours to keep*, *Event, once*, *Standing rule* (`promo15.js` `KIND`). They are shuffled into the deck (never on top). They are the **existing precedent for adding rules on top of Classic** (see §9).

### 2.6 Modes beyond a standard game [IMPL]

Quick start (Germany, 4 players, Expert; DEC-083), Daily challenge (seeded), Records per map, Hot-seat for several people on one iPad (DEC-086), Scenarios (`scen18.js`: *Green turn* on Benelux, *Late starter* on Germany with −30 €, *No nuclear* on France against Expert). A scenario is `{ map, players, level, setup(S) → S, check(S, C) → {ok, why} }`: a model for asymmetric starts.

### 2.7 AI [IMPL]

`bauhaus/r15/ai15.js`. Uses only the public engine API (`queries`, `validate`, `apply`); deterministic (seeded hashed noise).

- **Levels:** Easy, Normal, Hard, Expert. Weights include plant valuation, cash reserve, noise, build greed and end awareness. Hard and Expert also plan, valuing a plant by face value scaled to the capacity the next two build phases can use, plus an income edge, end-count capacity and fuel scarcity (DEC-055, DEC-080).
- **Personas:** Builder, Hoarder, Eco fan, Blocker. Each rival gets one, assigned by seed hash. Personas tilt the weights. By decision they are **not recognisable in play**; their reasoning is shown only after the game (DEC-080).
- **Founders' Era:** the AI knows nothing about company abilities. The night-version simulation found the same limit: its rivals "don't plan around their abilities".

---

## 3. Game state, data model, extension points [IMPL]

### 3.1 Engine state `S` (from `newGame`)

```js
S = {
  seed, rng,                        // mulberry32; all randomness flows through S.rng
  n, step: 1|2|3, round, phase: 'auction'|'resources'|'build'|'bureau'|'end',
  fsm: ST.*,                        // SELECT | BID | DISCARD | BUY | BUILD | BUREAU | OVER
  order: [pid…], seq, seqIdx,       // turn order and the current sub-order
  market: [plant…], deck: [plant…], // plant market (current + future) and draw pile
  resMarket: { coal, oil, garbage, uranium },   // (+ a second market on Korea)
  regions: [regionId…], discount, auc, xauc, xq, subPick, step3Pending, ranking,
  promos: [key…],
  players: [{
    id, name, co,                   // co = company key ('kohle'…); a LABEL only, read by no rule
    ai: null|'easy'|'normal'|'hard'|'expert',
    money, plants: [plantNo…], pool: { coal, oil, garbage, uranium },
    cities: [cityId…], links: [[a,b]…], done, lastPowered, sub
  }]
}
```

### 3.2 Engine API

`createEngine({ id, ...mapData })` → `{ PLANTS, CAP, PRICES, CITY, ADJ, X (map rules), newGame(cfg), validate(S,pid,a), apply(S,pid,a) → events, actor(S), queries: { buyable, buyN, minBid, buyCost, nextPrice, caps, canHold, supply, buildOptions, powerOptions, bestPower, capacity, cityCount, maxCities, activeIds, rankPlayers, linkPath, mustBuyR1, rules, canOwn, held, resupply, openSlots, … } }`.

Every price the player pays is computed in a few places: `minBid`/`RAISE` (plant price), `buyCost`/`nextPrice` (fuel), `buildOptions` + `linkPath` (connection + slot), `powerOptions` (burn and income). **These are the hooks where company and strategy modifiers would apply** (see §9).

### 3.3 Controller and view model

`studio/play.js` `createController(cfg)` → `C = { E, Q, ES (state), humans: Set, log, view() }`. `C.view()` gives the HUD a flat snapshot: `round, step, phase, order, active, done, players[{id, co, name, human, ai, money, cities, links, plants[{n, store}], pool, lastPowered}], avail, plantMarket{current, future}, since, discount, fsm, over, ranking`. The company of each seat comes from setup (`[me, ...rivals]`). The controller's default roster order is `['kohle','eco','petro','atom','netz','recy']`.

### 3.4 Company data (`tokens.js` `CO_BH`) [IMPL]

| Key | Name | Ini | Colour | Mark | Bonus (shown) | Malus (shown) |
|---|---|---|---|---|---|---|
| `kohle` | Kohle & Stahl | KS | brown `#7A4A2A` | square | Coal and hybrid plants store 3× fuel | Eco plants +2 € |
| `eco` | EcoStar | ES | green `#1D7F55` | half-disc | Renewable plants −3 € | Coal +1 € per purchase |
| `petro` | Petronord | PN | blue `#1E4D9F` | circle | Oil −1 € per purchase | Uranium +1 € per unit |
| `atom` | Atomix | AX | yellow `#F1BE00` | diamond | Uranium plants −6 €, uranium −1 € per unit | Oil plants +2 € |
| `netz` | Netzbau | NB | red `#D7301F` | cross | One connection up to 3 € free each round | Every plant +1 € at auction |
| `recy` | Recycla | RC | orange `#E26B12` | triangle | Garbage plants −2 € | Uranium plants +3 € |

Each entry also has a one-sentence `strategy` blurb. In Classic (`MODE.classic = true`) the same six seats are called by colour (Brown, Green, Blue, Yellow, Red, Orange) and use a plain mark. **The malus lines are proposals** (BAUHAUS-BRIEF) and are not in the night-version spec (§7.2).

---

## 4. UI/UX architecture [IMPL]

### 4.1 Flow

```
Title poster (tap) → Home menu
   ├─ Continue (saved game → round poster marked "Continue <phase>")
   ├─ New game → Setup: 1 Game (Classic | Founders' Era) → 2 Colour / Company → 3 Players (+ people on this iPad)
   │             → 4 Map (plinth rail of 19 maps, rules listed) → 5 Regions (tap on the map) → 6 Difficulty (+ promo cards) → Start
   ├─ Quick start · Daily · Scenarios
   └─ How to play · Statistics · Settings (panels over the menu)
Round poster (Continue) → Auction → Resources → Build → Power → (round poster) … → Finale (iris from the winner's first city) → Endgame poster
```

Every gate waits for **Continue**; nothing auto-advances (P5, DEC-007). Rival turns play at Watch or Fast (DEC-008). Undo of your last move is available until a rival has moved after you (DEC-077).

### 4.2 The game screen (landscape, 1180 × 820 stage)

- **Left column (the desk, ~600 px):** phase rail (round square + Auction / Resources / Build / Power), the phase title, the phase's working area (plant market, fuel ladders, build list, power plants), your mat (company mark, name, income, cities, power-for, the yellow **cash plate**, your three plant slots with their fuel), and one primary key at the bottom (P2: one primary action on screen).
- **Right (the world):** the player bar (seats in turn order; tap a seat for that rival's card), the menu, then the **Market**, **Race** and (on maps with rules or with promos) **Rules** buttons in one row (DEC-058), the whole-map button, and the 3D board edge to edge (P1).
- **Panels** (company card, rival card, Market banner, Race banner, Rules banner, menu) open out of the key that called them, never overlap each other (DEC-042), and fold on the next tap.
- **Portrait:** same components, stacked; fully playable (DEC-006).
- **Guided first game:** one sentence per phase plus a yellow arrow on the next tap (DEC-084).

### 4.3 Where Founders' Era shows today [IMPL]

| Place | What | Code |
|---|---|---|
| Setup step 1 | Two big blocks: *Classic* ("The board game's rules, nothing added. Companies are colours.") and *Founders' Era* ("Lead a company with its own story, a bonus and a…") | `start.js` `MODES` |
| Setup step 2 | Six company identities: mark, name, story, bonus, malus | `start.js` |
| Company card (tap your mark) / rival card (tap a seat) | Block `Founders' Era · <tag>`, bonus with ▲ and ability icon, malus with ▼ | `screen.js` `coCard`, `.cc7-bm` |
| Your mat | One line ▲ bonus, one line ▼ malus | `screen.js` `.mat-bm` |
| Endgame poster | Company initials in the marks, short company names | `endgame15.js` |

There is **no** moment in play where an ability triggers, no price shown with a discount, no Step-change upgrade choice, and no rival "watch" hint.

### 4.4 Interaction patterns in force

Respond within one frame (P-I03), preview before commit (P-I02, P3), dimmed-not-hidden with a one-line reason (P-I08), Continue on every gate (P-I09), Watch/Fast (P-I10), player-owned camera (P-I11), pulse to confirm (P-I15), response budget ≤ 400 ms (P-I19), undo before commit (P-I14), bidding with −1 / +1 / +5 keys (DEC-066), taps ≥ 44 pt and no precision taps on the map.

---

## 5. Design system [IMPL unless marked]

**Governing text:** the seven principles of *Contemporary Bauhaus & Material Fidelity* (repo `CLAUDE.md`): form follows function, geometric reduction, material fidelity, functional colour, light as a functional material, mechanical and tactile honesty, unity of art and technology. "Design a collectible Bauhaus architectural object first. Bring it to life digitally second." Avoid generic minimalism, photorealism, ornamental luxury, sci-fi and video-game spectacle.

### 5.1 Colour (`tokens.js` `PAL`)

| Token | Hex | Use |
|---|---|---|
| paper / paper2 / paper3 | `#EEEDE8` / `#E3E0D7` / `#D5D1C6` | ground, panels, insets (paper cooled in DEC-088) |
| stone / grey | `#B3AD9F` / `#6A665F` | empty slots, secondary text |
| ink / ink2 | `#161616` / `#3A3936` | type, frames, hard shadows |
| red | `#D7301F` | **controls only** (primary key, active phase, plinth edge); never on the map (DEC-020) |
| yellow | `#F1BE00` | cash plate, guide arrows |
| blue · green · orange · violet · brown | `#1E4D9F` · `#1D7F55` · `#E26B12` · `#653C93` · `#7A4A2A` | companies; fuel |

Fuel is fixed: coal = ink briquette, oil = blue barrel, garbage = yellow bale, uranium = red rod (`RES_BH`, `fuel()`). Identity is **never colour alone**: always colour + shape/mark (P12). No colour-blind mode (DEC-089), so the shape pairing carries that job.

### 5.2 Type (`r9.css`)

Display `--f-d`: Futura (fallbacks Futura PT, Century Gothic), weight 700. Text `--f-t`: Barlow 500/600/700. Numbers `--f-n`: IBM Plex Mono 600, tabular. Labels are 13 px Barlow 600, uppercase, +.08em. Lettering sits at fixed sizes and is never squeezed. Text that doesn't fit is shortened, then iconised, then hidden (P14); a long city name on the build key steps down to 60 % at most (DEC-093).

### 5.3 Geometry, elevation, material

- **Flat layer (UI, posters):** ink frames, hard offset shadows (no blur), square corners, Bauhaus shapes: circle, square, triangle, diamond, half-disc, cross. Keys sink about 4 px on press and red keys close their shadow (P-I19).
- **3D layer (board):** an ivory mineral-composite plate with dark walls, region slabs with seams, recessed sockets, ceramic city podiums with the name lettered on the front face (DEC-044/049), flush filament links, and a cost on a round terminal. Regions out of play sink, staying light ivory (DEC-094). Materials are matte with no specular hotspots (P8), shadows follow height (P9), and the look comes from a product-photography key light with a neutral grade (DEC-018).
- **Two layers never swap roles:** posters and UI stay flat; the board stays tactile.

### 5.4 Motion (`MOTION_LIBRARY.md`, `GAME-FEEL.md`)

Respond first, then meaning (P15); weight through sequence with soft overshoot on landing (P16, DEC-013); calm by default, with juice only at payoff moments and no ambient motion on the board (P17). Flat motion is kinetic geometry on a 400 ms beat (P18), reduced motion shows end states (P19), and everything is skippable. Signature moments:

- the **Magnetic Lock** (a city rises from its socket and seats);
- **light travels, then matter responds** (current runs the route, then the city lights; P-M01);
- the plant deck draw (DEC-097);
- fuel falling and stacking into the market (DEC-059);
- the finale iris (DEC-070);
- Power at dusk (DEC-050/063).

### 5.5 Haptics

"Haptic" in this project means **felt through motion, light and shadow**. iPadOS Safari has no vibration API, and the game is silent. `relief15.js` `tick()` calls `navigator.vibrate` where it exists (Android) and otherwise uses the iOS 18 switch-tick trick inside a user gesture. Design for visual and kinetic feedback only.

---

## 6. Design references and decisions

Everything lives in `gm2-src/design-system/`:

- `REFERENCE_INDEX.md`: about 100 references, each with a card in `references/`;
- `DESIGN_PRINCIPLES.md`: P1–P20;
- `MOTION_LIBRARY.md`: P-M01–31;
- `INTERACTION_LIBRARY.md`: P-I01–26;
- `VISUAL_LIBRARY.md`;
- `APPLICATION_MAP.md`;
- `DECISION_LOG.md`: DEC-001–097.

**Precedence when using references:** owner decisions → gameplay, usability, performance → GM2 identity → approved reference principles → exploratory references.

### 6.1 Approved and implemented (most relevant)

- **P1** The world is the interface; the HUD takes at most ~18 % of the short axis.
- **P2** One decision at a time.
- **P3** Preview before commit.
- **P4** Failure states are the most legible states.
- **P5** Never rush.
- **P6** Show the result, not the formula.
- **P7–P9** Information as relief; matte; shadows follow height.
- **P10–P11** Energy arrives as light; light is the reward.
- **P12–P14** Colour plus shape; red off the map; fixed type sizes.
- **P15–P20** Motion rules; silent.
- DEC-027 one shared interaction system.
- DEC-042 banners never overlap.
- DEC-058 Market / Race / Rules in one row.
- DEC-066 bid keys.
- DEC-077 undo.
- DEC-080 rivals stronger but personalities not recognisable.
- DEC-084 guided first game.

### 6.2 Rejected or superseded (do not revive)

| Item | Why |
|---|---|
| Night control room: dark default, gold as the only signal, Orbitron/Barlow (DEC-003) | Replaced by Bauhaus on light paper. **This includes the night version's Founders' Era emblems and plates (hexagon, shield, star, octagon, line signatures).** |
| Painted diorama, warm key (DEC-001/018) | Neutral grade instead. |
| Bid dial / detent wheel (LS04, P-I05) | −1 / +1 / +5 keys (DEC-066). |
| Price plates on the map (DEC-035) | List names and prices; map shows cities and routes. |
| Red stamp "Market open" (DEC-022) | Removed. |
| Colour-blind mode (DEC-089) | No; shape pairing instead. |
| Hero reveals 1, 5, 7 (DEC-029) | Rejected. |
| Excluded looks | Liquid, glitch, CRT, holographic, chrome, glass, flow fields. |

### 6.3 Exploratory (`exp`) with Founders relevance

- The APPLICATION_MAP lists *"Company reveal as a poster in the refined primaries"* (setup) as an **open opportunity**.
- P-I18 press-and-hold to preview a rival.
- P-M28 "housing taken over" (a shared instrument changes ground for the active mode). It could carry an ability trigger on the cash plate.
- P-M08 activation burst.
- The shape alphabet (VISUAL_LIBRARY), still awaiting review.

---

## 7. Founders' Era: everything that exists

### 7.1 Status at a glance

| Aspect | Status | Where |
|---|---|---|
| Mode choice Classic / Founders' Era in setup | **[IMPL]** | `start.js` |
| Six company identities (name, initials, colour, mark, story) | **[IMPL]** | `tokens.js` `CO_BH` |
| Bonus and malus lines on setup, company card, mat | **[IMPL]** (display only) | `screen.js` |
| Roster of six companies | **[APPR]** final (owner, 22 Nov 2026, ROSTER.md) | — |
| Engine applying abilities | **[OPEN]**: not built | `engine.js`: `p.co` is never read by a rule |
| Step I / Step II+ ability versions | **[SPEC]** ROSTER.md | night version v293 |
| Strategies (six, with start money, bonus, drawback) | **[SPEC]** ROSTER.md ("kept as they are", owner) | night version v252–v293 |
| Upgrade at Step II and III (soften drawback or strengthen bonus by 1 €) | **[SPEC]** | night version |
| Netzbau free line up to 3 € | **[APPR]** (owner, 22 Nov 2026) | ROSTER.md decision 3 |
| Malus per company (as in `tokens.js`) | **[OPEN]**: proposals, not in ROSTER | BAUHAUS-BRIEF |
| Rival "watch" hint per company | **[SPEC]** | ROSTER.md |
| AI that plans around abilities | **[OPEN]**: never built anywhere | — |
| Human playtest of balance | **[OPEN]** recommended by owner | ROSTER.md decision 4 |
| Priority | **[APPR]** DEC-078: Founders stays as it is, work goes into Classic | DECISION_LOG |

### 7.2 The night-version spec (ROSTER.md, v293): the most complete ruleset

**Rules for every ability:**

- **Trigger:** passive, applied at the moment of the matching payment (plant price actually paid, fuel purchase, connection, city slot).
- **Stacking:** company and strategy effects add up. A plant or fuel price never drops below 1 €.
- **Expiry:** none, except Netzbau's free line, which is once per round.
- **Visibility:** each effect is shown to rivals as a one-line "watch" hint.
- "Per purchase" means once per buying action of that fuel; "per unit" means for each unit bought.

| Company | Step I | Step II and later | Phase |
|---|---|---|---|
| EcoStar | Eco plants −3 € | Eco −3 €, fusion −5 € | Auction |
| Kohle & Stahl | Coal and hybrid plants store 3× fuel | 3× storage, coal −2 € per purchase | Resources |
| Atomix | Uranium plants (and mines) −6 €, uranium −1 €/unit | Uranium plants −7 €, uranium −2 €/unit | Auction, Resources |
| Petronord | Oil −1 € per purchase | Oil −1 €/purchase, oil plants −2 € | Resources (+ Auction from Step II) |
| Netzbau | One connection ≤ 3 € free each round | Same, plus every connection −1 € | Build |
| Recycla | Garbage plants −2 € | Garbage plants −3 €, garbage −2 €/purchase | Auction (+ Resources from Step II) |

| Strategy | Start money | Bonus | Drawback |
|---|---|---|---|
| Investor | 52 € | Plants −2 € | Fuel +1 € per purchase |
| Logistics | 50 € | Fuel −1 € per purchase | Plants +1 € |
| Expansion | 46 € | Every connection −2 € | City slots +1 € |
| Municipal | 50 € | First city slot 9 € | Plants +1 € |
| Conglomerate | 52 € | — | — |
| Pioneer | 50 € | Second city slot already in Step I, plants −1 € | — |

**Balance:** AI-only simulation, Germany, 4 players, 1,200 games per run, fair share 25 %.

| What | Result |
|---|---|
| Companies | close to even: Atomix about 28 % (a little strong), Kohle & Stahl 22–24 % (a little weak) |
| Strategies | **not even**: Logistics 29.5 % against Pioneer 20.4 % |
| Seat order | fair |
| Netzbau's free line | at 4 € it is too strong |

The simulation tools are `tools/sim_companies.py` and `tools/sim_strategies.py` in the original repo.

### 7.3 Known conflicts to settle

1. **Malus lines:** `tokens.js` gives every company a malus (e.g. Netzbau "every plant +1 € at auction"). ROSTER.md has no company malus; drawbacks there belong to the *strategy*. Either is possible, not both unexamined.
2. **Bonus wording vs spec:** the `tokens.js` bonus equals the ROSTER Step I line. Step II+ versions and strategies are absent from this game.
3. **Visual identity:** the night version's emblems (hexagon, shield, circle, star, diamond, octagon) and line signatures belong to the superseded look. In this game the companies use Bauhaus marks (square, half-disc, circle, diamond, cross, triangle) and the six company colours, which are also Classic's seat colours.
4. **Company names in docs:** `AUDIT.md` notes an older GM2 naming set (*Rheinstrom AG, Ostwatt, …*). That set is obsolete; `CO_BH` and ROSTER agree on the six names.
5. **Masterprompt Phase 7** asks for "factions and mats" with a design document first. This document is input to that, not the design itself.
6. **Classic and Founders share seats:** the same six keys are colours in Classic and companies in Founders. A Founders change to `CO_BH` must keep Classic's colour names and marks working (`MODE.classic`).

---

## 8. Visual inventory

Screenshots are in `screenshots/`, taken with headless Chrome (real WebGL) at **desktop 1440 × 900**, **iPad landscape 1180 × 820** and, for a few screens, **iPad portrait 820 × 1180**. The game renders a fixed 1180 × 820 stage scaled to the window, so desktop shows the same layout with margins. Seed 4242, Germany, unless named.

| Shot | Shows | Files |
|---|---|---|
| `01-title` | Title poster (tap to enter) | [desktop](screenshots/01-title-desktop.png) · [ipad-portrait](screenshots/01-title-ipad-portrait.png) · [ipad](screenshots/01-title-ipad.png) |
| `02-home-menu` | Home menu: Continue/New game, Quick start, Daily, Scenarios, How to play, Statistics, Settings; live grid on the right | [desktop](screenshots/02-home-menu-desktop.png) · [ipad-portrait](screenshots/02-home-menu-ipad-portrait.png) · [ipad](screenshots/02-home-menu-ipad.png) |
| `03-how-to-play` | How to play panel | [ipad](screenshots/03-how-to-play-ipad.png) |
| `04-statistics` | Statistics panel | [ipad](screenshots/04-statistics-ipad.png) |
| `05-settings` | Settings panel | [ipad](screenshots/05-settings-ipad.png) |
| `06-setup-mode` | Setup 1: Classic vs Founders' Era | [desktop](screenshots/06-setup-mode-desktop.png) · [ipad](screenshots/06-setup-mode-ipad.png) |
| `07-setup-founders-company` | Setup 2 (Founders): six company identities with story, ▲ bonus, ▼ malus | [desktop](screenshots/07-setup-founders-company-desktop.png) · [ipad](screenshots/07-setup-founders-company-ipad.png) |
| `08-setup-classic-colour` | Setup 2 (Classic): six colours | [ipad](screenshots/08-setup-classic-colour-ipad.png) |
| `09-setup-players` | Setup 3: number of companies | [ipad](screenshots/09-setup-players-ipad.png) |
| `10-setup-map` | Setup 4: map rail (19 maps) | [desktop](screenshots/10-setup-map-desktop.png) · [ipad](screenshots/10-setup-map-ipad.png) |
| `11-setup-regions` | Setup 5: regions on the map | [desktop](screenshots/11-setup-regions-desktop.png) · [ipad](screenshots/11-setup-regions-ipad.png) |
| `12-setup-difficulty` | Setup 6: difficulty, people on this iPad, promo cards | [desktop](screenshots/12-setup-difficulty-desktop.png) · [ipad](screenshots/12-setup-difficulty-ipad.png) |
| `13-setup-promo-sheet` | Promo card sheet (DEC-091) | [ipad](screenshots/13-setup-promo-sheet-ipad.png) |
| `14-round-poster` | Round poster (Continue) | [desktop](screenshots/14-round-poster-desktop.png) · [ipad](screenshots/14-round-poster-ipad.png) |
| `15-auction-classic` | Auction, Classic: plant market, future row, deck pile, bid bar, your mat | [desktop](screenshots/15-auction-classic-desktop.png) · [ipad-portrait](screenshots/15-auction-classic-ipad-portrait.png) · [ipad](screenshots/15-auction-classic-ipad.png) |
| `16-auction-bidding` | Auction while bidding (−1 / +1 / +5) | [ipad](screenshots/16-auction-bidding-ipad.png) |
| `17-resources` | Resources: fuel ladders and your stores | [desktop](screenshots/17-resources-desktop.png) · [ipad](screenshots/17-resources-ipad.png) |
| `18-build` | Build: city list with prices, route preview on the board | [desktop](screenshots/18-build-desktop.png) · [ipad](screenshots/18-build-ipad.png) |
| `19-power` | Power: choose plants to fire, income | [desktop](screenshots/19-power-desktop.png) · [ipad](screenshots/19-power-ipad.png) |
| `20-endgame` | Endgame poster (winner, stats, how the rivals played) | [desktop](screenshots/20-endgame-desktop.png) · [ipad](screenshots/20-endgame-ipad.png) |
| `21-market-banner` | Market banner (fuel prices) | [ipad](screenshots/21-market-banner-ipad.png) |
| `22-race-banner` | Race banner (cities to the end) | [ipad](screenshots/22-race-banner-ipad.png) |
| `23-korea-resources-two-markets` | Korea: South and North markets side by side | [ipad](screenshots/23-korea-resources-two-markets-ipad.png) |
| `25-founders-auction` | Founders' Era in play: company marks in the player bar, ▲/▼ line on the mat | [desktop](screenshots/25-founders-auction-desktop.png) · [ipad](screenshots/25-founders-auction-ipad.png) |
| `26-founders-own-card` | Founders' Era: your company card with bonus and malus | [ipad](screenshots/26-founders-own-card-ipad.png) |
| `27-founders-build` | Founders' Era, Build phase (mat shows ▲/▼; rival card did not open in capture) | [ipad](screenshots/27-founders-build-ipad.png) |
| `28-game-menu` | In-game menu (rival turns, round poster, grid, rules, save, abandon, build) | [ipad](screenshots/28-game-menu-ipad.png) |
| `29-promos-in-game` | Rules banner with promo chips and a promo reminder card | [ipad](screenshots/29-promos-in-game-ipad.png) |

**Not captured:** the rival card popover (the scripted tap missed it), the Korea Rules banner, Step 2 / Step 3 posters, the finale iris in motion, the bureaucracy payout columns, hot-seat handover, scenarios and daily screens. All motion is shown only as stills.

---

## 9. Expansion constraints: where Founders' Era can go without harming Classic

### 9.1 Hard constraints

- **Classic must stay the board game's rules, "nothing added"** (the setup text promises it). All Founders logic must switch off completely when `mode === 'classic'`.
- **The engine stays pure and deterministic:** every random draw goes through `S.rng`, and the state stays serialisable to JSON (save/resume, daily seed, hot-seat).
- **The AI must play Founders too.** Today it doesn't know abilities. A mode where rivals ignore their own discounts would feel broken; the simulation also showed balance depends on it.
- **One decision at a time; Continue on every gate; nothing new on the map in red; no sound; iPad targets ≥ 44 pt; text never squeezed.**
- **The HUD budget is full** in landscape: desk column, player bar, three banner buttons. New UI should live inside existing housings: the mat, the company card, the price lines, the gates.
- **19 maps × 2–6 players × promo cards** already interact. A Founders rule must say what it does with each map rule that touches the same payment, e.g. "no discount" maps, Korea's second market, Australia's mines, Japan's city slots.

### 9.2 Recommended insertion points

| Layer | Hook | How (suggested) |
|---|---|---|
| Rules data | `engine/maprules.js` pattern | A `FOUNDERS` table (company → Step I/II effects; strategy → start money, effects) read by the engine **only when** `newGame({ founders: true })`. Mirrors how map rules are flags. |
| Prices | `minBid` / `RAISE` settlement, `buyCost` / `nextPrice`, `buildOptions` + `linkPath`, slot cost, plant storage `caps` / `canHold` | One modifier function per payment kind, `mod(S, pid, kind, base, ctx) → price`, identity in Classic. Keeps the ≥ 1 € floor in one place. |
| Step change | the Step 2 change in the bureaucracy and `startStep3` (both emit `StepChanged`) | The upgrade choice (soften or strengthen) as a new FSM sub-state, like `DISCARD` or promo `SUBPICK`, so the gate waits for the choice. |
| Events | `apply` event list | Emit `AbilityApplied { pid, co, kind, saved }` so the HUD can show the trigger and the endgame can count it, the same way promos emit `PromoBid`. |
| Setup | `start.js` step 2 (company) | Add a strategy pick after the company (or a dealt company × strategy pairing, as the night version did). Randomise already fills mode and company. |
| HUD | `screen.js` `coCard` / `.mat-bm`; the price lines of plant cards, fuel ladder, build key | Show the *result* (P6): the discounted price with the company mark beside it; breakdown one tap away. |
| AI | `ai15.js` valuation | Feed the modified prices into the existing valuation (it already reasons in € per plant, fuel and connection); add a persona-like tilt per company. |
| Promo precedent | `PROMOS`, `promo15.js` | Promo cards show how optional rules are chosen, explained (sheet of real cards) and recalled in play (tap a chip). The same pattern suits company and strategy cards. |
| Scenarios | `scen18.js` `setup` / `check` | Asymmetric starts and goals already have a home. |

### 9.3 Open decisions for the designer and the owner

1. Do company **maluses** exist (tokens.js), or only strategy drawbacks (ROSTER)?
2. Are **strategies** part of Founders' Era in the Bauhaus game? ROSTER keeps them, but they measured as unbalanced (Logistics against Pioneer).
3. **Step II / III upgrades:** keep them, and how do they appear? A gate choice, or automatic?
4. **Atomix strong, Kohle & Stahl weak:** retune before or after a human playtest?
5. **Visual identity of a company:** Bauhaus mark + colour today. Does a company get more (a poster, a plate, a signature line style on the board)? The open APPLICATION_MAP item "company reveal as a poster" waits here.
6. **Rival "watch" hints:** they conflict with DEC-080's "personalities not recognisable". They are about companies, not AI persona, but the line needs drawing.
7. **Timing:** DEC-078 parks Founders while Classic is finished. The owner decides when it reopens.

---

## Source index

| Topic | File |
|---|---|
| Rules | `gm2-src/engine/engine.js`, `engine/maprules.js` |
| Companies, palette, fuels, phases | `gm2-src/bauhaus/r15/tokens.js` |
| Setup | `gm2-src/bauhaus/r15/start.js` |
| In-game HUD | `gm2-src/bauhaus/r15/screen.js`, `r16.css` (+ `r9.css` … `setup17.css`) |
| Board | `gm2-src/bauhaus/r15/board15.js`, `gl15.js` |
| AI | `gm2-src/bauhaus/r15/ai15.js` |
| Promo cards | `gm2-src/engine/engine.js` `PROMOS`, `bauhaus/r15/promo15.js` |
| Founders spec (night version) | `hochspannung/ROSTER.md`; code in `hochspannung/src/hochspannung.html` (v252–v293, company × strategy) |
| Design system | `gm2-src/design-system/*`; governing philosophy in the repo's `CLAUDE.md` |
| Project brief and phases | `grid-master-2-masterprompt.md`, `gm2-src/BAUHAUS-BRIEF.md` |
