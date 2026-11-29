// Mochi Baseball: how a right-handed pitcher holds each pitch (a cartoon drawn on a 2D canvas, no picture files),
// and the real baseball seam curve that the 3D ball in flight uses too. No THREE here: kid.js builds the 3D seam from seamPoint.
import { PITCH } from './sim.js?v=ff8fdc5'

// the seam of a baseball: one closed curve on the unit sphere (two "tongues" that hug each other)
const SB = 0.3, SA = 1 - SB, SC = 2 * Math.sqrt(SA * SB), S2 = Math.SQRT1_2
export function seamPoint(t, out = [0, 0, 0]) {
  out[0] = SA * Math.cos(t) + SB * Math.cos(3 * t); out[1] = SA * Math.sin(t) - SB * Math.sin(3 * t); out[2] = SC * Math.sin(2 * t); return out
}
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l] }
// spin axes in the ball's own frame: turning about FOUR shows four seams a turn, TWO shows two, DOT points at a seam loop (the slider's red dot)
export const SEAM_AXIS = { four: [0, 0, 1], two: [S2, S2, 0], dot: norm([(SA - SB) * S2, (SA - SB) * S2, SC]) }

// how each pitch spins in flight. w = spin axis in the world (x = catcher's right, y = up, z = towards the plate), rps = turns a second
// (slowed from the real 20-40 so the eye can follow it: about 35 degrees a frame at 30 fps, else the seams seem to turn backwards), seam = which ball axis lines up with w. Right-handed pitcher: arm side is -x.
export const SPIN = {
  fb: { w: [-1, -0.3, 0.1], rps: 3.2, seam: 'four' },     // backspin, a little arm-side tilt: it "rises"
  cv: { w: [1, 0.3, 0.3], rps: 3.2, seam: 'four' },     // topspin: it drops
  sl: { w: [0.2, 1, 2.2], rps: 3.2, seam: 'dot' },        // mostly gyro: the axis points at the batter, a red dot shows
  ch: { w: [-0.6, -0.8, 0.2], rps: 2.6, seam: 'four' }, // less backspin, tilted arm side: it fades and sinks
  si: { w: [-0.35, -1, 0.1], rps: 3.2, seam: 'two' },   // two-seam, tilted hard to the arm side: it runs in and down
  ct: { w: [-0.8, 0.45, 0.5], rps: 3.2, seam: 'four' }, // backspin tilted to the glove side, some gyro
  fk: { w: [-0.4, -0.3, 0.3], rps: 1.3, seam: 'two' },  // splitter: hardly any spin, it tumbles
  kn: { w: [0.3, 1, 0.2], rps: 0.2, seam: 'four', wob: 1 }, // knuckleball: almost no spin, it wobbles
}

// ---- the grip picture, through the pitcher's own eyes (the game camera sits behind the pitcher): you look down at the back of your
// hand holding the ball, the forearm comes in from the bottom edge, the fingertips point up = towards home plate, index + middle lie
// over the top of the ball, ring + pinky curl down its side, the thumb is tucked under it. Right hand seen like this: thumb on the LEFT
// of the picture, pinky on the right; a lefty is the mirror (game.js flips the canvas). Units: R = the ball's radius, x right, y down.

