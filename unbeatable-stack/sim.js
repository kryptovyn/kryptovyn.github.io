// Unbeatable Stack: physics and rules. No DOM, no Three.js: the browser and node (AI training, duels) run this same file.
// Deterministic: fixed step 1/60, fixed solver iterations, no Math.random (a seeded rng is passed in where needed).
// The tower is kept as a plain list of resting poses; every placement rebuilds a fresh world from that list,
// so an AI rollout of a placement gives exactly what the real game will show for it.
import * as pl from './vendor/planck.js'

export const DT = 1 / 60
export const VEL_IT = 8
export const POS_IT = 3
// stage.lite: a cheaper run for looking ahead only (same outcome in 96.5% of 312 drops, about half the time). Real drops never use it.
const LITE = { v: 5, p: 2, quiet: 12, least: 25, max: 300 }
export const ANGLES = 8 // rotation in 45 degree steps
export const FALL_Y = -0.35 // a body whose centre goes below this has left the base (base top is y = 0)

// Seeded random (mulberry32). rng() -> [0, 1)
export function makeRng(seed) {
  let a = seed >>> 0 || 1
  const r = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
  r.int = (n) => Math.floor(r() * n)
  r.gauss = () => { const u = 1 - r(), v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }
  r.pick = (list) => list[Math.floor(r() * list.length)]
  return r
}

