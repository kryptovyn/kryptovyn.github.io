// Boo House (장난 유령), one-stage prototype.
// A round little ghost possesses things in a house (tap) and shakes or throws them (drag, flick) to scare the guests out.
// Every guest has one weak kind of thing (x2 fear); the same thing used again scares less until it rests.
// From 0:30 an exorcist walks the house with a lantern: a possessed thing held in its light too long throws the ghost out.
// Logic is 2D on the floor (x, z; screen right = +x, screen down = +z), heights only for throwing; the look is 3D toon.
import * as THREE from './vendor/three.module.min.js'

const Q = new URLSearchParams(location.search)
const LANG = (Q.get('lang') || navigator.language || 'en').startsWith('ko') ? 'ko' : 'en'
const TEXT = {
  ko: {
    tap: '탭해서 시작', hint1: '물건을 눌러 씌기', hint2: '끌어서 흔들기 · 휙 던지기', out: '쫓아냄', win: '다 쫓아냄!', lose: '퇴마됨', timeup: '시간 끝', retry: '다시 하기',
    res: (n) => `손님 ${n}/3 쫓아냄`, goal: '목표: 손님 3명 쫓아내기', banner: '손님 3명을 쫓아내라!', weak2: '약점 ×2',
    steps: ['👆 물건을 눌러 씌기', '👋 손님 앞에서 흔들기 · 던지기', '🍳 머리 위 그림 = 약점 물건(2배)'], exoHmm: '흠…?', exoGot: '찾았다!',
    voices: [
      { low: ['방금 뭐지?', '기분 탓…'], mid: ['꺅!', '엄마야!'], high: ['집에 갈래', '으아앙!'], run: '엄마아아!' },
      { low: ['별거 아니네', '바람이겠지'], mid: ['어… 어?', '잠깐만'], high: ['안 무서… 으악!', '이건 반칙'], run: '나 먼저 간다!' },
      { low: ['진동 현상', '미세 지진'], mid: ['설명 불가', '데이터 오류?'], high: ['과학이 졌다', '논문 취소!'], run: '연구 중단!' },
    ], bored: '시큰둥', exo: '퇴마사 등장!', caught: '들킴!', dizzy: '어질어질', weak: '약점!',
  },
  en: {
    tap: 'Tap to start', hint1: 'Tap a thing to possess it', hint2: 'Drag to shake, flick to throw', out: 'out', win: 'All scared off!', lose: 'Exorcised', timeup: "Time's up", retry: 'Retry',
    res: (n) => `${n}/3 guests scared off`, goal: 'Goal: scare 3 guests out', banner: 'Scare all 3 guests out!', weak2: 'Weak spot x2',
    steps: ['👆 Tap a thing to possess it', '👋 Shake or throw it at guests', '🍳 Icon on a head = weak spot (x2)'], exoHmm: 'Hmm...?', exoGot: 'Gotcha!',
    voices: [
      { low: ['What was that?', 'Just me...'], mid: ['Eek!', 'Mommy!'], high: ['I want home', 'Waaah!'], run: 'MOMMY!' },
      { low: ['No big deal', 'Just the wind'], mid: ['Uh... huh?', 'Wait a sec'], high: ['Not scared... AAH!', 'Unfair!'], run: 'Every man for himself!' },
      { low: ['Vibration, obviously', 'Tiny quake'], mid: ['Unexplained...', 'Data error?'], high: ['Science lost', 'Paper retracted!'], run: 'Study cancelled!' },
    ], bored: 'Meh', exo: 'Exorcist!', caught: 'Caught!', dizzy: 'Dizzy', weak: 'Weak spot!',
  },
}[LANG]
const KIND_ICON = { kitchen: '🍳', toy: '🧸', light: '💡', furn: '🪑' }
const $ = (id) => document.getElementById(id)

// ---------- renderer / scene ----------
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x2a2f4e)
const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 200)
scene.add(new THREE.HemisphereLight(0xfff6ea, 0x7a6f9a, 1.9))
const sun = new THREE.DirectionalLight(0xffe9cc, 1.9)
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 })
sun.position.set(-6, 20, 10); scene.add(sun)

const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const matCache = new Map()
const toon = (c, extra = {}) => { const k = c + JSON.stringify(extra, (key, v) => (v && v.isTexture ? v.uuid : v)); if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...extra })); return matCache.get(k) }
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1d2538, side: THREE.BackSide })
function mesh(geo, color, x = 0, y = 0, z = 0, parent = scene, extra, shadow = true) {
  const m = new THREE.Mesh(geo, toon(color, extra)); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m
}
function outline(m, s = 1.07) { const o = new THREE.Mesh(m.geometry, outlineMat); o.scale.setScalar(s); m.add(o); return m }
const SPH = new THREE.SphereGeometry(1, 20, 14), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 16), CONE = new THREE.ConeGeometry(1, 1, 16)
const box = (p, c, x, y, z, w, h, d, o = true) => { const m = mesh(BOX, c, x, y, z, p); m.scale.set(w, h, d); if (o) outline(m, 1.04); return m }
const ball = (p, c, x, y, z, sx, sy = sx, sz = sx, o = true) => { const m = mesh(SPH, c, x, y, z, p); m.scale.set(sx, sy, sz); if (o) outline(m); return m }
const cyl = (p, c, x, y, z, r, h, o = true) => { const m = mesh(CYL, c, x, y, z, p); m.scale.set(r, h, r); if (o) outline(m, 1.05); return m }
function canvasTex(draw, w = 64, h = 64, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; return t
}

