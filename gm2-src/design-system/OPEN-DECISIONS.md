# Open decisions (read by Mission Control)

Three decisions wait for you. Nothing below is decided or built. Each block: context, options, my recommendation, implications, dependencies. When you decide, I log it in `DECISION_LOG.md` and update `../../BACKLOG.md`; this file then drops the block. Format is fixed so Mission Control can read it (`## GM-nn title`, then bold labels).

## GM-07 Exploded city: which parts come apart?
- **Context:** DEC-031 accepted the study LS23, an exploded city used in the game rules; DEC-086 postponed a "what if" build gesture. The study splits a piece into plate, ceramic body and pigment ring. The real 3D pieces are a plinth plus a company building and have no ring, so the study cannot be applied to them as drawn.
- **Options:** (A) Explode the pieces as they are: plinth and building, two parts. (B) Give the 3D piece a pigment ring so all three parts of the study exist, then explode it. (C) Make the exploded view a rules-screen illustration only, drawn from the study, and leave the 3D pieces alone. (D) Drop the idea.
- **Recommendation:** C now, B only if the 2.2 material pass wants a ring for its own reasons. C satisfies the rules use at no risk to the board; A shows less than the study promised; D wastes an approved study.
- **Implications:** A is small and honest but plain. B changes every city silhouette and colour area on the board, so it touches the Bauhaus identity (principle 4, functional colour), all 19 maps' look and the 3D performance budget. C adds one illustration and, optionally, a tap-to-explode in the rules panel.
- **Depends on:** the 2.2 material pass (for B); nothing for A, C or D. Lifecycle row: EXPLORATION.

## GM-38 No jumpy screen changes: which of the eight to build?
- **Context:** `../GM38-JUMPS.md` lists eight places where a screen, key or panel cuts instead of moving (desk at every turn change, the empty key between phases, menu to poster, save and leave, map plates, the "Up to" key, the "Next move" key, the tip bubble). Each has a suggested reveal (mostly mask reveal P-M17, 120 to 240 ms) and a reduced-motion twin. Found by reading code, not by watching; not built. Not checked: setup steps, promo panel, ending screens, a live hot-seat run.
- **Options:** (A) Build 1 to 4 (the large ones seen every game). (B) Build 1 to 6. (C) All eight. (D) Build none now and fix cuts as they are met.
- **Recommendation:** A after your verdict on the grid (GM-45), then reassess 5 and 6 on the iPad. It removes the cuts a player sees every game and keeps the change inside the screens that GM-45 is touching anyway.
- **Implications:** Items 1 and 2 change how the desk and the key area are built (`screen.js`, the largest file), so they should be done one task at a time under DEC-152. Every item needs a reduced-motion version and an iPad feel check; durations are guesses until felt on the device. Items 3 and 4 add transitions between whole screens and can hurt load time if poorly done.
- **Depends on:** GM-45 (one grid first), GM-54 (an iPad run to judge timing), the motion tokens of the 2.2 motion pass. Lifecycle: motion direction "Mechanical" is APPROVED.

## GM-09 Questionnaire round 19: how do the ten answers get collected?
- **Context:** Round 19 was cut to ten open questions plus your three answers, and an own-topics page (https://claude.ai/artifact/5eXkHM3hX6qAUM6agHwjz3). It has waited for your ten answers since 13 Dec. I have not re-read the ten questions for this note; the artifact holds them.
- **Options:** (A) Answer the ten now in the artifact. (B) Wait until the iPad run (GM-54): several questions are likely to be answered by what you see on the device. (C) Retire the questionnaire format and ask open questions through Mission Control's decision list, one at a time, as they block work.
- **Recommendation:** B, then C for anything still open. A questionnaire written before any iPad check asks for opinions on things you have not yet felt; Mission Control already holds open decisions in the repository, so answers persist where the work is.
- **Implications:** A unblocks whatever the ten questions gate, at the risk of answers you would change after the iPad run. B delays them by one verification cycle. C removes a second place where decisions live.
- **Depends on:** GM-54 for B. No code depends on it.
