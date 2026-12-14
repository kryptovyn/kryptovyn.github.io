// Mochi Baseball: level-up traits (2026-12-13 사용자 "1,2,3,4" → 2). Each time my pitcher or my batter reaches a new Lv, he picks one of
// three cards. Six traits per player, each up to Lv 3. A trait is a small multiplier on the match's own values at one kind of moment
// (sim.js playerSwing winK / bat.pow, my pitch's v · brk · gauge gold). Only the half I play myself uses them (the AUTO half does not).
// Values and the win-rate check: BALANCE.md '특성'.
export const PERK_MAX = 3
const onBase = (m) => m.bases.some(Boolean)
// when: the moment it works (m = the match, x = the pitch for a batter / the pitch type for a pitcher); per Lv: win = timing windows,
// pow = added power (0..1 scale), gold = gauge gold width, v = pitch speed, brk = break. ico = the card's picture
export const PERKS = {
  bat: {
    first: { ico: '⚡', when: (m) => m.balls === 0 && m.strikes === 0, win: 0.04 },
    two: { ico: '🛡️', when: (m) => m.strikes === 2, win: 0.045 },
    clutch: { ico: '🎯', when: onBase, win: 0.025, pow: 0.02 },
    lead: { ico: '💥', when: (m) => !onBase(m), pow: 0.02 },
    late: { ico: '🔥', when: (m) => m.inning >= m.reg, win: 0.035 },
    fast: { ico: '🚀', when: (m, x) => !!x && x.type === 'fb', win: 0.04 },
  },
  pit: {
    out: { ico: '🌀', when: (m) => m.strikes === 2, brk: 0.05 },
    first: { ico: '🎯', when: (m) => m.balls === 0 && m.strikes === 0, gold: 0.08 },
    jam: { ico: '🛡️', when: onBase, gold: 0.07 },
    heat: { ico: '🔥', when: (m, x) => x === 'fb', v: 0.012 },
    spin: { ico: '🪄', when: (m, x) => x !== 'fb', brk: 0.03 },
    close: { ico: '👑', when: (m) => m.inning >= m.reg, v: 0.008, gold: 0.05 },
  },
}
export const PERK_KEYS = { bat: Object.keys(PERKS.bat), pit: Object.keys(PERKS.pit) }
// what a side's traits do now: { win, pow } for my batter (x = the pitch), { v, brk, gold } for my pitcher (x = the pitch type)
export function batMod(have, m, x) {
  const o = { win: 1, pow: 0 }; if (!have || !m) return o
  for (const k in have) { const P = PERKS.bat[k], n = have[k] | 0; if (!P || !n || !P.when(m, x)) continue; o.win += (P.win || 0) * n; o.pow += (P.pow || 0) * n }
  return o
}
export function pitMod(have, m, x) {
  const o = { v: 1, brk: 1, gold: 1 }; if (!have || !m) return o
  for (const k in have) { const P = PERKS.pit[k], n = have[k] | 0; if (!P || !n || !P.when(m, x)) continue; o.v += (P.v || 0) * n; o.brk += (P.brk || 0) * n; o.gold += (P.gold || 0) * n }
  return o
}
export const perkSum = (have) => Object.values(have || {}).reduce((a, n) => a + (n | 0), 0)
// cards owed: one per Lv reached past Lv.1, less the trait levels already picked (an older save at Lv.5 gets its four at once)
export const perksOwed = (lv, have) => Math.max(0, Math.min(lv - 1, PERK_KEYS.bat.length * PERK_MAX) - perkSum(have))
// three cards (fewer when nearly all are MAX): traits not at MAX, in a random order
export function perkDeal(side, have, rnd = Math.random) {
  const free = PERK_KEYS[side].filter((k) => ((have && have[k]) | 0) < PERK_MAX)
  for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [free[i], free[j]] = [free[j], free[i]] }
  return free.slice(0, 3)
}
// a clean copy from a save (unknown keys out, 0..MAX)
export const perkClean = (side, have) => Object.fromEntries(PERK_KEYS[side].map((k) => [k, Math.max(0, Math.min(PERK_MAX, Math.floor(+(have && have[k]) || 0)))]).filter(([, n]) => n))