// ---------- room ----------
const RX = 5, RZ = 8, DOOR = { x: 3.2, z: -7.7 }
const SURF = [] // flat tops things can rest on: { x0, x1, z0, z1, top }
const topAt = (x, z, y = 99) => { let t = 0; for (const s of SURF) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1 && s.top <= y + 0.08 && s.top > t) t = s.top; return t }
const surf = (x, z, w, d, top) => SURF.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top })
{
  const planks = canvasTex((g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6d3bd'; for (let i = 0; i < 4; i++) g.fillRect(0, i * 16, w, 2); g.fillRect(20, 2, 2, 14); g.fillRect(50, 18, 2, 14); g.fillRect(8, 34, 2, 14); g.fillRect(40, 50, 2, 14) }, 64, 64, 5, 8)
  const floor = mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), 0xd9a873, 0, 0, 0, scene, { map: planks }); floor.rotation.x = -Math.PI / 2
  const paper = canvasTex((g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#e3dcf2'; g.fillRect(0, 0, 10, h); g.fillRect(32, 0, 10, h) }, 64, 64, 8, 2)
  box(scene, 0xb9c7f0, 0, 1.6, -RZ - 0.15, RX * 2 + 0.6, 3.2, 0.3, false).material = toon(0xb9c7f0, { map: paper })
  box(scene, 0xa7b4e2, -RX - 0.15, 1.1, 0, 0.3, 2.2, RZ * 2, false); box(scene, 0xa7b4e2, RX + 0.15, 1.1, 0, 0.3, 2.2, RZ * 2, false)
  box(scene, 0x8a5a3c, 0, 0.12, RZ + 0.1, RX * 2 + 0.6, 0.24, 0.2, false)
  // door (opens when a guest runs out) and a night window
  const door = box(scene, 0x8a5a3c, DOOR.x, 1.2, -RZ + 0.03, 1.4, 2.4, 0.12); ball(door, 0xffd24a, 0.35, -0.02, 0.8, 0.06, 0.06, 0.3, false); scene.userData.door = door
  box(scene, 0x223061, -2.6, 2.0, -RZ + 0.02, 1.8, 1.2, 0.06); ball(scene, 0xfff3b0, -2.2, 2.2, -RZ + 0.08, 0.22, 0.22, 0.05, false).material = toon(0xfff3b0, { emissive: 0xfff3b0, emissiveIntensity: 0.8 })
  const rug = mesh(new THREE.CircleGeometry(2.2, 32), 0xe58fa8, 0, 0.01, 2.6); rug.rotation.x = -Math.PI / 2; rug.scale.set(1, 0.7, 1)
  // kitchen counter + fridge (left wall, top)
  box(scene, 0xf2efe8, -4.4, 0.5, -4.9, 1.2, 1.0, 3.8); box(scene, 0x9a6b4c, -4.4, 1.02, -4.9, 1.26, 0.06, 3.86, false); surf(-4.4, -4.9, 1.2, 3.8, 1.06)
  box(scene, 0xdfe8ef, -4.4, 1.15, -7.3, 1.1, 2.3, 1.0); box(scene, 0xb6c3cf, -3.85, 1.5, -7.0, 0.05, 0.5, 0.08, false)
  // dining table
  box(scene, 0xb07a52, -1.6, 0.8, -3.6, 2.2, 0.12, 1.4); for (const [a, b] of [[-0.95, -0.55], [0.95, -0.55], [-0.95, 0.55], [0.95, 0.55]]) box(scene, 0x8a5a3c, -1.6 + a, 0.38, -3.6 + b, 0.14, 0.76, 0.14, false); surf(-1.6, -3.6, 2.2, 1.4, 0.86)
  // bookshelf (back wall)
  box(scene, 0x9a6b4c, -0.4, 1.1, -7.65, 2.2, 2.2, 0.7); for (const y of [0.6, 1.3]) box(scene, 0x7a4f35, -0.4, y, -7.28, 2.0, 0.06, 0.05, false)
  for (let i = 0; i < 8; i++) box(scene, [0xe85a5a, 0x5a8ae8, 0xf2c14a, 0x6cc27a][i % 4], -1.25 + i * 0.24, 0.85 + (i > 3 ? 0.7 : 0), -7.4, 0.18, 0.42, 0.3, false)
  surf(-0.4, -7.65, 2.2, 0.7, 2.2)
  // tv stand, sofa, bed
  box(scene, 0x6b4a3a, -4.5, 0.3, 2.2, 0.9, 0.6, 2.0); surf(-4.5, 2.2, 0.9, 2.0, 0.6)
  box(scene, 0x6f8fd8, 3.9, 0.3, 2.2, 1.3, 0.6, 2.8); box(scene, 0x5f7fc8, 4.45, 0.85, 2.2, 0.35, 1.0, 2.8); box(scene, 0x5f7fc8, 3.9, 0.55, 0.85, 1.3, 0.5, 0.3); box(scene, 0x5f7fc8, 3.9, 0.55, 3.55, 1.3, 0.5, 0.3); surf(3.8, 2.2, 1.1, 2.4, 0.6)
  box(scene, 0xf4f0f8, 3.4, 0.3, 6.2, 2.4, 0.6, 3.2); box(scene, 0x9a6b4c, 3.4, 0.6, 4.55, 2.5, 1.2, 0.14); box(scene, 0x8fd0c0, 3.4, 0.62, 6.8, 2.42, 0.08, 2.0, false); surf(3.4, 6.2, 2.4, 3.2, 0.66)
  for (const [x, z, c] of [[-4.4, 6.9, 0x6cc27a], [4.3, -6.9, 0x6cc27a]]) { cyl(scene, 0xc9784a, x, 0.3, z, 0.35, 0.6); ball(scene, c, x, 1.0, z, 0.55, 0.6, 0.55) }
}

// ---------- props: everything the ghost can possess ----------
const props = []
function prop(kind, name, x, z, r, h, opt, build) {
  const g = new THREE.Group(); build(g); const y = topAt(x, z); g.position.set(x, y, z); scene.add(g)
  const heavy = !!opt.heavy
  const o = { kind, name, g, x, y, z, vx: 0, vy: 0, vz: 0, r, h, heavy, brk: !!opt.brk, speed: heavy ? 4.2 : 8.5, scare: heavy ? 1.5 : 1, habit: 1, state: 'rest', alive: true, spin: 0, thrown: false, hits: new Set(), landed: false }
  props.push(o); return o
}
// kitchen
prop('kitchen', 'pot', -4.4, -5.8, 0.42, 0.6, {}, (g) => { cyl(g, 0x9aa3b0, 0, 0.25, 0, 0.38, 0.5); cyl(g, 0x7d8694, 0, 0.53, 0, 0.4, 0.06, false); box(g, 0x4a4f5a, 0, 0.62, 0, 0.12, 0.1, 0.12, false); box(g, 0x4a4f5a, 0.46, 0.38, 0, 0.14, 0.06, 0.1, false); box(g, 0x4a4f5a, -0.46, 0.38, 0, 0.14, 0.06, 0.1, false) })
prop('kitchen', 'plates', -4.4, -4.2, 0.4, 0.4, { brk: true }, (g) => { for (let i = 0; i < 4; i++) cyl(g, i % 2 ? 0xffffff : 0xdff0ff, 0, 0.05 + i * 0.09, 0, 0.38, 0.07, i === 0) })
prop('kitchen', 'kettle', -2.2, -3.6, 0.36, 0.6, {}, (g) => { ball(g, 0xe86a5a, 0, 0.3, 0, 0.34, 0.3, 0.34); const s = mesh(CONE, 0xe86a5a, 0, 0.38, 0.38, g); s.scale.set(0.08, 0.3, 0.08); s.rotation.x = 1.1; ball(g, 0x4a4f5a, 0, 0.62, 0, 0.08, 0.06, 0.08, false) })
prop('kitchen', 'cup', -1.0, -3.8, 0.24, 0.36, { brk: true }, (g) => { cyl(g, 0xfff4d6, 0, 0.17, 0, 0.18, 0.34); const hd = mesh(new THREE.TorusGeometry(0.1, 0.03, 8, 16), 0xfff4d6, 0.22, 0.18, 0, g); hd.rotation.y = Math.PI / 2 })
prop('kitchen', 'pan', -4.4, -3.3, 0.42, 0.2, {}, (g) => { cyl(g, 0x3a3f4a, 0, 0.06, 0, 0.36, 0.1); box(g, 0x8a5a3c, 0, 0.08, 0.62, 0.1, 0.07, 0.55, false) })
// toys
prop('toy', 'teddy', 3.9, 6.8, 0.42, 0.9, {}, (g) => { ball(g, 0xb97a4a, 0, 0.3, 0, 0.36, 0.32, 0.32); ball(g, 0xb97a4a, 0, 0.72, 0, 0.27); ball(g, 0xb97a4a, 0.2, 0.95, 0, 0.09); ball(g, 0xb97a4a, -0.2, 0.95, 0, 0.09); ball(g, 0xf0d0a8, 0, 0.66, 0.22, 0.1, 0.08, 0.06, false); ball(g, 0x1d2538, 0.09, 0.78, 0.23, 0.035, 0.035, 0.03, false); ball(g, 0x1d2538, -0.09, 0.78, 0.23, 0.035, 0.035, 0.03, false) })
prop('toy', 'ball', 1.2, 3.8, 0.34, 0.68, {}, (g) => { ball(g, 0xff5a6a, 0, 0.34, 0, 0.34); const b = mesh(new THREE.TorusGeometry(0.34, 0.05, 8, 24), 0xffe25a, 0, 0.34, 0, g); b.rotation.x = Math.PI / 2 })
prop('toy', 'duck', 2.6, 7.2, 0.32, 0.6, {}, (g) => { ball(g, 0xffd94a, 0, 0.2, 0, 0.3, 0.22, 0.26); ball(g, 0xffd94a, 0, 0.45, 0.1, 0.17); ball(g, 0xff9a3a, 0, 0.43, 0.27, 0.08, 0.04, 0.08, false); ball(g, 0x1d2538, 0.07, 0.5, 0.24, 0.03, 0.03, 0.02, false); ball(g, 0x1d2538, -0.07, 0.5, 0.24, 0.03, 0.03, 0.02, false) })
prop('toy', 'robot', -1.6, 6.4, 0.38, 0.95, {}, (g) => { box(g, 0xa9b6c8, 0, 0.32, 0, 0.5, 0.5, 0.36); box(g, 0xc8d3e2, 0, 0.75, 0, 0.36, 0.3, 0.3); ball(g, 0xff5a5a, 0, 0.98, 0, 0.06, 0.06, 0.06, false); box(g, 0x5ad2ff, 0, 0.76, 0.16, 0.24, 0.08, 0.02, false) })
// lights
const glow = (c) => toon(c, { emissive: c, emissiveIntensity: 0.7 })
prop('light', 'lamp', 4.4, -0.1, 0.42, 1.9, {}, (g) => { cyl(g, 0x5a4a3a, 0, 0.04, 0, 0.3, 0.08, false); cyl(g, 0x5a4a3a, 0, 0.75, 0, 0.04, 1.4); const s = mesh(CONE, 0xfff0b0, 0, 1.62, 0, g); s.scale.set(0.42, 0.5, 0.42); s.material = glow(0xfff0b0); outline(s) })
prop('light', 'candle', -1.6, -3.2, 0.22, 0.6, {}, (g) => { cyl(g, 0xfff8ee, 0, 0.18, 0, 0.1, 0.36); const f = ball(g, 0xffb02a, 0, 0.44, 0, 0.06, 0.1, 0.06, false); f.material = glow(0xffb02a); cyl(g, 0xd8b85a, 0, 0.02, 0, 0.18, 0.04, false) })
prop('light', 'tv', -4.5, 2.2, 0.6, 0.9, { heavy: true }, (g) => { box(g, 0x30343f, 0, 0.42, 0, 0.5, 0.8, 1.3); const s = box(g, 0x7fd8ff, 0.26, 0.44, 0, 0.02, 0.62, 1.12, false); s.material = glow(0x7fd8ff) })
prop('light', 'desk lamp', 0.2, -7.6, 0.3, 0.6, {}, (g) => { cyl(g, 0x4a7fd0, 0, 0.03, 0, 0.18, 0.06, false); cyl(g, 0x4a7fd0, 0, 0.25, 0, 0.03, 0.44); const s = ball(g, 0xfff0b0, 0, 0.52, 0.06, 0.16, 0.12, 0.16); s.material = glow(0xfff0b0) })
// furniture
prop('furn', 'chair', -1.6, -5.0, 0.5, 1.3, { heavy: true }, (g) => { box(g, 0xc98a5a, 0, 0.5, 0, 0.75, 0.1, 0.7); box(g, 0xc98a5a, 0, 0.95, -0.32, 0.75, 0.8, 0.08); for (const [a, b] of [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.28], [0.3, 0.28]]) box(g, 0x8a5a3c, a, 0.24, b, 0.08, 0.48, 0.08, false) })
prop('furn', 'vase', -1.2, -7.6, 0.28, 0.75, { brk: true }, (g) => { ball(g, 0x4a8ae0, 0, 0.26, 0, 0.26, 0.26, 0.26); cyl(g, 0x4a8ae0, 0, 0.56, 0, 0.1, 0.24); ball(g, 0xff7aa8, 0, 0.74, 0, 0.12, 0.1, 0.12, false) })
prop('furn', 'stool', 1.6, -1.0, 0.36, 0.6, {}, (g) => { cyl(g, 0xe0a85a, 0, 0.55, 0, 0.34, 0.1); for (let i = 0; i < 3; i++) { const a = i * 2.1; box(g, 0x8a5a3c, Math.cos(a) * 0.22, 0.25, Math.sin(a) * 0.22, 0.07, 0.5, 0.07, false) } })
prop('furn', 'broom', 4.4, -5.6, 0.3, 1.6, {}, (g) => { cyl(g, 0xc98a5a, 0, 0.95, 0, 0.04, 1.3); const b = mesh(CONE, 0xf2d06a, 0, 0.18, 0, g); b.scale.set(0.28, 0.36, 0.14); b.rotation.x = Math.PI; outline(b) })
prop('furn', 'clock', -3.2, 7.0, 0.5, 2.1, { heavy: true }, (g) => { box(g, 0x8a5a3c, 0, 1.0, 0, 0.8, 2.0, 0.5); cyl(g, 0xfff8ee, 0, 1.55, 0.26, 0.28, 0.04, false).rotation.x = Math.PI / 2; box(g, 0x1d2538, 0, 1.6, 0.29, 0.03, 0.18, 0.01, false); box(g, 0xf2c14a, 0, 0.7, 0.26, 0.12, 0.5, 0.02, false) })

// ---------- ghost ----------
const ghostG = new THREE.Group(); scene.add(ghostG)
{
  const body = ball(ghostG, 0xf6f4ff, 0, 0.5, 0, 0.5, 0.56, 0.5); body.material = toon(0xf6f4ff, { emissive: 0x8070c0, emissiveIntensity: 0.15 })
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ball(ghostG, 0xf6f4ff, Math.cos(a) * 0.33, 0.1, Math.sin(a) * 0.33, 0.17, 0.2, 0.17, false).material = body.material }
  ball(ghostG, 0x1d2538, 0.16, 0.62, 0.42, 0.07, 0.1, 0.05, false); ball(ghostG, 0x1d2538, -0.16, 0.62, 0.42, 0.07, 0.1, 0.05, false)
  ball(ghostG, 0xff9ab8, 0.28, 0.48, 0.38, 0.07, 0.04, 0.03, false); ball(ghostG, 0xff9ab8, -0.28, 0.48, 0.38, 0.07, 0.04, 0.03, false)
}
const ghost = { x: 0, y: 1.6, z: 1.5, state: 'free', fx: 0, fz: 0, t: 0, to: null }
// eyes that sit on the possessed thing
const eyes = new THREE.Group()
for (const s of [-1, 1]) { ball(eyes, 0xffffff, s * 0.13, 0, 0, 0.11, 0.13, 0.06, false); ball(eyes, 0x1d2538, s * 0.13, -0.01, 0.04, 0.06, 0.08, 0.03, false) }
const aura = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 36), new THREE.MeshBasicMaterial({ color: 0xb48cff, transparent: true, opacity: 0.7, depthWrite: false })); aura.rotation.x = -Math.PI / 2; aura.visible = false; scene.add(aura)
let held = null
const sugRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 36), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.9, depthWrite: false })); sugRing.rotation.x = -Math.PI / 2; sugRing.visible = false; scene.add(sugRing)
let suggest = null
function pickSuggest() {
  let bd = 1e9
  for (const o of props) for (const g of guests) { const d = Math.hypot(o.x - g.x, o.z - g.z) + (o.heavy ? 2 : 0); if (d < bd) { bd = d; suggest = o } }
}

