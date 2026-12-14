// Mochi Baseball: the training ground's rules (no drawing): the six drills, how a stat grows, what a session costs, the coins a match pays,
// and how the trained stats change the match. The game, tools/balance.mjs and tools/check.mjs share it. Every number is in BALANCE.md '훈련'.
// P = training points of a stat (0..50), the screen shows 50 + P (50 at the start, 100 at the end); f = P / 50 is what the rules use.
import { K, PITCH, inZone } from './sim.js?v=21a0b6a'
export const STATS = ['cmd', 'vel', 'brk', 'con', 'pow', 'eye']
export const PMAX = 50
// one drill = one stat. arm = a throwing drill (the arm rests after it). n = balls, max = best score, medal = gold / silver / bronze scores
export const DRILLS = {
  bullpen: { stat: 'cmd', arm: true, side: 'pit', n: 10, max: 30, medal: [28, 24, 17] },
  longtoss: { stat: 'vel', arm: true, side: 'pit', n: 8, max: 100, medal: [80, 70, 55] }, // the farthest throw that reached the partner, metres
  spin: { stat: 'brk', arm: true, side: 'pit', n: 8, max: 24, medal: [20, 17, 12] },
  fronttoss: { stat: 'con', arm: false, side: 'bat', n: 15, max: 60, medal: [44, 38, 28] },
  bp: { stat: 'pow', arm: false, side: 'bat', n: 10, max: 0, medal: [950, 800, 600] }, // metres on screen (game metres x DIST), home run +20
  track: { stat: 'eye', arm: false, side: 'bat', n: 12, max: 28, medal: [26, 22, 17] },
}
export const DRILL_KEYS = Object.keys(DRILLS)
export const TR = {
  gain: { gold: 8, silver: 5, bronze: 3 }, soft: 60, // P gained = gain x (1 - P / soft), rounded, at least 1; no medal = 1
  caps: [20, 35, 50], // P cap before league 2 opens, before league 3 opens, after
  cost: { base: 10, perP: 0.5 }, // coins per session = 10 + floor(P / 2); the first session of each drill is free
  coins: { win: [20, 40, 70], boss: 100, star: 20, gold: 30, lose: 10 },
  // what f = 1 does in a match (BALANCE.md '훈련' table)
  eff: { gold: 0.2, ctrl: 0.08, v: 1.0, brk: 0.15, win: 0.1, pow: 0.07, ring: 0.15 }, // the stand-in player's eye (read + 0.06 f, fooled x (1 - 0.25 f)) is in sim.js botSwing
  tired: { v: -0.6, ctrl: -0.05, gold: 0.88 }, // a tired arm (a pitching drill right before the match, no rest day between): about 60 % of a full training's pitcher gain, taken away
  kings: { v: 0.6, con: 0.04 }, // the Kings train too: t = mean f of the six stats
  DIST: 2.5, // the kids' park is small (fence 34..40 m): distances on screen are game metres x 2.5 (fence = 85..100 m)
}
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const fresh = () => Object.fromEntries(STATS.map((s) => [s, 0]))
// 12-05 the shop (사용자 "코인으로 뭐하는데?" -> 1 장비 상점): four items, three Lv each; a Lv adds P to its stats on top of training (past PMAX too)
export const GEAR = { bat: ['pow', 'con'], cap: ['eye'], glove: ['cmd', 'brk'], spikes: ['vel'] }
export const GEAR_KEYS = Object.keys(GEAR)
export const GEAR_LV = { add: 4, max: 3, cost: [120, 300, 600] } // Lv n = +4n P; values: BALANCE.md '상점'
export const gearCost = (lv) => GEAR_LV.cost[lv] // the price of the next Lv (lv = owned now), undefined at MAX
export function gearP(P, gear) { const o = { ...P }; for (const k of GEAR_KEYS) for (const s of GEAR[k]) o[s] = (o[s] || 0) + GEAR_LV.add * ((gear && gear[k]) || 0); return o }
export const gearAdd = (gear, s) => GEAR_KEYS.reduce((a, k) => a + (GEAR[k].includes(s) ? GEAR_LV.add * ((gear && gear[k]) || 0) : 0), 0)
export const fOf = (P, s) => clamp(((P && P[s]) || 0) / PMAX, 0, 1 + GEAR_LV.add * GEAR_LV.max / PMAX)
export const meanF = (P) => STATS.reduce((a, s) => a + fOf(P, s), 0) / STATS.length
export const shown = (P, s) => 50 + Math.round((P && P[s]) || 0)
// stars: { teamId: n } and the team list -> the P cap now (league 2 opens with a star on the last league 1 team, league 3 on the last league 2 team)
export function capOf(stars, teams, all = false) {
  if (all) return TR.caps[2]
  const last = (lg) => { let i = -1; teams.forEach((t, k) => { if (t.lg === lg) i = k }); return i }
  if ((stars[teams[last(1)].id] || 0) >= 1) return TR.caps[2]
  if ((stars[teams[last(0)].id] || 0) >= 1) return TR.caps[1]
  return TR.caps[0]
}
export function medalOf(drill, score) { const m = DRILLS[drill].medal; return score >= m[0] ? 'gold' : score >= m[1] ? 'silver' : score >= m[2] ? 'bronze' : '' }
export const gainOf = (medal, P) => medal ? Math.max(1, Math.round(TR.gain[medal] * (1 - P / TR.soft))) : 1
// P after a session, kept under the cap
export const grow = (P, medal, cap) => Math.min(cap, P + gainOf(medal, P))
export const costOf = (P, first) => first ? 0 : TR.cost.base + Math.floor(P * TR.cost.perP)
// coins for a finished match: a win pays by league (the boss more), each new star and each new gold star adds; a loss or a draw pays a little
export function matchCoins(team, result, newStars, newGold) {
  if (result !== 'win') return TR.coins.lose
  return (team.boss ? TR.coins.boss : TR.coins.win[team.lg]) + newStars * TR.coins.star + newGold * TR.coins.gold
}
// the next drill to suggest: the lowest stat whose drill is open now (the arm rests -> a batting drill)
export function nextDrill(P, armRest, cap) {
  let best = null, bp = 1e9
  for (const d of DRILL_KEYS) { const D = DRILLS[d], p = P[D.stat] || 0; if ((D.arm && armRest) || p >= cap) continue; if (p < bp) { bp = p; best = d } }
  return best
}

