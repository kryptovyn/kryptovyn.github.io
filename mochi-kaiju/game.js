// Mochi Kaiju, one-stage prototype.
// Drag to walk a round mochi monster through a city. Anything your level can handle is eaten or crushed on touch,
// footsteps stomp the next size up, and the army shoots back (shells land on a red ring: walk out of it).
// Every level up offers 3 mutation cards. Clear target: wreck 30% / 55% / 80% of the city in 2:30.
// Logic is 2D on the ground plane (x, z; screen right = +x, screen down = +z); the look is 3D low-poly toon.
import * as THREE from './vendor/three.module.min.js'

const Q = new URLSearchParams(location.search)
const LANG = (Q.get('lang') || navigator.language || 'en').startsWith('ko') ? 'ko' : 'en'
const TEXT = {
  ko: {
    tap: '탭해서 시작', hint: '끌어서 걷기 · 닿으면 냠', destroy: '도시 파괴', win: '도시 파괴!', lose: '쓰러짐', timeup: '시간 끝', retry: '다시 하기',
    pick: '변이 하나 고르기', need: (n) => `Lv ${n} 필요`, res: (p) => `파괴 ${p}%`, tv: '방송탑까지 냠!', up: '레벨 업!',
    cards: { fire: ['불 뿜기', '앞쪽을 불길로 태움'], tail: ['꼬리 휘두르기', '주변을 한 바퀴 쓸어버림'], stomp: ['큰 쿵', '발 구르기 범위 · 힘 증가'], speed: ['빠른 발', '걷는 속도 +25%'], mouth: ['큰 입', '먹는 거리 증가'], skin: ['단단 피부', '받는 피해 -30% · 체력 +25'], heal: ['회복', '체력 가득 · 먹을 때 회복 2배'] },
  },
  en: {
    tap: 'Tap to start', hint: 'Drag to walk, touch to munch', destroy: 'City wrecked', win: 'City wrecked!', lose: 'Knocked out', timeup: "Time's up", retry: 'Retry',
    pick: 'Pick a mutation', need: (n) => `Need Lv ${n}`, res: (p) => `${p}% wrecked`, tv: 'Ate the TV tower!', up: 'LEVEL UP',
    cards: { fire: ['Fire Breath', 'Burns everything ahead'], tail: ['Tail Swipe', 'Sweeps all around you'], stomp: ['Big Stomp', 'Wider, stronger stomps'], speed: ['Quick Feet', 'Walk speed +25%'], mouth: ['Big Mouth', 'Longer munch reach'], skin: ['Tough Skin', 'Damage taken -30%, HP +25'], heal: ['Heal', 'Full HP, eating heals 2x'] },
  },
}[LANG]
const CARD_ICON = { fire: ['🔥', '#ffe0c2'], tail: ['🌀', '#d9f0ff'], stomp: ['💥', '#ffe6a8'], speed: ['👟', '#e0ffd6'], mouth: ['😋', '#ffd9e6'], skin: ['🛡️', '#e4e0ff'], heal: ['💚', '#d9ffe8'] }
const $ = (id) => document.getElementById(id)

// ---------- renderer / scene ----------
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
const scene = new THREE.Scene()
scene.background = new THREE.Color(0xbfe3ff)
scene.fog = new THREE.Fog(0xbfe3ff, 70, 140)
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 400)
scene.add(new THREE.HemisphereLight(0xf2f8ff, 0x8a9a80, 1.7))
const sun = new THREE.DirectionalLight(0xfff2dc, 2.1)
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 120 })
scene.add(sun, sun.target)

const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const matCache = new Map()
const toon = (c, extra = {}) => { const k = c + JSON.stringify(extra, (key, v) => (v && v.isTexture ? v.uuid : v)); if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...extra })); return matCache.get(k) }
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1d2538, side: THREE.BackSide })
function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene, extra, shadow = true) {
  const m = new THREE.Mesh(geo, toon(color, extra)); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m
}
function outline(m, s = 1.06) { const o = new THREE.Mesh(m.geometry, outlineMat); o.scale.setScalar(s); m.add(o); return m }
const SPH = new THREE.SphereGeometry(1, 20, 14), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14)
const CONE = new THREE.ConeGeometry(1, 1, 12), ROOF = new THREE.ConeGeometry(0.75, 1, 4)
// window texture: tints with the material colour, repeats per building type
function windowTex(cols, rows, glass) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = glass
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) g.fillRect(8 + i * 30, 8 + j * 30, 18, 18)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(cols, rows); t.colorSpace = THREE.SRGBColorSpace; return t
}
const WIN = { shop: windowTex(1.5, 1, '#5a7fb0'), apt: windowTex(1.5, 3, '#4d6c9a'), tower: windowTex(2, 5, '#3f7fc4') }

