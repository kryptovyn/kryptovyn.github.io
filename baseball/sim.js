// Mochi Baseball: the rules and the ball. No drawing here, so the same code runs the real game, the autoplay check and tools/balance.mjs.
// Units: metres and seconds. Home plate is the origin, centre field is -z, first base is +x. Angles: 0 = centre field, + = right field.
// Every number here is listed in BALANCE.md.
export const K = {
  BASE: 13, G: 14, WALL_H: 2.2, REL_Z: -8.2, REL_Y: 1.25, MITT_Z: 1.25,
  ZW: 0.74, ZH: 0.84, ZY: 0.86, // strike zone: width, height, centre height
  WIN: { p: 0.032, g: 0.075, o: 0.12, f: 0.165 }, // swing timing windows (s): perfect, good, weak, foul
  REACT: 0.36, REACH: 0.75, FSPD: 4.6, CATCH_H: 2.1, XFER: 0.3, XFER_OF: 0.6, THROW: 20, RUN: 7.6, LEAD: 0.3, DRAG: 0.0025,
  MERCY: 7, INNINGS: 3, EXTRA: 2, // MERCY counts from inning reg - 2 (a 3-inning game: from the 1st; the 9-inning final: from the 7th)
}
// the strike zone of the batter at the plate (official rule: top = halfway between the shoulders and the belt, bottom = under the knees,
// in his stance): ZONE.y / ZONE.h are a 135 cm kid standing normally, a crouch takes 10 % off. Everything that asks 'strike?' reads ZONE.
export const ZONE = { y: K.ZY, h: K.ZH, s: 1 }
export const zoneScale = (b) => ((b && b.cm) || 135) / 135 * (b && b.crouch ? 0.9 : 1)
export function useZone(b) { const s = zoneScale(b); ZONE.s = s; ZONE.y = K.ZY * s; ZONE.h = K.ZH * s; return ZONE }
// platoon: a breaking ball that moves away from a same-side batter, a changeup / splitter / curve that fades away from an opposite-side one.
// + = harder to hit (added to the pitch's stuff in aiSwing). The grip card shows the same table (◎ / △), so the advice is the rule.
export const PLATOON = { same: { sl: 0.07, ct: 0.05, si: 0.05, cv: 0.02 }, opp: { ch: 0.07, fk: 0.06, cv: 0.04, sl: -0.05, si: -0.03 } }
export const platoon = (type, pHand, bHand) => PLATOON[(pHand === 'L' ? 'L' : 'R') === (bHand === 'L' ? 'L' : 'R') ? 'same' : 'opp'][type] || 0
const rad = (d) => d * Math.PI / 180
const D = K.BASE / Math.SQRT2
export const BASES = [[0, 0], [D, -D], [0, -2 * D], [-D, -D], [0, 0]] // home, 1st, 2nd, 3rd, home again
export const FIELDERS = { P: [0, -9.2], C: [0, 1.25], B1: [7.6, -11.2], B2: [3.9, -17], SS: [-4.4, -17], B3: [-7.8, -10.8], LF: [-13, -25], CF: [0, -30], RF: [13, -25] }
// the wall, as a distance from home for every direction: 34 m down the lines, 40 m to centre, close behind home
export function fenceR(ang) {
  const a = Math.abs(ang), q = Math.PI / 4
  if (a <= q) return 34 + 6 * Math.cos(2 * a)
  const sm = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k) }
  return 34 - 22 * sm((a - q) / q) - 3 * sm((a - 2 * q) / q)
}

