// Slowmo Sheriff (prototype, one stage). Drag to aim, release to fire; the bullet ricochets off rock and metal,
// time slows right before it hits something, and whatever it hits breaks into flying chunks.
// The play happens on the z=0 plane: every collision is 2D (rects + circles), the look is 3D.
import * as THREE from './vendor/three.module.min.js'

const Q = new URLSearchParams(location.search)
const LANG = (Q.get('lang') || navigator.language || 'en').startsWith('ko') ? 'ko' : 'en'
const TEXT = {
  ko: { tap: '탭해서 시작', hint: '끌어서 조준 · 놓으면 탕!', left: '남은 적', win: '클리어!', lose: '총알 없음', retry: '다시 하기', shots: (n) => `${n}발 클리어`, almost: (n) => `적 ${n} 남음` },
  en: { tap: 'Tap to start', hint: 'Drag to aim, release to fire!', left: 'Enemies', win: 'Clear!', lose: 'Out of bullets', retry: 'Retry', shots: (n) => `Cleared in ${n} shots`, almost: (n) => `${n} left` },
}[LANG]
const $ = (id) => document.getElementById(id)

// ---------- renderer / scene ----------
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
scene.fog = new THREE.Fog(0xcfe2f3, 45, 140)
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 400)
scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x8aa0bb, 1.6))
const sun = new THREE.DirectionalLight(0xfff4e0, 2.2)
sun.position.set(-12, 30, 22); sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 28, bottom: -4, near: 1, far: 80 })
scene.add(sun)

const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const matCache = new Map()
const toon = (c, extra = {}) => { const k = c + JSON.stringify(extra); if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...extra })); return matCache.get(k) }
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1d2538, side: THREE.BackSide })
function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene, extra) {
  const m = new THREE.Mesh(geo, typeof color === 'object' ? color : toon(color, extra))
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m
}
function outline(m, s = 1.07) { const o = new THREE.Mesh(m.geometry, outlineMat); o.scale.setScalar(s); m.add(o); return m }

// ---------- stage (world units; play plane z = 0) ----------
// rect = [x0, y0, x1, y1]; kind decides the look. Bullets bounce off every rect.
const STAGE = {
  rects: [
    { r: [-30, -6, 30, 0], kind: 'snow' },
    { r: [-9.5, 0, -8, 24], kind: 'rock' }, { r: [8, 0, 9.5, 24], kind: 'rock' }, { r: [-9.5, 23, 9.5, 24.5], kind: 'ice' },
    { r: [-8, 0, -4.5, 3], kind: 'rock' },   // sheriff's ledge
    { r: [-1, 0, 0.5, 6], kind: 'rock' },    // pillar
    { r: [5, 10, 8, 11], kind: 'rock' },     // right ledge (starts at 5 so its robot is in plain sight)
    { r: [4, 15, 8, 16], kind: 'rock' },     // machine ledge
  ],
  robots: [[-0.25, 6.9], [6.6, 11.9], [2.5, 0.9], [6.3, 0.9]],
  barrel: [4.5, 0.75],
  rope: { x: 2.5, top: 23, bottom: 16.6 }, boulder: [2.5, 15.5, 1.0],
  machine: { core: [4.3, 19.2, 0.75], hp: 2, rects: [[5.2, 16, 6.8, 17.5], [4.6, 17.5, 8, 21]] },
  player: [-6.2, 3], ammo: 6, stars: [4, 5, 6],
}

const world = new THREE.Group(); scene.add(world)
function rockBlock([x0, y0, x1, y1], kind) {
  const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2
  const col = kind === 'snow' ? 0xf4f8ff : kind === 'ice' ? 0x9fc3e0 : 0x7d8aa3
  const depth = kind === 'snow' ? 30 : 4
  mesh(new THREE.BoxGeometry(w, h, depth), col, cx, cy, kind === 'snow' ? -10 : 0, world)
  if (kind === 'rock' && w < 10) mesh(new THREE.BoxGeometry(w + 0.2, 0.35, depth + 0.2), 0xffffff, cx, y1 + 0.12, 0, world)
  if (kind === 'ice') for (let x = -8.5; x < 8.5; x += 1.3) {
    const c = mesh(new THREE.ConeGeometry(0.28, 0.6 + Math.abs(Math.sin(x * 3.1)) * 0.9, 5), 0xd7ecff, x, y0 - 0.4, 1.4, world); c.rotation.x = Math.PI
  }
}
for (const s of STAGE.rects) rockBlock(s.r, s.kind)