// ---------- guests ----------
const POI = [
  { x: -3.3, z: -6.4, a: Math.PI }, { x: -3.2, z: -4.4, a: Math.PI }, { x: -1.6, z: -2.3, a: -Math.PI / 2 }, { x: -0.4, z: -6.5, a: -Math.PI / 2 },
  { x: 2.6, z: 2.2, a: Math.PI }, { x: 1.4, z: 6.2, a: 0 }, { x: 0, z: 5.0, a: Math.PI / 2 }, { x: -2.6, z: 2.2, a: Math.PI }, { x: 1.2, z: -4.6, a: Math.PI / 2 },
]
const guests = []
function makeGuest(shirt, hair, weak, poi, voice) {
  const g = new THREE.Group(); scene.add(g)
  const body = ball(g, shirt, 0, 0.6, 0, 0.5, 0.58, 0.48)
  ball(g, 0xffe0c4, 0, 1.38, 0, 0.4, 0.38, 0.38)
  const hairM = ball(g, hair, 0, 1.58, -0.06, 0.41, 0.26, 0.38, false)
  const eL = ball(g, 0x1d2538, 0.14, 1.42, 0.34, 0.06, 0.08, 0.04, false), eR = ball(g, 0x1d2538, -0.14, 1.42, 0.34, 0.06, 0.08, 0.04, false)
  const mouth = ball(g, 0x8a2a3a, 0, 1.27, 0.36, 0.06, 0.03, 0.03, false)
  ball(g, 0x3a3f5a, 0.2, 0.1, 0.05, 0.16, 0.1, 0.2, false); ball(g, 0x3a3f5a, -0.2, 0.1, 0.05, 0.16, 0.1, 0.2, false)
  const tag = document.createElement('div'); tag.className = 'tag'; tag.innerHTML = `<span class="ic">${KIND_ICON[weak]}</span><span class="fb"><i></i></span>`; $('tags').appendChild(tag)
  const p = POI[poi]
  const o = { g, body, hairM, eL, eR, mouth, tag, bar: tag.querySelector('i'), weak, voice: TEXT.voices[voice], said: '', x: p.x, z: p.z, a: p.a, poi, state: 'idle', t: 1 + Math.random() * 3, fear: 0, calm: 9, hop: 0, vy: 0, notice: 0, tx: 0, tz: 0, spd: 1.3, src: null }
  guests.push(o); return o
}
{
  const kinds = ['kitchen', 'toy', 'light', 'furn'].sort(() => Math.random() - 0.5)
  makeGuest(0xff8a5a, 0x5a3a2a, kinds[0], 1, 0); makeGuest(0x6cc27a, 0x1d2538, kinds[1], 4, 1); makeGuest(0xb48cff, 0xf2c14a, kinds[2], 6, 2)
}
const active = (g) => g.state !== 'flee' && g.state !== 'out'