// ---------------------------------------------------------------- pitches
// sp = speed against the fastball, bx / by = late break (m, + = toward first base / up), k = how late the break comes (bigger = later, sharper)
// st = how hard it is to square up when I throw it (aiSwing), chase = how often batters chase it out of the zone, gb = launch angle shift (- = more grounders)
// rd = how hard it is to time when the rival throws it (stand-in player), wild = how far a non-gold release strays (x the gauge error; rivals miss the zone more)
// per = release ring period when the player pitches
// kn (knuckleball) has no fixed break: every throw gets its own wobble and a random late dip (makePitch)
export const PITCH = {
  fb: { sp: 1, bx: 0, by: 0.04, k: 2.4, st: 0, chase: 0, gb: 0, rd: 1, wild: 1, per: 0.95 },
  cv: { sp: 0.78, bx: 0.12, by: -0.42, k: 2.4, st: 0, chase: 0.1, gb: 0, rd: 1.25, wild: 1, per: 0.64 },
  sl: { sp: 0.88, bx: 0.36, by: -0.08, k: 2.4, st: 0, chase: 0.1, gb: 0, rd: 1.25, wild: 1, per: 0.72 },
  ch: { sp: 0.72, bx: -0.06, by: -0.16, k: 2.4, st: 0, chase: 0.1, gb: 0, rd: 1.25, wild: 1, per: 0.82 },
  si: { sp: 0.94, bx: -0.2, by: -0.26, k: 2.8, st: 0.02, chase: 0.05, gb: -9, rd: 1.1, wild: 1, per: 0.9 },
  ct: { sp: 0.95, bx: 0.15, by: -0.03, k: 4.2, st: 0.03, chase: 0.06, gb: -3, rd: 1.15, wild: 1, per: 0.9 },
  fk: { sp: 0.85, bx: 0.03, by: -0.6, k: 3.8, st: 0.05, chase: 0.2, gb: -4, rd: 1.3, wild: 1.35, per: 0.75 },
  kn: { sp: 0.62, bx: 0, by: -0.2, k: 2.2, st: 0.07, chase: 0.12, gb: 0, rd: 1.45, wild: 1.8, per: 0.6 },
}
export const TYPES = ['fb', 'cv', 'sl', 'ch', 'si', 'ct', 'fk', 'kn']
// hand 'R' / 'L': a lefty is the mirror image (released from the other side, every sideways break the other way)
export function makePitch(type, v, cx, cy, brk = 1, x0 = 0.25, hand = 'R') {
  const p = PITCH[type] || PITCH.fb, vv = v * p.sp, sg = hand === 'L' ? -1 : 1 // a righty's arm is on the catcher's left (-x)
  const o = { type, hand, v: vv, kmh: Math.round(vv * 10), T: -K.REL_Z / vv, cx, cy, bx: p.bx * brk * sg, by: p.by * brk, k: p.k, x0: Math.abs(x0) * -sg, arc: 0.1 + Math.max(0, 15 - vv) * 0.035, wob: 0 }
  // the knuckleball flutters: looks only (the result still uses cx / cy), so plain Math.random keeps the seeded runs the same
  if (type === 'kn') { const r = Math.random; o.bx = (r() - 0.5) * 0.44 * brk; o.by = (-0.08 - r() * 0.3) * brk; o.wob = 0.09 + r() * 0.05; o.wf = 13 + r() * 6; o.wp = r() * 6.3 }
  return o
}
// where the ball is at u = t / T (1 = over the plate; it runs on to the mitt after that)
// 12-18 the aces' 마구 (FEEDBACK 2026-12-18 "다 개발해서 올려", values BALANCE.md '마구'). One ace on two teams of the map.
// hover: flies `at` of the way, hangs in the air `hold` s (T gets longer by it, so the timing still ends over the plate), then dives `drop` m late.
// zig: swings side to side `n` times, `amp` m each way, and still ends where it was aimed. win = the batter's timing windows x this (a bit tighter),
// p = how often the ace throws it (two strikes: p2), sp = speed against his fastball, strike = how often it is aimed in the zone
export const MAGIC = {
  hover: { team: 'twisters', type: 'fk', at: 0.55, hold: 0.34, drop: 0.36, win: 0.86, p: 0.16, p2: 0.3, sp: 0.8, strike: 0.72, color: 0xb48cff },
  zig: { team: 'magicians', type: 'sl', n: 3, amp: 0.3, win: 0.84, p: 0.16, p2: 0.3, sp: 0.9, strike: 0.72, color: 0x6be0ff },
}
export const magicOf = (teamId) => Object.keys(MAGIC).find((k) => MAGIC[k].team === teamId) || ''
// the ace throws his 마구 now? -> the pitch, or null
export function magicPitch(kind, pit, strikes, rnd = Math.random, force = false) {
  const G = MAGIC[kind]; if (!G || !(force || rnd() < (strikes === 2 ? G.p2 : G.p))) return null
  const hw = K.ZW / 2, hh = ZONE.h / 2, inz = rnd() < G.strike
  const cx = (rnd() * 2 - 1) * hw * (inz ? 0.8 : 1.25), cy = inz ? ZONE.y + (rnd() * 2 - 1) * hh * 0.75 : ZONE.y - hh - 0.06 - rnd() * 0.12
  const p = makePitch(G.type, pit.v * G.sp * (0.98 + 0.04 * rnd()), inz ? cx : Math.max(-hw * 0.9, Math.min(hw * 0.9, cx)), Math.max(0.2, cy), pit.brk, undefined, pit.hand)
  p.mg = kind
  if (kind === 'hover') { const T0 = p.T; p.T = T0 + G.hold; p.ma = G.at * T0 / p.T; p.mh = G.hold / p.T; p.by = -G.drop; p.bx *= 0.3; p.k = 7 }
  else { p.zn = G.n; p.za = G.amp * (rnd() < 0.5 ? 1 : -1) }
  return p
}
// how far along its path the ball is at u (a hovering ball stops for a while; everything else goes at an even pace)
const warpU = (p, w) => { if (p.mg !== 'hover') return w; const a = p.ma, h = p.mh; return w < a ? w / a * MAGIC.hover.at : w < a + h ? MAGIC.hover.at : MAGIC.hover.at + (w - a - h) / (1 - a - h) * (1 - MAGIC.hover.at) }
export function pitchPos(p, u, out = [0, 0, 0]) {
  const k = p.k || 2.4, w0 = Math.min(u, 1), w = warpU(p, w0), e = Math.pow(w, k), over = Math.max(0, u - 1)
  const ax = p.cx - p.bx - p.x0, ay = p.cy - p.by - K.REL_Y
  out[0] = p.x0 + ax * w + p.bx * e + (ax + k * p.bx) * over
  out[1] = Math.max(0.05, K.REL_Y + ay * w + p.by * e + p.arc * 4 * w * (1 - w) + (ay + k * p.by - 4 * p.arc) * over)
  if (p.wob) { const s = Math.sin(Math.PI * w) * p.wob; out[0] += s * Math.sin(w * p.wf + p.wp); out[1] += s * 0.7 * Math.sin(w * p.wf * 1.37 + p.wp * 2) }
  if (p.zn) out[0] += p.za * Math.asin(Math.sin(Math.PI * p.zn * w)) * 2 / Math.PI // zigzag: sharp turns, back on line over the plate
  if (p.mg === 'hover' && w0 > p.ma && w0 < p.ma + p.mh) out[1] += Math.sin((w0 - p.ma) / p.mh * Math.PI) * 0.06 // it bobs while it hangs
  out[2] = K.REL_Z * (1 - (u <= 1 ? w : 1 + over))
  return out
}
// where the ball looks like it will cross the plate right now (the timing ring sits here: it slides on a breaking ball)
export const crossNow = (p, u) => { const e = Math.pow(warpU(p, Math.min(1, u)), p.k || 2.4); return [p.cx - p.bx + p.bx * e, p.cy - p.by + p.by * e] }
export const locOf = (cx, cy) => Math.max(Math.abs(cx) / (K.ZW / 2), Math.abs(cy - ZONE.y) / (ZONE.h / 2)) // 0 centre, 1 edge, more = outside
export const inZone = (cx, cy) => Math.abs(cx) <= K.ZW / 2 + 0.037 && Math.abs(cy - ZONE.y) <= ZONE.h / 2 + 0.037
export const cellOf = (cx, cy) => { const c = Math.min(2, Math.max(0, Math.floor((cx + K.ZW / 2) / (K.ZW / 3)))), r = Math.min(2, Math.max(0, Math.floor((ZONE.y + ZONE.h / 2 - cy) / (ZONE.h / 3)))); return r * 3 + c }
const pick = (w, rnd) => { let s = 0; for (const x of w) s += x; let r = rnd() * s; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i } return 0 }

