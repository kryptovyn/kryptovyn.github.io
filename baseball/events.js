// 12-13 event at-bats (TIMELINE 12-13 "1,2,3,4" → 4): the rules only, shared by game.js (the band, the gold star, the coins) and tools/balance.mjs (how often).
// walk: I bat in the last inning, tied or behind, the winning run at the plate or on base · loaded: I bat with the bases full
// save: I pitch the last inning leading by 1~3 · jam: I pitch with the bases full. Once per kind a match. Values: BALANCE.md '이벤트 타석'.
export const EV = { coins: 20, kinds: ['walk', 'loaded', 'save', 'jam'], hold: 1.3, saveLead: 3 }
// the event this batter starts (or ''), given the kinds already had this match
export function evKind(m, done) {
  const lead = m.score[1] - m.score[0], on = m.bases.filter(Boolean).length, last = m.inning >= m.last
  const ok = { walk: m.half === 1 && last && lead <= 0 && on >= -lead, loaded: m.half === 1 && on === 3, save: m.half === 0 && last && lead >= 1 && lead <= EV.saveLead, jam: m.half === 0 && on === 3 }
  return EV.kinds.find((x) => ok[x] && !done.has(x)) || ''
}
export const evStart = (m, k) => ({ k, half: m.half, s: [...m.score] })
// after a batter (r = nextBatter's answer): 1 = pulled off, 0 = missed, -1 = still on (a walk-off or a save runs over more than one batter)
export function evResult(e, m, r) {
  const lead = m.score[1] - m.score[0], runs = m.score[e.half] - e.s[e.half], won = m.over && m.result === 'win', end = r === 'over' || r === 'half'
  if (e.k === 'walk') return won ? 1 : end ? 0 : -1
  if (e.k === 'save') return won ? 1 : lead <= 0 || end ? 0 : -1
  if (e.k === 'loaded') return runs > 0 ? 1 : 0
  return runs === 0 ? 1 : 0
}
