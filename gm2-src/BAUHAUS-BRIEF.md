# Grid Master 2: Bauhaus restart (brief, 2026-11-23)

This brief comes from your answers to the restart questions. It **replaces** the Painted Diorama direction (DESIGN-BRIEF.md) as the GM2 direction.

## Decisions
| Topic | Decision |
|---|---|
| Scope | **GM2 becomes Bauhaus.** The Painted Diorama direction is dropped. |
| Style | **Contemporary Bauhaus:** Bauhaus principles (function, geometry, primaries, asymmetric grid) with today's refinement, not a museum pastiche. |
| Dimension | **Abstract 3D:** pure geometric primitives (cube, cylinder, sphere, cone, plane), lit simply, like a constructivist model or a Schlemmer stage. |
| Map | **Decided in the concepts:** an abstract network diagram against geometric geography, both shown. |
| Colour | **Refined primaries:** red, yellow and blue plus black and white, tuned for screens; companies in primaries and secondaries. |
| Type | **To be proposed:** 2–3 open-licence pairings shown in the concepts (geometric sans such as Jost, plus options). |
| Motion | **Kinetic geometry:** shapes slide, rotate and snap on the grid; precise and mechanical (Moholy-Nagy, Schlemmer). |
| Platform | **iPad only** (landscape primary, portrait fully playable). |
| Rules | **Faithful rules, lean UI.** Power Grid Recharged rules stay. Streamlining applies to *how* they are played (automation, smart defaults, fewer taps), not to the rules. |
| Founders' Era | **Use `ROSTER.md`** from the original repo as the spec for the six companies and their strategies. |
| Maps | **Port all 15 Grid Master maps** with their expansion rules. |
| Earlier learnings | **Fresh start.** The Phase 5 review findings (readability, shared exchange, phase gate, map-first build, slow rival turns) are *input*, not requirements. The Bauhaus concepts decide. |
| Engine | Re-examined under the rules decisions above. The current engine (base game, 31 tests, AI) is the starting point to extend, not to throw away. |
| Process | **Faster loop:** no formal discovery documents. Straight to visual concepts in the studio, then iterate with you. |
| Sound | Still out of scope. |

## Round 1 review (2026-11-24, 50 questions)
**Verdict:** right idea, wrong execution. The look is plain, busy and doesn't guide the player. Make it expressive: "Be brave with your suggestions."
**Priority:** panels and readability, then colour and type, then the map.

| Area | Decision |
|---|---|
| Map | Geography, switching to the diagram during Build. No sea, rivers or mountains. Regions in play are raised, but not as a cell mosaic. Keep the construction grid and the near-axonometric camera. |
| Lines | Each line shows its cost, and you see at once which you can afford. Owned lines climb onto simple Bauhaus pylons and drop into the city. |
| Cities | A richer form that grows as companies connect. Small primitive plants stand at your cities. City names appear only when zoomed in. |
| Colour | Warm paper background, but "dark ground, primaries pop" (proposed resolution: a dark map stage, paper panels). Kohle & Stahl brown. Garbage yellow, uranium red. Red marks the current phase. |
| Fuel | Same shapes as round 1, but less abstract objects in a Bauhaus style. |
| Companies | Marks get initials. |
| Plant cards | More exciting and unique. Fuel shape in the band. The fuel and city figures are too small. |
| Type | C · Werkbund (Futura, Barlow, IBM Plex Mono figures), mixed case. Number sizes stay. Keep the grey labels. |
| Layout | Panel left, map right. The decision panel is too sparse. Your plants move into it as bigger cards; the player mat wastes space. Rivals expand on tap. The phase rail shows who has finished. Portrait is rarely used. |
| Resources | Keep the pre-filled purchase, and add a full price ladder with tokens. |
| Auction | The future market must be more visible against the current one. |
| Build | City name and route preview on each option. City costs clearly separate from line costs. |
| Motion | Mechanical, slow by default, every rival move animated. Fuel snap is too plain. The bid needs more drama. A full-screen phase gate that waits for Continue. Construction needs more drama and a camera move. Power: city lights, fly-over and tally, in sequence. |
| Round 2 scope | Everything (playable flow, Power, start screen and map picker, rules), staged across rounds. |

