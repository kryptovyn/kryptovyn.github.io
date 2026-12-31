// Unbeatable Stack: the browser game. Rules and physics are sim.js, the AI is boss.js run by think.js (the same files node duels use).
// One opponent, no stages: how many of your drops stand is the score, and the place changes with every one of them.
// Turn: the AI picks 1 of 3 objects for you -> you aim and drop it -> you pick 1 of 3 for the AI -> it tests drops and
// drops one. Something falls after a drop settles = whoever dropped last loses.
import './touch_lock.js'
import * as THREE from './vendor/three.module.min.js'
import { stageOf, poolOf, newOf, TYPES, Sim, localBounds, dropRange, ANGLES, makeRng, DT } from './sim.js'
import { bodyMat, dress, replaces, kitchen } from './look.js'
import { offer, choosePlace, chooseGive } from './ai.js'
import { BOSS, BOSS_STAGE, shelfAt, levelFor } from './boss.js'
import { TEXT, LANGS, pickLang } from './lang.js'
import { distractor } from './distract.js'
import { Thinker } from './think.js'
import { initNet, matchStart, matchOver, leaveResult, nextPlace } from './net.js'
// 이/가 after a Korean word (받침 있으면 이)
const ga = (w) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? '이' : '가') }

// ---------------------------------------------------------------- words (all screen text lives here)
// lang.js holds the words, in every language

// ---------------------------------------------------------------- save
const SAVE_KEY = 'shape-stack-v1'
const save = Object.assign({ best: 0, beat: 0, music: 70, sfx: 80, lang: '' }, (() => {
  try { return JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') } catch { return {} }
})())
const store = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch {} }
const qlang = new URLSearchParams(location.search).get('lang')
// ?auto: my turns are played by a steady AI too (screenshots, video recording). ?stage=N: straight into a match, in place N or later.
const QS = new URLSearchParams(location.search), AUTO = QS.has('auto'), QSTAGE = +QS.get('stage') || 0
const AUTO_LEVEL = { n: 12, noise: 0.03 }
let lang = pickLang(qlang, save.lang, ...(navigator.languages || [navigator.language]))
const L = () => TEXT[lang]

// ---------------------------------------------------------------- sound plumbing (sounds come later: TODO 소리)
const audio = { ctx: null, music: null, sfx: null }
function audioInit() {
  if (audio.ctx) return
  try {
    audio.ctx = new (window.AudioContext || window.webkitAudioContext)()
    audio.music = audio.ctx.createGain(); audio.sfx = audio.ctx.createGain()
    audio.music.connect(audio.ctx.destination); audio.sfx.connect(audio.ctx.destination)
    applyVolume()
  } catch { audio.ctx = null }
}
function applyVolume() { if (audio.ctx) { audio.music.gain.value = save.music / 100; audio.sfx.gain.value = save.sfx / 100 }  if (bgm) { bgm.volume = save.music / 100; bgm.muted = !save.music } } // iPhones ignore volume: 0 must still be silent
const bgm = new Audio(); bgm.loop = true
// Background music: calm for stages 1-3, tense for 4-6 (ACE-Step 1.5, local). Silent under automation and ?mute.
function playMusic(id) {
  if (navigator.webdriver || /[?&]mute/.test(location.search)) return
  const src = 'audio/stack_' + (id <= 3 ? 'calm' : 'tense') + '.m4a'
  if (!bgm.src.endsWith(src)) bgm.src = src
  bgm.volume = save.music / 100
  bgm.play().catch(() => {})
}
// Another tab or app in front: the music waits too (the game itself stands still there).
let bgmHeld = false
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { bgmHeld = !bgm.paused; bgm.pause() } else if (bgmHeld) { bgmHeld = false; bgm.play().catch(() => {}) }
})
// Sound effects made in code (no files): short soft tones and a noise burst, all through audio.sfx.
// notes: [start s, freq Hz, end freq, length s, wave, loudness]; noise: [start, length, filter Hz, loudness]
const SFX = {
  buzz: { notes: [[0, 190, 230, 0.5, 'sawtooth', 0.035], [0.45, 230, 170, 0.5, 'sawtooth', 0.045], [0.95, 180, 240, 0.7, 'sawtooth', 0.035]] },
  flap: { noise: [[0, 0.12, 900, 0.16], [0.24, 0.12, 900, 0.16], [0.48, 0.12, 900, 0.14], [0.72, 0.12, 900, 0.1]], notes: [[0.3, 520, 340, 0.18, 'triangle', 0.08]] },
  meow: { notes: [[0, 620, 940, 0.16, 'triangle', 0.1], [0.16, 940, 480, 0.4, 'triangle', 0.1]] },
  taunt: { notes: [[0, 440, 460, 0.08, 'square', 0.035], [0.11, 560, 580, 0.08, 'square', 0.035], [0.22, 440, 380, 0.16, 'square', 0.035]] },
  rotate: { notes: [[0, 900, 1100, 0.05, 'triangle', 0.25]] },
  pick: { notes: [[0, 520, 780, 0.08, 'sine', 0.35], [0.06, 780, 1040, 0.08, 'sine', 0.25]] },
  drop: { notes: [[0, 700, 300, 0.22, 'sine', 0.22]], noise: [[0, 0.18, 1800, 0.12]] },
  land: { notes: [[0, 180, 90, 0.12, 'sine', 0.5]], noise: [[0, 0.06, 600, 0.25]] },
  crash: { notes: [[0, 400, 80, 0.6, 'sawtooth', 0.12]], noise: [[0, 0.5, 900, 0.4], [0.18, 0.4, 500, 0.3]] },
  win: { notes: [[0, 523, 523, 0.14, 'triangle', 0.35], [0.12, 659, 659, 0.14, 'triangle', 0.35], [0.24, 784, 784, 0.14, 'triangle', 0.35], [0.36, 1047, 1047, 0.35, 'triangle', 0.35]] },
  lose: { notes: [[0, 392, 370, 0.25, 'triangle', 0.3], [0.24, 311, 262, 0.5, 'triangle', 0.3]] },
}
let noiseBuf = null
function sfx(name) {
  if (navigator.webdriver || /[?&]mute/.test(location.search) || !save.sfx) return
  audioInit(); const c = audio.ctx, S = SFX[name]
  if (!c || !S) return
  if (c.state === 'suspended') c.resume()
  const t0 = c.currentTime + 0.01
  for (const [st, f0, f1, len, wave, vol] of S.notes || []) {
    const o = c.createOscillator(), g = c.createGain()
    o.type = wave; o.frequency.setValueAtTime(f0, t0 + st); o.frequency.exponentialRampToValueAtTime(f1, t0 + st + len)
    g.gain.setValueAtTime(0, t0 + st); g.gain.linearRampToValueAtTime(vol, t0 + st + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + st + len)
    o.connect(g); g.connect(audio.sfx); o.start(t0 + st); o.stop(t0 + st + len + 0.02)
  }
  if (S.noise && !noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  for (const [st, len, hz, vol] of S.noise || []) {
    const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    n.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = hz
    g.gain.setValueAtTime(vol, t0 + st); g.gain.exponentialRampToValueAtTime(0.001, t0 + st + len)
    n.connect(f); f.connect(g); g.connect(audio.sfx); n.start(t0 + st); n.stop(t0 + st + len + 0.02)
  }
}

// ---------------------------------------------------------------- three.js view
const $ = (id) => document.getElementById(id)
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
renderer.setClearColor(0x000000, 0)
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 300)
// Light per place: [sky, ground, hemi, key colour, key, rim colour, rim]. Soft key with soft shadows, a sky/ground fill
// tinted like the background drawing, and a rim light from behind so the clay edges stand out from the picture.
const LIGHT = {
  1: [0xfff1dc, 0x8a5a3e, 0.75, 0xffe9c8, 2.6, 0xffd9a8, 1.8],
  2: [0xffe2b8, 0x5c4432, 1.0, 0xffd6a0, 2.2, 0xffb468, 1.2],
  3: [0xffd2bc, 0x6a5a9e, 1.0, 0xffc490, 2.2, 0xff9a86, 1.2],
  4: [0xe4f3ff, 0xc9b88e, 1.15, 0xfffaf0, 2.2, 0xc2e6ff, 1.0],
  5: [0xeef5ff, 0xb6ccf2, 1.25, 0xffffff, 2.0, 0xffffff, 1.0],
  6: [0x9aa8ff, 0x2a2c48, 0.95, 0xe2eaff, 2.4, 0x92b2ff, 1.3],
}
const hemi = new THREE.HemisphereLight(0xffffff, 0x9a8aa8, 1.1); scene.add(hemi)
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2.5, 9, 6); scene.add(sun); scene.add(sun.target)
sun.castShadow = true
{ const n = Math.min(innerWidth, innerHeight) > 700 ? 2048 : 1024; sun.shadow.mapSize.set(n, n) }
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02
const rim = new THREE.DirectionalLight(0xffffff, 1); rim.position.set(-4, 4, -6); scene.add(rim)
// Soft reflections: a small gradient room (sky above, floor colour below, one bright window), prefiltered once per place.
const pmrem = new THREE.PMREMGenerator(renderer), envCache = {}
function envOf(id) {
  if (envCache[id]) return envCache[id]
  const [sky, ground] = LIGHT[id], s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16), p = g.attributes.position, col = []
  const cs = new THREE.Color(sky), cg = new THREE.Color(ground), c = new THREE.Color()
  for (let i = 0; i < p.count; i++) { c.copy(cg).lerp(cs, Math.min(1, Math.max(0, p.getY(i) / 10 * 0.7 + 0.5))); col.push(c.r, c.g, c.b) }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })))
  const win = new THREE.Mesh(new THREE.PlaneGeometry(7, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }))
  win.position.set(4, 6, 6); win.lookAt(0, 0, 0); s.add(win)
  return (envCache[id] = pmrem.fromScene(s, 0.04).texture)
}
// Clay material: soft matte with a velvet sheen. v: small per-object colour shift so a tower of boxes isn't one flat colour.
const matCache = {}
function matOf(color, v = 0, extra) {
  const key = color + ':' + v + ':' + (extra ? JSON.stringify(extra) : '')
  if (matCache[key]) return matCache[key]
  const c = new THREE.Color(color)
  if (v) c.offsetHSL(((v * 3) % 5 - 2) * 0.004, 0, ((v * 2) % 5 - 2) * 0.012)
  return (matCache[key] = new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: 0.55, metalness: 0, sheen: 0.5, sheenRoughness: 0.6,
    sheenColor: new THREE.Color(0xffffff).lerp(c, 0.4), envMapIntensity: 0.8 }, extra || {})))
}

