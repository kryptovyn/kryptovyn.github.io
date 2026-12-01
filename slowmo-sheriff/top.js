// Slowmo Sheriff, top-down patrol prototype (one stage).
// Drag to walk (floating stick), lift the finger to stand still: the sheriff then fires at the nearest robot in sight.
// Robots patrol with vision cones; stand in a cone too long and they turn red and shoot back.
// Every shot goes slow-motion right before it lands. Logic is 2D on the ground plane (x, z); the look is 3D.
import * as THREE from './vendor/three.module.min.js'

const Q = new URLSearchParams(location.search)
const LANG = (Q.get('lang') || navigator.language || 'en').startsWith('ko') ? 'ko' : 'en'
const TEXT = {
  ko: { tap: '탭해서 시작', hint: '끌어서 이동 · 손 떼면 자동 사격', left: '남은 적', win: '클리어!', lose: '쓰러짐', retry: '다시 하기', time: (s) => `${s}초 클리어`, almost: (n) => `적 ${n} 남음` },
  en: { tap: 'Tap to start', hint: 'Drag to move, let go to shoot', left: 'Enemies', win: 'Clear!', lose: 'Down!', retry: 'Retry', time: (s) => `Cleared in ${s}s`, almost: (n) => `${n} left` },
}[LANG]
const $ = (id) => document.getElementById(id)

// ---------- renderer / scene ----------
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
const scene = new THREE.Scene()
scene.background = new THREE.Color(0xdce9f5)
scene.fog = new THREE.Fog(0xdce9f5, 60, 120)
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 300)
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x8aa0bb, 1.7))
const sun = new THREE.DirectionalLight(0xfff4e0, 2.0)
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 })
scene.add(sun, sun.target)

const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const matCache = new Map()
const toon = (c, extra = {}) => { const k = c + JSON.stringify(extra); if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...extra })); return matCache.get(k) }
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1d2538, side: THREE.BackSide })
function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene, extra) {
  const m = new THREE.Mesh(geo, toon(color, extra)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m
}
function outline(m, s = 1.07) { const o = new THREE.Mesh(m.geometry, outlineMat); o.scale.setScalar(s); m.add(o); return m }
const SPH = new THREE.SphereGeometry(1, 24, 16), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 16)

// ---------- map: rect = [x0, z0, x1, z1] (z grows toward the bottom of the screen) ----------
const WALLS = [
  [-13, -19, -12, 19], [12, -19, 13, 19], [-13, -19, 13, -18], [-13, 18, 13, 19],
  [-12, 8, -4, 9], [0, 8, 12, 9],            // wall with a gap at x -4..0
  [-6, 0, -5, 8],
  [-12, -6, -2, -5], [2, -6, 12, -5],        // wall with a gap at x -2..2
  [4, -14, 5, -6],
]
const CRATES = [[3, 3, 5, 5], [-9, 2, -7, 4], [6, -3, 8, -1], [-8, -13, -6, -11], [7, -13, 9, -11], [-11, 12, -9, 14], [8, 14, 10, 16]]
const RECTS = [...WALLS, ...CRATES]
mesh(new THREE.BoxGeometry(80, 1, 80), 0xf4f8ff, 0, -0.5, 0)
for (const [x0, z0, x1, z1] of WALLS) {
  mesh(BOX, 0x7d8aa3, (x0 + x1) / 2, 1.1, (z0 + z1) / 2).scale.set(x1 - x0, 2.2, z1 - z0)
  mesh(BOX, 0xffffff, (x0 + x1) / 2, 2.3, (z0 + z1) / 2).scale.set(x1 - x0 + 0.15, 0.25, z1 - z0 + 0.15)
}
for (const [x0, z0, x1, z1] of CRATES) {
  const c = outline(mesh(BOX, 0xb07a45, (x0 + x1) / 2, 0.9, (z0 + z1) / 2), 1.03); c.scale.set(x1 - x0, 1.8, z1 - z0)
  mesh(BOX, 0xffffff, (x0 + x1) / 2, 1.85, (z0 + z1) / 2).scale.set(x1 - x0 + 0.1, 0.15, z1 - z0 + 0.1)
}
for (let i = 0; i < 26; i++) {   // pine trees outside the walls
  const a = (i / 26) * Math.PI * 2, x = Math.cos(a) * 22 + Math.sin(i * 3.3) * 3, z = Math.sin(a) * 27
  mesh(CYL, 0x7a5232, x, 0.6, z).scale.set(0.3, 1.2, 0.3)
  mesh(new THREE.ConeGeometry(1.6, 3.6, 7), 0x3f7a5a, x, 2.9, z)
  mesh(new THREE.ConeGeometry(1, 1.4, 7), 0xffffff, x, 4.4, z)
}

