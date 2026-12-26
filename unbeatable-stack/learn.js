// Unbeatable Stack: the learned placement model (browser and node, no packages).
// For a candidate drop (x, angle index) it builds a small feature vector from the tower at rest and the object,
// WITHOUT physics, and a tiny MLP (FEATS -> HID tanh -> 1 sigmoid) predicts P(something falls after the drop settles).
// It is trained in node by tools/train.mjs on self-play games whose labels come from the real physics (sim.js trial).
import { TYPES, TYPE_KEYS, fixturePoints, localBounds, windAt } from './sim.js'

export const FEAT_VERSION = 1
export const BIN = 0.04, X0 = -4.5, NB = 225 // height profile bins over [-4.5, 4.5]
const binX = (i) => X0 + (i + 0.5) * BIN

// ---------------------------------------------------------------- geometry
// Shapes of an object at poses (one [x, y, a] per part): circles {c:1,x,y,r} or convex polygons {c:0,pts}.
function shapesAt(type, poses) {
  const t = TYPES[type], out = []
  t.parts.forEach((p, i) => {
    const [px, py, a] = poses[i], c = Math.cos(a), s = Math.sin(a)
    for (const f of p.fx) {
      if (f[0] === 'circle') { const cx = f[2] || 0, cy = f[3] || 0; out.push({ c: 1, x: px + cx * c - cy * s, y: py + cx * s + cy * c, r: f[1] }) }
      else out.push({ c: 0, pts: fixturePoints(f).map(([x, y]) => [px + x * c - y * s, py + x * s + y * c]) })
    }
  })
  return out
}
// Top (up = true) or bottom of one shape at x; NaN where the shape does not cover x.
function edgeAt(sh, x, up) {
  if (sh.c) { const d = x - sh.x; if (Math.abs(d) >= sh.r) return NaN; const h = Math.sqrt(sh.r * sh.r - d * d); return up ? sh.y + h : sh.y - h }
  let v = NaN
  const P = sh.pts
  for (let i = 0; i < P.length; i++) {
    const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]
    if (ax === bx || x < Math.min(ax, bx) || x > Math.max(ax, bx)) continue
    const y = ay + (by - ay) * (x - ax) / (bx - ax)
    if (v !== v || (up ? y > v : y < v)) v = y
  }
  return v
}
export function edgeOf(shapes, x, up) {
  let v = NaN
  for (const sh of shapes) { const y = edgeAt(sh, x, up); if (y === y && (v !== v || (up ? y > v : y < v))) v = y }
  return v
}
const minY = (sh) => sh.c ? sh.y - sh.r : Math.min(...sh.pts.map((p) => p[1]))
const xRange = (sh) => sh.c ? [sh.x - sh.r, sh.x + sh.r] : [Math.min(...sh.pts.map((p) => p[0])), Math.max(...sh.pts.map((p) => p[0]))]

const massCache = {}
export function massOf(type) {
  if (massCache[type] != null) return massCache[type]
  const t = TYPES[type]
  let area = 0
  for (const p of t.parts) for (const f of p.fx) {
    if (f[0] === 'box') area += 4 * f[1] * f[2]
    else if (f[0] === 'circle') area += Math.PI * f[1] * f[1]
    else { const P = f[1]; let a = 0; for (let i = 0; i < P.length; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length]; a += x1 * y2 - x2 * y1 } area += Math.abs(a) / 2 }
  }
  return (massCache[type] = { area, m: area * t.d })
}
// The object at angle index ai around (0, 0), as sim.add places its parts; plus its own flat-bottom width.
const relCache = {}
export function relOf(type, ai) {
  const key = type + ai
  if (relCache[key]) return relCache[key]
  const t = TYPES[type], a = ai * Math.PI * 2 / 8, c = Math.cos(a), s = Math.sin(a)
  const shapes = shapesAt(type, t.parts.map((q) => [q.dx * c - q.dy * s, q.dx * s + q.dy * c, a]))
  const b = localBounds(type, ai)
  let fl = Infinity, fr = -Infinity
  for (let u = b[0]; u <= b[1]; u += 0.01) { const y = edgeOf(shapes, u, false); if (y === y && y < b[2] + 0.03) { fl = Math.min(fl, u); fr = Math.max(fr, u) } }
  return (relCache[key] = { shapes, b, flat: fr > fl ? fr - fl : 0, sin: Math.sin(a), cos: Math.cos(a) })
}

// ---------------------------------------------------------------- the tower, once per decision
export function towerInfo(stage, objs, turn) {
  const H = new Float64Array(NB), O = new Array(NB).fill(''), half = stage.baseW / 2
  for (let i = 0; i < NB; i++) H[i] = Math.abs(binX(i)) <= half ? 0 : -Infinity
  let M = 0, MX = 0, top = 0, bL = Infinity, bR = -Infinity
  for (const o of objs) {
    const shapes = shapesAt(o.type, o.poses), { m } = massOf(o.type)
    M += m; MX += m * o.poses.reduce((s, p) => s + p[0], 0) / o.poses.length
    for (const sh of shapes) {
      const [x0, x1] = xRange(sh)
      for (let i = Math.max(0, Math.ceil((x0 - X0) / BIN - 0.5)); i < NB && binX(i) <= x1; i++) {
        const y = edgeAt(sh, binX(i), true)
        if (y === y && y > H[i]) { H[i] = y; O[i] = o.type }
      }
      if (minY(sh) < 0.05) { bL = Math.min(bL, x0); bR = Math.max(bR, x1) }
      top = Math.max(top, sh.c ? sh.y + sh.r : Math.max(...sh.pts.map((p) => p[1])))
    }
  }
  return { stage, turn, H, O, M, MX, top, bL, bR, n: objs.length, wind: windAt(stage, turn) }
}