// ---------------------------------------------------------------- objects
// fx: fixtures around the part centre. ['box', hw, hh, cx, cy, angle] · ['circle', r, cx, cy] · ['poly', [[x, y], ...]]
// parts: bodies of one object (soft things are several bodies held by springy welds). d density, f friction, e bounce.
// damp: angular damping (rolling things stop). lift: share of its own weight pushed up (balloon). face: where the face sits.
const one = (fx) => [{ dx: 0, dy: 0, fx }]
function starFx(R, r) {
  const fx = [], inner = []
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + k * 2 * Math.PI / 5, b1 = a - Math.PI / 5, b2 = a + Math.PI / 5
    // blunt tips, as wide as the drawing rounds them: sharp ones were felt 14 cm past the picture (12-22, tools/shape_gap.mjs)
    const c = Math.cos(a), s = Math.sin(a), w = 0.08
    fx.push(['poly', [[r * Math.cos(b1), r * Math.sin(b1)], [R * c + w * s, R * s - w * c], [R * c - w * s, R * s + w * c], [r * Math.cos(b2), r * Math.sin(b2)]]])
    inner.push([r * Math.cos(b1), r * Math.sin(b1)])
  }
  fx.push(['poly', inner])
  return fx
}
function bananaFx() {
  const fx = [], R = 0.62
  for (let i = 0; i < 4; i++) {
    const t = -0.78 + i * 0.52
    fx.push(['box', 0.15, 0.085, R * Math.sin(t), -R * Math.cos(t) + R * 0.78, t])
  }
  return fx
}
export const TYPES = {
  box: { stage: 1, parts: one([['box', 0.42, 0.32]]), d: 1, f: 0.6, e: 0.05, color: 0xd9a066, face: [0, 0.02, 0.9] },
  ball: { stage: 1, parts: one([['circle', 0.34]]), d: 0.8, f: 0.5, e: 0.35, damp: 0.9, color: 0xff5d73, face: [0, 0.05, 0.8] },
  book: { stage: 1, parts: one([['box', 0.6, 0.12]]), d: 1.3, f: 0.75, e: 0.02, color: 0x4a7bd9, face: [0.25, 0, 0.5] },
  cup: { stage: 1, parts: one([['box', 0.3, 0.05, 0, -0.27], ['poly', [[-0.3, -0.32], [-0.22, -0.32], [-0.28, 0.32], [-0.37, 0.32]]], ['poly', [[0.22, -0.32], [0.3, -0.32], [0.37, 0.32], [0.28, 0.32]]]]), d: 1, f: 0.6, e: 0.05, color: 0xf2f2f2, face: [0, -0.02, 0.6] },
  brick: { stage: 1, parts: one([['box', 0.45, 0.2]]), d: 2.6, f: 0.85, e: 0.01, color: 0xc4553a, face: [0, 0, 0.7] },
  cushion: { stage: 1, parts: [-0.38, 0, 0.38].map((dx) => ({ dx, dy: 0, fx: [['box', 0.19, 0.16]] })), weld: [6, 0.6], d: 0.35, f: 0.95, e: 0.02, color: 0xb98cff, face: [0, 0, 0.7], facePart: 1 },
  banana: { stage: 2, parts: one(bananaFx()), d: 0.9, f: 0.55, e: 0.05, color: 0xffd23f, face: [0, -0.02, 0.5] },
  star: { stage: 2, parts: one(starFx(0.44, 0.22)), d: 0.9, f: 0.6, e: 0.05, color: 0xffb627, face: [0, 0.0, 0.55] },
  jelly: { stage: 3, parts: [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].map(([dx, dy]) => ({ dx, dy, fx: [['box', 0.16, 0.16]] })), weld: [3.5, 0.35], links: [[0, 1], [2, 3], [0, 2], [1, 3]], d: 1.1, f: 0.7, e: 0.25, color: 0x3ddc84, face: [0, 0, 0.8], facePart: -1 },
  umbrella: { stage: 3, parts: one([['box', 0.22, 0.05, 0, 0.38], ['box', 0.22, 0.05, -0.4, 0.27, 0.5], ['box', 0.22, 0.05, 0.4, 0.27, -0.5], ['box', 0.03, 0.38, 0, -0.02], ['box', 0.08, 0.03, 0.05, -0.41]]), d: 0.7, f: 0.5, e: 0.05, color: 0xff6fb5, face: [0, 0.3, 0.45] },
  ice: { stage: 4, parts: one([['box', 0.36, 0.26]]), d: 0.92, f: 0.03, e: 0.02, color: 0xa8e6ff, face: [0, 0, 0.75] },
  balloon: { stage: 4, parts: one([['circle', 0.36]]), d: 0.12, f: 0.4, e: 0.3, damp: 0.6, lift: 0.85, color: 0xff3b3b, face: [0, 0.05, 0.85] },
  duck: { stage: 4, parts: one([['poly', [[-0.38, 0.02], [-0.3, -0.2], [0.26, -0.2], [0.36, 0.0], [0.2, 0.12], [-0.3, 0.16]]], ['circle', 0.17, 0.2, 0.28], ['box', 0.09, 0.04, 0.42, 0.25]]), d: 0.6, f: 0.5, e: 0.2, color: 0xffe14d, face: [0.22, 0.31, 0.45] },
  clock: { stage: 5, parts: one([['circle', 0.34, 0, 0.06], ['box', 0.07, 0.06, -0.22, -0.3], ['box', 0.07, 0.06, 0.22, -0.3]]), d: 1.2, f: 0.6, e: 0.08, color: 0x45c3d9, face: [0, 0.06, 0.8] },
  skull: { stage: 5, parts: one([['circle', 0.32, 0, 0.08], ['box', 0.2, 0.12, 0, -0.24]]), d: 1.4, f: 0.6, e: 0.05, color: 0xf3ead3, face: [0, 0.06, 0.8] },
  piano: { stage: 5, parts: one([['box', 0.75, 0.3, 0, 0.12], ['box', 0.07, 0.18, -0.62, -0.36], ['box', 0.07, 0.18, 0.62, -0.36]]), d: 3.2, f: 0.7, e: 0.01, color: 0x2d2a4a, face: [-0.3, 0.14, 0.8] },
  cheese: { stage: 6, parts: one([['poly', [[-0.42, -0.25], [0.45, -0.25], [0.45, 0.26], [0.38, 0.28], [-0.36, -0.13], [-0.42, -0.17]]]]), d: 0.9, f: 0.75, e: 0.03, color: 0xffc83d, face: [0.2, -0.08, 0.5] },
  rocket: { stage: 6, parts: one([['box', 0.17, 0.48], ['poly', [[-0.17, 0.48], [0.17, 0.48], [0.07, 0.74], [-0.07, 0.74]]], ['poly', [[-0.17, -0.2], [-0.36, -0.48], [-0.36, -0.6], [-0.27, -0.6], [-0.17, -0.48]]], ['poly', [[0.17, -0.48], [0.27, -0.6], [0.36, -0.6], [0.36, -0.48], [0.17, -0.2]]]]), d: 0.8, f: 0.6, e: 0.05, color: 0xe8eef5, face: [0, 0.18, 0.55] },
}
export const TYPE_KEYS = Object.keys(TYPES)