// ---------- 2D helpers ----------
function rayRect(ox, oz, dx, dz, [x0, z0, x1, z1]) {
  let tmin = -Infinity, tmax = Infinity
  for (const [o, d, a, b] of [[ox, dx, x0, x1], [oz, dz, z0, z1]]) {
    if (Math.abs(d) < 1e-9) { if (o < a || o > b) return Infinity; continue }
    let t1 = (a - o) / d, t2 = (b - o) / d; if (t1 > t2) [t1, t2] = [t2, t1]
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2)
  }
  return tmin <= tmax && tmin > 1e-6 ? tmin : Infinity
}
const wallT = (ox, oz, dx, dz) => { let t = Infinity; for (const r of RECTS) t = Math.min(t, rayRect(ox, oz, dx, dz, r)); return t }
function sees(ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz); return wallT(ax, az, dx / l, dz / l) > l }
function pushOut(p, r) {
  for (const [x0, z0, x1, z1] of RECTS) {
    const cx = Math.max(x0, Math.min(p.x, x1)), cz = Math.max(z0, Math.min(p.z, z1)), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz)
    if (d < r && d > 1e-6) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r }
  }
}
const angTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

// ---------- sheriff ----------
const P = { x: -9, z: 16, a: -Math.PI / 2, hp: 3, r: 0.55, cool: 0, hurt: 0 }
const sheriff = new THREE.Group(); scene.add(sheriff)
const body = outline(mesh(SPH, 0xfff1d6, 0, 0.75, 0, sheriff)); body.scale.set(0.75, 0.7, 0.75)
for (const s of [-1, 1]) { const e = mesh(SPH, 0x1d2538, 0.55, 0.95, s * 0.26, sheriff); e.scale.setScalar(0.11) }
const scarf = mesh(new THREE.TorusGeometry(0.5, 0.13, 8, 20), 0xe2453c, 0, 0.35, 0, sheriff); scarf.rotation.x = Math.PI / 2
outline(mesh(CYL, 0x8a5a2b, 0, 1.45, 0, sheriff)).scale.set(1.05, 0.09, 1.05)
outline(mesh(CYL, 0x8a5a2b, 0, 1.75, 0, sheriff)).scale.set(0.5, 0.55, 0.5)
const gun = new THREE.Group(); gun.position.set(0.45, 0.7, 0.45); sheriff.add(gun)
mesh(BOX, 0x39414f, 0.45, 0, 0, gun).scale.set(0.8, 0.18, 0.18)
const flash = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffe066 })); flash.position.set(0.95, 0, 0); flash.scale.setScalar(0.3); flash.visible = false; gun.add(flash)

