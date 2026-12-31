// Snowball Bear (folder snow-rescue): a little polar bear rolls a snowball through a snowed-in village.
// Episode 1 'Snow Village', six 90-second stages. Design: DESIGN.md. Platform / sound / save / settings come from Gulp Town.
import * as THREE from './vendor/three.module.min.js'
import './touch_lock.js'
import { MODELS } from './models.js'

const Q = new URLSearchParams(location.search)
const BOT = Q.has('bot')
const TURBO = Number(Q.get('turbo') || 0)
const $ = (id) => document.getElementById(id)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
if (Q.has('seed')) { let a = +Q.get('seed') || 1; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

// ---------------------------------------------------------------- text
import { TEXT, LINES, NEWS, LANGUAGES } from './text.js'
const LANG_KEYS = Object.keys(LANGUAGES)
let lang = 'en'
const t = (key) => TEXT[lang]?.[key] ?? TEXT.en[key] ?? key
const line = (key) => LINES[lang]?.[key] ?? LINES.en[key] ?? ''

// ---------------------------------------------------------------- save
const SAVE_KEY = 'snowball_bear'
const N = 12
// episodes: first and last stage index (1: Snow Village, 2: Lighthouse Town)
const EP = [[0, 5], [6, 11]]
const save = { coins: 0, runs: 0, stage: 0, stars: Array(N).fill(0), best: Array(N).fill(0), up: { time: 0, speed: 0, start: 0 }, hat: 0, saw: [], news: Array(N).fill(0), rescued: 0, saved: Array(N).fill(0), tiers: Array(N).fill(0), ended: 0, ended2: 0, clues: ['', '', '', '', '', ''], notes: [], music: 0.6, sfx: 0.9, shake: 1, lang: '' }
let saveTimer = 0
function writeSave() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const text = JSON.stringify(save)
    if (window.bridge?.storage) window.bridge.storage.set(SAVE_KEY, text).catch(() => {})
    else { try { localStorage.setItem(SAVE_KEY, text) } catch {} }
  }, 300)
}
async function readSave() {
  let text = null
  try {
    if (window.bridge?.storage) text = await window.bridge.storage.get(SAVE_KEY, false)
    else text = localStorage.getItem(SAVE_KEY)
  } catch {}
  if (typeof text !== 'string' || !text) return
  try {
    const old = JSON.parse(text)
    Object.assign(save, old, { up: { ...save.up, ...old.up } })
    for (const key of ['stars', 'best', 'news', 'saved', 'tiers']) save[key] = Array.from({ length: N }, (_, i) => +save[key]?.[i] || 0)
    save.stage = clamp(+save.stage || 0, 0, N - 1)
    if (!Array.isArray(save.saw)) save.saw = []
    if (!Array.isArray(save.clues)) save.clues = []
    save.clues = Array.from({ length: 6 }, (_, i) => save.clues[i] || '')
    if (!Array.isArray(save.notes)) save.notes = []
  } catch {}
}
const rescued = () => save.saved.reduce((a, b) => a + b, 0)

// ---------------------------------------------------------------- platform (Playgama bridge, same as Gulp Town)
const platform = {
  ready: false, audioOn: true, paused: false, adOpen: false,
  message(name) { try { window.bridge?.platform?.sendMessage(name) } catch {} },
  async init() {
    const bridge = window.bridge
    if (!bridge || window.__noBridge) return
    try {
      bridge.engine = 'javascript'
      await bridge.initialize()
      this.ready = true
      this.audioOn = bridge.platform.isAudioEnabled !== false
      const events = bridge.EVENT_NAME
      bridge.platform.on(events.AUDIO_STATE_CHANGED, (on) => { this.audioOn = on; applyVolume() })
      bridge.platform.on(events.PAUSE_STATE_CHANGED, (on) => { this.paused = on; applyVolume(); if (on) pauseRun() })
      bridge.advertisement.on(events.INTERSTITIAL_STATE_CHANGED, (s) => this.onAd(s))
      bridge.advertisement.on(events.REWARDED_STATE_CHANGED, (s) => this.onReward(s))
    } catch (error) { console.warn('bridge', error) }
  },
  onAd(state) {
    if (state === 'opened') { this.adOpen = true; applyVolume() }
    if (state === 'closed' || state === 'failed') { this.adOpen = false; this.paused = false; applyVolume(); this.afterAd() }
  },
  rewardDone: null, rewarded: false,
  onReward(state) {
    if (state === 'opened') { this.adOpen = true; applyVolume() }
    if (state === 'rewarded') this.rewarded = true
    if (state === 'closed' || state === 'failed') {
      this.adOpen = false; this.paused = false; applyVolume()
      const done = this.rewardDone; this.rewardDone = null
      done?.(this.rewarded); this.rewarded = false
    }
  },
  // At most one full-screen ad per 3 minutes, from the 3rd run, shown when the player leaves the result screen
  // (result -> ad -> the stage's lines -> the next run), never before or during the ending.
  lastAd: Date.now(), adNext: null,
  afterAd() { const next = this.adNext; this.adNext = null; clearTimeout(this.adWait); next?.() },
  interstitial(next) {
    if (!this.ready || save.runs < 3 || Date.now() - this.lastAd < 180000) { next(); return }
    this.lastAd = Date.now(); this.adNext = next
    this.adWait = setTimeout(() => { if (!this.adOpen) this.afterAd() }, 2500)
    try { window.bridge.advertisement.showInterstitial() } catch { this.afterAd() }
  },
  bannerOn: false,
  banner(on) {
    if (on === this.bannerOn) return
    this.bannerOn = on
    const real = this.ready && window.bridge.advertisement.isBannerSupported === true
    document.body.classList.toggle('adBanner', on && (real || Q.has('fakebanner')))
    document.body.classList.toggle('fakeBanner', on && Q.has('fakebanner'))
    try { if (real) on ? window.bridge.advertisement.showBanner() : window.bridge.advertisement.hideBanner() } catch {}
  },
  rewardedAd(done) {
    if (!this.ready) { done(Q.has('fakead')); return }
    this.rewardDone = done; this.rewarded = false; this.lastAd = Date.now()
    try { window.bridge.advertisement.showRewarded() } catch { this.rewardDone = null; done(false) }
  },
}
const adHelp = () => platform.ready || Q.has('fakead')

// ---------------------------------------------------------------- sound
const soundLog = []
const audio = {
  ctx: null, buffers: {}, musicGain: null, sfxGain: null, master: null, source: null, current: '', wanted: '',
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return }
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    this.ctx = new Ctx()
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination)
    this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master)
    this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master)
    applyVolume()
    for (const n of ['gulp1', 'gulp2', 'crunch', 'big', 'huge', 'click', 'buy', 'deny', 'levelup', 'end']) this.load(n)
    this.load('menu').then(() => this.music(this.wanted))
    this.load('run').then(() => this.music(this.wanted))
    this.load('wind')
  },
  async load(name) {
    try {
      const data = await (await fetch(`audio/${name}.ogg`)).arrayBuffer()
      this.buffers[name] = await this.ctx.decodeAudioData(data)
    } catch (error) { console.warn('sound', name, error) }
  },
  play(name, volume = 1, rate = 1) {
    if (Q.has('sndlog')) soundLog.push({ t: Date.now(), s: name, v: volume, r: rate })
    if (!this.ctx || !this.buffers[name]) return
    const source = this.ctx.createBufferSource(); source.buffer = this.buffers[name]; source.playbackRate.value = rate
    const gain = this.ctx.createGain(); gain.gain.value = volume
    source.connect(gain); gain.connect(this.sfxGain); source.start()
  },
  stop() { this.source?.stop(); this.source = null; this.current = ''; this.wanted = '' },
  // the ending's quiet: only the wind
  wind(on) {
    if (this.windSrc) { this.windSrc.stop(); this.windSrc = null }
    if (!on || !this.ctx || !this.buffers.wind) return
    const src = this.ctx.createBufferSource(); src.buffer = this.buffers.wind; src.loop = true
    src.connect(this.sfxGain); src.start(); this.windSrc = src
  },
  music(name, rate = 1) {
    this.wanted = name
    if (!this.ctx || !this.buffers[name]) return
    if (this.current === name) { if (this.source) this.source.playbackRate.value = rate; return }
    this.source?.stop()
    const source = this.ctx.createBufferSource(); source.buffer = this.buffers[name]; source.loop = true; source.playbackRate.value = rate
    const level = this.ctx.createGain(); level.gain.value = 1
    source.connect(level); level.connect(this.musicGain); source.start(); this.source = source; this.current = name
  },
}
function applyVolume() {
  if (!audio.ctx) return
  const silent = !platform.audioOn || platform.adOpen || platform.paused || document.hidden
  audio.master.gain.value = silent ? 0 : 1
  audio.musicGain.gain.value = save.music * 0.55
  audio.sfxGain.gain.value = save.sfx
}
document.addEventListener('visibilitychange', () => { applyVolume(); if (document.hidden) pauseRun() })
addEventListener('pointerdown', () => audio.unlock(), true); addEventListener('keydown', () => audio.unlock(), true)

// ---------------------------------------------------------------- stages
// The goal of stages 1-5: bring out every snowed-in house (mounds). Mound sizes step up from 'just takeable at the start'
// to the stage's own house (hero), which needs the ball grown to about `goal`. Stage 6 keeps size + ring (the dam).
// goal: radius needed for the biggest mound (the hero's), and stage 6's size. half: half the play area. mounds: snowed-in houses (deep: only the roof comes out).
// slope: height falls this much per metre toward +z (sled hill), negative rises (mountain). ice: the lake's radius (slippery).
const STAGES = [
  { scale: 1.4, from: 1, goal: 6.2, half: 44, mounds: 6, grow: 0.68, spread: 20, size: [2.4, 4], small: 1300, mid: 140, big: 6, people: 26, start: [0, 30] },
  { time: 84, heroK: 1.06, scale: 1.9, from: 2.6, goal: 8, half: 46, mounds: 5, size: [4, 5.6], small: 840, mid: 165, big: 14, people: 28, slope: 0.16, sleds: true, start: [0, -40] },
  { time: 78, heroK: 1.06, scale: 2, from: 3.8, goal: 10.2, half: 50, mounds: 6, size: [4.2, 6.2], deep: true, small: 880, mid: 165, big: 18, people: 30, start: [0, 42] },
  { time: 74, heroK: 1.07, scale: 2.5, from: 5, goal: 9.8, half: 56, mounds: 4, size: [5, 7.5], ice: 26, small: 920, mid: 195, big: 22, people: 30, huts: true, start: [0, 50] },
  { time: 70, heroK: 1.14, scale: 3, from: 6.4, goal: 11.8, half: 62, mounds: 5, size: [6, 8.5], train: true, small: 960, mid: 225, big: 30, people: 32, cornice: true, start: [0, 54] },
  { scale: 3.4, from: 7.6, goal: 12.8, half: 58, mounds: 4, size: [6, 8], slope: 0.07, small: 1040, mid: 255, big: 34, people: 30, final: true, start: [0, 50] },
  // episode 2 'Lighthouse Town' (gamedev-kit/narrative/2026-11-08_snowball_episode2.md). ep: 2 = sea look, the lighthouse beam
  // sweeping the snow (light: how bright, it weakens stage by stage), set: the things lying about. boat: the stage's own 'house'
  // is a frozen boat (big: the ship). crates: piles of crates. wind: pushes sideways. lookUp: rescued people look up at the light.
  // foot: footprints going up only. door: the last stage's goal is the ice-blocked lighthouse door.
  { ep: 2, set: 'sea', sea: true, light: 1, boat: 'small', scale: 1.6, from: 1.6, goal: 7, half: 46, mounds: 6, grow: 0.7, spread: 18, size: [2.6, 4.4], small: 1200, mid: 150, big: 8, people: 28, start: [0, 32] },
  { time: 84, heroK: 1.06, ep: 2, set: 'market', sea: true, light: 0.85, crates: true, scale: 2, from: 3, goal: 8.8, half: 48, mounds: 5, small: 880, mid: 120, big: 12, people: 28, start: [0, -38] },
  { time: 80, heroK: 1.06, ep: 2, set: 'sea', light: 0.72, wind: 0.32, lookUp: true, grow: 0.95, scale: 2.2, from: 4, goal: 10, half: 50, mounds: 5, small: 880, mid: 165, big: 16, people: 30, start: [0, 40] },
  { time: 76, heroK: 1.07, ep: 2, set: 'sea', sea: true, light: 0.6, boat: 'big', ice: 24, grow: 1.25, scale: 2.5, from: 5, goal: 10.5, half: 56, mounds: 5, small: 920, mid: 190, big: 18, people: 30, start: [0, 50] },
  { time: 72, heroK: 1.08, ep: 2, set: 'sea', light: 0.45, deep: true, foot: true, grow: 0.8, scale: 3, from: 6.4, goal: 13.5, half: 60, mounds: 6, small: 960, mid: 220, big: 26, people: 32, start: [0, 54] },
  { ep: 2, set: 'sea', light: 0.32, door: true, final: true, scale: 3.4, from: 7.6, goal: 14, half: 58, mounds: 4, size: [6, 8], slope: 0.07, small: 1040, mid: 255, big: 30, people: 30, start: [0, 50] },
]
const STAR_TIME = 60
const UPGRADES = [
  { id: 'time', name: 'upTime', desc: 'upTimeD', base: 60, grow: 1.5, max: 10 },
  { id: 'speed', name: 'upSpeed', desc: 'upSpeedD', base: 50, grow: 1.45, max: 10 },
  { id: 'start', name: 'upStart', desc: 'upStartD', base: 80, grow: 1.55, max: 10 },
]
const COIN_PER_STUCK = 0.15
const upCost = (u) => Math.round(u.base * Math.pow(u.grow, save.up[u.id]))
// bear hats: opened by stars (total over all stages)
const HATS = [{ c: 0xe2342d, stars: 0 }, { c: 0x2f7de0, stars: 3 }, { c: 0x34c759, stars: 6 }, { c: 0xffc145, stars: 9 }, { c: 0xb06cff, stars: 12 }, { c: 0xff7ab8, stars: 18 }]
const starTotal = () => save.stars.reduce((a, b) => a + b, 0)
// episodes: 1 = stages 1-6, 2 = stages 7-12 (opens when episode 1's ending has been seen)
const EP_START = [0, 6], epOf = (i) => (i >= 6 ? 1 : 0)
const isLocked = (i) => i > 0 && (i === 6 ? !save.ended : save.stars[i - 1] < 1)

// ---------------------------------------------------------------- shapes (flat colours, merged)
const COLOR = new THREE.Color()
function paint(geometry, color) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  COLOR.set(color)
  const count = g.attributes.position.count, colors = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) { colors[i * 3] = COLOR.r; colors[i * 3 + 1] = COLOR.g; colors[i * 3 + 2] = COLOR.b }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); g.deleteAttribute('uv')
  return g
}
function merge(parts) {
  let total = 0
  for (const p of parts) total += p.attributes.position.count
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3)
  let at = 0
  for (const p of parts) { pos.set(p.attributes.position.array, at * 3); nor.set(p.attributes.normal.array, at * 3); col.set(p.attributes.color.array, at * 3); at += p.attributes.position.count }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return out
}
// shape, colour, position, scale [sx, sy, sz], turn [rx, ry, rz]
function G(geometry, c, x = 0, y = 0, z = 0, s = null, r = null) {
  if (s) geometry.scale(s[0], s[1], s[2])
  if (r) { geometry.rotateX(r[0]); geometry.rotateY(r[1]); geometry.rotateZ(r[2]) }
  return paint(geometry.translate(x, y, z), c)
}
const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d)
const BALL = (r, d = 1) => new THREE.IcosahedronGeometry(r, d)
const CYL = (a, b, h, s = 8) => new THREE.CylinderGeometry(a, b, h, s)
const CONE = (r, h, s = 7) => new THREE.ConeGeometry(r, h, s)
const RING = (r, tk, arc = Math.PI * 2) => new THREE.TorusGeometry(r, tk, 5, 12, arc)
const WHITE = 0xffffff, DARK = 0x2a2a3a, WOOD = 0x9a6234, SNOW = 0xf2f6ff, TINT = 0xffffff
const bytes = (b64) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0))
function kenney(name, wall = null, roof = null) {
  const m = MODELS[name]
  const p16 = new Int16Array(bytes(m.p).buffer), c8 = bytes(m.c), i16 = new Uint16Array(bytes(m.i).buffer)
  const pos = new Float32Array(p16.length), col = new Float32Array(c8.length)
  for (let i = 0; i < p16.length; i++) pos[i] = p16[i] * m.q
  for (let i = 0; i < c8.length; i++) col[i] = c8[i] / 255
  if (wall !== null) { COLOR.set(wall); for (let i = 0; i < col.length; i += 3) { const r = col[i], g = col[i + 1], b = col[i + 2]; if (Math.min(r, g, b) > 0.45 && Math.max(r, g, b) - Math.min(r, g, b) < 0.06) { const k = r; col[i] = COLOR.r * k; col[i + 1] = COLOR.g * k; col[i + 2] = COLOR.b * k } } }
  // roofs carry snow
  if (roof !== null) { for (let i = 0; i < col.length; i += 3) { const r = col[i], g = col[i + 1], b = col[i + 2]; if (g > r * 1.4 && g > b * 1.15 && g > 0.08) { col[i] = 0.93; col[i + 1] = 0.95; col[i + 2] = 1 } } }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(new THREE.BufferAttribute(i16, 1))
  const flat = g.toNonIndexed(); flat.computeVertexNormals()
  return flat
}