// the rival pitcher picks a pitch
export function aiPitch(pit, balls, strikes, rnd = Math.random) {
  const w = TYPES.map((_, i) => (pit.mix[i] || 0) * (i > 0 && strikes === 2 ? 1.5 : 1)), type = TYPES[pick(w, rnd)]
  const strike = rnd() < 0.5 + 0.25 * pit.ctrl + (balls === 3 ? 0.2 : 0) - (strikes === 2 ? 0.1 : 0) - (PITCH[type].wild - 1) * 0.15, hw = K.ZW / 2, hh = ZONE.h / 2
  let cx, cy
  if (strike) { cx = (rnd() * 2 - 1) * hw * 0.9; cy = ZONE.y + (rnd() * 2 - 1) * hh * 0.9 }
  else { const a = rnd() * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), s = 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh), d = 0.08 + rnd() * 0.2; cx = dx * (s + d); cy = Math.max(0.22, ZONE.y + dy * (s + d)) }
  return makePitch(type, pit.v * (0.97 + 0.06 * rnd()), cx, cy, pit.brk, undefined, pit.hand)
}

// ---------------------------------------------------------------- contact
// cls: perfect / good / weak; dir = -1 (very early, pulled to left) .. +1 (very late, pushed to right); pow 0..1; loc as locOf
export function launch(cls, dir, pow, loc, rnd = Math.random) {
  const pk = (0.86 + 0.28 * pow) * (1 - 0.2 * Math.min(1, loc) ** 2) * (loc > 1 ? 0.8 : 1), r = rnd()
  let v, a
  if (cls === 'perfect') { v = (26.5 + 6 * rnd()) * pk; a = 22 + 12 * rnd() }
  else if (cls === 'good') { v = (20 + 7 * rnd()) * pk; a = r < 0.45 ? 8 + 10 * rnd() : r < 0.7 ? 24 + 16 * rnd() : -6 + 10 * rnd() }
  else { v = 12 + 8 * rnd(); a = r < 0.55 ? -8 + 11 * rnd() : r < 0.8 ? 48 + 20 * rnd() : 20 + 10 * rnd() }
  return { v, a, th: dir * 34 + (rnd() + rnd() - 1) * 8, cls }
}
const DOWN = { perfect: 'good', good: 'weak', weak: 'foul', foul: 'foul' }
// the player swings: e = tap time - the time the ball is over the plate (s). winK widens the windows (easy leagues, contact hitters)
export function playerSwing(e, pitch, bat, winK, rnd = Math.random) {
  const k = winK * (0.9 + 0.2 * bat.con), a = Math.abs(e), W = K.WIN, loc = locOf(pitch.cx, pitch.cy)
  let cls = a <= W.p * k ? 'perfect' : a <= W.g * k ? 'good' : a <= W.o * k ? 'weak' : a <= W.f * k ? 'foul' : 'miss'
  if (cls === 'miss' || loc > 1.45) return { cls: 'miss' }
  if (loc > 1.06) cls = DOWN[cls]
  if (cls === 'foul') return { cls }
  const L = launch(cls, Math.max(-1.3, Math.min(1.3, e / (W.o * k))), bat.pow, loc, rnd); L.a += (PITCH[pitch.type] || PITCH.fb).gb
  return Math.abs(L.th) > 45 ? { cls: 'foul' } : { cls, L }
}
// a rival batter against the player's pitch. q = pitch quality from the release (1 perfect .. 0 bad), rep = same pitch type in a row
// pit = my pitcher's trained { v, brk } (train.js): a faster fastball and a bigger break are harder to hit. Untrained (13.4 / 1.1) adds 0.
export const STUFF = { v0: 13.4, b0: 1.1, kv: 0.025, kb: 0.167 }
export const stuffOf = (pit, type) => pit ? (pit.v - STUFF.v0) * STUFF.kv + (type !== 'fb' ? (pit.brk - STUFF.b0) * STUFF.kb : 0) : 0
export function aiSwing(bat, pitch, q, rep, strikes, rnd = Math.random, pit = null) {
  const zone = inZone(pitch.cx, pitch.cy), loc = locOf(pitch.cx, pitch.cy), heat = zone ? bat.heat[cellOf(pitch.cx, pitch.cy)] : 0
  const out = zone ? 0 : Math.max(Math.abs(pitch.cx) - K.ZW / 2, Math.abs(pitch.cy - ZONE.y) - ZONE.h / 2, 0)
  const pSwing = zone ? 0.7 + (strikes === 2 ? 0.22 : 0) + heat * 0.12
    : Math.max(0.02, Math.min(0.7, 0.55 - out * 2.2 - bat.eye * 0.35 + (strikes === 2 ? 0.15 : 0) + (PITCH[pitch.type] || PITCH.fb).chase))
  if (rnd() > pSwing) return { swing: false, zone }
  const pt = PITCH[pitch.type] || PITCH.fb, stuff = q * 0.1 + pt.st + (rep === 0 ? 0.05 : rep >= 2 ? -0.08 : 0) + (loc > 0.7 && zone ? 0.04 : 0) + out * 1.2 + platoon(pitch.type, pitch.hand, bat.hand) + stuffOf(pit, pitch.type)
  const s = bat.con + heat * 0.18 - stuff + (rnd() - 0.5) * 0.9
  const cls = s < 0.12 ? 'miss' : s < 0.3 ? 'foul' : s < 0.55 ? 'weak' : s < 0.9 - bat.pow * 0.1 ? 'good' : 'perfect'
  if (cls === 'miss' || cls === 'foul') return { swing: true, zone, cls }
  const L = launch(cls, ((rnd() + rnd() - 1) * 1.1 - bat.pow * 0.25) * (bat.hand === 'L' ? -1 : 1), bat.pow, loc, rnd); L.a += pt.gb
  return Math.abs(L.th) > 45 ? { swing: true, zone, cls: 'foul' } : { swing: true, zone, cls, L }
}