// ---------------------------------------------------------------- clay geometry built from the exact physics outline
// A fixture outline is inset by the bevel b, its outer corners rounded, then extruded with a round bevel of size b, so the
// widest ring of the mesh lies on the physics outline (straight edges exactly, corners rounded off by rc + b).
// Edges that touch another fixture (star tips, soft-body parts) are not inset: the caps meet there and the bevel hides
// inside the neighbour, so a many-fixture thing reads as one smooth lump.
const DEPTH = 0.5, BEVEL = 0.05, ROUND = 0.035, BALL_Z = 0.78
const geoCache = {}
const areaOf = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1] } return a / 2 }
const ccw = (P) => areaOf(P) < 0 ? P.slice().reverse() : P.slice()
function minWidth(P) {
  let w = Infinity
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1
    let m = 0; for (const q of P) m = Math.max(m, Math.abs((q[0] - a[0]) * ey - (q[1] - a[1]) * ex) / l)
    w = Math.min(w, m)
  }
  return w
}
// Move edge i of a convex ccw polygon inward by d[i] (negative = outward); vertex i = meeting of edges i-1 and i.
function offsetPoly(P, d) {
  const n = P.length, L = []
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l
    L.push([a[0] - uy * d[i], a[1] + ux * d[i], ux, uy])
  }
  return L.map((B, i) => {
    const A = L[(i + n - 1) % n], den = A[2] * B[3] - A[3] * B[2]
    if (Math.abs(den) < 1e-9) return [B[0], B[1]]
    const t = ((B[0] - A[0]) * B[3] - (B[1] - A[1]) * B[2]) / den
    return [A[0] + A[2] * t, A[1] + A[3] * t]
  })
}
// Round vertex i with radius r[i] (an arc tangent to both edges).
function roundPoly(Q, r) {
  const n = Q.length, out = []
  for (let i = 0; i < n; i++) {
    const p = Q[(i + n - 1) % n], q = Q[i], s = Q[(i + 1) % n]
    const l1 = Math.hypot(q[0] - p[0], q[1] - p[1]), l2 = Math.hypot(s[0] - q[0], s[1] - q[1])
    const n1 = [(q[1] - p[1]) / l1, -(q[0] - p[0]) / l1], n2 = [(s[1] - q[1]) / l2, -(s[0] - q[0]) / l2]
    const dot = n1[0] * n2[0] + n1[1] * n2[1], turn = Math.acos(Math.max(-1, Math.min(1, dot)))
    const rr = Math.min(r[i] || 0, 0.45 * Math.min(l1, l2) / Math.max(Math.tan(turn / 2), 1e-3))
    if (rr < 0.004 || turn < 0.05) { out.push(q); continue }
    const k = rr / (1 + dot), cx = q[0] - (n1[0] + n2[0]) * k, cy = q[1] - (n1[1] + n2[1]) * k
    const a0 = Math.atan2(n1[1], n1[0]), seg = Math.max(2, Math.ceil(turn / 0.22))
    for (let j = 0; j <= seg; j++) { const a = a0 + turn * j / seg; out.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]) }
  }
  return out
}
// Merge equal positions and recompute normals: smooth shading over the round bevel.
function smoothGeo(g) {
  if (g.index) { const n = g.toNonIndexed(); g.dispose(); g = n }
  const p = g.attributes.position, map = new Map(), pos = [], idx = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.round(x * 2e4) + ',' + Math.round(y * 2e4) + ',' + Math.round(z * 2e4)
    let j = map.get(k)
    if (j === undefined) { j = pos.length / 3; map.set(k, j); pos.push(x, y, z) }
    idx.push(j)
  }
  g.dispose()
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setIndex(idx); out.computeVertexNormals()
  return out
}
// pts: convex outline. o: { b bevel, depth (total, z centred), rc corner radius (number or per vertex), d per-edge inset override, segs }
function clayGeo(pts, o = {}) {
  const P = ccw(pts), n = P.length
  const b = Math.min(o.b ?? BEVEL, 0.3 * minWidth(P)), depth = o.depth ?? DEPTH
  const d = P.map((_, i) => o.d && o.d[i] !== undefined ? o.d[i] : b)
  const rc = P.map((_, i) => Array.isArray(o.rc) ? o.rc[i] : (o.rc ?? ROUND))
  // a corner next to a touching edge stays sharp (it is inside the lump, not on its outline)
  const r = rc.map((v, i) => d[i] < b * 0.99 || d[(i + n - 1) % n] < b * 0.99 ? 0 : v)
  const Q = roundPoly(offsetPoly(P, d), r)
  const shape = new THREE.Shape(); Q.forEach(([x, y], j) => j ? shape.lineTo(x, y) : shape.moveTo(x, y)); shape.closePath()
  const core = Math.max(0.01, depth - 2 * b)
  const g = new THREE.ExtrudeGeometry(shape, { depth: core, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: o.segs ?? 5, steps: 1, curveSegments: 1 })
  g.translate(0, 0, -core / 2)
  return smoothGeo(g)
}
const circlePts = (r, cx = 0, cy = 0, n = 40) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos(i * 2 * Math.PI / n), cy + r * Math.sin(i * 2 * Math.PI / n)])
function fixtureOutline(f) {
  if (f[0] === 'circle') { const [, r, cx = 0, cy = 0] = f; return circlePts(r, cx, cy, r > 0.25 ? 44 : 32) }
  if (f[0] === 'box') {
    const [, hw, hh, cx = 0, cy = 0, a = 0] = f, c = Math.cos(a), s = Math.sin(a)
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c])
  }
  return f[1]
}
function insideConvex(P, x, y, eps = 1e-4) {
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length]
    if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < eps) return false
  }
  return true
}
// Geometries of part i of a type, one per fixture, in part-local coordinates.
function partGeos(type, i) {
  const key = type + i
  if (geoCache[key]) return geoCache[key]
  const t = TYPES[type], me = t.parts[i], soft = t.parts.length > 1
  // every other fixture of the object, in this part's local frame (soft parts in their designed spots)
  const others = []
  t.parts.forEach((q, j) => q.fx.forEach((f, k) => others.push({ j, k, P: ccw(fixtureOutline(f).map(([x, y]) => [x + q.dx - me.dx, y + q.dy - me.dy])) })))
  const out = me.fx.map((f, k) => {
    if (f[0] === 'circle' && me.fx.length === 1 && !soft) { // a lone circle is a ball, not a coin: same outline seen from the front
      const g = new THREE.SphereGeometry(f[1], 44, 28); g.scale(1, 1, BALL_Z); g.translate(f[2] || 0, f[3] || 0, 0); return g
    }
    const P = ccw(fixtureOutline(f)), d = []
    for (let e = 0; e < P.length; e++) {
      const a = P[e], b = P[(e + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2
      let gap = -1
      for (let s = 0.004; s <= 0.04 && gap < 0; s += 0.004) {
        if (others.some((o) => !(o.j === i && o.k === k) && insideConvex(o.P, mx + nx * s, my + ny * s))) gap = s - 0.004
      }
      if (gap >= 0) d[e] = soft ? -gap / 2 : 0
    }
    return clayGeo(P, { d, b: f[0] === 'circle' ? BEVEL : undefined, rc: soft ? 0.045 : ROUND })
  })
  return (geoCache[key] = out)
}
// Drawing-only extras. cup: its inside back wall (behind anything that sits in the cup); its face goes on the foot.
const BACKS = { cup: [[-0.25, -0.24], [0.25, -0.24], [0.31, 0.29], [-0.31, 0.29]] }
const FACE_AT = { cup: [0, -0.268, 0.3] }
const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255
// Face: glossy domed eyes with two catch-lights, a small smile, soft blush, all lying on the flat front cap.
const blushTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 31)
  gr.addColorStop(0, 'rgba(255,120,150,0.85)'); gr.addColorStop(0.6, 'rgba(255,120,150,0.35)'); gr.addColorStop(1, 'rgba(255,120,150,0)')
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
})()
const faceGeo = { eye: new THREE.SphereGeometry(0.062, 20, 12), shine: new THREE.CircleGeometry(0.022, 14), dot: new THREE.CircleGeometry(0.01, 10),
  mouth: new THREE.TorusGeometry(0.06, 0.017, 8, 18, Math.PI), cheek: new THREE.PlaneGeometry(0.15, 0.1) }