// how the ball is turned: V = the ball's own direction facing you, U = the one pointing up the picture (towards the plate)
const V4 = [S2, S2, 0], U4 = [S2, -S2, 0] // four-seam look: the fingers run along the ball's equator and cross the horseshoe twice
const V2 = [0, 0, 1], U2 = [-S2, S2, 0]   // two-seam look: the two narrow seams run up the picture, 0.4 R either side of the middle
const VS = [0.283, 0.283, 0.917]          // with U2: one of those seams runs right up the middle of the picture (the other 0.73 R to the left)
// per pitch: look = [V, U, tip the ball towards the plate, roll the picture], hand = [shift x, shift y (up = ball deeper in the hand), turn],
// fingers = the fingers on top of the ball: [tip x, tip y, bow] (index first), knuckle = bent fingertips dug in, change = index + thumb make an O
export const GRIP = {
  // four-seam: index + middle together straight across the horseshoe, ball out in the fingertips
  fb: { look: [V4, U4, 0, 0], hand: [0, 0, 0], fingers: [[-0.17, -0.54, 0], [0.19, -0.62, 0]] },
  // curve: index + middle together, the middle finger lying ON one long seam (the ball turned so that seam runs up the middle), the ball a bit deeper.
  // Every card keeps the arm straight up: a grip chart shows where the fingers sit, not the release (user 11-29: a tilted hand read as a sidearm throw)
  cv: { look: [VS, U2, 0, 0], hand: [-0.24, -0.2, 0], fingers: [[-0.5, -0.58, 0], [-0.16, -0.68, 0]] },
  // slider: fingers together but off to the outside of the ball (right), the middle finger riding the right-hand narrow seam, the ball out in the fingers
  sl: { look: [V2, U2, 0, 0], hand: [0.3, 0, 0], fingers: [[0.02, -0.56, 0], [0.37, -0.64, 0]] },
  // circle change: index + thumb close an O on the side, middle + ring over the top, the ball deep in the palm
  ch: { look: [V4, U4, -0.12, 0], hand: [0.14, -0.28, 0], fingers: [[-0.02, -0.6, 0], [0.38, -0.5, 0]], change: 1 },
  // two-seam / sinker: index + middle lying right along the two narrow seams
  si: { look: [V2, U2, 0.22, 0], hand: [0.03, 0, 0], fingers: [[-0.33, -0.52, 0], [0.33, -0.6, 0]] },
  // cutter: the four-seam grip slid to the outside of the ball
  ct: { look: [V4, U4, 0, 0], hand: [0.3, 0, 0], fingers: [[0.13, -0.54, 0], [0.49, -0.62, 0]] },
  // splitter: index + middle spread wide around the outside of the seams, the ball wedged between them
  fk: { look: [V2, U2, 0, 0], hand: [0.14, -0.14, 0], fingers: [[-0.84, -0.32, -0.2], [0.86, -0.4, 0.2]] },
  // knuckleball: fingertips bent, the nails dug into the leather just behind the horseshoe
  kn: { look: [V4, U4, 0.2, 0], hand: [0, 0, 0], fingers: [[-0.19, -0.36, 0], [0.19, -0.42, 0]], knuckle: 1 },
}

const INK = '#2b2438', SKIN = '#ffd9bf', SKIN_D = '#eeb08f', SKIN_L = '#fff1e6', NAIL = '#ffeef0', SEAM = '#e8453c', SEAM_D = '#b8282a', LEATHER = '#fffdf6', BAND = '#ff5d6c'
const SEAM_N = 240, seamPts = []
for (let i = 0; i < SEAM_N; i++) seamPts.push(seamPoint(i / SEAM_N * Math.PI * 2, [0, 0, 0]))
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
// ball direction -> picture [x right, y down, z towards you]
function looker([V, U, tip, roll]) {
  const c = Math.cos(tip), s = Math.sin(tip), V1 = norm(V.map((v, i) => c * v + s * U[i])), U1 = norm(U.map((u, i) => c * u - s * V[i])), Rt = cross(U1, V1)
  const cr = Math.cos(roll), sr = Math.sin(roll)
  return (p) => { const x = dot(p, Rt), y = -dot(p, U1); return [x * cr - y * sr, x * sr + y * cr, dot(p, V1)] }
}