// ---------- exorcist ----------
let exo = null
function spawnExo() {
  const g = new THREE.Group(); scene.add(g)
  ball(g, 0x5a3a8a, 0, 0.62, 0, 0.55, 0.62, 0.52); ball(g, 0xffe0c4, 0, 1.4, 0, 0.36)
  const hat = mesh(CONE, 0x3a2a5a, 0, 1.95, 0, g); hat.scale.set(0.42, 0.7, 0.42); outline(hat)
  ball(g, 0x1d2538, 0.12, 1.44, 0.32, 0.05, 0.03, 0.03, false); ball(g, 0x1d2538, -0.12, 1.44, 0.32, 0.05, 0.03, 0.03, false)
  ball(g, 0xffffff, 0, 1.2, 0.3, 0.2, 0.14, 0.1, false) // beard
  const lantern = ball(g, 0xfff0a0, 0.45, 0.9, 0.45, 0.16, 0.2, 0.16); lantern.material = glow(0xfff0a0)
  const fanG = new THREE.Group(); scene.add(fanG)
  const fan = new THREE.Mesh(new THREE.CircleGeometry(EXO_R, 24, -EXO_HALF, EXO_HALF * 2), new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.32, depthWrite: false }))
  fan.rotation.x = -Math.PI / 2; fan.position.y = 0.04; fanG.add(fan)
  exo = { g, fanG, fan, x: DOOR.x, z: DOOR.z + 0.6, a: Math.PI / 2, look: Math.PI / 2, state: 'walk', tx: 0, tz: 0, t: 0, sus: 0, stun: 0, cool: 0, hits: 0 }
  pickExoTarget(); popText(DOOR.x, 2.6, DOOR.z + 1, TEXT.exo, 'bad'); sfx('bell'); openDoor()
}
const EXO_R = 4.6, EXO_HALF = 0.42
function inCone(e, x, z) {
  if (!e || e.stun > 0) return false
  const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d > EXO_R || d < 0.01) return d < 0.9
  let da = Math.atan2(dz, dx) - e.look; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) < EXO_HALF
}
let noise = null
function pickExoTarget() {
  if (noise && G.t - noise.t < 7) { exo.tx = noise.x; exo.tz = noise.z; noise = null; return }
  const p = POI[Math.floor(Math.random() * POI.length)]; exo.tx = p.x + (Math.random() - 0.5); exo.tz = p.z + (Math.random() - 0.5)
}

// ---------- effects ----------
const chunks = []
function burst(x, y, z, colors, n, power, size = 0.18) {
  for (let i = 0; i < n; i++) {
    if (chunks.length > 160) scene.remove(chunks.shift().m)
    const s = size * (0.6 + Math.random() * 0.9), m = mesh(BOX, colors[i % colors.length], x, y, z, scene, undefined, false)
    m.scale.setScalar(s); m.rotation.set(Math.random() * 6, Math.random() * 6, 0)
    const a = Math.random() * Math.PI * 2, sp = power * (0.3 + Math.random() * 0.7)
    chunks.push({ m, s, life: 2.2, vx: Math.cos(a) * sp, vy: power * (0.6 + Math.random() * 0.7), vz: Math.sin(a) * sp, rx: (Math.random() - 0.5) * 12 })
  }
}
function stepChunks(dt) {
  for (let i = chunks.length - 1; i >= 0; i--) {
    const c = chunks[i], p = c.m.position
    c.vy -= 22 * dt; p.x += c.vx * dt; p.y += c.vy * dt; p.z += c.vz * dt; c.m.rotation.x += c.rx * dt
    if (p.y < c.s / 2 && c.vy < 0) { p.y = c.s / 2; c.vy *= -0.3; c.vx *= 0.5; c.vz *= 0.5; c.rx *= 0.5 }
    if ((c.life -= dt) < 0.5) c.m.scale.setScalar(Math.max(0.001, c.s * c.life / 0.5))
    if (c.life <= 0) { scene.remove(c.m); chunks.splice(i, 1) }
  }
}
const booms = [], RING = new THREE.RingGeometry(0.8, 1, 36)
function boom(x, y, z, r, color = 0xffffff, T = 0.35) {
  const m = new THREE.Mesh(RING, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }))
  m.position.set(x, y, z); m.rotation.x = -Math.PI / 2; scene.add(m); booms.push({ m, t: 0, r, T })
}
function stepBooms(dt) {
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i], k = Math.min(1, (b.t += dt) / b.T); b.m.scale.setScalar(b.r * (0.3 + 0.9 * Math.sqrt(k))); b.m.material.opacity = 0.8 * (1 - k)
    if (k >= 1) { scene.remove(b.m); b.m.material.dispose(); booms.splice(i, 1) }
  }
}
const v3 = new THREE.Vector3(), popBox = $('pops')
function popText(x, y, z, text, cls = '') {
  if (popBox.children.length > 20) popBox.firstChild.remove()
  v3.set(x, y, z).project(camera); if (v3.z > 1) return
  const b = document.createElement('b'); b.textContent = text; if (cls) b.className = cls
  b.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; b.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px'
  popBox.appendChild(b); setTimeout(() => b.remove(), 900)
}
let doorT = 0
function openDoor() { doorT = 1.4 }

