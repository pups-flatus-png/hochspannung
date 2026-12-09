# GM2 Design Principles (v1, 2026-11-23)

> Consolidated, with superseded parts marked, in `../design-system/DESIGN_PRINCIPLES.md` (2026-12-09). §2 (painted diorama) no longer applies.

These are opinionated rules distilled from `REFERENCES.md`. Every design, motion and UI skill reads this file first. To break a rule, name the rule and give the reason in the review. The bracketed tags name the references a rule draws on.

## 1. Hierarchy of the screen
1. **The world is the interface.** The board fills the screen edge to edge. The HUD lives on the edges and never takes more than ~18 % of the short axis in landscape or ~24 % in portrait. [Scythe critique, Frostpunk 2]
2. **One decision at a time.** At any moment there is exactly one primary action, drawn in the action colour. Everything else is secondary or hidden. [Spirit Island]
3. **Preview before commit.** Every action shows its cost, the result and what remains (money after, storage after) *on the board* before the player commits. [Islanders, Spirit Island, PRODUCT.md]
4. **Failure states are the most legible states.** "Not enough money", "no storage", "unreachable" and "resource sold out" each get a distinct shape and wording, not only a grey tint. [Frostpunk 2]
5. **Whose turn it is can be seen from across the table.** The active player's identity lights the board edge and their mat, and the camera favours their network. [user pain point]

## 2. Art-style sheet (fixed before any modelling) [Dorfromantik]
- **Look:** a painted miniature diorama on a *planning table*. Matte surfaces, never plastic.
- **Light:** one warm key light from the upper left, about 35° elevation, constant direction in every scene. A sky/ground hemisphere fill provides the ambient light. Shadows are soft (PCF or a baked contact blob); there are no hard black shadows.
- **Palette ratio:** 70 % neutral ground (desaturated land and paper), 20 % player identity colours, 10 % action and highlight. Saturation increases with importance.
- **Players:** each player has a colour, a pattern (stripe, dot, hatch, chevron, solid, ring) and an emblem. Identity is never carried by colour alone.
- **Resources:** coal is a faceted dark lump, oil a ribbed barrel, garbage a tied bag, uranium a capped cask with a band. They read by silhouette at 24 pt.
- **Bloom:** restrained. Only emissive things glow (lit windows, power flow, the action highlight).

## 3. Materials
- Use a single custom lit material family: Lambert-like diffuse, a gentle wrap, a tiny rim, and **no specular hotspots** (specular is what makes things look like plastic).
- Use hand-tuned AO for contact (a vertex or blob AO under every piece). Pieces must look *placed*, not floating.
- **No bevel/relief shading on the board.** The old look failed on exactly this.
- The board is not a board on a tray: the land extends past the frame into a fog or paper vignette.

## 4. Typography and HUD
- The HUD is crisp DOM/SVG drawn over the 3D canvas. Text is never rendered in 3D, except titles staged in the world.
- Use one display face for numbers and titles (tabular figures, as numbers change constantly) and one humanist sans for text. I'll test whether the current Orbitron/Barlow pair survives at iPad sizes in Phase 2.
- Minimum text is 13 pt and minimum tap target 44 pt. Text meets WCAG AA contrast against its *actual* backdrop, including over the 3D scene.
- Numbers that change animate with a counting roll (about 300 ms) and leave a short-lived delta chip (+12 / −7).
- A no-overlap budget: every HUD region has a fixed box per layout. Content that doesn't fit shortens (abbreviate, then use an icon, then hide), never overflows.

## 5. Motion [Wingspan, Townscaper, Juice/Don't-Juice]
- **Respond first, animate second.** The touch response (scale 0.97, a shadow lift) shows on the next frame. The meaning plays out afterwards.
- **Weight:** heavier things move slower and land harder. Lumps and casks fall with overshoot and a settle. Paper and cards float.
- **Arcs, not lines:** anything that travels follows an arc, with anticipation (a 60–100 ms wind-up) and follow-through.
- **Staggering:** groups stagger 40–70 ms per item, and the whole group finishes within 600 ms.
- **Calm tempo by default:** planning is quiet, with only ambient life. Juice is earned at payoff moments (auction won, city lit, income).
- **Everything is skippable** (tap anywhere to fast-forward), with 1×, 2× and instant speeds. Reduced motion replaces travel with cross-fades and keeps every state change visible.
- Input is never blocked by decoration.

## 6. Camera
- The player owns the camera. Phase cameras suggest a framing and fly there only if the player hasn't touched the camera in this phase. A flight can be cancelled by any touch.
- Camera flights run 0.8–1.4 s, ease-in-out, along a slight arc. The camera never rolls.
- Pinch, pan and rotate are clamped to soft limits with rubber-banding. Rotation snaps back towards north when released near it.

## 7. Network graphics [Mini Metro, ENTSO-E, Swissgrid]
- Player connections are thick schematic strokes with rounded joins, carried by pylons or cables in the 3D world and simplified in "plan view".
- Shared links (several players on one link) run as parallel offset strokes, never stacked on top of each other.
- City slots show owner emblems in the slot itself, so colour-blind players can tell who owns what.

## 8. Device posture
- Landscape: thumbs rest at the lower left and lower right. Primary actions go on the bottom edge on the side set by handedness, and information goes at the top.
- Portrait: the board takes the top ~60 %, and the active-decision console sits at the bottom within thumb reach.
- Flat on a table: there is no "up" for opponents. Pass-and-play handover screens rotate to face the next player's edge if you choose that.