// a finger (or thumb, or arm) outline through points with widths: one side up, a round end, the other side back
function tube(pts, ws) {
  const n = pts.length, L = [], Q = []
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l
    const w = ws[i] / 2; L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]); Q.push([pts[i][0] + dy * w, pts[i][1] - dx * w])
  }
  const p = new Path2D(), [ex, ey] = pts[n - 1], [px, py] = pts[n - 2], th = Math.atan2(ey - py, ex - px)
  smooth(p, L, true); p.arc(ex, ey, ws[n - 1] / 2, th + Math.PI / 2, th - Math.PI / 2, true); smooth(p, Q.reverse(), false); p.closePath()
  return p
}
function smooth(p, q, first) {
  if (first) p.moveTo(q[0][0], q[0][1]); else p.lineTo(q[0][0], q[0][1])
  for (let i = 1; i < q.length - 1; i++) p.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2)
  p.lineTo(q[q.length - 1][0], q[q.length - 1][1])
}
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// draws one grip into a square of `size` px at (ox, oy)
export function drawGrip(g, type, size, ox = 0, oy = 0, o = {}) {
  const d = GRIP[type] || GRIP.fb, R = size * 0.3, cx = ox + size * 0.47, cy = oy + size * 0.36, lw = Math.max(1, size * 0.013)
  const P = (x, y) => [cx + x * R, cy + y * R]
  // the hand's own points, shifted / turned for this grip
  const [hx, hy, hr] = d.hand, hc = Math.cos(hr), hs = Math.sin(hr)
  const H = (x, y) => { const u = x - 0.2, v = y - 1.4; return P(0.2 + u * hc - v * hs + hx, 1.4 + u * hs + v * hc + hy) }
  const S = (u) => u * R
  g.save(); if (o.clip !== false) { g.beginPath(); g.rect(ox, oy, size, size); g.clip() } g.lineJoin = 'round'; g.lineCap = 'round'
  // skin with a shadow side (bottom right) and a lit side; the outline can be kept off the back of the hand
  const skin = (path, keepOff) => {
    g.save(); if (keepOff) g.clip(keepOff, 'evenodd'); g.strokeStyle = INK; g.lineWidth = lw * 2.2; g.stroke(path); g.restore()
    // a finger's shade stops where it joins the back of the hand, so no band shows across its root
    g.fillStyle = SKIN; g.fill(path); g.save(); if (keepOff) g.clip(keepOff, 'evenodd')
    g.fillStyle = SKIN_D; g.fill(path); g.clip(path); g.translate(-S(0.07), -S(0.06)); g.fillStyle = SKIN; g.fill(path); g.restore()
  }
  const crease = (x, y, ang, w) => { g.strokeStyle = SKIN_D; g.lineWidth = lw; g.beginPath(); g.arc(x, y, w, ang + Math.PI / 2 - 0.7, ang + Math.PI / 2 + 0.7); g.stroke() }

  // forearm from the bottom edge
  const arm = tube([H(0.12, 2.9), H(0.12, 1.5)], [S(0.94), S(0.94)]); skin(arm)
  // the thumb, tucked under the ball (only its side shows, bottom left)
  const thumb = d.change ? tube([H(-0.3, 1.4), H(-0.74, 1.16), H(-0.96, 0.86), H(-0.94, 0.58)], [S(0.42), S(0.39), S(0.36), S(0.34)])
    : tube([H(-0.3, 1.4), H(-0.7, 1.24), H(-0.86, 0.94), H(-0.58, 0.62)], [S(0.42), S(0.39), S(0.36), S(0.33)])
  if (!d.change) { skin(thumb); const [kx, ky] = H(-0.78, 1.12); crease(kx, ky, -0.6, S(0.12)) }

  // the ball, its seams turned to this grip
  if (o.ball !== false) ballArt(g, cx, cy, R, seamPts.map(looker(d.look)), lw)

  // the hand's parts: back of the hand, curled ring + pinky, the working fingers
  const MCP = [H(-0.26, 1.0), H(0.1, 0.96), H(0.44, 1.0), H(0.74, 1.1)]
  const back = new Path2D(), bk = [H(-0.5, 1.06), H(-0.46, 1.4), H(-0.34, 1.78), H(0.6, 1.78), H(0.9, 1.4), H(0.96, 1.12), H(0.76, 0.9), H(0.44, 0.84), H(0.1, 0.8), H(-0.26, 0.84)]
  smooth(back, bk.concat([bk[0], bk[1]]), true); back.closePath()
  const keepOff = new Path2D(); keepOff.rect(ox - size, oy - size, size * 3, size * 3); keepOff.addPath(back)
  const curl = (b, dx, dy, w) => { const e = [b[0] + S(dx * hc - dy * hs), b[1] + S(dx * hs + dy * hc)]; // turned with the hand
    return { path: tube([b, lerp(b, e, 0.5), e], [S(w), S(w), S(w * 0.96)]), b, e, w: S(w) } }
  const curled = [curl(MCP[3], 0.2, -0.22, 0.3)]; if (!d.change) curled.unshift(curl(MCP[2], 0.22, -0.32, 0.35)) // for the change the ring finger is on top
  const work = d.fingers.map(([tx, ty, bow], i) => {
    const b = MCP[d.change ? i + 1 : i], e = P(tx, ty)
    if (d.knuckle) { // bent: up to the middle knuckle, then the fingertip turns down into the ball (a short stub beyond the knuckle)
      const k = lerp(b, e, 0.84), l = Math.hypot(e[0] - k[0], e[1] - k[1]) || 1, t = [k[0] + (e[0] - k[0]) / l * S(0.2), k[1] + (e[1] - k[1]) / l * S(0.2)]
      return { pts: [b, lerp(b, k, 0.5), k], ws: [S(0.4), S(0.41), S(0.44)], k, e: t, tip: tube([k, t], [S(0.32), S(0.3)]) }
    }
    const m1 = lerp(b, e, 0.4), m2 = lerp(b, e, 0.74); m1[0] += S(bow); m2[0] += S(bow * 0.7)
    return { pts: [b, m1, m2, e], ws: [S(0.4), S(0.385), S(0.36), S(0.33)] }
  })
  work.forEach((w) => { w.path = tube(w.pts, w.ws) })
  // circle change: the index curls over the left side and comes back down to meet the thumb tip, the hole of the O in between
  const index = d.change ? tube([MCP[0], H(-0.34, 0.4), H(-0.62, 0.1), H(-0.9, 0.26)], [S(0.4), S(0.37), S(0.35), S(0.33)]) : null

  // their soft shadow on the ball
  if (o.ball !== false) { g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.clip(); g.translate(S(0.09), S(0.1)); g.fillStyle = 'rgba(120,80,60,.22)'
  for (const w of work) { g.fill(w.path); if (w.tip) g.fill(w.tip) } for (const c of curled) g.fill(c.path); if (index) g.fill(index); g.restore() }

  skin(back)
  for (const c of curled) { skin(c.path, keepOff); const a = Math.atan2(c.e[1] - c.b[1], c.e[0] - c.b[0]); crease(c.e[0] - Math.cos(a) * c.w * 0.1, c.e[1] - Math.sin(a) * c.w * 0.1, a + Math.PI, c.w * 0.28) }
  if (d.change) {
    const [hx2, hy2] = H(-0.64, 0.46); g.fillStyle = 'rgba(120,80,60,.3)'; g.beginPath(); g.ellipse(hx2, hy2, S(0.17), S(0.2), 0.3, 0, Math.PI * 2); g.fill() // the hole
    skin(thumb, keepOff); const [tx, ty] = H(-0.92, 0.66); nailAt(g, tx, ty, -Math.PI / 2 - 0.25, S(0.34), lw)
    skin(index, keepOff); const [ix, iy] = H(-0.86, 0.26); nailAt(g, ix, iy, Math.PI * 0.85, S(0.33), lw)
    const [kx, ky] = H(-0.58, 0.14); crease(kx, ky, -Math.PI / 2 - 0.6, S(0.11))
  }
  for (const w of work) {
    if (w.tip) { // the turned-down fingertip: only a shaded sliver shows past the knuckle, the nail is dug into the leather out of sight
      g.strokeStyle = INK; g.lineWidth = lw * 2.2; g.stroke(w.tip); g.fillStyle = SKIN_D; g.fill(w.tip)

    }
    skin(w.path, keepOff)
    const n = w.pts.length, e = w.pts[n - 1], q = w.pts[n - 2], ang = Math.atan2(e[1] - q[1], e[0] - q[0]), we = w.ws[n - 1]
    // a highlight down the lit side
    g.save(); g.clip(w.path); g.strokeStyle = SKIN_L; g.globalAlpha = 0.85; g.lineWidth = we * 0.2
    const h0 = lerp(w.pts[0], e, 0.3), h1 = lerp(w.pts[0], e, 0.8), ox3 = Math.sin(ang) * we * 0.22, oy3 = -Math.cos(ang) * we * 0.22
    g.beginPath(); g.moveTo(h0[0] + ox3, h0[1] + oy3); g.lineTo(h1[0] + ox3, h1[1] + oy3); g.stroke(); g.restore()
    if (w.tip) { // the middle knuckle, sticking up: a shiny round bump with the folds of a bent finger behind it
      g.fillStyle = SKIN_L; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(e[0] - S(0.05), e[1] + S(0.02), we * 0.16, we * 0.24, ang, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1
      for (const t of [0.13, 0.2]) crease(e[0] - Math.cos(ang) * S(t + 0.06), e[1] - Math.sin(ang) * S(t + 0.06), ang + Math.PI, we * (0.34 - t))
    } else {
      for (const t of [0.5, 0.75]) { const [x, y] = lerp(w.pts[0], e, t); crease(x, y, ang + Math.PI, we * 0.32) }
      nailAt(g, e[0] - Math.cos(ang) * we * 0.2, e[1] - Math.sin(ang) * we * 0.2, ang, we, lw)
    }
  }
  // knuckle bumps on the back of the hand
  g.strokeStyle = SKIN_D; g.lineWidth = lw
  for (let i = 0; i < 4; i++) { const [x, y] = MCP[i], s = i === 3 ? 0.11 : 0.14; g.beginPath(); g.arc(x, y + S(0.17), S(s), Math.PI + 0.5, -0.5); g.stroke() }
  // a sweatband at the wrist
  const [b0x, b0y] = H(0.12, 1.9), band = new Path2D(); band.roundRect(-S(0.52), -S(0.17), S(1.04), S(0.34), S(0.1))
  g.save(); g.translate(b0x, b0y); g.rotate(hr); g.fillStyle = BAND; g.strokeStyle = INK; g.lineWidth = lw * 2.2; g.stroke(band); g.fill(band)
  g.fillStyle = '#fff'; g.fillRect(-S(0.5), -S(0.02), S(1.0), S(0.07)); g.restore()
  g.restore()
}
// a fingernail: a rounded shell just short of the tip, pointing along `ang`
function nailAt(g, x, y, ang, w, lw) {
  g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = NAIL; g.strokeStyle = SKIN_D; g.lineWidth = lw * 0.8
  g.beginPath(); g.roundRect(-w * 0.3, -w * 0.29, w * 0.5, w * 0.58, w * 0.26); g.fill(); g.stroke()
  g.strokeStyle = '#fff'; g.lineWidth = lw * 0.8; g.beginPath(); g.moveTo(-w * 0.16, -w * 0.14); g.lineTo(w * 0.06, -w * 0.14); g.stroke(); g.restore()
}

// a baseball at (cx, cy) radius R, seam points already in picture space
function ballArt(g, cx, cy, R, pts, lw) {
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'
  const grd = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R)
  grd.addColorStop(0, '#ffffff'); grd.addColorStop(0.7, LEATHER); grd.addColorStop(1, '#e6dccb')
  g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill()
  for (let i = 0; i < SEAM_N; i++) {
    const a = pts[i], b = pts[(i + 1) % SEAM_N]; if (a[2] <= 0 || b[2] <= 0) continue
    g.globalAlpha = Math.min(1, a[2] * 3); g.strokeStyle = SEAM; g.lineWidth = R * 0.075
    g.beginPath(); g.moveTo(cx + a[0] * R, cy + a[1] * R); g.lineTo(cx + b[0] * R, cy + b[1] * R); g.stroke()
  }
  g.lineWidth = Math.max(1, R * 0.045); g.strokeStyle = SEAM_D
  for (let i = 0; i < SEAM_N; i += 5) {
    const a = pts[i], b = pts[(i + 2) % SEAM_N]; if (a[2] <= 0.05 || b[2] <= 0.05) continue
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l
    const h = R * 0.12 * Math.min(1, a[2] * 2 + 0.3), x = cx + a[0] * R, y = cy + a[1] * R
    g.globalAlpha = Math.min(1, a[2] * 3)
    g.beginPath(); g.moveTo(x - ty * h - tx * h * 0.7, y + tx * h - ty * h * 0.7); g.lineTo(x, y); g.lineTo(x + ty * h - tx * h * 0.7, y - tx * h - ty * h * 0.7); g.stroke()
  }
  g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = lw * 1.8; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke()
  g.restore()
}

