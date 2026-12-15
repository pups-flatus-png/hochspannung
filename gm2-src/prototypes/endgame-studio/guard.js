/* Endgame awareness: the rule half of the warning, pure functions over the engine's state. Nothing here changes a game.
   The engine ends the game after the build phase in which a company reaches the end count (RULES_N.end): everyone later in
   the build order still builds, then each company powers what it can once, and most cities powered wins
   (tie: most cash, then most cities). A second way to end: from round 12 on, three rounds in a row without a new city. */
const end = (E, S) => E.queries.rules(S).end;
const most = (S) => Math.max(...S.players.map(p => p.cities.length));
const canPower = (E, S, p) => { const o = E.queries.powerOptions(S, p, E.queries.bestPower(S, p)); return o ? o.powered : 0; };

/* Would this action trigger the end? null = no. Ask before E.apply: Cancel means not applying it. The same result, kept
   from a rival's action, is what the notice tells everyone else. */
export function endgameCheck(E, S, a) {
  if (S.fsm !== 'PHASE_4_BUILD_CITIES' || a?.type !== 'BUILD' || !E.validate(S, a).ok) return null;
  const after = S.seq.slice(S.seqIdx + 1), p = S.players[a.pid], list = a.cities || [], lim = end(E, S);
  if (most(S) >= lim) return null; // already triggered this phase
  if (p.cities.length + list.length >= lim) { const T = E.apply(S, a).state, q = T.players[a.pid]; // apply works on a copy
    return { kind: 'cities', pid: a.pid, city: list[lim - p.cities.length - 1], count: p.cities.length + list.length, end: lim, after, power: canPower(E, T, q) }; }
  /* the quiet end: the last builder of the phase passes and nobody has built for three rounds */
  const tot = S.players.reduce((x, q) => x + q.cities.length, 0) + list.length;
  if (!after.length && S.round >= 12 && tot === S.lastTot && S.idle + 1 >= 3) return { kind: 'idle', pid: a.pid, city: null, count: most(S), end: lim, after, power: canPower(E, S, p) };
  return null;
}