// Every kind that can lie in the snow. r: size (a snowball sticks it when r < ball * STICK). who: a villager's thing (the glove clue).
const COATS = [0xe2342d, 0x2f7de0, 0xffc145, 0x34c759, 0xb06cff, 0xff7ab8, 0x1fbfb0]
function buildKinds() {
  return {
    glove: { r: 0.28, who: true, tint: true, parts: [G(BALL(0.18, 0), TINT, 0, 0.14, 0, [1, 0.7, 1.25]), G(BALL(0.08, 0), TINT, 0.16, 0.14, 0.06), G(CYL(0.12, 0.12, 0.1), WHITE, 0, 0.14, -0.22, null, [Math.PI / 2, 0, 0])] },
    hat: { r: 0.32, who: true, tint: true, parts: [G(CONE(0.22, 0.36), TINT, 0, 0.24), G(CYL(0.24, 0.24, 0.1), WHITE, 0, 0.06), G(BALL(0.08, 0), WHITE, 0, 0.44)] },
    scarf: { r: 0.36, who: true, tint: true, parts: [G(RING(0.22, 0.07), TINT, 0, 0.08, 0, null, [Math.PI / 2, 0, 0]), G(BOX(0.12, 0.04, 0.4), TINT, 0.18, 0.04, 0.24)] },
    boot: { r: 0.34, who: true, tint: true, parts: [G(BOX(0.2, 0.3, 0.22), TINT, 0, 0.15), G(BOX(0.2, 0.14, 0.42), TINT, 0, 0.07, 0.1), G(BOX(0.24, 0.06, 0.26), WHITE, 0, 0.3)] },
    earmuff: { r: 0.3, who: true, tint: true, parts: [G(RING(0.18, 0.03, Math.PI), DARK, 0, 0.12, 0), G(BALL(0.09, 0), TINT, -0.18, 0.12), G(BALL(0.09, 0), TINT, 0.18, 0.12)] },
    lump: { r: 0.3, parts: [G(BALL(0.26, 0), SNOW, 0, 0.16, 0, [1, 0.7, 1])] },
    carrot: { r: 0.26, parts: [G(CONE(0.07, 0.42, 5), 0xff7a1a, 0, 0.07, 0, null, [0, 0, Math.PI / 2])] },
    bucket: { r: 0.36, parts: [G(CYL(0.2, 0.15, 0.32), 0x6aa6d8, 0, 0.16), G(RING(0.17, 0.015, Math.PI), DARK, 0, 0.32)] },
    lantern: { r: 0.4, parts: [G(BOX(0.22, 0.3, 0.22), 0xffd76a, 0, 0.2), G(CONE(0.18, 0.12, 4), DARK, 0, 0.42, 0, null, [0, Math.PI / 4, 0]), G(BOX(0.24, 0.04, 0.24), DARK, 0, 0.04)] },
    fish: { r: 0.32, parts: [G(BALL(0.18, 0), 0x8fb8d8, 0, 0.12, 0, [1.6, 0.7, 0.6]), G(CONE(0.12, 0.16, 4), 0x8fb8d8, -0.32, 0.12, 0, null, [0, 0, Math.PI / 2])] },
    crate: { r: 0.55, parts: [G(BOX(0.7, 0.6, 0.7), 0xc78a4a, 0, 0.3), G(BOX(0.74, 0.08, 0.74), SNOW, 0, 0.62)] },
    barrel: { r: 0.6, parts: [G(CYL(0.36, 0.36, 0.8, 9), 0xa8693a, 0, 0.4), G(CYL(0.37, 0.37, 0.06, 9), DARK, 0, 0.2), G(CYL(0.37, 0.37, 0.06, 9), DARK, 0, 0.6), G(CYL(0.36, 0.36, 0.08, 9), SNOW, 0, 0.82)] },
    mailbox: { r: 0.7, parts: [G(BOX(0.5, 0.45, 0.7), 0xd8463a, 0, 1), G(BOX(0.52, 0.1, 0.72), SNOW, 0, 1.27), G(BOX(0.1, 0.8, 0.1), DARK, 0, 0.4)] },
    skis: { r: 0.8, parts: [G(BOX(0.12, 0.04, 1.6), 0xff5d5d, -0.1, 0.03), G(BOX(0.12, 0.04, 1.6), 0xff5d5d, 0.1, 0.03), G(CYL(0.03, 0.03, 1.1), DARK, 0.3, 0.55, 0, null, [0.3, 0, 0])] },
    sled: { r: 0.9, tint: true, parts: [G(BOX(0.7, 0.12, 1.4), TINT, 0, 0.32), G(BOX(0.06, 0.06, 1.6), DARK, -0.3, 0.1), G(BOX(0.06, 0.06, 1.6), DARK, 0.3, 0.1), G(BOX(0.06, 0.24, 0.06), DARK, -0.3, 0.2, 0.5), G(BOX(0.06, 0.24, 0.06), DARK, 0.3, 0.2, -0.5)] },
    fence: { r: 1, parts: [G(BOX(2, 0.12, 0.08), WOOD, 0, 0.7), G(BOX(2, 0.12, 0.08), WOOD, 0, 0.35), ...[-0.9, -0.3, 0.3, 0.9].map((x) => G(BOX(0.14, 1, 0.12), WOOD, x, 0.5)), G(BOX(2.1, 0.1, 0.2), SNOW, 0, 1.02)] },
    bench: { r: 1, parts: [G(BOX(1.5, 0.1, 0.5), WOOD, 0, 0.45), G(BOX(1.5, 0.45, 0.08), WOOD, 0, 0.75, -0.22), G(BOX(0.1, 0.45, 0.45), DARK, -0.6, 0.22), G(BOX(0.1, 0.45, 0.45), DARK, 0.6, 0.22), G(BOX(1.5, 0.12, 0.5), SNOW, 0, 0.56)] },
    deco: { r: 1.1, parts: [G(BALL(0.55, 1), SNOW, 0, 0.5), G(BALL(0.38, 1), SNOW, 0, 1.25), G(CONE(0.06, 0.3, 5), 0xff7a1a, 0, 1.28, 0.42, null, [Math.PI / 2, 0, 0]), G(BALL(0.05, 0), DARK, -0.13, 1.38, 0.33), G(BALL(0.05, 0), DARK, 0.13, 1.38, 0.33)] },
    pine: { r: 1.2, parts: [G(CYL(0.14, 0.18, 0.6), WOOD, 0, 0.3), G(CONE(0.9, 1.4), 0x2e7d5b, 0, 1.1), G(CONE(0.66, 1.1), 0x2e7d5b, 0, 1.75), G(CONE(0.5, 0.4), SNOW, 0, 2.2)] },
    cart: { r: 1.7, parts: [G(BOX(2.2, 0.8, 1.4), 0xb8563a, 0, 0.8), G(BOX(2.3, 0.2, 1.5), SNOW, 0, 1.3), G(CYL(0.4, 0.4, 0.14, 10), DARK, -0.7, 0.4, 0.75, null, [Math.PI / 2, 0, 0]), G(CYL(0.4, 0.4, 0.14, 10), DARK, 0.7, 0.4, 0.75, null, [Math.PI / 2, 0, 0]), G(CYL(0.4, 0.4, 0.14, 10), DARK, -0.7, 0.4, -0.75, null, [Math.PI / 2, 0, 0]), G(CYL(0.4, 0.4, 0.14, 10), DARK, 0.7, 0.4, -0.75, null, [Math.PI / 2, 0, 0])] },
    snowman: { r: 2.1, parts: [G(BALL(1.1, 1), SNOW, 0, 1), G(BALL(0.75, 1), SNOW, 0, 2.4), G(BALL(0.5, 1), SNOW, 0, 3.4), G(CONE(0.1, 0.5, 5), 0xff7a1a, 0, 3.4, 0.65, null, [Math.PI / 2, 0, 0]), G(CYL(0.42, 0.42, 0.5), DARK, 0, 3.95), G(CYL(0.6, 0.6, 0.06), DARK, 0, 3.72), G(RING(0.6, 0.12), 0xe2342d, 0, 2.95, 0, null, [Math.PI / 2, 0, 0])] },
    sleigh: { r: 2.3, parts: [G(BOX(1.8, 1, 3.2), 0xc0392b, 0, 1), G(BOX(1.9, 0.7, 1.2), 0xc0392b, 0, 1.7, -1), G(BOX(0.12, 0.12, 3.8), 0xffc145, -0.8, 0.25), G(BOX(0.12, 0.12, 3.8), 0xffc145, 0.8, 0.25), G(BOX(1.9, 0.2, 3.3), SNOW, 0, 1.55)] },
    bigpine: { r: 2.6, parts: [G(CYL(0.3, 0.4, 1.2), WOOD, 0, 0.6), G(CONE(2, 2.8), 0x27694c, 0, 2.2), G(CONE(1.5, 2.2), 0x27694c, 0, 3.6), G(CONE(1.05, 1.8), 0x27694c, 0, 4.8), G(CONE(0.7, 0.7), SNOW, 0, 5.7)] },
    boat: { r: 2.5, parts: [G(BOX(1.8, 0.8, 4.4), 0x3a6fb0, 0, 0.5), G(BOX(1.6, 0.16, 4.2), WOOD, 0, 0.95), G(CYL(0.06, 0.06, 3), DARK, 0, 2.4), G(BOX(1.9, 0.2, 4.5), SNOW, 0, 1.05)] },
    car: { r: 3.4, parts: [G(BOX(2.6, 2.2, 6.2), 0x7a3b8c, 0, 1.6), G(BOX(2.7, 0.3, 6.4), SNOW, 0, 2.85), ...[-1.8, 1.8].flatMap((z) => [G(BOX(2.7, 0.5, 0.9), DARK, 0, 0.3, z)]), ...[-2, -0.7, 0.6, 1.9].map((z) => G(BOX(2.64, 0.6, 0.7), 0xffd76a, 0, 1.9, z))] },
    bread: { r: 0.4, parts: [G(BALL(0.3, 1), 0xd99a4e, 0, 0.18, 0, [1.5, 0.7, 0.9]), G(BOX(0.06, 0.02, 0.5), 0xf2d29a, -0.15, 0.36, 0, null, [0, 0.4, 0]), G(BOX(0.06, 0.02, 0.5), 0xf2d29a, 0.15, 0.36, 0, null, [0, 0.4, 0])] },
    cup: { r: 0.3, parts: [G(CYL(0.16, 0.13, 0.3), 0xe8e0d0, 0, 0.15), G(RING(0.09, 0.03), 0xe8e0d0, 0.18, 0.16, 0), G(CYL(0.14, 0.14, 0.02), 0x5a3a24, 0, 0.29)] },
    note: { r: 0.3, parts: [G(BOX(0.5, 0.03, 0.36), 0xfff6dc, 0, 0.03), G(BOX(0.5, 0.03, 0.36), 0xf4ead0, 0, 0.07, -0.02, null, [0.35, 0, 0]), G(BALL(0.06, 0), 0xd8463a, 0, 0.1, 0.1)] },
    mound: { r: 4, parts: [G(BALL(1, 2), SNOW, 0, 0, 0, [1, 0.62, 1])] },
    // episode 2: the harbour
    buoy: { r: 0.45, parts: [G(BALL(0.26, 1), 0xe2342d, 0, 0.26), G(CYL(0.27, 0.27, 0.1, 10), WHITE, 0, 0.26), G(CYL(0.03, 0.03, 0.3), DARK, 0, 0.62)] },
    rope: { r: 0.42, parts: [G(RING(0.24, 0.07), 0xc9a46a, 0, 0.07, 0, null, [Math.PI / 2, 0, 0]), G(RING(0.15, 0.07), 0xc9a46a, 0, 0.16, 0, null, [Math.PI / 2, 0, 0])] },
    net: { r: 0.75, parts: [G(BALL(0.5, 1), 0x6f8a6a, 0, 0.25, 0, [1.2, 0.5, 1]), G(BALL(0.12, 0), 0xffc145, 0.3, 0.45, 0.2), G(BALL(0.12, 0), 0xffc145, -0.3, 0.42, -0.1), G(BOX(0.74, 0.08, 0.74), SNOW, 0, 0.52)] },
    anchor: { r: 0.95, parts: [G(BOX(0.16, 1.2, 0.16), 0x4a5068, 0, 0.7), G(RING(0.4, 0.08, Math.PI), 0x4a5068, 0, 0.45, 0, null, [0, 0, Math.PI]), G(BOX(0.7, 0.12, 0.12), 0x4a5068, 0, 1.15), G(RING(0.14, 0.05), 0x4a5068, 0, 1.4)] },
    kite: { r: 0.6, tint: true, parts: [G(BOX(0.62, 0.04, 0.62), TINT, 0, 0.08, 0, null, [0, Math.PI / 4, 0]), G(BOX(0.04, 0.03, 1.2), WHITE, 0.55, 0.06, 0.55, null, [0, Math.PI / 4, 0]), G(BALL(0.08, 0), 0xffc145, 0.75, 0.08, 0.75)] },
    cat: { r: 0.45, tint: true, parts: [G(BALL(0.22, 1), TINT, 0, 0.2, 0, [1, 0.85, 1.3]), G(BALL(0.15, 1), TINT, 0, 0.42, 0.24), G(CONE(0.06, 0.12, 4), TINT, -0.08, 0.57, 0.24), G(CONE(0.06, 0.12, 4), TINT, 0.08, 0.57, 0.24), G(CYL(0.035, 0.035, 0.4), TINT, 0, 0.3, -0.34, null, [0.9, 0, 0])] },
    chair: { r: 0.6, parts: [G(BOX(0.6, 0.08, 0.6), WOOD, 0, 0.5), G(BOX(0.6, 0.6, 0.08), WOOD, 0, 0.85, -0.26), ...[[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].map(([x, z]) => G(BOX(0.07, 0.5, 0.07), WOOD, x, 0.25, z)), G(BOX(0.62, 0.08, 0.62), SNOW, 0, 0.58)] },
  }
}
const KIND_SMALL = ['glove', 'hat', 'scarf', 'boot', 'earmuff', 'lump', 'lump', 'lump', 'carrot', 'bucket', 'lantern']
const KIND_MID = ['crate', 'barrel', 'mailbox', 'skis', 'sled', 'fence', 'bench', 'deco', 'pine']
const KIND_BIG = ['cart', 'snowman', 'sleigh', 'bigpine']
// each stage's set of things (S.set): fill = the small stuff that is nobody's, mid, big
const KIND_SETS = {
  sea: { fill: ['lump', 'lump', 'fish', 'buoy', 'rope', 'bucket'], mid: ['crate', 'barrel', 'net', 'anchor', 'fence', 'bench', 'deco'], big: ['boat', 'cart', 'snowman', 'bigpine'] },
  market: { fill: ['lump', 'fish', 'fish', 'buoy', 'rope', 'bucket', 'lantern'], mid: ['crate', 'crate', 'barrel', 'net', 'bench', 'deco'], big: ['cart', 'boat', 'snowman'] },
}

// ---------------------------------------------------------------- scene: night snow
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 900)
const SKY = 0x1c2550
scene.background = new THREE.Color(SKY)
scene.fog = new THREE.Fog(0x2a3466, 90, 260)
scene.add(new THREE.HemisphereLight(0xa4b2e0, 0x2a2f58, 1.05))
const moon = new THREE.DirectionalLight(0xbcd0ff, 1.15); moon.castShadow = true
moon.shadow.mapSize.setScalar(matchMedia('(pointer: coarse)').matches ? 1024 : 2048); moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.04
scene.add(moon, moon.target)
const MOON_DIR = new THREE.Vector3(0.5, 1, 0.35).normalize()
function aimMoon(x, z, span) {
  moon.target.position.set(x, 0, z); moon.position.set(x + MOON_DIR.x * 120, MOON_DIR.y * 120, z + MOON_DIR.z * 120)
  const c = moon.shadow.camera
  if (c.right !== span) { c.left = -span; c.right = span; c.top = span; c.bottom = -span; c.near = 1; c.far = 280; c.updateProjectionMatrix() }
}
const SOLID = new THREE.MeshLambertMaterial({ vertexColors: true })
const GLOW = new THREE.MeshBasicMaterial({ color: 0xffc66a })
const STEAM = new THREE.MeshBasicMaterial({ color: 0xe8eeff, transparent: true, opacity: 0.55, depthWrite: false })
const dummy = new THREE.Object3D()

// falling snow: a box of flakes that follows the camera
const FLAKES = 900
const flakeGeo = new THREE.BufferGeometry(), flakePos = new Float32Array(FLAKES * 3)
for (let i = 0; i < FLAKES; i++) { flakePos[i * 3] = rnd(-60, 60); flakePos[i * 3 + 1] = rnd(0, 60); flakePos[i * 3 + 2] = rnd(-60, 60) }
flakeGeo.setAttribute('position', new THREE.BufferAttribute(flakePos, 3))
const flakes = new THREE.Points(flakeGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.85, depthWrite: false }))
flakes.frustumCulled = false; scene.add(flakes)

// ---------------------------------------------------------------- the world of one stage
const world = { steam: [], stage: 0, half: 40, items: [], meshes: {}, hash: new Map(), ground: null, extras: new THREE.Group(), houses: [], people: [], kinds: buildKinds(), whoTotal: 0, mounds: 0, cornice: null, ring: null }
for (const name in world.kinds) { const k = world.kinds[name]; k.geometry = merge(k.parts); k.geometry.computeBoundingBox(); k.h = k.geometry.boundingBox.max.y }
scene.add(world.extras)
const CELL = 8
const hashKey = (x, z) => (Math.floor((x + 600) / CELL) << 11) | Math.floor((z + 600) / CELL)
let slope = 0
const height = (x, z) => -slope * z
function hashAdd(item) { const key = hashKey(item.x, item.z); if (!world.hash.has(key)) world.hash.set(key, []); world.hash.get(key).push(item) }