faceGeo.eye.scale(1, 1.12, 0.38)
const faceMat = {
  dark: new THREE.MeshStandardMaterial({ color: 0x23263f, roughness: 0.22, metalness: 0 }),
  light: new THREE.MeshStandardMaterial({ color: 0xfafaff, roughness: 0.3, metalness: 0 }),
  shine: new THREE.MeshBasicMaterial({ color: 0xffffff }), shineDark: new THREE.MeshBasicMaterial({ color: 0x23263f }),
  cheek: new THREE.MeshBasicMaterial({ map: blushTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
}
function makeFace(t, type, surf) {
  const g = new THREE.Group(), dark = lum(t.color) < 0.3, ink = dark ? faceMat.light : faceMat.dark, sh = dark ? faceMat.shineDark : faceMat.shine
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(faceGeo.eye, ink); e.position.set(sx * 0.11, 0.045, 0); g.add(e)
    const s = new THREE.Mesh(faceGeo.shine, sh); s.position.set(sx * 0.11 + 0.02, 0.07, 0.026); g.add(s)
    const s2 = new THREE.Mesh(faceGeo.dot, sh); s2.position.set(sx * 0.11 - 0.018, 0.022, 0.024); g.add(s2)
    const c = new THREE.Mesh(faceGeo.cheek, faceMat.cheek); c.position.set(sx * 0.2, -0.035, 0.002); g.add(c)
  }
  const m = new THREE.Mesh(faceGeo.mouth, ink); m.rotation.z = Math.PI; m.scale.z = 0.5; m.position.set(0, -0.025, 0.004); g.add(m)
  const [fx, fy, fs] = FACE_AT[type] || t.face, z0 = DEPTH / 2 + 0.002
  g.position.set(fx, fy, z0); g.scale.setScalar(fs * 1.5)
  if (surf) for (const m of g.children) { // on a ball: each piece sits on the curved front, turned with it
    const wx = fx + m.position.x * fs * 1.5, wy = fy + m.position.y * fs * 1.5, z = surf(wx, wy), e = 0.01
    m.position.z += (z - z0) / (fs * 1.5)
    m.rotation.y = Math.atan2(-(surf(wx + e, wy) - z) / e, 1); m.rotation.x = Math.atan2((surf(wx, wy + e) - z) / e, 1)
  }
  return g
}
// One object: a group with one sub-group per physics part. ghost: a see-through silhouette with no face.
// v: colour variant (the object's place in the tower), parent: the scene it goes in.
function makeObj(type, ghostMat, v = 0, parent = scene) {
  const t = TYPES[type], group = new THREE.Group(), parts = [], mat = ghostMat || bodyMat(type, v % 5) || matOf(t.color, v % 5)
  t.parts.forEach((p, i) => {
    const pg = new THREE.Group()
    if (!ghostMat) for (const m of dress(type, i, { clayGeo, moved })) pg.add(m)
    if (ghostMat || !replaces(type)) for (const g of partGeos(type, i)) { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = !ghostMat; pg.add(m) }
    if (BACKS[type] && !ghostMat) pg.add(new THREE.Mesh(geoCache[type + 'back'] || (geoCache[type + 'back'] = moved(clayGeo(BACKS[type], { b: 0.02, depth: 0.08, rc: 0.02 }), 0, 0, -0.2)), matOf(new THREE.Color(t.color).multiplyScalar(0.8).getHex())))
    group.add(pg); parts.push(pg)
  })
  const fp = t.facePart ?? 0, f0 = t.parts[Math.max(0, fp)].fx
  const surf = f0.length === 1 && f0[0][0] === 'circle' && t.parts.length === 1
    ? (x, y) => BALL_Z * Math.sqrt(Math.max(0.0001, f0[0][1] ** 2 - (x - (f0[0][2] || 0)) ** 2 - (y - (f0[0][3] || 0)) ** 2)) + 0.003 : null
  let face = null
  if (!ghostMat) { face = makeFace(t, type, surf); (fp >= 0 ? parts[fp] : group).add(face) }
  parent.add(group)
  return { type, t, group, parts, face, fp }
}
function dropObj(o) { if (o) o.group.removeFromParent() }
// Pose as designed (held / ghost): the whole object at x, y, angle a.
function layoutDesign(o, x, y, a) {
  o.group.position.set(x, y, 0); o.group.rotation.z = a
  o.t.parts.forEach((p, i) => { o.parts[i].position.set(p.dx, p.dy, 0); o.parts[i].rotation.z = 0 })
  if (o.face && o.fp < 0) o.face.position.set(o.t.face[0], o.t.face[1], o.face.position.z)
}
// Pose from live physics bodies.
function layoutBodies(o, bodies) {
  o.group.position.set(0, 0, 0); o.group.rotation.z = 0
  let mx = 0, my = 0
  bodies.forEach((b, i) => { const p = b.getPosition(); o.parts[i].position.set(p.x, p.y, 0); o.parts[i].rotation.z = b.getAngle(); mx += p.x; my += p.y })
  if (o.face && o.fp < 0) {
    const a = bodies[0].getAngle(), c = Math.cos(a), s = Math.sin(a), [fx, fy] = o.t.face
    o.face.position.set(mx / bodies.length + fx * c - fy * s, my / bodies.length + fx * s + fy * c, o.face.position.z)
    o.face.rotation.z = a
  }
}

// ---------------------------------------------------------------- stage base (the thing the tower stands on)
// Each place gets its own clay stand. Its top is exactly the physics base: spans baseW, top at y = 0, sharp top corners.
// Everything decorative sits below y = 0 or behind the tower (z < -0.7); stage.lip draws the two end walls.
let baseGroup = null
function mergeGeos(list) {
  const pos = [], nor = [], col = [], idx = []
  for (const [g, c] of list) {
    const p = g.attributes.position, nm = g.attributes.normal, off = pos.length / 3, cc = new THREE.Color(c)
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(nm.getX(i), nm.getY(i), nm.getZ(i)); col.push(cc.r, cc.g, cc.b) }
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) idx.push(ix[i] + off)
    g.dispose()
  }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.setIndex(idx)
  return out
}
const moved = (g, x, y, z) => { g.translate(x, y, z); return g }
const rectPts = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
function buildBase(stage) {
  if (baseGroup) { baseGroup.traverse((m) => m.geometry && m.geometry.dispose()); scene.remove(baseGroup) }
  baseGroup = new THREE.Group()
  const W = stage.baseW, h = W / 2, id = stage.id
  const [sky, ground, hi, kc, ki, rc, ri] = LIGHT[id]
  hemi.color.set(sky); hemi.groundColor.set(ground); hemi.intensity = hi; sun.color.set(kc); sun.intensity = ki; rim.color.set(rc); rim.intensity = ri
  scene.environment = envOf(id)
  renderer.toneMapping = id === 1 ? THREE.ACESFilmicToneMapping : THREE.NoToneMapping; renderer.toneMappingExposure = 1.05
  const add = (geo, mat, z = 0, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.z = z; m.castShadow = shadow; m.receiveShadow = true; baseGroup.add(m); return m }
  // rounded block x0..x1, y0..y1, depth dz centred at z. rc per corner [bottom-left, bottom-right, top-right, top-left]
  const block = (x0, x1, y0, y1, dz, mat, z = 0, rcs = 0.04, b = 0.04, shadow = true) => add(clayGeo(rectPts(x0, x1, y0, y1), { b, depth: dz, rc: rcs, segs: 4 }), mat, z, shadow)
  const top = (y0, dz, mat, rb = 0.05, b = 0.045) => block(-h, h, y0, 0, dz, mat, 0, [rb, rb, 0, 0], b)
  const vc = (c, extra) => matOf(c, 0, Object.assign({ vertexColors: true, color: 0xffffff }, extra || {}))
  const bump = (r) => { const g = new THREE.SphereGeometry(r, 14, 8); g.scale(1, 1, 0.55); return g }
  let topMat
  if (id === 1) { // kitchen: a maple cutting board on a walnut table with a gingham runner hanging off the front
    const k = kitchen(W, { clayGeo, moved }); baseGroup.add(k.group); topMat = k.topMat
  } else if (id === 2) { // attic: the lid of an old leather trunk with brass straps, studs and a lock
    topMat = matOf(0x8c5733); top(-0.32, 1.3, topMat, 0.07)
    const brass = matOf(0xd8ac4a, 0, { metalness: 0.55, roughness: 0.35 })
    for (const x of [-0.3 * W, 0.3 * W]) block(x - 0.08, x + 0.08, -0.31, -0.03, 0.06, brass, 0.65, 0.015, 0.012, false)
    const studs = []
    for (let x = -h + 0.18; x <= h - 0.15; x += 0.3) studs.push([moved(bump(0.022), x, -0.26, 0.66), 0xe3bb5e])
    add(mergeGeos(studs.map(([g, c]) => [smoothGeo(g), c])), vc(0xffffff, { metalness: 0.55, roughness: 0.35 }), 0, false)
    block(-h + 0.06, h - 0.06, -3, -0.33, 1.2, matOf(0x5e3b22), -0.02, [0.05, 0.05, 0.03, 0.03])
    for (const y of [-1.0, -1.7]) block(-h + 0.06, h - 0.06, y - 0.05, y + 0.05, 0.04, matOf(0x4a2d19), 0.6, 0.01, 0.01, false)
    block(-0.17, 0.17, -0.7, -0.36, 0.05, brass, 0.6, 0.04, 0.012, false)
    add(moved(clayGeo(circlePts(0.035, 0, -0.5, 20), { b: 0.006, depth: 0.02 }), 0, 0, 0.63), matOf(0x2a1a10), 0, false)
    for (const sx of [-1, 1]) block(sx > 0 ? h - 0.28 : -h + 0.06, sx > 0 ? h - 0.06 : -h + 0.28, -0.6, -0.34, 0.05, brass, 0.6, 0.03, 0.012, false)
  } else if (id === 3) { // rooftop: a concrete cap stone on a brick parapet
    topMat = matOf(0xd8cfc2); top(-0.17, 1.3, topMat, 0.04)
    block(-h + 0.08, h - 0.08, -3.6, -0.17, 0.9, matOf(0x8e837a), -0.12, 0.02)
    const bricks = [], bw = 0.42, bh = 0.15, gap = 0.035, x0 = -h + 0.1, x1 = h - 0.1
    for (let row = 0, y = -0.2; y > -3.5; row++, y -= bh + gap) {
      for (let x = x0 - (row % 2 ? bw / 2 : 0); x < x1; x += bw + gap) {
        const a = Math.max(x0, x), b = Math.min(x1, x + bw); if (b - a < 0.06) continue
        const shade = [0xb8533b, 0xa94a35, 0xc25e43, 0xb05039][(row * 7 + Math.round(x * 10)) & 3]
        bricks.push([moved(clayGeo(rectPts(a, b, y - bh, y), { b: 0.02, depth: 0.95, rc: 0.015, segs: 2 }), 0, 0, -0.1), shade])
      }
    }
    add(mergeGeos(bricks), vc(0xffffff, { sheen: 0.3, roughness: 0.7 }), 0)
  } else if (id === 4) { // crane tip: the end of a yellow steel I-beam with rivets; the rest of the arm runs off behind
    const steel = matOf(0xf4b62a, 0, { roughness: 0.45, sheen: 0.2 }), dark = matOf(0xd99a17, 0, { roughness: 0.5, sheen: 0.2 })
    topMat = steel; top(-0.11, 0.95, steel, 0.02, 0.03)
    block(-h + 0.03, h - 0.03, -0.53, -0.11, 0.16, dark, 0, 0.0, 0.02)
    block(-h, h, -0.64, -0.53, 0.95, steel, 0, [0.02, 0.02, 0.01, 0.01], 0.03)
    for (let x = -h + 0.1; x <= h - 0.05; x += Math.max(0.5, (W - 0.2) / 5)) block(x - 0.04, x + 0.04, -0.53, -0.11, 0.9, dark, 0, 0.0, 0.015)
    block(h - 0.07, h, -0.53, -0.11, 0.95, steel, 0, 0.0, 0.02)
    const rv = []
    for (let x = -h + 0.12; x <= h - 0.1; x += 0.24) for (const y of [-0.055, -0.585]) rv.push([moved(bump(0.022), x, y, 0.475), 0xc98c12])
    add(mergeGeos(rv.map(([g, c]) => [smoothGeo(g), c])), vc(0xffffff, { roughness: 0.4 }), 0, false)
    const arm = matOf(0xe8a91f, 0, { roughness: 0.5 })
    for (const [y0, y1] of [[-0.11, 0], [-0.64, -0.53]]) block(-16, -h, y0, y1, 0.5, arm, -1.3, 0.01, 0.02)
    for (let x = -h - 0.5; x > -16; x -= 0.9) { add(clayGeo([[x - 0.05, -0.53], [x + 0.05, -0.53], [x + 0.5, -0.11], [x + 0.4, -0.11]], { b: 0.02, depth: 0.12, rc: 0 }), arm, -1.3) }
    block(-h - 0.62, -h - 0.58, 0, 40, 0.04, matOf(0x3a3a46), -1.3, 0, 0.01, false)
  } else if (id === 5) { // above the clouds: a soft cloud slab on a heap of puffs
    const cloud = matOf(0xf8faff, 0, { roughness: 0.9, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xdfe9ff) })
    topMat = cloud; top(-0.3, 1.3, cloud, 0.14, 0.06)
    const puffs = []
    for (const [x, y, z, r] of [[-0.42, -0.62, 0.05, 0.42], [0.36, -0.66, 0.1, 0.46], [-1.05, -0.5, -0.1, 0.32], [1.05, -0.52, -0.05, 0.34], [0, -0.95, -0.2, 0.6],
      [-h - 0.05, -0.78, -0.25, 0.4], [h + 0.05, -0.8, -0.3, 0.42], [-0.8, -1.25, -0.1, 0.55], [0.85, -1.3, -0.15, 0.55], [0, -1.5, 0.1, 0.5]]) {
      if (y + r > -0.16) continue
      const g = new THREE.SphereGeometry(r, 28, 18); g.translate(x, y, z); puffs.push([g, 0xffffff])
    }
    add(mergeGeos(puffs), matOf(0xffffff, 0, { vertexColors: true, roughness: 0.9, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0xdfe9ff) }), 0)
  } else { // the Moon: a cratered rock slab on a lumpy moon rock
    const rock = matOf(0xc2c5d2, 0, { roughness: 0.8, sheen: 0.2 })
    topMat = rock; top(-0.3, 1.3, rock, 0.08)
    const cr = []
    for (const [x, y, r] of [[-0.3 * W, -0.15, 0.08], [0.05 * W, -0.19, 0.06], [0.33 * W, -0.13, 0.07]]) {
      const ring = new THREE.TorusGeometry(r, r * 0.28, 8, 24); ring.scale(1, 0.75, 0.5); ring.translate(x, y, 0.65); cr.push([ring, 0xd3d6e2])
      const disc = new THREE.CircleGeometry(r * 0.85, 20); disc.scale(1, 0.75, 1); disc.translate(x, y, 0.652); cr.push([disc, 0x9ea2b4])
    }
    add(mergeGeos(cr.map(([g, c]) => [g.index ? g : smoothGeo(g), c])), vc(0xffffff, { roughness: 0.85 }), 0, false)
    const g = smoothGeo(new THREE.IcosahedronGeometry(3.2, 5)), p = g.attributes.position, v = new THREE.Vector3()
    const pits = [[0.3, 0.9, 0.3], [-0.5, 0.7, 0.5], [0.7, 0.5, 0.5], [-0.2, 0.4, 0.9], [0.4, 0.2, 0.9]].map((a) => new THREE.Vector3(...a).normalize())
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const u = v.clone().normalize()
      let k = 1 + 0.025 * Math.sin(u.x * 9 + u.y * 5) * Math.cos(u.z * 7 - u.y * 3)
      for (const q of pits) { const dd = u.distanceTo(q); if (dd < 0.22) k -= 0.03 * (1 - (dd / 0.22) ** 2) }
      v.copy(u).multiplyScalar(3.2 * k); p.setXYZ(i, v.x, v.y, v.z)
    }
    g.computeVertexNormals(); g.translate(0, -3.55, -0.6)
    add(g, matOf(0x9a9db0, 0, { roughness: 0.85, sheen: 0.2 }), 0)
  }
  // the two low end walls (stage.lip, sim.js), same stuff as the top
  if (stage.lip > 0) for (const sx of [-1, 1]) {
    const a = sx > 0 ? h - 0.12 : -h, b = sx > 0 ? h : -h + 0.12
    block(a, b, 0, stage.lip, 1.0, topMat, 0, [0, 0, 0.03, 0.03], 0.03)
  }
  scene.add(baseGroup)
}