// snowy mountains far behind (the shot the user liked: a snowy rock range, a gunslinger, a giant machine)
for (let i = 0; i < 9; i++) {
  const x = -70 + i * 18 + Math.sin(i * 7.3) * 6, h = 28 + Math.abs(Math.sin(i * 2.7)) * 26, r = h * 0.62, z = -55 - (i % 3) * 14
  mesh(new THREE.ConeGeometry(r, h, 6), 0x8c9cb8, x, h / 2 - 4, z, world).castShadow = false
  mesh(new THREE.ConeGeometry(r * 0.38, h * 0.38, 6), 0xffffff, x, h - 4 - h * 0.19 + 0.2, z + 0.3, world).castShadow = false
}
for (let i = 0; i < 14; i++) {   // pine trees on the snow in front
  const x = -26 + i * 4 + Math.sin(i * 5.1) * 1.3; if (Math.abs(x) < 10) continue
  const z = -4 - (i % 3) * 3
  mesh(new THREE.CylinderGeometry(0.25, 0.3, 1.2, 6), 0x7a5232, x, 0.6, z, world)
  mesh(new THREE.ConeGeometry(1.4, 3.2, 7), 0x3f7a5a, x, 2.7, z, world)
  mesh(new THREE.ConeGeometry(0.9, 1.3, 7), 0xffffff, x, 4.1, z, world)
}
// falling snow
const SNOW = 500, snowGeo = new THREE.BufferGeometry(), snowPos = new Float32Array(SNOW * 3)
for (let i = 0; i < SNOW; i++) snowPos.set([(Math.random() - 0.5) * 70, Math.random() * 45, -25 + Math.random() * 40], i * 3)
snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3))
scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.9 })))

// ---------- characters ----------
const SPH = new THREE.SphereGeometry(1, 24, 16), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 16)
function eye(parent, x, y, z, s) {
  const e = mesh(SPH, 0x1d2538, x, y, z, parent); e.scale.setScalar(s)
  mesh(SPH, 0xffffff, 0.35, 0.35, 0.75, e).scale.setScalar(0.32); return e
}
// the sheriff: a round mochi with a cowboy hat, red scarf and a big revolver
const P = { x: STAGE.player[0], y: STAGE.player[1] }
const sheriff = new THREE.Group(); sheriff.position.set(P.x, P.y, 0.6); scene.add(sheriff)
const body = outline(mesh(SPH, 0xfff1d6, 0, 0.95, 0, sheriff)); body.scale.set(0.95, 0.9, 0.95)
eye(sheriff, 0.38, 1.12, 0.72, 0.13); eye(sheriff, 0.05, 1.12, 0.86, 0.13)
for (const [x, z] of [[0.62, 0.55], [-0.2, 0.85]]) { const c = mesh(SPH, 0xffa3b1, x, 0.85, z, sheriff); c.scale.set(0.14, 0.08, 0.05) }
const scarf = mesh(new THREE.TorusGeometry(0.62, 0.16, 8, 20), 0xe2453c, 0, 0.42, 0, sheriff); scarf.rotation.x = Math.PI / 2
const hat = new THREE.Group(); hat.position.set(0, 1.75, 0); hat.rotation.z = -0.12; sheriff.add(hat)
outline(mesh(CYL, 0x8a5a2b, 0, 0, 0, hat)).scale.set(1.25, 0.1, 1.25)
outline(mesh(CYL, 0x8a5a2b, 0, 0.35, 0, hat)).scale.set(0.6, 0.65, 0.6)
mesh(CYL, 0x3d2a17, 0, 0.12, 0, hat).scale.set(0.62, 0.14, 0.62)
const arm = new THREE.Group(); arm.position.set(0.55, 0.8, 0.55); sheriff.add(arm)   // pivot at the shoulder
mesh(SPH, 0xfff1d6, 0.3, 0, 0, arm).scale.setScalar(0.24)
mesh(BOX, 0x39414f, 0.85, 0.04, 0, arm).scale.set(0.9, 0.2, 0.2)
mesh(CYL, 0x5b6475, 0.55, 0.02, 0, arm).scale.set(0.2, 0.26, 0.2)
mesh(BOX, 0x8a5a2b, 0.42, -0.2, 0, arm).scale.set(0.18, 0.36, 0.18)
const flash = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true })); flash.position.set(1.42, 0.04, 0); flash.visible = false; arm.add(flash)
const muzzle = () => { const a = arm.rotation.z; const sx = P.x + 0.55, sy = P.y + 0.8; return [sx + Math.cos(a) * 1.4, sy + Math.sin(a) * 1.4] }