// ---------------------------------------------------------------- the ball in play
// ctx: { def: {rng, arm}, run (batter speed, x K.RUN), first (runner on first), outs, wet }
// -> { kind: 'hr' | 'out' | 'hit', sub, n (bases), pts (the ball at 60 per second), fIdx, fielder, P, to (base thrown to), tThrow, tEnd, deep }
export function resolvePlay(L, ctx, rnd = Math.random) {
  const a = rad(L.a), th = rad(L.th), dt = 1 / 60, def = ctx.def, wet = ctx.wet ? 1 : 0
  let vx = L.v * Math.cos(a) * Math.sin(th), vz = -L.v * Math.cos(a) * Math.cos(th), vy = L.v * Math.sin(a)
  let x = 0, y = 0.9, z = -0.3, bounces = 0, rolling = false, hr = -1, wall = false
  const pts = [], missed = {}
  let got = null
  for (let i = 0; i < 60 * 9; i++) {
    pts.push(x, y, z)
    const t = i * dt
    if (hr < 0 && t > 0.2) {
      // can anyone field it here?
      for (const key in FIELDERS) {
        if (key === 'C' || y > K.CATCH_H || missed[key] > t) continue
        const f = FIELDERS[key], air = bounces === 0, d = Math.hypot(f[0] - x, f[1] - z)
        // the pitcher only gets what comes right back at him; a hard liner (still in the air early) needs a quicker first step
        const k = key === 'P' ? 0.6 : 1, react = K.REACT * (key === 'P' ? 1.5 : 1) * (air && t < 0.9 ? 1.5 : 1) / def.rng
        if (key === 'P' && (y > 1.5 || air && L.a > 5 && L.a < 40)) continue
        const need = react + Math.max(0, d - K.REACH * k * def.rng) / (K.FSPD * def.rng)
        if (need > t) continue
        // a ball he only just reaches on the fly sometimes gets past him
        if (air && t - need < 0.12 && d > 1.5 && rnd() < 0.45) { missed[key] = t + 0.7; continue }
        got = { i, key, t, fly: air }; break
      }
      if (got) break
    }
    const sp = Math.hypot(vx, vy, vz)
    if (!rolling) { const dk = K.DRAG * sp * dt; vx -= vx * dk; vy -= vy * dk; vz -= vz * dk; vy -= K.G * dt }
    else { const dec = (4.5 + wet * 3) * dt, h = Math.hypot(vx, vz); if (h <= dec) { vx = vz = 0 } else { vx -= vx / h * dec; vz -= vz / h * dec } }
    x += vx * dt; y += vy * dt; z += vz * dt
    const r = Math.hypot(x, z), ang = Math.atan2(x, -z), R = fenceR(ang)
    if (r >= R - 0.15 && hr < 0) {
      if (y > K.WALL_H && bounces === 0) hr = i
      else if (!wall || r > R) { // off the wall: back into play
        wall = true; const nx = x / r, nz = z / r, vr = vx * nx + vz * nz
        if (vr > 0) { vx -= 1.35 * vr * nx; vz -= 1.35 * vr * nz; vx *= 0.6; vz *= 0.6 } x = nx * (R - 0.2); z = nz * (R - 0.2)
      }
    }
    if (y <= 0.04 && !rolling) {
      y = 0.04
      if (hr >= 0) { if (i - hr > 30) break; vy = Math.abs(vy) * 0.3; continue }
      bounces++; vx *= 0.74 - wet * 0.1; vz *= 0.74 - wet * 0.1
      if (Math.abs(vy) < 2.4) { vy = 0; rolling = true } else vy = -vy * (0.42 - wet * 0.1)
    }
    if (hr >= 0 && i - hr > 75) break
    if (rolling && Math.abs(vx) + Math.abs(vz) < 0.05 && i > 20) { /* stopped: someone walks to it */ if (!got) { let best = null; for (const key in FIELDERS) { if (key === 'C') continue; const f = FIELDERS[key], d = Math.hypot(f[0] - x, f[1] - z), need = K.REACT + d / (K.FSPD * def.rng); if (!best || need < best.t) best = { i, key, t: Math.max(t, need), fly: false } } got = best } break }
  }
  const n3 = pts.length / 3 - 1
  if (hr >= 0) return { kind: 'hr', sub: 'hr', n: 4, pts, hrIdx: hr, tEnd: n3 * dt, L }
  if (!got) got = { i: n3, key: 'CF', t: n3 * dt, fly: false }
  const P = [pts[got.i * 3], pts[got.i * 3 + 2]], rP = Math.hypot(P[0], P[1]), tF = got.t
  const base = { pts, fIdx: got.i, fielder: got.key, P, tField: tF, deep: rP, L, wall }
  if (got.fly) return { ...base, kind: 'out', sub: L.a > 42 ? 'pop' : L.a < 19 ? 'liner' : 'fly', n: 0, tEnd: tF + 0.25 }
  const run = K.RUN * ctx.run, tB = (n) => K.LEAD + n * K.BASE / run, thr = K.THROW * def.arm
  const tA = (n) => tF + (rP < 22 ? K.XFER : K.XFER_OF) + Math.hypot(P[0] - BASES[n][0], P[1] - BASES[n][1]) / thr
  if (rP < 22) {
    if (tA(1) < tB(1)) {
      const dp = ctx.first && ctx.outs < 2 && tF < 1.3 && got.key !== 'B1' && rnd() < 0.55
      return { ...base, kind: 'out', sub: dp ? 'dp' : 'ground', n: 0, to: 1, tThrow: tA(1), tEnd: tA(1) + 0.2 }
    }
    return { ...base, kind: 'hit', sub: 'infield', n: 1, to: 1, tThrow: tA(1), tEnd: Math.max(tA(1), tB(1)) + 0.2 }
  }
  let n = 1
  while (n < 3 && tB(n + 1) < tA(n + 1)) n++
  return { ...base, kind: 'hit', sub: 'of', n, to: Math.min(3, n + 1), tThrow: tA(Math.min(3, n + 1)), tEnd: Math.min(tB(n), tF + 1.3) + 0.3 }
}