// ---------- sound ----------
let ac = null, muted = Q.has('mute'), lastSfx = {}
function sfx(kind) {
  if (muted) return
  const now = performance.now(); if (now - (lastSfx[kind] || 0) < 70) return; lastSfx[kind] = now
  try { ac = ac || new AudioContext() } catch { return }
  const t = ac.currentTime, g = ac.createGain(); g.connect(ac.destination)
  const noiseS = (dur, f) => { const b = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; const s = ac.createBufferSource(); s.buffer = b; const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f; s.connect(fl).connect(g); s.start(t) }
  const tone = (f0, f1, dur, type = 'sine', at = 0) => { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t + at); o.frequency.exponentialRampToValueAtTime(f1, t + at + dur); o.connect(g); o.start(t + at); o.stop(t + at + dur) }
  if (kind === 'possess') { g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4); tone(300, 900, 0.35, 'triangle') }
  if (kind === 'rattle') { g.gain.setValueAtTime(0.08, t); noiseS(0.08, 3000) }
  if (kind === 'crash') { g.gain.setValueAtTime(0.4, t); noiseS(0.4, 1200); tone(200, 60, 0.25, 'square') }
  if (kind === 'shatter') { g.gain.setValueAtTime(0.35, t); noiseS(0.5, 6000); tone(2400, 1200, 0.2, 'triangle') }
  if (kind === 'boo') { g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); tone(700, 1400, 0.3, 'square') }
  if (kind === 'scream') { g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9); tone(500, 1600, 0.9, 'sawtooth') }
  if (kind === 'bell') { g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2); tone(880, 870, 1.2, 'sine'); tone(1320, 1310, 1.0, 'sine') }
  if (kind === 'hurt') { g.gain.setValueAtTime(0.35, t); noiseS(0.3, 900); tone(220, 90, 0.3, 'sawtooth') }
  if (kind === 'bonk') { g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); tone(400, 120, 0.2, 'square') }
  if (kind === 'win') { g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.8); tone(520, 530, 0.12, 'triangle'); tone(660, 670, 0.12, 'triangle', 0.12); tone(880, 1760, 0.4, 'triangle', 0.24) }
}

// ---------- game state ----------
const G = { state: 'title', t: 0, left: 120, shake: 0, speed: +(Q.get('speed') || 1), bot: Q.has('bot'), hp: 3, out: 0, stun: 0, end: 0, hurt: 0, expels: 0, scares: 0, hint: 0 }
const drag = { on: false, x: 0, z: 0 }

function possess(o) {
  if (!o || !o.alive || G.stun > 0 || held === o || ghost.state === 'fly') return
  if (held) { letGo(true); ghost.x = held.x; ghost.z = held.z; ghost.y = held.y + held.h * 0.5 }
  held = null; ghost.state = 'fly'; ghost.to = o; ghost.t = 0; ghost.fx = ghost.x; ghost.fz = ghost.z; ghostG.visible = true; eyes.removeFromParent(); aura.visible = false
}
function arrive(o) {
  held = o; ghost.state = 'in'; ghostG.visible = false; o.g.add(eyes); eyes.position.set(0, o.h * 0.6, o.r * 0.95 + 0.04); eyes.scale.setScalar(0.8 + o.r * 0.5)
  aura.visible = true; sfx('possess'); boom(o.x, o.y + 0.05, o.z, 1.2, 0xb48cff, 0.4)
  if (G.hint === 0) { G.hint = 1; $('hint').textContent = TEXT.hint2; $('hint').classList.remove('gone') }
}
function letGo(quiet) {
  const o = held; if (!o) return
  if (o.state === 'held') {
    const sp = Math.hypot(o.vx, o.vz)
    if (sp > 3 && !quiet) { const k = Math.min(1.7, 15 / sp); o.vx *= k; o.vz *= k; o.vy = 3 + sp * 0.25; o.thrown = true; o.spin = (Math.random() - 0.5) * 14; o.hits = new Set(); o.landed = false; if (G.hint === 1) { G.hint = 2; $('hint').classList.add('gone') } }
    else { o.vx *= 0.3; o.vz *= 0.3; o.vy = 0; o.thrown = false }
    o.state = 'fly'
  }
}
function expel() {
  const o = held; G.hp--; G.expels++; G.stun = 1.6; G.hurt = 0.5; G.shake = 0.6; sfx('hurt')
  popText(o.x, o.y + o.h + 0.8, o.z, TEXT.caught, 'bad')
  letGo(true); held = null; eyes.removeFromParent(); aura.visible = false
  ghost.state = 'free'; ghost.x = o.x; ghost.z = o.z; ghost.y = o.y + 1; ghostG.visible = true; drag.on = false
  if (G.hp <= 0) finish()
}

function fearOf(g, o) { return (g.weak === o.kind ? 2 : 1) * o.habit * o.scare }
function addFear(g, v, o) {
  if (!active(g)) return
  g.fear = Math.min(100, g.fear + v); g.calm = 0
  if (g.fear >= 100) flee(g)
}
function spike(g, amt, o) {
  if (!active(g)) return
  const v = amt * fearOf(g, o), weak = g.weak === o.kind
  o.habit = Math.max(0.15, o.habit * 0.5); G.scares++
  addFear(g, v, o)
  if (g.state === 'flee') return
  if (v >= 5) startle(g, o, weak)
  else popText(g.x, 2.3, g.z, TEXT.bored, 'dim')
}
function startle(g, o, weak) {
  g.state = 'startle'; g.t = 0.6; g.vy = 4.5; g.src = o; g.a = Math.atan2(o.z - g.z, o.x - g.x)
  // each guest has a voice: doubt while calm, shock in the middle, panic near the top (근거: speech/CONCEPTS 13 · 15 · 19 · 20 · 34)
  const set = g.fear < 35 ? g.voice.low : g.fear < 70 ? g.voice.mid : g.voice.high
  let line = set[Math.floor(Math.random() * set.length)]; if (line === g.said) line = set[(set.indexOf(line) + 1) % set.length]; g.said = line
  popText(g.x, 2.4, g.z, line, weak ? 'big' : ''); if (weak) setTimeout(() => popText(g.x, 3.1, g.z, TEXT.weak2, 'dim'), 250)
  sfx('boo')
}
function flee(g) {
  g.state = 'flee'; g.spd = 4.2; g.vy = 5; popText(g.x, 2.5, g.z, g.voice.run, 'big'); sfx('scream'); G.shake = 0.4
  for (const h of guests) if (h !== g && active(h) && Math.hypot(h.x - g.x, h.z - g.z) < 6) { h.fear = Math.min(99, h.fear + 8); h.calm = 0 }
}
const sees = (g, o) => {
  const dx = o.x - g.x, dz = o.z - g.z, d = Math.hypot(dx, dz); if (d < 2.2) return d; if (d > 6.5) return 0
  let da = Math.atan2(dz, dx) - g.a; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) < 1.3 ? d : 0
}
function land(o, sp) {
  noise = { x: o.x, z: o.z, t: G.t }; G.shake = Math.min(0.8, G.shake + 0.15 + (o.heavy ? 0.25 : 0)); boom(o.x, o.y + 0.05, o.z, 1.4 + o.r)
  if (o.brk && sp > 5.5) { shatter(o); return }
  sfx('crash')
  for (const g of guests) if (active(g) && Math.hypot(g.x - o.x, g.z - o.z) < 3.2) spike(g, 7, o)
}
function shatter(o) {
  o.alive = false; scene.remove(o.g); sfx('shatter'); burst(o.x, o.y + 0.3, o.z, o.kind === 'furn' ? [0x4a8ae0, 0xff7aa8, 0xffffff] : [0xffffff, 0xdff0ff, 0xfff4d6], 16, 5)
  for (const g of guests) if (active(g) && Math.hypot(g.x - o.x, g.z - o.z) < 4) spike(g, 12, o)
  if (held === o) { held = null; eyes.removeFromParent(); aura.visible = false; ghost.state = 'free'; ghost.x = o.x; ghost.z = o.z; ghost.y = 1.4; ghostG.visible = true; drag.on = false }
}
function hitGuest(o, g) {
  o.hits.add(g); spike(g, 12, o); g.state = active(g) ? 'fall' : g.state; if (g.state === 'fall') g.t = 1.1
  sfx('bonk'); G.shake = Math.min(0.8, G.shake + 0.3); o.vx *= -0.35; o.vz *= -0.35; noise = { x: o.x, z: o.z, t: G.t }
}

