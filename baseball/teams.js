// Mochi Baseball: the 12 rival teams (3 leagues) and the player's team. Numbers are explained in BALANCE.md.
// pit: hand 'L' = a lefty (mirror image: breaks go the other way; missing = righty), v = fastball speed (m/s, x10 = km/h on screen), mix = weights in sim.js TYPES order [fastball, curve, slider, change, sinker, cutter, splitter, knuckle] (missing = 0), ctrl 0..1, brk = break size
// bat: con = contact, pow = power, eye = does not chase balls, spd = running;  def: rng = fielders' range, arm = throw speed
// ring = how long before the plate the timing ring shows (s; 9 = always), win = how wide the player's timing windows are
// look: cap / jersey / trim / pants colours, hair = hair styles the team uses, extra = something only this team wears
const T = (id, abbr, lg, look, theme, pit, bat, def, ring, win, traits, boss = false) => ({ id, abbr, lg, look, theme, pit, bat, def, ring, win, traits, boss })
export const LEAGUES = ['lg1', 'lg2', 'lg3']
export const TEAMS = [
  T('sprouts', 'SPR', 0, { cap: 0x58c45a, jersey: 0xf3ffe6, trim: 0x2f8f3c, pants: 0xffffff, extra: 'leaf' }, 'day',
    { v: 10.6, mix: [1, 0, 0, 0], ctrl: 0.45, brk: 0.6 }, { con: 0.5, pow: 0.25, eye: 0.2, spd: 0.95 }, { rng: 0.82, arm: 0.88 }, 9, 1.3, ['tRookie', 'tSlow']),
  T('rockets', 'RKT', 0, { cap: 0xe8453c, jersey: 0xffffff, trim: 0xe8453c, pants: 0xe9edf5, extra: 'band' }, 'day',
    { v: 14.2, mix: [8, 0, 0, 2], ctrl: 0.5, brk: 0.8 }, { con: 0.52, pow: 0.38, eye: 0.3, spd: 1 }, { rng: 0.9, arm: 1 }, 9, 1.25, ['tFast']),
  T('twisters', 'TWS', 0, { cap: 0x8a5cf0, jersey: 0xf4edff, trim: 0x5b34c9, pants: 0xffffff, extra: 'glasses' }, 'day',
    { v: 11.8, mix: [3, 6, 1, 0], ctrl: 0.55, brk: 1.25, hand: 'L' }, { con: 0.54, pow: 0.34, eye: 0.35, spd: 1 }, { rng: 0.9, arm: 0.95 }, 9, 1.25, ['tCurve', 'tLefty', 'tMagic']),
  T('bulls', 'BUL', 0, { cap: 0x8b4a24, jersey: 0xffd9a8, trim: 0x8b4a24, pants: 0xfff3e0, extra: 'black' }, 'sunset',
    { v: 12, mix: [6, 1, 1, 2, 2], ctrl: 0.4, brk: 0.9 }, { con: 0.5, pow: 0.85, eye: 0.25, spd: 0.85 }, { rng: 0.85, arm: 1 }, 9, 1.2, ['tPower']),
  T('foxes', 'FOX', 1, { cap: 0xff8a2a, jersey: 0xfff6ea, trim: 0xd95f0e, pants: 0xffffff, extra: 'ears' }, 'day',
    { v: 12.6, mix: [5, 2, 2, 1, 0, 2], ctrl: 0.62, brk: 1 }, { con: 0.72, pow: 0.33, eye: 0.7, spd: 1.05 }, { rng: 1, arm: 1 }, 9, 1.1, ['tContact']),
  T('owls', 'OWL', 1, { cap: 0x2c3e73, jersey: 0xdfe6ff, trim: 0xf2c94c, pants: 0xe9edf5, extra: 'glasses' }, 'night',
    { v: 13.2, mix: [5, 1, 3, 1, 0, 0, 2], ctrl: 0.6, brk: 1.05 }, { con: 0.55, pow: 0.5, eye: 0.5, spd: 1 }, { rng: 1, arm: 1.05 }, 0.5, 1.1, ['tNight', 'tLateRing']),
  T('raindrops', 'RAN', 1, { cap: 0x19a7b8, jersey: 0xe6fbff, trim: 0x0e6f80, pants: 0xffffff, extra: 'band' }, 'rain',
    { v: 12.4, mix: [3, 1, 6, 0, 3], ctrl: 0.58, brk: 1.3, hand: 'L' }, { con: 0.56, pow: 0.45, eye: 0.45, spd: 0.95 }, { rng: 0.95, arm: 1 }, 9, 1.1, ['tRain', 'tSlider', 'tLefty']),
  T('turbines', 'TBN', 1, { cap: 0x21c58b, jersey: 0xfdfdfd, trim: 0x10805a, pants: 0x2b3a55, extra: 'black' }, 'sunset',
    { v: 12.8, mix: [4, 1, 1, 5, 0, 0, 3], ctrl: 0.62, brk: 1.1 }, { con: 0.6, pow: 0.3, eye: 0.5, spd: 1.16 }, { rng: 1.1, arm: 1 }, 9, 1.05, ['tSpeed', 'tChange', 'tSplit']),
  T('magicians', 'MAG', 2, { cap: 0xd13fb0, jersey: 0x2b2440, trim: 0xffd447, pants: 0x2b2440, extra: 'star' }, 'sunset',
    { v: 13, mix: [3, 2, 2, 2, 1, 1, 2, 4], ctrl: 0.7, brk: 1.35 }, { con: 0.6, pow: 0.5, eye: 0.55, spd: 1 }, { rng: 1.05, arm: 1.05 }, 9, 1, ['tMix', 'tKnuckle', 'tMagic']),
  T('titans', 'TTN', 2, { cap: 0x3a4a5e, jersey: 0xcfd8e3, trim: 0xe8453c, pants: 0x3a4a5e, extra: 'black' }, 'day',
    { v: 15, mix: [6, 0, 2, 1, 0, 2, 2], ctrl: 0.6, brk: 1 }, { con: 0.55, pow: 0.9, eye: 0.4, spd: 0.9 }, { rng: 1, arm: 1.15 }, 9, 1, ['tFast', 'tPower']),
  T('ninjas', 'NIN', 2, { cap: 0x23262e, jersey: 0x3a3f4c, trim: 0xff4d6d, pants: 0x23262e, extra: 'mask' }, 'night',
    { v: 13.6, mix: [4, 2, 2, 2, 0, 3, 3, 1], ctrl: 0.75, brk: 1.2, hand: 'L' }, { con: 0.66, pow: 0.4, eye: 0.7, spd: 1.14 }, { rng: 1.15, arm: 1.1 }, 0.32, 0.95, ['tNight', 'tLateRing', 'tSpeed', 'tLefty']),
  T('kings', 'KNG', 2, { cap: 0xffc93c, jersey: 0xfff7d6, trim: 0x7a4dd8, pants: 0xffffff, extra: 'crown' }, 'night',
    { v: 15.4, mix: [4, 2, 2, 1, 2, 2, 3, 1], ctrl: 0.8, brk: 1.3 }, { con: 0.64, pow: 0.72, eye: 0.65, spd: 1.05 }, { rng: 1.15, arm: 1.15 }, 0.45, 0.9, ['tBoss', 'tFast', 'tPower'], true),
]
export const MINE = { id: 'mochi', abbr: 'MOC', look: { cap: 0xff6b7d, jersey: 0xffffff, trim: 0xff6b7d, pants: 0xffffff, extra: '' }, pit: { v: 13.4, ctrl: 0.7, brk: 1.1 }, def: { rng: 1, arm: 1 } }