// ---------------------------------------------------------------- a match (the player is the home team: pitches the top half, bats the bottom half)
export function newMatch(rival, mine, inn = K.INNINGS) { // inn: 9 for a season final (season.js)
  const m = { sides: [rival, mine], inning: 1, half: 0, outs: 0, balls: 0, strikes: 0, bases: [null, null, null], score: [0, 0], line: [[0], []], at: [0, 0],
    last: inn, reg: inn, over: false, result: '', mercy: false, hits: [0, 0], ks: [0, 0], hr: [0, 0], halfK: 0, halfOuts: 0, gold: { slam: false, kside: false, walkoff: false, clutch: false }, pitches: 0 }
  useZone(batterOf(m)); return m
}
export const batterOf = (m) => m.sides[m.half].lineup[m.at[m.half] % 9]
function score(m, runs) { if (!runs) return; m.score[m.half] += runs; const l = m.line[m.half]; l[m.inning - 1] = (l[m.inning - 1] || 0) + runs }
function out(m, k = 1) { m.outs += k; m.halfOuts += k }
// a pitch that was not put in play: 'strike' (called or swung), 'ball', 'foul' -> null | { ev: 'k' | 'walk', runs, moves }
export function countPitch(m, what) {
  m.pitches++
  if (what === 'ball') { if (++m.balls < 4) return null; return { ev: 'walk', ...advance(m, { kind: 'walk' }) } }
  if (what === 'foul') { if (m.strikes < 2) m.strikes++; return null }
  if (++m.strikes < 3) return null
  out(m); m.ks[1 - m.half]++; if (m.half === 0) m.halfK++
  return { ev: 'k', runs: 0, moves: [] }
}
// a finished play (or a walk) -> { runs, moves: [{ from, to }] (0 = the batter, 4 = home, -1 = out), outs }
export function advance(m, play) {
  const b = m.bases, bat = batterOf(m), moves = [], before = m.outs
  let runs = 0
  const nb = [null, null, null]
  const put = (r, from, to) => { moves.push({ from, to, r }); if (to >= 4) runs++; else if (to >= 1) nb[to - 1] = r }
  if (play.kind === 'walk') {
    if (b[0] && b[1] && b[2]) put(b[2], 3, 4); else if (b[2]) nb[2] = b[2]
    if (b[0] && b[1]) put(b[1], 2, 3); else if (b[1]) nb[1] = b[1]
    if (b[0]) put(b[0], 1, 2)
    put(bat, 0, 1)
  } else if (play.kind === 'hr' || play.kind === 'hit') {
    const n = play.n, full = b[0] && b[1] && b[2]
    for (let i = 2; i >= 0; i--) if (b[i]) put(b[i], i + 1, Math.min(4, i + 1 + n + (n === 1 && play.sub === 'of' && i >= 1 ? 1 : 0)))
    put(bat, 0, n)
    m.hits[m.half]++
    if (play.kind === 'hr') { m.hr[m.half]++; if (full && m.half === 1) m.gold.slam = true }
  } else { // an out in play
    const dp = play.sub === 'dp'
    out(m, dp ? 2 : 1); moves.push({ from: 0, to: -1, r: bat })
    const live = m.outs < 3, air = play.sub === 'fly' || play.sub === 'pop' || play.sub === 'liner'
    if (air) { for (let i = 0; i < 3; i++) if (b[i]) { if (i === 2 && live && play.sub === 'fly' && play.deep > 23) put(b[i], 3, 4); else nb[i] = b[i] } }
    else for (let i = 2; i >= 0; i--) if (b[i]) { if (dp && i === 0) moves.push({ from: 1, to: -1, r: b[i] }); else if (live) put(b[i], i + 1, i + 2); else nb[i] = b[i] }
    if (!live) runs = 0
  }
  m.bases = nb; score(m, runs)
  // the home team goes ahead in the last inning: the game is over on the spot
  if (m.half === 1 && m.inning >= m.last && m.score[1] > m.score[0] && runs > 0) { m.gold.walkoff = true; finish(m) }
  return { runs, moves, outs: m.outs - before }
}
function finish(m) { m.over = true; m.result = m.score[1] > m.score[0] ? 'win' : m.score[1] < m.score[0] ? 'lose' : 'draw' }
// after every batter: next batter, or the half is over -> '' | 'half' | 'over'
export function nextBatter(m) {
  m.at[m.half]++; m.balls = 0; m.strikes = 0; useZone(batterOf(m))
  if (m.over) return 'over'
  if (m.outs < 3) return ''
  if (m.half === 0 && m.halfK >= 3) m.gold.kside = true
  const lead = m.score[1] - m.score[0]
  if (m.half === 0) {
    if (m.inning >= m.last && lead > 0) { finish(m); return 'over' }
    if (lead >= K.MERCY && m.inning >= m.reg - 2) { m.mercy = true; finish(m); return 'over' }
  } else {
    if (Math.abs(lead) >= K.MERCY && m.inning >= m.reg - 2) { m.mercy = true; finish(m); return 'over' }
    if (m.inning >= m.last) { if (lead !== 0 || m.inning >= m.reg + K.EXTRA) { finish(m); return 'over' } m.last++ }
    m.inning++
  }
  m.half = 1 - m.half; m.outs = 0; m.halfK = 0; m.halfOuts = 0; m.bases = [null, null, null]
  if (m.line[m.half].length < m.inning) m.line[m.half][m.inning - 1] = 0
  // extra innings start with a runner on second
  if (m.inning > m.reg) m.bases[1] = m.sides[m.half].lineup[(m.at[m.half] + 8) % 9]
  useZone(batterOf(m)); return 'half'
}
// stars for a finished match: win 1, win by 3 or more 2, shutout or mercy win 3; gold = the spectacular things
export function starsOf(m) {
  if (m.result !== 'win') return { stars: 0, gold: [] }
  const d = m.score[1] - m.score[0], stars = m.score[0] === 0 || m.mercy ? 3 : d >= 3 ? 2 : 1
  return { stars, gold: Object.keys(m.gold).filter((k) => m.gold[k]) }
}