// ---------------------------------------------------------------- stages
// Each stage: one AI opponent (n: placements it rolls out, noise: metres of hand shake on its drop; first guess,
// to be re-picked by measured win rate, BALANCE.md 'Calibration'), one place, new objects.
// wind: sideways push per square metre of the object, its sign and size change every turn (windAt).
export const STAGES = [
  { id: 1, key: 'kitchen', g: -10, baseW: 3.6, fric: 1.5, drop: 0.05, bounce: 0.3, roll: 6, lip: 0.2, wind: 0, ai: { model: 'p0', practice: 0, k: 24, noise: 0.05, give: 10 } },
  { id: 2, key: 'attic', g: -10, baseW: 3.4, fric: 1.5, drop: 0.05, bounce: 0.3, roll: 6, lip: 0.2, wind: 0, ai: { model: 'p100', practice: 100, k: 24, noise: 0.05, give: 10 } },
  { id: 3, key: 'roof', g: -10, baseW: 3.2, fric: 1.5, drop: 0.05, bounce: 0.3, roll: 6, lip: 0.2, wind: 0, ai: { model: 'p1000', practice: 1000, k: 24, check: 3, noise: 0.05, give: 10 } },
  { id: 4, key: 'crane', g: -10, baseW: 3.0, fric: 1.5, drop: 0.05, bounce: 0.3, roll: 6, lip: 0.2, wind: 0.2, ai: { model: 'p10000', practice: 10000, k: 24, check: 3, noise: 0, give: 30 } },
  { id: 5, key: 'clouds', g: -10, baseW: 2.5, fric: 1.5, drop: 0.05, bounce: 0.3, roll: 6, lip: 0.2, wind: 0.12, ai: { model: 'p10000', practice: 10000, k: 64, check: 10, noise: 0, give: 30 } },
  { id: 6, key: 'moon', g: -3.2, baseW: 2.2, fric: 1.5, drop: 0.05, bounce: 0.3, roll: 6, lip: 0.2, wind: 0, ai: { model: 'p10000', practice: 10000, k: 64, check: 20, noise: 0, give: 30 } },
]
export const stageOf = (id) => STAGES[Math.max(0, Math.min(STAGES.length - 1, id - 1))]
export const poolOf = (stage) => TYPE_KEYS.filter((k) => TYPES[k].stage <= stage.id)
export const newOf = (stage) => TYPE_KEYS.filter((k) => TYPES[k].stage === stage.id)
// Wind this turn (deterministic from the turn number): -1..1 times the stage wind.
export function windAt(stage, turn) {
  if (!stage.wind) return 0
  const s = Math.sin(turn * 2.39 + 0.7) * 0.75 + Math.sin(turn * 0.91 + 2.1) * 0.25
  return Math.round(s * 10) / 10 * stage.wind
}
// Longest a drop may take (steps). A tower still moving then counts as standing, and the next player gets its fall:
// so it is long, only a balloon in the wind comes near it. DRIFT: metres / radians a 'still' tower may creep in 0.5 s.
const maxSteps = () => 1500
const DRIFT = 0.004