function snowTexture() {
  const size = 1024, c = document.createElement('canvas'); c.width = c.height = size
  const g = c.getContext('2d')
  g.fillStyle = '#e8eefc'; g.fillRect(0, 0, size, size)
  for (let i = 0; i < 1600; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(214,224,248,.35)' : 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(Math.random() * size, Math.random() * size, 10 + Math.random() * 30, 8 + Math.random() * 18, Math.random() * 3, 0, 7); g.fill() }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(6, 6)
  return tex
}
const SNOW_TEX = snowTexture()

function clearWorld() {
  for (const name in world.meshes) { scene.remove(world.meshes[name]) }
  if (world.ground) { scene.remove(world.ground); world.ground.geometry.dispose() }
  world.extras.clear()
  world.meshes = {}; world.items = []; world.hash.clear(); world.houses = []; world.people = []; world.steam = []; world.hero = null; world.clock = null; world.followers = null; world.coldHut = null; world.plaza = null; world.flow = null; world.cornice = null; world.ring = null; world.lake = null; world.door = null; world.chair = null; world.foot = null
}

function addHouse(x, z, deep, built = true, model = null) {
  const name = model || pick(['house_a', 'house_b', 'house_c', 'cottage_a', 'cottage_b', 'cottage_c'])
  const geometry = kenney(name, pick([0xf4e1c1, 0xd9b48a, 0xc9d6ea, 0xe8b9b0, 0xbfd4c0]), 1)
  geometry.computeBoundingBox()
  const b = geometry.boundingBox, w = b.max.x - b.min.x, h = b.max.y, d = b.max.z - b.min.z
  const scale = 4.4 / Math.max(w, d)
  const house = new THREE.Group()
  const mesh = new THREE.Mesh(geometry, SOLID); mesh.castShadow = mesh.receiveShadow = true
  house.add(mesh)
  // warm windows: lit from inside, they read at night
  for (const side of [-1, 1]) { const win = new THREE.Mesh(BOX(w * 0.16, h * 0.16, 0.05), GLOW); win.position.set(side * w * 0.22, h * 0.32, b.max.z + 0.03); house.add(win) }
  house.scale.setScalar(scale); house.rotation.y = pick([0, Math.PI / 2, Math.PI, -Math.PI / 2])
  const sink = deep ? h * scale * 0.62 : 0
  house.position.set(x, height(x, z) - sink, z)
  house.visible = built
  world.extras.add(house)
  const record = { x, z, r: 2.6, group: house, top: h * scale - sink + height(x, z), deep }
  world.houses.push(record)
  return record
}

// villagers: little round people in coats; wave from the door or, in the deep lane, from the roof with a blanket on
const PERSON = merge([G(CYL(0.22, 0.28, 0.6, 7), TINT, 0, 0.3), G(BALL(0.2, 1), 0xf3d2b0, 0, 0.78), G(CONE(0.2, 0.26, 6), TINT, 0, 1.02)])
const ARM = merge([G(BOX(0.09, 0.36, 0.09), TINT, 0, 0.18)])
const BLANKET = merge([G(CYL(0.3, 0.36, 0.52, 7), 0x8a6fbf, 0, 0.32)])
function addPerson(x, y, z, color, mode, look = 0) {
  const g = new THREE.Group()
  const body = new THREE.Mesh(PERSON, new THREE.MeshLambertMaterial({ vertexColors: true, color })); body.castShadow = true
  const arm = new THREE.Mesh(ARM, body.material); arm.position.set(0.24, 0.55, 0)
  g.add(body, arm)
  if (mode === 'roof') g.add(new THREE.Mesh(BLANKET, SOLID))
  g.position.set(x, y, z); g.rotation.y = look
  world.extras.add(g)
  const p = { g, arm, mode, phase: rnd(0, 6), x, y, z }
  world.people.push(p)
  return p
}

function buildWorld(index, opts = {}) {
  clearWorld()
  const S = STAGES[index], half = S.half
  world.stage = index; world.half = half; slope = S.slope || 0
  epLook(S)
  const seg = 48, span = half * 2 + 120
  const ground = new THREE.PlaneGeometry(span, span, seg, seg).rotateX(-Math.PI / 2)
  const p = ground.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  ground.computeVertexNormals()
  world.ground = new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ map: SNOW_TEX, color: 0xdde4f8 }))
  world.ground.receiveShadow = true; scene.add(world.ground)
  // edges: pines and drifts around the play area
  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2, rr = half + rnd(6, 20), x = Math.cos(a) * rr * 1.05, z = Math.sin(a) * rr * 1.05
    if ((S.cornice || S.final || S.sea) && z < -half * 0.7) continue // keep the cliff (or the sea) in sight
    const k = world.kinds.bigpine, m = new THREE.Mesh(k.geometry, SOLID); m.position.set(x, height(x, z), z); m.scale.setScalar(rnd(1, 1.8)); m.castShadow = true; world.extras.add(m)
  }
  const records = []
  const add = (kind, x, z, color = null) => { if (Math.abs(x) > half || Math.abs(z) > half) return; records.push({ kind, x, z, rot: rnd(0, 6.28), color }) }
  const sx = S.start[0], sz = S.start[1]
  const clear = (x, z, room) => Math.hypot(x - sx, z - sz) > room
  // snowed-in houses: a mound over each; the ball takes the mound and the house comes out
  const spots = []
  if (index !== 3) spots.push({ x: sx + rnd(-6, 6), z: sz - Math.sign(sz || 1) * 20, hero: true })
  for (let tries = 0; spots.length < S.mounds && tries < 600; tries++) {
    const x = rnd(-half + 8, half - 8), z = rnd(-half + 8, half - 8)
    if (!clear(x, z, 16) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < (S.spread || 13))) continue
    if (S.ice && Math.hypot(x, z) < S.ice + 6) continue
    if (S.final && z < -half + 22) continue
    spots.push({ x, z })
  }
  world.mounds = spots.length
  world.houseTotal = spots.length + (S.huts ? 1 : 0)
  // sizes step up: the smallest comes off at the start, the stage's own house needs the ball grown to `goal` (it is the last one)
  const rest = spots.filter((s) => !s.hero), small = S.from * (S.deep ? 0.95 : 1.08), big = S.goal / 0.87 * 0.97 * (S.heroK || 1)
  rest.forEach((s, i) => records.push({ kind: 'mound', x: s.x, z: s.z, rot: 0, color: null, size: S.final ? lerp(S.size[0], S.size[1], i / Math.max(1, rest.length - 1)) : lerp(small, spots.some((x) => x.hero) ? big * 0.86 : big, i / Math.max(1, rest.length - 1)) }))
  for (const s of spots) if (s.hero) records.push({ kind: 'mound', x: s.x, z: s.z, rot: 0, color: null, size: big, hero: true })
  // the lake (stage 4): slippery ice and fishing huts on the shore
  if (S.ice) {
    const lake = new THREE.Mesh(new THREE.CircleGeometry(S.ice, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xa8d4f0, transparent: true, opacity: 0.92 }))
    lake.position.y = 0.04; lake.receiveShadow = true; world.extras.add(lake); world.lake = S.ice
    for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4, x = Math.cos(a) * (S.ice + 4), z = Math.sin(a) * (S.ice + 4); hut(x, z, i === 0 && !!S.huts) }
    for (let i = 0; i < 6; i++) add('boat', rnd(-S.ice, S.ice) * 0.6, rnd(-S.ice, S.ice) * 0.6)
    for (let i = 0; i < 40; i++) { const a = rnd(0, 6.28), rr = rnd(0, S.ice - 2); add('fish', Math.cos(a) * rr, Math.sin(a) * rr) }
  }
  // the station (stage 5): buried train cars on a line, and the cliff with the cracked cornice behind
  if (S.train) {
    for (let i = 0; i < 6; i++) add('car', -24 + i * 9.6, -half + 18)
    const rails = new THREE.Mesh(BOX(half * 2, 0.06, 2.2), new THREE.MeshLambertMaterial({ color: 0x6b6f80 })); rails.position.set(0, 0.03, -half + 18); world.extras.add(rails)
    // only the station clock shows above the snow; its hands still go round
    const tower = new THREE.Group(), tx = 14, tz = -half + 10
    tower.add(new THREE.Mesh(merge([G(BOX(2.4, 3, 2.4), 0x9a5a4a, 0, 1.5), G(CONE(2, 1.4, 4), SNOW, 0, 3.7, 0, null, [0, Math.PI / 4, 0]), G(CYL(0.9, 0.9, 0.1, 16), 0xfff6dc, 0, 1.9, 1.22, null, [Math.PI / 2, 0, 0])]), SOLID))
    const hand = (len) => { const m = new THREE.Mesh(BOX(0.08, len, 0.04), new THREE.MeshBasicMaterial({ color: 0x2a2a3a })); m.geometry.translate(0, len / 2, 0); m.position.set(0, 1.9, 1.3); tower.add(m); return m }
    tower.position.set(tx, height(tx, tz), tz); world.extras.add(tower)
    world.clock = { big: hand(0.75), small: hand(0.5), set: false }
    world.hero = { x: tx, z: tz, clock: true }
  }
  if (S.door) lighthouseClimb(half)
  else if (S.cornice || S.final) cliff(half, S.final)
  if (S.ep === 2) ep2World(S, add, half, spots)
  // sled hill (stage 2): rows of sleds down the slope
  if (S.sleds) for (let row = 0; row < 7; row++) for (let i = 0; i < 9; i++) add('sled', -half + 8 + i * 10 + rnd(-2, 2), -half + 12 + row * 12, pick(COATS))
  // things: people's things are the clue (a glove, a hat...), the rest is the stuff of a snowed-in village
  let who = 0
  const heaps = Array.from({ length: Math.round(S.small / 14) }, () => [rnd(-half, half), rnd(-half, half)])
  for (let i = 0; i < S.small; i++) {
    let x = rnd(-half, half), z = rnd(-half, half)
    if (Math.random() < 0.5) { const [hx, hz] = pick(heaps), a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * 3.4; x = hx + Math.cos(a) * d; z = hz + Math.sin(a) * d }
    if (i < S.people) { const s = pick(spots); if (s && Math.random() < 0.6) { x = s.x + rnd(-8, 8); z = s.z + rnd(-8, 8) } add(KIND_SMALL[i % 5], x, z, pick(COATS)); who++ } else add(pick(KIND_SETS[S.set]?.fill || KIND_SMALL.slice(5)), x, z)
  }
  for (let i = 0; i < S.mid; i++) { const x = rnd(-half, half), z = rnd(-half, half); if (clear(x, z, 8)) add(pick(KIND_SETS[S.set]?.mid || KIND_MID), x, z, pick(COATS)) }
  for (let i = 0; i < S.big; i++) { const x = rnd(-half, half), z = rnd(-half, half); if (clear(x, z, 14)) add(pick(KIND_SETS[S.set]?.big || KIND_BIG), x, z) }
  // instanced meshes per kind
  const counts = {}
  for (const r of records) counts[r.kind] = (counts[r.kind] || 0) + 1
  for (const name in counts) {
    const k = world.kinds[name], mesh = new THREE.InstancedMesh(k.geometry, SOLID, counts[name])
    mesh.castShadow = name !== 'mound' && k.r >= 0.8; mesh.receiveShadow = name === 'mound'; mesh.frustumCulled = false; k.next = 0
    world.meshes[name] = mesh; scene.add(mesh)
  }
  records.forEach((rec, id) => {
    const k = world.kinds[rec.kind]
    const sc = rec.kind === 'mound' ? 1 : (rec.kind === 'car' || rec.kind === 'boat' ? 1 : KIND_BIG.includes(rec.kind) ? Math.min(S.scale || 1, 1.8) : S.scale || 1) // train cars and boats are big already; big things stop at 1.8x or they wall the stage off
    const r = rec.kind === 'mound' ? rec.size : k.r * sc
    const item = { ...rec, id, r, s: sc, alive: true, index: k.next++, who: !!k.who, mass: 0.12 + 0.13 * r * r }
    if (rec.kind === 'mound') {
      item.mass = 0.5 * r * r; item.house = rec.hero && S.boat ? addBoat(rec.x, rec.z, S.boat) : addHouse(rec.x, rec.z, !!S.deep, false, rec.hero && index === 0 ? 'shop_a' : null)
      if (rec.hero) world.hero = item
      // only a chimney shows above the snow, breathing a little steam (somebody is inside)
      const deco = new THREE.Group(), top = height(rec.x, rec.z) + r * 0.62
      const chim = new THREE.Mesh(merge([G(BOX(0.7, 1.4, 0.7), 0x8a4a3a, 0, 0.7), G(BOX(0.85, 0.2, 0.85), SNOW, 0, 1.45)]), SOLID); chim.position.set(rec.x + r * 0.25, top - 0.5, rec.z - r * 0.1); deco.add(chim)
      for (let k = 0; k < 4; k++) { const puff = new THREE.Mesh(BALL(0.35, 1), STEAM); puff.position.set(rec.x + r * 0.25, top + 1.2 + k * 0.8, rec.z - r * 0.1); puff.userData.k = k; deco.add(puff) }
      world.extras.add(deco); item.deco = deco; world.steam.push(deco)
      const ring = new THREE.Mesh(new THREE.RingGeometry(r * 1.02, r * 1.02 + 0.35 + r * 0.04, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a6a, transparent: true, opacity: 0.75, depthWrite: false }))
      ring.position.set(rec.x, height(rec.x, rec.z) + 0.06, rec.z); deco.add(ring); item.ring = ring
      if (rec.hero) heroStart(item, deco, top)
    }
    world.meshes[rec.kind].setColorAt(item.index, COLOR.set(k.tint && rec.color !== null ? rec.color : WHITE))
    place(item); hashAdd(item); world.items.push(item)
  })
  for (const name in world.meshes) { world.meshes[name].instanceMatrix.needsUpdate = true; if (world.meshes[name].instanceColor) world.meshes[name].instanceColor.needsUpdate = true }
  world.whoTotal = who
  if (!S.final) addPlaza(S)
}
function hut(x, z, cold) {
  const g = new THREE.Group()
  g.add(new THREE.Mesh(merge([G(BOX(2.6, 2, 2.4), 0x8a5a3a, 0, 1), G(CONE(2.1, 1.3, 4), SNOW, 0, 2.6, 0, null, [0, Math.PI / 4, 0]), G(BOX(0.4, 1.2, 0.4), DARK, 0.7, 2.9)]), SOLID))
  g.children[0].castShadow = true
  g.position.set(x, height(x, z), z); g.lookAt(0, g.position.y, 0); world.extras.add(g)
  const rec = { x, z, r: 1.8, group: g, hut: true, cold }
  world.houses.push(rec)
  const smoke = new THREE.Group(); smoke.add(new THREE.Object3D()); smoke.children[0].position.y = height(x, z) + 2.6
  for (let k = 0; k < 4; k++) { const puff = new THREE.Mesh(BALL(0.3, 1), STEAM); puff.position.set(x, 0, z); puff.userData.k = k; smoke.add(puff) }
  smoke.visible = !cold; world.extras.add(smoke); world.steam.push(smoke); rec.smoke = smoke
  if (cold) { world.coldHut = rec; world.hero = { x, z, hut: true } }
}
// the cliff at the far edge: a wall of rock with a snow cornice that has a crack (stage 5 clue 3, stage 6 the ending)
function cliff(half, final) {
  const g = new THREE.Group(), z = -half - 6
  for (let i = 0; i < 9; i++) { const rock = new THREE.Mesh(merge([G(CONE(14, 34, 5), 0x5a5f80, 0, 17)]), SOLID); rock.position.set(-half - 10 + i * (half * 2 + 20) / 8, height(0, z) - 2, z - rnd(4, 12)); rock.castShadow = true; g.add(rock) }
  const cornice = new THREE.Group()
  const lip = new THREE.Mesh(merge([G(BOX(half * 1.6, 6, 10), SNOW, 0, 0, 0), G(BALL(5, 1), SNOW, 0, 1, 4, [half * 0.3, 0.6, 0.6])]), SOLID); lip.castShadow = true
  const crack = new THREE.Group(), dark = new THREE.MeshBasicMaterial({ color: 0x0b1028 })
  let cx = -half * 0.55, cy = 2.4
  while (cx < half * 0.55) { const nx = cx + rnd(3, 5.5), ny = 2.4 + (Math.random() < 0.5 ? -1 : 1) * rnd(0.6, 1.4), len = Math.hypot(nx - cx, ny - cy); const seg = new THREE.Mesh(BOX(len + 0.4, 0.8, 1.6), dark); seg.position.set((cx + nx) / 2, (cy + ny) / 2, 6.6); seg.rotation.z = Math.atan2(ny - cy, nx - cx); crack.add(seg); cx = nx; cy = ny }
  cornice.add(lip, crack); cornice.position.set(0, height(0, z) + 24, z + 2)
  g.add(cornice); world.extras.add(g)
  world.cornice = { group: cornice, z, y: cornice.position.y, fall: 0, crackY: cornice.position.y + 2.4, crackZ: z + 2 + 7 }
  if (final) {
    // the place to stop the slide: a soft blue ring at the foot of the cliff
    // (2026-11-08 사용자 결정 A: '여길 막는다'로 읽히게) a band across the path the slide will take, right above the village
    const rz = -half * 0.15, ring = new THREE.Group()
    const band = new THREE.Mesh(new THREE.PlaneGeometry(22, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.45, depthWrite: false }))
    ring.add(band)
    for (const sx of [-1, 1]) { const edge = new THREE.Mesh(new THREE.PlaneGeometry(22, 0.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.95, depthWrite: false })); edge.position.z = sx * 3; ring.add(edge) }
    ring.position.set(0, height(0, rz) + 0.12, rz); world.extras.add(ring); world.ring = { mesh: ring, x: 0, z: rz, band: true }
    // the snow path: from the crack down to the band, small lumps keep sliding along it all stage
    const top = z + 10, flow = []
    const path = new THREE.Mesh(new THREE.PlaneGeometry(5, rz - top).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }))
    path.position.set(0, height(0, (top + rz) / 2) + 0.06, (top + rz) / 2); world.extras.add(path)
    for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(BALL(0.5, 0), new THREE.MeshLambertMaterial({ color: 0xf4f8ff })); m.userData.k = i / 26; m.userData.x = rnd(-1.8, 1.8); world.extras.add(m); flow.push(m) }
    world.flow = { list: flow, top, end: rz }
  }
}

const Q_TILT = new THREE.Quaternion(), AXIS = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0)
function place(item, scale = 1) {
  const k = world.kinds[item.kind]
  if (item.kind === 'mound') { dummy.position.set(item.x, height(item.x, item.z), item.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(item.r * scale, item.r * 0.62 * scale, item.r * scale) }
  else { dummy.position.set(item.x, height(item.x, item.z), item.z); dummy.rotation.set(0, item.rot, 0); dummy.scale.setScalar(scale * (item.s || 1)) }
  if (!item.alive) dummy.scale.setScalar(0)
  dummy.updateMatrix(); world.meshes[item.kind].setMatrixAt(item.index, dummy.matrix)
}

// ---------------------------------------------------------------- the snowball and the bear
const ball = { x: 0, z: 0, r: 1, shown: 1, vx: 0, vz: 0, q: new THREE.Quaternion(), group: new THREE.Group(), shell: new THREE.Group() }
const ballMesh = new THREE.Mesh(BALL(1, 3), new THREE.MeshLambertMaterial({ color: 0xf7faff, map: SNOW_TEX, flatShading: true }))
ballMesh.castShadow = true
ball.group.add(ballMesh); scene.add(ball.group, ball.shell)
const bear = new THREE.Group()
const FUR = 0xf6f2ea
const bearBody = new THREE.Mesh(merge([
  G(BALL(0.62, 1), FUR, 0, 0.75, 0, [1, 1.05, 0.95]), G(BALL(0.42, 1), FUR, 0, 1.55, 0.18),
  G(BALL(0.13, 0), FUR, -0.28, 1.88, 0.12), G(BALL(0.13, 0), FUR, 0.28, 1.88, 0.12),
  G(BALL(0.17, 0), FUR, 0, 1.48, 0.55, [1, 0.8, 1]), G(BALL(0.06, 0), DARK, 0, 1.53, 0.7),
  G(BALL(0.05, 0), DARK, -0.15, 1.65, 0.53), G(BALL(0.05, 0), DARK, 0.15, 1.65, 0.53),
  G(BALL(0.2, 0), FUR, -0.32, 0.18, 0.12), G(BALL(0.2, 0), FUR, 0.32, 0.18, 0.12),
  G(BALL(0.16, 0), FUR, -0.42, 0.95, 0.42), G(BALL(0.16, 0), FUR, 0.42, 0.95, 0.42),
]), SOLID)
bearBody.castShadow = true
const scarfMat = new THREE.MeshLambertMaterial({ color: 0xe2342d })
const bearScarf = new THREE.Mesh(RING(0.36, 0.09), scarfMat); bearScarf.rotation.x = Math.PI / 2; bearScarf.position.y = 1.22
const bearHat = new THREE.Mesh(merge([G(CONE(0.3, 0.42, 8), WHITE, 0, 0.21), G(BALL(0.09, 0), WHITE, 0, 0.45)]), new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xe2342d }))
bearHat.position.set(0, 1.86, 0.12)
bear.add(bearBody, bearScarf, bearHat); scene.add(bear)
// stuck things ride on the shell (turned with the ball); old ones sink in as the ball grows
const STUCK_MAX = 160
const stuckMats = new Map()
const stuckMat = (c) => { if (!stuckMats.has(c)) stuckMats.set(c, new THREE.MeshLambertMaterial({ vertexColors: true, color: c })); return stuckMats.get(c) }
const INV = new THREE.Quaternion(), V = new THREE.Vector3()
function stickMesh(kindName, color, wx, wy, wz, sc = 1) {
  const k = world.kinds[kindName]
  const m = new THREE.Mesh(k.geometry, stuckMat(k.tint && color !== null ? color : WHITE)); m.scale.setScalar(sc)
  V.set(wx - ball.x, wy - (height(ball.x, ball.z) + ball.r), wz - ball.z)
  if (V.lengthSq() < 0.01) V.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))
  V.normalize()
  INV.copy(ball.q).invert(); V.applyQuaternion(INV)
  m.position.copy(V).multiplyScalar(ball.r * 0.9); m.quaternion.setFromUnitVectors(UP, V)
  m.userData.r = ball.r; m.userData.who = !!k.who; m.userData.kind = kindName
  ball.shell.add(m)
  if (ball.shell.children.length > STUCK_MAX) ball.shell.remove(ball.shell.children[0])
  return m
}

// the rescue pup (rewarded helper): runs about near the ball and fetches what it can reach
const HELP_TIME = 12
const pup = { on: false, left: 0, x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, wait: 0, group: new THREE.Group() }
pup.group.add(new THREE.Mesh(merge([
  G(BALL(0.4, 1), 0xc68a4a, 0, 0.5, 0, [1, 0.8, 1.4]), G(BALL(0.3, 1), 0xc68a4a, 0, 0.85, 0.5), G(BALL(0.1, 0), DARK, 0, 0.82, 0.82),
  G(BALL(0.12, 0), 0x7a4a24, -0.22, 1.02, 0.42, [0.6, 1.3, 0.6]), G(BALL(0.12, 0), 0x7a4a24, 0.22, 1.02, 0.42, [0.6, 1.3, 0.6]),
  ...[[-0.2, 0.3], [0.2, 0.3], [-0.2, -0.3], [0.2, -0.3]].map(([x, z]) => G(CYL(0.07, 0.07, 0.3), 0xc68a4a, x, 0.15, z)),
  G(RING(0.2, 0.05), 0xe2342d, 0, 0.66, 0.42, null, [Math.PI / 2.4, 0, 0]),
  // the little cask on the collar (a rescue dog's, though nobody says so)
  G(CYL(0.09, 0.09, 0.2), 0xb07a3a, 0, 0.48, 0.55, null, [0, 0, Math.PI / 2]),
]), SOLID))
pup.group.children[0].castShadow = true; pup.group.visible = false; scene.add(pup.group)
const pupRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.9, depthWrite: false })); pupRing.position.y = 0.06; pup.group.add(pupRing)

// things on the way into the ball (from a pup or from a house that just came out)
const flyers = []
function fly(kindName, color, x, y, z, delay = 0, sc = 1) {
  const k = world.kinds[kindName], m = new THREE.Mesh(k.geometry, stuckMat(k.tint && color !== null ? color : WHITE)); m.scale.setScalar(sc)
  m.visible = false; scene.add(m)
  flyers.push({ m, kind: kindName, color, x, y, z, age: -delay, who: !!k.who, sc })
}
function updateFlyers(dt) {
  for (let i = flyers.length - 1; i >= 0; i--) {
    const f = flyers[i]; f.age += dt
    if (f.age < 0) { if (f.hold) { f.m.visible = true; f.m.position.set(f.x, f.y + (1.1 + f.age) * 0.8, f.z); f.m.rotation.y += dt * 4 } continue } // the hero's glove floats up from the door first
    f.m.visible = true
    const p = clamp(f.age / 0.7, 0, 1), by = height(ball.x, ball.z) + ball.r
    f.m.position.set(lerp(f.x, ball.x, p), lerp(f.y, by, p) + Math.sin(p * Math.PI) * 3, lerp(f.z, ball.z, p)); f.m.rotation.y += dt * 9
    if (p >= 1) {
      scene.remove(f.m); flyers.splice(i, 1)
      stickMesh(f.kind, f.color, ball.x, by + ball.r, ball.z, f.sc)
      grow(world.kinds[f.kind].r * f.sc); if (f.who) gotWho()
      if (f.kind === 'note') { game.note = true; if (!save.notes.includes(world.stage)) { save.notes.push(world.stage); writeSave() } }
      audio.play('gulp2', 0.6, 1.3)
    }
  }
}

// ---------------------------------------------------------------- run
const game = { slow: 0, heroCam: 0, state: 'load', time: 90, total: 90, spent: 0, who: 0, stuck: 0, finished: false, coins: 0, shake: 0, punch: 0, intro: 0, firstMove: false, doubled: false, more: false, moreLeft: 0, helped: false, helpOffers: 0, helpOffer: 0, helpCool: 0, lastGain: 0, saved: 0, capture: -1, clue3: false, next: null }
const input = { x: 0, z: 0, active: false, id: null, ox: 0, oy: 0, keys: new Set() }
const STICK = 0.82
const GROW = 0.42, MOUND_GROW = 0.15
const baseSpeed = () => 6.6 + save.up.speed * 0.5
const startRadius = () => 1 + save.up.start * 0.12