// round robots with a red visor
const robots = STAGE.robots.map(([x, y]) => {
  const g = new THREE.Group(); g.position.set(x, y, 0); scene.add(g)
  outline(mesh(SPH, 0xb9c6d9, 0, 0, 0, g)).scale.setScalar(0.85)
  const visor = mesh(SPH, 0xff4d5e, -0.38, 0.12, 0.55, g, { emissive: 0x991122 }); visor.scale.set(0.42, 0.22, 0.25)
  mesh(CYL, 0x3b4658, 0, 0.95, 0, g).scale.set(0.05, 0.4, 0.05)
  const tip = mesh(SPH, 0xffd24a, 0, 1.2, 0, g, { emissive: 0x996600 }); tip.scale.setScalar(0.15)
  for (const s of [-1, 1]) mesh(BOX, 0x3b4658, s * 0.35, -0.8, 0, g).scale.set(0.25, 0.3, 0.35)
  return { x, y, r: 0.85, g, visor, alive: true, phase: Math.random() * 6 }
})
// red barrel
const barrel = { x: STAGE.barrel[0], y: STAGE.barrel[1], r: 0.72, alive: true, g: new THREE.Group() }
barrel.g.position.set(barrel.x, barrel.y, 0); scene.add(barrel.g)
outline(mesh(CYL, 0xd8342c, 0, 0, 0, barrel.g)).scale.set(0.6, 1.5, 0.6)
for (const y of [-0.45, 0.45]) mesh(CYL, 0x5a1712, 0, y, 0, barrel.g).scale.set(0.63, 0.1, 0.63)
mesh(BOX, 0xffd24a, 0, 0, 0.6, barrel.g).scale.set(0.5, 0.35, 0.05)
// boulder on a rope
const boulder = { x: STAGE.boulder[0], y: STAGE.boulder[1], r: STAGE.boulder[2], state: 'hang', vy: 0 }
const boulderMesh = outline(mesh(new THREE.DodecahedronGeometry(1, 0), 0x6f7890, boulder.x, boulder.y, 0)); boulderMesh.scale.setScalar(boulder.r)
const rope = { ...STAGE.rope, cut: false }
const ropeMesh = mesh(CYL, 0xc9a15e, rope.x, (rope.top + rope.bottom) / 2, 0); ropeMesh.scale.set(0.08, rope.top - rope.bottom, 0.08)
// the giant machine: legs, a boxy body and one big glowing eye (its core)
const M = STAGE.machine
const machine = { alive: true, hp: M.hp, core: { x: M.core[0], y: M.core[1], r: M.core[2] }, g: new THREE.Group() }
scene.add(machine.g)
for (const [x0, y0, x1, y1] of M.rects) outline(mesh(BOX, 0x56607a, (x0 + x1) / 2, (y0 + y1) / 2, 0, machine.g), 1.03).scale.set(x1 - x0, y1 - y0, 2.6)
mesh(BOX, 0xffb020, 6.3, 21.15, 0, machine.g).scale.set(2.6, 0.3, 2.7)
for (const z of [-1, 1]) { const c = mesh(CYL, 0x39414f, 6.3, 18.3, z * 1.5, machine.g); c.rotation.z = Math.PI / 2; c.scale.set(0.35, 2.6, 0.35) }
const coreRing = mesh(new THREE.TorusGeometry(0.85, 0.16, 8, 24), 0x39414f, machine.core.x, machine.core.y, 0.5, machine.g); coreRing.rotation.y = Math.PI / 2
const coreMesh = mesh(SPH, 0x6ff3ff, machine.core.x, machine.core.y, 0, machine.g, { emissive: 0x1aa5c0 }); coreMesh.scale.setScalar(machine.core.r)
const pupil = mesh(SPH, 0x1d2538, machine.core.x - 0.55, machine.core.y, 0.2, machine.g); pupil.scale.setScalar(0.3)