// ---------- robots ----------
const ROUTES = [
  [[2, 14], [10, 12]], [[-10.3, 6], [-10.3, -2]], [[-3, 6.5], [10, 6.5]], [[10, 1], [10, -3.5], [1, -3.5]],
  [[-10, -9], [-3, -9], [-3, -15], [-10, -15]], [[6.3, -8], [10.5, -8], [10.5, -16], [6.3, -16]],
]
const VIEW = { range: 6.5, half: 0.56, rays: 22 }
const coneMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide })
const CONE_COL = { patrol: 0xffc400, sus: 0xff7a00, alert: 0xff2030 }
function makeCone() {
  const g = new THREE.BufferGeometry(), pos = new Float32Array((VIEW.rays + 2) * 3), idx = []
  for (let i = 1; i <= VIEW.rays; i++) idx.push(0, i, i + 1)
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx)
  const m = new THREE.Mesh(g, coneMat(CONE_COL.patrol)); m.frustumCulled = false; m.renderOrder = 1; scene.add(m); return m
}
const robots = ROUTES.map((route) => {
  const g = new THREE.Group(); scene.add(g)
  outline(mesh(SPH, 0xb9c6d9, 0, 0.75, 0, g)).scale.setScalar(0.7)
  const visor = mesh(SPH, 0xff4d5e, 0.45, 0.85, 0, g, { emissive: 0x991122 }); visor.scale.set(0.3, 0.17, 0.42)
  mesh(CYL, 0x3b4658, 0, 1.6, 0, g).scale.set(0.05, 0.35, 0.05)
  mesh(SPH, 0xffd24a, 0, 1.85, 0, g, { emissive: 0x996600 }).scale.setScalar(0.13)
  const mark = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.7, 4), new THREE.MeshBasicMaterial({ color: 0xff3040 })); mark.position.y = 2.6; mark.rotation.x = Math.PI; mark.visible = false; g.add(mark)
  const [x, z] = route[0]
  return { kind: 'robot', x, z, a: 0, r: 0.75, g, mark, route, wp: 1, alive: true, state: 'patrol', sus: 0, lost: 0, shootT: 1, cone: makeCone(), seenX: 0, seenZ: 0 }
})
// the giant machine: stands still in the north room and sweeps a long searchlight
const machine = { kind: 'machine', x: 0, z: -14.5, a: Math.PI / 2, r: 1.7, hp: 3, alive: true, state: 'patrol', sus: 0, lost: 0, shootT: 1, cone: makeCone(), g: new THREE.Group(), mark: null }
scene.add(machine.g); machine.g.position.set(machine.x, 0, machine.z)
for (const s of [-1, 1]) outline(mesh(BOX, 0x56607a, 0, 0.9, s * 1.1, machine.g), 1.04).scale.set(1.2, 1.8, 0.6)
outline(mesh(BOX, 0x56607a, 0, 2.7, 0, machine.g), 1.03).scale.set(2.6, 2.0, 3.0)
mesh(BOX, 0xffb020, 0, 3.75, 0, machine.g).scale.set(2.7, 0.2, 3.1)
const coreMesh = mesh(SPH, 0x6ff3ff, 1.35, 2.8, 0, machine.g, { emissive: 0x1aa5c0 }); coreMesh.scale.setScalar(0.6)
machine.mark = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1, 4), new THREE.MeshBasicMaterial({ color: 0xff3040 })); machine.mark.position.y = 4.8; machine.mark.rotation.x = Math.PI; machine.mark.visible = false; machine.g.add(machine.mark)
// red barrels next to patrol paths
const barrels = [[-1, 5], [9.5, -6.8 + 3], [-4.5, -13]].map(([x, z]) => {
  const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g)
  outline(mesh(CYL, 0xd8342c, 0, 0.7, 0, g)).scale.set(0.5, 1.4, 0.5)
  mesh(BOX, 0xffd24a, 0, 0.7, 0.5, g).scale.set(0.4, 0.3, 0.05)
  return { kind: 'barrel', x, z, r: 0.55, g, alive: true }
})
const enemies = () => [...robots, machine].filter((e) => e.alive)

// ---------- effects ----------
const chunks = []
function burst(x, y, z, colors, n, power, dx = 0, dz = 0, size = 0.3) {
  for (let i = 0; i < n; i++) {
    if (chunks.length > 260) scene.remove(chunks.shift().m)
    const s = size * (0.6 + Math.random() * 0.9), m = mesh(BOX, colors[i % colors.length], x, y, z)
    m.scale.setScalar(s); m.rotation.set(Math.random() * 6, Math.random() * 6, 0)
    const a = Math.random() * Math.PI * 2, sp = power * (0.3 + Math.random() * 0.7)
    chunks.push({ m, s, life: 6, vx: Math.cos(a) * sp + dx * power, vy: power * (0.5 + Math.random() * 0.6), vz: Math.sin(a) * sp + dz * power, rx: (Math.random() - 0.5) * 12 })
  }
}
function stepChunks(dt) {
  for (let i = chunks.length - 1; i >= 0; i--) {
    const c = chunks[i], p = c.m.position
    c.vy -= 22 * dt; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt; c.m.rotation.x += c.rx * dt
    if (p.y < c.s / 2 && c.vy < 0) { p.y = c.s / 2; c.vy *= -0.3; c.vx *= 0.5; c.vz *= 0.5; c.rx *= 0.5 }
    if ((c.life -= dt) < 1) c.m.scale.setScalar(Math.max(0.001, c.s * c.life))
    if (c.life <= 0) { scene.remove(c.m); chunks.splice(i, 1) }
  }
}
const booms = []
function boom(x, z, r, color = 0xffa020) { const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 })); m.position.set(x, 1, z); scene.add(m); booms.push({ m, t: 0, r }) }
function stepBooms(dt) {
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i], k = Math.min(1, (b.t += dt) / 0.35); b.m.scale.setScalar(b.r * (0.3 + 0.9 * Math.sqrt(k))); b.m.material.opacity = 0.8 * (1 - k)
    if (k >= 1) { scene.remove(b.m); booms.splice(i, 1) }
  }
}