// ---------------------------------------------------------------- game state
const stage = BOSS_STAGE, thinker = new Thinker()
let place = 1
const placeAt = (kept) => Math.min(6, Math.max(QSTAGE || 1, 1 + kept))
let sim = null, meshes = [], held = null, ghosts = [], M = null
let phase = 'idle', aimX = 0, aimAi = 0
const cam = { k: 0, cy: 1, x: 0 }
function clearTower() { meshes.forEach(dropObj); meshes = []; dropObj(held); held = null; ghosts.forEach((g) => dropObj(g.o)); ghosts = [] }
function syncMeshes() {
  if (!sim) return
  while (meshes.length < sim.items.length) meshes.push(makeObj(sim.items[meshes.length].type, null, meshes.length))
  sim.items.forEach((it, i) => layoutBodies(meshes[i], it.bodies))
}
// A small fixed tower for the title and the map (built with the same physics, so it stands).
function demoTower(st) {
  let objs = []
  for (const [type, x, ai] of [['brick', 0, 0], ['box', 0.12, 0], ['book', -0.05, 0], ['cushion', 0.05, 0], ['ball', -0.1, 0]]) {
    const sm = new Sim(st, objs, 0); sm.add(type, x, ai, 'demo'); sm.run()
    if (!sm.fallen) objs = sm.snapshot()
  }
  return objs
}
// The scenery (background, stand, light, music). The physics under it never changes.
function setPlace(id) {
  place = id; document.body.className = 'st' + id + (current === 'result' ? ' over' : '')
  buildBase({ ...stage, id })
  if (id < 6) new Image().src = `bg/bg${innerWidth >= innerHeight ? 'w' : ''}_${id + 1}.jpg` // ready before it is needed
}
function showDemo() {
  setPlace(Math.min(6, 1 + save.best)); clearTower()
  sim = new Sim(stage, demoTower(stage), 0)
}