// ---------- 2D collision ----------
function rayRect(ox, oy, dx, dy, [x0, y0, x1, y1]) {
  let tmin = -Infinity, tmax = Infinity, nx = 0, ny = 0
  for (const [o, d, a, b, ax] of [[ox, dx, x0, x1, 0], [oy, dy, y0, y1, 1]]) {
    if (Math.abs(d) < 1e-9) { if (o < a || o > b) return null; continue }
    let t1 = (a - o) / d, t2 = (b - o) / d
    if (t1 > t2) [t1, t2] = [t2, t1]
    if (t1 > tmin) { tmin = t1; nx = ax === 0 ? -Math.sign(d) : 0; ny = ax === 1 ? -Math.sign(d) : 0 }
    tmax = Math.min(tmax, t2)
  }
  if (tmin > tmax || tmin < 1e-6) return null
  return { t: tmin, nx, ny }
}
function rayCircle(ox, oy, dx, dy, cx, cy, r) {
  const fx = ox - cx, fy = oy - cy, b = fx * dx + fy * dy, c = fx * fx + fy * fy - r * r
  if (c < 0) return null
  const disc = b * b - c; if (disc < 0) return null
  const t = -b - Math.sqrt(disc); if (t < 1e-6) return null
  const hx = ox + dx * t - cx, hy = oy + dy * t - cy, l = Math.hypot(hx, hy)
  return { t, nx: hx / l, ny: hy / l }
}
function cast(ox, oy, dx, dy, maxT) {
  let best = null
  const take = (h, type, obj) => { if (h && h.t <= maxT && (!best || h.t < best.t)) best = { ...h, type, obj } }
  for (const s of STAGE.rects) take(rayRect(ox, oy, dx, dy, s.r), 'wall')
  if (machine.alive) { for (const r of M.rects) take(rayRect(ox, oy, dx, dy, r), 'wall'); take(rayCircle(ox, oy, dx, dy, machine.core.x, machine.core.y, machine.core.r), 'core') }
  for (const r of robots) if (r.alive) take(rayCircle(ox, oy, dx, dy, r.x, r.y, r.r), 'robot', r)
  if (barrel.alive) take(rayCircle(ox, oy, dx, dy, barrel.x, barrel.y, barrel.r), 'barrel')
  if (boulder.state !== 'fall') take(rayCircle(ox, oy, dx, dy, boulder.x, boulder.y, boulder.r), 'wall')
  if (!rope.cut) take(rayRect(ox, oy, dx, dy, [rope.x - 0.15, rope.bottom, rope.x + 0.15, rope.top]), 'rope')
  return best
}
const TARGETS = new Set(['robot', 'barrel', 'core', 'rope'])

// ---------- chunks (everything that breaks flies apart in these) ----------
const chunks = []
function burst(x, y, colors, n, power, dirx = 0, diry = 0, size = 0.32) {
  for (let i = 0; i < n; i++) {
    if (chunks.length > 280) { const old = chunks.shift(); scene.remove(old.m) }
    const s = size * (0.6 + Math.random() * 0.9)
    const m = mesh(BOX, colors[i % colors.length], x + (Math.random() - 0.5) * 0.6, y + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6)
    m.scale.setScalar(s); m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6)
    const a = Math.random() * Math.PI * 2, sp = power * (0.4 + Math.random() * 0.8)
    chunks.push({ m, s, life: 7, vx: Math.cos(a) * sp + dirx * power * 0.8, vy: Math.sin(a) * sp * 0.8 + power * 0.55 + diry * power * 0.6, vz: (Math.random() - 0.3) * sp, rx: (Math.random() - 0.5) * 14, ry: (Math.random() - 0.5) * 14 })
  }
}
function stepChunks(dt) {
  for (let i = chunks.length - 1; i >= 0; i--) {
    const c = chunks[i], p = c.m.position
    c.vy -= 24 * dt; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt
    c.m.rotation.x += c.rx * dt; c.m.rotation.y += c.ry * dt
    if (c.vy < 0 && Math.abs(p.z) < 2.2) for (const s of STAGE.rects) {
      const [x0, , x1, y1] = s.r
      if (p.x > x0 && p.x < x1 && p.y - c.s / 2 < y1 && p.y > y1 - 0.8) { p.y = y1 + c.s / 2; c.vy *= -0.3; c.vx *= 0.6; c.vz *= 0.6; c.rx *= 0.5; c.ry *= 0.5 }
    }
    if (p.y < c.s / 2 && c.vy < 0) { p.y = c.s / 2; c.vy *= -0.3; c.vx *= 0.6; c.vz *= 0.6 }
    c.life -= dt
    if (c.life < 1) c.m.scale.setScalar(Math.max(0.001, c.s * c.life))
    if (c.life <= 0) { scene.remove(c.m); chunks.splice(i, 1) }
  }
}
const booms = []
function boom(x, y, r, color = 0xffa020) {
  const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color, transparent: true })); m.position.set(x, y, 0.5); scene.add(m)
  booms.push({ m, t: 0, r })
}
function stepBooms(dt) {
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i]; b.t += dt
    const k = Math.min(1, b.t / 0.35); b.m.scale.setScalar(b.r * (0.3 + 0.9 * Math.sqrt(k))); b.m.material.opacity = 1 - k
    if (k >= 1) { scene.remove(b.m); booms.splice(i, 1) }
  }
}

