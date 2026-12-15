# iPad verification (GM-01, GM-54)

Not performed yet. Nothing in this repository is recorded as iPad-verified until you report a result here. About 25 minutes. Tell me per section "pass" or what you saw; I record it in `BACKLOG.md`, `RELEASES.md` and `design-system/LIFECYCLE.md`.

## Before
1. On the Mac: `node tools/stage.mjs --serve`. It prints an address like `http://192.168.x.x:8799/game15.html`. Mac and iPad on the same Wi-Fi.
2. iPad Safari, landscape, open that address with `?perf=1` at the end. A small dark box at the bottom left shows frame times; keep it visible, screenshot it when asked.
3. (Later, once staging is published) the same on `https://pups-flatus-png.github.io/hochspannung-staging/game15.html?perf=1`, then Share > Add to Home Screen to test the installed app and offline start (airplane mode).

## A. Start and stability (GM-01, GM-02, GM-04, GM-14)
- [ ] Opening film plays, skip works, tap reaches the menu; no black screen. Frame rate during the line drawing feels smooth. (GM-32, GM-49)
- [ ] New game Germany, 4 players, Start: how long until "Start auction"? Note seconds. (GM-04)
- [ ] New game India, then North America: play two rounds each, no freeze or "table stopped". (GM-02)
- [ ] Turn the iPad upright: the game pauses behind "Turn the iPad", resumes in landscape. (GM-11)

## B. One full round, Germany (GM-15, GM-22, GM-23, GM-26, GM-27)
- [ ] Auction: cards flip as one movement; bid, "Bid up to", pass.
- [ ] Resources: buy fuel; move fuel between own plants by tap and by drag; counters roll. (GM-23, GM-42)
- [ ] Build: choose cities (yellow), build key rises; no mast covers a city name. (GM-24, GM-27)
- [ ] Power phase: narrow light on the network, income shown. (GM-06)

## C. Layout (GM-33, 34, 37, 40, 43, 44, 45, 47)
- [ ] Resource phase with 3 and 6 players: columns end on one line, nothing overlaps, "Show map" hides nothing, desk does not jump after the last purchase.
- [ ] Promo cards on: bid banner shows cash and limit; keys read as keys; replacing a plant with four in hand shows every plant.
- [ ] Australia: uranium price and sell banner fully visible and tappable. (GM-39, GM-40)
- [ ] German (Settings): start menu words fit; no English leftovers other than the known ones (GM-35/36/48).

## D. Ending (GM-19)
- [ ] Warning before your last build, rival notice, scorecard, winner reveal, save poster.

## E. Hot-seat (GM-03)
- [ ] Two players on one iPad: handover screen, each buys fuel in turn, Continue after closing the tab.

## F. Report the numbers
From the PERF box, after about a minute of play on the build phase: frame p50 / p95 / max, ">20 ms" count, "board ready", heap (Safari shows n/a). Say the iPad model and iPadOS version.

## G. Safari on the Mac (prepared 15 Dec, not run)
The iPad uses Safari's engine (WebKit); Chrome results do not carry over. A Mac Safari pass catches most WebKit-only problems before the iPad does and needs no device.
1. `node tools/stage.mjs --serve`, open `http://localhost:8799/game15.html?perf=1` in Safari (the page and the service worker work on localhost).
2. Repeat sections A (except the upright test), B, C, D, E of this checklist. Note anything that differs from Chrome: layout, 3D board, intro film, fonts, frame rate.
3. Safari shows no heap figure; the box says n/a. That is expected.
4. Optional automation later: `safaridriver --enable` needs your administrator password once; I cannot do that for you. Not required for this checklist.

## H. Measuring the iPad itself (the only way to get real iPad numbers besides the PERF box)
1. iPad: Settings > Apps > Safari > Advanced > Web Inspector on. Mac Safari: Settings > Advanced > Show features for web developers.
2. Connect the iPad by cable, open the staging page on it, then on the Mac: Develop > (your iPad) > the page.
3. Timelines tab: record Frames, JavaScript & Events and CPU while you play one auction, one fuel round and one build. Save the recording or screenshot the Frames graph.
Report the iPad model, iPadOS version, and which numbers you read. I will record them as device measurements only if they came from this procedure or the PERF box.