// ---------- city ----------
let seed = 11
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const pick = (a) => a[Math.floor(rnd() * a.length)]
const ROADS = [-24, -12, 0, 12, 24], BLOCKS = [-18, -6, 6, 18], EDGE = 31
const objs = [] // everything edible: { kind, tier, x, z, hw, hd, hp, g, alive, mass, city }
let cityTotal = 0, cityGone = 0
function addObj(kind, tier, x, z, g, hw, hd = hw, hp = 1, city = true) {
  const o = { kind, tier, x, z, g, hw, hd, hp, maxHp: hp, alive: true, mass: tier * tier, city }
  g.position.set(x, 0, z); scene.add(g); objs.push(o); if (city) cityTotal += o.mass; return o
}
const ground = mesh(new THREE.PlaneGeometry(80, 80), 0x9cc77a, 0, 0, 0, scene, undefined, false); ground.rotation.x = -Math.PI / 2
for (const r of ROADS) {
  mesh(BOX, 0x50586a, 0, 0.02, r, scene, undefined, false).scale.set(64, 0.04, 3)
  mesh(BOX, 0x50586a, r, 0.025, 0, scene, undefined, false).scale.set(3, 0.04, 64)
}
{ // lane dashes, one instanced mesh
  const dash = new THREE.InstancedMesh(BOX, toon(0xf4f1e6), 400), m4 = new THREE.Matrix4(); let n = 0
  for (const r of ROADS) for (let v = -30; v <= 30; v += 3) {
    if (ROADS.some((q) => Math.abs(q - v) < 2)) continue
    m4.makeScale(1.2, 0.02, 0.14).setPosition(v, 0.05, r); dash.setMatrixAt(n++, m4)
    m4.makeScale(0.14, 0.02, 1.2).setPosition(r, 0.05, v); dash.setMatrixAt(n++, m4)
  }
  dash.count = n; scene.add(dash)
}
const SKIN = [0xffd9b8, 0xf1c08f, 0xc98f62], SHIRT = [0xe2453c, 0x3c8de2, 0xffc53c, 0x7a4fe2, 0x3cc28a, 0xff7ab8]
function person(x, z) {
  const g = new THREE.Group()
  mesh(CYL, pick(SHIRT), 0, 0.22, 0, g, undefined, false).scale.set(0.13, 0.3, 0.13)
  mesh(SPH, pick(SKIN), 0, 0.47, 0, g, undefined, false).scale.setScalar(0.13)
  const o = addObj('person', 1, x, z, g, 0.15); o.vx = 0; o.vz = 0; o.panic = 0; o.wt = rnd() * 3; return o
}
function tree(x, z) {
  const g = new THREE.Group()
  mesh(CYL, 0x8a5a36, 0, 0.3, 0, g).scale.set(0.1, 0.6, 0.1)
  mesh(SPH, pick([0x4fae4a, 0x63c25a, 0x3f9a49]), 0, 0.85, 0, g).scale.setScalar(0.45)
  return addObj('tree', 1, x, z, g, 0.3)
}
function car(axis, line, pos, dir) {
  const g = new THREE.Group(), col = pick([0xff5a5a, 0x4aa3ff, 0xffd24a, 0xffffff, 0x7be08a, 0xff9a3c])
  mesh(BOX, col, 0, 0.3, 0, g).scale.set(1.0, 0.32, 0.52)
  mesh(BOX, 0xdff2ff, -0.05, 0.56, 0, g).scale.set(0.55, 0.24, 0.46)
  for (const sx of [-0.3, 0.3]) for (const sz of [-0.27, 0.27]) { const w = mesh(CYL, 0x2b2f3a, sx, 0.13, sz, g, undefined, false); w.scale.set(0.13, 0.08, 0.13); w.rotation.x = Math.PI / 2 }
  const lane = line + (axis === 'x' ? (dir > 0 ? 0.7 : -0.7) : (dir > 0 ? -0.7 : 0.7))
  const x = axis === 'x' ? pos : lane, z = axis === 'x' ? lane : pos
  g.rotation.y = axis === 'x' ? (dir > 0 ? 0 : Math.PI) : (dir > 0 ? -Math.PI / 2 : Math.PI / 2)
  const o = addObj('car', 2, x, z, g, 0.5); Object.assign(o, { axis, dir, sp: 3 + rnd() * 2 }); return o
}
const WALL = [0xfff1d6, 0xffd9c2, 0xd8ecff, 0xe6ffd9, 0xffe8f2], ROOFC = [0xe2603c, 0x3c7be2, 0x8a5ae2, 0x2fa36b]
function building(kind, x, z) {
  const g = new THREE.Group()
  if (kind === 'house') {
    outline(mesh(BOX, pick(WALL), 0, 0.8, 0, g)).scale.set(2, 1.6, 2)
    const r = mesh(ROOF, pick(ROOFC), 0, 2.05, 0, g); r.scale.set(2.0, 0.9, 2.0); r.rotation.y = Math.PI / 4
    mesh(BOX, 0x8a5a36, 1.01, 0.45, 0, g, undefined, false).scale.set(0.05, 0.9, 0.5)
    return addObj('house', 3, x, z, g, 1.0, 1.0, 3)
  }
  if (kind === 'shop') {
    outline(mesh(BOX, pick(WALL), 0, 1.1, 0, g, { map: WIN.shop })).scale.set(3, 2.2, 3)
    mesh(BOX, pick([0xff5a5a, 0x3cc28a, 0xffc53c, 0x4aa3ff]), 0, 1.2, 1.6, g).scale.set(3.1, 0.25, 0.5)
    mesh(BOX, 0x50586a, 0, 2.3, 0, g).scale.set(3.1, 0.2, 3.1)
    return addObj('shop', 4, x, z, g, 1.5, 1.5, 3)
  }
  if (kind === 'apt') {
    outline(mesh(BOX, pick(WALL), 0, 3, 0, g, { map: WIN.apt })).scale.set(3, 6, 3)
    mesh(BOX, 0x6a7385, 0, 6.15, 0, g).scale.set(3.15, 0.3, 3.15)
    return addObj('apt', 5, x, z, g, 1.5, 1.5, 3)
  }
  if (kind === 'tower') {
    outline(mesh(BOX, pick([0xcfe6ff, 0xd8fff4, 0xe8e0ff]), 0, 5, 0, g, { map: WIN.tower })).scale.set(3.6, 10, 3.6)
    mesh(BOX, 0x8b95a8, 0, 10.3, 0, g).scale.set(2.4, 0.6, 2.4)
    mesh(CYL, 0x8b95a8, 0.6, 11.3, 0.6, g).scale.set(0.08, 1.6, 0.08)
    return addObj('tower', 6, x, z, g, 1.8, 1.8, 3)
  }
  // TV tower: the goal at the far corner
  outline(mesh(BOX, 0xe7e2d8, 0, 0.6, 0, g)).scale.set(3.2, 1.2, 3.2)
  outline(mesh(CYL, 0xff6a5a, 0, 7, 0, g)).scale.set(0.55, 12, 0.55)
  outline(mesh(SPH, 0xfff1d6, 0, 11.5, 0, g)).scale.setScalar(1.7)
  mesh(SPH, 0x4d6c9a, 0, 11.5, 0, g).scale.set(1.75, 0.35, 1.75)
  mesh(CYL, 0xffffff, 0, 15, 0, g).scale.set(0.1, 4, 0.1)
  return addObj('tv', 7, x, z, g, 1.6, 1.6, 8)
}
const START = { x: -18, z: 18 }
let tvObj = null
for (let bi = 0; bi < 4; bi++) for (let bj = 0; bj < 4; bj++) {
  const cx = BLOCKS[bi], cz = BLOCKS[bj], ring = bi + (3 - bj)
  const pad = mesh(BOX, ring === 0 ? 0x8fd16a : 0xdcd6c8, cx, 0.05, cz, scene, undefined, false); pad.scale.set(9, 0.1, 9)
  if (ring === 0) { // start park: trees, people, a pond
    const pond = mesh(CYL, 0x6cc3ff, cx + 1.5, 0.08, cz - 1, scene, undefined, false); pond.scale.set(1.6, 0.05, 1.2)
    for (let i = 0; i < 11; i++) tree(cx - 4 + rnd() * 8, cz - 4 + rnd() * 8)
    for (let i = 0; i < 14; i++) person(cx - 4 + rnd() * 8, cz - 4 + rnd() * 8)
    continue
  }
  if (ring === 6) { tvObj = building('tv', cx, cz); building('apt', cx - 2.9, cz + 2.9); building('apt', cx + 2.9, cz - 2.9); tree(cx - 3, cz - 3); tree(cx + 3, cz + 3); continue }
  const mix = [null, ['house', 'house', 'house', 'trees'], ['house', 'shop'], ['shop', 'apt'], ['apt', 'apt', 'tower'], ['tower', 'tower', 'apt']][ring]
  for (const ox of [-2.25, 2.25]) for (const oz of [-2.25, 2.25]) {
    const k = pick(mix), x = cx + ox, z = cz + oz
    if (k === 'trees') { tree(x - 1, z - 1); tree(x + 1, z + 1); tree(x + 1, z - 1) } else building(k, x, z)
  }
  for (let i = 0; i < 3; i++) person(cx + (rnd() < 0.5 ? -4.3 : 4.3), cz - 4 + rnd() * 8)
}
for (let i = 0; i < 26; i++) { const axis = i % 2 ? 'x' : 'z', line = pick(ROADS); car(axis, line, -28 + rnd() * 56, rnd() < 0.5 ? 1 : -1) }