// ---- grip, then throw: a 1.3 s loop through the pitcher's own eyes, drawn next to the grip. Hold the grip, the hand drives forward (up the
// card), the wrist does what that pitch does at release, the ball leaves the fingers turning about the same axis as the ball in flight (SPIN), a pause.
export const THROW_T = 1.65
// The fastball family (four-seam, sinker, cutter, changeup, splitter) shares one arm + wrist action: the fingers pull straight down behind
// the ball. Only the grip and where the ball leaves the fingers differ (the changeup's palm turns out at the very end). Curve, slider and
// knuckleball need a different hand at release. rot = wrist turn (+ = fingers to the arm side, right for a right hander), sq = fingers pulling
// down over the ball (curve: the hand folds forward over the front), drop = the ball falls late (ball radii), push = stiff-wrist fingertip push, end = a turn after the ball is gone, off = the ball leaves off centre (ball radii),
// drift = where the ball goes (ball radii), spin = how much it turns on the way
const FAST = { sq: 0.28 }
const ACT = {
  fb: { ...FAST, drift: 0, spin: 1 },                   // backspin
  si: { ...FAST, drift: 0.5, spin: 1 },                 // the same throw, it runs to the arm side
  ct: { ...FAST, off: 0.18, drift: -0.3, spin: 1 },     // the same throw, the ball comes off the fingers a little off centre
  ch: { ...FAST, end: 0.5, drift: 0.35, spin: 0.8 },    // the same throw, the palm turns out at the end
  fk: { ...FAST, drift: 0.05, spin: 0.35 },             // the same throw, squeezed out between the spread fingers: little spin
  cv: { rot: -0.22, sq: 0.6, drift: -0.1, drop: 1.6, spin: 1 }, // the fingers come over the top and pull down in front of the ball (the hand folds forward): topspin, it climbs then falls
  sl: { ...FAST, sq: 0.12, off: 0.3, rot: 0, dx: 0.06, drift: -0.9, spin: 1 }, // fastball arm, no wrist twist: the fingers sit on the outer side and slice past the ball (football spiral), it slides away flat
  kn: { rot: 0, sq: -0.08, push: 0.04, drift: 0, spin: 0.1, wob: 1 }, // stiff wrist, the fingertips push it out: it hardly turns, it wobbles
}
const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const clamp01 = (x) => Math.max(0, Math.min(1, x))
const LET_GO = 0.66
// the hand's move at time t: pivot at the wrist (bottom middle of the card)
function pose(A, size, t) {
  const drive = ease((t - 0.38) / 0.24), rel = ease((t - 0.62) / 0.1), fol = ease((t - 0.72) / 0.3), come = ease(t / 0.14)
  return {
    x: (A.dx || 0) * size * rel, y: -0.06 * size * drive - (A.push || 0) * size * rel + 0.75 * size * fol + 0.5 * size * (1 - come),
    rot: (A.rot || 0) * (rel + 0.6 * fol) + (A.end || 0) * fol, sx: 1 - 0.08 * drive + (A.sx || 0) * rel, sy: 1 - 0.08 * drive - (A.sq || 0) * rel, fade: 1 - 0.9 * fol,
  }
}
export function drawThrow(g, type, size, t) {
  const A = { ...(ACT[type] || ACT.fb), type }, d = GRIP[type] || GRIP.fb, sp = SPIN[type] || SPIN.fb, px = size * 0.5, py = size * 0.98
  t = ((t % THROW_T) + THROW_T) % THROW_T
  const p = pose(A, size, t), out = t >= LET_GO
  // the ball is beyond the hand (further from your eyes), so it goes first and the fingers cover it as they let go
  if (out) throwBall(g, A, d, sp, size, px, py, t)
  g.save(); g.globalAlpha = p.fade
  g.translate(px + p.x, py + p.y); g.rotate(p.rot); g.scale(p.sx, p.sy); g.translate(-px, -py)
  drawGrip(g, type, size, 0, 0, { clip: false, ball: !out })
  g.restore()
}
function throwBall(g, A, d, sp, size, px, py, t) {
  // the ball: from where the fingers let go, up the card (towards the plate), getting small, turning about its pitch's spin axis
  const fl = clamp01((t - LET_GO) / 0.75); if (fl >= 1) return
  const q = pose(A, size, LET_GO), bx = size * 0.47 - px, by = size * 0.36 - py, cr = Math.cos(q.rot), sr = Math.sin(q.rot)
  let x0 = px + q.x + (bx * q.sx) * cr - (by * q.sy) * sr, y0 = py + q.y + (bx * q.sx) * sr + (by * q.sy) * cr, R0 = size * 0.3 * q.sy
  x0 += (A.off || 0) * R0
  // the path: away up the card, and late in the flight the pitch's own break from sim.js (the same numbers as the arrow under the card):
  // + bx = towards first base = the pitcher's left, + by = up. A slider slides right to left late, a curve climbs then drops.
  const P = PITCH[A.type] || PITCH.fb, at = (u) => { const e = 1 - (1 - u) * (1 - u), late = Math.pow(u, 2.6)
    return [x0 - P.bx * size * 0.62 * late, y0 - size * 0.28 * e - P.by * size * 0.62 * late, e] }
  const [x, y, e] = at(fl), R1 = R0 * (1 - 0.7 * e)
  g.save(); g.fillStyle = 'rgba(43,36,56,.22)' // the trail, so the bend reads in a still frame too
  for (let i = 1; i < 9; i++) { const [tx, ty, te] = at(fl * i / 9); g.beginPath(); g.arc(tx, ty, R0 * (1 - 0.7 * te) * 0.28, 0, Math.PI * 2); g.fill() }
  g.restore()
  // spin axis in picture space (x right, y up, z towards you): world x (the catcher's right) = picture left, world z (to the plate) = picture up, world up = towards you
  const w = sp.w, k = norm([-w[0], w[2], w[1]]), th = Math.PI * 2 * (A.spin || 1) * 2.2 * fl * (sp.rps / 3.2)
  const wob = A.wob ? Math.sin(fl * 19) * 0.35 : 0, cw = Math.cos(wob), sw = Math.sin(wob)
  const f = looker(d.look), c = Math.cos(th), s = Math.sin(th)
  const pts = seamPts.map((p0) => {
    let [qx, qy, qz] = f(p0); qy = -qy
    if (wob) [qx, qz] = [qx * cw - qz * sw, qx * sw + qz * cw]
    const kd = k[0] * qx + k[1] * qy + k[2] * qz, ux = k[1] * qz - k[2] * qy, uy = k[2] * qx - k[0] * qz, uz = k[0] * qy - k[1] * qx
    return [qx * c + ux * s + k[0] * kd * (1 - c), -(qy * c + uy * s + k[1] * kd * (1 - c)), qz * c + uz * s + k[2] * kd * (1 - c)]
  })
  g.save(); g.globalAlpha = fl > 0.8 ? (1 - fl) / 0.2 : 1
  ballArt(g, x, y, R1, pts, Math.max(0.8, size * 0.013 * R1 / R0))
  g.restore()
}