// ---------- sound ----------
let ac = null, muted = Q.has('mute')
function sfx(kind) {
  if (muted) return
  try { ac = ac || new AudioContext() } catch { return }
  const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination)
  const noise = (dur, f) => { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ac.createBufferSource(); s.buffer = b; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; s.connect(fl).connect(g); s.start(t) }
  const tone = (f0, f1, dur, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); o.start(t); o.stop(t + dur) }
  if (kind === 'shot') { g.gain.setValueAtTime(0.45, t); noise(0.22, 2500); tone(160, 40, 0.16, 'triangle') }
  if (kind === 'zap') { g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); tone(900, 300, 0.2, 'square') }
  if (kind === 'break') { g.gain.setValueAtTime(0.4, t); noise(0.35, 1800); tone(300, 60, 0.3, 'square') }
  if (kind === 'boom') { g.gain.setValueAtTime(0.7, t); noise(0.9, 700); tone(90, 30, 0.6, 'sawtooth') }
  if (kind === 'slow') { g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); tone(420, 70, 0.7) }
  if (kind === 'alert') { g.gain.setValueAtTime(0.15, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); tone(700, 1400, 0.3, 'square') }
  if (kind === 'hurt') { g.gain.setValueAtTime(0.4, t); noise(0.3, 900); tone(200, 80, 0.3, 'sawtooth') }
}

// ---------- state ----------
const G = { state: 'title', ts: 1, slowHold: 0, shake: 0, focus: new THREE.Vector3(), t: 0, bullets: [], shotTarget: null }
const stick = { on: false, ox: 0, oy: 0, dx: 0, dy: 0 }

function fireAt(e) {
  const dx = e.x - P.x, dz = e.z - P.z, l = Math.hypot(dx, dz)
  P.a = Math.atan2(dz, dx); P.cool = 0.55
  G.bullets.push({ mine: true, x: P.x + (dx / l) * 0.9, z: P.z + (dz / l) * 0.9, dx: dx / l, dz: dz / l, sp: 30, target: e, m: makeBullet(0xffe066) })
  flash.visible = true; G.flashT = 0.07; G.shake = Math.max(G.shake, 0.15); sfx('shot')
}
function makeBullet(c) { const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: c })); m.scale.set(0.16, 0.16, 0.16); scene.add(m); return m }
function hitEvent(final) { G.slowHold = final ? 1.6 : 0.5; if (G.ts > 0.5) sfx('slow') }
function kill(e, dx, dz) {
  if (!e.alive) return
  if (e.kind === 'machine') {
    e.hp--; boom(e.x + 1.3, e.z, 1.4, 0x9ff6ff); sfx('break'); G.shake = 0.4; e.state = 'alert'; e.sus = 1
    coreMesh.material = toon(e.hp === 2 ? 0xffd24a : 0xff6a3d, { emissive: 0xb03a10 })
    if (e.hp > 0) return
    e.alive = false; scene.remove(e.g); scene.remove(e.cone)
    burst(e.x, 2, e.z, [0x56607a, 0x39414f, 0xffb020, 0x6ff3ff], 60, 9, dx, dz, 0.5); boom(e.x, e.z, 5); sfx('boom'); G.shake = 1
  } else if (e.kind === 'barrel') {
    e.alive = false; scene.remove(e.g); boom(e.x, e.z, 3.6); sfx('boom'); G.shake = 0.7
    burst(e.x, 0.8, e.z, [0xd8342c, 0x5a1712, 0xffd24a], 24, 9)
    for (const o of [...enemies(), ...barrels.filter((b) => b.alive)]) if (Math.hypot(o.x - e.x, o.z - e.z) < 3.4) kill(o, Math.sign(o.x - e.x), Math.sign(o.z - e.z))
  } else {
    e.alive = false; scene.remove(e.g); scene.remove(e.cone)
    burst(e.x, 0.8, e.z, [0xb9c6d9, 0x8b98ad, 0x3b4658, 0xff4d5e], 22, 7, dx, dz)
    burst(e.x, 1.9, e.z, [0xffd24a], 1, 12, 0, 0, 0.26)
    sfx('break'); G.shake = Math.max(G.shake, 0.3)
  }
}
// pick what to shoot: a barrel with a robot in its blast first, otherwise the nearest robot in sight
function pickTarget() {
  let best = null, bd = 9.5
  for (const b of barrels) if (b.alive && enemies().some((e) => Math.hypot(e.x - b.x, e.z - b.z) < 3.2)) { const d = Math.hypot(b.x - P.x, b.z - P.z); if (d < bd && sees(P.x, P.z, b.x, b.z)) { best = b; bd = d } }
  if (best) return best
  for (const e of enemies()) { const d = Math.hypot(e.x - P.x, e.z - P.z); if (d < bd && sees(P.x, P.z, e.x, e.z)) { best = e; bd = d } }
  return best
}