// ---------- the kaiju ----------
const K = { x: START.x, z: START.z, a: -Math.PI / 4, L: 1, mass: 0, hp: 100, maxHp: 100, R: 0.8, Rt: 0.8, stompT: 0, hurt: 0, fireT: 1, tailT: 2, spin: 0, step: 0,
  cards: { fire: 0, tail: 0, stomp: 0, speed: 0, mouth: 0, skin: 0, heal: 0 } }
const NEED = [0, 20, 70, 170, 380, 700, 1050] // total mass to reach Lv 2..7
const radiusFor = (L) => 0.8 * Math.pow(1.33, L - 1)
const kaiju = new THREE.Group(); scene.add(kaiju)
const kBody = outline(mesh(SPH, 0x9be37a, 0, 0.9, 0, kaiju)); kBody.scale.set(1, 0.9, 1)
mesh(SPH, 0xf3f7c8, 0.42, 0.78, 0, kaiju).scale.set(0.6, 0.62, 0.68)
for (const s of [-1, 1]) {
  outline(mesh(SPH, 0xffffff, 0.45, 1.58, s * 0.34, kaiju), 1.12).scale.setScalar(0.27)
  mesh(SPH, 0x1d2538, 0.58, 1.72, s * 0.34, kaiju).scale.setScalar(0.14)
  mesh(SPH, 0xffffff, 0.6, 1.85, s * 0.3, kaiju, undefined, false).scale.setScalar(0.05)
  mesh(SPH, 0xff9ab0, 0.83, 1.0, s * 0.52, kaiju, undefined, false).scale.set(0.06, 0.08, 0.13)
  const horn = mesh(CONE, 0xfff1c2, -0.05, 1.8, s * 0.42, kaiju); horn.scale.set(0.14, 0.35, 0.14)
  mesh(SPH, 0x8ad46a, 0.55, 0.75, s * 0.78, kaiju).scale.setScalar(0.2)
}
mesh(SPH, 0x6a2a3a, 0.97, 0.98, 0, kaiju, undefined, false).scale.set(0.06, 0.07, 0.2)
for (const [x, y, s] of [[-0.35, 1.68, 0.2], [-0.72, 1.4, 0.18], [-0.95, 1.0, 0.15]]) { const c = mesh(CONE, 0x5fb85a, x, y, 0, kaiju); c.scale.set(s, s * 1.8, s); c.rotation.z = 0.6 }
const tail = new THREE.Group(); tail.position.set(-0.85, 0.35, 0); kaiju.add(tail)
{ const t = mesh(CONE, 0x8ad46a, -0.35, 0, 0, tail); t.scale.set(0.28, 0.8, 0.28); t.rotation.z = Math.PI / 2 }
const feet = [-1, 1].map((s) => mesh(SPH, 0x7cc65e, 0.1, 0.2, s * 0.45, kaiju))
feet.forEach((f) => f.scale.set(0.34, 0.26, 0.3))

