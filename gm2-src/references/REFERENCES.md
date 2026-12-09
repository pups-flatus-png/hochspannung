# GM2 Reference Library

> Indexed in the Design Reference System as REF-101–120 (`../design-system/REFERENCE_INDEX.md`). New references go there, not here.

**Version 1, checked 2026-11-23.** Next refresh is due at the start of Phase 2.

**How this was built:** web search (result summaries only) plus my own knowledge of the shipped games. **I captured no screenshots and measured no footage this round.** Playwright/WebKit, ffmpeg and yt-dlp aren't installed (see `../AUDIT.md`). Each entry is tagged:
- **[src]**: the point is backed by the linked source.
- **[obs]**: my own knowledge of the game. It is plausible but not re-verified in this session. Confirm it with captures in `_private/` before relying on it.

No third-party images live in this repo. Study captures go in `references/_private/`, which is git-ignored.

---

## A. Digital board games

### Scythe: Digital Edition (Asmodee Digital / The Knights of Unity)
- Links: [PC Gamer review](https://pcgamer.com/slick-and-sharp-scythe-digital-edition-delivers-dreams-of-turn-based-glory) · [PC Gamer beta critique](https://pcgamer.com/scythe-is-a-great-board-game-but-the-pc-version-needs-sharpening) · [TechRaptor](https://techraptor.net/gaming/previews/scythe-digital-is-full-of-art-and-soul) · [J. Ericson UI review](https://jlericson.netlify.app/2020/11/22/scythe-review) · [Steam](https://store.steampowered.com/app/718560/Scythe_Digital_Edition/)
- What works:
  - **[src]** Pieces move the way board pieces move. The game feel comes from component movement, not from flashy effects.
  - **[src]** Combat has no flashing animations, which keeps the focus on the world.
  - **[obs]** The painted-world board is the hero. The player mat is a separate, tangible object with slots that physically fill and empty.
- What fails:
  - **[src]** The bottom tile bar takes up almost a third of the screen.
  - **[src]** It reads like a mobile layout scaled up, and it gives too few prompts or warnings.
- **GM2 takeaways:**
  - The player mat is an object with slots. Resources sit in plant slots, and you can count them at a glance.
  - Never give the HUD more than about 20 % of the screen height in landscape.
  - Warn before a mistake ("this leaves you 3 € short for building"), not afterwards.

### Terraforming Mars (Asmodee Digital → Twin Sails)
- Links: [PC Gamer](https://www.pcgamer.com/uk/terraforming-mars-digital-is-a-quick-playing-alternative-to-tabletop/) · [2019 feedback update](https://www.tweaktown.com/pressrelease/13020/asmodee-digital-updates-terraforming-mars-draft-variant-major-improvements-based-players-feedback/index.html) · [App Store](https://apps.apple.com/app/id1353471030) · [GOG](https://www.gog.com/en/game/terraforming_mars)
- What works:
  - **[src]** Quick play compared with the tabletop.
  - **[obs]** The board is a 3D planet. Tiles drop in with a small dust burst. Global parameters are tracks that tick visibly.
- What fails:
  - **[src]** Players repeatedly call the interface clunky.
  - **[src]** It needed a "massive UI rework on mobile" for consistency.
- **GM2 takeaways:**
  - Copy the *payoff* (tile drop, parameter tick), not the HUD.
  - Global state (resource prices, Step, round) should be a physical track on the board, not text.
  - The user wants TM's detail level. TM's own reviews show that detail without HUD discipline still reads as clunky.

### Wingspan (Monster Couch)
- Links: [Inverse on the port](https://www.inverse.com/input/gaming/wingspan-board-game-port-steam-switch)
- What works:
  - **[src]** Many small animations add up to the overall experience.
  - **[obs]** Cards lift and tilt under your finger. Food dice tumble in a feeder. Eggs drop onto cards with a little bounce. A gentle, calm tempo.
- **GM2 takeaways:**
  - Calm tempo with many micro-moments, which matches the user's "bold animation at a calmer tempo".
  - Resource figures should land on a plant with a small settle-bounce, the way eggs land on cards.

### Root (Dire Wolf)
- Links: [Board Game Quest](https://www.boardgamequest.com/root-digital-board-game-review/) · [Wargamer](https://www.wargamer.com/reviews/root-digital-edition/) · [GamingTrend](https://gamingtrend.com/reviews/these-arent-your-ordinary-forest-creatures-root-digital-review)
- What works:
  - **[src]** An excellent in-game tutorial, with one per faction.
  - **[src]** Automation makes a complex game feel simple.
- What fails:
  - **[src]** AI turns go by too fast.
  - **[src]** There's no undo.
  - **[src]** It lost the storybook charm of the physical game.
- **GM2 takeaways:**
  - AI turns play at a readable pace and can be skipped. Undo before commit everywhere.
  - Tutorials per faction (Phase 7).
  - The art direction has to carry *character*, not only cleanliness.

### Spirit Island (Handelabra)
- Links: [GeekDad](https://geekdad.com/2020/08/geekdad-review-spirit-island-digital) · [WayTooMany](https://waytoomany.games/2020/11/29/review-spirit-island-digital-edition/) · [Game Shelf](https://thegameshelf.blogspot.com/2020/05/thoughts-from-yellow-meeple-spirit.html)
- What works:
  - **[src]** The UI "shows what I need to see", so you think less than at the table.
  - **[obs]** It previews the outcome of an action before you commit to it.
- What fails:
  - **[src]** The learning curve is still steep, and it scored 5/10 from one reviewer.
- **GM2 takeaway:** the preview is the product. Every action shows its cost and result before commit. This matches the original PRODUCT.md goal.

### Everdell, Twilight Struggle, Gloomhaven
- **Not researched this round.** Planned for the Phase 2 refresh, with a focus on Twilight Struggle's influence map (a network game) and Everdell's 3D tree hub.

---

## B. Stylised diorama and city-builder art

### Townscaper (Oskar Stålberg)
- Links: [Game Developer: how it works](https://www.gamedeveloper.com/game-platforms/how-townscaper-works-a-story-four-games-in-the-making) · [Wikipedia](https://en.wikipedia.org/wiki/Townscaper)
- What works:
  - **[src]** Tile-based procedural generation: hand-designed building pieces that an algorithm fits together.
  - **[obs]** Soft AO and warm/cool light. Every placement pops in with a squash-and-stretch overshoot.
- **GM2 takeaways:**
  - City skylines are built from a small kit of procedural modules (blocks, roofs, chimneys, towers) chosen per growth stage.
  - Every building piece arrives with overshoot.

### Dorfromantik (Toukana)
- Links: [80.lv interview](https://80.lv/articles/how-dorfromantik-expands-its-cozy-world-through-minimalist-design) · [Digital Trends interview](https://qa2.www.digitaltrends.com/gaming/dorfromantik-interview)
- What works:
  - **[src]** An early art-style sheet fixed lighting, shapes, colours and perspective.
  - **[src]** The look draws on landscape painting and impressionism.
  - **[obs]** Low saturation with warm highlights, a soft-shadowed tilt-shift miniature, and placement previews as ghost tiles.
- **GM2 takeaways:**
  - Write an art-style sheet first (`PRINCIPLES.md` §2).
  - Build previews appear as ghosted geometry on the board.

### Islanders (Grizzly Games)
- Links: [Wikipedia](https://en.wikipedia.org/wiki/Islanders_(video_game)) · [PC Gamer](https://www.pcgamer.com/islanders-is-a-minimal-chilled-city-builder-out-next-month/)
- What works:
  - **[src]** Minimalism makes building types easy to tell apart.
  - **[obs]** Before you place a building, floating score numbers show what each spot would earn.
- **GM2 takeaway:** before a build commits, floating cost tags at every candidate city show the total connection cost. This directly solves "what will it cost".

### Mini Metro / Mini Motorways (Dinosaur Polo Club)
- Links: [Game Developer: complexity and minimalism](https://gamedeveloper.com/audio/-i-mini-motorways-i-and-the-delicate-art-of-marrying-complexity-and-minimalism) · [Wikipedia](https://en.wikipedia.org/wiki/Mini_Metro_(video_game))
- What works:
  - **[src]** Minimalist network design.
  - **[obs]** Drag-to-draw lines that snap to stations. Lines are thick, flat colour with rounded joins. The network *is* the information.
- **GM2 takeaways:**
  - Draw build routes with a finger and snap to cities.
  - Player networks are thick transit-diagram strokes, with an identity pattern as well as colour.

### Frostpunk 2 (11 bit)
- Links: [PCGamesN UI improvements](https://www.pcgamesn.com/frostpunk-2/ui-improvements) · [Xbox: gamepad adaptation](https://news.xbox.com/en-us/2025/09/18/adapting-frostpunk-2s-depth-to-a-gamepad/) · [TechRadar](https://www.techradar.com/gaming/frostpunk-2-review)
- What works:
  - **[src]** The UI was reworked after beta to read better: clearer faction icons, larger text.
  - **[src]** Icons sit on the edges so the top-down view stays clear.
  - **[src]** Radial menus pause time.
- What fails:
  - **[src]** It's hard to parse when things go wrong.
- **GM2 takeaway:** keep the edges for HUD and the centre for the world, and make failure states (shortage, unaffordable) the most legible states of all.

### Cities: Skylines II, Anno 117
- **Not researched this round** (Phase 2 refresh). Look at: CS2's info-view overlays (the map recoloured by a single variable) for resource and network views, and Anno's production-chain tooltips.

---

## C. Game UI and HUD archives, game feel

- **Game UI Database 2.0** ([Game Developer](https://gamedeveloper.com/design/game-ui-database-relaunches-with-new-features-video-support-and-over-55-000-screenshots), [80.lv](https://80.lv/articles/game-ui-database-2-0-has-been-released)):
  - **[src]** 55k+ screens and 1,700+ videos, filterable by screen type and HUD element. It covers video games, not board games.
  - **Use:** pause, settings and end-screen references in Phase 7.
- **"Juice It or Lose It"** (Jonasson and Purho, [GDC Vault](https://gdcvault.com/play/1016487/contactUs)) and the rebuttal **"Don't Juice It or Lose It"** ([GDC Vault](https://gdcvault.com/play/1020861/Don-t-Juice-It-or)):
  - **[src]** Juice makes a game feel alive. The rebuttal argues that too much polish costs immersion.
  - **GM2 takeaway:** juice is earned at payoff moments only. Planning moments stay quiet (`PRINCIPLES.md` §6).
- **Interface In Game** and GDC game-UI talks: **not yet browsed.**

---

## D. Real-time web 3D craft

- **three.js and WebGPU on iPad:**
  - **[src]** Safari 26 (Sep 2025) ships WebGPU on iOS/iPadOS ([web.dev](https://web.dev/blog/webgpu-supported-major-browsers)).
  - **[src]** three.js has had production WebGPU since r171, but WebGPURenderer is reported *slower* than WebGLRenderer on many-mesh scenes (r176–r183, [forum](https://discourse.threejs.org/t/webgpurenderer-2x-slower-cpu-and-5-10x-slower-first-frame-than-webglrenderer-on-many-mesh-scenes-r183-same-on-both-backends/91904)).
  - **[src]** A WebKit bug: skinned meshes with `powerPreference:"high-performance"` drop to about 20 fps ([bug 276959](https://bugs.webkit.org/show_bug.cgi?id=276959)).
  - **[src]** Bundle-size claims for three.js vary (168 KB to 1 MB), so it must be measured ([utsubo tips](https://www.utsubo.com/blog/threejs-best-practices-100-tips)).
  - **GM2 takeaway:** WebGL2 first, instanced geometry, no skinning, no `high-performance` hint. Measure the bundle in Phase 2.
- **Stylised shading and outlines:**
  - **[src]** A custom two-tone toon shader plus grain beat the stock toon material ([Codrops Ronin161](https://tympanus.net/codrops/2024/02/20/case-study-ronin161s-portfolio-2024/)).
  - **[src]** Full outlines as a post-process, edge detection on depth and normals ([three.js forum](https://discourse.threejs.org/t/how-to-render-full-outlines-as-a-post-process-tutorial/22674)).
  - **[src]** Moebius-style post-processing ([Maxime Heckel](https://blog.maximeheckel.com/posts/moebius-style-post-processing)).
  - **GM2 takeaway:** use a matte painted-miniature look (`PRINCIPLES.md` §3), with an outline pass only for readability of interactive pieces. Outlines are expensive on A-series chips, so they belong to the high tier only.
- **Awwwards and Shadertoy:** not browsed this round.

---

## E. Technical art writing
- 80.lv (above), [Nordic village day/night lighting](https://80.lv/articles/building-a-game-ready-nordic-village-scene-with-day-night-lighting-setups) **[src]**: one key light plus a sky/ambient gradient, swapped as presets for day and night.
- Polycount and ArtStation: not browsed this round.

---

## F. Infrastructure visual language
- **ENTSO-E grid map** ([entsoe.eu/data/map](https://www.entsoe.eu/data/map/)):
  - **[src]** It is deliberately schematic, with elements displaced from their true positions for clarity.
  - **[src]** Plant types have distinct symbols. Lines are shown by voltage class.
- **Swissgrid "tube map"** of the extra-high-voltage grid ([Swissgrid blog](https://www.swissgrid.ch/en/home/newsroom/blog/2021/20210120-01.html)):
  - **[src]** It drops geographic accuracy for clarity.
- **[obs]** Beck-style transit diagrams: 45°/90° segments, station ticks, interchange rings.
- **GM2 takeaways:**
  - Treat the connection graph as an *operator schematic* sitting on a geographic diorama. A toggle or zoom level switches between "world" and "plan" (this is where the old Grid Plan idea lives).
  - Plant-type symbols follow the utility-map convention: a distinct silhouette per fuel, never colour alone.

---

## Gaps to close at the Phase 2 refresh
1. Captures: Scythe, TM, Wingspan and Root on iPad, to measure card-lift, piece-move and tutorial timings. This needs Playwright, ffmpeg and yt-dlp, or your own recordings.
2. Everdell, Twilight Struggle, Gloomhaven, Cities: Skylines II, Anno 117.
3. Awwwards WebGL winners and Shadertoy lighting and outline techniques.
4. Interface In Game, plus GDC talks on board-game adaptation.

---

## Phase 2 refresh (2026-11-23)

**Changed since v1:**
- **Capture tools are now installed:** Playwright + WebKit, ffmpeg, yt-dlp, fontTools, Pillow (in `~/.gm2-venv`).
- **YouTube blocks yt-dlp from this machine** ("page needs to be reloaded"). Gameplay footage still can't be measured. The game-feel timings remain *proposed*, not measured. **Ask:** screen recordings of Scythe, TM or Wingspan from your iPad, dropped into `references/_private/video/`.
- **three.js bundle, measured** (r180, jsDelivr build files, gzip -9). All three below are measured, not quoted.
  - WebGL build (`three.module.min.js` + `three.core.min.js`): 720 KB minified, 179 KB gzip.
  - WebGPU build (`three.webgpu.min.js` + core): 961 KB minified, 260 KB gzip.
  - Our own renderer + geometry + world + director: 47 KB unminified, 17 KB gzip.

### Everdell (Dire Wolf Digital, 2022)
- Links: [Meeple Mountain](https://www.meeplemountain.com/reviews/everdell-digital/) · [148Apps](https://www.148apps.com/reviews/everdell-review) · [PC Gamer](https://pcgamer.com/one-of-boardgamegeeks-top-games-now-has-a-steam-version)
- What works: **[src]** a colourful 3D forest board on which low-poly pieces stand out.
- What fails:
  - **[src]** "A clunky tool for playing a game you already know."
  - **[src]** The visuals shove useful UI aside.
  - **[src]** It's weaker on small screens.
- **GM2 takeaway:** this is direct evidence for the Control desk. A beautiful board must not push the decision UI off screen. The desk keeps the decision surface fixed, and the world stays the hero above it.

### Cities: Skylines II info views
- Links: [Info views guide](https://gameplay.tips/guides/cities-skylines-ii-info-views-guide.html) · [PC Gamer on Iceflake's UI work](https://www.pcgamer.com/games/city-builder/cities-skylines-2s-new-developer-breaks-cover-on-its-plans-for-the-sequels-future-revealing-a-patch-that-will-include-changes-players-have-been-requesting-for-a-long-time/)
- What works:
  - **[src]** 33 info views recolour the city by one variable.
  - **[src]** Opening a related construction tool opens its info view automatically.
- What fails: **[src]** the toolbar needed a readability overhaul after launch.
- **GM2 takeaway:** "Grid Plan" becomes an *info view*. It opens automatically in the Build phase as cost tags over cities (prototyped), and later as a full plan-view toggle using direction B's ribbons.

### Still open
Twilight Struggle and Gloomhaven digital, Anno 117, Awwwards and Shadertoy, Interface In Game. Scheduled for the Phase 4 refresh.

---

## Phase 4 refresh (2026-11-23): world rendering
- **Bloom on mobile GPUs:**
  - **[src]** The dual (Kawase) filter downsamples and upsamples and matches Kawase quality "at much less cost" ([Bjorge, SIGGRAPH 2015 notes](https://community.arm.com/cfs-file/__key/communityserver-blogs-components-weblogfiles/00-00-00-20-66/siggraph2015_2D00_mmg_2D00_marius_2D00_notes.pdf)).
  - **[src]** Arm's Spellsouls case: the gain shrinks if the Gaussian already runs on a downscaled image ([Arm blog](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/post-processing-effects-on-mobile-optimization-and-alternatives)).
  - **[src]** Passes that read a previous render output are costly on tile-based GPUs, so keep the chain at reduced resolution ([Meta guidance](https://developers.meta.com/vr/documentation/unreal/gpu-impaired-algorithms/)).
  - **GM2 takeaway:** bloom only on the High tier, as a quarter-resolution threshold pass plus a small down/up pyramid, composited once.
- **Stylised outlines:**
  - **[src]** A Sobel filter on depth combined with a normal-difference term, with the depth threshold scaled by view angle to avoid grazing-angle artefacts ([Godot Shaders](https://godotshaders.com/?p=5028), [Ameye notes](https://alexanderameye.github.io/notes/edge-detection-outlines/)).
  - **[src]** 9 samples per pixel, falling back to 4 on low-end devices ([outline for stylized games](https://godotshaders.com/shader/outline-shader-for-stylized-games/)).
  - **GM2 takeaway:** a depth-only edge pass, 4 taps, High tier only. The ink colour comes from the look, and it's thin and soft, so it reads as print and not as a cartoon.
- **Coast water:**
  - **[src]** Stylised coast water uses depth-based colour and foam near shore; DREDGE fades detail with depth ([80.lv coastline shader](https://80.lv/articles/stylized-coastline-water-shader-made-in-unity), [DREDGE](https://unity.com/resources/crafting-dredge-cozy-atmospheric-horror)).
  - **GM2 takeaway:** a flat sea plate below the land, a lighter band along the coast, and gentle ripple lines in the shader. No reflections.