// ---------------------------------------------------------------- shapes
const V = (x, y) => new pl.Vec2(x, y)
function shapeOf(f, dx, dy) {
  if (f[0] === 'box') return new pl.Box(f[1], f[2], V((f[3] || 0) + dx, (f[4] || 0) + dy), f[5] || 0)
  if (f[0] === 'circle') return new pl.Circle(V((f[2] || 0) + dx, (f[3] || 0) + dy), f[1])
  return new pl.Polygon(f[1].map(([x, y]) => V(x + dx, y + dy)))
}
// Corner points of one fixture spec in the part's frame (circles: 8 points round it) - for bounds and drawing.
export function fixturePoints(f) {
  if (f[0] === 'box') {
    const [, hw, hh, cx = 0, cy = 0, a = 0] = f, c = Math.cos(a), s = Math.sin(a)
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c])
  }
  if (f[0] === 'circle') {
    const [, r, cx = 0, cy = 0] = f, out = []
    for (let i = 0; i < 8; i++) out.push([cx + r * Math.cos(i * Math.PI / 4), cy + r * Math.sin(i * Math.PI / 4)])
    return out
  }
  return f[1]
}
// Bounds of an object at angle index ai, relative to its centre: [minX, maxX, minY, maxY]
const boundsCache = {}
export function localBounds(type, ai) {
  const key = type + ai
  if (boundsCache[key]) return boundsCache[key]
  const t = TYPES[type], a = ai * Math.PI * 2 / ANGLES, c = Math.cos(a), s = Math.sin(a)
  let b = [Infinity, -Infinity, Infinity, -Infinity]
  for (const p of t.parts) for (const f of p.fx) {
    const pad = f[0] === 'circle' ? f[1] * 0.08 : 0
    for (const [x0, y0] of fixturePoints(f)) {
      const x = x0 + p.dx, y = y0 + p.dy, X = x * c - y * s, Y = x * s + y * c
      b = [Math.min(b[0], X - pad), Math.max(b[1], X + pad), Math.min(b[2], Y - pad), Math.max(b[3], Y + pad)]
    }
  }
  return (boundsCache[key] = b)
}
// World bounds of one live body (its fixtures' corner points).
function bodyBounds(body) {
  const b = [Infinity, -Infinity, Infinity, -Infinity]
  for (let f = body.getFixtureList(); f; f = f.getNext()) {
    const sh = f.getShape()
    if (sh.getType() === 'circle') {
      const p = body.getWorldPoint(sh.getCenter()), r = sh.getRadius()
      b[0] = Math.min(b[0], p.x - r); b[1] = Math.max(b[1], p.x + r); b[2] = Math.min(b[2], p.y - r); b[3] = Math.max(b[3], p.y + r)
    } else {
      for (const v of sh.m_vertices) { const p = body.getWorldPoint(v); b[0] = Math.min(b[0], p.x); b[1] = Math.max(b[1], p.x); b[2] = Math.min(b[2], p.y); b[3] = Math.max(b[3], p.y) }
    }
  }
  return b
}