// small seeded generator: the same team always has the same nine kids
export function seeded(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
// batting order shape: lead-off runs, 3-4-5 hit hard, the bottom is weaker.  [con, pow, spd] added to the team's base
const ORDER = [[0.06, -0.1, 0.2], [0.08, -0.05, 0.1], [0.05, 0.1, 0], [-0.02, 0.2, -0.1], [0, 0.12, -0.05], [0, 0, 0], [-0.04, -0.04, 0], [-0.06, -0.08, 0.05], [-0.1, -0.12, 0]]
const NUMS = [1, 7, 10, 44, 25, 8, 3, 16, 21]
// hot / cold cells of the zone (3 x 3, top row first): +1 hot, -1 cold. Power hitters like it low and middle, everyone has holes.
function heatMap(r, pow, boss) {
  const h = [0, 0, 0, 0, 0, 0, 0, 0, 0], cells = [0, 1, 2, 3, 4, 5, 6, 7, 8].sort(() => r() - 0.5)
  const hot = boss ? 4 : 3, cold = boss ? 2 : 3
  if (pow > 0.6) { h[4] = 1; h[7] = 1 }
  let nh = h.filter((x) => x > 0).length, nc = 0
  for (const c of cells) { if (h[c]) continue; if (nh < hot) { h[c] = 1; nh++ } else if (nc < cold) { h[c] = -1; nc++ } }
  return h
}
// height (cm, sets his strike zone and his size), stance (a crouch shrinks the zone) and side: upper leagues bring more lefties and taller kids.
// Its own generator, so the old stats / looks of every kid stay the same.
const LEFTY = [[2, 6], [1, 4, 7], [1, 3, 5, 8], [0, 2, 3, 5, 7]] // batting slots of the lefties: league 1, 2, 3, the boss
function bodyOf(r2, team, i, pow) {
  const hand = LEFTY[team.boss ? 3 : team.lg].includes((i + TEAMS.indexOf(team)) % 9) ? 'L' : 'R', cm = Math.round(clamp(129 + team.lg * 4 + (pow - 0.45) * 22 + (r2() - 0.5) * 20, 116, 156))
  return { hand, cm, crouch: i === 0 || r2() < 0.12 }
}
export function lineupOf(team, idx) {
  const r = seeded(1000 + idx * 77), r2 = seeded(5000 + idx * 31), b = team.bat
  return ORDER.map((o, i) => ({ no: NUMS[i], i, con: clamp(b.con + o[0] + (r() - 0.5) * 0.06, 0.2, 0.95), pow: clamp(b.pow + o[1] + (r() - 0.5) * 0.08, 0.05, 1), eye: b.eye, spd: clamp(b.spd + o[2], 0.7, 1.45), heat: heatMap(r, b.pow + o[1], team.boss), v: Math.floor(r() * 1000), ...bodyOf(r2, team, i, b.pow + o[1]) }))
}
// the player's nine: a fast lead-off, a slugger batting fourth
const MY = [[0.62, 0.35, 1.25], [0.66, 0.42, 1.1], [0.62, 0.6, 1], [0.55, 0.92, 0.85], [0.58, 0.72, 0.9], [0.6, 0.5, 1], [0.56, 0.45, 1.05], [0.52, 0.4, 1], [0.5, 0.32, 1.1]]
export const myLineup = () => MY.map((s, i) => ({ no: [2, 6, 9, 50, 33, 11, 5, 14, 27][i], i, con: s[0], pow: s[1], eye: 0.5, spd: s[2], heat: [0, 0, 0, 0, 0, 0, 0, 0, 0], v: i * 131 + 7, hand: 'R', cm: [124, 131, 137, 149, 143, 134, 128, 126, 121][i], crouch: i === 0 }))
export const rivalSide = (idx) => ({ ...TEAMS[idx], lineup: lineupOf(TEAMS[idx], idx) })
export const mySide = () => ({ ...MINE, lineup: myLineup() })