// ---------- effects ----------
const chunks = []
function burst(x, y, z, colors, n, power, size = 0.3) {
  for (let i = 0; i < n; i++) {
    if (chunks.length > 240) scene.remove(chunks.shift().m)
    const s = size * (0.6 + Math.random() * 0.9), m = mesh(BOX, colors[i % colors.length], x, y, z, scene, undefined, false)
    m.scale.setScalar(s); m.rotation.set(Math.random() * 6, Math.random() * 6, 0)
    const a = Math.random() * Math.PI * 2, sp = power * (0.3 + Math.random() * 0.7)
    chunks.push({ m, s, life: 3, vx: Math.cos(a) * sp, vy: power * (0.6 + Math.random() * 0.7), vz: Math.sin(a) * sp, rx: (Math.random() - 0.5) * 12 })
  }
}
function stepChunks(dt) {
  for (let i = chunks.length - 1; i >= 0; i--) {
    const c = chunks[i], p = c.m.position
    c.vy -= 24 * dt; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt; c.m.rotation.x += c.rx * dt
    if (p.y < c.s / 2 && c.vy < 0) { p.y = c.s / 2; c.vy *= -0.3; c.vx *= 0.5; c.vz *= 0.5; c.rx *= 0.5 }
    if ((c.life -= dt) < 0.6) c.m.scale.setScalar(Math.max(0.001, c.s * c.life / 0.6))
    if (c.life <= 0) { scene.remove(c.m); chunks.splice(i, 1) }
  }
}
const booms = []
function boom(x, y, z, r, color = 0xffa020, T = 0.35, flat = false) {
  const m = new THREE.Mesh(flat ? RING : SPH, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }))
  m.position.set(x, y, z); if (flat) m.rotation.x = -Math.PI / 2; scene.add(m); booms.push({ m, t: 0, r, T })
}
const RING = new THREE.RingGeometry(0.8, 1, 40)
function stepBooms(dt) {
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i], k = Math.min(1, (b.t += dt) / b.T); b.m.scale.setScalar(b.r * (0.3 + 0.9 * Math.sqrt(k))); b.m.material.opacity = 0.8 * (1 - k)
    if (k >= 1) { scene.remove(b.m); b.m.material.dispose(); booms.splice(i, 1) }
  }
}
const sinking = [], sucking = []
function stepFalls(dt) {
  for (let i = sinking.length - 1; i >= 0; i--) {
    const s = sinking[i]; s.t += dt
    s.g.position.y = -s.h * Math.min(1, s.t / 0.6) ** 2; s.g.position.x = s.x + Math.sin(s.t * 60) * 0.08; s.g.rotation.z = s.t * 0.25
    if (s.t > 0.6) { scene.remove(s.g); sinking.splice(i, 1) }
  }
  for (let i = sucking.length - 1; i >= 0; i--) {
    const s = sucking[i]; s.t += dt; const k = Math.min(1, s.t / 0.25)
    const mx = K.x + Math.cos(K.a) * K.R * 0.95, mz = K.z + Math.sin(K.a) * K.R * 0.95, my = K.R * 0.95
    s.g.position.set(s.x + (mx - s.x) * k, my * k, s.z + (mz - s.z) * k); s.g.scale.setScalar(Math.max(0.01, 1 - k))
    if (k >= 1) { scene.remove(s.g); sucking.splice(i, 1) }
  }
}
const flames = []
function stepFlames(dt) {
  for (let i = flames.length - 1; i >= 0; i--) {
    const f = flames[i]; f.t += dt; f.m.position.x += f.vx * dt; f.m.position.z += f.vz * dt; f.m.position.y += dt * 0.8
    f.m.scale.setScalar(f.s * (0.5 + f.t * 2.2)); f.m.material.opacity = Math.max(0, 0.9 - f.t * 1.8)
    if (f.t > 0.5) { scene.remove(f.m); f.m.material.dispose(); flames.splice(i, 1) }
  }
}
// floating numbers over the 3D world
const v3 = new THREE.Vector3(), popBox = $('pops')
function popText(x, y, z, text, cls = '') {
  if (popBox.children.length > 24) popBox.firstChild.remove()
  v3.set(x, y, z).project(camera); if (v3.z > 1) return
  const b = document.createElement('b'); b.textContent = text; if (cls) b.className = cls
  b.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; b.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px'
  popBox.appendChild(b); setTimeout(() => b.remove(), 900)
}

// ---------- sound ----------
let ac = null, muted = Q.has('mute'), lastSfx = {}
function sfx(kind) {
  if (muted) return
  const now = performance.now(); if (now - (lastSfx[kind] || 0) < 60) return; lastSfx[kind] = now
  try { ac = ac || new AudioContext() } catch { return }
  const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination)
  const noise = (dur, f) => { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ac.createBufferSource(); s.buffer = b; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; s.connect(fl).connect(g); s.start(t) }
  const tone = (f0, f1, dur, type = 'sine', at = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur); o.connect(g); o.start(t + at); o.stop(t + at + dur) }
  if (kind === 'stomp') { g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); tone(90, 35, 0.3); noise(0.15, 300) }
  if (kind === 'eat') { g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); tone(500 + Math.random() * 300, 1300, 0.1, 'square') }
  if (kind === 'crash') { g.gain.setValueAtTime(0.45, t); noise(0.6, 1400); tone(220, 50, 0.4, 'square') }
  if (kind === 'boom') { g.gain.setValueAtTime(0.6, t); noise(0.8, 700); tone(90, 30, 0.6, 'sawtooth') }
  if (kind === 'whistle') { g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); tone(1500, 500, 0.7) }
  if (kind === 'hurt') { g.gain.setValueAtTime(0.35, t); noise(0.3, 900); tone(220, 90, 0.3, 'sawtooth') }
  if (kind === 'fire') { g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5); noise(0.5, 2500) }
  if (kind === 'level') { g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.6); tone(520, 530, 0.12, 'triangle'); tone(660, 670, 0.12, 'triangle', 0.12); tone(880, 1760, 0.3, 'triangle', 0.24) }
}

