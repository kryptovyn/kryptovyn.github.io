// The one opponent: it does not only ask "does this drop stand?" but "what is left for the other side after it?".
// For each drop that stands it rolls every kind of object onto the new tower and counts how many spots still hold:
// few spots left = the player it hands the worst of three objects to is in trouble. A spot is only taken when the AI
// itself would still find a place on that tower if the player gets through (weight w).
// Same physics (sim.js), no Math.random, generators (one roll-out per yield) like ai.js.
import { trial, stageOf, ANGLES } from './sim.js'
import { candidates, score } from './ai.js'

// Trained networks can be plugged in here to measure them (tools/boss_duel.mjs); the game itself runs on physics alone.
const nets = { spots: null, room: null }
export const setNets = (n) => Object.assign(nets, n)
const roomReady = () => !!nets.room, ballRoom = (...a) => nets.room(...a), spotsReady = () => !!nets.spots, pickSpots = (...a) => nets.spots(...a)

// n: drops tested for itself · top: how many of the standing ones are looked at one turn further · m: drops per object there
// h: how many spots the player is thought to try · w: weight of its own next turn · give: drops per offered object
// risk: how many of the towers the player could leave are tried with a round thing · tip: how much a tower with no balance left counts against a spot
// fair: rounds of the short look every standing spot gets first · ball: weight of 'no room left for a ball' as the network sees it (value.js)
// all: it looks through every object in play for the one to hand over (not 3 random ones), so one object without a place is enough
export const BOSS = { n: 48, top: 6, m: 6, h: 4, w: 3, give: 32, risk: 14, tip: 0, all: true, fair: 0, ball: 0, noise: 0 }
// A device that gets through only this many roll-outs before it has to answer compares its spots evenly first (fair):
// 300 roll-outs 273 -> 286 of 300 won, 600 no difference, 1000 worse (BALANCE.md).
export const SLOW_ROLLS = 450
export const levelFor = (rolls) => rolls && rolls <= SLOW_ROLLS ? { ...BOSS, fair: 4 } : BOSS
// The one place it is played on: fixed physics, only the scenery and the pool of objects change (game.js).
export const BOSS_STAGE = { ...stageOf(6), g: -10, baseW: 3.0, wind: 0 }
// Objects in play after `turn` drops: one more shelf of objects every two rounds.
export const shelfAt = (turn) => Math.min(6, 1 + Math.floor(turn / 4))
const ROUND = ['ball', 'jelly', 'balloon', 'ice', 'clock', 'banana', 'skull'] // what rolls or slides off: the player's best weapon
const midOf = (objs) => objs.length ? objs.reduce((s, o) => s + o.poses[0][0], 0) / objs.length : 0

