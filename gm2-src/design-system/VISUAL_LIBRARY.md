# Visual Library

What the game looks like now, and which references feed each part. Values marked *code* are read from the current source; check them there before relying on them.

## Materials
| Element | Current | Refs | Status |
|---|---|---|---|
| Board | Porcelain + ivory synthesis: thick plate, dark walls, seams between region slabs, recessed sockets | REF-001 | impl (DEC-017, DEC-021) |
| Regions | Chromatic: muted pigment fired into each slab (ochre, oxide red, sage, slate blue, umber, mauve) | REF-001 | impl (studio log 1 Dec) |
| Cities | Ceramic pieces in sockets | REF-002, REF-005 | impl (DEC-021) |
| Links | Filament links, flush cables; cost on a round terminal | REF-001, REF-202 | impl |
| Table | Light, empty paper | REF-001 | impl (DEC-011) |
| Rejected | Square-cell speckle grain; gloss; bevel relief; plastic specular | REF-001 | rejected (studio log 1 Dec; PRINCIPLES §3) |

## Light and shadow
- Product-photography key with a neutral grade; headroom kept for the glow (DEC-018).
- Shadows follow height (P-M13). Coloured, lavender-tinted ambient shadow from REF-005 is **exp**: untested against the neutral grade.
- Emissive only where function demands it: lit windows, current on routes, the powered beam (P10, P11). Bloom only on the High tier (REF-117).

## Colour
- UI palette *code* `bauhaus/r15/tokens.js` `PAL` and `home.js` `HC`: paper `#F2EFE7`, ink `#161616`, red `#D7301F`, yellow `#F1BE00`, blue `#1E4D9F` / `#24587F`, plus green, orange, violet and brown for companies.
- Fuel colours are fixed: coal ink, oil blue, garbage yellow, uranium red (`RES_BH`).
- Red stays off the map (DEC-020). Identity is never colour alone (P12).
- Overprint (multiply) for overlaps on the flat layer: **exp** (REF-016).

## Typography
*code* `bauhaus/r15/r9.css`: display `--f-d` Futura; text `--f-t` Barlow; numbers `--f-n` IBM Plex Mono. City lettering is "system E", set into the board at fixed sizes (DEC-019).

## Shape
- A closed alphabet of about 12 Bauhaus elements for icons, tap states, tile motifs and posters (REF-014, REF-015): **exp**, awaiting review.
- Proposed fuel marks from that alphabet: coal square, oil half moon, garbage steps, uranium ring, eco quarter circle. Today's icons stay until you decide.

## Craft rules (exp, from REF-023; all auditable)
| Rule | What to check in GM2 |
|---|---|
| Concentric radius: inner radius = outer − padding | Desk plates, plant cards inside panels, buttons inside cards |
| Alpha borders | Hairlines that cross the board, paper and region colours |
| OKLCH lightness | Company colours and the six Chromatic region pigments at equal perceived lightness |
| Icon stroke = text stroke | Shape-alphabet icons against Futura and Barlow weights |
| Masked edges | Map carousel and fuel ladders fade through a mask, not opacity |
| `dvh`, not `vh` | r15 and the placement prototype use `vh` 5 times and `dvh` once; check them in the standalone PWA |
| Multiply for rasters on paper | Any image placed on paper (with REF-016 overprint) |

## Composition
- World edge to edge, HUD on the edges (P1). Flat poster layer for UI and ceremonies; tactile 3D layer for the board. The two never swap roles (`studio/refs/motion/notes.md` §15).
- Posters: 2–4 flat colours, large empty space, one hot signal (REF-201).