function resetRun() {
  const S = STAGES[save.stage]
  buildWorld(save.stage)
  ball.x = S.start[0]; ball.z = S.start[1]; ball.vx = ball.vz = 0; ball.q.identity(); ball.shell.clear()
  ball.group.visible = true; ball.shell.visible = true
  resetTrail(); for (const r of returns) scene.remove(r.m); returns.length = 0; ball.lift = 0
  ball.r = ball.shown = S.from + startRadius() - 1
  game.total = game.time = (STAGES[save.stage].time || 90) + save.up.time * 3
  Object.assign(game, { spent: 0, who: 0, stuck: 0, finished: false, coins: 0, shake: 0, punch: 0, intro: save.stage === 0 ? 2.4 : STAGES[save.stage].ep === 2 ? 1.8 : 0.6, firstMove: false, doubled: false, more: false, helped: false, helpOffers: 0, helpOffer: 0, helpCool: 8, lastGain: 0, saved: 0, houses: 0, failShown: false, bonus: 0, clue3: false, heroDone: false, note: false, outro: 0 })
  for (const f of flyers) scene.remove(f.m)
  flyers.length = 0; pupOff(); $('helpRing').classList.add('hide')
  camera.position.set(ball.x, 9, ball.z + 9)
}
function beginRun() {
  audio.unlock()
  resetRun()
  show('hud'); hide_('title'); hide_('result'); hide_('pause'); hide_('panel'); hide_('talk')
  game.state = 'run'; audio.music('run')
  platform.message('gameplay_started')
  $('hand').classList.toggle('hide', save.runs > 0)
  // stage 1 opens with the bear's own door: snow pours out, the bear tumbles out after it
  if (save.stage === 0) { burst(ball.x, ball.z + 1, 60, 1.2, 0xffffff); audio.play('huge', 0.7, 1.3); game.shake = 0.5 }
  updateHud()
}
// the stage's lines (first time only) before the run; the tap on 'next' starts it
function startStage() {
  audio.unlock(); audio.play('click')
  const i = save.stage
  if (save.saw.includes(i) || BOT) { beginRun(); return }
  // a breath between stages: the snowy square with its growing crowd, no buttons, then the lines (a tap skips)
  hide_('title'); hide_('result'); hide_('hud'); game.state = 'title'; buildSquare()
  const go = () => { if (game.interlude !== go) return; game.interlude = null; canvas.removeEventListener('pointerdown', go); showTalk(TALK[i], () => { save.saw.push(i); writeSave(); beginRun() }) }
  game.interlude = go; canvas.addEventListener('pointerdown', go)
  setTimeout(go, i === 0 ? 1200 : 3000)
}
// the lines before each stage (DESIGN.md): mayor / bear, a radio before the last one
const TALK = [
  [['mayor', 's1a'], ['bear', 's1b']], [['mayor', 's2a'], ['bear', 's2b']], [['mayor', 's3a'], ['bear', 's3b']],
  [['mayor', 's4a'], ['bear', 's4b']], [['mayor', 's5a'], ['bear', 's5b']], [['radio', 's6a'], ['bear', 's6b']],
  [['fisher', 's7a'], ['bear', 's7b']], [['vendor', 's8a'], ['bear', 's8b']], [['kid', 's9a'], ['bear', 's9b']],
  [['captain', 's10a'], ['bear', 's10b']], [['girl', 's11a'], ['bear', 's11b']], [['radio', 's12a'], ['bear', 's12b']],
]
function showTalk(rows, done) {
  hide_('title'); hide_('result'); show('talk')
  const box = $('talkRows'); box.innerHTML = ''
  rows.forEach(([who, key], i) => {
    const row = document.createElement('div'); row.className = `say ${who}`; row.style.animationDelay = `${i * 0.6}s`
    row.innerHTML = `<i class="face ${who}"></i><div><small>${t(who)}</small><p>${line(key)}</p></div>`
    box.appendChild(row)
  })
  $('talkGo').textContent = t('next')
  game.next = done
  if (BOT || Q.has('ending') || Q.has('ending2')) setTimeout(() => $('talkGo').click(), 2600)
}

function grow(r) { ball.r = Math.sqrt(ball.r * ball.r + (0.12 + 0.13 * r * r) * GROW * (STAGES[world.stage].grow || 1)) }
function growMound(r) { ball.r = Math.sqrt(ball.r * ball.r + r * r * MOUND_GROW) }
function gotWho() { game.who++; if (save.ended) heartPop() }
function heartPop() { const h = document.createElement('i'); h.className = 'heart'; $('float').appendChild(h); setTimeout(() => h.remove(), 900) }

function stick(item) {
  item.alive = false; place(item)
  world.meshes[item.kind].instanceMatrix.needsUpdate = true
  game.lastGain = game.spent; game.stuck++
  if (item.kind === 'mound') { reveal(item); return }
  stickMesh(item.kind, item.color, item.x, height(item.x, item.z) + 0.3, item.z, item.s)
  grow(item.r)
  if (item.who) gotWho()
  if (item.kind === 'car' && world.stage === 4) heroDone(item.x, height(item.x, item.z), item.z)
  if (item.r >= 2) { burst(item.x, item.z, 26, 1.2, 0xffffff); game.shake = Math.max(game.shake, 0.4); audio.play('big', 0.9, rnd(0.95, 1.1)) }
  else if (item.r >= 0.8) { audio.play('crunch', 0.6, rnd(0.9, 1.2)); burst(item.x, item.z, 4, 0.6, 0xffffff) }
  else audio.play(Math.random() < 0.5 ? 'gulp1' : 'gulp2', 0.45, clamp(0.9 + ball.r * 0.05, 0.9, 1.5))
}
// a mound goes into the ball: the house under it comes out, lights on, the family waves; a glove comes flying
function reveal(item) {
  const h = item.house
  growMound(item.r); item.deco?.removeFromParent()
  h.group.visible = true; h.group.position.y -= 3; h.rise = 0
  burst(item.x, item.z, 70, 2, 0xffffff); game.shake = Math.max(game.shake, 0.8); game.punch = 1
  audio.play('huge', 0.9, 1.1)
  const n = 2 + Math.floor(Math.random() * 2)
  const away = Math.atan2(item.z - ball.z, item.x - ball.x) // the side of the house facing away from the ball
  for (let i = 0; i < n; i++) {
    const a = away - Math.PI / 2 + ((i + 0.5) / n) * Math.PI + rnd(-0.2, 0.2)
    if (h.deep) addPerson(item.x + Math.cos(a) * 1.2, h.top + 0.3, item.z + Math.sin(a) * 1.2, pick(COATS), 'roof', Math.atan2(ball.x - item.x, ball.z - item.z))
    else { const d = Math.max(3.4, h.r + 1.2); addPerson(item.x + Math.cos(a) * d, height(item.x, item.z), item.z + Math.sin(a) * d, pick(COATS), 'door', Math.atan2(ball.x - item.x, ball.z - item.z)) }
  }
  game.saved += n
  game.houses++
  if (item.hero) { game.slow = 0.5; game.heroCam = 1; game.shake = 1.4; audio.play('huge', 1, 0.9); setTimeout(() => audio.play('levelup', 1), 250); for (const p of world.people.slice(-n)) { p.mode = 'crowd'; p.jump = 0.9; p.y = p.g.position.y } }
  // the family's things that the ball rolled up go back to them (heart + coin), then they fall in behind the ball
  const fam = world.people.slice(-n)
  giveBack(fam)
  setTimeout(() => { for (const p of fam) joinTrail(p) }, 1300)
  if (item.waiting) { for (const p of item.waiting) { p.y = h.top + 0.1; p.g.position.y = p.y } game.saved += item.waiting.length; setTimeout(() => { for (const p of item.waiting) joinTrail(p) }, 1500) }
  if (item.hero) { heroDone(item.x, height(item.x, item.z), item.z); if (world.stage === 0) { const aw = V.set(item.x - ball.x, 0, item.z - ball.z).normalize(); clueAt(0, 0.35, item.x + aw.x * 2, height(item.x, item.z) + 2, item.z + aw.z * 2, 10) } }
  if (item.hero && world.stage === 0) { fly('glove', 0xe2342d, item.x + Math.cos(away) * 3.4, height(item.x, item.z) + 2.6, item.z + Math.sin(away) * 3.4, 1.1, 3.2); flyers[flyers.length - 1].hold = true }
  if (h.deep && save.stage === 2) clueAt(1, 0.9, item.x, h.top + 0.6, item.z, 8)
}

// ---------------------------------------------------------------- each stage's little story (DESIGN '판의 이야기')
// The stage's own house: a start picture before it comes out, a moment when it does, and a folded note (the stage's last line).
function heroStart(item, deco, top) {
  const st = world.stage
  if (st === 1) { const sled = new THREE.Mesh(world.kinds.sled.geometry, stuckMat(0xe2342d)); sled.position.set(item.x - item.r * 0.2, top - 0.3, item.z + item.r * 0.1); sled.rotation.set(1.2, 0.3, 0); deco.add(sled) }
  if (STAGES[st].ep === 2) ep2HeroStart(item, deco, top)
  if (st === 2) item.waiting = [0, 1, 2].map((k) => addPerson(item.x + (k - 1) * 1.1, top - 0.1, item.z, COATS[k + 2], 'roof', Math.atan2(ball.x - item.x, ball.z - item.z)))
}
function heroDone(x, y, z) {
  const st = world.stage
  if (game.heroDone) return
  game.heroDone = true
  if (st === 0) fly('bread', null, x, y + 2, z, 0.9)
  if (st === 1) {
    // the two kids come down on their sled behind the bear
    const g = new THREE.Group(), sled = new THREE.Mesh(world.kinds.sled.geometry, stuckMat(0xe2342d)); g.add(sled)
    for (const k of [-0.25, 0.3]) { const kid = new THREE.Mesh(PERSON, new THREE.MeshLambertMaterial({ vertexColors: true, color: k < 0 ? 0xffc145 : 0x2f7de0 })); kid.scale.setScalar(0.75); kid.position.set(0, 0.3, k); g.add(kid) }
    g.position.set(x, y, z); world.extras.add(g); world.followers = { g, x, z }
  }
  if (st === 2) { const kid = world.people[world.people.length - 1], mom = world.people[world.people.length - 2]; if (mom && kid) { mom.mode = 'mom'; mom.g.lookAt(kid.g.position.x, mom.g.position.y, kid.g.position.z) } }
  if (st === 3) {
    // the cold hut warms up: smoke again, the old fisherman comes out and holds out a cup
    world.coldHut.smoke.visible = true; game.houses++
    addPerson(x + 1.8, y, z + 1.8, 0x8a6fbf, 'door', Math.atan2(ball.x - x, ball.z - z))
    fly('cup', null, x + 1.8, y + 1.2, z + 1.8, 0.8)
  }
  if (st === 4) {
    // out of the train car they come, hand in hand; the stationmaster sets the clock
    for (let k = 0; k < 6; k++) { const p = addPerson(x - 3 + k * 1.05, y, z + 3, COATS[k % COATS.length], 'hands', 0); p.arm.rotation.z = -1.4 }
    if (world.clock) world.clock.set = true
  }
  if (STAGES[st].ep === 2) ep2HeroDone(x, y, z)
  fly('note', null, x, y + 2.5, z, 1.4)
}

const canMore = () => !game.more && save.runs >= 1 && adHelp()
function offerMore() {
  $('helpRing').classList.add('hide'); game.helpOffer = 0
  game.more = true; game.state = 'more'; game.moreLeft = 5; game.time = 0; updateHud()
  platform.message('gameplay_stopped'); audio.play('end', 0.6)
  $('moreBtn').textContent = t('moreTime'); $('moreNo').textContent = t('quit'); $('moreBtn').disabled = false
  show('more')
}
function moreDone(ok) {
  if (game.state !== 'more') return
  hide_('more')
  if (!ok) { game.state = 'run'; endRun(false); return }
  game.time = 15; game.state = 'run'; last = performance.now(); platform.message('gameplay_started')
  audio.play('levelup'); burst(ball.x, ball.z, 40, 1.4)
}
// the pup is offered when the run stalls or falls behind (second run on, once a run); without ads a gauge fills once
const canHelp = () => !game.helped && game.helpOffers < 2 && game.helpCool <= 0 && !pup.on && game.time > 14 && save.runs >= 1 && !BOT && adHelp()
const FREE_FILL = 0.55
function helpCheck(dt) {
  const goal = STAGES[save.stage].goal, start = STAGES[save.stage].from + startRadius() - 1
  if (!adHelp()) {
    const ring = $('helpRing')
    if (game.helped || BOT || save.runs < 1) { ring.classList.add('hide'); return }
    const p = clamp((ball.r - start) / ((goal - start) * FREE_FILL), 0, 1), full = p >= 1
    if (ring.classList.contains('hide')) { ring.classList.add('free'); ring.classList.remove('hide') }
    ring.style.setProperty('--p', p); ring.classList.toggle('full', full); $('helpBtn').disabled = !full
    return
  }
  if (game.helpOffer > 0) {
    game.helpOffer -= dt; $('helpRing').style.setProperty('--p', Math.max(0, game.helpOffer / 8))
    if (game.helpOffer <= 0) { $('helpRing').classList.add('hide'); game.helpCool = 15 }
    return
  }
  game.helpCool -= dt
  if (!canHelp()) return
  const stuck = game.spent - game.lastGain >= 3
  // behind: houses come out slower than the clock (stages 1-5), or the ball grows too slowly (stage 6)
  const behind = game.spent >= game.total * 0.3 && (STAGES[save.stage].final ? (ball.r - start) / (game.spent || 1) * game.total < (goal - start) : game.houses / world.houseTotal < game.spent / game.total * 0.9)
  if (stuck || behind) { game.helpOffers++; game.helpOffer = 8; $('helpBtn').disabled = false; $('helpRing').style.setProperty('--p', 1); $('helpRing').classList.remove('hide') }
}
function pupStart() {
  pup.on = true; pup.left = HELP_TIME; pup.wait = 0
  pup.x = ball.x + ball.r * 1.1 + 1; pup.z = ball.z + ball.r * 0.3; pup.vx = pup.vz = 0; pup.group.visible = true; pup.pop = 0
  audio.play('levelup'); burst(pup.x, pup.z, 30, 1, 0xffd76a)
}
function pupOff() { pup.on = false; pup.group.visible = false }
function pupTick(dt) {
  if (!pup.on) return
  pup.left -= dt
  if (pup.left <= 0) { burst(pup.x, pup.z, 20, 0.8, 0xffd76a); pupOff(); return }
  const leash = 6 + ball.r * 2
  pup.wait -= dt
  if (pup.wait <= 0) {
    pup.wait = 0.45; let best = null, d0 = 1e9
    for (const item of world.items) {
      if (!item.alive || item.kind === 'mound' || item.r >= ball.r * STICK || Math.hypot(item.x - ball.x, item.z - ball.z) > leash) continue
      const d = Math.hypot(item.x - pup.x, item.z - pup.z); if (d < d0) { d0 = d; best = item }
    }
    if (best) { pup.tx = best.x; pup.tz = best.z; pup.target = best } else { const a = pup.left * 1.4; pup.tx = ball.x + Math.cos(a) * leash * 0.6; pup.tz = ball.z + Math.sin(a) * leash * 0.6; pup.target = null }
  }
  const dx = pup.tx - pup.x, dz = pup.tz - pup.z, len = Math.hypot(dx, dz) || 1, speed = 13
  pup.vx = lerp(pup.vx, dx / len * speed, clamp(dt * 8, 0, 1)); pup.vz = lerp(pup.vz, dz / len * speed, clamp(dt * 8, 0, 1))
  pup.x += pup.vx * dt; pup.z += pup.vz * dt
  const T = pup.target
  if (T && T.alive && Math.hypot(T.x - pup.x, T.z - pup.z) < 1.2) {
    T.alive = false; place(T); world.meshes[T.kind].instanceMatrix.needsUpdate = true
    fly(T.kind, T.color, T.x, height(T.x, T.z) + 0.5, T.z, 0, T.s); game.lastGain = game.spent; game.stuck++
    pup.target = null; pup.wait = 0
  }
}

// stars: 1 = the stage's own house came out, 2 = every house, 3 = every house within 60 s (stage 6: the dam, gloves 80 %, 60 s)
function setStars(cleared) {
  if (!cleared) return 0
  if (STAGES[world.stage].final) return 1 + (game.who >= Math.ceil(world.whoTotal * 0.8) ? 1 : 0) + (game.spent <= STAR_TIME ? 1 : 0)
  const all = game.houses >= world.houseTotal
  return (game.heroDone ? 1 : 0) + (all ? 1 : 0) + (all && game.spent <= STAR_TIME ? 1 : 0)
}
function endRun(cleared) {
  if (game.finished) return
  if (!cleared && STAGES[world.stage].final && world.cornice && !game.failShown) { game.failShown = true; game.state = 'fallfail'; game.failT = 0; game.failBoom = false; pupOff(); $('helpRing').classList.add('hide'); return }
  game.finished = true; game.state = 'over'
  platform.message('gameplay_stopped')
  hide_('more'); pupOff(); $('helpRing').classList.add('hide'); $('hand').classList.add('hide')
  const i = save.stage, stars = setStars(cleared)
  // coins per run (BALANCE.md '판당 강화 단계'): about one upgrade step per run without ads, two with the double-coins ad
  game.coins = Math.round(game.stuck * COIN_PER_STUCK + stars * 15 + 10 + (game.bonus || 0))
  save.coins += game.coins; save.runs++
  save.saved[i] = Math.max(save.saved[i], game.saved)
  // the stage's news line: first 1-star and first 3-star run print one line each (stage 2 and 4)
  let paper = ''
  const news = NEWS[lang]?.[i] || NEWS.en[i]
  if (news && stars >= 3 && !(save.news[i] & 2)) { paper = news[1]; save.news[i] |= 3 }
  else if (news && stars >= 1 && !(save.news[i] & 1)) { paper = news[0]; save.news[i] |= 1 }
  save.stars[i] = Math.max(save.stars[i], stars)
  save.best[i] = Math.max(save.best[i], +ball.r.toFixed(1))
  writeSave()
  if (cleared && STAGES[i].final) { audio.music('menu'); if (STAGES[i].door) startEnding2(); else startEnding(); return }
  audio.play('end'); audio.music('menu')
  const all = !STAGES[i].final && game.houses >= world.houseTotal
  $('resTitle').textContent = all ? t('allOut') : cleared && STAGES[i].final ? t('cleared') : t('timeUp')
  $('resStars').innerHTML = [0, 1, 2].map((k) => `<i class="${k < stars ? 'on' : ''}" style="animation-delay:${k * 0.18}s"></i>`).join('')
  $('resPaper').textContent = paper; $('resPaper').classList.toggle('hide', !paper)
  $('resWho').innerHTML = STAGES[i].final ? `<i class="ico glove"></i><b>${game.who} / ${world.whoTotal}</b>` : `<i class="ico person"></i><b>${game.saved}</b>`
  $('resTime').innerHTML = `<i class="ico clock"></i><b>${cleared ? Math.round(game.spent) + 's' : '-'}</b>`
  $('resGold').textContent = `+${game.coins}`
  $('noteBtn').classList.toggle('hide', !game.note)
  $('doubleBtn').textContent = t('double'); $('doubleBtn').disabled = false; $('doubleBtn').classList.toggle('hide', !adHelp())
  game.goNext = cleared && i < N - 1
  if (game.goNext) save.stage = i + 1
  $('againBtn').textContent = game.goNext ? `${t('next')} ▶` : t('again'); $('homeBtn').textContent = t('home')
  renderUpgrades($('resUp'))
  setTimeout(() => { show('result'); hide_('hud') }, 700)
  window.__runs = window.__runs || []; window.__runs.push({ stage: i, cleared, r: +ball.r.toFixed(1), t: Math.round(game.spent), who: game.who, whoTotal: world.whoTotal, stars, saved: game.saved })
}