## Round 2 (2026-11-24)
Confirmed: a **dark map stage with warm-paper panels**. Built in `bauhaus2.html` (`bauhaus/r2/`); round 1 stays at `bauhaus.html`.
- **Desk (left, paper):** phase rail with the order of play and who has finished, a one-row player mat, the decision, your plants as posters, the commit.
- **Stage (right, dark):** rivals that expand on tap; regions in play as paper terraces at stepped heights, the rest low and dark; towers gain a floor per company; owned lines on pylons.
- **Build:** the map morphs into the grid diagram; round line-cost tokens, square city flags with names, route preview, unaffordable options dimmed.
- **Motion:** a full-screen phase gate (Continue), the rival-bid slam, fuel flying into storage, construction with a camera move, power (fly in, towers light, swing round, tally).

## Round 2 review (2026-11-24, 50 questions)
**Verdict:** better, still needs work. Busy; partly guides the player. Bravery level is right. Fix the map and world first.

| Area | Decision |
|---|---|
| Layout | Desk wider, map smaller: the decision is centre stage. In Auction and Resources the map slides further right. The desk order (rail, company, market, plants) doesn't flow. |
| Order of play | Too important for the rail: move it to the stage side. The active player is slightly enlarged. |
| Player mat | Keep; add capacity and income. |
| Commit | The main button needs more weight. |
| Rivals | "Done" louder. Black (coal) plant chips vanish on the dark ground. Tapping a rival also highlights their network on the map. |
| Plant cards | Keep the posters at the bottom. Motifs more literal. Fuel and city figures still too small. The three-briquette coal icon reads as "needs three coal": a fuel icon must show one unit. |
| Marks | Initials only, drop the shape behind. |
| Type | Werkbund works. |
| Stage colour | Too dark; the black background must change (also in Build). Unplayable regions too dark. |
| Regions | Keep stepped terraces. Add region names. No lines into regions out of play. |
| Cities | A cluster, one block per company, growing more complex as more players connect. More exciting and brave: they are the player's achievement. Owned cities easier to recognise. |
| World | Plants only during Power. Unowned lines too dominant. Remove the construction grid. Pylons: keep. |
| Build | Keep the diagram. Bigger paper cost tokens. City flags: name and number, no € sign. Show where you connect from. Flags overlap. Affordability is not readable at a glance. Animate the route preview along the route. The morph back to geography after building confused. |
| Auction | The future market is still too hidden. Keep the bid buttons; also show dial and slider options. |
| Resources | Show all four markets in full. Storage slots too small. |
| Motion | Gate: keep, animate the shape more. Rival raise and fuel flight: keep. Construction: more (sparks, ripple, shake). Power: light the whole network, stronger light. The lit city needs another idea. The income tally should show the cities-to-cash table and make the causality stronger. |
| Next | Start screen and map picker, rival turns animated (watch or fast-forward, chosen per game), Founders' Era abilities. Brave idea to try: poster mode, each phase as a printed poster. |

## Round 3 (2026-11-24)
Built from the round 2 review in `bauhaus3.html` (`bauhaus/r3/`); rounds 1 and 2 stay for comparison.
- **Stage:** no black. Three tones to choose from: concrete, slate, light stone. No ground grid. Regions out of play are lighter slabs with no lines into them; region names sit on the map.
- **Cities:** a cluster with one block per company, plus a bridge at 2 and a spire at 3. Your cities stand on a plinth in your colour. Plants appear on the map only during Power.
- **Desk:** wider, with a smaller map that slides further right in Auction and Resources. Flow: phase → decision → you (mat with cash, cities, capacity and income; your plants) → act, with a red main button.
- **Order of play:** a strip across the top of the stage. The active player is enlarged and finished players get a ✓. Tap a player to see their details and light their network.
- **Auction:** literal plant pictures, one-unit fuel icons and initials-only marks. The future market is shown in full. Three bid controls (buttons, slider, dial) to compare.
- **Resources:** all four fuel ladders in full, with bigger storage slots.
- **Build:** stays in the diagram until the next gate. Flags show a name and number with no €, and do not overlap. Each option names the city it connects from. A budget bar shows how many cities are within reach; unaffordable cities shrink to a struck number. Picking a route animates a runner along it.
- **Motion:** the gate's shape slides, stamps and keeps turning. Construction throws sparks, a ripple and a shake. Power lights the whole network, and the tally steps through the cities-to-cash table city by city.
- **Poster mode:** a study of Auction as one printed poster (section 02).