function stepBullets(dt) {
  for (let i = G.bullets.length - 1; i >= 0; i--) {
    const b = G.bullets[i], step = b.sp * dt
    const wt = wallT(b.x, b.z, b.dx, b.dz)
    let done = false
    if (b.mine) {
      for (const e of [...enemies(), ...barrels.filter((x) => x.alive)]) {
        const fx = b.x - e.x, fz = b.z - e.z, bb = fx * b.dx + fz * b.dz, c = fx * fx + fz * fz - e.r * e.r, disc = bb * bb - c
        if (disc >= 0) { const t = -bb - Math.sqrt(disc); if (t >= 0 && t <= step && t < wt) { kill(e, b.dx, b.dz); hitEvent(enemies().length === 0); done = true; break } }
      }
    } else if (Math.hypot(b.x - P.x, b.z - P.z) < P.r + 0.15) {
      done = true; P.hp--; P.hurt = 0.5; G.shake = 0.5; sfx('hurt'); renderHearts()
    }
    if (!done && wt <= step) { done = true; burst(b.x + b.dx * wt, 0.8, b.z + b.dz * wt, [b.mine ? 0xfff2b0 : 0xff8090], 3, 3, 0, 0, 0.1) }
    if (done || (b.life = (b.life || 0) + dt) > 3) { scene.remove(b.m); G.bullets.splice(i, 1); continue }
    b.x += b.dx * step; b.z += b.dz * step; b.m.position.set(b.x, 0.85, b.z)
  }
}