// ---------- update: props ----------
function stepProps(dt) {
  for (const o of props) {
    if (!o.alive) continue
    if (o === held && ghost.state === 'in' && drag.on) {
      o.state = 'held'
      let dx = drag.x - o.x, dz = drag.z - o.z
      const want = Math.min(o.speed, Math.hypot(dx, dz) * 9), d = Math.hypot(dx, dz) || 1
      const k = Math.min(1, dt * 14); o.vx += ((dx / d) * want - o.vx) * k; o.vz += ((dz / d) * want - o.vz) * k
      o.x += o.vx * dt; o.z += o.vz * dt
      const ty = Math.max(0.9, topAt(o.x, o.z) + 0.25); o.y += (ty - o.y) * Math.min(1, dt * 8)
      const sp = Math.hypot(o.vx, o.vz)
      o.g.rotation.z = Math.sin(G.t * 28) * 0.18 * Math.min(1, sp / 3) + o.vx * 0.04; o.g.rotation.x = o.vz * 0.05
    } else if (o.state === 'fly') {
      o.vy -= 22 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.g.rotation.y += o.spin * dt
      if (Math.abs(o.x) > RX - o.r) { o.x = Math.sign(o.x) * (RX - o.r); o.vx *= -0.5 }
      if (o.z < -RZ + o.r) { o.z = -RZ + o.r; o.vz *= -0.5 } else if (o.z > RZ - o.r) { o.z = RZ - o.r; o.vz *= -0.5 }
      if (o.thrown) {
        for (const g of guests) if (active(g) && !o.hits.has(g) && o.y < 1.9 && Math.hypot(g.x - o.x, g.z - o.z) < o.r + 0.55) hitGuest(o, g)
        if (exo && exo.stun <= 0 && !o.hits.has(exo) && o.y < 2 && Math.hypot(exo.x - o.x, exo.z - o.z) < o.r + 0.6) { o.hits.add(exo); exo.stun = 2.6; exo.sus = 0; popText(exo.x, 2.6, exo.z, TEXT.dizzy, 'big'); sfx('bonk'); o.vx *= -0.35; o.vz *= -0.35 }
      }
      const fl = topAt(o.x, o.z, o.y)
      if (o.y <= fl && o.vy < 0) {
        const sp = -o.vy + Math.hypot(o.vx, o.vz) * 0.4
        o.y = fl
        if (o.thrown && !o.landed) { o.landed = true; land(o, sp); if (!o.alive) continue }
        o.vy *= -0.3; o.vx *= 0.55; o.vz *= 0.55; o.spin *= 0.5
        if (Math.abs(o.vy) < 1.2 && Math.hypot(o.vx, o.vz) < 0.8) { o.state = 'rest'; o.vy = o.vx = o.vz = 0; o.thrown = false; o.g.rotation.x = o.g.rotation.z = 0 }
      }
    } else if (o === held && ghost.state === 'in') {
      o.vx = o.vz = 0 // possessed, resting: it rattles
      o.g.rotation.z = Math.sin(G.t * 40) * 0.06; if (Math.random() < dt * 3) sfx('rattle')
    } else if (o.state === 'rest' && !o.heavy && o.y > 0 && topAt(o.x, o.z, o.y) < o.y - 0.05) o.state = 'fly' // its table moved away
    o.habit = Math.min(1, o.habit + 0.035 * dt)
    o.g.position.set(o.x, o.y, o.z)
  }
  if (held && ghost.state === 'in') { const o = held; aura.position.set(o.x, topAt(o.x, o.z, o.y) + 0.03, o.z); aura.scale.setScalar(o.r * 1.5 * (1 + Math.sin(G.t * 8) * 0.08)) }
}

// ---------- update: scares from the possessed thing ----------
function stepScare(dt) {
  const o = held; if (!o || ghost.state !== 'in') return
  const moving = o.state === 'held' && Math.hypot(o.vx, o.vz) > 1.5 || o.state === 'fly'
  for (const g of guests) {
    if (!active(g) || g.state === 'fall') continue
    const d = sees(g, o); if (!d) continue
    if (moving) {
      addFear(g, 2 * fearOf(g, o) * dt, o); o.habit = Math.max(0.15, o.habit - 0.08 * dt)
      if (g.notice <= 0 && g.state !== 'startle') { g.notice = 3; spike(g, 4, o) }
    } else if (d < 3.5) addFear(g, 2 * fearOf(g, o) * dt, o)
  }
}