// ---------- game state ----------
const G = { state: 'title', t: 0, left: 150, shake: 0, speed: +(Q.get('speed') || 1), bot: Q.has('bot'), lockPop: 0, armyT: 0, end: 0, tvDown: false }
const stick = { on: false, ox: 0, oy: 0, dx: 0, dy: 0 }
const army = [], shells = []
const pct = () => Math.round((cityGone / cityTotal) * 100)
const touching = (o, pad = 0) => { const dx = Math.max(Math.abs(o.x - K.x) - o.hw, 0), dz = Math.max(Math.abs(o.z - K.z) - o.hd, 0); return Math.hypot(dx, dz) < K.R * 0.85 + pad }
function gain(o, eaten) {
  K.mass += o.mass; if (o.city) cityGone += o.mass
  K.hp = Math.min(K.maxHp, K.hp + o.tier * (K.cards.heal ? 1 : 0.5))
  if (!eaten && o.tier >= 3) popText(o.x, (o.kind === 'apt' ? 6 : o.kind === 'tower' || o.kind === 'tv' ? 9 : 2.5), o.z, '+' + o.mass, o.tier >= 5 ? 'big' : '')
}
function destroy(o, how) { // how: 'eat' (sucked into the mouth) | 'crush' | 'blast' (army shells: the city still counts it)
  if (!o.alive) return; o.alive = false
  if (how === 'blast') { if (o.city) cityGone += o.mass; burst(o.x, 0.4, o.z, [0x50586a, 0xff8a3c], 5, 4, 0.2); scene.remove(o.g); return }
  if (how === 'eat' && o.tier <= 2) { sucking.push({ g: o.g, t: 0, x: o.x, z: o.z }); sfx('eat'); gain(o, true); return }
  const h = { house: 2.4, shop: 2.5, apt: 6.3, tower: 11, tv: 16, tank: 1, heli: 1 }[o.kind] || 1
  const wall = o.g.children[0]?.material?.color?.getHex?.() ?? 0xcccccc
  burst(o.x, Math.min(h, 4) * 0.6, o.z, [wall, 0x8b95a8, 0xfff1d6], Math.min(26, 6 + o.tier * 3), 4 + o.tier * 0.8, 0.18 + o.tier * 0.06)
  boom(o.x, 0.6, o.z, o.hw * 2.2, o.kind === 'tank' || o.kind === 'heli' ? 0xff7a20 : 0xe8e2d4)
  if (o.kind === 'heli') o.g.position.y = 0
  sinking.push({ g: o.g, t: 0, h, x: o.x }); sfx(o.tier >= 5 ? 'boom' : 'crash'); G.shake = Math.min(1.2, G.shake + 0.15 * o.tier)
  gain(o, false)
  if (o.kind === 'tv') { G.tvDown = true; popText(o.x, 10, o.z, TEXT.tv, 'big') }
}
// footsteps, fire, tail all hit an area by the same rule: your level or lower breaks, one level up takes damage
function areaHit(test, dmg) {
  for (const o of [...objs, ...army]) {
    if (!o.alive || !test(o)) continue
    if (o.tier <= Math.max(2, K.L - 1)) destroy(o, 'crush')
    else if (o.tier <= K.L + 1) {
      o.hp -= dmg; o.wob = 0.25; burst(o.x, 1.2, o.z, [0x8b95a8, 0xfff1d6], 3, 3, 0.18)
      if (o.hp <= 0) destroy(o, 'crush')
    }
  }
}
const inCircle = (r) => (o) => Math.hypot(Math.max(Math.abs(o.x - K.x) - o.hw, 0), Math.max(Math.abs(o.z - K.z) - o.hd, 0)) < r
function stomp() {
  const r = K.R * (1.35 + 0.35 * K.cards.stomp)
  boom(K.x, 0.15, K.z, r * 1.1, 0xfff6d0, 0.4, true); sfx('stomp'); G.shake = Math.min(1.2, G.shake + 0.08 + K.R * 0.05)
  areaHit(inCircle(r), 1 + K.cards.stomp)
  for (const o of objs) if (o.alive && o.kind === 'person' && Math.hypot(o.x - K.x, o.z - K.z) < r * 3) o.panic = 1.5
}
function breathe() {
  const len = K.R * 2.6 + 3, ca = Math.cos(K.a), sa = Math.sin(K.a)
  sfx('fire')
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(SPH, new THREE.MeshBasicMaterial({ color: pick([0xff5a1f, 0xffa020, 0xffe066]), transparent: true, opacity: 0.9, depthWrite: false }))
    const sp = 9 + Math.random() * 7, da = (Math.random() - 0.5) * 0.7
    m.position.set(K.x + ca * K.R, K.R * 1.0, K.z + sa * K.R); scene.add(m)
    flames.push({ m, t: Math.random() * 0.1, s: 0.25 + K.R * 0.12, vx: Math.cos(K.a + da) * sp * len / 10, vz: Math.sin(K.a + da) * sp * len / 10 })
  }
  areaHit((o) => { const dx = o.x - K.x, dz = o.z - K.z, d = Math.hypot(dx, dz); if (d > len + o.hw || d < 0.01) return false; return Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - K.a), Math.cos(Math.atan2(dz, dx) - K.a))) < 0.5 }, K.cards.fire)
}
function swipe() {
  const r = K.R * 2.4; K.spin = 0.45
  boom(K.x, 0.3, K.z, r, 0xd9f0ff, 0.35, true); sfx('crash')
  areaHit(inCircle(r), K.cards.tail)
}