function steer(dt) {
  let dx = 0, dz = 0
  if (BOT) { const tg = botTarget(); dx = tg.x; dz = tg.z }
  else {
    const k = input.keys
    if (k.has('ArrowLeft') || k.has('KeyA')) dx -= 1
    if (k.has('ArrowRight') || k.has('KeyD')) dx += 1
    if (k.has('ArrowUp') || k.has('KeyW')) dz -= 1
    if (k.has('ArrowDown') || k.has('KeyS')) dz += 1
    if (!dx && !dz && input.active) { dx = input.x; dz = input.z }
  }
  const len = Math.hypot(dx, dz)
  if (len > 1) { dx /= len; dz /= len }
  if (len > 0.05 && !game.firstMove) { game.firstMove = true; setTimeout(() => $('hand').classList.add('hide'), 700) }
  const speed = baseSpeed() + Math.sqrt(ball.r) * 1.6
  const icy = world.lake && Math.hypot(ball.x, ball.z) < world.lake
  const grip = icy ? 2.2 : 7
  ball.vx = lerp(ball.vx, dx * speed, clamp(dt * grip, 0, 1)); ball.vz = lerp(ball.vz, dz * speed, clamp(dt * grip, 0, 1))
  // downhill: the slope pulls (stage 2 helps you down the sled hill, stage 6 pulls you back from the cliff)
  if (slope) ball.vz += slope * 9 * dt
  const wind = STAGES[world.stage].wind; if (wind) ball.vx += wind * 9 * dt
  const edge = world.half
  ball.x = clamp(ball.x + ball.vx * dt, -edge, edge); ball.z = clamp(ball.z + ball.vz * dt, -edge, edge)
  // roll: turn the ball by the distance covered
  const v = Math.hypot(ball.vx, ball.vz)
  if (v > 0.01) { AXIS.set(ball.vz / v, 0, -ball.vx / v); Q_TILT.setFromAxisAngle(AXIS, v * dt / ball.r); ball.q.premultiply(Q_TILT) }
}
const botState = { x: 0, z: 0, wait: 0 }
function botTarget() {
  botState.wait -= 1 / 60
  // stuck against something too big: wander sideways a moment
  if (game.spent - game.lastGain > 1.6 && botState.wait <= 0) { const a = rnd(0, 6.28); botState.x = ball.x + Math.cos(a) * 12; botState.z = ball.z + Math.sin(a) * 12; botState.wait = 1.1; game.lastGain = game.spent; return { x: Math.cos(a), z: Math.sin(a) } }
  if (botState.wait <= 0) {
    botState.wait = 0.4; let best = null, score = -1
    for (const item of world.items) {
      if (!item.alive) continue
      const can = item.kind === 'mound' ? ball.r > item.r * 0.87 && !(item.hero && trail.people.length < heroNeed()) : item.r < ball.r * STICK
      if (!can) continue
      const hz = world.hero && world.hero.kind === 'mound' && world.hero.alive && trail.people.length < heroNeed() ? world.hero : null
      if (hz && Math.hypot(item.x - hz.x, item.z - hz.z) < hz.r * 1.2 + ball.r) continue
      const d = Math.hypot(item.x - ball.x, item.z - ball.z), s = (item.kind === 'mound' ? 40 : item.r * item.r + 0.2) / (d + 3)
      if (s > score) { score = s; best = item }
    }
    if (world.coldHut && !game.heroDone && score < 2) best = world.coldHut
    if (world.ring && ball.r >= STAGES[world.stage].goal) best = world.ring
    if (world.plaza && game.houses >= world.houseTotal) best = world.plaza
    if (best) { botState.x = best.x; botState.z = best.z }
  }
  return { x: (botState.x - ball.x) / 3, z: (botState.z - ball.z) / 3 }
}
// touch: things small enough stick; mounds come off when the ball is nearly their size; bigger things and houses block
function touch(dt) {
  const reach = ball.r + 8, from = Math.floor(-reach / CELL), to = Math.ceil(reach / CELL)
  let touched = false
  for (let a = from; a <= to; a++) for (let b = from; b <= to; b++) {
    const bucket = world.hash.get(hashKey(ball.x + a * CELL, ball.z + b * CELL))
    if (!bucket) continue
    for (const item of bucket) {
      if (!item.alive) continue
      const d = Math.hypot(item.x - ball.x, item.z - ball.z)
      const soft = item.kind === 'mound' ? (item.hero && trail.people.length < heroNeed() ? 1e9 : item.r * 0.87) : item.r / STICK
      if (ball.r > soft) { if (d < ball.r + item.r * (item.kind === 'mound' ? 0.5 : 0.6)) { stick(item); touched = true } continue } // small enough: never pushes
      const room = ball.r + item.r * (item.kind === 'mound' ? 0.8 : 0.55)
      if (d < room) { const nx = (ball.x - item.x) / (d || 1), nz = (ball.z - item.z) / (d || 1); ball.x = item.x + nx * room; ball.z = item.z + nz * room; const dot = ball.vx * nx + ball.vz * nz; if (dot < 0) { ball.vx -= dot * nx * 1.4; ball.vz -= dot * nz * 1.4 } }
    }
  }
  for (const h of world.houses) {
    if (!h.group.visible || h.deep) continue // a roof poking out of the snow: the ball rolls over it
    const d = Math.hypot(h.x - ball.x, h.z - ball.z), room = ball.r + h.r
    if (d < room) { const nx = (ball.x - h.x) / (d || 1), nz = (ball.z - h.z) / (d || 1); ball.x = h.x + nx * room; ball.z = h.z + nz * room; const dot = ball.vx * nx + ball.vz * nz; if (dot < 0) { ball.vx -= dot * nx * 1.5; ball.vz -= dot * nz * 1.5 } }
  }
  return touched
}

function tick(dt) {
  if (game.intro > 0) { game.intro -= dt; updateHud(); return }
  game.time -= dt; game.spent += dt
  steer(dt)
  touch(dt)
  pupTick(dt); helpCheck(dt); updateTrail(dt); updateReturns(dt)
  const S = STAGES[save.stage]
  if (S.final) updateSlide(dt)
  if (world.cornice && Math.random() < dt * 2.5) { const c = world.cornice; burst(rnd(-world.half * 0.5, world.half * 0.5), c.crackZ + 0.6, 3, 0.5, 0xeef3ff, c.crackY) }
  const cold = world.coldHut
  if (cold && !game.heroDone && Math.hypot(cold.x - ball.x, cold.z - ball.z) < ball.r + 5) heroDone(cold.x, height(cold.x, cold.z), cold.z)
  // stage 5: the first time the cracked cornice is in sight, keep that picture (clue 3)
  if (S.cornice && !game.clue3 && game.spent > 2) { game.clue3 = true; const c = world.cornice; clueAt(2, 0, 0, c.crackY, c.crackZ, 22, new THREE.Vector3(0.15, -0.35, 1).normalize()) }
  if (S.ep === 2) ep2Tick(dt, S)
  const done = S.final ? ball.r >= S.goal && world.ring && (world.ring.band ? Math.abs(ball.z - world.ring.z) < 3 + ball.r * 0.4 && Math.abs(ball.x) < 11 + ball.r * 0.3 : Math.hypot(ball.x - world.ring.x, ball.z - world.ring.z) < 6 + ball.r * 0.3) : game.houses >= world.houseTotal && world.plaza && world.plaza.R > 0 && Math.hypot(ball.x - world.plaza.x, ball.z - world.plaza.z) < world.plaza.R
  if (done) { if (S.final) endRun(true); else { game.state = 'outro'; game.outro = 0; pupOff(); $('helpRing').classList.add('hide') } }
  else if (game.time <= 0) { if (canMore()) offerMore(); else endRun(!S.final && game.heroDone) }
  updateHud()
}

// ---------------------------------------------------------------- effects
const SPARKS = 260
const sparkMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), SPARKS)
sparkMesh.frustumCulled = false; scene.add(sparkMesh)
const sparks = Array.from({ length: SPARKS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 }))
let sparkAt = 0
for (let i = 0; i < SPARKS; i++) { sparkMesh.setColorAt(i, COLOR.set(0xffffff)); dummy.position.set(0, -500, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); sparkMesh.setMatrixAt(i, dummy.matrix) }
function burst(x, z, count, size, color, y = null) {
  for (let i = 0; i < count; i++) {
    const s = sparks[sparkAt], a = rnd(0, 6.28), v = rnd(3, 9) * size
    s.life = rnd(0.5, 1); s.x = x; s.y = y ?? height(x, z) + 0.5; s.z = z; s.vx = Math.cos(a) * v; s.vz = Math.sin(a) * v; s.vy = rnd(5, 12) * size; s.s = rnd(0.6, 1.6) * size
    sparkMesh.setColorAt(sparkAt, COLOR.set(color ?? pick([0xffd23f, 0xff4f8b, 0x2ee6a6, 0x7b4dff, 0xffffff])))
    sparkAt = (sparkAt + 1) % SPARKS
  }
  sparkMesh.instanceColor.needsUpdate = true
}
function updateSparks(dt) {
  for (let i = 0; i < SPARKS; i++) {
    const s = sparks[i]; if (s.life <= 0) continue
    s.life -= dt; s.vy -= 22 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
    dummy.position.set(s.x, s.life > 0 ? Math.max(height(s.x, s.z) + 0.1, s.y) : -500, s.z); dummy.rotation.set(s.life * 8, s.life * 6, 0); dummy.scale.setScalar(s.life > 0 ? s.s : 0); dummy.updateMatrix()
    sparkMesh.setMatrixAt(i, dummy.matrix)
  }
  sparkMesh.instanceMatrix.needsUpdate = true
}
function updatePeople(dt, now) {
  for (const p of world.people) {
    if (p.mode === 'mom') { p.g.rotation.x = 0.35 + Math.sin(now * 0.003) * 0.05; p.arm.rotation.z = -1.2; continue }
    if (p.mode === 'follow') { p.arm.rotation.z = -0.5 + Math.sin(now * 0.012 + p.phase) * 0.5; continue }
    if (p.mode === 'push') { p.arm.rotation.z = -2.6 + Math.sin(now * 0.03 + p.phase) * 0.15; continue }
    if (p.mode === 'hands') { p.g.position.y = p.y + Math.abs(Math.sin(now * 0.008 + p.phase)) * 0.06; continue }
    if (p.mode === 'crowd') { p.g.position.y = p.y + Math.abs(Math.sin(now * 0.004 + p.phase)) * (p.jump || 0); p.arm.rotation.z = -2.4 + Math.sin(now * 0.008 + p.phase) * 0.5; continue }
    // the deep lane's roof people: wrapped in blankets, shivering a little from the start (DESIGN clue 2);
    // after the ending they wave in threes (short, long, short) for those who know
    const sos = save.ended && p.mode === 'roof'
    const wave = sos ? (Math.floor((now / 1000 + p.phase) * 2) % 3 === 1 ? Math.sin(now * 0.004) : Math.sin(now * 0.02)) : Math.sin(now * 0.012 + p.phase)
    p.arm.rotation.z = -2.2 + wave * 0.6
    p.g.position.x = p.x + (p.mode === 'roof' ? Math.sin(now * 0.06 + p.phase) * 0.03 : 0)
  }
  for (const item of world.items) if (item.ring) { if (!item.alive) item.ring.visible = false; else item.ring.material.color.setHex(ball.r > item.r * 0.87 && (!item.hero || trail.people.length >= heroNeed()) ? 0x7dffa0 : 0xff6a6a) }
  updateNeedTag()
  updateArrows()
  for (const d of world.steam) for (const p of d.children) if (p.userData.k !== undefined) { const k = (p.userData.k + now * 0.0006) % 4; p.position.y = d.children[0].position.y + 1.6 + k * 0.9; p.scale.setScalar(0.6 + k * 0.35); p.material.opacity = 0.55 }
  if (world.clock) { const c = world.clock; if (c.set) { c.big.rotation.z = lerp(c.big.rotation.z, 0, clamp(dt * 3, 0, 1)); c.small.rotation.z = lerp(c.small.rotation.z, 0, clamp(dt * 3, 0, 1)) } else { c.big.rotation.z = -now * 0.002; c.small.rotation.z = -now * 0.0002 } }
  if (world.followers && game.state === 'run') { const f = world.followers, bx = bear.position.x - Math.sin(bear.rotation.y) * 3, bz = bear.position.z - Math.cos(bear.rotation.y) * 3; f.x = lerp(f.x, bx, clamp(dt * 2, 0, 1)); f.z = lerp(f.z, bz, clamp(dt * 2, 0, 1)); f.g.position.set(f.x, height(f.x, f.z), f.z); f.g.rotation.y = bear.rotation.y }
  for (const h of world.houses) if (h.rise !== undefined && h.rise < 1) { h.rise = Math.min(1, h.rise + dt * 2.5); h.group.position.y += 3 * dt * 2.5 * (h.rise < 1 ? 1 : 0) }
}