// Chance that the worst of 3 random objects has quality q (list per object, higher = worse): expected maximum of 3.
export function worstOf3(list) {
  const s = list.slice().sort((a, b) => b - a), N = s.length
  if (N <= 3) return s[0] || 0
  let e = 0; const all = N * (N - 1) * (N - 2) / 6
  for (let i = 0; i < N - 2; i++) e += s[i] * ((N - 1 - i) * (N - 2 - i) / 2) / all
  return e
}
// Yields {c} per roll-out ({c, look} for the player's side); enough() = answer now with the best so far. Returns {x, ai, best, tested}.
// where to test: the spots the trained network trusts most out of ten times as many (prior.js), or anywhere when it is not loaded
const spotsFor = (stage, objs, turn, type, n, rng, level) => level.spots !== false && spotsReady() ? pickSpots(stage, objs, turn, type, candidates(stage, objs, n * 10, rng), n, rng) : candidates(stage, objs, n, rng)
export function* bossPlace(stage, objs, turn, type, pool, level, rng, by = 'ai', enough = () => false) {
  const mid = midOf(objs), cands = [], ahead = { ...stage, lite: true }
  const test = function* (n, near) {
    for (const c of near || spotsFor(stage, objs, turn, type, n, rng, level)) { c.res = trial(stage, objs, turn, type, c.x, c.ai, by); c.score = score(c.res, c, mid); cands.push(c); yield { c }; if (enough() && (cands.length >= 2 * level.n || cands.some((d) => !d.res.fallen))) return }
  }
  yield* test(level.n)
  // nothing stands yet: keep looking before giving up
  for (let k = 0; k < 4 && !(enough() && cands.length >= 2 * level.n) && !cands.some((c) => !c.res.fallen); k++) {
    // every other round it searches right around the drops that held on longest instead of anywhere
    const held = k % 2 ? null : cands.slice().sort((a, b) => b.res.steps - a.res.steps).slice(0, 8)
    yield* test(level.n, held && Array.from({ length: level.n }, (_, i) => { const c = held[i % held.length]; return { x: c.x + (rng() - 0.5) * 0.16, ai: i % 3 ? c.ai : (c.ai + (i % 2 ? 1 : ANGLES - 1)) % ANGLES } }))
  }
  let ok = cands.filter((c) => !c.res.fallen && !c.res.timeout).sort((a, b) => b.score - a.score)
  if (!ok.length) { cands.sort((a, b) => b.score - a.score); return { x: cands[0].x, ai: cands[0].ai, best: cands[0], tested: cands } }
  // the steadiest one, then spread over the rest so different kinds of spots get looked at
  const look = [], T = Math.min(level.top, ok.length)
  for (let i = 0; i < T; i++) look.push(ok[Math.floor(i * ok.length / T)])
  // A slow phone runs out of time after one spot looked at closely, and then nothing was compared. So first every spot gets
  // the same short look, one drop of each object at a time, and the worse half is dropped after two rounds.
  let quickBest = null, deep = 0
  if (level.fair) {
    let live = look.map((c) => ({ c, falls: pool.map(() => 0), n: 0, all: 0, stood: [] }))
    const rate = (l) => {
      const mean = (l.all + 0.5) / (l.n * pool.length + 1), f = l.falls.map((q) => (q + 2 * mean) / (l.n + 2)), hard = Math.max(...f.map((q) => Math.pow(q, level.h)))
      let lose = worstOf3(f.map((q) => Math.pow(q, level.h * 4)))
      if (level.ball && roomReady() && l.stood.length) {
        const room = l.stood.map((q) => q.room ??= ballRoom(q.objs, turn + 2, q.balance)).sort((a, b) => a - b), k = Math.max(1, Math.ceil(room.length / 3))
        lose = Math.max(lose, level.ball * Math.max(0, 1 - room.slice(0, k).reduce((a, b) => a + b, 0) / k / 0.3))
      }
      return hard - level.w * (1 - hard) * lose + 0.02 * Math.max(-1, l.c.score)
    }
    quick: for (let q = 0; q < level.fair; q++) {
      for (const l of live) {
        const drops = candidates(stage, l.c.res.objs, pool.length, rng); for (let i = drops.length - 1; i > 0; i--) { const j = rng.int(i + 1);[drops[i], drops[j]] = [drops[j], drops[i]] }
        const got = []
        for (const [i, t] of pool.entries()) { got.push(trial(ahead, l.c.res.objs, turn + 1, t, drops[i].x, drops[i].ai, 'human')); yield { c: l.c, look: true }; if (enough()) break quick }
        got.forEach((g, i) => { if (g.fallen) { l.falls[i]++; l.all++ } else l.stood.push(g) }); l.n++
      }
      if (q % 2 && live.length > 2) live = live.sort((a, b) => rate(b) - rate(a)).slice(0, Math.ceil(live.length / 2))
    }
    const seen = Math.max(...live.map((l) => l.n)), done = live.filter((l) => l.n === seen && seen)
    for (const l of done) { l.v = rate(l); if (!quickBest || l.v > quickBest.v) quickBest = l }
  }
  let best = null
  search: for (const c of look) {
    const hard = [], dead = [], stood = []
    for (const t of pool) {
      let falls = 0
      for (const d of candidates(stage, c.res.objs, level.m, rng)) { const r = trial(ahead, c.res.objs, turn + 1, t, d.x, d.ai, 'human'); if (r.fallen) falls++; else stood.push(r); yield { c, look: true }; if (enough()) break search }
      const f = falls / level.m
      hard.push(Math.pow(f, level.h)); dead.push(Math.pow(f, level.h * 4))
    }
    let win = level.all ? 0 : worstOf3(hard)
    // It will hand over the very worst one: look again at the three that seemed worst, a few drops each can be luck.
    if (level.all) for (const i of hard.map((_, i) => i).sort((a, b) => hard[b] - hard[a]).slice(0, 3)) {
      let falls = Math.round(Math.pow(hard[i], 1 / level.h) * level.m), n = level.m
      for (const d of candidates(stage, c.res.objs, 12, rng)) { if (trial(ahead, c.res.objs, turn + 1, pool[i], d.x, d.ai, 'human').fallen) falls++; n++; yield { c, look: true }; if (enough()) break search }
      win = Math.max(win, Math.pow((falls + 0.0) / n, level.h))
    }
    let lose = (1 - win) * worstOf3(dead)
    // The player gets through and hands over something round: is there still a place where it would stay?
    if (level.risk && stood.length) {
      let none = 0; const nasty = ROUND.filter((t) => pool.includes(t))
      for (let k = 0; k < level.risk && nasty.length; k++) {
        const tower = stood[rng.int(stood.length)].objs, t = nasty[k % nasty.length]; let safe = 0
        for (const d of candidates(stage, tower, 10, rng)) { if (!trial(ahead, tower, turn + 2, t, d.x, d.ai, 'ai').fallen) safe++; yield { c, look: true }; if (safe > 1) break; if (enough()) break search }
        if (safe < 2) none += (2 - safe) / 2 / level.risk
      }
      lose = (1 - win) * Math.max(worstOf3(dead), none)
    }
    // Lost matches end with a ball and no place for it: a trained network looks at every tower the player could leave.
    if (level.ball && roomReady() && stood.length) {
      const room = stood.map((r) => ballRoom(r.objs, turn + 2, r.balance)).sort((a, b) => a - b), k = Math.max(1, Math.ceil(room.length / 3))
      lose = Math.max(lose, (1 - win) * level.ball * Math.max(0, 1 - room.slice(0, k).reduce((a, b) => a + b, 0) / k / 0.3))
    }
    // Standing is not enough: a pile whose weight sits at the edge of its support goes over with the next thing put on it.
    if (level.tip && stood.length) lose += (1 - win) * level.tip * stood.reduce((a, r) => a + Math.max(0, 1 - r.balance / 0.12), 0) / stood.length
    c.value = win - level.w * lose + 0.02 * Math.max(-1, c.score)
    if (!best || c.value > best.value) best = c
    deep++
  }
  if (quickBest && deep < Math.min(3, look.length)) best = quickBest.c
  if (!best) best = ok[0]
  return { x: best.x, ai: best.ai, best, tested: cands }
}
// Which of the offered objects leaves the player the fewest spots. Yields {type, c}; returns {type, rows}.
export function* bossGive(stage, objs, turn, offered, level, rng, by = 'human', enough = () => false) {
  if (offered.length > 3) { // every object in play: a quick look at all, then a proper one at the worst three
    const quick = offered.map((type) => ({ type, falls: 0, spots: candidates(stage, objs, 10, rng) }))
    look: for (let k = 0; k < 10; k++) for (const [i, r] of quick.entries()) { const c = r.spots[k]; if (!c) continue; c.res = trial(stage, objs, turn, r.type, c.x, c.ai, by); if (c.res.fallen) r.falls++; else r.falls += 0.1 * Math.min(1, c.res.wobble); yield { type: r.type, c }; if (k > 1 && i === quick.length - 1 && enough()) break look }
    offered = quick.sort((a, b) => b.falls - a.falls).slice(0, 3).map((r) => r.type)
  }
  const rows = offered.map((type) => ({ type, falls: 0, n: 0, shake: 0 })), mid = midOf(objs)
  const lists = rows.map(() => candidates(stage, objs, level.give, rng))
  out: for (let k = 0; k < level.give; k++) for (const [i, r] of rows.entries()) { // in turns, so stopping early is fair to all three
    const c = lists[i][k]; if (!c) continue
    c.res = trial(stage, objs, turn, r.type, c.x, c.ai, by); c.score = score(c.res, c, mid)
    r.n++; if (c.res.fallen) r.falls++; else r.shake += Math.min(1, c.res.wobble)
    yield { type: r.type, c }
    if (enough() && i === rows.length - 1) break out
  }
  let pick = rows[0]
  for (const r of rows) { r.hard = r.falls / r.n + 0.1 * r.shake / r.n; if (r.hard > pick.hard) pick = r }
  return { type: pick.type, rows, short: offered }
}