// ---------- army ----------
const onLine = (v) => ROADS.some((r) => Math.abs(r - v) < 0.05)
const nearRoad = (v) => ROADS.reduce((a, r) => (Math.abs(r - v) < Math.abs(a - v) ? r : a))
function spawnTank() {
  const opts = []
  for (const x of ROADS) for (const z of [-24, 24]) opts.push([x, z])
  for (const z of ROADS) for (const x of [-24, 24]) opts.push([x, z])
  const far = opts.filter(([x, z]) => Math.hypot(x - K.x, z - K.z) > 18); const [x, z] = pick(far.length ? far : opts)
  const g = new THREE.Group()
  mesh(BOX, 0x6f8a4a, 0, 0.35, 0, g).scale.set(1.5, 0.45, 1.0)
  mesh(BOX, 0x3d4a30, 0, 0.18, 0.5, g).scale.set(1.6, 0.3, 0.22); mesh(BOX, 0x3d4a30, 0, 0.18, -0.5, g).scale.set(1.6, 0.3, 0.22)
  const tur = new THREE.Group(); tur.position.y = 0.7; g.add(tur)
  mesh(SPH, 0x7f9c55, 0, 0, 0, tur).scale.set(0.45, 0.3, 0.45)
  mesh(CYL, 0x3d4a30, 0.6, 0.05, 0, tur).scale.set(0.08, 0.8, 0.08); tur.children[1].rotation.z = Math.PI / 2
  g.position.set(x, 0, z); scene.add(g)
  army.push({ kind: 'tank', tier: 3, x, z, hw: 0.75, hd: 0.75, hp: 2, maxHp: 2, alive: true, mass: 9, city: false, g, tur, cool: 2 + Math.random() * 2 })
}
function spawnHeli() {
  const g = new THREE.Group()
  outline(mesh(SPH, 0x5f7a9a, 0, 0, 0, g)).scale.set(0.8, 0.5, 0.5)
  mesh(BOX, 0x5f7a9a, -0.9, 0.05, 0, g).scale.set(1.0, 0.15, 0.15)
  const rotor = mesh(BOX, 0x2b2f3a, 0, 0.55, 0, g, undefined, false); rotor.scale.set(2.4, 0.04, 0.16)
  const a = Math.random() * Math.PI * 2
  scene.add(g)
  army.push({ kind: 'heli', tier: 4, x: K.x + Math.cos(a) * 26, z: K.z + Math.sin(a) * 26, hw: 0.7, hd: 0.7, hp: 2, maxHp: 2, alive: true, mass: 16, city: false, g, rotor, ang: a, cool: 3, y: 6 })
}
function fireShell(from, T, dmg) {
  const lead = 0.35, tx = K.x + (stick.on ? stick.dx / 45 : 0) * lead, tz = K.z + (stick.on ? stick.dy / 45 : 0) * lead
  const ring = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false }))
  ring.rotation.x = -Math.PI / 2; ring.position.set(tx, 0.12, tz); scene.add(ring)
  const ball = mesh(SPH, 0x2b2f3a, from.x, from.y || 0.8, from.z, scene, undefined, false); ball.scale.setScalar(0.22)
  shells.push({ x0: from.x, y0: from.y || 0.8, z0: from.z, x1: tx, z1: tz, t: 0, T, dmg, ring, ball, r: K.R + 0.6 })
  sfx('whistle')
}
function stepArmy(dt) {
  const wantT = G.t < 12 ? 0 : Math.min(6, 1 + Math.floor(G.t / 30) + Math.floor(pct() / 15))
  const wantH = K.L < 3 ? 0 : Math.min(3, K.L - 2)
  const alive = (k) => army.filter((a) => a.alive && a.kind === k).length
  if ((G.armyT -= dt) <= 0) { G.armyT = 3; if (alive('tank') < wantT) spawnTank(); else if (alive('heli') < wantH) spawnHeli() }
  const tx = nearRoad(K.x), tz = nearRoad(K.z)
  for (const a of army) {
    if (!a.alive) continue
    const d = Math.hypot(a.x - K.x, a.z - K.z)
    if (a.kind === 'tank') {
      const sp = 3.2 * dt
      if (d > 10) {
        if (Math.abs(a.x - tx) > 0.05 && onLine(a.z)) { a.x += Math.sign(tx - a.x) * Math.min(sp, Math.abs(tx - a.x)); a.g.rotation.y = tx > a.x ? 0 : Math.PI }
        else if (Math.abs(a.z - tz) > 0.05 && onLine(a.x)) { a.z += Math.sign(tz - a.z) * Math.min(sp, Math.abs(tz - a.z)); a.g.rotation.y = tz > a.z ? -Math.PI / 2 : Math.PI / 2 }
      }
      a.tur.rotation.y = -Math.atan2(K.z - a.z, K.x - a.x) - a.g.rotation.y
      if (d < 14 && (a.cool -= dt) <= 0) { a.cool = 2.6 + Math.random(); fireShell({ x: a.x, y: 0.8, z: a.z }, 1.1, 12) }
      a.g.position.set(a.x, 0, a.z)
    } else {
      a.ang += dt * 0.35; const orbit = 6 + K.R * 1.5
      const gx = K.x + Math.cos(a.ang) * orbit, gz = K.z + Math.sin(a.ang) * orbit
      a.x += (gx - a.x) * Math.min(1, dt * 0.8); a.z += (gz - a.z) * Math.min(1, dt * 0.8)
      a.rotor.rotation.y += dt * 30; a.g.position.set(a.x, a.y + Math.sin(G.t * 2) * 0.2, a.z); a.g.rotation.y = -Math.atan2(K.z - a.z, K.x - a.x)
      if (d < 16 && (a.cool -= dt) <= 0) { a.cool = 2.8 + Math.random(); fireShell({ x: a.x, y: a.y, z: a.z }, 0.85, 8) }
    }
  }
  for (let i = shells.length - 1; i >= 0; i--) {
    const s = shells[i], k = Math.min(1, (s.t += dt) / s.T)
    s.ball.position.set(s.x0 + (s.x1 - s.x0) * k, s.y0 * (1 - k) + Math.sin(k * Math.PI) * 4, s.z0 + (s.z1 - s.z0) * k)
    s.ring.scale.setScalar(s.r * (1.15 - 0.15 * k)); s.ring.material.opacity = 0.35 + 0.5 * k
    if (k >= 1) {
      boom(s.x1, 0.5, s.z1, 1.6, 0xff7a20); burst(s.x1, 0.3, s.z1, [0x50586a, 0xffa020], 5, 4, 0.18); sfx('boom')
      if (Math.hypot(K.x - s.x1, K.z - s.z1) < s.r) { K.hp -= s.dmg * Math.pow(0.7, K.cards.skin); K.hurt = 0.3; G.shake = Math.min(1.2, G.shake + 0.4); sfx('hurt') }
      for (const o of objs) if (o.alive && o.tier <= 2 && Math.hypot(o.x - s.x1, o.z - s.z1) < 1.3) destroy(o, 'blast')
      scene.remove(s.ring, s.ball); s.ring.material.dispose(); shells.splice(i, 1)
    }
  }
}