// ---------- sound (tiny synth; nothing to download) ----------
let ac = null, muted = Q.has('mute')
function sfx(kind) {
  if (muted) return
  try { ac = ac || new AudioContext() } catch { return }
  const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination)
  const noise = (dur, f) => {
    const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2
    const s = ac.createBufferSource(); s.buffer = b; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f
    s.connect(fl).connect(g); s.start(t)
  }
  const tone = (f0, f1, dur, type = 'sine') => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); o.connect(g); o.start(t); o.stop(t + dur) }
  if (kind === 'shot') { g.gain.setValueAtTime(0.5, t); noise(0.25, 2500); tone(160, 40, 0.18, 'triangle') }
  if (kind === 'ping') { g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); tone(2400, 1400, 0.25, 'square') }
  if (kind === 'break') { g.gain.setValueAtTime(0.4, t); noise(0.35, 1800); tone(300, 60, 0.3, 'square') }
  if (kind === 'boom') { g.gain.setValueAtTime(0.7, t); noise(0.9, 700); tone(90, 30, 0.6, 'sawtooth') }
  if (kind === 'slow') { g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); tone(420, 70, 0.7, 'sine') }
  if (kind === 'thud') { g.gain.setValueAtTime(0.6, t); noise(0.4, 400); tone(70, 25, 0.4, 'sine') }
}

// ---------- game state ----------
const G = { state: 'title', ammo: STAGE.ammo, shots: 0, bullet: null, ts: 1, slowHold: 0, shake: 0, focus: new THREE.Vector3(), aiming: false, aimDir: [1, 0], endTimer: 0, flashT: 0 }
const alive = () => robots.filter((r) => r.alive).length + (machine.alive ? 1 : 0)

const bulletMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.45, 4, 8), new THREE.MeshBasicMaterial({ color: 0xffe066 }))
bulletMesh.visible = false; scene.add(bulletMesh)
const TRAIL = 40, trailGeo = new THREE.BufferGeometry(); trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3))
const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.85 })); trail.frustumCulled = false; scene.add(trail); trail.visible = false
const aimGeo = new THREE.BufferGeometry(); aimGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
const aimLine = new THREE.Line(aimGeo, new THREE.LineDashedMaterial({ color: 0xff3b3b, dashSize: 0.45, gapSize: 0.3 })); aimLine.frustumCulled = false; aimLine.visible = false; scene.add(aimLine)
const aimDot = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: 0xff3b3b })); aimDot.scale.setScalar(0.22); aimDot.visible = false; scene.add(aimDot)

function updateAim() {
  const [mx, my] = muzzle(), [dx, dy] = G.aimDir
  const h1 = cast(mx, my, dx, dy, 60), pts = [mx, my]
  let ex = mx + dx * 60, ey = my + dy * 60
  if (h1) { ex = mx + dx * h1.t; ey = my + dy * h1.t }
  pts.push(ex, ey)
  if (h1 && h1.type === 'wall') {   // show the first bounce a little so bank shots are readable
    const d = dx * h1.nx + dy * h1.ny, rx = dx - 2 * d * h1.nx, ry = dy - 2 * d * h1.ny
    const h2 = cast(ex + h1.nx * 0.01, ey + h1.ny * 0.01, rx, ry, 3.5); const t2 = h2 ? h2.t : 3.5
    pts.push(ex + rx * t2, ey + ry * t2)
  } else pts.push(ex, ey)
  const a = aimGeo.attributes.position.array
  for (let i = 0; i < 3; i++) a.set([pts[i * 2], pts[i * 2 + 1], 0.3], i * 3)
  aimGeo.attributes.position.needsUpdate = true; aimLine.computeLineDistances()
  aimDot.position.set(ex, ey, 0.3); aimDot.visible = aimLine.visible = true
}