// ---- where the pitch breaks, through the pitcher's eyes (a righty: mirror the canvas for a lefty). Straight from sim.js PITCH bx / by, so the
// card can never say something the ball does not do: + bx = towards first base = the pitcher's left, + by = up. The ball sits where the pitch
// seems to be heading, the arrow ends where it gets to. The knuckleball has no set break: a wobbly line.
export function drawBreak(g, type, size) {
  const p = PITCH[type] || PITCH.fb, c = size / 2, S = size * 1.05
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'
  g.strokeStyle = 'rgba(43,36,56,.18)'; g.lineWidth = Math.max(1, size * 0.035); g.strokeRect(size * 0.2, size * 0.14, size * 0.6, size * 0.72) // the zone
  let dx = -p.bx * S, dy = -p.by * S, n = Math.hypot(dx, dy)
  const min = size * 0.3; if (type !== 'kn' && n < min) { const f = n > 1e-6 ? min / n : 0; dx = n > 1e-6 ? dx * f : 0; dy = n > 1e-6 ? dy * f : -min; n = min }
  let x0 = c - dx * 0.45, y0 = c - dy * 0.45, x1 = c + dx * 0.55, y1 = c + dy * 0.55
  if (type === 'kn') { x0 = c; y0 = size * 0.16; x1 = c; y1 = size * 0.84 }
  g.strokeStyle = INK; g.lineWidth = Math.max(1.5, size * 0.08); g.beginPath()
  if (type === 'kn') { g.moveTo(x0, y0); for (let i = 1; i <= 12; i++) { const u = i / 12; g.lineTo(c + Math.sin(u * 13) * size * 0.14, y0 + (y1 - y0) * u) } }
  else { // late break: almost straight at first, then it bends (the pitch's k)
    const mx = x0 + (x1 - x0) * 0.5, my = y0 + (y1 - y0) * 0.5, ux = (x1 - x0) / n, uy = (y1 - y0) / n, bend = p.k > 3 ? 0.1 : 0.16
    g.moveTo(x0, y0); g.quadraticCurveTo(mx - uy * n * bend - ux * n * 0.15, my + ux * n * bend - uy * n * 0.15, x1, y1)
  }
  g.stroke()
  const a = type === 'kn' ? Math.PI / 2 : Math.atan2(y1 - y0, x1 - x0), h = size * 0.2 // the head
  g.fillStyle = INK; g.beginPath(); g.moveTo(x1 + Math.cos(a) * h * 0.35, y1 + Math.sin(a) * h * 0.35)
  g.lineTo(x1 - Math.cos(a - 0.6) * h, y1 - Math.sin(a - 0.6) * h); g.lineTo(x1 - Math.cos(a + 0.6) * h, y1 - Math.sin(a + 0.6) * h); g.closePath(); g.fill()
  const r = size * 0.13 // the ball where it starts
  g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = Math.max(1, size * 0.05); g.beginPath(); g.arc(x0, y0, r, 0, Math.PI * 2); g.fill(); g.stroke()
  g.strokeStyle = SEAM; g.lineWidth = Math.max(0.8, size * 0.03); g.beginPath(); g.arc(x0 - r * 1.25, y0, r * 0.95, -0.7, 0.7); g.stroke(); g.beginPath(); g.arc(x0 + r * 1.25, y0, r * 0.95, Math.PI - 0.7, Math.PI + 0.7); g.stroke()
  g.restore()
}