// ---------------------------------------------------------------- the people the ball brought out (DESIGN A, 2026-11-08 사용자
// "굴려서 만들었잖아, 그리고 사실 이건 구조하는 거잖아. 모은 거 어디 굴려서 모은 의미라도 있게"): they walk in a line behind the
// ball; the stage's own house opens only with enough of them along; at the end the ball is rolled into the square.
const trail = { pts: [], people: [], dist: 0, lx: 0, lz: 0 }
function resetTrail() { trail.pts = [[ball.x, ball.z]]; trail.people = []; trail.dist = 0; trail.lx = ball.x; trail.lz = ball.z }
function joinTrail(p) { if (game.state !== 'run' && game.state !== 'outro') return; if (trail.people.includes(p)) return; p.mode = 'follow'; p.k = trail.people.length; trail.people.push(p); p.g.rotation.x = 0 }
const heroNeed = () => { if (STAGES[world.stage].final) return 0; const others = world.items.filter((i) => i.kind === 'mound' && !i.hero).length; return Math.max(2, others * 2 - 1) }
function updateTrail(dt) {
  const d = Math.hypot(ball.x - trail.lx, ball.z - trail.lz)
  if (d > 0.4) { trail.pts.unshift([ball.x, ball.z]); trail.lx = ball.x; trail.lz = ball.z; if (trail.pts.length > 600) trail.pts.pop() }
  trail.people.forEach((p, k) => {
    const idx = Math.min(trail.pts.length - 1, Math.round((ball.r + 1.6 + k * 1.15) / 0.4))
    const [tx, tz] = trail.pts[idx]
    const nx = lerp(p.g.position.x, tx, clamp(dt * 6, 0, 1)), nz = lerp(p.g.position.z, tz, clamp(dt * 6, 0, 1))
    if (Math.hypot(nx - p.g.position.x, nz - p.g.position.z) > 0.002) p.g.rotation.y = Math.atan2(nx - p.g.position.x, nz - p.g.position.z)
    p.g.position.set(nx, height(nx, nz) + Math.abs(Math.sin(performance.now() * 0.012 + k)) * 0.12, nz); p.x = nx; p.z = nz
  })
}
// things on the ball that belong to the family that just came out: one or two drop off and go into their hands
const returns = []
function giveBack(fam) {
  const mine = ball.shell.children.filter((m) => m.userData.who && m.visible).slice(-2)
  mine.forEach((m, i) => {
    const owner = fam[i % fam.length]; if (!owner) return
    const at = new THREE.Vector3(); m.getWorldPosition(at); ball.shell.remove(m); scene.add(m); m.position.copy(at)
    returns.push({ m, owner, age: -0.3 * i, from: at })
  })
}
function updateReturns(dt) {
  for (let i = returns.length - 1; i >= 0; i--) {
    const r = returns[i]; r.age += dt; if (r.age < 0) continue
    const q = clamp(r.age / 0.8, 0, 1), to = r.owner.g.position
    r.m.position.set(lerp(r.from.x, to.x, q), lerp(r.from.y, to.y + 1.1, q) + Math.sin(q * Math.PI) * 2.5, lerp(r.from.z, to.z, q)); r.m.rotation.y += dt * 8
    if (q >= 1) { scene.remove(r.m); returns.splice(i, 1); burst(to.x, to.z, 12, 0.5, 0xffd23f, to.y + 1.2); heartAt(to.x, to.y + 1.6, to.z); game.bonus = (game.bonus || 0) + 2; audio.play('buy', 0.5, 1.3) }
  }
}
const HV = new THREE.Vector3()
function heartAt(x, y, z) { HV.set(x, y, z).project(camera); const h = document.createElement('i'); h.className = 'heart'; h.style.left = `${(HV.x * 0.5 + 0.5) * 100}%`; h.style.top = `${(-HV.y * 0.5 + 0.5) * 100}%`; $('float').appendChild(h); setTimeout(() => h.remove(), 900) }
// the tag over the stage's own house: people needed (an icon and n/N, no words)
const needTag = document.createElement('div'); needTag.className = 'needTag hide'; needTag.innerHTML = '<i class="ico person"></i><b></b>'
function updateNeedTag() {
  const hero = world.hero && world.hero.kind === 'mound' && world.hero.alive && game.state === 'run' && heroNeed() > 0 ? world.hero : null
  if (!needTag.parentNode) $('hud').appendChild(needTag)
  if (!hero || !heroNeed()) { needTag.classList.add('hide'); return }
  HV.set(hero.x, height(hero.x, hero.z) + hero.r * 1.1, hero.z).project(camera)
  if (Math.abs(HV.x) > 1 || Math.abs(HV.y) > 1 || HV.z > 1) { needTag.classList.add('hide'); return }
  // kept below the top bar (time, houses, pause) and inside the screen
  needTag.style.left = `${clamp((HV.x * 0.5 + 0.5) * innerWidth, 50, innerWidth - 50)}px`; needTag.style.top = `${clamp((-HV.y * 0.5 + 0.5) * innerHeight, 160, innerHeight - 110)}px`
  needTag.querySelector('b').textContent = `${Math.min(trail.people.length, heroNeed())}/${heroNeed()}`
  needTag.classList.toggle('ok', trail.people.length >= heroNeed()); needTag.classList.remove('hide')
}
// the square of the stage (where it started): when every house is out, roll the ball in; it becomes a tier of the festival snowman
function addPlaza(S) {
  const [x, z] = S.start, ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85, depthWrite: false }))
  ring.position.set(x, height(x, z) + 0.08, z); ring.visible = false; world.extras.add(ring)
  const stack = tierStack(world.stage); stack.visible = false; world.extras.add(stack)
  world.plaza = { x, z, x0s: x, z0s: z, ring, stack, R: 0, r: 2 }
}
// the festival snowman: a base and one tier per cleared stage (biggest at the bottom is not forced: stage order, like a tower that grew)
const TIER_MAT = new THREE.MeshLambertMaterial({ color: 0xf7faff, map: SNOW_TEX, flatShading: true })
const BASE_MAT = new THREE.MeshLambertMaterial({ color: 0x8a5a3a }), HAT_MAT = new THREE.MeshLambertMaterial({ color: 0x22232e })
function tierStack(upto, extra = 0) { const g = new THREE.Group(); fillStack(g, save.tiers.slice(0, upto).filter((r) => r > 0).concat(extra ? [extra] : [])); return g }
function fillStack(g, list) {
  g.clear()
  const rs = [...list].sort((a, b) => b - a), wide = rs.length ? rs[0] : 3
  const base = new THREE.Mesh(new THREE.CylinderGeometry(wide * 0.85, wide * 0.95, 0.7, 24), BASE_MAT); base.position.y = 0.35; g.add(base)
  let top = 0.7
  rs.forEach((r, i) => {
    const flat = i === rs.length - 1 ? 0.85 : rs.length > 3 ? 0.62 : 0.72
    const m = new THREE.Mesh(BALL(1, 3), TIER_MAT); m.scale.set(r, r * flat, r); m.position.y = top + r * flat * 0.92; m.castShadow = true; g.add(m); top += r * flat * 1.84
  })
  if (rs.length) {
    const r = rs[rs.length - 1], hy = top - 0.1
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, r * 0.08, 20), HAT_MAT); brim.position.y = hy; g.add(brim)
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.4, r * 0.42, r * 0.6, 20), HAT_MAT); crown.position.y = hy + r * 0.3; g.add(crown)
    const scarf = new THREE.Mesh(RING(r * 0.86, r * 0.1), scarfMat); scarf.rotation.x = Math.PI / 2; scarf.position.y = top - r * 1.62; g.add(scarf)
    top += r * 0.6
  }
  g.userData.top = top; g.userData.list = rs
  return g
}
function placePlaza() {
  const pz = world.plaza; if (!pz) return
  pz.R = Math.max(pz.R, ball.r * 1.2); pz.ring.scale.setScalar(pz.R)
  const k = Math.min(1, 26 / pz.stack.userData.top); pz.stack.scale.setScalar(k); pz.k = k
  pz.r = Math.max(2, (pz.stack.userData.list[0] || 0) * k)
  const sx = pz.x0s, sz = pz.z0s
  if (!pz.cleared) { pz.cleared = true; for (const item of world.items) if (item.alive && item.kind !== 'mound' && Math.hypot(item.x - sx, item.z - sz) < pz.r + 4) { item.alive = false; place(item); world.meshes[item.kind] && (world.meshes[item.kind].instanceMatrix.needsUpdate = true) } }
  pz.stack.position.set(sx, height(sx, sz), sz); pz.sx = sx; pz.sz = sz
  const side = sx > 0 ? -1 : 1; pz.x = sx + side * (pz.r + pz.R + 2); pz.z = sz; pz.ring.position.set(pz.x, height(pz.x, pz.z) + 0.08, pz.z)
}
function updateSlide(dt) {
  const c = world.cornice, f = world.flow; if (!c || !f) return
  const open = clamp(1 - game.time / game.total, 0, 1), crack = c.group.children[1]
  crack.scale.set(1, 1 + open * 3, 1 + open * 0.6); crack.position.y = -open * 1.2
  c.group.rotation.x = open * 0.06
  const speed = 0.12 + open * 0.35
  for (const m of f.list) { m.userData.k = (m.userData.k + dt * speed) % 1; const z = lerp(f.top, f.end, m.userData.k), x = m.userData.x * (1 + m.userData.k); m.position.set(x, height(x, z) + 0.45, z); m.scale.setScalar(0.6 + m.userData.k * 0.8) }
}
// stage 6 lost: the cornice comes down first and the slide runs over the band into the village, then the result
function updateFallFail(dt) {
  const c = world.cornice, e = (game.failT += dt), rz = world.ring.z
  if (c) { const fall = clamp((e - 0.3) / 1.2, 0, 1); c.group.position.y = c.y - fall * 20; c.group.rotation.x = fall * 0.5 }
  if (e > 0.4 && Math.random() < 0.9) { const z = lerp(world.flow.top, rz + 14, clamp((e - 0.4) / 2, 0, 1)); burst(rnd(-12, 12), z, 8, 1.8, 0xffffff, height(0, z) + 2); game.shake = 0.7 }
  if (e > 0.5 && !game.failBoom) { game.failBoom = true; audio.play('huge', 1, 0.7) }
  camera.position.lerp(V.set(0, height(0, rz) + 34, rz + 40), clamp(dt * 1.5, 0, 1)); camera.lookAt(0, height(0, rz) + 6, rz - 14)
  if (e > 3) { game.state = 'run'; endRun(false) }
}
function updateStacking(dt) {
  const pz = world.plaza, o = game.outro; game.outro += dt
  if (o === 0) { pz.x0 = ball.x; pz.z0 = ball.z; pz.gy = height(ball.x, ball.z); pz.top = pz.stack.userData.top * (pz.k || 1); bear.visible = true
    trail.people.forEach((p, k) => { p.mode = 'push'; p.side = k % 2 ? 1 : -1; p.row = Math.floor(k / 2) }) }
  const q1 = clamp(o / 0.3, 0, 1), q2 = clamp((o - 0.3) / 1.2, 0, 1), e2 = q2 * q2 * (3 - 2 * q2)
  const cx = lerp(lerp(pz.x0, pz.x, q1), pz.sx, e2), cz = lerp(lerp(pz.z0, pz.z, q1), pz.sz, e2)
  if (o < 1.5) {
    ball.x = cx; ball.z = cz
    const ground = height(cx, cz), want = pz.stack.position.y + pz.top - ground
    ball.lift = Math.max(0, lerp(0, want, e2) + Math.sin(e2 * Math.PI) * ball.r * 0.5)
    trail.people.forEach((p) => { const a = (p.side > 0 ? 0 : Math.PI) + p.row * 0.35 * p.side, d = ball.r + 0.7; p.x = cx + Math.cos(a) * d; p.z = cz + Math.sin(a) * d + p.row * 0.4; p.g.position.set(p.x, height(p.x, p.z) + Math.min(ball.lift, ball.r) * 0.3, p.z); p.g.rotation.y = Math.atan2(cx - p.x, cz - p.z); p.arm.rotation.z = -2.6 })
  } else if (!pz.landed) {
    pz.landed = true
    save.tiers[world.stage] = Math.max(save.tiers[world.stage], +ball.r.toFixed(2))
    fillStack(pz.stack, pz.stack.userData.list.concat([ball.r])); pz.k = Math.min(1, 26 / pz.stack.userData.top); pz.stack.scale.setScalar(pz.k)
    for (const c of ball.shell.children) c.visible = false
    ball.group.visible = false; ball.shell.visible = false; ball.lift = 0
    const y = pz.stack.position.y + pz.top
    burst(pz.sx, pz.sz, 40, 0.9, 0xffffff, y); game.shake = 1.2; audio.play('huge'); setTimeout(() => audio.play('levelup'), 250)
    trail.people.forEach((p, k) => { const a = k / Math.max(1, trail.people.length) * 6.28, d = pz.r + 3 + (k % 3); p.mode = 'crowd'; p.x = pz.sx + Math.cos(a) * d; p.z = pz.sz + Math.sin(a) * d; p.y = height(p.x, p.z); p.g.position.set(p.x, p.y, p.z); p.g.rotation.y = Math.atan2(pz.sx - p.x, pz.sz - p.z); p.jump = 0.45 })
    bear.position.set(pz.sx + pz.r + 2, height(pz.sx + pz.r + 2, pz.sz + 2), pz.sz + 2); bear.rotation.y = -0.8
  }
  // camera: in front of the snowman, far enough to see the whole thing
  const H = pz.stack.position.y + pz.stack.userData.top * (pz.k || 1) + (pz.landed ? 0 : ball.r * 2), base = pz.stack.position.y, tall = H - base
  const wide = innerWidth / innerHeight, back = (tall * 1.3 + 12) * (wide < 1 ? 1.7 : 1)
  camera.position.lerp(V.set(pz.sx + back * 0.2, base + tall * 0.9 + 8, pz.sz + back), clamp(dt * 4, 0, 1)); camera.lookAt(pz.sx, base + tall * 0.5, pz.sz)
  if (o > 2.8) { game.state = 'run'; endRun(true) }
}
// ---------------------------------------------------------------- arrows to the houses still under the snow (off screen)
const arrows = Array.from({ length: 3 }, () => { const a = document.createElement('i'); a.className = 'arrow hide'; $('hud').appendChild(a); return a })
const AV = new THREE.Vector3()
function updateArrows() {
  const run = game.state === 'run' && !STAGES[world.stage].final
  const allOut = run && game.houses >= world.houseTotal && world.plaza
  if (world.plaza) { world.plaza.ring.visible = !!allOut; world.plaza.stack.visible = !!allOut || game.state === 'outro' || game.state === 'over'; if (allOut) placePlaza() }
  const block = game.state === 'run' && STAGES[world.stage].final && world.ring && ball.r >= STAGES[world.stage].goal
  const left = block ? [world.ring] : allOut ? [world.plaza] : run ? world.items.filter((i) => i.kind === 'mound' && i.alive).sort((a, b) => Math.hypot(a.x - ball.x, a.z - ball.z) - Math.hypot(b.x - ball.x, b.z - ball.z)) : []
  if (run && world.coldHut && !game.heroDone) left.unshift({ x: world.coldHut.x, z: world.coldHut.z, r: 2 })
  arrows.forEach((el, k) => {
    const it = left[k]
    if (!it) { el.classList.add('hide'); return }
    AV.set(it.x, height(it.x, it.z) + 1, it.z).project(camera)
    const on = Math.abs(AV.x) < 0.92 && Math.abs(AV.y) < 0.92 && AV.z < 1
    if (on) { el.classList.add('hide'); return }
    let x = AV.x, y = AV.y; if (AV.z > 1) { x = -x; y = -y }
    const m = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= m; y /= m
    el.style.left = `${(x * 0.44 + 0.5) * 100}%`; el.style.top = `${(-y * 0.40 + 0.52) * 100}%`
    el.style.transform = `translate(-50%, -50%) rotate(${Math.atan2(-y, x)}rad)`
    el.classList.remove('hide')
  })
}
// ---------------------------------------------------------------- view
// snow keeps falling around the camera
const frost = document.createElement('div'); frost.id = 'frost'; document.body.appendChild(frost)
function updateFlakes(dt, now) {
  const fp = flakeGeo.attributes.position
  const storm = game.state === 'run' && !STAGES[world.stage].final ? clamp((15 - game.time) / 15, 0, 1) : 0
  frost.style.opacity = storm * 0.9; flakes.material.size = 0.35 * (1 + storm * 1.5)
  for (let i = 0; i < FLAKES; i++) { let fy = fp.getY(i) - dt * (3 + storm * 10); if (fy < 0) fy += 60; fp.setY(i, fy); let fx = fp.getX(i) + Math.sin(now * 0.001 + i) * dt * 0.4 + storm * dt * 8; if (fx > 60) fx -= 120; fp.setX(i, fx) }
  fp.needsUpdate = true; flakes.position.set(camera.position.x, height(camera.position.x, camera.position.z) - 5, camera.position.z - 20)
}
function updateView(dt, now) {
  const y = height(ball.x, ball.z)
  ball.shown = lerp(ball.shown, ball.r, clamp(dt * 6, 0, 1))
  ball.group.position.set(ball.x, y + ball.shown + (ball.lift || 0), ball.z); ballMesh.scale.setScalar(ball.shown); ballMesh.quaternion.copy(ball.q)
  ball.shell.position.copy(ball.group.position); ball.shell.quaternion.copy(ball.q)
  for (const m of ball.shell.children) m.visible = ball.r < m.userData.r * 1.25 + 1.2
  if (game.state === 'ending' || game.state === 'ending2' || game.state === 'fallfail' || game.state === 'title' || game.state === 'outro') { updateFlakes(dt, now); return }
  if (game.state === 'run' && game.intro > 0 && lookAtLight(dt)) { updateFlakes(dt, now); return }
  // the bear pushes from behind, paws on the ball
  const v = Math.hypot(ball.vx, ball.vz), heading = v > 0.3 ? Math.atan2(ball.vx, ball.vz) : bear.userData.h ?? Math.PI
  bear.userData.h = heading
  const bx = ball.x - Math.sin(heading) * (ball.shown + 0.55), bz = ball.z - Math.cos(heading) * (ball.shown + 0.55)
  bear.position.set(bx, height(bx, bz) + Math.abs(Math.sin(now * 0.012)) * 0.12 * clamp(v / 5, 0, 1), bz); bear.rotation.y = heading
  bearBody.rotation.x = clamp(v / 12, 0, 0.35)
  if (pup.on) { pup.pop = Math.min(1, (pup.pop || 0) + dt * 2.5); const k = Math.max(1, ball.shown * 0.5) * (0.4 + 0.6 * Math.min(1, pup.pop * 1.6)), hop = Math.sin(pup.pop * Math.PI) * k * 2.5
    pup.group.scale.setScalar(k); pupRing.material.opacity = 0.6 + Math.sin(now * 0.01) * 0.3
    pup.group.position.set(pup.x, height(pup.x, pup.z) + hop + Math.abs(Math.sin(now * 0.02)) * 0.3 * k, pup.z); pup.group.rotation.y = Math.atan2(pup.vx, pup.vz) }
  updateFlakes(dt, now)
  if (game.state === 'cover') return // tools/cover.mjs places the camera
  const wide = innerWidth / innerHeight
  game.heroCam = Math.max(0, (game.heroCam || 0) - dt * 0.8)
  const h = (7.5 + ball.shown * 4) * (wide < 1 ? 1.3 : 1) * (1 - 0.35 * Math.sin(Math.min(1, game.heroCam) * Math.PI))
  game.punch = Math.max(0, game.punch - dt * 3)
  const back = h * 0.8
  const shake = game.shake * (save.shake ? 1 : 0); game.shake = Math.max(0, game.shake - dt * 2.2)
  camera.position.x = lerp(camera.position.x, ball.x, clamp(dt * 5, 0, 1)) + rnd(-shake, shake)
  camera.position.y = lerp(camera.position.y, y + h, clamp(dt * 3, 0, 1)) - game.punch * h * 0.05
  camera.position.z = lerp(camera.position.z, ball.z + back, clamp(dt * 5, 0, 1)) + rnd(-shake, shake)
  camera.lookAt(camera.position.x, y + 1, camera.position.z - back)
  aimMoon(ball.x, ball.z, Math.max(40, h * 1.6))
}
function updateHud() {
  const S = STAGES[save.stage], start = S.from + startRadius() - 1
  $('time').textContent = Math.ceil(Math.max(0, game.time))
  $('time').classList.toggle('low', game.time <= 10 && game.intro <= 0)
  $('sizeBar').style.width = `${clamp((ball.r - start) / (S.goal - start), 0, 1) * 100}%`
  $('sizeBar').parentElement.classList.toggle('star3', game.spent <= STAR_TIME)
  const fin = !!S.final
  $('who').textContent = fin ? `${game.who}/${world.whoTotal}` : `${game.houses}/${world.houseTotal}`
  $('whoIco').className = `ico ${fin ? 'glove' : 'house'}`
  $('whoBox').classList.toggle('done', fin ? game.who >= Math.ceil(world.whoTotal * 0.8) : game.houses >= world.houseTotal)
  $('sizeBar').parentElement.classList.toggle('hide', !fin)
}

// ---------------------------------------------------------------- title: the village square at night, people the bear brought out stand there
function buildSquare() {
  buildWorld(0)
  for (const item of world.items) { item.alive = item.kind !== 'mound' && Math.random() < 0.35; place(item) }
  for (const name in world.meshes) world.meshes[name].instanceMatrix.needsUpdate = true
  for (const h of world.houses) h.group.visible = save.stars[0] > 0
  // the crowd: everyone rescued so far (the 'festival guests'); it grows stage by stage
  const crowd = Math.min(90, rescued())
  for (let i = 0; i < crowd; i++) { const a = i * 2.39996, rr = 6 + Math.sqrt(i) * 1.7; if (Math.cos(a) * rr > 4 && Math.sin(a) * rr > -6) continue; const p = addPerson(Math.cos(a) * rr, 0, Math.sin(a) * rr, COATS[i % COATS.length], 'crowd', Math.atan2(-Math.cos(a), -Math.sin(a))); p.jump = save.ended ? 0.4 : 0 }
  if (save.ended) {
    for (const item of world.items) if (item.alive && item.x > 4 && item.x < 16 && item.z > -4 && item.z < 18) { item.alive = false; place(item) }
    for (const name in world.meshes) world.meshes[name].instanceMatrix.needsUpdate = true
    const m = new THREE.Mesh(world.kinds.snowman.geometry, SOLID); m.scale.setScalar(2.2); world.extras.add(m)
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28, l = new THREE.Mesh(world.kinds.lantern.geometry, SOLID); l.position.set(Math.cos(a) * 4, 0, Math.sin(a) * 4); world.extras.add(l) }
  }
  // the festival snowman: one tier for each stage cleared (rolled into the square at the stage's end)
  if (save.tiers.some((r) => r > 0)) { const st = tierStack(N); const k = Math.min(1, 11 / st.userData.top); st.scale.setScalar(k); st.position.set(-3, height(-3, -7), -7); world.extras.add(st); for (const item of world.items) if (item.alive && Math.hypot(item.x + 3, item.z + 7) < st.userData.list[0] * k + 3) { item.alive = false; place(item) } for (const name in world.meshes) world.meshes[name].instanceMatrix.needsUpdate = true }
  ball.x = 0; ball.z = 0; ball.r = ball.shown = 1.2; ball.shell.clear(); ball.group.visible = false; ball.shell.visible = false; bear.position.set(2.5, 0, 2); bear.rotation.y = 0.6
  sos.visible = ridge.visible = !!save.ended
}
// the SOS light beyond the mountains (end of episode 1): blinks short-short-short, long-long-long, short-short-short
const sos = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 6), new THREE.MeshBasicMaterial({ color: 0xffa040, fog: false }))
sos.add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 6), new THREE.MeshBasicMaterial({ color: 0xff9a3a, transparent: true, opacity: 0.35, fog: false, depthWrite: false })))
sos.position.set(-40, 51.5, -236); sos.visible = false; scene.add(sos)
// the far ridge it sits on (another village beyond the mountains)
const ridge = new THREE.Mesh(merge([G(CONE(60, 42, 5), 0x4a5486, -100, 0, -252), G(CONE(19, 16, 5), 0xdfe6fa, -100, 34, -252), G(CONE(50, 50, 5), 0x56609a, -40, 0, -238), G(CONE(14, 14, 5), 0xdfe6fa, -40, 43, -238), G(CONE(70, 44, 5), 0x434c7c, 20, 0, -262), G(CONE(22, 14, 5), 0xdfe6fa, 20, 37, -262)]), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }))
ridge.position.y = -1; ridge.visible = false; scene.add(ridge)
const SOS_PATTERN = [1, 0, 1, 0, 1, 0, 0, 3, 0, 3, 0, 3, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0]
function updateSos(now) { if (!sos.visible) return; sos.scale.setScalar(1); if (sos.userData.blink !== undefined) { const on = sos.userData.blink % 1.1 < 0.45 && sos.userData.blink < 3.3; sos.material.color.setHex(on ? 0xffb050 : 0x2a2030); sos.children[0].material.opacity = 0.5; sos.children[0].visible = on; return } let k = Math.floor(now / 220) % 30, s = 0; for (const p of SOS_PATTERN) { if (k <= 0) break; k -= Math.max(1, p); s = p } sos.material.color.setHex(s ? 0xffb050 : 0x2a2030); sos.children[0].visible = !!s }
let orbit = 0
function updateTitleCam(dt) {
  orbit += dt * 0.06
  camera.position.set(Math.sin(orbit) * 34, 22, Math.cos(orbit) * 34)
  camera.lookAt(0, 2, 0); aimMoon(0, 0, 50)
}