// ---------------------------------------------------------------- screens
const SCREENS = ['title', 'result', 'settings', 'ranks', 'rules']
let current = 'title', beforeSettings = 'title'
function show(name) {
  for (const s of SCREENS) $(s).classList.toggle('hide', s !== name)
  $('hud').classList.toggle('hide', !(name === 'hud' || (name === 'settings' && beforeSettings === 'hud') || (name === 'result')))
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur()
  current = name; document.body.classList.toggle('over', name === 'result' || (name === 'ranks' && phase === 'over'))
}
function openSettings() { if (current === 'settings') return; beforeSettings = current; show('settings'); fillSettings() }
function closeSettings() { show(beforeSettings) }
function fillSettings() {
  const T = L()
  $('setTitle').textContent = T.settings; $('musicLabel').textContent = T.music; $('sfxLabel').textContent = T.sfx
  $('langLabel').textContent = T.lang; $('fullLabel').textContent = T.full; $('setClose').textContent = T.close
  $('musicVol').value = save.music; $('sfxVol').value = save.sfx
  $('langSel').value = lang
  $('fullBtn').parentElement.classList.toggle('hide', !(document.fullscreenEnabled && document.documentElement.requestFullscreen)) // no such thing here (iPhone, some frames): no button that does nothing
  $('fullBtn').textContent = document.fullscreenElement ? T.off : T.on
}
function applyText() {
  const T = L()
  document.documentElement.lang = lang
  $('tagline').textContent = T.tag; $('playBtn').textContent = T.play; $('dropBtn').textContent = T.drop
  $('bestLine').innerHTML = ICONS.crown + save.best; $('bestLine').classList.toggle('hide', !save.best)
  $('againBtn').textContent = T.again
  if ($('rulePic1').firstChild) fillRules()
  if (M && phase === 'over') fillResult()
  fillSettings()
  if (M) { scoreLine(); setTurn(M.turnKey, M.turnAi, M.turnN); trayTitle(M.trayKey); if (M.cards) renderCards(M.cards, M.cardMode) }
}
const ink = 'stroke="#2b2350" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"'
const ICONS = {
  gear: `<svg viewBox="0 0 24 24" fill="none" ${ink}><path d="M4 7h7M17 7h3M4 17h3M13 17h7"/><circle cx="14" cy="7" r="2.6"/><circle cx="10" cy="17" r="2.6"/></svg>`,
  home: `<svg viewBox="0 0 24 24" fill="none" ${ink}><path d="M3.5 11.5 12 4l8.5 7.5M6.5 10v9.5h11V10"/></svg>`,
  rot: `<svg viewBox="0 0 24 24" fill="none" ${ink}><path d="M19.2 12a7.2 7.2 0 1 1-2.3-5.3"/><path d="M18 2.6v4.8h-4.8"/></svg>`,
  crown: '<svg viewBox="0 0 24 24"><path d="M3 7.5 7.6 11 12 4.5 16.4 11 21 7.5 19.2 19H4.8z" fill="#ffcc3d" stroke="#d99a13" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  cross: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#ff5470"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>',
}
// The AI's face: smug (it knows), think (choosing), laugh (it won), cry (somebody beat it).
function botSvg(mood) {
  const eye = { smug: '<path d="M31 47h14M55 47h14" stroke="#8ff3ff" stroke-width="7"/>', think: '<circle cx="38" cy="43" r="6.5" fill="#8ff3ff"/><circle cx="62" cy="43" r="6.5" fill="#8ff3ff"/>',
    laugh: '<path d="M30 49q8-13 16 0M54 49q8-13 16 0" stroke="#8ff3ff" stroke-width="6" fill="none"/>', cry: '<path d="M31 42l13 6-13 6M69 42l-13 6 13 6" stroke="#8ff3ff" stroke-width="5.5" fill="none"/><path d="M28 60q-5 9 0 12 6-3 0-12M72 60q5 9 0 12-6-3 0-12" fill="#5cc8ff"/>' }[mood]
  const mouth = { smug: '<path d="M42 61q10 7 18-3" stroke="#8ff3ff" stroke-width="5" fill="none"/>', think: '<path d="M45 61h10" stroke="#8ff3ff" stroke-width="5"/>',
    laugh: '<path d="M39 57h22q-2 13-11 13t-11-13z" fill="#ff5470"/>', cry: '<path d="M41 66q9-9 18 0" stroke="#8ff3ff" stroke-width="5" fill="none"/>' }[mood]
  return `<svg viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round"><path d="M50 20V9" stroke="#2b2350" stroke-width="6"/><circle cx="50" cy="8" r="7" fill="#ff5470" stroke="#2b2350" stroke-width="4"/>
<rect x="3" y="40" width="14" height="24" rx="6" fill="#ffcc3d" stroke="#2b2350" stroke-width="4"/><rect x="83" y="40" width="14" height="24" rx="6" fill="#ffcc3d" stroke="#2b2350" stroke-width="4"/>
<rect x="11" y="19" width="78" height="68" rx="22" fill="#f4f1ff" stroke="#2b2350" stroke-width="5"/><path d="M20 76q30 10 60 0" stroke="#cfc6ee" stroke-width="5" fill="none"/><rect x="21" y="31" width="58" height="42" rx="14" fill="#2b2350"/>${eye}${mouth}</svg>`
}
document.querySelectorAll('.bot[data-mood]').forEach((b) => { b.innerHTML = botSvg(b.dataset.mood) })
$('logo').innerHTML = ['UNBEATABLE', 'STACK'].map((w, r) => '<div>' + [...w].map((ch, i) => { const n = r * 3 + i; return `<i style="background:${['#ff5470', '#ffb01f', '#3d7bff', '#28b887', '#9a5cff'][n % 5]};transform:rotate(${[-5, 3, -2, 6, -4, 2][n % 6]}deg)">${ch}</i>` }).join('') + '</div>').join('')
for (const k in LANGS) $('langSel').add(new Option(LANGS[k], k))
document.querySelectorAll('[class^="ico-"]').forEach((s) => { s.innerHTML = ICONS[s.className.slice(4)] || '' })

// ---------------------------------------------------------------- HUD
function scoreLine(bump) {
  const n = $('scoreNum'); n.textContent = M ? M.kept : 0
  if (bump) { n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump') }
  // the next thing to reach: a place in the top 10, or without a list my own best
  const g = M && nextPlace(M.kept)
  $('scoreLab').textContent = L().held
  $('scoreBest').innerHTML = ICONS.crown + (g ? fill(L().goal, g) : save.best); $('scoreBest').classList.toggle('hide', !g && !(save.best > (M ? M.kept : 0)))
}
const fill = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => Number(o[k]).toLocaleString('en'))
function setTurn(key, ai = false, n) {
  if (!M) return
  if (ai && key === M.turnKey && lang === M.turnLang && n !== undefined && $('turnN')) { M.turnN = n; $('turnN').textContent = n.toLocaleString('en'); return }
  M.turnKey = key; M.turnAi = ai; M.turnN = n; M.turnLang = lang
  $('turnLine').innerHTML = key ? `<span>${ai ? `<span class="bot">${botSvg(key === 'fell' ? 'laugh' : 'think')}</span>` : ''}${L()[key]}${n !== undefined ? `<em>${L().tests.replace('{n}', `<b id="turnN">${n.toLocaleString('en')}</b>`)}</em>` : ''}</span>` : ''
  $('turnLine').classList.toggle('ai', ai)
}
function trayTitle(key) { if (M) M.trayKey = key; $('trayTitle').textContent = key ? L()[key] : '' }
// Card pictures: the same clay mesh rendered once per type into a small target (lit from the front, turned a little).
const thumbScene = new THREE.Scene(), thumbCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30), thumbCache = {}
thumbScene.add(new THREE.HemisphereLight(0xfff6ee, 0xb8a8c8, 1.3))
{ const l = new THREE.DirectionalLight(0xffffff, 2.2); l.position.set(2, 5, 8); thumbScene.add(l); const r2 = new THREE.DirectionalLight(0xffe0c0, 0.9); r2.position.set(-4, 3, -5); thumbScene.add(r2) }
function thumb(type) {
  const c = document.createElement('canvas'); c.width = c.height = 128
  if (!thumbCache[type]) {
    const N = 256, rt = new THREE.WebGLRenderTarget(N, N); rt.texture.colorSpace = THREE.SRGBColorSpace
    thumbScene.environment = envOf(5)
    const o = makeObj(type, null, 0, thumbScene), b = localBounds(type, 0)
    layoutDesign(o, 0, 0, 0); o.group.rotation.set(0.12, -0.38, 0)
    const cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2, s = Math.max(b[1] - b[0], b[3] - b[2]) / 2 * 1.14 + 0.03
    o.group.position.set(-cx, -cy, 0)
    Object.assign(thumbCam, { left: -s, right: s, top: s, bottom: -s }); thumbCam.position.set(0, 0, 10); thumbCam.updateProjectionMatrix()
    const prev = renderer.getRenderTarget(), pc = renderer.getClearAlpha()
    renderer.setRenderTarget(rt); renderer.setClearAlpha(0); renderer.clear(); renderer.render(thumbScene, thumbCam)
    const px = new Uint8Array(N * N * 4); renderer.readRenderTargetPixels(rt, 0, 0, N, N, px)
    renderer.setRenderTarget(prev); renderer.setClearAlpha(pc); rt.dispose(); dropObj(o)
    const big = document.createElement('canvas'); big.width = big.height = N
    const bg = big.getContext('2d'), img = bg.createImageData(N, N)
    for (let y = 0; y < N; y++) img.data.set(px.subarray((N - 1 - y) * N * 4, (N - y) * N * 4), y * N * 4)
    bg.putImageData(img, 0, 0); thumbCache[type] = big
  }
  c.getContext('2d').drawImage(thumbCache[type], 0, 0, 128, 128)
  return c
}
// mode: 'show' (AI is choosing, not tappable) or 'pick' (tap to give to the AI)
function renderCards(types, mode) {
  M.cards = types; M.cardMode = mode
  const box = $('cards'); box.innerHTML = ''
  for (const type of types) {
    const b = document.createElement('button')
    b.className = 'card' + (mode === 'pick' ? ' pick' : ' dim'); b.dataset.type = type
    b.appendChild(thumb(type))
    b.setAttribute('aria-label', type)
    if (mode === 'pick') b.onclick = () => { b.blur(); pickForAi(type) }
    box.appendChild(b)
  }
  $('cards').classList.remove('hide'); $('acts').classList.add('hide')
}
function markCard(type, cls) { document.querySelectorAll('.card').forEach((c) => c.classList.toggle(cls, c.dataset.type === type)) }
function showActs() { $('cards').classList.add('hide'); $('acts').classList.remove('hide'); M.cards = null }
function pop(text, types = [], high = false) { const p = $('pop'); p.classList.toggle('high', high); p.textContent = text; types.forEach((t) => p.appendChild(thumb(t))); p.classList.add('show'); clearTimeout(pop.t); pop.t = setTimeout(() => p.classList.remove('show'), 1200) }