## Round 3 review (2026-11-24, 48 questions)
| Topic | Verdict |
|---|---|
| Overall | Better, still needs work; expressive; guides partly; close, a few big things left. Round 4 priority: map and world, then desk and motion. |
| Stage tone | Light stone, but "still not great options. The map is the key visual and needs a lot of improvement." |
| Regions, lines, map size | Keep. Region names only on regions in play. |
| Cities | Keep the clusters. Rival tap: the network and cities should "glow up". |
| Power plants | Selecting a plant should select its whole row, making clear which plant powers which cities. |
| Desk | Width and flow right. Cash is the most important figure and must never be hidden. Ability text on tap only. |
| Auction | The plant being auctioned should stand out, e.g. enlarge it. Buttons − / + win; bidding should be braver and more exciting (Braun / Apple references). Rival raise: the badge slides down from the order strip, then left into the bid row, pushing the current price left. "Coming later" → "Future market". |
| Order strip | Add cities and maximum power capacity per player; player numbers 1–4 easier to read; the strip larger, more prominent and clearly separated from the map. |
| Plants and fuel | Pictures and briquette coal fixed. Check every card up to 6 storage slots renders without layout shifts. |
| Resources | Uranium symbols missing (red on red). Show the restock per round. Place quantity buttons and total per fuel symmetrically. |
| Poster mode | Use for big moments (round start, a win); envision it for Resources too. Missing: my plants, rivals, parts of the map. |
| Build | Use the diagram all game. Flags too big: names only on selection. Route preview too subtle: pulsing or dotted, clearly visible. From, budget and tokens keep. |
| Motion | Gate keep, order of play larger. Sparks feel cheap; the gold ripple circle clashes with the square language. Power: cities need more than a ring, e.g. strips powering up bottom to top. Tally, income card and speed keep. |
| Next | Start screen (rotating 3D map) and map picker (one big map, swipe) first. Rival turns: watch / fast-forward as a toggle during play. |

## Round 4 (2026-11-24)
Built from the round 3 review in `bauhaus4.html` (`bauhaus/r4/`); earlier rounds stay for comparison.
- **The diagram is the map** for the whole game (no geography morph). Land is a field of grid cells, each owned by its nearest city's region, so borders become stepped octilinear edges. Three studies:
  - **Transit:** flat paper land; owned lines as thick flat bands in the company colour (no pylons).
  - **Relief:** regions in play as colour-blocked plates at stepped heights; pylons and cables.
  - **Night:** dark blue land; windows glow; lit networks bloom.
- **Order of play:** a solid ink band above the map. Every chip shows a big order number, the mark, cash, cities and how many cities that player can power. The active chip is larger. The gate shows the order large too.
- **Desk:** cash is the largest figure on the mat; the ability opens on tap (ⓘ).
- **Auction:**
  - The chosen plant grows in the market row.
  - "Future market" replaces "Coming later".
  - Braun-style bidding: round − / + / +5 keys either side of a display window, with the number rolling up or down.
  - A rival's raise drops out of their chip in the order band, slides into the window and pushes the old price out.
- **Resources:**
  - Every ladder row shares the same columns for amount and price.
  - Each shows units left and the restock per round.
  - Uranium is visible.
  - Storage slots sit in one row of up to six.