// ---------------------------------------------------------------- episode 2 'Lighthouse Town' (stages 7-12)
// gamedev-kit/narrative/2026-11-08_snowball_episode2.md. The light the bear follows is the lighthouse: it sweeps the snow all
// episode and grows weaker stage by stage (clue). The keeper is never shown before the last door breaks.
const LH = new THREE.MeshLambertMaterial({ vertexColors: true })
const lighthouse = new THREE.Group()
lighthouse.add(new THREE.Mesh(merge([
  G(CYL(2.2, 3, 18, 12), 0xf4f1ea, 0, 9), G(CYL(2.62, 2.84, 2.2, 12), 0xd8463a, 0, 5), G(CYL(2.34, 2.5, 2.2, 12), 0xd8463a, 0, 12.5),
  G(CYL(3, 3, 0.4, 12), 0x2a2f48, 0, 18.2), ...[0, 1, 2, 3].map((k) => G(BOX(0.18, 2.6, 0.18), 0x2a2f48, Math.cos(k * 1.571 + 0.785) * 1.8, 19.7, Math.sin(k * 1.571 + 0.785) * 1.8)), G(CONE(2.3, 1.8, 12), 0xd8463a, 0, 21.9),
  G(BOX(1.5, 2.6, 0.3), 0x2a2f48, 0, 1.3, 2.9),
]), LH))
const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.25, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd98a, fog: false }))
const halo = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffc66a, transparent: true, opacity: 0.4, fog: false, depthWrite: false, blending: THREE.AdditiveBlending }))
lamp.position.y = halo.position.y = 19.7; lighthouse.add(lamp, halo)
const island = new THREE.Mesh(merge([G(CONE(9, 5, 7), 0x55607e, 0, -2.4), G(CONE(6, 1.2, 7), SNOW, 0, 0.4)]), LH); lighthouse.add(island)
lighthouse.visible = false; scene.add(lighthouse)
// the beam: a pale wedge on the snow from the lighthouse, sweeping back and forth
const beamGeo = new THREE.BufferGeometry(); beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, -0.07, 0, 1, 0.07, 0, 1]), 3))
const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide }))
beam.visible = false; beam.frustumCulled = false; scene.add(beam)
const light = { level: 1, mode: 'blink', t: 0, base: 0, near: false }
const LAMP = new THREE.Vector3()
const lampAt = () => { lighthouse.updateMatrixWorld(); return lamp.getWorldPosition(LAMP) }
function epLook(S) {
  const two = S.ep === 2
  scene.background.setHex(two ? 0x132e4a : SKY); scene.fog.color.setHex(two ? 0x1c3d5e : 0x2a3466)
  lighthouse.visible = two; beam.visible = two && !S.door; light.level = S.light || 1; light.mode = 'blink'; light.near = !!S.door
  bear.rotation.order = 'YXZ'; bear.rotation.x = 0
  if (!two) return
  // far: on a rock in the sea beyond the edge, toward the top right of the screen
  const half = S.half
  if (!S.door) { lighthouse.position.set(half * 0.8, -1, -half - 70); lighthouse.scale.setScalar(2.6); island.visible = true; light.base = Math.atan2(-lighthouse.position.x, -lighthouse.position.z) }
}
// the stage's own 'house' is a frozen boat (stage 7) or the ship (stage 10)
function addBoat(x, z, size) {
  const big = size === 'big', g = new THREE.Group()
  const parts = big
    ? [G(BOX(5.6, 2.8, 15), 0x2f4f7f, 0, 1.4), G(BOX(5.8, 0.4, 15.2), 0xd8463a, 0, 0.3), G(BOX(5.4, 0.3, 14.6), WOOD, 0, 2.9), G(BOX(3.6, 2.6, 4.4), 0xf4f1ea, 0, 4.3, -2.6), G(CYL(0.8, 0.9, 3.4, 10), 0xd8463a, 0, 6.6, -2.2), G(CYL(0.85, 0.85, 0.7, 10), DARK, 0, 8.4, -2.2), G(BOX(5.9, 0.4, 15.3), SNOW, 0, 3.05, 0)]
    : [G(BOX(2.6, 1.3, 7), 0x3a6fb0, 0, 0.75), G(BOX(2.4, 0.2, 6.8), WOOD, 0, 1.45), G(BOX(1.6, 1.4, 1.8), 0xf4f1ea, 0, 2.2, -1.2), G(CYL(0.08, 0.08, 4.2), DARK, 0, 3.6, 1.2), G(BOX(0.06, 1.2, 1), 0xffc145, 0.02, 4.8, 1.7), G(BOX(2.7, 0.24, 7.1), SNOW, 0, 1.6)]
  const mesh = new THREE.Mesh(merge(parts), SOLID); mesh.castShadow = mesh.receiveShadow = true; g.add(mesh)
  for (const side of [-1, 1]) { const win = new THREE.Mesh(BOX(0.6, 0.5, 0.05), GLOW); win.position.set(side * (big ? 1 : 0.45), big ? 4.6 : 2.3, big ? -0.38 : -0.28); g.add(win) }
  g.rotation.y = rnd(-0.6, 0.6); g.position.set(x, height(x, z), z); g.visible = false; world.extras.add(g)
  const rec = { x, z, r: big ? 5.2 : 3, group: g, top: (big ? 3 : 1.6) + height(x, z), deep: false, boat: true }
  world.houses.push(rec)
  return rec
}
// stage 12: the lighthouse up close at the top of the slope; its door is blocked by ice; the ring in front is where the ball goes
function lighthouseClimb(half) {
  const lz = -half - 12, ly = height(0, lz)
  lighthouse.position.set(0, ly, lz); lighthouse.scale.setScalar(2.2); island.visible = false; lighthouse.rotation.y = 0
  const dz = lz + 7.2, ice = new THREE.Mesh(BOX(5.2, 6.4, 2.2), new THREE.MeshLambertMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.85, emissive: 0x16304a }))
  ice.position.set(0, height(0, dz) + 3, dz); world.extras.add(ice)
  world.door = { x: 0, z: dz, y: height(0, dz), ice }
  const ring = new THREE.Mesh(new THREE.RingGeometry(5.4, 6.4, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x7fd8ff, transparent: true, opacity: 0.8, depthWrite: false }))
  const rz = -half + 8; ring.position.set(0, height(0, rz) + 0.1, rz); world.extras.add(ring); world.ring = { mesh: ring, x: 0, z: rz }
}
function ep2World(S, add, half, spots) {
  world.ground.material.color.setHex(0xd2e0ee)
  if (S.sea) {
    // the frozen sea beyond the far edge, ice floes on it, and wooden piers running out
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(half * 2 + 260, 240).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x1d3c60 }))
    sea.position.set(0, -0.4, -half - 8 - 120); world.extras.add(sea)
    const floes = []
    for (let i = 0; i < 26; i++) floes.push(G(BOX(rnd(3, 9), 0.5, rnd(2, 6)), 0xdfe9f6, rnd(-half - 60, half + 60), -0.2, -half - rnd(14, 120), null, [0, rnd(0, 3), 0]))
    for (const x of [-half * 0.6, -half * 0.15, half * 0.3]) floes.push(G(BOX(2.6, 0.5, 20), WOOD, x, 0.1, -half - 12), G(BOX(2.7, 0.2, 20.2), SNOW, x, 0.42, -half - 12))
    world.extras.add(new THREE.Mesh(merge(floes), SOLID))
  }
  if (S.crates) {
    // the fish market: crates stacked in piles between the stalls
    for (let k = 0; k < 9; k++) { const cx = rnd(-half + 8, half - 8), cz = rnd(-half + 8, half - 8); if (Math.hypot(cx - S.start[0], cz - S.start[1]) < 14) continue; for (let i = 0; i < 14; i++) { const a = rnd(0, 6.28), d = Math.sqrt(Math.random()) * 4; add(i % 5 === 0 ? 'fish' : 'crate', cx + Math.cos(a) * d, cz + Math.sin(a) * d) } }
  }
  if (S.foot) {
    // footprints from the village up toward the lighthouse, all one way: nobody came back down (clue 3)
    const fx = half * 0.35, parts = []
    for (let i = 0; i < 46; i++) { const z = half - 10 - i * 1.9, x = fx + (i % 2 ? 0.45 : -0.45) + Math.sin(i * 0.3) * 1.2; parts.push(G(CYL(0.3, 0.3, 0.04, 8), 0x8d9cc4, x, height(x, z) + 0.05, z, [1, 1, 1.6])) }
    world.extras.add(new THREE.Mesh(merge(parts), SOLID)); world.foot = { x: fx, z: 0 }
  } else world.foot = null
}
function ep2HeroStart(item, deco, top) {
  const st = world.stage, r = item.r
  if (st === 6) { const m = new THREE.Mesh(merge([G(CYL(0.1, 0.1, 4), DARK, 0, 2), G(BOX(0.06, 1.2, 1.1), 0xffc145, 0, 3.4, 0.6)]), SOLID); m.position.set(item.x - r * 0.2, top - 0.6, item.z + r * 0.1); deco.add(m) }
  if (st === 8) { const kite = new THREE.Mesh(world.kinds.kite.geometry, stuckMat(0xe2342d)); kite.scale.setScalar(2.4); kite.position.set(item.x - r * 0.15, top - 0.2, item.z); kite.rotation.set(0.9, 0.4, 0); deco.add(kite) }
  if (st === 9) { const m = new THREE.Mesh(merge([G(CYL(0.9, 1, 3, 10), 0xd8463a, 0, 1.5), G(CYL(0.95, 0.95, 0.6, 10), DARK, 0, 3)]), SOLID); m.position.set(item.x + r * 0.1, top - 1.4, item.z - r * 0.2); deco.add(m) }
  if (st === 10) { const c = new THREE.Mesh(world.kinds.chair.geometry, SOLID), cz = item.z + r * 1.08; c.scale.setScalar(2); c.position.set(item.x + 1, height(item.x, cz), cz); world.extras.add(c); world.chair = c }
}
function ep2HeroDone(x, y, z) {
  const st = world.stage
  if (st === 6) { burst(x, z, 50, 1.2, 0x8fb8d8, y + 2); for (let k = 0; k < 5; k++) fly('fish', null, x + rnd(-2, 2), y + 2.5, z + rnd(-2, 2), k * 0.12, 1.6); audio.play('crunch', 0.8, 1.4) }
  if (st === 7) for (const k of [-1, 1]) { const c = new THREE.Mesh(world.kinds.cat.geometry, stuckMat(k < 0 ? 0xff9a3a : 0x9aa0b8)); c.scale.setScalar(2); c.position.set(x + k * 1.6, y, z + 3.6); c.rotation.y = rnd(-0.5, 0.5); world.extras.add(c) }
  if (st === 8) fly('kite', 0xe2342d, x, y + 3, z, 0.6, 2.2)
  if (st === 9) { audio.play('huge', 1, 0.45); setTimeout(() => audio.play('huge', 0.8, 0.42), 700); burst(x, z, 40, 1.6, 0xffffff, y + 9) }
  if (st === 10 && world.chair) { const c = world.chair.position, L = lampAt(); addPerson(c.x + 1.6, c.y, c.z, 0xffc145, 'door', Math.atan2(L.x - c.x, L.z - c.z)) }
}
function ep2Tick(dt, S) {
  const st = world.stage
  // clue 1 (stage 7): the light, bright, the first time it is in sight
  if (st === 6 && !game.clue3 && game.spent > 2.5) { game.clue3 = true; const L = lampAt(); clueAt(3, 0, L.x, L.y - 8, L.z, 70, V.set(-0.25, 0, 1).normalize().clone()) }
  // clue 2 (stage 9): everyone who came out looks up at the light (and so does the bear)
  if (S.lookUp) {
    const L = lampAt(); let any = null
    for (const p of world.people) {
      if (p.mode !== 'door' && p.mode !== 'follow') continue
      p.g.rotation.order = 'YXZ'; p.g.rotation.x = -0.32
      if (p.mode === 'door') p.g.rotation.y = Math.atan2(L.x - p.x, L.z - p.z)
      any = any || (p.mode === 'door' ? p : null)
    }
    bear.rotation.x = trail.people.length ? -0.16 : 0
    if (any && !game.clue3) { game.clue3 = true; const d = V.set(any.x - L.x, 0, any.z - L.z).normalize().clone(); clueAt(4, 1.4, any.x, any.y + 1.2, any.z, 9, d) }
  }
  // clue 3 (stage 11): the footprints that only go up
  if (S.foot && world.foot && !game.clue3 && game.spent > 2 && Math.hypot(ball.x - world.foot.x, ball.z - world.foot.z) < 30) { game.clue3 = true; const f = world.foot; clueAt(5, 0, f.x, height(f.x, f.z) + 0.3, f.z, 13, V.set(0.25, 0, 1).normalize().clone()) }
}
// the first moment of each episode-2 stage: the camera looks up at the light
function lookAtLight(dt) {
  const S = STAGES[world.stage]
  if (S.ep !== 2) return false
  const L = lampAt(), y = height(ball.x, ball.z)
  camera.position.set(ball.x - 3, y + ball.r * 2 + 5, ball.z + ball.r * 2 + 12); camera.lookAt(L.x, L.y - 10, L.z)
  bear.position.set(ball.x - Math.sin(Math.PI) * (ball.shown + 0.55), y, ball.z + ball.shown + 0.55); bear.rotation.y = Math.PI
  return true
}
function updateLight(now) {
  if (!lighthouse.visible) return
  const lv = light.level
  let on = (now % 1600) < 950
  if (light.mode === 'off') on = false
  if (light.mode === 'three') on = light.t < 3.3 && light.t % 1.1 < 0.5
  if (light.mode === 'on') on = true
  lamp.material.color.setRGB(1, 0.86, 0.55).multiplyScalar(on ? 0.35 + 0.65 * lv : 0.12)
  halo.visible = on; halo.material.opacity = 0.18 + 0.32 * lv
  if (beam.visible) {
    const p = lighthouse.position, len = Math.hypot(p.x, p.z) + world.half * 1.4
    beam.position.set(p.x, 0.15, p.z); beam.scale.set(len, 1, len); beam.rotation.y = light.base + Math.sin(now * 0.00032) * 0.5
    beam.material.opacity = (on ? 0.2 : 0.08) * lv
  }
}
// ---------------------------------------------------------------- the end of episode 2 (stage 12): the ice door breaks
const ending2 = { t: 0, step: 0 }
function startEnding2() {
  game.state = 'ending2'; Object.assign(ending2, { t: 0, step: 0, boom: false, keeper: null })
  hide_('hud'); pupOff(); platform.banner(false); audio.stop(); audio.wind(true)
  light.mode = 'blink'
}
function updateEnding2(dt, now) {
  ending2.t += dt
  const e = ending2.t, d = world.door
  if (ending2.step === 0) {
    // the ball rolls into the door; the ice gives; somebody is sitting just inside
    const tx = d.x, tz = d.z + ball.r + 1
    ball.x = lerp(ball.x, tx, clamp(dt * 2, 0, 1)); ball.z = lerp(ball.z, tz, clamp(dt * 2, 0, 1))
    if (e < 1.1) { camera.position.lerp(V.set(d.x + 9, d.y + 9, d.z + ball.r * 2 + 18), clamp(dt * 2, 0, 1)); camera.lookAt(d.x, d.y + 3, d.z) }
    else { camera.position.lerp(V.set(d.x + 6, d.y + 5, d.z + 17), clamp(dt * 2.5, 0, 1)); camera.lookAt(d.x, d.y + 2, d.z) }
    if (e > 1 && !ending2.boom) {
      ending2.boom = true; d.ice.visible = false; if (world.ring) world.ring.mesh.visible = false
      for (const item of world.items) if (item.alive && Math.hypot(item.x - d.x, item.z - d.z) < 14) { item.alive = false; place(item) } for (const name in world.meshes) world.meshes[name].instanceMatrix.needsUpdate = true
      burst(d.x, d.z, 90, 1.6, 0xbfe6ff, d.y + 3); game.shake = 1; audio.play('huge', 1, 0.8)
      const k = addPerson(d.x - 0.3, d.y + 0.1, d.z + 0.9, 0x4a6aa8, 'hands', 0); k.g.scale.set(2.5, 2, 2.5); ending2.keeper = k
      const lantern = new THREE.Mesh(world.kinds.lantern.geometry, SOLID); lantern.scale.setScalar(2.2); lantern.position.set(d.x + 1.3, d.y, d.z + 1); world.extras.add(lantern)
      const radio = new THREE.Mesh(merge([G(BOX(0.36, 0.5, 0.2), DARK, 0, 0), G(CYL(0.02, 0.02, 0.5), DARK, 0.12, 0.45)]), SOLID); radio.position.set(0.3, 0.55, 0.3); k.g.add(radio)
      ball.x = tx; ball.z = tz + 3
    }
    if (e > 1.1) { ball.group.visible = ball.shell.visible = false; bear.position.set(d.x + 3.6, d.y, d.z + 3.4); bear.rotation.y = -Math.PI * 0.35 }
    if (e > 4) { ending2.step = 1; ending2.t = 0; ending2.rewindFor = showRewind(3, 6) }
  } else if (ending2.step === 1) {
    if (e > ending2.rewindFor) { hide_('rewind'); ending2.step = 2; showTalk([['keeper', 'endC'], ['bear', 'endD'], ['radio', 'endE']], () => { hide_('talk'); ending2.step = 3; ending2.t = 0; light.mode = 'off' }) }
  } else if (ending2.step === 3) {
    // the quiet end: the bear takes over the lamp; it blinks three times, then stays on
    const L = lampAt()
    bear.scale.setScalar(2); bear.position.set(L.x + 4.8, L.y - 2.9, L.z + 1.6); bear.rotation.y = Math.atan2(L.x - bear.position.x, L.z - bear.position.z)
    camera.position.set(L.x + 22, L.y - 3, L.z + 36); camera.lookAt(L.x, L.y - 4, L.z)
    if (e > 1.6 && light.mode === 'off') { light.mode = 'three'; light.t = 0 }
    if (light.mode === 'three') { light.t += dt; if (light.t > 3.6) light.mode = 'on' }
    if (e > 8) { ending2.step = 4; save.ended2 = 1; writeSave(); bear.rotation.x = 0; bear.scale.setScalar(1); goHome() }
  }
}

// ---------------------------------------------------------------- the ending (stage 6 cleared)
const ending = { t: 0, step: 0 }
function startEnding() {
  game.state = 'ending'; Object.assign(ending, { t: 0, step: 0, framed: false, quiet: false, boom: false })
  hide_('hud'); pupOff()
  platform.banner(false)
}
function updateEnding(dt, now) {
  ending.t += dt
  const c = world.cornice, e = ending.t
  if (ending.step === 0) {
    // the cornice breaks; the slide runs down into the ball and stops there
    const ry = height(0, c.z + 20)
    if (!ending.framed) { ending.framed = true; audio.stop(); audio.wind(true); camera.position.set(ball.x + 4, height(ball.x, ball.z) + ball.r * 1.6 + 10, ball.z + ball.r * 2.6 + 18) }
    camera.position.lerp(new THREE.Vector3(ball.x + 2, height(ball.x, ball.z) + ball.r * 1.5 + 8, ball.z + ball.r * 2.4 + 14), clamp(dt * 0.6, 0, 1)); camera.lookAt(0, ry + (c.group.position.y - ry) * 0.45, c.z + 6)
    if (e > 1) { c.fall = Math.min(1, c.fall + dt * 0.8); c.group.position.y = c.y - c.fall * 20; c.group.rotation.x = c.fall * 0.5; if (Math.random() < 0.8) burst(rnd(-20, 20), c.z + 4 + c.fall * 10, 6, 1.6, 0xffffff, c.group.position.y); game.shake = 0.6 }
    if (e > 1.2 && !ending.boom) { ending.boom = true; audio.play('huge', 1, 0.7) }
    if (e > 3.6) { burst(ball.x, ball.z, 80, 2.2, 0xffffff); audio.play('big', 1, 0.8) }
    if (e > 4.2) { ending.step = 1; ending.t = 0; buildSquare(); show('fade') }
  } else if (ending.step === 1) {
    updateTitleCam(dt)
    if (e > 1) { hide_('fade'); ending.step = 2; ending.t = 0; ending.rewindFor = showRewind() }
  } else if (ending.step === 2) {
    updateTitleCam(dt)
    if (e > ending.rewindFor) { hide_('rewind'); ending.step = 3; showTalk([['mayor', 'endA'], ['bear', 'endB']], () => { hide_('talk'); ending.step = 4; ending.t = 0; save.ended = 1; if (N > 6) save.stage = 6; writeSave(); buildSquare(); audio.wind(false); audio.music('menu'); audio.play('levelup') }) }
  } else if (ending.step === 3) { updateTitleCam(dt) }
  else if (ending.step === 4) {
    // the festival: fireworks over the square
    updateTitleCam(dt)
    if (Math.random() < dt * 3) { burst(rnd(-20, 20), rnd(-20, 20), 40, 1.6, null, rnd(16, 26)); audio.play('crunch', 0.5, rnd(1.2, 1.6)) }
    if (e > 6) { ending.step = 5; ending.t = 0 }
  } else if (ending.step === 5) {
    // the quiet end (DESIGN '여운'): after the festival the bear sets the smallest snowman at the mayor's door,
    // walks off, its footprints fill with snow; then a light blinks beyond the mountains. No words.
    if (!ending.quiet) {
      ending.quiet = true; audio.stop(); audio.wind(true)
      const tiny = new THREE.Mesh(world.kinds.deco.geometry, SOLID); tiny.scale.setScalar(0.32); tiny.position.set(9, 0, 7); world.extras.add(tiny)
      ending.prints = []
      for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8090c0, transparent: true, opacity: 0.7, depthWrite: false })); p.position.set(7.8 + (i % 2) * 0.3, 0.03, 6.9 - i * 0.55); world.extras.add(p); ending.prints.push(p) }
      bear.position.set(7.9, 0, 7.3); bear.rotation.y = Math.PI
    }
    // shot 1 (0-3 s): the smallest snowman at the door, close
    // shot 2 (3-7 s): the bear walks off, its prints fill with snow
    // shot 3 (7-11 s): the bear turns; a light blinks three times beyond the mountains, big in the middle
    const walk = clamp((e - 3.2) / 3, 0, 1)
    bear.position.z = 7.3 - walk * 5; bear.position.y = Math.abs(Math.sin(e * 9)) * 0.08 * (walk > 0 && walk < 1 ? 1 : 0)
    for (const p of ending.prints) p.material.opacity = 0.75 * (1 - clamp((e - 4.5) / 2.5, 0, 1))
    if (e < 3) { camera.position.set(9.9, 1.0, 9.4); camera.lookAt(8.8, 0.5, 7) }
    else if (e < 7) { camera.position.set(10.6, 2.3, 10.6); camera.lookAt(8.2, 0.4, 4.4) }
    else {
      bear.rotation.y = lerp(Math.PI, Math.atan2(sos.position.x - bear.position.x, sos.position.z - bear.position.z), clamp(e - 7, 0, 1))
      V.copy(sos.position).sub(bear.position).normalize()
      camera.position.set(bear.position.x - V.x * 4, 2.2, bear.position.z - V.z * 4); camera.lookAt(sos.position)
      sos.userData.blink = e - 7
    }
    if (e > 12) { ending.step = 6; sos.scale.setScalar(1); sos.userData.blink = undefined; goHome() }
  }
}
// the rewind: each clue picture alone, filling the screen, 1.8 s apiece, in the order they were planted (no words)
function showRewind(from = 0, to = 3) {
  const box = $('rewindRow'); box.innerHTML = ''
  const list = save.clues.slice(from, to).filter(Boolean)
  list.forEach((src, i) => { const f = document.createElement('figure'); f.innerHTML = `<img src="${src}" alt="">`; f.style.animationDelay = `${i * 1.8}s`; box.appendChild(f) })
  if (list.length) show('rewind')
  return list.length * 1.8 + 0.4
}
// clue pictures for the ending's rewind (DESIGN: the same scene, closer, nothing new): a camera aimed at the clue itself
// (the bakery family and the glove, the people on the roof, the cracked cornice), drawn once into a small picture kept in the save.
// Taken the first time only, so the rewind shows what this player saw.
const shotCanvas = document.createElement('canvas'), clueCam = new THREE.PerspectiveCamera(42, 1, 0.5, 900), clues = []
// dir: where the camera stands, seen from the clue (away from the ball, so the ball never fills the picture)
function clueAt(i, delay, x, y, z, dist, dir = null) {
  if (save.clues[i] || clues.some((c) => c.i === i)) return
  const d = dir || V.set(x - ball.x, 0, z - ball.z).normalize().clone()
  clues.push({ i, at: performance.now() + delay * 1000, x, y, z, dist, dx: d.x, dz: d.z })
}
const CLUE_W = 480, CLUE_H = 300, clueTarget = new THREE.WebGLRenderTarget(CLUE_W, CLUE_H, { colorSpace: THREE.SRGBColorSpace }), cluePixels = new Uint8Array(CLUE_W * CLUE_H * 4)
function takeClue(c) {
  clueCam.aspect = CLUE_W / CLUE_H; clueCam.updateProjectionMatrix()
  clueCam.position.set(c.x + c.dx * c.dist, c.y + c.dist * 0.42, c.z + c.dz * c.dist); clueCam.lookAt(c.x, c.y, c.z)
  // only the clue itself: scattered things, snow bits, the ball and the bear step aside for this one picture
  const hidden = [sparkMesh, flakes, ball.group, ball.shell, bear, ...Object.entries(world.meshes).filter(([k]) => k !== 'mound').map(([, m]) => m)].filter((o) => o.visible)
  for (const o of hidden) o.visible = false
  renderer.setRenderTarget(clueTarget); renderer.render(scene, clueCam)
  for (const o of hidden) o.visible = true
  renderer.readRenderTargetPixels(clueTarget, 0, 0, CLUE_W, CLUE_H, cluePixels)
  renderer.setRenderTarget(null)
  shotCanvas.width = CLUE_W; shotCanvas.height = CLUE_H
  const g = shotCanvas.getContext('2d'), img = g.createImageData(CLUE_W, CLUE_H)
  for (let y = 0; y < CLUE_H; y++) img.data.set(cluePixels.subarray((CLUE_H - 1 - y) * CLUE_W * 4, (CLUE_H - y) * CLUE_W * 4), y * CLUE_W * 4) // rows come bottom-up
  g.putImageData(img, 0, 0)
  try { save.clues[c.i] = shotCanvas.toDataURL('image/jpeg', 0.8); writeSave() } catch {}
}