// ---------- city life ----------
function stepCity(dt) {
  for (const o of objs) {
    if (!o.alive) continue
    if (o.kind === 'person') {
      const dx = o.x - K.x, dz = o.z - K.z, d = Math.hypot(dx, dz)
      if (d < 6 + K.R || o.panic > 0) { const sp = (o.panic > 0 ? 3.2 : 2.4) * dt; o.x += (dx / d) * sp; o.z += (dz / d) * sp; o.panic -= dt; o.g.rotation.y = -Math.atan2(dz, dx) }
      else if ((o.wt -= dt) <= 0) { o.wt = 1 + rnd() * 3; const a = rnd() * 6.28; o.vx = Math.cos(a) * 0.6; o.vz = Math.sin(a) * 0.6 } else { o.x += o.vx * dt; o.z += o.vz * dt }
      o.x = Math.max(-EDGE, Math.min(EDGE, o.x)); o.z = Math.max(-EDGE, Math.min(EDGE, o.z))
      o.g.position.set(o.x, Math.abs(Math.sin(G.t * 14 + o.wt)) * 0.12, o.z)
    } else if (o.kind === 'car') {
      if (o.axis === 'x') { o.x += o.dir * o.sp * dt; if (o.x > 32) o.x = -32; if (o.x < -32) o.x = 32 } else { o.z += o.dir * o.sp * dt; if (o.z > 32) o.z = -32; if (o.z < -32) o.z = 32 }
      o.g.position.set(o.x, 0, o.z)
    } else if (o.wob > 0) { o.wob -= dt; o.g.position.x = o.x + Math.sin(o.wob * 80) * 0.12 * o.wob * 4 } else if (o.g.position.x !== o.x) o.g.position.x = o.x
  }
}

// ---------- level up and cards ----------
function levelUp() {
  K.L++; K.Rt = radiusFor(K.L); K.maxHp += 10; K.hp = Math.min(K.maxHp, K.hp + 15)
  sfx('level'); popText(K.x, K.R * 2.2, K.z, TEXT.up, 'big'); boom(K.x, 0.2, K.z, K.Rt * 3, 0x9be37a, 0.5, true)
  const keys = Object.keys(K.cards).filter((k) => k !== 'heal' || K.hp < K.maxHp * 0.7)
  const pool = []; while (pool.length < 3 && keys.length) pool.push(keys.splice(Math.floor(Math.random() * keys.length), 1)[0])
  G.state = 'card'; G.cardAt = performance.now(); release()
  $('cardTitle').textContent = TEXT.pick
  $('cardList').innerHTML = pool.map((k) => `<button class="card" data-k="${k}"><span class="ic" style="background:${CARD_ICON[k][1]}">${CARD_ICON[k][0]}</span><span><div class="nm">${TEXT.cards[k][0]}${K.cards[k] ? `<em>Lv ${K.cards[k] + 1}</em>` : ''}</div><div class="ds">${TEXT.cards[k][1]}</div></span></button>`).join('')
  $('cards').classList.remove('hide')
}
$('cardList').addEventListener('click', (e) => {
  const b = e.target.closest('.card'); if (!b || G.state !== 'card') return
  const k = b.dataset.k; K.cards[k]++
  if (k === 'skin') { K.maxHp += 25; K.hp += 25 }
  if (k === 'heal') K.hp = K.maxHp
  if (k === 'fire') K.fireT = 0.3
  $('cards').classList.add('hide'); G.state = 'play'
})

// ---------- camera ----------
let base = 20
function resize() {
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
  const tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); base = Math.max(7 / (tf * camera.aspect), 9 / tf)
}
addEventListener('resize', resize); resize()
const camAt = new THREE.Vector3(K.x, 0, K.z)
function stepCamera(rdt) {
  const k = Math.min(1, rdt * 4); camAt.x += (K.x - camAt.x) * k; camAt.z += (K.z - camAt.z) * k
  const d = base * (0.62 + K.R * 0.42), s = G.shake * 0.5; G.shake = Math.max(0, G.shake - rdt * 3)
  camera.position.set(camAt.x + (Math.random() - 0.5) * s, d * 0.9, camAt.z + d * 0.5 + (Math.random() - 0.5) * s)
  camera.lookAt(camAt.x, K.R * 0.5, camAt.z)
  sun.position.set(camAt.x - 14, 40, camAt.z + 16); sun.target.position.set(camAt.x, 0, camAt.z)
}

// ---------- input: floating stick ----------
canvas.addEventListener('pointerdown', (e) => {
  if (G.state !== 'play') return
  Object.assign(stick, { on: true, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0 })
  Object.assign($('stick').style, { display: 'block', left: e.clientX + 'px', top: e.clientY + 'px' })
  $('hint').classList.add('gone')
})
addEventListener('pointermove', (e) => {
  if (!stick.on) return
  let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy); if (l > 45) { dx *= 45 / l; dy *= 45 / l }
  stick.dx = dx; stick.dy = dy; $('knob').style.transform = `translate(${dx}px,${dy}px)`
})
function release() { stick.on = false; stick.dx = stick.dy = 0; $('stick').style.display = 'none'; $('knob').style.transform = '' }
addEventListener('pointerup', release); addEventListener('pointercancel', release)