function fire() {
  if (G.state !== 'play' || G.bullet || G.ammo <= 0) return
  G.ammo--; G.shots++; renderAmmo(); aimLine.visible = aimDot.visible = false
  const [mx, my] = muzzle()
  G.bullet = { x: mx, y: my, dx: G.aimDir[0], dy: G.aimDir[1], bounces: 0, dist: 0, trail: [] }
  bulletMesh.visible = trail.visible = true
  flash.visible = true; flash.scale.setScalar(0.5); G.flashT = 0.08
  arm.position.x = 0.4; G.shake = 0.25; sfx('shot')
  $('hint').classList.add('gone')
}
function hitEvent(final) { G.slowHold = final ? 1.7 : 0.55; if (G.ts > 0.5) sfx('slow') }

function killRobot(r, dx, dy) {
  r.alive = false; scene.remove(r.g)
  burst(r.x, r.y, [0xb9c6d9, 0x8b98ad, 0x3b4658, 0xff4d5e], 22, 9, dx, dy)
  burst(r.x, r.y + 1.1, [0xffd24a], 1, 14, 0, 1.2, 0.3)   // the antenna tip pops off
  sfx('break'); G.shake = Math.max(G.shake, 0.25)
}
function explodeBarrel() {
  barrel.alive = false; scene.remove(barrel.g)
  boom(barrel.x, barrel.y, 3.4); burst(barrel.x, barrel.y, [0xd8342c, 0x5a1712, 0xffd24a, 0x39414f], 26, 12, 0, 0.6)
  sfx('boom'); G.shake = 0.7
  for (const r of robots) if (r.alive && Math.hypot(r.x - barrel.x, r.y - barrel.y) < 3.3) killRobot(r, Math.sign(r.x - barrel.x), 0.4)
}
function cutRope() {
  rope.cut = true; scene.remove(ropeMesh); boulder.state = 'fall'; boulder.vy = 0
  burst(rope.x, boulder.y + 1.3, [0xc9a15e], 6, 4)
}
function hitCore() {
  machine.hp--; boom(machine.core.x, machine.core.y, 1.6, 0x9ff6ff); sfx('break'); G.shake = 0.4
  coreMesh.material = toon(machine.hp > 0 ? 0xff8a3d : 0x6ff3ff, { emissive: machine.hp > 0 ? 0xb03a10 : 0x1aa5c0 })
  if (machine.hp > 0) return
  machine.alive = false; scene.remove(machine.g)
  for (const [x0, y0, x1, y1] of M.rects) burst((x0 + x1) / 2, (y0 + y1) / 2, [0x56607a, 0x39414f, 0xffb020, 0x6ff3ff], 40, 13, 0.6, 0.5, 0.5)
  boom(6.2, 18.8, 5.5); sfx('boom'); G.shake = 1
}

function stepBullet(dt) {
  const b = G.bullet; if (!b) return
  let left = 46 * dt
  for (let k = 0; k < 10 && left > 0 && G.bullet; k++) {
    const h = cast(b.x, b.y, b.dx, b.dy, left)
    if (!h) { b.x += b.dx * left; b.y += b.dy * left; b.dist += left; break }
    b.x += b.dx * h.t; b.y += b.dy * h.t; b.dist += h.t; left -= h.t
    if (h.type === 'wall') {
      const d = b.dx * h.nx + b.dy * h.ny; b.dx -= 2 * d * h.nx; b.dy -= 2 * d * h.ny
      b.x += h.nx * 0.02; b.y += h.ny * 0.02; b.bounces++; sfx('ping')
      burst(b.x, b.y, [0xfff2b0], 3, 4, h.nx, h.ny, 0.12)
      if (b.bounces > 4) endBullet()
    } else if (h.type === 'robot') { killRobot(h.obj, b.dx, b.dy); hitEvent(alive() === 0) }
    else if (h.type === 'rope') { cutRope(); hitEvent(false) }
    else if (h.type === 'barrel') { explodeBarrel(); hitEvent(alive() === 0); endBullet() }
    else if (h.type === 'core') { hitCore(); hitEvent(alive() === 0); endBullet() }
  }
  if (G.bullet && b.dist > 140) endBullet()
  if (!G.bullet) return
  bulletMesh.position.set(b.x, b.y, 0.3); bulletMesh.rotation.z = Math.atan2(b.dy, b.dx) - Math.PI / 2
  b.trail.push(b.x, b.y, 0.3); if (b.trail.length > TRAIL * 3) b.trail.splice(0, 3)
  trailGeo.attributes.position.array.set(b.trail); trailGeo.attributes.position.needsUpdate = true; trailGeo.setDrawRange(0, b.trail.length / 3)
  G.focus.set(b.x, b.y, 0)
}
function endBullet() { G.bullet = null; bulletMesh.visible = false; trail.visible = false }

