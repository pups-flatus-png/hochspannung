# GM-38: jumpy screen changes (list for your pick, 14.12.)

Found by reading the code (`bauhaus/r15`), not by watching each change. Nothing is built.

| # | Where | What happens now | Suggestion | Reduced motion |
|---|---|---|---|---|
| 1 | Desk, every turn change and discard (auction, fuel, build, power) | The whole field and the key / waiting bar are replaced at once | Frame stays; new content is uncovered top to bottom (P-M17), 240 ms | 120 ms fade |
| 2 | End of a phase, key area | The key empties, stays blank about half a second, then the "done" bar rises | Keep the old key until the bar is ready, then slide the bar over it | Swap with no blank gap |
| 3 | Menu → round poster (Continue, new game) | Hard cut | Poster pushes in from the right, as it does from the table | 120 ms fade |
| 4 | Save and leave, abandon, end screen → menu | Hard cut | Table slides out, menu stands still underneath | 120 ms fade |
| 5 | City plates and region names on the map | Pop in and out on turn changes | 150 ms fade | Keep still (instant) |
| 6 | Auction, "Up to" key | Arrives with a slide, vanishes at once; the other keys jump in width | Slide it down, then let the keys widen | Instant, widths fixed |
| 7 | "Next move" key (rival turns on Step) | Rises in, vanishes at once | Drop out the way it came | Instant |
| 8 | Tip bubble | Arrives softly, vanishes at once | 150 ms fade out | Instant |

My pick: 1 to 4 first (large and seen every game), then 5 and 6.

Looks fine in code: phase posters, hot-seat handover, setup open and close, rules / race / menu panels, warning strip, Challenges sheet, fuel desk (GM-34).

Not checked: the changes between setup steps, promo card panel, ending screens, and a live hot-seat run.
