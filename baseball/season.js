// Mochi Baseball: a season per league (2026-12-05 사용자 "약간 리그같은게 있을까 그래야 영상찍을때도 9이닝 붙으면 좋겟는데" → 1).
// Me + the league's 4 teams play each other once (4 games each). My game = the first result against that team on the map (3 innings);
// the other games play themselves as I go. After my 4 games the top two meet in a 9-inning final. Values: BALANCE.md '시즌'.
import { TEAMS } from './teams.js?v=21a0b6a'

export const SEASON = { FINAL_INN: 9, BEAT: 0.1, CAP: [0.2, 0.8], prize: (lg) => 60 + 40 * lg, hard: (n) => Math.max(0.8, 1 - 0.05 * (n - 1)) }
// 12-13 map seasons (사용자 "1,2,3,4" → 3): when all 12 teams have a star, Season 2 opens with the same teams a step stronger, and so on
// with no end. k(n) grows 1, 1.75, 2.31 ... towards 4, so a later season is never out of reach. Values: BALANCE.md '시즌 2 이상'.
export const TIER = { v: 0.03, con: 0.07, pow: 0.07, ctrl: 0.05, win: 0.05, coin: 0.2, coinMax: 2 }
export const tierK = (n) => (1 - Math.pow(0.75, Math.max(0, n - 1))) / 0.25
export function tierSide(side, n) {
  const k = tierK(n); if (!k) return side
  return { ...side, tier: n, win: side.win * (1 - TIER.win * k), pit: { ...side.pit, v: side.pit.v * (1 + TIER.v * k), ctrl: Math.min(0.95, side.pit.ctrl * (1 + TIER.ctrl * k)) }, lineup: side.lineup.map((b) => ({ ...b, con: b.con * (1 + TIER.con * k), pow: Math.min(1, b.pow * (1 + TIER.pow * k)) })) }
}
export const tierCoins = (n) => Math.min(TIER.coinMax, 1 + TIER.coin * Math.max(0, n - 1))
export const lgTeams = (lg) => TEAMS.map((t, i) => (t.lg === lg ? i : -1)).filter((i) => i >= 0)

// the six games between the four other teams, in a fixed order
function rivalGames(lg) { const ts = lgTeams(lg), g = []; for (let a = 0; a < ts.length; a++) for (let b = a + 1; b < ts.length; b++) g.push([ts[a], ts[b]]); return g }

export function newSeason(lg, n = 1) { return { lg, n, mine: {}, others: [], final: null } }

// a game between two other teams: the later team on the map is the stronger one
function simGame(a, b, rnd) {
  const p = Math.min(SEASON.CAP[1], Math.max(SEASON.CAP[0], 0.5 + SEASON.BEAT * (a - b))), aWins = rnd() < p
  const lo = Math.floor(rnd() * 4), hi = lo + 1 + Math.floor(rnd() * 4)
  return aWins ? { a, b, sa: hi, sb: lo } : { a, b, sa: lo, sb: hi }
}

// my first result against team i this season; the others catch up so the table moves with me. -> true if it counted
export function recordMine(s, i, us, them, rnd = Math.random) {
  if (s.mine[i] || s.final) return false
  s.mine[i] = { us, them }
  const all = rivalGames(s.lg), played = Object.keys(s.mine).length, want = Math.round(all.length * played / lgTeams(s.lg).length)
  while (s.others.length < want) { const [a, b] = all[s.others.length]; s.others.push(simGame(a, b, rnd)) }
  return true
}

// standings: [{ id: index | 'me', w, l, rd }] best first (wins, then run difference)
export function table(s) {
  const row = {}; const get = (k) => (row[k] ||= { id: k, w: 0, l: 0, rd: 0 })
  get('me'); for (const i of lgTeams(s.lg)) get(i)
  for (const [i, r] of Object.entries(s.mine)) { const me = get('me'), t = get(+i), d = r.us - r.them; if (d > 0) { me.w++; t.l++ } else { me.l++; t.w++ } me.rd += d; t.rd -= d }
  for (const g of s.others) { const A = get(g.a), B = get(g.b), d = g.sa - g.sb; if (d > 0) { A.w++; B.l++ } else { A.l++; B.w++ } A.rd += d; B.rd -= d }
  return Object.values(row).sort((x, y) => y.w - x.w || y.rd - x.rd || (x.id === 'me' ? -1 : y.id === 'me' ? 1 : y.id - x.id))
}
export const regularDone = (s) => Object.keys(s.mine).length >= lgTeams(s.lg).length
export const myPlace = (s) => table(s).findIndex((r) => r.id === 'me') + 1
// the final: me against the other of the top two, or (not in it) a result line for the two others
export function finalOf(s, rnd = Math.random) {
  if (!regularDone(s)) return null
  const [a, b] = table(s)
  if (a.id === 'me' || b.id === 'me') return { mine: true, rival: a.id === 'me' ? b.id : a.id }
  if (!s.final) { const g = simGame(a.id, b.id, rnd); s.final = { a: a.id, b: b.id, win: g.sa > g.sb ? a.id : b.id, sa: g.sa, sb: g.sb } }
  return { mine: false, ...s.final }
}