function stepBoulder(dt) {
  if (boulder.state !== 'fall') return
  boulder.vy -= 30 * dt; boulder.y += boulder.vy * dt; boulderMesh.position.y = boulder.y; boulderMesh.rotation.z += dt * 2
  for (const r of robots) if (r.alive && Math.hypot(r.x - boulder.x, r.y - boulder.y) < r.r + boulder.r) { killRobot(r, 0, -1); hitEvent(alive() === 0) }
  if (barrel.alive && Math.hypot(barrel.x - boulder.x, barrel.y - boulder.y) < barrel.r + boulder.r) explodeBarrel()
  for (const s of STAGE.rects) {
    const [x0, , x1, y1] = s.r
    if (boulder.state === 'fall' && boulder.x + boulder.r * 0.7 > x0 && boulder.x - boulder.r * 0.7 < x1 && boulder.y - boulder.r < y1 && boulder.y > y1 - 1) {
      boulder.y = y1 + boulder.r; boulderMesh.position.y = boulder.y; boulder.state = 'rest'
      burst(boulder.x, y1 + 0.2, [0xffffff, 0xe8f0ff], 14, 6, 0, 0.3, 0.25); sfx('thud'); G.shake = 0.6
    }
  }
}

// ---------- camera ----------
const BASE = { x: 0, y: 11.7, halfW: 9.6, halfH: 12.9 }
let baseDist = 40
function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
  const tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
  baseDist = Math.max(BASE.halfH / tf, BASE.halfW / (tf * camera.aspect)) * 1.02
}
addEventListener('resize', resize); resize()
const camPos = new THREE.Vector3(BASE.x, BASE.y, baseDist), camLook = new THREE.Vector3(BASE.x, BASE.y, 0)
function stepCamera(rdt) {
  const w = THREE.MathUtils.clamp((1 - G.ts) / 0.85, 0, 1)
  const tx = THREE.MathUtils.lerp(BASE.x, G.focus.x, w), ty = THREE.MathUtils.lerp(BASE.y, G.focus.y, w)
  const td = THREE.MathUtils.lerp(baseDist, Math.min(baseDist, 19), w)
  const k = Math.min(1, rdt * 6)
  camPos.x += (tx + 1.5 * w - camPos.x) * k; camPos.y += (ty + 1.2 * w - camPos.y) * k; camPos.z += (td - camPos.z) * k
  camLook.x += (tx - camLook.x) * k; camLook.y += (ty - camLook.y) * k
  const s = G.shake * 0.5; G.shake = Math.max(0, G.shake - rdt * 2.5)
  camera.position.set(camPos.x + (Math.random() - 0.5) * s, camPos.y + (Math.random() - 0.5) * s, camPos.z)
  camera.lookAt(camLook)
}

// ---------- input ----------
const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hitP = new THREE.Vector3()
function pointerWorld(e) {
  ray.setFromCamera(new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera)
  return ray.ray.intersectPlane(plane, hitP) ? [hitP.x, hitP.y] : null
}
function aimAt(x, y) {
  const sx = P.x + 0.55, sy = P.y + 0.8, dx = x - sx, dy = y - sy, l = Math.hypot(dx, dy); if (l < 0.5) return
  G.aimDir = [dx / l, dy / l]; arm.rotation.z = Math.atan2(dy, dx)
}
canvas.addEventListener('pointerdown', (e) => {
  if (G.state !== 'play' || G.bullet || G.ammo <= 0) return
  const p = pointerWorld(e); if (!p) return
  G.aiming = true; aimAt(...p); updateAim()
})
addEventListener('pointermove', (e) => { if (!G.aiming) return; const p = pointerWorld(e); if (p) { aimAt(...p); updateAim() } })
addEventListener('pointerup', () => { if (!G.aiming) return; G.aiming = false; aimLine.visible = aimDot.visible = false; fire() })
addEventListener('pointercancel', () => { G.aiming = false; aimLine.visible = aimDot.visible = false })