// ---------------------------------------------------------------- features of one candidate drop
export const FEATS = TYPE_KEYS.length + 24
export function features(T, type, x, ai) {
  const st = T.stage, half = st.baseW / 2, R = relOf(type, ai), b = R.b, { m, area } = massOf(type)
  const iL = Math.max(0, Math.ceil((x + b[0] - X0) / BIN - 0.5)), iR = Math.min(NB - 1, Math.floor((x + b[1] - X0) / BIN - 0.5))
  const need = [], hs = []
  let rest = -Infinity
  for (let i = iL; i <= iR; i++) {
    const bo = edgeOf(R.shapes, binX(i) - x, false)
    if (bo !== bo) continue
    const v = T.H[i] - bo
    need.push([i, v]); hs.push(T.H[i])
    if (v > rest) rest = v
  }
  const off = rest === -Infinity ? 1 : 0
  if (off) rest = -1
  let cL = Infinity, cR = -Infinity, cn = 0, over = 0
  for (const [i, v] of need) {
    if (v >= rest - 0.03) { cn++; cL = Math.min(cL, binX(i)); cR = Math.max(cR, binX(i)) }
    if (v < rest - 0.25) over++
  }
  if (cL > cR) { cL = cR = x }
  const nb = Math.max(1, need.length), w = b[1] - b[0]
  const margin = Math.min(x - cL, cR - x)
  // left half vs right half support height under the footprint
  let sl = 0, sr = 0, nl = 0, nr = 0
  need.forEach(([i]) => { const h = T.H[i]; if (h === -Infinity) return; if (binX(i) < x) { sl += h; nl++ } else { sr += h; nr++ } })
  const slope = nl && nr ? (sr / nr - sl / nl) / Math.max(0.2, w / 2) : 0
  // centre of mass of the tower with the new object, against the span of what touches the base
  const M2 = T.M + m, comX = (T.MX + m * x) / M2
  let bL = T.bL, bR = T.bR
  if (rest + b[2] < 0.05) { bL = Math.min(bL, cL); bR = Math.max(bR, cR) }
  const baseMargin = bL <= bR ? Math.min(comX - bL, bR - comX) : 0
  const windR = T.wind * area / (m * Math.abs(st.g)) // sideways push / weight
  const v = new Array(FEATS).fill(0)
  v[TYPE_KEYS.indexOf(type)] = 1
  let k = TYPE_KEYS.length
  const cl = (a, lo = -3, hi = 3) => Math.max(lo, Math.min(hi, a))
  v[k++] = R.sin; v[k++] = R.cos
  v[k++] = w / 1.5; v[k++] = (b[3] - b[2]) / 1.5; v[k++] = R.flat / Math.max(0.1, w)
  v[k++] = cl(rest / 4); v[k++] = T.n / 20; v[k++] = T.top / 4
  v[k++] = cl((cR - cL) / 1); v[k++] = cl(margin / 0.4); v[k++] = cn / nb; v[k++] = over / nb
  v[k++] = cl(slope / 3); v[k++] = cl(baseMargin / 0.6); v[k++] = cl(Math.abs(comX) / half)
  v[k++] = cl(x / half); v[k++] = cl(Math.abs(x) / half); v[k++] = off
  v[k++] = cl(windR * 5); v[k++] = cl(Math.abs(windR) * 5)
  v[k++] = st.g / 10; v[k++] = st.baseW / 3.6; v[k++] = m / M2
  v[k++] = cl((Math.abs(x) - half) / 0.3, -1, 3) // past the base edge (> 0)
  return v
}

// ---------------------------------------------------------------- the model
// { name, games, feat, D, H, W1: D*H (row per hidden unit), b1, w2, b2 }
export function newModel(rng, hid = 24, name = 'p0') {
  const D = FEATS, s = 1 / Math.sqrt(D)
  return { name, games: 0, feat: FEAT_VERSION, D, H: hid, W1: Array.from({ length: D * hid }, () => rng.gauss() * s), b1: new Array(hid).fill(0), w2: Array.from({ length: hid }, () => rng.gauss() / Math.sqrt(hid)), b2: 0 }
}
export function predict(M, v, h = new Float64Array(M.H)) {
  let z = M.b2
  for (let j = 0; j < M.H; j++) {
    let a = M.b1[j]
    const o = j * M.D
    for (let i = 0; i < M.D; i++) a += M.W1[o + i] * v[i]
    h[j] = Math.tanh(a); z += M.w2[j] * h[j]
  }
  return 1 / (1 + Math.exp(-z))
}
// Compact JSON for models/ (5 significant decimals).
export function toJSON(M, extra = {}) {
  const r = (a) => a.map((x) => Math.round(x * 1e5) / 1e5)
  return JSON.stringify({ name: M.name, games: M.games, feat: M.feat, D: M.D, H: M.H, ...extra, W1: r(M.W1), b1: r(M.b1), w2: r(M.w2), b2: Math.round(M.b2 * 1e5) / 1e5 })
}

// Score candidates [{x, ai}] for placing type: sets c.p (fall chance) and c.v (features). Returns them.
export function scoreCands(M, T, type, cands) {
  const h = new Float64Array(M.H)
  for (const c of cands) { c.v = features(T, type, c.x, c.ai); c.p = predict(M, c.v, h) }
  return cands
}