- **Build:**
  - Flags show only the cost until a city is chosen.
  - The route preview is a line of yellow squares that march along the route and pulse, and the route's line-cost tokens turn yellow.
- **Power:**
  - The whole plant row is the switch.
  - Each city's blocks fill with four yellow strips, bottom to top.
  - Tapping a rival lights their network and fills their cities.
- **Construction:** sparks and the gold ripple are replaced by a square frame in the company colour that drops onto the city, stamps and lifts away.
- **Rival turns:** a Watch / Fast toggle on the map during play.
- **Start screen:** a printed title panel over the slowly turning 3D map.
- **Map picker:** one big map at a time, swipe or arrows. All 15 maps from the original game are shown as silhouettes (names and city points read from the original data); only Germany is playable until the map port.
- **Poster mode for big moments:**
  - round start (giant round number, order bars);
  - a win (winner square, ranking);
  - Resources as a poster (four tall ladders, your plants, rivals, a slice of your network).

## Round 4 review (2026-11-24, 45 questions, 36 answered)
| Area | Verdict |
|---|---|
| Map | **Relief** chosen, but flatter. The map is still the weakest part and does not match the high-end feel of the desk; look to Braun and Apple. Diagram all game: right. Stepped borders inside the country make an uneven, illogical hierarchy of regions; only the outer border may step. Owned lines as flat company bands: keep. |
| Order band | Still not separated enough from the map, but without using black. Chips readable. A player's details must open under the chip tapped, not at the far left. On the gate, make whose turn it is more visible than a red number. |
| Desk | Income currently grabs the most attention (yellow plate) and cash gets lost under the name: cash must outrank income. The ability should open from the company mark. Rival-turns toggle goes into a menu. The desk is the one thing that still feels most wrong. |
| Auction | Show the chosen plant enlarged, without the grow animation. Bidding banner more prominent still: it is the key action. Rival raise: keep. Future market: show plants leaving the market to the buyer and new plants arriving. |
| Resources | Ladders still uneven: put − / amount / + and the spend next to the resource name; "N left" left and "+R per round" far right. Restock text, uranium and storage slots: keep. Rivals must play a larger part: competition for fuel should feel tangible, with rivals' plants clearly visible. Round keys for amounts move into the game. |
| Build and power | Cost-only flags and marching preview: keep (preview loved). The construction stamp is too subtle. Plant-row switch and strips keep; finish the strips with the beam of light. |
| Start and picker | Start screen much braver; the map should not be the centrepiece, consider no map or an abstract one. Design a real logo. Players and rivals move to a second screen. Picker: keep the swipe; show special rules per map; silhouettes need region colours and a border, not just dots. |
| Moments | Round poster keep. Win poster braver: animate the winner's grid lighting up from the starting city outwards. |
| Next | Rival turns animated on map and desk. Founders' Era abilities on the mat and when they trigger. |

## Round 5 (2026-11-24)
Built from the round 4 review in `bauhaus5.html` (`bauhaus/r5/`); earlier rounds stay for comparison.
- **Map: Relief only, refined.** The land is one low slab at a single height. Only the country's outer edge steps with the grid; inside, every city owns its exact Voronoi cell, so region borders are straight hairlines. Quieter colours, finer pylons and cables.
- **Order band:** paper tone with a soft shadow instead of black; white chips. Your turn is the chip with an ink frame and a red base. A rival's details open right under the chip you tap, with a notch pointing at it. A menu button ends the band: Rival turns (Watch / Fast), Rules, Settings, Save and leave.
- **Phase gate:** your entry is enlarged and framed, with a red "You" flag and a line: "You play fourth, after …".
- **Mat:** cash is the biggest figure (54 pt), top right; income, cities and capacity sit quietly beside the name. Tapping your company mark opens a card with its ability and strategy.
- **Auction:**
  - The chosen plant is simply larger (no grow animation).
  - The bid panel is the loudest element: white, a red edge, 62 pt keys, a 52 pt display.
  - A sold plant flies to the buyer's chip; the row closes up; the first future plant rises into the market; a new plant slides into the future market.