// ---------- update: guests ----------
function stepGuests(dt) {
  for (const g of guests) {
    if (g.state === 'out') continue
    g.notice -= dt; g.calm += dt; if (g.calm > 2 && active(g)) g.fear = Math.max(0, g.fear - 4 * dt)
    let mx = 0, mz = 0
    if (g.state === 'idle') { if ((g.t -= dt) <= 0) newPoi(g) }
    else if (g.state === 'walk') {
      const dx = g.tx - g.x, dz = g.tz - g.z, d = Math.hypot(dx, dz)
      if (d < 0.1) { g.state = 'idle'; g.t = 3 + Math.random() * 3; g.a = POI[g.poi].a } else { mx = (dx / d) * g.spd; mz = (dz / d) * g.spd; g.a = Math.atan2(dz, dx) }
    } else if (g.state === 'startle') { if ((g.t -= dt) <= 0) { g.state = 'back'; g.t = 1.1 } }
    else if (g.state === 'back') {
      const s = g.src, dx = g.x - s.x, dz = g.z - s.z, d = Math.hypot(dx, dz) || 1; mx = (dx / d) * 2.2; mz = (dz / d) * 2.2; g.a = Math.atan2(-dz, -dx)
      if ((g.t -= dt) <= 0) newPoi(g)
    } else if (g.state === 'fall') { if ((g.t -= dt) <= 0) { g.state = 'back'; g.t = 0.8; g.src = g.src || { x: g.x + 1, z: g.z } } }
    else if (g.state === 'flee') {
      const dx = DOOR.x - g.x, dz = DOOR.z - g.z, d = Math.hypot(dx, dz)
      if (d < 0.5) { g.state = 'out'; g.g.visible = false; g.tag.style.display = 'none'; G.out++; openDoor(); sfx('crash'); if (G.out >= 3) G.end = 0.01 }
      else { mx = (dx / d) * g.spd; mz = (dz / d) * g.spd; g.a = Math.atan2(dz, dx) }
    }
    g.x = Math.max(-RX + 0.5, Math.min(RX - 0.5, g.x + mx * dt)); g.z = Math.max(-RZ + 0.5, Math.min(RZ - 0.5, g.z + mz * dt))
    g.vy -= 20 * dt; g.hop = Math.max(0, g.hop + g.vy * dt); if (g.hop === 0) g.vy = 0
    const walking = mx || mz, bob = walking ? Math.abs(Math.sin(G.t * (g.state === 'flee' ? 22 : 12))) * 0.12 : 0
    g.g.position.set(g.x, g.hop + bob, g.z); g.g.rotation.y = Math.atan2(Math.cos(g.a), Math.sin(g.a))
    g.g.rotation.x = g.state === 'fall' ? -1.35 : 0
    const scared = g.state === 'startle' || g.state === 'flee' || g.state === 'fall' || g.fear > 70
    g.mouth.scale.set(scared ? 0.1 : 0.06, scared ? 0.12 : 0.03, 0.03); g.eL.scale.y = g.eR.scale.y = scared ? 0.12 : 0.08
    if (g.state === 'flee') { g.hairM.position.y = 1.7 + Math.sin(G.t * 30) * 0.04 }
  }
}
function newPoi(g) {
  const used = new Set(guests.filter((h) => h !== g && active(h)).map((h) => h.poi))
  let i; do { i = Math.floor(Math.random() * POI.length) } while ((used.has(i) || i === g.poi) && Math.random() < 0.95)
  g.poi = i; g.tx = POI[i].x; g.tz = POI[i].z; g.state = 'walk'; g.spd = 1.3
}

// ---------- update: exorcist ----------
function stepExo(dt) {
  if (!exo) { if (G.t >= 20) spawnExo(); return }
  const e = exo
  if (e.stun > 0) { e.stun -= dt; e.fan.visible = false; e.g.rotation.z = Math.sin(G.t * 10) * 0.2; e.g.position.set(e.x, 0, e.z); return }
  e.fan.visible = true; e.g.rotation.z = 0; e.cool -= dt
  const dx = e.tx - e.x, dz = e.tz - e.z, d = Math.hypot(dx, dz)
  if (e.state === 'walk') { if (d < 0.2) { e.state = 'look'; e.t = 2.2 } else { e.x += (dx / d) * 1.5 * dt; e.z += (dz / d) * 1.5 * dt; e.a = Math.atan2(dz, dx) } }
  else if ((e.t -= dt) <= 0 || (noise && G.t - noise.t < 0.5)) { e.state = 'walk'; pickExoTarget() }
  e.look = e.a + Math.sin(G.t * 1.7) * (e.state === 'look' ? 1.2 : 0.45)
  e.x = Math.max(-RX + 0.5, Math.min(RX - 0.5, e.x)); e.z = Math.max(-RZ + 0.5, Math.min(RZ - 0.5, e.z))
  const caught = held && ghost.state === 'in' && e.cool <= 0 && inCone(e, held.x, held.z)
  e.sus = Math.max(0, Math.min(1, e.sus + (caught ? dt * 1.0 : -dt * 0.8)))
  e.fan.material.color.setHex(e.sus > 0.05 ? 0xff5a5a : 0xfff08a); e.fan.material.opacity = 0.3 + e.sus * 0.35
  if (e.sus > 0.3 && !e.said) { e.said = true; popText(e.x, 2.7, e.z, TEXT.exoHmm, 'dim') } else if (e.sus === 0) e.said = false
  if (e.sus >= 1) { e.sus = 0; e.cool = 3; popText(e.x, 2.7, e.z, TEXT.exoGot, 'bad'); expel() }
  e.g.position.set(e.x, Math.abs(Math.sin(G.t * 10)) * 0.08, e.z); e.g.rotation.y = Math.atan2(Math.cos(e.look), Math.sin(e.look))
  e.fanG.position.set(e.x, 0, e.z); e.fanG.rotation.y = -e.look
}

// ---------- ghost ----------
function stepGhost(dt) {
  if (ghost.state === 'fly') {
    const o = ghost.to; if (!o.alive) { ghost.state = 'free'; return }
    ghost.t += dt / 0.28; const k = Math.min(1, ghost.t)
    ghost.x = ghost.fx + (o.x - ghost.fx) * k; ghost.z = ghost.fz + (o.z - ghost.fz) * k; ghost.y = 1.6 + Math.sin(k * Math.PI) * 1.2 + (o.y + o.h * 0.5 - 1.6) * k
    ghostG.scale.setScalar(1 - 0.6 * k)
    if (k >= 1) { ghostG.scale.setScalar(1); arrive(o) }
  } else if (ghost.state === 'free') { ghost.y += (1.5 - ghost.y) * Math.min(1, dt * 3) }
  ghostG.position.set(ghost.x, ghost.y + Math.sin(G.t * 3) * 0.12, ghost.z); ghostG.rotation.y = Math.sin(G.t * 1.3) * 0.3
  if (G.stun > 0) ghostG.visible = ghost.state !== 'in' && Math.floor(G.t * 10) % 2 === 0
  else if (ghost.state !== 'in') ghostG.visible = true
}

// ---------- camera / resize ----------
let base = 30
function resize() {
  renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix()
  const tf = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); base = Math.max(6.0 / (tf * camera.aspect), 9.4 / tf)
}
addEventListener('resize', resize); resize()
function stepCamera(rdt) {
  const s = G.shake * 0.35; G.shake = Math.max(0, G.shake - rdt * 3)
  camera.position.set((Math.random() - 0.5) * s, base * 0.9, base * 0.42 + 0.9 + (Math.random() - 0.5) * s)
  camera.lookAt(0, 0, -0.9)
}

// ---------- input ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.9), hitP = new THREE.Vector3()
function floorPoint(cx, cy) {
  ndc.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera)
  return ray.ray.intersectPlane(plane, hitP) ? { x: hitP.x, z: hitP.z } : null
}
function pickProp(cx, cy) {
  let best = null, bd = 1e9
  for (const o of props) {
    if (!o.alive) continue
    v3.set(o.x, o.y + o.h * 0.5, o.z).project(camera)
    const sx = (v3.x + 1) / 2 * innerWidth, sy = (1 - v3.y) / 2 * innerHeight, d = Math.hypot(sx - cx, sy - cy)
    const lim = Math.max(34, o.r * innerHeight / (base * 0.9))
    if (d < lim && d < bd) { bd = d; best = o }
  }
  return best
}
canvas.addEventListener('pointerdown', (e) => {
  if (G.state !== 'play' || G.bot) return
  const o = pickProp(e.clientX, e.clientY)
  if (o && o !== held) { possess(o); drag.on = false; return }
  if (!held) return
  const p = floorPoint(e.clientX, e.clientY); if (!p) return
  drag.on = true; drag.x = p.x; drag.z = p.z
})
addEventListener('pointermove', (e) => { if (!drag.on || G.bot) return; const p = floorPoint(e.clientX, e.clientY); if (p) { drag.x = p.x; drag.z = p.z } })
function up() { if (G.bot) return; if (drag.on) { drag.on = false; letGo() } }
addEventListener('pointerup', up); addEventListener('pointercancel', up)

