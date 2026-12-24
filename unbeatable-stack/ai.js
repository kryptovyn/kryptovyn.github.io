// Unbeatable Stack AI: rolls out placements with the same physics (sim.js) and keeps the steadiest one.
// Placing: test n candidate (x, rotation) drops on a copy of the tower, keep the one that does not fall and moves the
// tower least. Giving: for each of the 3 offered objects, test a few drops and give the one that falls most often.
// Strength = n (how many drops it tests) and noise (metres its hand shakes on the real drop). No Math.random: rng in.
// Runs in the browser (generators, a few rollouts per frame so its 'thinking' can be drawn) and in node (duels).
// A third kind of level is learned: { model: 'p1000', k, noise[, check] } scores k candidates with the trained model
// in learn.js (no physics rollouts, well under 1 ms per candidate) and drops at the lowest predicted fall chance;
// check: m also rolls out its m best before choosing. Giving stays rolled out (level.give drops per object, default REF).
import { trial, ANGLES, dropRange, Sim, TYPE_KEYS } from './sim.js'
import { towerInfo, scoreCands } from './learn.js'

// The fixed opponent every training snapshot / stage strength is measured against (BALANCE.md 'Calibration').
export const REF = { n: 10, noise: 0.05 }

// Trained models by name (models/<name>.json). Node: useModel(name, JSON.parse(file)); browser: await loadModel(name).
export const MODELS = {}
export function useModel(name, json) { MODELS[name] = json; return json }
// The level a stage's AI really plays at: its own once its practice file is here; until then roll-outs, few for the
// first stages (all of them at 10 made stage 1 the hardest start, 12-22). The screen names this one, not the missing one.
export function levelNow(ai) {
  if (!ai.model || MODELS[ai.model]) return ai
  return { n: !ai.practice ? 1 : ai.practice < 1000 ? 3 : ai.practice < 10000 ? 6 : Math.min(20, 8 + (ai.check || 0)), noise: ai.noise || 0, give: ai.give }
}
export async function loadModel(name) {
  if (MODELS[name]) return MODELS[name]
  const r = await fetch(new URL(`./models/${name}.json`, import.meta.url))
  if (!r.ok) throw new Error(`model ${name}: ${r.status}`)
  return useModel(name, await r.json())
}

// Where it is worth dropping: over the tower (its x extent, a little past it), never past the drop range.
function span(stage, objs) {
  const [lo, hi] = dropRange(stage)
  if (!objs.length) return [-stage.baseW / 2 + 0.1, stage.baseW / 2 - 0.1]
  let a = Infinity, b = -Infinity
  for (const o of objs) for (const p of o.poses) { a = Math.min(a, p[0]); b = Math.max(b, p[0]) }
  return [Math.max(lo, a - 0.45), Math.min(hi, b + 0.45)]
}
// n candidates spread evenly over the span (one in each slice), each with a random rotation.
export function candidates(stage, objs, n, rng) {
  const [lo, hi] = span(stage, objs), out = []
  for (let i = 0; i < n; i++) out.push({ x: lo + (i + rng()) / n * (hi - lo), ai: rng.int(ANGLES) })
  return out
}
// Higher is better for the one placing. A fall is the worst; then how much the old tower moved and still moving.
export function score(res, c, mid = 0) {
  if (res.fallen) return -1000 + res.steps * 0.001
  return -res.wobble - (res.timeout ? 2 : 0) - 0.02 * Math.abs(c.x - mid)
}
const midOf = (objs) => objs.length ? objs.reduce((s, o) => s + o.poses[0][0], 0) / objs.length : 0

// Placing type on the tower. Yields each tested candidate {x, ai, res, score}; returns {x, ai, best, tested}.
export function* thinkPlace(stage, objs, turn, type, level, rng, by = 'ai') {
  if (level.model && MODELS[level.model]) return yield* placeByModel(stage, objs, turn, type, level, rng, by)
  level = levelNow(level) // model not loaded: roll out instead
  const cands = candidates(stage, objs, level.n, rng), mid = midOf(objs)
  let best = null
  for (const c of cands) {
    c.res = trial(stage, objs, turn, type, c.x, c.ai, by)
    c.score = score(c.res, c, mid)
    if (!best || c.score > best.score) best = c
    yield c
  }
  const shake = level.noise ? level.noise * rng.gauss() : 0
  return { x: best.x + shake, ai: best.ai, best, tested: cands }
}

// The learned level: c.res is filled from the prediction (pose where it lands, fallen if p > 0.5) so the
// game can draw the same 'thinking' ghosts; checked candidates (level.check) carry the real rollout instead.
function* placeByModel(stage, objs, turn, type, level, rng, by) {
  const M = MODELS[level.model], T = towerInfo(stage, objs, turn), mid = midOf(objs)
  const cands = scoreCands(M, T, type, candidates(stage, objs, level.k || 24, rng))
  for (const c of cands) {
    c.score = -c.p - 0.002 * Math.abs(c.x - mid)
    c.res = { pose: { x: c.x, y: c.v ? restOf(c) : 0, a: c.ai * Math.PI * 2 / ANGLES }, fallen: c.p > 0.5, p: c.p }
  }
  cands.sort((a, b) => b.score - a.score)
  // check: roll out the model's m best and choose among those by the real result (the model's guess only breaks ties)
  const pool = level.check ? cands.slice(0, level.check) : cands
  // one roll-out per yield, so the game can share them out over frames (12-22: all 20 at once stopped the screen up to 0.4 s)
  if (level.check) for (const c of pool) { c.res = trial(stage, objs, turn, type, c.x, c.ai, by); c.score = score(c.res, c, mid) - 0.001 * c.p; yield c }
  let best = null
  for (const c of pool) if (!best || c.score > best.score) best = c
  for (const c of level.check ? cands.slice(level.check) : cands) yield c
  const shake = level.noise ? level.noise * rng.gauss() : 0
  return { x: best.x + shake, ai: best.ai, best, tested: cands }
}
const restOf = (c) => c.v[REST_F] * 4
const REST_F = TYPE_KEYS.length + 5 // features(): rest height / 4

// Which of the offered types is hardest for the other side to place now (turn = the turn they will place on).
// Yields each test {type, c}; returns {type, rows: [{type, falls, best, hard}]}.
export function* thinkGive(stage, objs, turn, offered, level, rng, by = 'human') {
  const m = Math.max(3, Math.ceil((level.give ?? level.n ?? REF.n) / 3)), mid = midOf(objs), rows = []
  for (const type of offered) {
    let falls = 0, best = -Infinity
    for (const c of candidates(stage, objs, m, rng)) {
      c.res = trial(stage, objs, turn, type, c.x, c.ai, by)
      c.score = score(c.res, c, mid)
      if (c.res.fallen) falls++
      best = Math.max(best, c.score)
      yield { type, c }
    }
    // share of drops that fell, plus 1 if every drop fell, plus how shaky the best one was
    rows.push({ type, falls, best, hard: falls / m + (best <= -999 ? 1 : Math.min(1, -best) * 0.3) })
  }
  let pick = rows[0]
  for (const r of rows) if (r.hard > pick.hard) pick = r
  return { type: pick.type, rows }
}

export function finish(gen) { let r; while (!(r = gen.next()).done); return r.value }
export const choosePlace = (...a) => finish(thinkPlace(...a))
export const chooseGive = (...a) => finish(thinkGive(...a))

// Three different objects from the pool, offered to whoever chooses.
export function offer(pool, rng, k = 3) {
  const left = pool.slice(), out = []
  while (out.length < k && left.length) out.push(left.splice(rng.int(left.length), 1)[0])
  return out
}
export { Sim }