// ---------------------------------------------------------------- what the trained stats do in a match
// my pitcher: { v, ctrl, brk } -> trained, plus goldK (the gauge's gold gets wider with control)
export function trainedPit(pit, P, tired = false) {
  const E = TR.eff, T = tired ? TR.tired : { v: 0, ctrl: 0, gold: 1 }
  return { ...pit, v: pit.v + E.v * fOf(P, 'vel') + T.v, ctrl: pit.ctrl + E.ctrl * fOf(P, 'cmd') + T.ctrl, brk: pit.brk + E.brk * fOf(P, 'brk'), goldK: (1 + E.gold * fOf(P, 'cmd')) * T.gold, tired }
}
// my nine hit harder with power (never past 1)
export function trainedLineup(lineup, P) { const k = TR.eff.pow * fOf(P, 'pow'); return lineup.map((b) => ({ ...b, pow: Math.min(1, b.pow + k) })) }
// my timing windows widen with contact
export const winKOf = (P) => 1 + TR.eff.win * fOf(P, 'con')
// eye: the late ring of a night team shows earlier (a ring of 9 = always on stays); the stand-in player reads balls better instead
export const ringOf = (ring, P) => ring >= 9 ? ring : ring + TR.eff.ring * fOf(P, 'eye')
export const eyeOf = (P) => fOf(P, 'eye')
// the Kings train too: faster fastball, better contact (only the boss; t = 0 leaves them as they were)
export function kingsTrain(side, P) {
  const t = meanF(P); if (!side.boss || t <= 0) return side
  return { ...side, pit: { ...side.pit, v: side.pit.v + TR.kings.v * t }, lineup: side.lineup.map((b) => ({ ...b, con: b.con + TR.kings.con * t })), trained: t }
}