- **Resources:**
  - − / amount / + and the spend sit beside the resource name, with round ink keys.
  - "N left" and "+R per round" are fixed columns at the far right.
  - Rivals who buy after you claim the next units on each ladder, underlined in their colour.
  - A strip on the map lists every rival's plants (number, fuel in, cities out) and what they still need.
- **Build:** a heavier stamp. A thick frame falls from high, slams down, a square shock ring runs out across the land, then the frame lifts away.
- **Power:** each powered city finishes with a beam of light that shoots up, then settles to a thin column.
- **Start screen: no map.**
  - The logo is a G drawn as one route through all nine cities of a 3×3 grid, starting at a yellow power plant and ending at a red city.
  - Behind it sits an abstract network (lines and nodes only) over a big yellow sun and a red square. The companies' grids grow one after another, and their cities light up.
  - Continue, New game, How to play, Settings.
- **Setup (second screen):** map (with a silhouette), players 2–6, your company (all six with abilities), rivals (swap any).
- **Map picker:** land in region colours with a border, a region legend, and each map's special rules (read from the original game's data, never changed).
- **Win poster:** the winner's colour fills the left with their mark and name; on the right, their grid lights up city by city from the first city they built, with a counter; ranking card; falling shapes.

## Round 5 review (2026-11-24, 39 questions, 35 answered)
| Area | Verdict |
|---|---|
| Overall | Better, still needs work; "polish from here". The map is still the one thing that feels wrong; the desk is better, not there yet. |
| Map | Closer, but the palette is lame: it reads like an early sketch, not the place all the energy bought on the desk flows into. Colours now too pale. The land is the least premium part. Raise the regions in play above the ones out of play. Fine pylons: keep. |
| Order band and gate | Band separation and menu: keep. Rival details under the chip: keep, add their current cash. Gate: too much; choose symbols and lines over words (prefers non-verbal). |
| Desk | Cash biggest: keep, but on a yellow plate like income was. Company card: keep; bigger, abilities shown more aesthetically with less text; drop the ⓘ badge, the mark itself toggles the card. Rivals' marks open the same card. |
| Auction | Larger chosen plant: keep. Bid panel now too large and bulky, not high-end. Sold plant: keep; place the "X buys 30" banner over the bought plant. |
| Resources | Header layout: keep. Round ink keys: no. Square keys again, inverted (light), and consider brave placements such as floating next to the resource in the map area. Fuel columns still too small and not tangible; rival claims too subtle. Rivals strip: keep, but never reveal in advance what rivals will buy; plants in one neat column, bought fuel aligned in another. |
| Build and power | Stamp: the shake should come when the square lands; let the square turn into place as it lowers. Beam: keep. |
| Start and setup | Braver, but follow the game logic: a grid built out from a starting city, a pulse, then a slow but accelerating build-out lighting the map. Logo: love it. Wordmark and growing grids: keep. Setup: add difficulty, and Classic vs Founders' Era (Founders' Era brings in company and strategy choices; Classic collapses them). |
| Picker | Pixelated maps look childish, not high-end. Rules: more icons, less text. |
| Win | Ranking card covers the map. Animate the winner's network from their starting city dramatically, others left unlit; move the ranking under the winner's mark or show their most impressive stats there. The falling shapes add nothing here (the motion is liked elsewhere). |
| Next | Round 6: a full playable game, start to end. |