// ---------------------------------------------------------------- the world
// objs: [{ type, by, poses: [[x, y, angle], ...one per part] }] (the tower at rest). turn: number of placements so far.
export class Sim {
  constructor(stage, objs = [], turn = 0) {
    this.stage = stage; this.turn = turn
    this.wind = windAt(stage, turn)
    this.world = new pl.World({ gravity: V(0, stage.g), continuousPhysics: !stage.lite })
    const base = this.world.createBody()
    base.createFixture(new pl.Box(stage.baseW / 2, 0.15, V(0, -0.15)), { friction: 0.8 * (stage.fric ?? 1) })
    // lip: a low edge at both ends so round things stop at the rim instead of rolling off (12-21 사용자 "한방에 떨어져버림")
    if (stage.lip) for (const sx of [-1, 1]) base.createFixture(new pl.Box(0.06, stage.lip / 2, V(sx * (stage.baseW / 2 - 0.06), stage.lip / 2)), { friction: 0.8 * (stage.fric ?? 1) })
    this.items = []
    for (const o of objs) this.items.push(this.build(o.type, o.by, o.poses))
    this.steps = 0; this.quiet = 0; this.done = false; this.fallen = false; this.fell = null; this.peak = 0
    this.start = this.items.map((it) => it.bodies.map((b) => [b.getPosition().x, b.getPosition().y, b.getAngle()]))
    this.added = null
  }
  build(type, by, poses) {
    const t = TYPES[type], bodies = []
    t.parts.forEach((p, i) => {
      const [x, y, a] = poses[i]
      const st = this.stage, body = this.world.createBody({ type: 'dynamic', position: V(x, y), angle: a, angularDamping: (t.damp ?? 0.3) + (st.roll || 0), linearDamping: 0.05 })
      for (const f of p.fx) body.createFixture(shapeOf(f, 0, 0), { density: t.d, friction: t.f * (st.fric ?? 1), restitution: t.e * (st.bounce ?? 1) })
      body.area = body.getMass() / t.d
      bodies.push(body)
    })
    if (t.weld) {
      const links = t.links || bodies.slice(1).map((_, i) => [i, i + 1])
      for (const [i, j] of links) {
        // anchors and rest angle from the design, not from the current (maybe squashed) poses: it springs back
        const pa = t.parts[i], pb = t.parts[j], mx = (pa.dx + pb.dx) / 2, my = (pa.dy + pb.dy) / 2
        this.world.createJoint(new pl.WeldJoint({ frequencyHz: t.weld[0], dampingRatio: t.weld[1], localAnchorA: V(mx - pa.dx, my - pa.dy), localAnchorB: V(mx - pb.dx, my - pb.dy), referenceAngle: 0 }, bodies[i], bodies[j]))
      }
    }
    return { type, by, bodies, t }
  }
  // Highest point of the tower over the x range [x0, x1] (0 = base top).
  topOver(x0, x1) {
    let top = 0
    for (const it of this.items) for (const b of it.bodies) {
      const bb = bodyBounds(b)
      if (bb[1] > x0 && bb[0] < x1) top = Math.max(top, bb[3])
    }
    return top
  }
  towerTop() { return this.topOver(-1e9, 1e9) }
  // Where an object dropped at x with angle index ai starts: just above whatever is under it.
  dropPose(type, x, ai) {
    const b = localBounds(type, ai)
    // over an end of the base it starts above the lip, not inside it (12-22: the lip pushed it sideways)
    const { lip, baseW } = this.stage, onLip = lip && [-1, 1].some((sx) => { const m = sx * (baseW / 2 - 0.06); return x + b[1] > m - 0.06 && x + b[0] < m + 0.06 })
    const y = Math.max(onLip ? lip : 0, this.topOver(x + b[0], x + b[1])) + (this.stage.drop ?? 0.12) - b[2]
    return { x, y, a: ai * Math.PI * 2 / ANGLES }
  }
  // Put the new object in (at rest, just above the tower). Returns its pose.
  add(type, x, ai, by) {
    const t = TYPES[type], p = this.dropPose(type, x, ai), c = Math.cos(p.a), s = Math.sin(p.a)
    const poses = t.parts.map((q) => [p.x + q.dx * c - q.dy * s, p.y + q.dx * s + q.dy * c, p.a])
    this.added = this.build(type, by, poses)
    this.items.push(this.added)
    return p
  }
  // One physics step plus the rules. Returns true while it still runs.
  step() {
    if (this.done) return false
    const g = this.stage.g
    for (const it of this.items) for (const b of it.bodies) {
      if (!b.isAwake()) continue
      const m = b.getMass()
      if (it.t.lift) b.applyForceToCenter(V(0, -g * m * it.t.lift), false)
      if (this.wind) b.applyForceToCenter(V(this.wind * b.area, 0), false)
    }
    const lite = this.stage.lite
    this.world.step(DT, lite ? LITE.v : VEL_IT, lite ? LITE.p : POS_IT)
    this.steps++
    let mv = 0, mw = 0
    for (const it of this.items) for (const b of it.bodies) {
      const p = b.getPosition()
      if (p.y < FALL_Y || Math.abs(p.x) > 12) { this.fallen = true; this.fell = it; this.done = true; return false }
      if (b.isAwake()) { const v = b.getLinearVelocity(); mv = Math.max(mv, Math.abs(v.x) + Math.abs(v.y)); mw = Math.max(mw, Math.abs(b.getAngularVelocity())) }
    }
    this.peak = Math.max(this.peak, mv)
    this.quiet = mv < 0.04 && mw < 0.06 ? this.quiet + 1 : 0
    if (this.quiet === 1) this.still = this.places()
    else if (this.quiet === 30 && this.places().some((v, i) => Math.abs(v - this.still[i]) > DRIFT)) this.quiet = 0 // slowly tipping over
    if (lite ? (this.quiet >= LITE.quiet && this.steps >= LITE.least) || this.steps >= LITE.max : (this.quiet >= 30 && this.steps >= 45) || this.steps >= maxSteps(this.stage)) this.done = true
    return !this.done
  }
  places() { return this.items.flatMap((it) => it.bodies.flatMap((b) => { const p = b.getPosition(); return [p.x, p.y, b.getAngle()] })) }
  run() { while (this.step()); return this.result() }
  // How much the tower that was already there moved (metres + turned radians), the new object's tilt, still moving?
  result() {
    let wobble = 0
    this.items.forEach((it, i) => {
      const s = this.start[i]
      if (!s) return
      it.bodies.forEach((b, j) => { const p = b.getPosition(); wobble += Math.hypot(p.x - s[j][0], p.y - s[j][1]) + Math.abs(b.getAngle() - s[j][2]) * 0.3 })
    })
    return { fallen: this.fallen, fell: this.fell ? this.fell.type : null, fellBy: this.fell ? this.fell.by : null, wobble, steps: this.steps, timeout: !this.fallen && this.quiet < (this.stage.lite ? LITE.quiet : 30) }
  }
  // Balance left in a tower at rest (metres): for every object, how far the weight of it and all it carries sits inside the
  // edges of what holds that pile up. Near 0 = it stands, but the next small weight on the wrong side topples it.
  balance() {
    const of = new Map(), N = this.items.length, up = Array.from({ length: N }, () => new Set()), hits = []
    this.items.forEach((it, i) => it.bodies.forEach((b) => of.set(b, i)))
    for (let c = this.world.getContactList(); c; c = c.getNext()) {
      if (!c.isTouching()) continue
      const a = of.get(c.getFixtureA().getBody()) ?? -1, b = of.get(c.getFixtureB().getBody()) ?? -1, w = c.getWorldManifold(null)
      if (a === b || !w) continue
      const n = c.getManifold().pointCount, lift = w.normal.y // normal goes from a to b: up = b rests on a
      for (let k = 0; k < n; k++) hits.push([a, b, w.points[k].x])
      if (a >= 0 && b >= 0 && Math.abs(lift) > 0.15) { if (lift > 0) up[a].add(b); else up[b].add(a) }
    }
    let least = 1
    for (let i = 0; i < N; i++) {
      const pile = new Set([i]); for (const k of pile) for (const u of up[k]) pile.add(u)
      let m = 0, mx = 0, lo = 1e9, hi = -1e9
      for (const k of pile) for (const b of this.items[k].bodies) { m += b.getMass(); mx += b.getMass() * b.getWorldCenter().x }
      for (const [a, b, x] of hits) if (pile.has(a) !== pile.has(b)) { lo = Math.min(lo, x); hi = Math.max(hi, x) }
      if (hi >= lo) least = Math.min(least, mx / m - lo, hi - mx / m)
    }
    return Math.max(0, least)
  }
  snapshot() { return this.items.map((it) => ({ type: it.type, by: it.by, poses: it.bodies.map((b) => { const p = b.getPosition(); return [p.x, p.y, b.getAngle()] }) })) }
}

// One whole placement, headless: the tower objs, then type dropped at x with angle index ai by 'by'.
export function trial(stage, objs, turn, type, x, ai, by) {
  const sim = new Sim(stage, objs, turn)
  const pose = sim.add(type, x, ai, by)
  const res = sim.run()
  res.pose = pose
  res.objs = res.fallen ? null : sim.snapshot()
  res.balance = res.fallen ? 0 : sim.balance()
  return res
}
// x range a drop may use: over the base and a little past it.
export const dropRange = (stage) => [-stage.baseW / 2 - 0.5, stage.baseW / 2 + 0.5]