// ---------------------------------------------------------------- the drills' balls and scores (the game and tools/drills.mjs use the same)
// zone numbers are the plain 135 cm zone (nobody at the plate in the pitching drills): centre height K.ZY, half sizes ZW / 2, ZH / 2
const HW = K.ZW / 2, HH = K.ZH / 2
// 1. bullpen (control): the catcher sets the mitt on a corner or low in the middle; fastballs only; the needle speeds up every 3 balls
const SPOTS = [[0.7, -0.7], [-0.7, 0.7], [-0.7, -0.7], [0.7, 0.7], [0, -0.75]], SPOT_ORDER = [4, 0, 1, 2, 3, 0, 4, 3, 1, 2]
export const bullpenMitt = (i) => { const s = SPOTS[SPOT_ORDER[i % SPOT_ORDER.length]]; return [s[0] * HW, K.ZY + s[1] * HH] }
export const bullpenSweep = (i) => 0.8 * Math.pow(0.94, Math.floor(i / 3)) // league 2 speed, 6 % faster every 3 balls
// in the mitt (0.06 m) 3 "POP!" · next to it (0.15 m) 2 · a strike 1 · a ball 0
export function scoreMitt(cx, cy, tx, ty) { const d = Math.hypot(cx - tx, cy - ty); return d <= 0.06 ? 3 : d <= 0.15 ? 2 : inZone(cx, cy) ? 1 : 0 }
// 2. long toss (velocity): 5 stretch-out throws (high arc, the partner steps back on a clean one), then 3 pull-downs (on a line, speed gun)
// long toss: the partner starts at catch-play distance and backs up after each throw that reaches him (gold = in the glove +10 m, green = one hop +5 m),
// a short one brings him one step back in (-5 m). The needle quickens as the gap grows. Score = the farthest throw that reached him (screen metres)
export const LT = { d0: 20, up: { perfect: 10, good: 5 }, back: 5, max: 100, sweep: 0.72, faster: 0.02 }
export const ltSweep = (d) => LT.sweep * Math.pow(1 - LT.faster, (d - LT.d0) / 5)
export const ltNext = (d, cls) => LT.up[cls] ? Math.min(LT.max, d + LT.up[cls]) : Math.max(LT.d0, d - LT.back)
export const ltScore = (d, cls) => LT.up[cls] ? d : 0
// 3. spin work (break): two of each breaking ball; the mitt sits on the corner it breaks into, the ring where it starts (mitt - the break)
export const SPIN_TYPES = ['cv', 'sl', 'ch', 'fk']
export const spinType = (i) => SPIN_TYPES[Math.floor(i / 2) % SPIN_TYPES.length]
export const spinSweep = (i) => 0.85 * Math.pow(0.97, i)
export function spinMitt(type, hand = 'R') { const bx = PITCH[type].bx * (hand === 'L' ? -1 : 1); return [Math.abs(bx) > 0.05 ? Math.sign(bx) * 0.65 * HW : 0, K.ZY - 0.65 * HH] }
export const SPIN_GREEN = 0.75 // a mixed spin (green) breaks only this much: it passes the ring and ends next to the mitt
export function scoreSpin(cls, cx, cy, tx, ty) { const d = Math.hypot(cx - tx, cy - ty); return cls === 'perfect' && d <= 0.08 ? 3 : cls !== 'miss' && d <= 0.16 ? 2 : inZone(cx, cy) ? 1 : 0 }
// 4. front toss (contact): soft tosses, slow and less slow, in / middle / away. side -1 = inside (a righty stands at -x), 0, +1 = away
const TOSS_SIDES = [0, -1, 1, 0, 1, -1, -1, 0, 1, 1, 0, -1, 0, -1, 1]
export function tossPitch(i, rnd = Math.random) { const side = TOSS_SIDES[i % TOSS_SIDES.length]; return { side, v: rnd() < 0.5 ? 7.2 : 8.6, cx: side * 0.62 * HW + (rnd() - 0.5) * 0.04, cy: K.ZY + (rnd() - 0.5) * 0.3 } }
// perfect 3 · good 2 · weak 1 · foul / miss 0, +1 squared up: inside hit out front (early = pulled), away hit deep (late = pushed), middle on time
export function scoreToss(cls, e, side) {
  const base = { perfect: 3, good: 2, weak: 1 }[cls] || 0; if (!base) return { pts: 0, sq: false }
  const sq = side < 0 ? e < -0.006 : side > 0 ? e > 0.006 : Math.abs(e) <= 0.02; return { pts: base + (sq ? 1 : 0), sq }
}
// 5. batting practice (power): the coach throws real fastballs down the middle
export function bpPitch(i, rnd = Math.random) { return { v: 10.8 + rnd() * 0.8, cx: (rnd() - 0.5) * 0.3, cy: K.ZY + (rnd() - 0.5) * 0.24 } }
// how far it carried (screen metres): where it first lands, a home run +20
export function bpScore(play) {
  const p = play.pts, n = p.length / 3; let d = 0
  for (let i = 6; i < n; i++) { d = Math.hypot(p[i * 3], p[i * 3 + 2]); if (p[i * 3 + 1] <= 0.05) break }
  const m = Math.round(d * TR.DIST); return { m, pts: m + (play.kind === 'hr' ? 20 : 0), hr: play.kind === 'hr' }
}
export const BP_FLAGS = [28, 34, 40] // game metres = 70 · 85 · 100 on screen
// 6. pitch tracking (eye): a rival mixes all eight pitches; swing at strikes, take balls. Dots: big (1-4), small (5-8), none (9-12: read the spin)
export const TRACK_PIT = { v: 13.2, mix: [4, 2, 2, 1, 2, 2, 3, 1], ctrl: 0, brk: 1.2 }
export const trackDot = (i) => i < 4 ? 2 : i < 8 ? 1 : 0
export const scoreTrack = (i, zone, swung) => zone === swung ? (i >= 8 ? 3 : 2) : 0

// ---------------------------------------------------------------- two players (2026-12-05 사용자 "투수, 타자 나눠서 키우기")
// the pitcher owns cmd · vel · brk, the batter owns con · pow · eye (the old one hexagon splits by itself: the stats never mixed).
// Each player has his own level from xp; coins stay shared. BALANCE.md '선수 레벨'.
export const SIDE_STATS = { pit: ['cmd', 'vel', 'brk'], bat: ['con', 'pow', 'eye'] }
export const LV = {
  xp: { drill: 20, gold: 10, win: 40, lose: 15 }, // a drill of his own side (+10 for gold); a match he played in (a win or not)
  need: (lv) => 60 + 40 * lv, // xp from Lv.n to Lv.n+1: 100, 140, 180 ...
  coins: (lv) => 10 * lv, // coins for reaching Lv.n
}
export function levelOf(xp) { let lv = 1, x = Math.max(0, xp | 0); while (x >= LV.need(lv)) { x -= LV.need(lv); lv++ } return { lv, cur: x, need: LV.need(lv) } }
// which players a match trains: role 'pit' -> pitcher only, 'bat' -> batter only, 'both' -> both
export const sidesOf = (role) => role === 'pit' ? ['pit'] : role === 'bat' ? ['bat'] : ['pit', 'bat']