// ---------------------------------------------------------------- menus
function show(id) { $(id).classList.remove('hide') }
function hide_(id) { $(id).classList.add('hide') }
function sync() {
  const i = save.stage
  $('stageName').textContent = t(`st${i + 1}`)
  $('stageEp').textContent = t(epOf(i) ? 'ep2' : 'ep1')
  $('epPick').classList.toggle('hide', N <= 6)
  $('ep1Btn').textContent = t('ep1s'); $('ep2Btn').textContent = t('ep2s'); $('ep1Btn').classList.toggle('on', !epOf(i)); $('ep2Btn').classList.toggle('on', !!epOf(i)); $('ep2Btn').classList.toggle('locked', !save.ended)
  $('stageStars').innerHTML = [0, 1, 2].map((k) => `<i class="${k < save.stars[i] ? 'on' : ''}"></i>`).join('')
  const locked = isLocked(i)
  $('stageLock').textContent = locked ? t('locked') : ''
  $('stageCard').classList.toggle('locked', locked)
  $('playBtn').disabled = locked; $('playBtn').textContent = t('play')
  $('prevStage').disabled = i === 0; $('nextStage').disabled = i === N - 1
  $('upBtn').textContent = t('upgrades'); $('hatBtn').textContent = t('hats'); $('notesBtn').classList.toggle('hide', !save.notes.length); $('notesBtn').title = t('notes')
  $('upBtn').classList.toggle('dot', UPGRADES.some((u) => save.up[u.id] < u.max && save.coins >= upCost(u)))
  $('goldTitle').textContent = save.coins.toLocaleString('en-US'); $('goldPanel').textContent = save.coins.toLocaleString('en-US')
  $('pauseTitle').textContent = t('paused'); $('resumeBtn').textContent = t('resume'); $('quitBtn').textContent = t('quit')
  $('panelClose').textContent = t('close'); $('helpBtn').textContent = t('helper')
  $('crowd').innerHTML = rescued() ? `<i class="ico person"></i><b>${rescued()}</b>` : ''
  bearHat.material.color.setHex(HATS[save.hat].c)
}
function renderUpgrades(host) {
  host.innerHTML = ''; host.className = 'upgrades'
  for (const u of UPGRADES) {
    const level = save.up[u.id], full = level >= u.max, cost = upCost(u), can = !full && save.coins >= cost
    const b = document.createElement('button')
    b.className = `up${can ? ' can' : ''}`
    b.innerHTML = `<span>${t(u.name)} ${t('lvl')}${level}</span><small>${t(u.desc)}</small><span class="cost">${full ? t('max') : `<i class="coin"></i>${cost.toLocaleString('en-US')}`}</span>`
    b.addEventListener('click', () => {
      if (full) return
      if (save.coins < cost) { audio.play('deny'); return }
      save.coins -= cost; save.up[u.id]++; audio.play('buy'); writeSave(); sync(); renderUpgrades(host)
    })
    host.appendChild(b)
  }
}
function renderHats(host) {
  host.innerHTML = ''; host.className = 'skins'
  HATS.forEach((hat, index) => {
    const have = starTotal() >= hat.stars, b = document.createElement('button')
    b.className = `skin${save.hat === index ? ' on' : ''}`
    b.innerHTML = `<i class="hatIco" style="background:#${hat.c.toString(16).padStart(6, '0')}"></i>${save.hat === index ? `<span>${t('used')}</span>` : have ? `<span>${t('use')}</span>` : `<span class="need">★${hat.stars}</span>`}`
    b.addEventListener('click', () => { if (!have) { audio.play('deny'); return } audio.play('click'); save.hat = index; writeSave(); sync(); renderHats(host) })
    host.appendChild(b)
  })
}
// folded notes: one per stage, written that night (the last one only after the ending)
function openNote(list) {
  const box = $('noteBody'); box.innerHTML = ''
  for (const i of list) { const n = document.createElement('p'); n.className = 'noteLine'; n.textContent = line(`n${i + 1}`); box.appendChild(n) }
  $('noteClose').textContent = t('close')
  show('note')
}
function openPanel(kind) {
  audio.unlock(); audio.play('click')
  const body = $('panelBody'); body.innerHTML = ''
  hide_('title'); show('panel'); sync()
  $('panelTitle').textContent = t(kind === 'up' ? 'upgrades' : kind === 'hat' ? 'hats' : 'settings')
  $('goldPanel').parentElement.classList.toggle('hide', kind !== 'up')
  if (kind === 'up') renderUpgrades(body)
  if (kind === 'hat') renderHats(body)
  if (kind === 'set') renderSettings(body)
}
function volumeSliders(host) {
  for (const key of ['music', 'sfx']) {
    const row = document.createElement('label'); row.className = 'opt'
    row.innerHTML = `<span>${t(key)}</span><input type="range" min="0" max="1" step="0.05" value="${save[key]}">`
    row.querySelector('input').addEventListener('input', (e) => { save[key] = Number(e.target.value); applyVolume(); writeSave() })
    host.appendChild(row)
  }
}
function renderPause() { const host = $('pauseOpts'); host.innerHTML = ''; volumeSliders(host) }
function renderSettings(host) {
  host.innerHTML = ''; host.className = 'setGrid'
  volumeSliders(host)
  const row = document.createElement('div'); row.className = 'opt'
  row.innerHTML = `<span>${t('shake')}</span><button class="sub">${t(save.shake ? 'on' : 'off')}</button>`
  row.querySelector('button').addEventListener('click', (e) => { audio.play('click'); save.shake = save.shake ? 0 : 1; e.target.textContent = t(save.shake ? 'on' : 'off'); writeSave() })
  host.appendChild(row)
  const label = document.createElement('div'); label.className = 'opt'; label.innerHTML = `<span>${t('language')}</span>`
  const grid = document.createElement('div'); grid.className = 'langs'
  for (const key of LANG_KEYS) {
    const b = document.createElement('button'); b.className = 'lang' + (key === lang ? ' on' : ''); b.textContent = LANGUAGES[key]; b.lang = key
    b.addEventListener('click', () => { audio.play('click'); lang = key; save.lang = lang; writeSave(); sync(); $('panelTitle').textContent = t('settings'); renderSettings(host) })
    grid.appendChild(b)
  }
  host.append(label, grid)
}
function pauseRun() { if (game.state !== 'run') return; game.state = 'pause'; renderPause(); show('pause'); platform.message('gameplay_stopped') }
function resumeRun() { if (game.state !== 'pause') return; platform.paused = false; audio.unlock(); hide_('pause'); game.state = 'run'; last = performance.now(); platform.message('gameplay_started') }
function goHome() {
  hide_('result'); hide_('pause'); hide_('hud'); hide_('panel'); hide_('talk'); hide_('rewind'); hide_('fade'); show('title')
  game.state = 'title'; audio.wind(false); audio.music('menu'); buildSquare(); sync()
}

$('playBtn').addEventListener('click', startStage)
$('talkGo').addEventListener('click', () => { audio.play('click'); const next = game.next; game.next = null; next?.() })
$('againBtn').addEventListener('click', () => { audio.play('click'); platform.interstitial(startStage) })
$('homeBtn').addEventListener('click', () => { audio.play('click'); platform.interstitial(goHome) })
$('moreBtn').addEventListener('click', () => { $('moreBtn').disabled = true; audio.play('click'); platform.rewardedAd((ok) => moreDone(ok)) })
$('moreNo').addEventListener('click', () => { audio.play('click'); moreDone(false) })
$('helpBtn').addEventListener('click', () => {
  if (game.state !== 'run' || game.helped || $('helpBtn').disabled) return
  $('helpBtn').disabled = true; audio.play('click'); game.helped = true; game.helpOffer = 0; $('helpRing').classList.add('hide')
  if (!adHelp()) { if ($('helpRing').classList.contains('full')) pupStart(); return }
  platform.rewardedAd((ok) => { if (ok && game.state === 'run') pupStart() })
})
$('upBtn').addEventListener('click', () => openPanel('up'))
$('noteBtn').addEventListener('click', () => { audio.play('click'); openNote([world.stage]) })
$('notesBtn').addEventListener('click', () => { audio.play('click'); openNote([...save.notes].filter((n) => n !== 11).sort((a, b) => a - b).concat(save.ended ? [5] : [], save.ended2 ? [11] : [])) })
$('noteClose').addEventListener('click', () => { audio.play('click'); hide_('note') })
$('hatBtn').addEventListener('click', () => openPanel('hat'))
$('setBtn').addEventListener('click', () => openPanel('set'))
$('panelClose').addEventListener('click', () => { audio.play('click'); hide_('panel'); show('title'); sync() })
$('pauseBtn').addEventListener('click', () => { audio.play('click'); pauseRun() })
$('resumeBtn').addEventListener('click', resumeRun)
$('quitBtn').addEventListener('click', () => { hide_('pause'); game.time = 0; game.state = 'run'; endRun(false) })
$('prevStage').addEventListener('click', () => { audio.play('click'); save.stage = Math.max(0, save.stage - 1); writeSave(); sync() })
for (const e of [0, 1]) $(`ep${e + 1}Btn`).addEventListener('click', () => { if (N <= EP_START[e]) return; audio.play(e && !save.ended ? 'deny' : 'click'); if (e && !save.ended) return; let k = EP_START[e]; while (k + 1 < N && epOf(k + 1) === e && !isLocked(k + 1)) k++; save.stage = k; writeSave(); sync() })
$('nextStage').addEventListener('click', () => { audio.play('click'); save.stage = Math.min(N - 1, save.stage + 1); writeSave(); sync() })
$('doubleBtn').addEventListener('click', () => {
  $('doubleBtn').disabled = true
  platform.rewardedAd((ok) => {
    if (ok && !game.doubled) { game.doubled = true; save.coins += game.coins; $('resGold').textContent = `+${game.coins * 2}`; audio.play('buy'); writeSave(); renderUpgrades($('resUp')) } else if (!ok) $('doubleBtn').disabled = false
  })
})

// input: a mouse steers toward the cursor; a finger drags from where it landed
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock()
  if (e.pointerType === 'mouse') return
  input.id = e.pointerId; input.ox = e.clientX; input.oy = e.clientY; input.active = true; input.x = input.z = 0
  canvas.setPointerCapture?.(e.pointerId)
})
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    input.active = true
    const dx = e.clientX - innerWidth / 2, dy = e.clientY - innerHeight * 0.55, scale = Math.min(innerWidth, innerHeight) * 0.2
    input.x = dx / scale; input.z = dy / scale
    if (Math.hypot(dx, dy) < 18) input.x = input.z = 0
    return
  }
  if (e.pointerId !== input.id) return
  const dx = e.clientX - input.ox, dy = e.clientY - input.oy, scale = 48
  input.x = clamp(dx / scale, -1, 1); input.z = clamp(dy / scale, -1, 1)
  const far = Math.hypot(dx, dy)
  if (far > scale * 1.5) { input.ox += dx / far * (far - scale * 1.5); input.oy += dy / far * (far - scale * 1.5) }
})
const lift = (e) => { if (e.pointerId === input.id) { input.id = null; input.active = false; input.x = input.z = 0 } }
addEventListener('pointerup', lift); addEventListener('pointercancel', lift)
addEventListener('keydown', (e) => {
  input.keys.add(e.code); if (input.id == null) input.active = false // keys take over until the mouse moves again
  if (e.code === 'KeyP') { if (game.state === 'run') pauseRun(); else if (game.state === 'pause') resumeRun() }
  if (e.code === 'Enter' && game.state === 'title' && !$('playBtn').disabled && $('panel').classList.contains('hide')) startStage()
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
})
addEventListener('keyup', (e) => input.keys.delete(e.code))
addEventListener('blur', () => input.keys.clear())
function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 2 : 1.5))
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 50 : 42; camera.updateProjectionMatrix()
}
addEventListener('resize', resize)

// ---------------------------------------------------------------- loop
let last = performance.now()
function frame(now) {
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  platform.banner(game.state === 'title' || (game.state === 'over' && !$('result').classList.contains('hide')))
  if (game.state === 'more' && !platform.adOpen) { game.moreLeft -= dt; $('moreRing').style.setProperty('--p', clamp(game.moreLeft / 5, 0, 1)); if (game.moreLeft <= 0) moreDone(false) }
  if (game.slow > 0) game.slow -= dt
  if (game.state === 'run' && !platform.adOpen && !platform.paused && game.slow > 0 && !TURBO) tick(dt * 0.25)
  else if (game.state === 'run' && !platform.adOpen && !platform.paused) { if (TURBO) { for (let i = 0; i < TURBO && game.state === 'run'; i++) { tick(1 / 60); updateFlyers(1 / 60) } } else tick(dt) }
  if (game.state === 'title') updateTitleCam(dt)
  if (game.state === 'outro' && world.plaza) { updateStacking(dt) }
  else if (game.state === 'outro') { game.outro += dt; const h = world.hero && (world.hero.house ? world.hero : world.hero); if (h) { const hy = height(h.x, h.z); camera.position.lerp(V.set(h.x + 4, hy + 9, h.z + 12), clamp(dt * 2, 0, 1)); camera.lookAt(h.x, hy + 1.5, h.z) } if (game.outro > 1.8) { game.state = 'run'; endRun(true) } }
  if (game.state === 'ending') updateEnding(dt, now)
  if (game.state === 'ending2') updateEnding2(dt, now)
  updateLight(now)
  if (game.state === 'fallfail') updateFallFail(dt)
  updateFlyers(dt); updateSparks(dt); updatePeople(dt, now); updateSos(now)
  updateView(dt, now)
  renderer.render(scene, camera)
  for (let k = clues.length - 1; k >= 0; k--) if (performance.now() >= clues[k].at) { const c = clues.splice(k, 1)[0]; takeClue(c) }
}

// &cover: a fixed scene for the portal pictures (tools/cover.mjs): a snowball covered in things, the bear pushing it,
// the bakery lit up behind with its family at the door. Nothing here gives the ending away.
function coverScene() {
  buildWorld(0)
  hide_('title'); hide_('hud'); game.state = 'cover'
  for (const item of world.items) if (item.alive && (Math.hypot(item.x, item.z) < 12 || (item.z > 0 && Math.abs(item.x) < 14))) { item.alive = false; place(item) }
  for (const name in world.meshes) world.meshes[name].instanceMatrix.needsUpdate = true
  ball.x = 0; ball.z = 0; ball.r = ball.shown = 3; ball.q.identity(); ball.shell.clear(); ball.group.visible = ball.shell.visible = true
  const kinds = ['glove', 'hat', 'scarf', 'boot', 'bucket', 'lantern', 'crate', 'barrel', 'sled', 'fence', 'skis', 'deco', 'mailbox', 'bench', 'carrot']
  for (let i = 0; i < 90; i++) { const a = rnd(0, 6.28), e = rnd(-1, 1), c = Math.sqrt(1 - e * e); stickMesh(pick(kinds), pick(COATS), ball.x + Math.cos(a) * c * 4, ball.r + e * 4, ball.z + Math.sin(a) * c * 4, rnd(1, 1.6)) }
  for (const m of ball.shell.children) m.userData.r = 99
  ball.q.setFromAxisAngle(V.set(0.3, 1, 0.2).normalize(), 0.6)
  const h = world.hero?.house
  if (h) { h.group.visible = true; h.group.position.set(-10.5, 0, -5); h.group.rotation.y = 0.9; for (let k = 0; k < 3; k++) addPerson(-8.2 + k * 1.1, 0, -2.2 + k * 0.4, COATS[k + 1], 'door', 0.9) }
  bear.position.set(1.6, 0, 3.2); bear.rotation.y = Math.atan2(-1.6, -3.2)
  const wide = innerWidth / innerHeight, k = wide < 1 ? 1.55 : wide < 1.3 ? 1.2 : 1
  camera.position.set(5.6 * k, 2.3, 11 * k); camera.lookAt(-1.2, 2.6, -1.5); aimMoon(0, 0, 40)
}
async function boot() {
  $('loadbar').style.width = '30%'
  await platform.init()
  $('loadbar').style.width = '55%'
  await readSave()
  if (Q.has('stage')) save.stage = clamp(+Q.get('stage'), 0, N - 1)
  if (Q.has('unlock')) save.stars = save.stars.map((s) => Math.max(s, 1))
  if (Q.has('tiers')) Q.get('tiers').split(',').forEach((r, i) => { save.tiers[i] = +r || 0 }) // tools: a festival snowman already built (pictures)
  if (Q.has('ended')) save.ended = 1
  if (Q.has('ended2')) save.ended2 = 1
  const asked = (window.bridge?.platform?.language || navigator.language || 'en').toLowerCase().slice(0, 2)
  lang = save.lang || (LANGUAGES[asked] ? asked : 'en')
  if (LANGUAGES[Q.get('lang')]) lang = Q.get('lang')
  document.documentElement.lang = lang
  $('loadbar').style.width = '80%'
  resize(); buildSquare()
  game.state = 'title'; audio.music('menu')
  sync(); show('title')
  $('loadbar').style.width = '100%'
  requestAnimationFrame(frame)
  requestAnimationFrame(() => { hide_('loading'); platform.message('game_ready') })
  if (Q.has('cover')) { setTimeout(coverScene, 200); return }
  if (BOT) setTimeout(startStage, 300)
  if (Q.has('ending2')) setTimeout(() => { save.stage = 11; buildWorld(11); ball.r = ball.shown = 14; ball.x = world.ring.x; ball.z = world.ring.z + 2; hide_('title'); startEnding2() }, 300)
  if (Q.has('ending')) setTimeout(() => { save.clues = save.clues.map((c) => c || ''); buildWorld(5); ball.x = 0; ball.z = -40; ball.r = 15; hide_('title'); startEnding() }, 300)
}
if (BOT || Q.has('debug')) window.__gt = { reveal, EP, light, trail, flyers, clues, ending, sos, bear, game, ball, world, save, STAGES, startStage, beginRun, sync, audio, platform, pup, pupStart, camera, soundLog, endRun, botState, input }
window.__snd = soundLog
window.addEventListener('error', (e) => console.error('page error', e.message))
window.__playType = 'move'; window.__play = () => (game.state === 'run' ? { x: Math.round(ball.x), z: Math.round(ball.z) } : { state: game.state }) // first-input check
boot()