// ---------- HUD / flow ----------
$('tapText').textContent = TEXT.tap; $('destLabel').textContent = TEXT.destroy; $('hint').textContent = TEXT.hint; $('resBtn').textContent = TEXT.retry
$('title').addEventListener('pointerdown', () => { $('title').classList.add('hide'); G.state = 'play'; if (!muted) try { ac = ac || new AudioContext() } catch {} })
$('retryBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); location.reload() })
$('resBtn').addEventListener('click', () => location.reload())
$('muteBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); muted = !muted; $('muteBtn').classList.toggle('off', muted) })
$('muteBtn').classList.toggle('off', muted)
const stars = () => { const p = pct(); return G.tvDown || p >= 80 ? 3 : p >= 55 ? 2 : p >= 30 ? 1 : 0 }
function finish() {
  G.state = 'done'; release()
  const n = stars(), dead = K.hp <= 0
  $('resTitle').textContent = dead ? TEXT.lose : n > 0 ? TEXT.win : TEXT.timeup
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < n ? '' : 'dim'}">★</span>`).join('')
  $('resSub').textContent = TEXT.res(pct())
  $('result').classList.remove('hide')
}
function hud() {
  $('lv').textContent = 'Lv ' + K.L
  const lo = NEED[K.L - 1], hi = NEED[K.L]
  $('grow').style.width = (hi ? Math.min(100, ((K.mass - lo) / (hi - lo)) * 100) : 100) + '%'
  $('hp').style.width = Math.max(0, (K.hp / K.maxHp) * 100) + '%'
  $('destPct').textContent = pct() + '%'; $('destBar').style.width = Math.min(100, pct()) + '%'
  const s = Math.max(0, Math.ceil(G.left)); $('timer').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  $('timer').classList.toggle('warn', s <= 20)
  $('hit').style.opacity = K.hurt > 0 ? 1 : 0
}

// test / demo autopilot (?bot): walk to the nearest thing it can eat, step out of red rings, take the first card
function botSteer() {
  if (G.state === 'card') { if (performance.now() - G.cardAt > 700) $('cardList').querySelector('.card')?.click(); return }
  let fx = 0, fz = 0
  for (const s of shells) { const dx = K.x - s.x1, dz = K.z - s.z1, d = Math.hypot(dx, dz); if (d < s.r + 0.5 && s.t / s.T > 0.35) { fx += dx / (d + 0.01); fz += dz / (d + 0.01) } }
  if (!fx && !fz) {
    let best = null, bd = 1e9
    for (const o of [...objs, ...army]) {
      if (!o.alive || o.tier > K.L + (o.city && o.tier > 2 ? 1 : 0)) continue
      const d = Math.hypot(o.x - K.x, o.z - K.z) - o.tier * 1.5 - (o === tvObj ? 40 : 0)
      if (d < bd) { bd = d; best = o }
    }
    if (best) { fx = best.x - K.x; fz = best.z - K.z }
  }
  const l = Math.hypot(fx, fz); if (l < 0.01) { stick.on = false; return }
  stick.on = true; stick.dx = (fx / l) * 45; stick.dy = (fz / l) * 45
}

// ---------- loop ----------
let last = performance.now(), frames = 0, slowFrames = 0
function loop(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; frames++; if (rdt > 1 / 30 + 0.002) slowFrames++
  const dt = rdt * G.speed
  if (G.bot && (G.state === 'play' || G.state === 'card')) botSteer()
  if (G.state === 'play') {
    G.t += dt; G.left -= dt
    const m = Math.hypot(stick.dx, stick.dy), moving = stick.on && m > 8
    K.step = moving ? K.step + dt : 0
    if (moving) {
      const sp = (3.2 + K.R * 1.3) * (1 + 0.25 * K.cards.speed) * Math.min(1, m / 40) * dt
      K.x += (stick.dx / m) * sp; K.z += (stick.dy / m) * sp; K.a = Math.atan2(stick.dy, stick.dx)
      if ((K.stompT += dt) > 0.85) { K.stompT = 0; stomp() }
    }
    // touch: eat or crush what fits, bump into what does not
    const reach = K.R * 0.6 * K.cards.mouth
    for (const o of [...objs, ...army]) {
      if (!o.alive) continue
      if (o.tier <= K.L) { if (touching(o, o.tier <= 2 ? reach : 0) && (o.kind !== 'heli' || K.L >= 4)) destroy(o, 'eat') }
      else if (o.city && o.tier >= 3 && touching(o)) {
        const cx = Math.max(o.x - o.hw, Math.min(K.x, o.x + o.hw)), cz = Math.max(o.z - o.hd, Math.min(K.z, o.z + o.hd))
        let dx = K.x - cx, dz = K.z - cz, d = Math.hypot(dx, dz); if (d < 0.001) { dx = K.x - o.x; dz = K.z - o.z; d = Math.hypot(dx, dz) || 1 }
        const push = K.R * 0.85 - d; if (push > 0) { K.x += (dx / d) * push; K.z += (dz / d) * push }
        if (G.lockPop <= 0 && o.tier > K.L + 1) { G.lockPop = 1.2; popText(o.x, 3, o.z, TEXT.need(o.tier), 'lock') }
      }
    }
    G.lockPop -= dt
    K.x = Math.max(-EDGE, Math.min(EDGE, K.x)); K.z = Math.max(-EDGE, Math.min(EDGE, K.z))
    if (K.cards.fire && (K.fireT -= dt) <= 0) { K.fireT = Math.max(0.9, 2.4 - 0.35 * K.cards.fire); breathe() }
    if (K.cards.tail && (K.tailT -= dt) <= 0) { K.tailT = Math.max(1.2, 3.2 - 0.4 * K.cards.tail); swipe() }
    stepCity(dt); stepArmy(dt)
    if (K.L < 7 && K.mass >= NEED[K.L]) levelUp()
    if (K.hp <= 0 || G.left <= 0) finish()
    else if (G.tvDown && (G.end += dt) > 1.5) finish()
  }
  stepChunks(dt); stepBooms(dt); stepFalls(dt); stepFlames(dt)
  K.hurt = Math.max(0, K.hurt - rdt)
  // kaiju look: grow smoothly, waddle, tail swipe spin
  K.R += (K.Rt - K.R) * Math.min(1, rdt * 4)
  const bob = K.step > 0 ? Math.abs(Math.sin(K.step * 7.4)) : 0
  kaiju.scale.setScalar(K.R); kaiju.position.set(K.x, bob * 0.12 * K.R, K.z)
  if (K.spin > 0) { K.spin -= rdt; kaiju.rotation.y = -K.a + (1 - K.spin / 0.45) * Math.PI * 2 } else kaiju.rotation.y = -K.a
  kBody.scale.set(1 + bob * 0.05, 0.9 - bob * 0.06, 1 + bob * 0.05)
  feet[0].position.y = 0.2 + Math.max(0, Math.sin(K.step * 7.4)) * 0.25; feet[1].position.y = 0.2 + Math.max(0, -Math.sin(K.step * 7.4)) * 0.25
  tail.rotation.y = Math.sin(G.t * 4) * 0.4
  stepCamera(rdt)
  renderer.render(scene, camera)
  hud()
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)

// test hooks (tools/check.mjs)
window.__k = {
  start: () => $('title').dispatchEvent(new Event('pointerdown')),
  bot: (on = true) => { G.bot = on },
  speed: (s) => { G.speed = s },
  info: () => ({ state: G.state, L: K.L, mass: K.mass, hp: Math.round(K.hp), pct: pct(), left: Math.round(G.left), stars: stars(), tv: G.tvDown, army: army.filter((a) => a.alive).length, cards: Object.entries(K.cards).filter(([, v]) => v).map(([k, v]) => k + v).join(' '), frames, slowFrames, calls: renderer.info.render.calls, objs: objs.filter((o) => o.alive).length, total: cityTotal }),
}
