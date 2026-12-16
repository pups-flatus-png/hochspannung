# Rulebook checklist (GM-65)

One sitting, about the order of risk. Open your rulebook, tick what matches, write the page and any difference. Tell me the result; I mark the row RULEBOOK in `RULES-MATRIX.md` and write a failing test for each difference.

Edition you are checking against: ____________

## Core rules: does the book say this?

- [ ] Regions in play: 3 with 2-3 players, 4 with 4, 5 with 5-6
- [ ] Plants removed at the start: 8 with 2-3 players, 4 with 4, none with 5-6
- [ ] Step 2 starts at 10 / 7 / 7 / 7 / 6 cities (2 / 3 / 4 / 5 / 6 players)
- [ ] The game ends at 21 / 17 / 17 / 15 / 14 cities (2 / 3 / 4 / 5 / 6 players)
- [ ] Plant 13 starts on top of the deck, the Step 3 card at the bottom, 8 plants in the market
- [ ] Round 1 order is random and everybody must buy a plant
- [ ] Later order: most cities first, ties by biggest plant; re-determined after the round-1 auction
- [ ] Opening bid is at least the plant number; every raise must beat the bid
- [ ] At most 3 plants (4 with 2 players); one more means discarding one
- [ ] Nobody buys a plant (after round 1): the lowest plant is removed
- [ ] Discount token: the discounted plant opens at 1
- [ ] Fuel prices: coal, oil, garbage 1-8 with three spaces each; uranium 1-8, 10, 12, 14, 16
- [ ] Fuel is bought in reverse order; a plant stores twice its need; hybrids mix coal and oil
- [ ] Refill table: all player counts, all three steps, all four fuels (compare with `RESUPPLY` in `engine/engine.js`, with me)
- [ ] City spaces cost 10 / 15 / 20; connection is the cheapest path; one house per player per city
- [ ] Income for 0-20 cities powered (compare with the income table on any map sheet)
- [ ] Step 2: lowest plant removed, two spaces per city open
- [ ] Step 3: market shrinks to 6; check what happens when the card is drawn in each of the four phases
- [ ] A plant numbered at or below the largest network is removed
- [ ] The game ends right after building, with no last income
- [ ] Winner: most cities powered, then most money, then most cities built
- [ ] Which regions may be chosen together (must they touch?). Not tested today

## Map exceptions: rule and the right places on the board

- [ ] Australia: uranium plants are mines, no plant 17, connections cost a flat 20, uranium is sold, CO2 +2 in Step 3
- [ ] Italy: plant 39 stops the uranium refill
- [ ] Central Europe: which regions are nuclear-free; garbage discount in Wien
- [ ] Spain & Portugal: which regions are nuclear-free; own deck and market
- [ ] Northern Europe: which regions are nuclear-free; regional plants
- [ ] UK & Ireland: which regions are nuclear-free; island surcharge; position of the Step 3 card
- [ ] Korea: two fuel markets, no uranium in the North, which cities are in the North
- [ ] India: price cap per step, garbage burns one more, no plant 11, outage, one unit per turn
- [ ] Japan: first house in a start city, one free jump, which cities are start cities
- [ ] Baden-Württemberg: cross-border cities from Step 2, Step 2 at 6 cities, no discount
- [ ] China: own deck and market
- [ ] Russia: own deck and market
- [ ] Brazil: own deck and market
- [ ] Québec: own deck and market
- [ ] France: own deck and market
- [ ] Benelux: own deck and market
- [ ] Europe: own deck and market
- [ ] North America: own deck and market

## Board data

Links, costs and regions are checked per map with the printable sheets: `tests/out/map-sheets/<id>.html` (GM-62).
