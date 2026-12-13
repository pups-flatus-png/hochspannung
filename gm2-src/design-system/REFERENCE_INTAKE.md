# Reference intake

Moved from the project `CLAUDE.md`; paths are relative to this folder. `DECISION_LOG.md` rules there still apply.

**When the user supplies a reference** (recording, GIF, image, site, article, repo):
1. Inspect the real source: for video, frames with ffmpeg (contact sheet at 2 fps, then 10 fps around key moments).
   Say plainly what you could not open and ask only for that; never describe unseen content.
2. Extract the logic behind the look: principle, visual and motion traits with measured timings, technical approach.
3. Next free `REF-###` (001–099 user-supplied, 1xx researched, 2xx Aesthetics Bible); card from `_TEMPLATE.md`;
   one index row with tags from its vocabulary; status `exp`.
4. Add or extend rows in the matching libraries and `APPLICATION_MAP.md`; cross-link related IDs; note
   complements, contradictions and unexplored opportunities.
5. Never implement it, and never change an approved decision, without the user's instruction. When they decide,
   log a `DEC-###` and update the statuses (`exp` → `appr` → `impl`, or `rej` / `sup`).