// ---------------------------------------------------------------- ghosts (the drops the AI tests)
const MAX_GHOSTS = 14
function addGhost(type, pose, fell) {
  const mat = new THREE.MeshBasicMaterial({ color: fell ? 0xff4060 : 0xffffff, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false })
  const o = makeObj(type, mat); layoutDesign(o, pose.x, pose.y, pose.a)
  ghosts.push({ o, mat, life: 1.3 })
  while (ghosts.length > MAX_GHOSTS) dropObj(ghosts.shift().o)
}
function updateGhosts(dt, fast) {
  for (const g of ghosts) { g.life -= dt * (fast ? 4 : 1); g.mat.opacity = 0.32 * Math.max(0, Math.min(1, g.life / 0.5)) }
  const gone = ghosts.filter((g) => g.life <= 0); gone.forEach((g) => dropObj(g.o))
  ghosts = ghosts.filter((g) => g.life > 0)
}
// Wait for a thinking job, drawing the drops it tests one by one. It gets at least minT and at most maxT seconds here
// (what it thought before its turn came is extra), then answers with the best it has. A slow device that has not reached
// `least` drops by then gets up to twice maxT.
const SLOW_LEAST = 400
function wait(dt, job, minT, maxT, onGhost, least = 0) {
  M.t += dt; M.gt += dt
  if (M.gt > 0.07 && job.ghosts.length) { M.gt = 0; const g = job.ghosts.splice(Math.floor(Math.random() * job.ghosts.length), 1)[0]; addGhost(g.type, g.pose, g.fallen); onGhost(g) }
  if (M.t > (job.count < least ? maxT * 2 : maxT)) thinker.hurry(job)
  return job.out && M.t >= minT
}

// ---------------------------------------------------------------- match flow
let rolls = 0 // what this device got through on the AI's last turn
const think = (kind, more) => thinker.start({ kind, stage, objs: M.objs, turn: M.turn, level: levelFor(rolls), seed: M.rng.int(1e9) + 1, ...more })
const poolAt = (turn) => poolOf({ id: shelfAt(turn) })
function startMatch() {
  audioInit(); thinker.clear(); matchStart()
  M = { rng: makeRng((Date.now() ^ 7919) >>> 0), objs: [], turn: 0, kept: 0, tried: 0, log: [] }
  setPlace(placeAt(0)); clearTower()
  sim = new Sim(stage, [], 0)
  cam.k = 0
  playMusic(place)
  thinkGive()
  show('hud'); scoreLine(); beginAiGive()
}
// The three objects I may get, and the AI choosing among them (first = the AI's own drop, still on its way down).
function thinkGive(first) {
  const pool = poolAt(M.turn + (first ? 1 : 0)), offered = BOSS.all ? pool : offer(pool, M.rng)
  M.give = { offered, job: think('give', { offered, first }) }
}
function beginAiGive() {
  const fresh = M.turn % 4 === 0 && M.turn <= 20 && M.turn > 0
  if (fresh) pop(L().newObj, newOf(stageOf(shelfAt(M.turn))).slice(0, 3))
  M.offered = M.give.offered.slice(0, 3); M.t = 0; M.gt = 0; M.cardT = 0; M.picked = 0
  phase = 'aiGive'; renderCards(M.offered, 'show'); setTurn('aiPick', true); trayTitle('all')
}
function beginAim(type) {
  M.mine = type; phase = 'aim'; aimAi = 0
  const [lo, hi] = dropRange(stage); aimX = Math.max(lo, Math.min(hi, aimX))
  held = makeObj(type, null, sim ? sim.items.length : 0); showActs(); setTurn('mine'); trayTitle(M.turn < 4 ? 'hint' : ''); dis.start(M.kept)
  if (AUTO) setTimeout(() => {
    if (phase !== 'aim') return
    const c = choosePlace(stage, M.objs, M.turn, type, AUTO_LEVEL, M.rng, 'human')
    aimX = c.x; aimAi = c.ai; setTimeout(drop, 700)
  }, 500)
}
// The held object on the screen, and how many pixels one block is there (the distractions gather round it).
const disV = new THREE.Vector3()
function heldAt() {
  const y = held ? heldY(M.mine, aimX, aimAi) : sim.towerTop(), px = (wx) => { disV.set(wx, y, 0).project(camera); return [(disV.x + 1) / 2 * innerWidth, (1 - disV.y) / 2 * innerHeight] }
  const [x, sy] = px(aimX), [x1] = px(aimX + 1); return { x, y: sy, u: Math.abs(x1 - x) }
}
const dis = distractor({ layer: $('disLayer'), bot: botSvg, says: () => [L().say1, L().say2, L().say3, L().say4], where: heldAt, sound: sfx })
const heldY = (type, x, ai) => sim.dropPose(type, x, ai).y + 0.45
function rotate(dir = 1) { if (phase !== 'aim') return; aimAi = (aimAi + dir + ANGLES) % ANGLES; sfx('rotate') } // 1 = left (counterclockwise), -1 = right
function moveAim(dx) { if (phase !== 'aim') return; const [lo, hi] = dropRange(stage); aimX = Math.max(lo, Math.min(hi, aimX + dx)) }
function drop() {
  if (phase !== 'aim') return
  dis.stop(); phase = 'drop'; M.tw = 0; M.drop = { by: 'human', type: M.mine, x: aimX, ai: aimAi, from: heldY(M.mine, aimX, aimAi) }
  // It starts on all three objects I could hand it, while mine is still falling.
  const { type, x, ai } = M.drop, offered = offer(poolAt(M.turn + 1), M.rng)
  M.next = { offered, jobs: Object.fromEntries(offered.map((t) => [t, think('place', { type: t, pool: poolAt(M.turn + 1), first: { type, x, ai, by: 'human' } })])) }
  sfx('drop'); renderCards([M.mine], 'show'); markCard(M.mine, 'chosen'); trayTitle('')
}
// One more of my drops stood: count it, and the whole tower moves on to the next place.
function kept() {
  M.kept++
  const p = placeAt(M.kept)
  if (p !== place) { setPlace(p); playMusic(p); }
  scoreLine(true)
}
function startFall() {
  const d = M.drop
  dropObj(held); held = null
  sim = new Sim(stage, M.objs, M.turn); sim.add(d.type, d.x, d.ai, d.by)
  M.log.push({ objs: M.objs, turn: M.turn, type: d.type, x: d.x, ai: d.ai, by: d.by })
  M.acc = 0; M.pic = true; phase = 'fall'; setTurn(d.by === 'ai' ? 'ai' : 'mine', d.by === 'ai')
}
function beginPick() {
  M.offered = M.next.offered
  phase = 'pick'; renderCards(M.offered, 'pick'); setTurn('pick'); trayTitle('')
  if (AUTO) setTimeout(() => {
    if (phase === 'pick') pickForAi(chooseGive(stage, M.objs, M.turn, M.offered, AUTO_LEVEL, M.rng, 'ai').type)
  }, 900)
}
function pickForAi(type) {
  if (phase !== 'pick') return
  sfx('pick'); markCard(type, 'chosen')
  document.querySelectorAll('.card').forEach((c) => { c.onclick = null; if (c.dataset.type !== type) c.classList.add('dim') })
  M.aiType = type
  for (const t of M.offered) if (t !== type) { M.tried += M.next.jobs[t].count; thinker.stop(M.next.jobs[t]) }
  M.job = M.next.jobs[type]; M.t = 0; M.gt = 0
  M.aiX = 0; M.aiAi = 0
  held = makeObj(type, null, sim ? sim.items.length : 0); phase = 'aiThink'; setTurn('ai', true, M.job.count); trayTitle('')
}
function endMatch() {
  thinker.clear()
  phase = 'over'
  M.won = M.drop.by === 'ai'; M.fresh = M.kept > save.best
  save.best = Math.max(save.best, M.kept); if (M.won) save.beat++
  store(); fillResult(); matchOver(M.kept, M.won, M.log)
  sfx(M.won ? 'win' : 'lose')
  show('result')
}
// First match only: the three rules as pictures.
function fillRules() {
  const T = L(), bot = `<span class="bot">${botSvg('smug')}</span>`, arrow = '<svg class="arr" viewBox="0 0 24 24"><path d="M4 12h14M12 5l7 7-7 7" fill="none" stroke="#ff5470" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  for (const k of ['rule1', 'rule2', 'rule3']) $(k).textContent = T[k]
  $('rulesGo').textContent = T.play
  if ($('rulePic1').firstChild) return
  $('rulePic1').innerHTML = bot + arrow; $('rulePic1').append(thumb('box'))
  $('rulePic2').append(thumb('ball')); $('rulePic2').insertAdjacentHTML('beforeend', arrow + bot)
  $('rulePic3').append(thumb('brick')); $('rulePic3').insertAdjacentHTML('beforeend', ICONS.cross)
}
// The tower at the moment the last object touched it, for the result board.
const lastPic = document.createElement('canvas'); lastPic.width = lastPic.height = 256
const picV = new THREE.Vector3()
function takePic() {
  const cw = canvas.width, ch = canvas.height, px = (x, y) => { picV.set(x, y, 0).project(camera); return [(picV.x + 1) / 2 * cw, (1 - picV.y) / 2 * ch] }
  const top = sim.towerTop() + 0.9, [cx, y0] = px(0, top), [, y1] = px(0, -0.9), side = Math.max(y1 - y0, Math.abs(px(2.2, 0)[0] - px(-2.2, 0)[0])), g = lastPic.getContext('2d')
  g.clearRect(0, 0, 256, 256); g.drawImage(canvas, cx - side / 2, y1 - side, side, side, 0, 0, 256, 256)
}
function fillResult() {
  const T = L()
  $('resBot').innerHTML = botSvg(M.won ? 'cry' : 'laugh')
  $('resTitle').textContent = M.won ? T.win : T.lose
  $('resNum').textContent = M.kept; $('resHeld').textContent = T.held
  $('resPic').replaceChildren(lastPic); $('resFell').replaceChildren(thumb(sim?.fell ? sim.fell.type : M.drop.type)); $('resFell').insertAdjacentHTML('beforeend', ICONS.cross)
  $('resTriedL').textContent = T.tried; $('resTried').textContent = M.tried.toLocaleString('en')
  $('resNew').classList.toggle('hide', !M.fresh); $('resNew').textContent = T.fresh
  // Nobody keeps a list of winners: a win is told in the comments (12-22 사용자 "댓글로 달아라고 해야겠네")
  if (M.goal === undefined) M.goal = M.won ? null : M.fresh ? nextPlace(M.kept) : { n: save.best - M.kept + 1 } // set once: the list may hold this run a moment later
  $('resSay').textContent = M.won ? T.sayWin : M.goal ? fill(M.goal.r ? T.goal : T.toBest, M.goal) : T.sayLose; $('resSay').classList.toggle('goal', !!M.goal)
  $('vidBtn').classList.toggle('hide', !(M.won && canRecord)); $('vidBtn').textContent = M.video ? T.saveVid : T.makeVid
}