function updateCone(e) {
  const pos = e.cone.geometry.attributes.position.array, ex = e.x, ez = e.z, range = e.kind === 'machine' ? 9 : VIEW.range
  pos.set([ex, 0.06, ez], 0)
  for (let i = 0; i <= VIEW.rays; i++) {
    const a = e.a - VIEW.half + (2 * VIEW.half * i) / VIEW.rays, dx = Math.cos(a), dz = Math.sin(a)
    const t = Math.min(range, wallT(ex, ez, dx, dz))
    pos.set([ex + dx * t, 0.06, ez + dz * t], (i + 1) * 3)
  }
  e.cone.geometry.attributes.position.needsUpdate = true
  e.cone.material = coneMats[e.state === 'alert' ? 'alert' : e.sus > 0.05 ? 'sus' : 'patrol']
}
const coneMats = { patrol: coneMat(CONE_COL.patrol), sus: coneMat(CONE_COL.sus), alert: coneMat(CONE_COL.alert) }
function inView(e) {
  const dx = P.x - e.x, dz = P.z - e.z, d = Math.hypot(dx, dz), range = e.kind === 'machine' ? 9 : VIEW.range
  return d < range && Math.abs(angTo(e.a, Math.atan2(dz, dx))) < VIEW.half && sees(e.x, e.z, P.x, P.z)
}
function stepEnemies(dt) {
  for (const e of enemies()) {
    const see = inView(e)
    if (e.state === 'patrol') {
      e.sus = see ? e.sus + dt * (stick.on ? 2.2 : 1.6) : Math.max(0, e.sus - dt * 0.8)
      if (e.sus >= 1) { e.state = 'alert'; e.lost = 0; e.shootT = 0.5; sfx('alert') }
      if (e.kind === 'robot' && !see) {   // walk the route
        const [tx, tz] = e.route[e.wp], dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz)
        if (d < 0.1) e.wp = (e.wp + 1) % e.route.length
        else { const want = Math.atan2(dz, dx); e.a += angTo(e.a, want) * Math.min(1, dt * 5); if (Math.abs(angTo(e.a, want)) < 0.3) { e.x += (dx / d) * Math.min(d, 1.9 * dt); e.z += (dz / d) * Math.min(d, 1.9 * dt) } }
      } else if (e.kind === 'machine') e.a = Math.PI / 2 + Math.sin(G.t * 0.7) * 1.1
      else e.a += angTo(e.a, Math.atan2(P.z - e.z, P.x - e.x)) * Math.min(1, dt * 2 * e.sus)
    } else {   // alert: face the sheriff and shoot while he is in sight
      const want = Math.atan2(P.z - e.z, P.x - e.x)
      const los = sees(e.x, e.z, P.x, P.z) && Math.hypot(P.x - e.x, P.z - e.z) < 13
      if (los) { e.a += angTo(e.a, want) * Math.min(1, dt * 6); e.lost = 0 } else e.lost += dt
      if (los && (e.shootT -= dt) <= 0) {
        e.shootT = e.kind === 'machine' ? 0.45 : 0.95
        const s = e.kind === 'machine' ? 0.25 : 0
        for (const off of e.kind === 'machine' ? [-s, 0, s] : [0]) {
          const a = e.a + off, dx = Math.cos(a), dz = Math.sin(a)
          G.bullets.push({ mine: false, x: e.x + dx * (e.r + 0.3), z: e.z + dz * (e.r + 0.3), dx, dz, sp: 9, m: makeBullet(0xff3040) })
        }
        sfx('zap')
      }
      if (e.lost > 2.5) { e.state = 'patrol'; e.sus = 0 }
    }
    e.g.position.set(e.x, 0, e.z); e.g.rotation.y = -e.a
    e.mark.visible = e.state === 'alert'
    updateCone(e)
  }
}

// ---------- camera ----------
let dist = 30
function resize() {
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
  const tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  dist = Math.max(8.5 / (tf * camera.aspect), 11 / tf)
}
addEventListener('resize', resize); resize()
const camAt = new THREE.Vector3(P.x, 0, P.z)
function stepCamera(rdt) {
  const w = THREE.MathUtils.clamp((1 - G.ts) / 0.85, 0, 1), k = Math.min(1, rdt * 5)
  camAt.x += (THREE.MathUtils.lerp(P.x, G.focus.x, w) - camAt.x) * k
  camAt.z += (THREE.MathUtils.lerp(P.z, G.focus.z, w) - camAt.z) * k
  const d = THREE.MathUtils.lerp(dist, Math.min(dist, 20), w), s = G.shake * 0.4
  G.shake = Math.max(0, G.shake - rdt * 2.5)
  camera.position.set(camAt.x + (Math.random() - 0.5) * s, d * 0.77, camAt.z + d * 0.64 + (Math.random() - 0.5) * s)
  camera.lookAt(camAt.x, 0, camAt.z)
  sun.position.set(camAt.x - 10, 30, camAt.z + 12); sun.target.position.set(camAt.x, 0, camAt.z)
}

// ---------- input: floating stick ----------
canvas.addEventListener('pointerdown', (e) => {
  if (G.state !== 'play') return
  Object.assign(stick, { on: true, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 })
  Object.assign($('stick').style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' })
})
addEventListener('pointermove', (e) => {
  if (!stick.on) return
  let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy); if (l > 45) { dx *= 45 / l; dy *= 45 / l }
  stick.dx = dx; stick.dy = dy; $('knob').style.transform = `translate(${dx}px,${dy}px)`
})
const release = () => { stick.on = false; stick.dx = stick.dy = 0; $('stick').style.display = 'none'; $('knob').style.transform = '' }
addEventListener('pointerup', release); addEventListener('pointercancel', release)