## Round 6 (2026-11-24)
`bauhaus6.html`, files in `bauhaus/r6/`. A whole game you can play, start to finish, on the round 5 design.
- **Game flow** (`game.js`): start screen → setup → round poster → Auction, Resources, Build, Power (each behind its gate) → round poster → … → win poster. Every rule comes from the engine. Each phase is its own screen (`screen.js`), driven by the live controller: your turn waits for your decision; on a rival's turn the AI decides and the screen shows the move (bid flies in, plant sold, fuel leaves the market, pylons rise, network lights). Rival turns: Watch or Fast (menu, and the page). "Save and leave" returns to the start screen, where Continue resumes.
- **Setup**: players, difficulty (Easy, Normal, Hard: the AI levels), Classic or Founders' Era. Company choice and abilities only in Founders' Era (shown on cards; the engine does not apply abilities yet).
- **Map with energy**: regions in play stand on a raised slab in stronger colours with lit top rims; land out of play sits low and dark; in Power every network that has powered stays lit.
- **Desk**: cash on a yellow plate; the company mark opens a bigger card (cash, cities, power, plants with their fuel, and in Founders' Era the ability as an icon); rival marks open the same card. The gate is shapes and lines: round number, phase name, the order as marks joined by arrows, yours on a yellow plate; it lifts by itself after a moment, or on a tap. A slim bid panel (plant, leader and price, the bid window, square keys). The sale banner sits on the plant being sold.
- **Resources**: one row per fuel, keys and cost on the left, a tall column ladder on the right; square light keys. Units rivals bought this round appear in their colour, only after they buy. The rival strip: one column per rival, plants stacked, each plant's fuel aligned beside it, then what they bought.
- **Motion**: the construction frame turns into place as it falls and the screen shakes on landing. Start: a pulse at a starting city, then the whole grid builds out breadth first, each line quicker than the last, lighting every city. Win: only the winner's network lights, built ring by ring from their first city, faster each ring; the rest stays dark. Stats and ranking under the winner's mark; no falling shapes.
- **Picker**: smooth map shapes (each city's Voronoi cell inside a soft outline of discs, straight white region borders); rules as icons with a title, description on tap.
- Test: `tests/bh6_shots.py` plays a whole game through the real UI in WebKit (`--reduced` for reduced motion) and screenshots it to `studio/shots/bauhaus6/`.

## Round 7 (2026-11-24)
`bauhaus7.html`, files in `bauhaus/r7/`. Polish and feel of the round 6 game, from the round 6 answers.
- **Map** (`stage.js`, style `calm`): the coast follows the real outline as straight segments (marching squares over a smooth land field: the country outline joined with a small disc round each city), no grid steps. One quiet stone tone for the regions in play (a faint hue apart), dark low land out of play, dark small plinths so houses read. Each city's cell is its own piece: in Build the cities you can reach brighten and the rest of the play area steps back (`W.reach`).
- **City names** on the ground beside each city, kept apart and hidden when they cannot fit. In Build they replace the flags: reachable cities carry their price and are tapped to plan; only the route you look at shows line prices. When anyone connects a city its name stands up in the company colour.
- **Pacing**: every gate slides in from the left and leaves to the right; the round poster drops and lifts like a curtain. Both wait for Continue; "Next phase: Automatic" in the menu (and on the page) brings the timer back. The gate lifts more slowly; "You" is an empty frame with the flag.
- **Auction**: the market row keeps its height, so the bid panel no longer moves when your turn starts; the panel keeps its keys' space on rivals' turns. Discounted plants carry a yellow "Discount, opens at €1" tag. The sale banner is a block the width of the plant, centred on it, held longer.
- **Fuel**: a Prices button in the top bar (every phase but Resources) opens the market: next price, units left and each price step. Resources: wider fuel columns, smaller keys, your plant cards with a slim number band so storage no longer covers them. Rival purchases: the units they take blink in the market, then each lifts out and travels to their column. Bought units are marked in one neutral way, not in company colours.
- **Founders' Era**: the company card and your desk show the bonus (▲) and a malus (▼). The maluses are proposals (`tokens.js`); the engine still applies neither.
- **Stamp**: a slim square in the company colour with four ink corner keys; it still turns as it falls and shakes on landing.
- **Opening** (`start.js`): a dark screen, one pulsing square, then a globe drawn in code: every city of the fifteen maps at its real place, the maps' coasts as land, each city joined to its nearest neighbours and each map to the next ones. The grid lights from the middle of Germany, slowly then faster; the globe moves aside and the logo and menu slide in from the left. A tap skips ahead.
- **Setup**: two big blocks, Classic and Founders' Era. Choosing one closes the other and opens your player: six colours in Classic, six company identities (story, bonus, malus) in Founders' Era. Then map, players, difficulty and rivals. Randomise fills in mode, company and rivals.
- **Picker**: real coastlines (read from the original's map data, simplified, in `maps.js` as `LANDS`), Voronoi regions inside them; the regions in play for the chosen number of players are lit, the rest grey. A tapped rule opens a full explanation: the phases it touches, the rule, and what it means for you.
- **Win**: starts dark; the winner's mark grows out of one point and the name is set; the mark moves aside into its column; the winner's first city pulses on a dark map and the network lights from it. Six stats (powered, cities, cash, income earned, fuel bought, best plant) and the ranking with powered, cities and cash.
- Test: `tests/bh7_shots.py` (as round 6, clicks Continue) to `studio/shots/bauhaus7/`.

## Round 6 review (2026-11-24, 27 questions, all answered)
| Area | Verdict |
|---|---|
| Overall | Promising, rough edges. A few big things left. Map has more energy ("closer"), but the stepped, pixelated coast still looks off: make the outline linear without losing the country's shape. The map is still the one thing that feels wrong. |
| Game flow | Keep. Every gate should enter from the same direction (round poster lifts like a curtain to the top; phases move left to right). Always a Continue button: no auto-advance by default, the game must not rush. Rival turns (Watch/Fast) and the waiting bar: keep. |
| Gate | Lifts too fast. The yellow plate behind "You" clashes with a player colour: use an empty frame plus the You flag. |
| Desk | Yellow cash plate: keep. Company card must show the Founders' Era bonus and malus. Rival cards: keep. |
| Auction | Slim bid panel: keep, but it jumps when it becomes your turn; find a fixed placement. Mark discounted plants. The sale banner is sometimes cut off on the left and leaves too fast: always centred on the plant. |
| Resources | Layout: keep. Your plant cards are covered by oversized storage, fuel and city details. Market prices must be trackable in every phase, especially the auction. Wider fuel columns, smaller +/− keys. Rival purchases too subtle: watch the fuel leave the market; on your turn mark units as bought (one neutral mark, not company colours). Rival columns: keep. |
| Build | Flags too crowded. City names missing: show which city a rival connects (names on the ground beside the city, or 3D flags above it). Reachable cities and regions brighter than unreachable ones; a map you want to conquer and explore. Map colours still off: a more uniform map that does not compete with the desk. |
| Motion | Stamp: keep the turn and shake, but the square does not look intentional or sleek enough. Lit networks in Power: keep. |
| Start | Much more elaborate and impactful: a dark screen, a single pulsing dot, opening onto a 3D globe whose network lights from that point, which then moves aside to make room for the logo and New game. |
| Setup | Classic and Founders' Era as two large blocks; choosing one makes the other disappear and opens player choice. A "Randomise" button. Founders' Era must present the company identities properly and draw the player in. Classic table: keep. |
| Picker | Maps look horrible, not recognisable: make them recognisable countries and light up the regions in play for the chosen number of players. Rule icons: keep, with more explanation on tap. |
| Win | More drama: start dark; either reveal the winning company first and move it aside, or start at the winner's first city, then light their network on an otherwise dark map. Show more stats. |
| Next | Round 7: polish and feel of what exists. Ask more questions next time. |

## Open
- Founders' Era abilities in the engine; animated rival turns beyond the current moves.
- Round 7 is polish and feel of what exists; the map is the main problem: a linear coast, a calmer and more uniform land palette, reachable regions brighter, city names on the map.
- Founders' Era bonus and malus on the company card; recognisable picker maps that light the regions in play.
- Transitions: one direction per kind (the round poster lifts up, phases slide left to right), a Continue button on every gate and poster, no auto-advance.