// ---------------------------------------------------------------- the win video (12-22 사용자 "영상으로 제출")
// A match is its list of drops: physics is deterministic, so the replay is the real match. It plays fast on the screen, the
// last fall slow, and what is drawn (scenery + tower + a line of text) is recorded in the browser. Nothing is sent anywhere.
const recType = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t))
const canRecord = !!(recType && canvas.captureStream)
let R = null
const bgPics = {}
function bgPic(id) { const k = `bg/bg${innerWidth >= innerHeight ? 'w' : ''}_${id}.jpg`; if (!bgPics[k]) { bgPics[k] = new Image(); bgPics[k].src = k } return bgPics[k] }
function replayDrop(i) {
  const d = M.log[i], mine = M.log.slice(0, i).filter((q) => q.by === 'human').length, p = placeAt(mine)
  if (p !== place) setPlace(p)
  bgPic(Math.min(6, p + 1))
  sim = new Sim(stage, d.objs, d.turn); sim.add(d.type, d.x, d.ai, d.by)
  while (meshes.length > sim.items.length) dropObj(meshes.pop())
  Object.assign(R, { i, acc: 0, rest: 0, mine: mine + (d.by === 'human' ? 1 : 0) })
}
function startReplay() {
  const long = Math.max(innerWidth, innerHeight), k = Math.min(devicePixelRatio || 1, 1280 / long), c = document.createElement('canvas')
  c.width = Math.round(innerWidth * k / 2) * 2; c.height = Math.round(innerHeight * k / 2) * 2
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: recType, videoBitsPerSecond: 5e6 }), parts = []
  clearTower(); show('hud'); document.body.classList.add('replay'); phase = 'replay'
  R = { c, g: c.getContext('2d'), rec, speed: Math.max(2.5, M.log.length / 9), end: 0 }
  rec.ondataavailable = (e) => parts.push(e.data)
  rec.onstop = () => { M.video = new Blob(parts, { type: recType.split(';')[0] }); R = null; phase = 'over'; document.body.classList.remove('replay'); fillResult(); show('result') }
  bgPic(1); replayDrop(0); rec.start(500)
}
function updateReplay(dt) {
  const last = R.i === M.log.length - 1
  if (R.end) { R.end += dt; sim.world.step(DT, 8, 3); if (R.end > 2.6 && R.rec.state === 'recording') R.rec.stop(); return }
  R.acc += dt * (last ? 0.8 : R.speed * (sim.steps > 420 ? 3 : 1))
  while (R.acc >= DT && !sim.done) { sim.step(); R.acc -= DT }
  if (!sim.done) return
  if (last) { R.end = dt; sfx('crash') } else if ((R.rest += dt) > 0.12) replayDrop(R.i + 1)
}
function drawReplay() {
  const { c, g } = R, W = c.width, H = c.height, u = Math.min(W, H) / 390, T = L(), pic = bgPic(place)
  g.fillStyle = '#26305c'; g.fillRect(0, 0, W, H)
  if (pic.width) { const s = Math.max(W / pic.width, H / pic.height); g.drawImage(pic, (W - pic.width * s) / 2, (H - pic.height * s) / 2, pic.width * s, pic.height * s) }
  g.drawImage(canvas, 0, 0, W, H)
  const tag = (text, y, px, bg, ink) => {
    g.font = `${getComputedStyle(document.body).fontWeight} ${px * u}px ${getComputedStyle(document.body).fontFamily}`; g.textAlign = 'center'; g.textBaseline = 'middle'
    const w = g.measureText(text).width + 28 * u, h = px * 1.7 * u
    g.fillStyle = bg; g.beginPath(); g.roundRect((W - w) / 2, y - h / 2, w, h, 12 * u); g.fill(); g.fillStyle = ink; g.fillText(text, W / 2, y)
  }
  tag('Unbeatable Stack', 30 * u, 15, 'rgba(255,255,255,0.85)', '#26305c')
  if (R.end) tag(T.win, 78 * u, 30, '#ff5d73', '#ffffff')
  else tag(`${T.held}  ${R.mine}`, 70 * u, 20, 'rgba(43,35,80,0.92)', '#ffffff')
}
async function saveVideo() {
  if (!M.video) return startReplay()
  const file = new File([M.video], 'unbeatable-stack-win.' + (M.video.type.includes('mp4') ? 'mp4' : 'webm'), { type: M.video.type })
  // phones: the share sheet (save to photos, send); elsewhere a plain download
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }) } catch (e) { if (e.name === 'AbortError') return } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}

function update(dt) {
  if (phase === 'aim' && current === 'hud') dis.tick(dt)
  if (!M || current === 'settings') return
  if (phase === 'replay') return updateReplay(dt)
  if (phase === 'aiGive') {
    // It looks through every object in play: the cards run past as it tests them, then the three worst for me stay, then one.
    M.cardT += dt
    const look = (g) => {
      if (!M.offered.includes(g.type) && M.cardT > 0.16) { M.cardT = 0; M.offered = [...M.offered.slice(1), g.type]; renderCards(M.offered, 'show') }
      markCard(g.type, 'test')
    }
    if (M.picked) { M.picked += dt; if (M.picked > 0.75) beginAim(M.give.job.out.type) }
    else if (wait(dt, M.give.job, 1.1, 2.5, look)) {
      const { type, short } = M.give.job.out
      M.tried += M.give.job.count; M.picked = dt; M.offered = short; renderCards(short, 'show'); markCard(type, 'chosen')
    }
  } else if (phase === 'aiThink') {
    const done = wait(dt, M.job, 1.3, 3.5, (g) => { M.aiX = g.x; M.aiAi = g.ai }, SLOW_LEAST)
    if (M.shown !== M.job.count) { M.shown = M.job.count; setTurn('ai', true, M.shown) }
    if (done) {
      const o = M.job.out; M.tried += M.job.count; rolls = M.job.hurried ? M.job.count : 0
      phase = 'aiMove'; M.tw = 0; M.from = { x: held.group.position.x, a: held.group.rotation.z }
      M.drop = { by: 'ai', type: M.aiType, x: o.x, ai: o.ai, from: heldY(M.aiType, o.x, o.ai) }
      thinkGive({ type: M.aiType, x: o.x, ai: o.ai, by: 'ai' })
    }
  } else if (phase === 'aiMove') {
    M.tw += dt / 0.5
    if (M.tw >= 1) { phase = 'drop'; M.tw = 0; sfx('drop') }
  } else if (phase === 'drop') {
    M.tw += dt / 0.14
    if (M.tw >= 1) startFall()
  } else if (phase === 'fall') {
    M.acc += dt * (sim.steps < 420 ? 1.5 : 5) // a balloon that just will not settle: hurry it along
    while (M.acc >= DT && !sim.done) { sim.step(); M.acc -= DT }
    if (sim.done) {
      M.turn++
      if (sim.fallen) { phase = 'crash'; M.tw = 0; setTurn('', false); pop(L().fell, [], true); sfx('crash') }
      else {
        M.objs = sim.snapshot(); sim = new Sim(stage, M.objs, M.turn); sfx('land')
        if (M.drop.by === 'human') { kept(); beginPick() } else beginAiGive()
      }
    }
  } else if (phase === 'crash') {
    M.tw += dt
    sim.world.step(DT, 8, 3)
    if (M.tw > 1.8) endMatch()
  }
}