// ---------------------------------------------------------------- the player's pitch + a stand-in player (autoplay check, balance runs)
// The pitch gauge: after aiming, a needle sweeps a bar (u 0..1, back and forth) and the player taps to stop it.
// gold = half width of the gold middle per pitch type (bar units), green = half width of the green part, the rest is red.
// sweep = seconds for the needle to cross the bar once, per league; it gets faster by `inning` every inning.
export const GAUGE = { gold: { fb: 0.075, si: 0.064, ch: 0.062, ct: 0.058, sl: 0.052, cv: 0.045, fk: 0.042, kn: 0.035 }, green: 0.24, sweep: [0.95, 0.8, 0.66], inning: 0.06, bonus: { v: 1.03, brk: 1.12 } }
export const gaugeSweep = (lg, inning) => GAUGE.sweep[Math.max(0, Math.min(2, lg | 0))] * Math.pow(1 - GAUGE.inning, Math.max(0, inning - 1))
export const needleAt = (t, sweep) => { const x = (t / sweep) % 2; return x < 1 ? x : 2 - x }
// where the needle stopped -> { cls: 'perfect' | 'good' | 'miss', m: release error 0..1 }
// goldK: control training widens the gold (train.js trainedPit)
export function gaugeResult(u, type, goldK = 1) {
  const d = Math.abs(u - 0.5), g = (GAUGE.gold[type] || GAUGE.gold.fb) * goldK
  if (d <= g) return { cls: 'perfect', m: 0 }
  const wild = (PITCH[type] || PITCH.fb).wild
  if (d <= GAUGE.green) return { cls: 'good', m: Math.min(0.49, (0.08 + 0.3 * (d - g) / (GAUGE.green - g)) * wild) }
  return { cls: 'miss', m: 0.5 + 0.5 * Math.min(1, (d - GAUGE.green) / (0.5 - GAUGE.green)) }
}
// m = release error: 0 = gold (the ball goes exactly where aimed) .. 1 = far off. A small miss lands in a circle around the target;
// a big miss (m >= 0.5) either drifts away out of the zone or hangs over the middle (a meatball), half and half.
export function throwAt(tx, ty, m, ctrl, rnd = Math.random) {
  if (m <= 0) return [tx, ty]
  if (m >= 0.5) {
    if (rnd() < 0.5) return [tx + (0 - tx) * 0.75 + (rnd() - 0.5) * 0.12, Math.max(0.15, ty + (ZONE.y - ty) * 0.75 + (rnd() - 0.5) * 0.12)]
    let a = Math.atan2(ty - ZONE.y, tx); if (Math.hypot(tx, ty - ZONE.y) < 0.05) a = rnd() * Math.PI * 2
    a += (rnd() - 0.5) * 1.2; const r = (0.16 + m * 0.3) * (1.3 - 0.5 * ctrl)
    return [tx + Math.cos(a) * r, Math.max(0.15, ty + Math.sin(a) * r)]
  }
  const r = (0.03 + m * 0.4) * (1.3 - 0.5 * ctrl) * Math.sqrt(rnd()), a = rnd() * Math.PI * 2; return [tx + Math.cos(a) * r, Math.max(0.15, ty + Math.sin(a) * r)]
}
// how hard the pitch is to hit (aiSwing): gold gets a little extra
export const qualityOf = (m) => m <= 0 ? 1.25 : m < 0.12 ? 1 : Math.max(0, 1 - m * 1.4)
const gauss = (rnd) => (rnd() + rnd() + rnd() + rnd() - 2) * 1.73
// skill 0..1: how well the stand-in plays (1 = a practised player). u = where it stops the gauge needle (a slower sweep is easier)
export function botPitch(bat, lastType, strikes, skill, rnd = Math.random, sweep = GAUGE.sweep[0]) {
  const nT = TYPES.length; let type = TYPES[Math.floor(rnd() * nT)]; if (type === lastType && rnd() < 0.7) type = TYPES[(TYPES.indexOf(type) + 1 + Math.floor(rnd() * (nT - 1))) % nT]
  const cold = [], cw = K.ZW / 3, chh = ZONE.h / 3
  bat.heat.forEach((h, i) => { if (h < 0) cold.push(i) })
  let c = cold.length && rnd() < 0.5 + skill * 0.4 ? cold[Math.floor(rnd() * cold.length)] : Math.floor(rnd() * 9)
  let tx = -K.ZW / 2 + cw * (c % 3 + 0.5), ty = ZONE.y + ZONE.h / 2 - chh * (Math.floor(c / 3) + 0.5)
  if (strikes === 2 && rnd() < 0.35) { ty = ZONE.y - ZONE.h / 2 - 0.1; tx = (rnd() - 0.5) * 0.5 } // waste pitch low
  return { type, tx, ty, u: botGaugeU(skill, sweep, rnd) }
}
// where the stand-in stops the gauge needle: off the middle by a spread that grows with a faster sweep; now and then a sloppy tap
export const botGaugeU = (skill, sweep, rnd = Math.random) => Math.max(0, Math.min(1, 0.5 + gauss(rnd) * (0.11 - skill * 0.07) * (GAUGE.sweep[0] / sweep) * (rnd() < 0.08 ? 3 : 1)))
// -> null (take) or the timing error e (s). eye = the player's trained eye f (train.js): reads balls better, fooled less by the slow one
export function botSwing(pitch, strikes, skill, rnd = Math.random, eye = 0) {
  const zone = inZone(pitch.cx, pitch.cy), read = rnd() < 0.72 + skill * 0.2 + 0.06 * eye
  const swing = zone ? (read || strikes === 2) : (!read && locOf(pitch.cx, pitch.cy) < 1.4)
  if (!swing) return null
  const pt = PITCH[pitch.type] || PITCH.fb
  if (pitch.type !== 'fb' && rnd() < (0.3 - skill * 0.2) * (pt.rd >= 1.3 ? 1.2 : 1) * (1 - 0.25 * eye)) return -0.2 - rnd() * 0.1 // fooled by the slow one: way early
  return gauss(rnd) * (0.075 - skill * 0.035) * (1 + Math.max(0, pitch.v - 12) * 0.05) * pt.rd
}
// "one more inning" after a loss or draw: the match goes on for one inning
export function extend(m) {
  m.over = false; m.result = ''; m.mercy = false; m.last = m.inning + 1; m.inning++; m.half = 0; m.outs = 0; m.halfK = 0; m.halfOuts = 0; m.balls = 0; m.strikes = 0
  m.bases = [null, m.sides[0].lineup[(m.at[0] + 8) % 9], null]; m.line[0][m.inning - 1] = 0; useZone(batterOf(m))
}