// ---------- HUD / flow ----------
$('tapText').textContent = TEXT.tap; $('goalText').textContent = TEXT.goal; $('steps').innerHTML = TEXT.steps.map((s) => `<li>${s}</li>`).join(''); $('banner').textContent = TEXT.banner; $('hint').textContent = TEXT.hint1; $('resBtn').textContent = TEXT.retry
function start() { if (G.state !== 'title') return; $('title').classList.add('hide'); G.state = 'play'; $('banner').classList.add('show'); $('hint').classList.remove('gone'); setTimeout(() => $('banner').classList.remove('show'), 2400); pickSuggest(); if (!muted) try { ac = ac || new AudioContext() } catch {} }
$('title').addEventListener('pointerdown', start)
$('retryBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); location.reload() })
$('resBtn').addEventListener('click', () => location.reload())
$('muteBtn').addEventListener('pointerdown', (e) => { e.stopPropagation(); muted = !muted; $('muteBtn').classList.toggle('off', muted) })
$('muteBtn').classList.toggle('off', muted)
function finish() {
  if (G.state === 'done') return
  G.state = 'done'; drag.on = false
  const n = G.out, dead = G.hp <= 0
  if (n >= 3) sfx('win')
  $('resTitle').textContent = dead ? TEXT.lose : n >= 3 ? TEXT.win : TEXT.timeup
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<span class="${i < n ? '' : 'dim'}">★</span>`).join('')
  $('resSub').textContent = TEXT.res(n)
  $('result').classList.remove('hide')
}
function hud() {
  $('hearts').innerHTML = [0, 1, 2].map((i) => `<span class="${i < G.hp ? '' : 'off'}">👻</span>`).join('')
  $('count').innerHTML = `${TEXT.out} <b>${G.out}</b>/3`
  const s = Math.max(0, Math.ceil(G.left)); $('timer').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  $('timer').classList.toggle('warn', s <= 20)
  $('hit').style.opacity = G.hurt > 0 ? 1 : 0
  for (const g of guests) {
    if (g.state === 'out') continue
    v3.set(g.x, g.hop + 2.25, g.z).project(camera)
    g.tag.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; g.tag.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px'
    g.bar.style.width = g.fear + '%'; g.tag.classList.toggle('hot', g.fear > 70)
  }
}

// test / demo autopilot (?bot): possess the best thing near the most scared guest, shake it in front of them, throw it at them
const B = { phase: 'pick', t: 0, sw: 0, side: 1 }
function botStep(dt) {
  const gs = guests.filter(active); if (!gs.length) return
  const tg = gs.reduce((a, b) => (a.fear >= b.fear ? a : b))
  if (B.phase === 'pick' || !held || ghost.state === 'free') {
    if (G.stun > 0 || ghost.state === 'fly') return
    let best = null, bs = 1e9
    for (const p of props) {
      if (!p.alive || p.state !== 'rest' || p === held) continue
      const s = Math.hypot(p.x - tg.x, p.z - tg.z) + (p.kind === tg.weak ? -3 : 0) + (1 - p.habit) * 8 + (exo && Math.hypot(p.x - exo.x, p.z - exo.z) < 5 ? 5 : 0)
      if (s < bs) { bs = s; best = p }
    }
    if (best) { possess(best); B.phase = 'shake'; B.t = 1.6; drag.on = false }
    return
  }
  if (ghost.state !== 'in') return
  const o = held
  if (B.phase === 'shake') {
    B.t -= dt; drag.on = true
    if ((B.sw -= dt) <= 0) { B.sw = 0.25; B.side *= -1 }
    drag.x = tg.x + Math.cos(tg.a) * 1.8 - Math.sin(tg.a) * B.side * 1.1; drag.z = tg.z + Math.sin(tg.a) * 1.8 + Math.cos(tg.a) * B.side * 1.1
    if (exo && exo.sus > 0.05) { const px = -Math.sin(exo.look), pz = Math.cos(exo.look), sd = (o.x - exo.x) * px + (o.z - exo.z) * pz >= 0 ? 1 : -1; drag.x = o.x + px * sd * 3; drag.z = o.z + pz * sd * 3 }
    if (B.t <= 0 && Math.hypot(o.x - tg.x, o.z - tg.z) < 3.5) {
      const dx = tg.x - o.x, dz = tg.z - o.z, l = Math.hypot(dx, dz) || 1; o.vx = (dx / l) * 7; o.vz = (dz / l) * 7; drag.on = false; letGo(); B.phase = 'wait'; B.t = 1.2
    } else if (B.t < -3) { drag.on = false; letGo(); B.phase = 'pick' }
  } else if (B.phase === 'wait') { if ((B.t -= dt) <= 0) { B.phase = o.alive && o.habit > 0.55 ? 'shake' : 'pick'; B.t = 1.6 } }
}

// ---------- loop ----------
let last = performance.now(), frames = 0, slowFrames = 0
function loop(now) {
  const rdt = Math.min(0.05, (now - last) / 1000); last = now; frames++; if (rdt > 1 / 30 + 0.002) slowFrames++
  const dt = rdt * G.speed
  if (G.state === 'play') {
    G.t += dt; G.left -= dt; G.stun = Math.max(0, G.stun - dt); G.hurt -= dt
    if (G.bot) botStep(dt)
    stepGhost(dt); stepProps(dt); stepScare(dt); stepGuests(dt); stepExo(dt)
    if (G.end > 0 && (G.end += dt) > 1.2) finish()
    else if (G.left <= 0) finish()
  } else { stepGhost(rdt); for (const g of guests) g.g.position.set(g.x, 0, g.z) }
  if (doorT > 0) { doorT -= dt; const d = scene.userData.door; d.scale.x = doorT > 0 ? 0.25 : 1; d.position.x = DOOR.x + (doorT > 0 ? 0.55 : 0) }
  const showSug = G.state === 'play' && G.hint === 0 && suggest && suggest.alive && !held
  sugRing.visible = showSug; $('finger').style.display = showSug ? 'block' : 'none'
  if (showSug) {
    const o = suggest, k = 1 + Math.sin(now / 150) * 0.12; sugRing.position.set(o.x, o.y + 0.04, o.z); sugRing.scale.setScalar((o.r + 0.35) * k)
    v3.set(o.x, o.y + o.h + 0.4, o.z).project(camera); $('finger').style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; $('finger').style.top = ((1 - v3.y) / 2 * innerHeight - Math.abs(Math.sin(now / 200)) * 12) + 'px'
  }
  stepChunks(dt); stepBooms(dt); stepCamera(rdt); hud()
  renderer.render(scene, camera); requestAnimationFrame(loop)
}
for (const g of guests) { g.g.rotation.y = Math.atan2(Math.cos(g.a), Math.sin(g.a)); g.g.position.set(g.x, 0, g.z) }
requestAnimationFrame(loop)

window.__g = {
  start, bot: () => { G.bot = true }, speed: (s) => { G.speed = s },
  info: () => ({ state: G.state, t: Math.round(G.t), left: Math.round(G.left), hp: G.hp, out: G.out, fears: guests.map((g) => Math.round(g.fear)), exo: !!exo, held: held && held.name, expels: G.expels, scares: G.scares, broken: props.filter((p) => !p.alive).length, frames, slowFrames, calls: renderer.info.render.calls }),
}