// ---------- HUD / flow ----------
function renderHearts() { $('hearts').innerHTML = [0, 1, 2].map((i) => `<span class="${i < P.hp ? '' : 'off'}">♥</span>`).join('') }
$('tapText').textContent = TEXT.tap; $('leftLabel').textContent = TEXT.left; $('hint').textContent = TEXT.hint; $('resBtn').textContent = TEXT.retry
$('title').addEventListener('pointerdown', () => { $('title').classList.add('hide'); G.state = 'play'; G.t0 = performance.now(); if (!muted) try { ac = ac || new AudioContext() } catch {} })
$('retryBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); location.reload() })
$('resBtn').addEventListener('click', () => location.reload())
$('muteBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); muted = !muted; $('muteBtn').classList.toggle('off', muted) })
$('muteBtn').classList.toggle('off', muted)
renderHearts()
function finish(win) {
  G.state = 'done'
  $('resTitle').textContent = win ? TEXT.win : TEXT.lose
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${win && i < P.hp ? '' : 'dim'}">★</span>`).join('')
  $('resSub').textContent = win ? TEXT.time(Math.round((performance.now() - G.t0) / 1000)) : TEXT.almost(enemies().length)
  $('result').classList.remove('hide')
}

// ---------- loop ----------
let last = performance.now(), frames = 0, slowFrames = 0, endT = 0
function loop(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; frames++
  // slow motion: one of my bullets is about to land, or a hit just happened
  let near = null
  for (const b of G.bullets) if (b.mine && b.target?.alive && Math.hypot(b.target.x - b.x, b.target.z - b.z) < 4) near = b
  if (near) G.focus.set(near.x, 0, near.z)
  G.slowHold = Math.max(0, G.slowHold - rdt)
  const target = near || G.slowHold > 0 ? 0.1 : 1
  G.ts += (target - G.ts) * Math.min(1, rdt * (target < G.ts ? 14 : 5))
  if (G.ts < 0.5) slowFrames++
  const dt = rdt * G.ts; G.t += dt
  $('vignette').style.opacity = ((1 - G.ts) * 1.1).toFixed(2)

  if (G.state === 'play') {
    // move with the stick (screen right = +x, screen down = +z); stand still = shoot
    const m = Math.hypot(stick.dx, stick.dy)
    if (stick.on && m > 8) {
      const sp = 5.2 * Math.min(1, m / 40) * dt
      P.x += (stick.dx / m) * sp; P.z += (stick.dy / m) * sp; P.a = Math.atan2(stick.dy, stick.dx); pushOut(P, P.r)
    } else if ((P.cool -= dt) <= 0) { const t = pickTarget(); if (t) fireAt(t) }
    stepEnemies(dt)
  }
  stepBullets(dt); stepChunks(dt); stepBooms(dt)
  if (G.flashT > 0 && (G.flashT -= rdt) <= 0) flash.visible = false
  P.hurt = Math.max(0, P.hurt - rdt); $('hit').style.opacity = P.hurt > 0 ? 1 : 0
  sheriff.position.set(P.x, Math.abs(Math.sin(G.t * 10)) * (stick.on ? 0.12 : 0.02), P.z); sheriff.rotation.y = -P.a
  for (const b of barrels) if (!b.alive) scene.remove(b.g)
  stepCamera(rdt)
  renderer.render(scene, camera)

  if (G.state === 'play') {
    $('leftNum').textContent = enemies().length
    if (P.hp <= 0) finish(false)
    else if (enemies().length === 0 && G.slowHold <= 0) { if ((endT += rdt) > 0.8) finish(true) }
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)

// test hooks (tools/check_top.mjs)
window.__sg = {
  start: () => $('title').dispatchEvent(new Event('pointerdown')),
  teleport: (x, z) => { P.x = x; P.z = z },
  info: () => ({ state: G.state, hp: P.hp, left: enemies().length, alert: enemies().filter((e) => e.state === 'alert').length, ts: +G.ts.toFixed(2), frames, slowFrames, x: +P.x.toFixed(1), z: +P.z.toFixed(1) }),
  god: () => { P.hp = 99 },
}