// ---------- HUD / flow ----------
function renderAmmo() { $('ammo').innerHTML = Array.from({ length: STAGE.ammo }, (_, i) => `<i class="${i < STAGE.ammo - G.ammo ? 'used' : ''}"></i>`).join(''); $('leftNum').textContent = alive() }
$('tapText').textContent = TEXT.tap; $('leftLabel').textContent = TEXT.left; $('hint').textContent = TEXT.hint; $('resBtn').textContent = TEXT.retry
$('title').addEventListener('pointerdown', () => { $('title').classList.add('hide'); G.state = 'play'; if (!muted) try { ac = ac || new AudioContext() } catch {} })
$('retryBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); location.reload() })
$('resBtn').addEventListener('click', () => location.reload())
$('muteBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); muted = !muted; $('muteBtn').classList.toggle('off', muted) })
$('muteBtn').classList.toggle('off', muted)
renderAmmo()
function finish(win) {
  G.state = 'done'
  $('resTitle').textContent = win ? TEXT.win : TEXT.lose
  const n = win ? 3 - STAGE.stars.findIndex((s) => G.shots <= s) : 0
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < n ? '' : 'dim'}">★</span>`).join('')
  $('resSub').textContent = win ? TEXT.shots(G.shots) : TEXT.almost(alive())
  $('result').classList.remove('hide')
}

// ---------- loop ----------
let last = performance.now(), frames = 0, slowFrames = 0
function loop(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; frames++
  // slow motion: when the bullet is about to hit a target, and for a moment after each hit
  let near = false
  if (G.bullet) { const h = cast(G.bullet.x, G.bullet.y, G.bullet.dx, G.bullet.dy, 5); near = !!h && TARGETS.has(h.type) }
  if (boulder.state === 'fall' && robots.some((r) => r.alive && Math.abs(r.x - boulder.x) < 2 && boulder.y - r.y < 4)) { near = true; G.focus.set(boulder.x, boulder.y - 1, 0) }
  G.slowHold = Math.max(0, G.slowHold - rdt)
  const target = near || G.slowHold > 0 ? 0.08 : 1
  G.ts += (target - G.ts) * Math.min(1, rdt * (target < G.ts ? 14 : 5))
  if (G.ts < 0.5) slowFrames++
  const dt = rdt * G.ts
  $('vignette').style.opacity = ((1 - G.ts) * 1.1).toFixed(2)

  stepBullet(dt); stepBoulder(dt); stepChunks(dt); stepBooms(dt)
  if (G.flashT > 0) { G.flashT -= rdt; if (G.flashT <= 0) flash.visible = false }
  arm.position.x += (0.55 - arm.position.x) * Math.min(1, rdt * 10)
  // idle life: the sheriff bobs, robots bob and widen their visor while time is slow
  const t = now / 1000
  sheriff.position.y = P.y + Math.sin(t * 3) * 0.04; body.scale.y = 0.9 + Math.sin(t * 3) * 0.02
  for (const r of robots) if (r.alive) { r.g.position.y = r.y + Math.sin(t * 2.4 + r.phase) * 0.06; r.visor.scale.y = 0.22 * (1 + (1 - G.ts) * 1.2) }
  if (machine.alive) { machine.g.position.y = Math.sin(t * 1.3) * 0.08; pupil.position.y = machine.core.y + Math.sin(t * 0.9) * 0.2 }
  const sp = snowGeo.attributes.position.array
  for (let i = 1; i < sp.length; i += 3) { sp[i] -= dt * 2.2; sp[i - 1] += Math.sin(t + i) * dt * 0.3; if (sp[i] < 0) sp[i] = 45 }
  snowGeo.attributes.position.needsUpdate = true
  stepCamera(rdt)
  renderer.render(scene, camera)

  if (G.state === 'play' && !G.bullet && boulder.state !== 'fall' && G.slowHold <= 0) {
    $('leftNum').textContent = alive()
    if (alive() === 0 || G.ammo === 0) { G.endTimer += rdt; if (G.endTimer > 0.9) finish(alive() === 0) } else G.endTimer = 0
  }
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)

// test hooks (tools/check.mjs drives the stage with these)
window.__sg = {
  start: () => $('title').dispatchEvent(new Event('pointerdown')),
  fireAt: (x, y) => { aimAt(x, y); fire() },
  aimAt: (x, y) => { aimAt(x, y); updateAim() },
  info: () => ({ state: G.state, ammo: G.ammo, shots: G.shots, alive: alive(), bullet: !!G.bullet, boulder: boulder.state, ts: +G.ts.toFixed(2), frames, slowFrames }),
}