// Held object and its aim line follow the phase.
const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false })
const aimLine = new THREE.Mesh(new THREE.BoxGeometry(0.025, 1, 0.01), lineMat); aimLine.visible = false; scene.add(aimLine)
function placeHeld(now) {
  aimLine.visible = false
  if (!held || !M) return
  const bob = Math.sin(now / 260) * 0.03
  if (phase === 'aim') {
    const y = heldY(M.mine, aimX, aimAi) + bob, a = aimAi * Math.PI * 2 / ANGLES
    const cur = held.group.rotation.z, ta = cur + (((a - cur) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI
    layoutDesign(held, aimX, y, cur + (ta - cur) * 0.35)
    const b = localBounds(M.mine, aimAi), top = sim.topOver(aimX + b[0], aimX + b[1]), bottom = y + b[2]
    aimLine.visible = bottom - top > 0.05; aimLine.scale.y = Math.max(0.01, bottom - top); aimLine.position.set(aimX, (bottom + top) / 2, 0.3)
  } else if (phase === 'aiThink') {
    const x = held.group.position.x + (M.aiX - held.group.position.x) * 0.12
    layoutDesign(held, x, heldY(M.aiType, x, M.aiAi) + bob, M.aiAi * Math.PI * 2 / ANGLES)
  } else if (phase === 'aiMove') {
    const d = M.drop, e = Math.min(1, M.tw), s = e * e * (3 - 2 * e), x = M.from.x + (d.x - M.from.x) * s
    layoutDesign(held, x, heldY(d.type, x, d.ai) + bob * (1 - s), M.from.a + (d.ai * Math.PI * 2 / ANGLES - M.from.a) * s)
  } else if (phase === 'drop') {
    const d = M.drop, rest = sim.dropPose(d.type, d.x, d.ai).y
    layoutDesign(held, d.x, d.from + (rest - d.from) * Math.min(1, M.tw), d.ai * Math.PI * 2 / ANGLES)
  }
}

// ---------------------------------------------------------------- camera: the tower top always sits between the HUD and the tray
function safeRect(W, H) {
  if ($('hud').classList.contains('hide')) return { l: 0, r: W, t: H * 0.12, b: H * 0.72 }
  const tl = $('turnLine').getBoundingClientRect(), tr = $('tray').getBoundingClientRect()
  const side = tr.width < W * 0.6
  return { l: 0, r: side ? tr.left : W, t: tl.bottom + 8, b: side ? H - 8 : tr.top - 8 }
}
function frame(W, H, dt) {
  const s = safeRect(W, H), ws = Math.max(80, s.r - s.l), hs = Math.max(80, s.b - s.t)
  const top = sim ? Math.min(sim.towerTop(), 40) : 0
  const Wn = stage.baseW + 2.2
  let want = top + (held || phase === 'aiThink' ? 2.0 : 1.2)
  let k = Math.min(ws / Wn, hs / Math.max(3.2, want + 0.7))
  k = Math.max(k, hs / 9)
  let bottom = want - hs / k
  if (bottom < -0.7) bottom = -0.7
  const cy = bottom + hs / k / 2
  const f = cam.k ? 1 - Math.exp(-dt * 3) : 1
  cam.k += (k - cam.k) * f; cam.cy += (cy - cam.cy) * f
  const D = (H / cam.k) / (2 * Math.tan(camera.fov * Math.PI / 360))
  camera.position.set(-((s.l + s.r) / 2 - W / 2) / cam.k, cam.cy + ((s.t + s.b) / 2 - H / 2) / cam.k, D)
  camera.near = Math.max(0.5, D - 20); camera.far = D + 60; camera.updateProjectionMatrix()
  // the key light and its shadow box follow the view
  const px = camera.position.x, py = camera.position.y, half = Math.max(H, W) / cam.k * 0.55 + 1, sc = sun.shadow.camera
  sun.target.position.set(px, py, 0); sun.position.set(px + 2.5, py + 9, 6)
  if (Math.abs(sc.top - half) > 0.1) { Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, near: 0.5, far: 40 }); sc.updateProjectionMatrix() }
}
let size = [0, 0]
function resize() {
  const W = innerWidth, H = innerHeight
  if (W === size[0] && H === size[1]) return
  size = [W, H]
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(W, H, false)
  camera.aspect = W / H; camera.updateProjectionMatrix()
}
let last = performance.now()
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  resize()
  update(dt)
  syncMeshes(); placeHeld(now); updateGhosts(dt, !['aiGive', 'aiThink'].includes(phase))
  frame(size[0], size[1], dt)
  renderer.render(scene, camera)
  if (M?.pic) { M.pic = false; takePic() }
  if (R) drawReplay() // same frame: the 3D canvas is only readable right after it is drawn
  requestAnimationFrame(loop)
}

// ---------------------------------------------------------------- input
let drag = null
// Press and hold: the piece keeps turning, one step at a time, until you let go (12-22 사용자 "꾸욱 누르면 회전 가능하며 좋겠는데").
// A press that has moved sideways is aiming and never turns the piece.
const HOLD = { wait: 380, every: 330, slip: 8 }
let holdT = 0, holdTurns = 0
const holdStop = () => { clearTimeout(holdT); holdT = 0 }
function holdStart() { holdStop(); holdTurns = 0; const go = () => { if (phase !== 'aim') return holdStop(); holdTurns++; rotate(); holdT = setTimeout(go, HOLD.every) }; holdT = setTimeout(go, HOLD.wait) }
addEventListener('blur', holdStop)
canvas.addEventListener('pointerdown', (e) => {
  if (phase !== 'aim') return
  drag = { id: e.pointerId, x: e.clientX, aim0: aimX }
  if (e.button === 0) holdStart()
  try { canvas.setPointerCapture(e.pointerId) } catch {}
})
canvas.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id || phase !== 'aim') return
  if (!drag.moved && Math.abs(e.clientX - drag.x) < HOLD.slip) return // a finger is never quite still
  if (!drag.moved) { drag.moved = true; drag.x += Math.sign(e.clientX - drag.x) * HOLD.slip; holdStop() }
  const [lo, hi] = dropRange(stage)
  aimX = Math.max(lo, Math.min(hi, drag.aim0 + (e.clientX - drag.x) / cam.k))
})
const endDrag = () => { drag = null; holdStop(); holdTurns = 0 }
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag)
// A held key turns at the same pace as a held press, not at the keyboard's own repeat speed.
let keyT = 0
const keyTurn = (e, dir) => { const t = performance.now(); if (e.repeat && t - keyT < HOLD.every) return; keyT = t; rotate(dir) }
addEventListener('keydown', (e) => {
  if (current !== 'hud' || e.ctrlKey || e.metaKey || e.altKey) return
  // Space drops, one press for one drop (a key still held from the last turn does not). Enter does nothing; neither may press a focused button.
  if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (e.code === 'Space' && !e.repeat) drop(); return }
  if (e.code.startsWith('Arrow')) e.preventDefault() // the page around the game (itch) must not scroll
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') moveAim(-0.08)
  else if (e.code === 'ArrowRight' || e.code === 'KeyD') moveAim(0.08)
  else if (e.code === 'ArrowUp' || e.code === 'KeyR' || e.code === 'KeyW' || e.code === 'KeyQ') keyTurn(e, 1)
  else if (e.code === 'KeyE') keyTurn(e, -1)
  else if (e.code === 'ArrowDown' || e.code === 'KeyS') drop()
})
const tap = (id, fn) => $(id).addEventListener('click', (e) => { e.currentTarget.blur(); audioInit(); fn() })
tap('playBtn', () => { if ((save.seen || AUTO) && !QS.has('rules')) startMatch(); else { fillRules(); show('rules') } })
tap('rulesGo', () => { save.seen = 1; store(); startMatch() })
initNet({ save, store, bot: botSvg, show, crown: ICONS.crown }); $('ranksHead').innerHTML = ICONS.crown
for (const id of ['setBtn1', 'setBtn3']) tap(id, openSettings)
function goHome() { dis.stop(); M = null; phase = 'idle'; thinker.clear(); bgm.pause(); showDemo(); applyText(); show('title') }
tap('hudHome', goHome)
// The turn button: a tap is one step, holding it keeps turning.
$('rotBtn').addEventListener('pointerdown', (e) => { if (e.button) return; holdStart() })
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) $('rotBtn').addEventListener(ev, () => { holdStop() })
tap('rotBtn', () => { if (!holdTurns) rotate(); holdTurns = 0 })
// PC players reach for the mouse wheel or right button to turn a piece (12-21 사용자 "왜 난 회전안돼?")
let wheelT = 0
addEventListener('wheel', (e) => { if (current !== 'hud' || phase !== 'aim') return; e.preventDefault(); const t = performance.now(); if (t - wheelT < 120) return; wheelT = t; rotate() }, { passive: false })
// Only a mouse: phones send contextmenu for a long press too, and that press already turns the piece by itself.
let downBy = 'mouse'
addEventListener('pointerdown', (e) => { downBy = e.pointerType }, true)
addEventListener('contextmenu', (e) => { if (current !== 'hud') return; e.preventDefault(); if (downBy === 'mouse') rotate() })
tap('dropBtn', drop)
tap('againBtn', () => { leaveResult(); startMatch() })
tap('homeBtn', () => { leaveResult(); goHome() })
tap('vidBtn', saveVideo)
tap('setClose', closeSettings)
$('musicVol').addEventListener('input', (e) => { save.music = +e.target.value; applyVolume(); store() })
$('sfxVol').addEventListener('input', (e) => { save.sfx = +e.target.value; applyVolume(); store(); sfx('pick') })
$('langSel').addEventListener('change', (e) => { lang = save.lang = e.target.value; store(); applyText() })
tap('fullBtn', async () => {
  try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen() } catch {}
  setTimeout(fillSettings, 200)
})
document.addEventListener('fullscreenchange', fillSettings)

// ---------------------------------------------------------------- checker hooks (play_check): only the player's aim moves it
window.__playType = 'drag'
window.__dis = dis
window.__play = () => (phase === 'aim' && current === 'hud') ? [Math.round(aimX * 10), aimAi] : null

showDemo(); applyText(); show('title')
if (QSTAGE) startMatch()
// ?auto&end=win|lose: the result screen for pictures, nothing saved
if (AUTO && QS.has('end')) {
  startMatch(); thinker.clear(); phase = 'over'
  const log = []; let objs = []
  for (const [type, x, ai] of [['brick', 0, 0], ['box', 0.12, 0], ['book', -0.05, 0], ['star', 0.9, 0], ['cushion', 0.05, 0], ['ball', 1.75, 0]]) {
    const d = { objs, turn: log.length, type, x, ai, by: log.length % 2 ? 'ai' : 'human' }; log.push(d)
    sim = new Sim(stage, objs, d.turn); sim.add(type, x, ai, d.by); sim.run(); if (sim.fallen) break
    objs = sim.snapshot()
  }
  Object.assign(M, { won: QS.get('end') === 'win', drop: { type: 'ball' }, turn: log.length, kept: 3, tried: 8421, fresh: true, log, pic: true }); fillResult(); show('result')
  window.__video = async () => M.video && { type: M.video.type, size: M.video.size, url: await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(M.video) }) }
}
requestAnimationFrame(loop)
// The start screen appears whole: words, letters and tower together (at most 4 s after the game itself has loaded).
Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 4000))]).then(() => requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.remove('boot'))))
