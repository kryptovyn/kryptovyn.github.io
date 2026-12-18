// Mochi Baseball: drawing, feel, cameras, the flow of a match, screens, settings, the portal bridge. The rules live in sim.js.
import { makeVoxelKid } from './voxel.js?v=8e58e40'
import { numberTextures, THREE, makeKid, wearGear, teamMats, setVariant, setMood, POSE, makeBall, UMP_LOOK, basic, BALL_S, BOX, DISC, SHADOW_MAT } from './kid.js?v=8e58e40'
import { buildStadium } from './stadium.js?v=8e58e40'
import { K, ZONE, useZone, zoneScale, platoon, BASES, FIELDERS, PITCH, TYPES, makePitch, pitchPos, crossNow, inZone, locOf, aiPitch, MAGIC, magicOf, magicPitch, aiSwing, playerSwing, resolvePlay, newMatch, batterOf, countPitch, advance, nextBatter, starsOf, throwAt, qualityOf, botPitch, GAUGE, gaugeSweep, needleAt, gaugeResult, botSwing, botGaugeU, extend, fenceR } from './sim.js?v=8e58e40'
import { TEAMS, LEAGUES, MINE, rivalSide, mySide, myLineup, lineupOf } from './teams.js?v=8e58e40'
import { STATS, PMAX, DRILLS, DRILL_KEYS, TR, fresh, meanF, capOf, medalOf, gainOf, grow, costOf, matchCoins, nextDrill, levelOf, LV, SIDE_STATS, sidesOf, trainedPit, trainedLineup, winKOf, ringOf, eyeOf, kingsTrain, GEAR, GEAR_KEYS, GEAR_LV, gearCost, gearP, gearAdd,
  bullpenMitt, bullpenSweep, scoreMitt, LT, ltSweep, ltScore, ltNext, spinType, spinSweep, spinMitt, SPIN_GREEN, scoreSpin, tossPitch, scoreToss, bpPitch, bpScore, BP_FLAGS, TRACK_PIT, trackDot, scoreTrack } from './train.js?v=8e58e40'
import { TEXT, LANGS } from './text.js?v=8e58e40'
import { autoHalf, AUTO_SKILL } from './auto.js?v=8e58e40'
import { EV, evKind, evStart, evResult } from './events.js?v=8e58e40'
import { SEASON, newSeason, recordMine, table, regularDone, myPlace, finalOf, tierSide, tierCoins } from './season.js?v=8e58e40'
import { audio } from './sound.js?v=8e58e40'
import { drawGrip, drawThrow, drawBreak, SPIN, SEAM_AXIS } from './grip.js?v=8e58e40'
import { NOTES } from './notes.js?v=8e58e40'
import { GOALS, ST0, BOARDS, LOCAL_BOARD } from './goals.js?v=8e58e40'
import { PERKS, PERK_KEYS, batMod, pitMod, perksOwed, perkDeal, perkClean } from './perks.js?v=8e58e40'

const BUILD = '8e58e40'
const Q = new URLSearchParams(location.search), DEBUG = Q.has('debug'), TURBO = Math.max(1, +Q.get('turbo') || 1) // ?turbo=6: the check tool plays six times faster
// the kids' look: 'round' (live default) or 'voxel'; ?chars=voxel / ?chars=round overrides it (2026-11-29 the user is choosing)
const CHARS_DEFAULT = 'round', CHARS = Q.get('chars') === 'voxel' || Q.get('chars') === 'round' ? Q.get('chars') : CHARS_DEFAULT
const $ = (id) => document.getElementById(id)
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a)
const lerp = (a, b, t) => a + (b - a) * t, sat = (x) => Math.max(0, Math.min(1, x)), hex = (c) => '#' + c.toString(16).padStart(6, '0')

// ---------------------------------------------------------------- save + words
const SAVE_KEY = 'mochi-baseball-1'
// coins + train (P 0..50 per stat, train.js) + armRest + trDone (drills whose free first session is used) came with the training ground
const save = { stars: {}, gold: {}, music: 0.6, sfx: 0.8, lang: '', shake: true, vib: true, runs: 0, sel: 0, tutBat: 0, tutPitch: 0, type: 'fb', hand: 'R', coins: 0, train: fresh(), armRest: false, trDone: [], drills: 0, st: { ...ST0 }, goals: {} }
try { Object.assign(save, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')) } catch {}
// an older save (before the training ground) keeps its stars and settings and starts at the base stats with no coins
save.coins = Math.max(0, Math.floor(+save.coins || 0)); save.train = Object.fromEntries(STATS.map((s) => [s, Math.max(0, Math.min(PMAX, Math.round(+(save.train && save.train[s]) || 0)))]))
save.best = Object.fromEntries(DRILL_KEYS.map((k) => [k, Math.max(0, Math.floor(+(save.best && save.best[k]) || 0))])) // each drill's best score (older saves: none yet)
// 12-05 roles: '' = not picked yet (a new player gets the pick screen), 'pit' | 'bat' | 'both'. An older save played both: it stays 'both'.
// xp per player (train.js LV); the old one hexagon needs no moving: the pitcher's three stats and the batter's three never mixed
if (!['pit', 'bat', 'both'].includes(save.role)) save.role = (+save.runs || +save.drills) ? 'both' : ''
save.xp = { pit: Math.max(0, Math.floor(+(save.xp && save.xp.pit) || 0)), bat: Math.max(0, Math.floor(+(save.xp && save.xp.bat) || 0)) }; save.trTab = ['bat', 'shop'].includes(save.trTab) ? save.trTab : 'pit'
// 12-05 the shop: Lv 0..3 per item (train.js GEAR)
save.gear = Object.fromEntries(GEAR_KEYS.map((k) => [k, Math.max(0, Math.min(GEAR_LV.max, Math.floor(+(save.gear && save.gear[k]) || 0)))]))
save.armRest = !!save.armRest; save.trDone = Array.isArray(save.trDone) ? save.trDone.filter((k) => DRILLS[k]) : []; save.drills = +save.drills || 0
// goals (goals.js): counters and the goals whose coins were taken
// 12-13 map seasons (season.js TIER): save.tier = the season on the map now; Season 1 keeps save.stars / save.gold, Season n ≥ 2 its own in save.tiers[n]
save.tiers = save.tiers && typeof save.tiers === 'object' ? save.tiers : {}; for (const n in save.tiers) { const o = save.tiers[n]; if (!o || typeof o !== 'object') delete save.tiers[n]; else { o.stars = o.stars && typeof o.stars === 'object' ? o.stars : {}; o.gold = o.gold && typeof o.gold === 'object' ? o.gold : {} } }
save.perks = { pit: perkClean('pit', save.perks && save.perks.pit), bat: perkClean('bat', save.perks && save.perks.bat) }
save.st = Object.fromEntries(Object.keys(ST0).map((k) => [k, Math.max(0, Math.floor(+(save.st && save.st[k]) || 0))])); save.goals = save.goals && typeof save.goals === 'object' ? save.goals : {}
const writeSave = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)) } catch {} }
let lang = TEXT[Q.get('lang')] ? Q.get('lang') : TEXT[save.lang] ? save.lang : String(navigator.language || 'en').startsWith('ko') ? 'ko' : 'en'
const t = (key, vars) => { let s = TEXT[lang][key] ?? TEXT.en[key] ?? key; if (vars) for (const k in vars) s = s.replace('{' + k + '}', vars[k]); return s }
const teamName = (i) => t('tm_' + TEAMS[i].id)
const NO_TIER = { stars: {}, gold: {} }
const tierOf = (n = save.tier) => n === 1 ? { stars: save.stars, gold: save.gold } : save.tiers[n] || NO_TIER // read only (an unplayed season: empty)
const cs = () => tierOf().stars, cg = () => tierOf().gold
const clearedIn = (n) => TEAMS.filter((tm) => (tierOf(n).stars[tm.id] || 0) >= 1).length
const tierTop = () => { let n = 1; while (clearedIn(n) >= TEAMS.length) n++; return n } // the highest open season
save.tier = Math.max(1, Math.min(tierTop(), Math.floor(+save.tier || 1)))
const isOpen = (i) => i === 0 || (cs()[TEAMS[i - 1].id] || 0) >= 1 || Q.has('all')

// ---------------------------------------------------------------- portal (Playgama bridge)
const game = { state: 'load', time: 0, team: 0, phase: '', pt: 0, adHold: false, hitstop: 0, shake: 0, slow: 1, slowT: 0, auto: false, skill: 0.7, turbo: TURBO, skip: false, frameDt: 0, freeMore: true }
let last = performance.now()
const platform = {
  ready: false, audioOn: true, paused: false, adOpen: false, adPending: false,
  message(name) { try { if (this.ready) window.bridge?.platform?.sendMessage(name) } catch {} },
  track(name, data = {}) { if (this.ready) try { window.bridge.analytics?.send(name, { build_version: BUILD, ...data }) } catch {} },
  async init() {
    const bridge = window.bridge
    if (!bridge || window.__noBridge) return
    try {
      bridge.engine = 'javascript'
      await bridge.initialize()
      this.ready = true
      this.audioOn = bridge.platform.isAudioEnabled !== false
      const E = bridge.EVENT_NAME
      bridge.platform.on(E.AUDIO_STATE_CHANGED, (on) => { this.audioOn = on; applyVolume() })
      // a pause that comes with our own ad only holds the game (the ad closing ends it); any other pause opens the pause screen
      bridge.platform.on(E.PAUSE_STATE_CHANGED, (on) => { this.paused = on; applyVolume(); if (on && !this.adPending && !this.adOpen) pauseRun() })
      bridge.advertisement.on(E.INTERSTITIAL_STATE_CHANGED, (s) => this.onAd(s))
      bridge.advertisement.on(E.REWARDED_STATE_CHANGED, (s) => this.onReward(s))
      if (!Q.get('lang') && !save.lang) { const l = String(bridge.platform.language || '').slice(0, 2); if (TEXT[l]) lang = l }
    } catch (error) { console.warn('bridge', error) }
  },
  // the portal may pause the game when an ad opens and never send the resume: the ad closing (or failing) always ends that pause
  clearAd() { this.adOpen = false; this.adPending = false; this.paused = false; applyVolume(); last = performance.now() },
  onAd(state) {
    if (state === 'opened') { this.adOpen = true; applyVolume() }
    if (state === 'closed' || state === 'failed') { this.clearAd(); this.afterAd() }
  },
  rewardDone: null, rewarded: false,
  onReward(state) {
    if (state === 'opened') { this.adOpen = true; applyVolume() }
    if (state === 'rewarded') this.rewarded = true
    if (state === 'closed' || state === 'failed') {
      this.clearAd(); clearTimeout(this.rewWait)
      const done = this.rewardDone; this.rewardDone = null
      const end = () => { const ok = this.rewarded; this.rewarded = false; done?.(ok) }
      if (state === 'closed' && !this.rewarded && done) setTimeout(end, 500); else end()
    }
  },
  lastAd: 0, adNext: null, since: 0, // since = page time the visit started (performance.now() starts at 0)
  afterAd() { const next = this.adNext; this.adNext = null; clearTimeout(this.adWait); next?.() },
  // between matches only (the player pressed play after a result or from the map); never closer than 3 minutes, never in the
  // first 2 minutes of a visit, never before the second match
  interstitial(next) {
    if (!this.ready || Date.now() - this.lastAd < 180000 || performance.now() - this.since < 120000 || save.runs < 2) { next(); return }
    this.lastAd = Date.now(); next(); game.adHold = true; this.adPending = true
    this.adNext = () => { game.adHold = false }
    this.adWait = setTimeout(() => { if (!this.adOpen) { this.clearAd(); this.afterAd() } }, 2500) // no ad came: go on
    try { window.bridge.advertisement.showInterstitial() } catch { this.clearAd(); this.afterAd() }
  },
  rewardedAd(done) {
    if (!this.ready || this.rewardDone) { done(false); return }
    this.rewardDone = done; this.rewarded = false; this.lastAd = Date.now(); this.adPending = true
    this.rewWait = setTimeout(() => { if (!this.adOpen && this.rewardDone) { const d = this.rewardDone; this.rewardDone = null; this.clearAd(); d(false) } }, 4000) // no ad came
    try { window.bridge.advertisement.showRewarded() } catch { clearTimeout(this.rewWait); this.rewardDone = null; this.clearAd(); done(false) }
  },
}
function applyVolume() {
  audio.vol.music = save.music; audio.vol.sfx = save.sfx
  audio.vol.live = platform.audioOn && !platform.adOpen && !platform.paused && !document.hidden && !Q.has('mute')
  audio.quiet = game.state === 'run'
  audio.apply()
}
document.addEventListener('visibilitychange', () => { applyVolume(); if (document.hidden) pauseRun(); last = performance.now() })
const buzz = (ms) => { if (save.vib) try { navigator.vibrate?.(ms) } catch {} }

// ---------------------------------------------------------------- renderer, park, kids
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, 0.2, 900)
let portrait = true
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; portrait = w / h < 0.9; camera.updateProjectionMatrix() }
addEventListener('resize', resize); resize()
const stadium = buildStadium(scene)

const kids = [] // every kid in the scene; each has a job the pose loop reads
function addKid(M, role) { const k = (CHARS === 'voxel' ? makeVoxelKid : makeKid)(M, role); k.job = 'idle'; k.root.visible = false; scene.add(k.root); kids.push(k); return k }
function makeSet(look, side) {
  const M = teamMats(look), set = { M, field: {}, run: [], side }
  Object.keys(FIELDERS).forEach((key, i) => { const k = set.field[key] = addKid(M, key === 'C' ? 'catcher' : 'field'); k.key = key; setVariant(k, side.lineup[i].v, side.lineup[i].no) })
  set.bat = addKid(M, 'bat'); for (let i = 0; i < 4; i++) set.run.push(addKid(M, 'run'))
  set.all = [...Object.values(set.field), set.bat, ...set.run]
  return set
}
function dropSet(set) { for (const k of set.all) { scene.remove(k.root); kids.splice(kids.indexOf(k), 1); k.num?.material.dispose() } for (const n of ['cap', 'jersey', 'trim', 'pants']) set.M[n].dispose() }
const me = mySide(), mySet = makeSet(MINE.look, me)
const wearMine = () => { for (const k of mySet.all) wearGear(k, save.gear) }; wearMine()
// what my players play with: training + the shop's items (train.js gearP). The Kings follow training only (kingsTrain)
const playP = () => gearP(save.train, save.gear)
// the trained stats in a match (train.js): my pitcher (speed, control, break, a wider gold) and my nine's power, set before every match and drill
const myBase = myLineup(); let myPit = trainedPit(MINE.pit, playP())
// tired = a pitching drill came right before this match with no rest day between (train.js TR.tired)
function applyTraining(tired = false) { const P = playP(); myPit = trainedPit(MINE.pit, P, tired); trainedLineup(myBase, P).forEach((b, i) => { me.lineup[i].pow = b.pow }) }
const trCap = () => capOf(save.stars, TEAMS, Q.has('all'))
let rv = null, rvSet = null, M = null, defSet = null, offSet = null
const ump = addKid(teamMats(UMP_LOOK), 'ump'); ump.root.position.set(1.0, 0, 1.9); ump.root.rotation.y = Math.PI; ump.job = 'ump'; ump.call = 0

const ballG = makeBall(); ballG.visible = false; scene.add(ballG)
const ballShadow = new THREE.Mesh(DISC, SHADOW_MAT); ballShadow.visible = false; scene.add(ballShadow)
const ball = new THREE.Vector3()

// the strike zone: a frame both sides see, heat cells for the player's pitching, the timing ring, the aim reticle
const zone = new THREE.Group(); scene.add(zone)
const zMat = (color, opacity) => basic(color, { transparent: true, opacity, depthTest: false, depthWrite: false, side: THREE.DoubleSide, fog: false })
{ const m = zMat(0xffffff, 0.85), w = K.ZW, h = K.ZH, th = 0.022
  for (const [x, y, sx, sy] of [[0, h / 2, w + th, th], [0, -h / 2, w + th, th], [-w / 2, 0, th, h], [w / 2, 0, th, h]]) { const b = new THREE.Mesh(BOX, m); b.scale.set(sx, sy, 0.004); b.position.set(x, K.ZY + y, 0); b.renderOrder = 5; zone.add(b) } }
const heat = []
for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.PlaneGeometry(K.ZW / 3 - 0.012, K.ZH / 3 - 0.012), zMat(0xffffff, 0.1)); c.position.set(-K.ZW / 2 + K.ZW / 3 * (i % 3 + 0.5), K.ZY + K.ZH / 2 - K.ZH / 3 * (Math.floor(i / 3) + 0.5), 0); c.renderOrder = 4; zone.add(c); heat.push(c) }
const RINGG = new THREE.RingGeometry(0.86, 1, 40)
const ring = new THREE.Mesh(RINGG, zMat(0xffe14a, 0.95)); ring.renderOrder = 7; ring.visible = false; scene.add(ring)
const reticle = new THREE.Group(); reticle.visible = false; scene.add(reticle)
const retIn = new THREE.Mesh(RINGG, zMat(0xffffff, 0.95)); retIn.scale.setScalar(0.085); retIn.renderOrder = 7
const retDot = new THREE.Mesh(new THREE.CircleGeometry(0.02, 16), zMat(0xff4a6a, 1)); retDot.renderOrder = 8
const retOut = new THREE.Mesh(RINGG, zMat(0xffe14a, 0.9)); retOut.renderOrder = 7
reticle.add(retIn, retDot, retOut)
const landMark = new THREE.Group(); landMark.visible = false; scene.add(landMark) // where my pitch really goes
const landRing = new THREE.Mesh(RINGG, zMat(0xffd84a, 1)); landRing.scale.setScalar(0.06); landRing.renderOrder = 8; landMark.add(landRing, new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), zMat(0xffffff, 0.9)))
const impact = new THREE.Mesh(RINGG, zMat(0xffffff, 0)); impact.renderOrder = 9; scene.add(impact); let impactT = 9

// sparks: one pool for dust, bat sparks, the ball's tail, confetti and fireworks
const PN = 520, pMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), basic(0xffffff, { fog: false }), PN), parts = [], pd = new THREE.Object3D(), pc = new THREE.Color()
for (let i = 0; i < PN; i++) { parts.push({ life: 0 }); pd.scale.setScalar(0); pd.updateMatrix(); pMesh.setMatrixAt(i, pd.matrix); pMesh.setColorAt(i, pc.set(0xffffff)) }
pMesh.frustumCulled = false; scene.add(pMesh); let pNext = 0
function spark(x, y, z, vx, vy, vz, life, size, color, grav = 9, drag = 0) { const i = pNext; pNext = (pNext + 1) % PN; Object.assign(parts[i], { x, y, z, vx, vy, vz, life, max: life, size, grav, drag }); pMesh.setColorAt(i, pc.set(color)); pMesh.instanceColor.needsUpdate = true }
function burst(x, y, z, n, colors, speed, up, size, life, grav = 9) { for (let i = 0; i < n; i++) { const a = rnd(6.283), e = rnd(-0.4, 1.2), s = speed * rnd(0.4, 1); spark(x, y, z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + up, Math.sin(a) * Math.cos(e) * s, life * rnd(0.6, 1), size * rnd(0.6, 1.2), colors[i % colors.length], grav) } }
function stepParts(dt) {
  for (let i = 0; i < PN; i++) {
    const p = parts[i]; if (p.life <= 0) continue
    p.life -= dt; p.vy -= p.grav * dt; if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; p.vz *= k }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt
    pd.position.set(p.x, Math.max(0.02, p.y), p.z); pd.scale.setScalar(p.life > 0 ? p.size * Math.min(1, p.life / p.max * 2) : 0); pd.rotation.set(p.life * 5, p.life * 7, 0); pd.updateMatrix(); pMesh.setMatrixAt(i, pd.matrix)
  }
  pMesh.instanceMatrix.needsUpdate = true
}
const FW = [[0xff5b6e, 0xffd23a], [0x6be0ff, 0xffffff], [0xffd23a, 0xff9a2a], [0xb48cff, 0xff8fd0], [0x7dff8a, 0xffffff]]
function firework(x, y, z) { const c = FW[Math.floor(rnd(FW.length))]; for (let i = 0; i < 46; i++) { const a = rnd(6.283), e = Math.asin(rnd(-1, 1)), s = rnd(9, 13); spark(x, y, z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s, Math.sin(a) * Math.cos(e) * s, rnd(0.8, 1.3), rnd(0.28, 0.5), c[i % 2], 4, 1.6) } audio.play('boom', 0.7) }
const timers = [] // things that happen later on the game clock (so a pause holds them too)
const later = (delay, fn) => timers.push({ at: game.time + delay, fn })
function fireworks(n, at) { for (let i = 0; i < n; i++) later(0.05 + i * 0.26, () => { const a = rnd(-0.6, 0.6); if (i % 2 === 0) audio.play('whistle', 0.6); if (at) firework(at.x + rnd(-9, 9), at.y + rnd(2, 9), at.z - rnd(1, 7)); else firework(Math.sin(a) * 52, rnd(20, 30), -Math.cos(a) * 52) }) }
function confetti(x, y, z, n = 40) { burst(x, y, z, n, [0xff5b6e, 0xffd23a, 0x6be0ff, 0x7dff8a, 0xffffff, 0xb48cff], 4, 3, 0.07, 1.6, 5) }

// ---------------------------------------------------------------- camera
const cam = { mode: 'bat', pos: new THREE.Vector3(0.3, 1.8, 5.4), look: new THREE.Vector3(0, 1, -6), fov: 58, n: 1, tp: new THREE.Vector3(), tl: new THREE.Vector3(), tf: 58, snap: true, rate: 5, focus: new THREE.Vector3() }
function camMode(mode, snap = true) { cam.mode = mode; cam.snap = snap }
function stepCamera(dt) {
  const P = portrait
  switch (cam.mode) {
    // portrait looks a little up in 'bat' and 'cele' (the park's scoreboard stays below the score boxes); 'cele' never backs up past the backstop
    case 'bat': cam.tp.set(0.14, 1.95, 5.4); cam.tl.set(0.1, P ? 1.9 : 1.0, -6); cam.tf = P ? 58 : 34; cam.rate = 6; break
    // pov leans to the batter's side: a narrow phone screen shows only about 1.3 m each side of the plate, so a lefty (in the other box) was cut off at the edge with his swing
    case 'pov': { const sx = offSet && offSet.bat.root.visible && offSet.bat.root.position.x > 0 ? 0.3 : -0.3; cam.tp.set(sx, 1.55, -5.6); cam.tl.set(sx, 0.95, 0.5) } cam.tf = P ? 52 : 33; cam.rate = 6; break
    case 'mound': cam.tp.set(1.9, 1.3, -4.6); cam.tl.set(0, P ? 1.25 : 0.8, -9.2); cam.tf = P ? 50 : 44; cam.rate = 6; break // my pitcher throws: seen from the front, face and all
    // 12-05 the show: close on the fielder (from the home side, a little to his right) or on the plate for a slide
    case 'show': { const w = cam.who.root.position, d = Math.hypot(w.x, w.z) || 1, ux = w.x / d, uz = w.z / d; cam.tp.set(w.x - ux * 7.8 + uz * 0.6, 2.2, w.z - uz * 7.8 - ux * 0.6); cam.tl.set(w.x + ux * 0.6, 0.35, w.z + uz * 0.6); cam.tf = P ? 50 : 34; cam.rate = 5; break }
    // 12-18 the foul-ball fan: from the field, a little below and to the side, his reach in the middle of the picture
    case 'fan': { const w = cam.who.position, d = Math.hypot(w.x, w.z) || 1, ux = w.x / d, uz = w.z / d; cam.tp.set(w.x - ux * 7 + uz * 1.2, w.y + 1.0, w.z - uz * 7 - ux * 1.2); cam.tl.set(w.x, w.y + (P ? 1.9 : 1.6), w.z); cam.tf = P ? 56 : 40; cam.rate = 7; break }
    case 'slide': { cam.tp.set(2.6, 1.5, 3.4); cam.tl.set(0, 0.35, -0.2); cam.tf = P ? 52 : 36; cam.rate = 6; break }
    case 'play': { const d = Math.hypot(ball.x, ball.z); cam.tp.set(ball.x * 0.55, 3.6 + ball.y * 0.5 + d * 0.13, ball.z * 0.55 + 8.5); cam.tl.set(ball.x, Math.max(0.6, ball.y), ball.z); cam.tf = P ? 62 : 40; cam.rate = 4.5; break }
    case 'cele': { const d = P ? 3.2 + cam.n * 0.85 : 4.6; cam.tp.set(cam.focus.x + d * 0.5, 1.3, cam.focus.z + d * 0.9) } cam.tl.set(cam.focus.x, P ? 2.0 : 1.5, cam.focus.z); cam.tf = P ? 50 + cam.n * 3.5 : 34; cam.rate = 5; break
    // long toss: behind the thrower at home plate looking out to the partner; in flight the camera chases the ball out (rising a little), then stays on the partner
    case 'lt': { const z = drill ? -drill.ltD / TR.DIST : -8; cam.tp.set(0.9, 1.75 + drill.ltD * 0.008, 3.4); cam.tl.set(0, 0.9, Math.min(-6, z * 0.7)); cam.tf = P ? 56 : 36; cam.rate = 6; break }
    case 'ltFly': { const f = cam.focus, w = drill && drill.walk ? 1.8 : 1; cam.tp.set(f.x + 2.2 * w, 1.5 * w + f.y * 0.75, f.z + 5.2 * w); cam.tl.set(f.x, 0.5 + f.y * 0.7, f.z - 2.2); cam.tf = P ? 58 : 38; cam.rate = 7; break }
    case 'hub': cam.tp.set(cam.focus.x + 1.1, 1.05, cam.focus.z + 3.7); cam.tl.set(cam.focus.x, 0.72, cam.focus.z); cam.tf = cam.hubFov || 40; cam.rate = 5; break
    case 'intro': { const k = sat(game.pt / 2.2), e = k * k * (3 - 2 * k); cam.tp.set(lerp(-5, 0.14, e), lerp(7.5, 1.95, e), lerp(6.5, 5.4, e)); cam.tl.set(0, 1.05, lerp(-14, -6, e)); cam.tf = P ? 60 : 38; cam.rate = 30; break }
  }
  if (cam.snap) { cam.pos.copy(cam.tp); cam.look.copy(cam.tl); cam.fov = cam.tf; cam.snap = false }
  else { const k = 1 - Math.exp(-cam.rate * dt); cam.pos.lerp(cam.tp, k); cam.look.lerp(cam.tl, 1 - Math.exp(-cam.rate * 1.6 * dt)); cam.fov = lerp(cam.fov, cam.tf, k) }
  const s = save.shake ? game.shake : 0
  camera.position.set(cam.pos.x + rnd(-s, s), cam.pos.y + rnd(-s, s), cam.pos.z + rnd(-s, s) * 0.5); camera.lookAt(cam.look)
  if (Math.abs(camera.fov - cam.fov) > 0.01) { camera.fov = cam.fov; camera.updateProjectionMatrix() }
}

// ---------------------------------------------------------------- HUD helpers
// the stadium scoreboard hides while it would sit behind a HUD box (letters on letters)
const sbV = new THREE.Vector3(); let hudRects = [], hudAt = -1e9
function boardClear(pad) {
  const now = performance.now(), W = innerWidth, H = innerHeight
  if (now - hudAt > 250) { hudAt = now; hudRects = [...document.querySelectorAll('#hud .top > *, #hud .count > *, #legend')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0) }
  camera.updateMatrixWorld(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9
  for (let i = 0; i < 4; i++) {
    sbV.set(i & 1 ? 9.8 : -9.8, i & 2 ? 4.2 : -4.2, 0.6); stadium.sb.localToWorld(sbV)
    if (sbV.clone().applyMatrix4(camera.matrixWorldInverse).z > -0.1) return true
    sbV.project(camera); const x = (sbV.x + 1) / 2 * W, y = (1 - sbV.y) / 2 * H
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y)
  }
  for (const r of hudRects) if (x0 < r.right + pad && x1 > r.left - pad && y0 < r.bottom + pad && y1 > r.top - pad) return false
  return true
}
function banner(text, cls = '', sub = '', dur = 0.9) { const b = $('banner'); $('bannerText').textContent = text; $('bannerSub').textContent = sub; b.className = ''; void b.offsetWidth; b.style.setProperty('--dur', dur + 's'); b.className = 'show ' + cls }
function card(title, sub, off, auto) { const c = $('card'); $('cardTitle').textContent = title; $('cardSub').textContent = sub; c.className = (off ? 'off' : '') + (auto ? ' auto' : ''); if (auto) { $('cardLine').textContent = auto.line; $('cardKey').textContent = auto.key; $('cardTap').textContent = t('autoTap') } void c.offsetWidth }
const hideCard = () => $('card').classList.add('hide')
let toastT = 0
function toast(s, top = false) { const e = $('toast'); e.textContent = s; e.classList.toggle('top', top); e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1600) }
function flash() { const f = $('flash'); f.className = ''; void f.offsetWidth; f.className = 'on' }
let speedT = 0
function speedTag(p) { const e = $('speed'); e.textContent = `${p.kmh} ${t('kmh')} · ${t(p.mg ? 'mg_' + p.mg : p.type)}` + (p.slip ? ` · ${t('slip')}` : ''); e.classList.add('on'); clearTimeout(speedT); speedT = setTimeout(() => e.classList.remove('on'), 1500) }
function hint(key) { $('hint').classList.toggle('hide', !key); if (key) $('hintText').textContent = t(key) }
function updateHud(bump) {
  $('scA').textContent = M.score[0]; $('scB').textContent = M.score[1]
  if (bump !== undefined) { const e = $(bump ? 'scB' : 'scA'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') }
  $('innNo').textContent = M.inning; $('innArrow').className = M.half ? 'bot' : ''
  const dots = $('bso').querySelectorAll('i')
  dots.forEach((d, i) => { d.className = i < 3 ? (i < M.balls ? 'b' : '') : i < 5 ? (i - 3 < M.strikes ? 's' : '') : (i - 5 < M.outs ? 'o' : '') })
  for (let i = 0; i < 3; i++) $('b' + (i + 1)).className = M.bases[i] ? 'on' : ''
  stadium.board(M, [rv.abbr, MINE.abbr], [hex(rv.look.cap), hex(MINE.look.cap)])
}
function setupHud() {
  $('tmA').textContent = rv.abbr; $('tmA').dataset.l = rv.pit.hand === 'L' ? t('lefty') : ''; $('tmA').style.background = hex(rv.look.cap); $('tmB').textContent = MINE.abbr; $('tmB').style.background = hex(MINE.look.cap)
  $('hotT').textContent = t('hot'); $('coldT').textContent = t('cold')
  $('pitches').innerHTML = TYPES.map((ty) => `<button class="${ty}" data-type="${ty}"><i></i>${t(ty)}</button>`).join('')
  selectType(save.type)
}
function selectType(ty) {
  const was = aim.type; aim.type = ty; save.type = ty; let c = ''
  $('pitches').querySelectorAll('button').forEach((b) => { b.classList.toggle('sel', b.dataset.type === ty); if (b.dataset.type === ty) c = getComputedStyle(b).getPropertyValue('--c') })
  showGrip(ty, c, was !== ty)
}
// the grip card: how a right-handed pitcher holds the chosen pitch, drawn on a canvas (grip.js)
function showGrip(ty, c, pop) {
  const cv = $('gripCv'), px = Math.round(92 * Math.min(3, devicePixelRatio || 1))
  if (cv.width !== px) { cv.width = px; cv.height = px }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px)
  if (save.hand === 'L') g.setTransform(-1, 0, 0, 1, px, 0) // a lefty's hand is the mirror picture
  drawGrip(g, ty, px); g.setTransform(1, 0, 0, 1, 0, 0)
  $('gripName').textContent = t(ty); $('gripTip').textContent = t('gt_' + ty); if (c) $('grip').style.setProperty('--c', c)
  // where it breaks (the sim's own bx / by, mirrored for a lefty like the hand), and how it plays against the batter at the plate
  const L = save.hand === 'L', bv = $('gripBr'), bp = Math.round(30 * Math.min(3, devicePixelRatio || 1))
  if (bv.width !== bp) { bv.width = bp; bv.height = bp }
  const bg = bv.getContext('2d'); bg.setTransform(1, 0, 0, 1, 0, 0); bg.clearRect(0, 0, bp, bp); if (L) bg.setTransform(-1, 0, 0, 1, bp, 0)
  drawBreak(bg, ty, bp); bg.setTransform(1, 0, 0, 1, 0, 0)
  $('gripBrk').textContent = t('br_' + ty, { g: t(L ? 'sideR' : 'sideL'), a: t(L ? 'sideL' : 'sideR') })
  const b = M && M.half === 0 ? batterOf(M) : null, vs = $('gripVs'), zt = $('gripZone')
  vs.classList.toggle('hide', !b); zt.classList.add('hide')
  if (b) {
    const v = platoon(ty, L ? 'L' : 'R', b.hand), z = zoneScale(b)
    vs.textContent = t(b.hand === 'L' ? 'vsL' : 'vsR') + (v > 0.035 ? ' ◎' : v < 0 ? ' △' : ''); vs.className = 'vs' + (v > 0.035 ? ' good' : v < 0 ? ' bad' : '')
    const zk = b.crouch ? 'zCrouch' : z < 0.94 ? 'zSmall' : z > 1.06 ? 'zTall' : ''
    if (zk) { zt.textContent = t(zk); zt.classList.remove('hide') }
  }
  if (pop || !gripRun.on) gripRun.t0 = performance.now(); gripGo()
  if (pop) { const el = $('grip'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop') }
}

// next to it the grip-then-throw loop (grip.js drawThrow): runs only while the card shows, about 30 frames a second
const gripRun = { on: 0, t0: 0, last: 0 }
function gripGo() { if (!gripRun.on && aim.type && !$('grip').classList.contains('hide')) gripRun.on = requestAnimationFrame(gripLoop) }
function gripLoop(now) {
  if ($('grip').classList.contains('hide') || document.hidden || !aim.type) { gripRun.on = 0; return }
  gripRun.on = requestAnimationFrame(gripLoop); if (now - gripRun.last < 30) return; gripRun.last = now
  const cv = $('gripMv'), px = Math.round(92 * Math.min(3, devicePixelRatio || 1)); if (cv.width !== px) { cv.width = px; cv.height = px }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, px, px); if (save.hand === 'L') g.setTransform(-1, 0, 0, 1, px, 0)
  drawThrow(g, aim.type, px, (now - gripRun.t0) / 1000); g.setTransform(1, 0, 0, 1, 0, 0)
}

// ---------------------------------------------------------------- a match
const aim = { on: false, x: 0, y: K.ZY, t: 0, type: 'fb', last: '', rep: 0 }
let fl = null, pl = null, runners = [], foul = null
const PITCH_UI = { up: 1, aim: 1, flight: 1, call: 1 }
function setPhase(p) {
  game.phase = p; game.pt = 0; game.skip = false
  if (p === 'up') game.evHold = evCheck() // an event at-bat: a short pause with the band before the pitch
  if (p !== 'flight') $('tapFinger').classList.remove('on')
  const mine = !!M && M.half === 0 && !!PITCH_UI[p], dr = !!drill // the pitch buttons and the hot/cold key only while the player is on the mound (not in a drill)
  $('pitches').classList.toggle('hide', !mine || dr); $('gauge').classList.toggle('hide', p !== 'gauge' && p !== 'mywind'); $('legend').classList.toggle('hide', !mine || dr); $('grip').classList.toggle('hide', !mine || (p !== 'up' && p !== 'aim') || (dr && drill.key !== 'spin') || game.time < (game.evGripT || 0)); $('who').classList.toggle('hide', p === 'intro' || p === 'end' || p === 'auto' || dr)
  gripGo()
}
const faceTo = (k, x, z) => { const dx = x - k.root.position.x, dz = z - k.root.position.z; if (dx * dx + dz * dz > 0.0004) k.root.rotation.y = Math.atan2(dx, dz) }

function startRun(idx = save.sel, fin = false) {
  idx = Math.max(0, Math.min(TEAMS.length - 1, idx | 0)); game.team = idx; game.final = fin
  if (rvSet) dropSet(rvSet)
  // the Kings train with me; my eye shows a late ring earlier, my contact widens the timing windows
  rv = tierSide(kingsTrain(rivalSide(idx), save.train), save.tier); rv.ring = ringOf(rv.ring, playP()); rv.win *= winKOf(playP()); applyTraining(save.armRest); drill = null; $('hud').classList.remove('drill')
  rv.win *= SEASON.hard(seasonOf(rv.lg).n) // a later season is a little harder
  rvSet = makeSet(rv.look, rv); M = newMatch(rv, me, fin ? SEASON.FINAL_INN : undefined)
  // 12-05 roles: the half the player did not pick plays itself (auto.js), as a fair stand-in a little under a good player
  game.role = save.role || 'both'; game.ao = [{ skill: AUTO_SKILL, pit: myPit }, { skill: AUTO_SKILL, eye: eyeOf(playP()), winK: 1 }] // rv.win already has my contact in it
  stadium.setTheme(rv.theme, rv.look)
  // 12-18 a rain game (RAIN): never the first match ever nor a final; the Raindrops' park always rains. ?rain=1 / ?rain=0 force it (pictures)
  const rq = Q.get('rain'), wet = !fin && (rq === '1' || (rq !== '0' && save.runs > 0 && (rv.theme === 'rain' || Math.random() < RAIN.p)))
  game.rain = { on: wet, heavy: false, news: false, slips: 0, log: [], force: null }
  if (wet) { if (rv.theme !== 'night' && rv.theme !== 'rain') stadium.setTheme('rain', rv.look); stadium.setRain(1) }
  hideAll(); $('hud').classList.remove('hide'); setupHud(); updateHud(); hint('')
  game.state = 'run'; game.freeMore = true; game.cyc = new Set(); game.x2 = false; game.np = [0, 0]; game.no = [0, 0]; game.gs = { perfect: 0, good: 0, miss: 0 }; game.ev = { done: new Set(), on: null }; game.lol = { n: 0, b: 0, at: -99, last: '', log: [] }; game.fan = { n: 0, at: -99, log: [], force: null }; fanHide(); game.mgr = { close: 0, out: false, pend: 0, on: 0, force: null }; moodShow(); game.mg = { kind: magicOf(rv.id), n: 0, hr: 0, force: false }; game.evCoins = 0; game.evHold = 0; game.prevOuts = 0; game.t0 = game.time; aim.last = ''; aim.rep = 0; timers.length = 0; fl = pl = foul = null
  setSides(); camMode('intro'); setPhase('intro')
  card(`${MINE.abbr}  ${t('vs')}  ${rv.abbr}`, teamName(idx) + (save.tier > 1 ? '  ·  ' + t('season', { n: save.tier }) : '') + (myPit.tired ? '  ·  ' + t('tired') : '') + (game.rain.on ? '  ·  ' + t('rainOn') : '')); audio.play('intro'); stadium.cheer = 0.6
  audio.unlock(); applyVolume(); last = performance.now()
  platform.message('gameplay_started'); platform.track('match_start', { team: rv.id, runs: save.runs }); window.kvCount?.('play')
}
// who fields, who bats; everyone to their spot
function setSides() {
  defSet = M.half === 0 ? mySet : rvSet; offSet = M.half === 0 ? rvSet : mySet
  for (const k of offSet.all) k.root.visible = false
  for (const k of defSet.all) k.root.visible = false
  resetField()
  const mine = M.half === 0
  ump.root.visible = mine
  for (const h of heat) h.visible = mine
}
const handNow = () => (M && M.half === 1 ? rv.pit.hand : save.hand) === 'L' ? 'L' : 'R'
function resetField() {
  for (const key in FIELDERS) { const k = defSet.field[key], [x, z] = FIELDERS[key]; k.root.position.set(x, 0, z); k.root.rotation.y = Math.atan2(-x, -z); k.root.visible = true; k.job = key === 'C' ? 'crouch' : key === 'P' ? 'pitch' : 'ready'; k.w = -1; k.mx = k.my = k.pop = 0; setMood(k, 'idle') }
  // from the mound camera the pitcher would fill the screen: he is behind the lens, so he stays hidden while the player pitches
  defSet.field.P.root.visible = M.half === 1; defSet.field.C.root.visible = M.half === 0 // and the catcher would hide the ball from the batter's camera
  // a lefty pitcher is the mirror image of a righty, standing on the other side of the rubber
  const P = defSet.field.P, L = handNow() === 'L'; P.root.scale.x = L ? -1 : 1; P.root.position.x = L ? 0.14 : -0.14
}
const autoNow = () => !drill && M && ((game.role === 'pit' && M.half === 1) || (game.role === 'bat' && M.half === 0))
function beginHalf() {
  setSides(); hideCard(); hint('')
  const g = game.mgr; if (g) { g.on = 0; if (g.pend && M.half === 1) { g.on = g.pend; g.pend = 0 } const mo = moodNow(); game.ao[1].winK = mo ? mo.win : 1; game.ao[1].pow = mo ? mo.pow : 0; moodShow() }
  if (rainCheck()) return
  if (autoNow()) return autoRun()
  const mine = M.half === 0, ex = M.inning > M.reg
  card(t(mine ? 'defTitle' : 'offTitle', { n: M.inning }), (ex ? t('extra') : t(mine ? 'defSub' : 'offSub')) + (game.mgr && game.mgr.on && !mine ? '  ·  ' + t(game.mgr.on > 0 ? 'moodUp' : 'moodDown') : '') + (game.rain && game.rain.news ? '  ·  ' + t('rainHeavy') : ''), !mine); if (game.rain) game.rain.news = false
  camMode(mine ? 'pov' : 'bat'); audio.play(mine ? 'intro' : 'charge'); if (!mine) stadium.cheer = 0.7
  updateHud(); batterIn(); setPhase('half')
}
// the half the player did not pick: played at once with no pictures, then one card (the result in a line, the play worth a line) for a few seconds.
// A home run or runs bring the cheer and a banner; a tap skips. Our runs and their runs land on the scoreboard at once.
function autoRun() {
  const mine = M.half === 0, r = autoHalf(M, game.ao[M.half]), k = r.key
  for (const s of [mySet, rvSet]) for (const kid of s.all) kid.root.visible = false
  ump.root.visible = false; for (const h of heat) h.visible = false; ring.visible = reticle.visible = landMark.visible = ballG.visible = ballShadow.visible = false
  const line = t('autoLine', { h: r.hits, r: r.runs })
  const key = k ? t('ak_' + k.what, { n: k.n }) : r.runs ? '' : t('ak_none')
  card(t(mine ? 'defTitle' : 'offTitle', { n: r.inning }), t(mine ? 'autoDef' : 'autoOff'), !mine, { line, key })
  camMode('intro'); updateHud(); game.autoRes = r; setPhase('auto')
  // ours scored: the crowd goes up; theirs scored: a groan
  if (!mine && r.runs) { stadium.cheer = 1.1; audio.play(k && k.what === 'hr' ? 'roar' : 'cheer', 0.8); if (k && k.what === 'hr') fireworks(3) }
  else if (mine && r.runs) audio.play('lose', 0.4)
  else audio.play(mine ? 'intro' : 'charge')
  game.autoDur = r.runs ? 3.2 : 2.2
}
function batterIn() {
  const b = batterOf(M), k = offSet.bat
  setVariant(k, b.v, b.no); k.root.visible = true; k.job = 'bat'; k.sw = -1; setMood(k, 'focus'); if (k.bat) k.bat.visible = true // (the training ground shows him without it)
  // a lefty is the mirror picture in the other box; taller kids are a little bigger, a crouch sits lower
  const lefty = b.hand === 'L', sz = (b.cm || 135) / 135
  k.root.position.set(lefty ? 1.12 : -1.12, 0, 0.05); k.root.rotation.y = lefty ? -Math.PI / 2 : Math.PI / 2; k.root.scale.set(lefty ? -sz : sz, sz * (b.crouch ? 0.9 : 1), sz)
  // the umpire works the slot: behind the catcher, between him and the batter (the inside corner), so from the mound he peeks over the catcher's shoulder on the batter's side
  ump.root.position.set(lefty ? 0.5 : -0.5, 0, 2.3); ump.root.rotation.y = Math.PI + (lefty ? -0.15 : 0.15)
  // his strike zone (official rule, sim.js useZone): the frame and the hot / cold cells follow it
  useZone(b); { const s = ZONE.h / K.ZH; zone.scale.y = s; zone.position.y = ZONE.y - K.ZY * s }
  runners = []; for (const r of offSet.run) r.root.visible = false
  M.bases.forEach((rb, i) => { if (rb) addRunner(rb, i + 1) })
  resetField(); ballG.visible = false; ballShadow.visible = false; ring.visible = false; reticle.visible = false; landMark.visible = false
  if (M.half === 0) b.heat.forEach((h, i) => { heat[i].material.color.set(h > 0 ? 0xff4a3a : h < 0 ? 0x3a9bff : 0xffffff); heat[i].material.opacity = h ? 0.6 : 0.08 })
  $('who').textContent = t('batter', { n: b.i + 1 }) + (b.hand === 'L' ? ' · ' + t('vsL') : '') + ' · ' + (b.cm || 135) + 'cm'
  if (M.half === 1 && !drill) $('who').insertAdjacentHTML('beforeend', `<small class="wp">${t('ss_pow')} ${50 + playP().pow}</small>`)
  if (M.half === 0 && aim.type) showGrip(aim.type)
  ump.call = 0; aim.on = false
}
function batterUp() { hideCard(); batterIn(); updateHud(); camMode(M.half === 0 ? 'pov' : 'bat', false); setPhase('up') }
function addRunner(b, s) { const kid = offSet.run[runners.length]; if (!kid) return null; setVariant(kid, b.v, b.no); kid.root.visible = true; kid.job = 'idle'; setMood(kid, 'idle'); const r = { kid, b, s, to: s, out: false, wait: 0, scored: false }; runners.push(r); placeRunner(r); return r }
function placeRunner(r) {
  const s = Math.min(r.s, 3.9999), i = Math.floor(s), f = s - i, a = BASES[i], b = BASES[i + 1]
  r.kid.root.position.set(lerp(a[0], b[0], f), 0, lerp(a[1], b[1], f))
  if (r.s < r.to) { r.kid.root.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]); if (r.kid.job !== 'slide') r.kid.job = 'run' } else if (r.kid.job === 'run') { r.kid.job = 'idle'; r.kid.root.rotation.y = Math.atan2(-r.kid.root.position.x, -r.kid.root.position.z) }
}
function stepRunners(dt, boost = 1) {
  for (const r of runners) {
    if (r.scored || (!r.kid.root.visible && !r.hidden)) continue
    if (r.wait > 0) { r.wait -= dt; continue }
    if (r.hidden) { r.hidden = false; r.kid.root.visible = true; offSet.bat.root.visible = false }
    if (r.s < r.to) {
      r.s = Math.min(r.to, r.s + K.RUN * r.b.spd / K.BASE * dt * boost); placeRunner(r)
      if (r.to >= 4 && r.s > 3.62 && pl && pl.play.kind !== 'hr') { if (r.kid.job !== 'slide') { r.kid.job = 'slide'; r.kid.w = 0; if (!pl.slid) { pl.slid = true; camMode('slide', false); game.slow = 0.4; game.slowT = 0.5 } burst(0, 0.1, -0.6, 8, [0xe6c79a, 0xd9b483], 2.5, 0.8, 0.06, 0.5) } r.kid.w = Math.min(1, r.kid.w + dt / 0.35) }
      if (r.s >= 4) { r.scored = true; r.kid.root.visible = false; const p = r.kid.root.position; burst(p.x, 0.8, p.z, 14, [0xffd23a, 0xffffff], 3, 2, 0.07, 0.6); audio.play('score') }
    }
  }
}
// the moves the rules decided: send every runner on his way
function applyMoves(moves) {
  for (const mv of moves) {
    let r = runners.find((x) => x.b === mv.r && !x.scored)
    if (!r && mv.from === 0) { r = addRunner(mv.r, 0); if (r) { r.wait = K.LEAD; r.kid.root.visible = false; r.hidden = true } }
    if (!r) continue
    r.out = mv.to === -1; r.to = r.out ? mv.from + 1 : mv.to
  }
}

// ---- the player pitches
const AIM_LIFT = 64
function aimAt(clientX, clientY, touch) {
  if (touch) clientY -= AIM_LIFT // the marker sits above the finger, so the finger never hides where it aims
  const v = new THREE.Vector3(clientX / innerWidth * 2 - 1, -(clientY / innerHeight) * 2 + 1, 0.5).unproject(camera).sub(camera.position), s = -camera.position.z / v.z
  aim.x = Math.max(-K.ZW / 2 - 0.3, Math.min(K.ZW / 2 + 0.3, camera.position.x + v.x * s))
  aim.y = Math.max(ZONE.y - ZONE.h / 2 - 0.3, Math.min(ZONE.y + ZONE.h / 2 + 0.3, camera.position.y + v.y * s))
}
function stepAim(dt) {
  if (drill && drill.key === 'longtoss') { reticle.visible = false; if (game.pt > 0.35) { if (game.auto) aim.botU = botGaugeU(game.skill, drillSweep()); startGauge() } return }
  if (game.auto && drill) { if (game.pt > 0.25) { aim.x = drill.tx + rnd(-0.02, 0.02); aim.y = drill.ty + rnd(-0.02, 0.02); aim.botU = botGaugeU(game.skill, drillSweep()); startGauge() } return }
  if (game.auto) { if (game.pt > 0.25) { const p = botPitch(batterOf(M), aim.last, M.strikes, game.skill, Math.random, gaugeSweep(rv.lg, M.inning)); aim.type = p.type; aim.x = p.tx; aim.y = p.ty; aim.botU = p.u; startGauge() } return }
  reticle.visible = aim.on; landMark.visible = false
  if (aim.on) { aim.t += dt; reticle.position.set(aim.x, aim.y, -0.02); retOut.scale.setScalar(0.11); retOut.material.color.set(0xffe14a); retIn.material.color.set(0xffffff) }
}
// let go of the aim -> the needle sweeps the bar until a tap stops it (or it stops by itself after a while)
function startGauge() {
  aim.on = false; aim.g = { t: 0, sweep: drill ? drillSweep() : gaugeSweep(rv.lg, M.inning), u: 0, prev: 0 }
  if (!drill && !save.easeG && !game.auto) { aim.g.sweep *= 1.7; save.easeG = 1; writeSave() } // 12-05 first 60 s: the first match pitch ever has a slow needle, once
  reticle.visible = !drill || drill.key !== 'longtoss'; reticle.position.set(aim.x, aim.y, -0.02); retOut.scale.setScalar(0.11)
  aim.pm = drill ? null : pitMod(save.perks.pit, M, aim.type) // 12-13 my pitcher's traits at this count (perks.js)
  const g = GAUGE.gold[aim.type] * myPit.goldK * (aim.pm ? aim.pm.gold : 1); $('gaugeGold').style.left = (50 - g * 100) + '%'; $('gaugeGold').style.width = (g * 200) + '%'
  $('gaugeGreen').style.left = (50 - GAUGE.green * 100) + '%'; $('gaugeGreen').style.width = (GAUGE.green * 200) + '%'
  $('gauge').className = 'gauge'; $('needle').style.left = '0%'
  setPhase('gauge'); hint(save.tutPitch < 2 ? 'hintGauge' : '')
  const P = defSet.field.P; P.w = -1
}
function stepGauge(dt) {
  const g = aim.g; g.t += dt; g.prev = g.u; g.u = needleAt(g.t, g.sweep); $('needle').style.left = (g.u * 100) + '%'
  if (game.auto && aim.botU !== undefined && g.t > 0.15 && (g.prev - aim.botU) * (g.u - aim.botU) <= 0) return stopGauge(aim.botU)
  if (g.t > g.sweep * 4) stopGauge(g.u) // nobody tapped
}
function stopGauge(u = aim.g.u) {
  if (game.phase !== 'gauge') return
  aim.botU = undefined; $('needle').style.left = (u * 100) + '%'
  const r = gaugeResult(u, aim.type, myPit.goldK * (aim.pm ? aim.pm.gold : 1)); $('gauge').className = 'gauge ' + r.cls
  if (game.gs) game.gs[r.cls]++
  if (drill && drill.key === 'longtoss') return ltThrow(r)
  throwPitch(aim.x, aim.y, r)
}
function throwPitch(tx, ty, r) {
  if (typeof r === 'number') r = { cls: r <= 0 ? 'perfect' : r < 0.5 ? 'good' : 'miss', m: r } // old callers (__dbg)
  const b = batterOf(M), gold = r.cls === 'perfect'; aim.on = false; hint(''); reticle.visible = false; landMark.visible = false
  aim.rep = aim.type === aim.last ? aim.rep + 1 : 0; aim.last = aim.type
  const pm = !drill && aim.pm, pit = pm ? { ...myPit, v: myPit.v * pm.v, brk: myPit.brk * pm.brk } : myPit
  let [cx, cy] = throwAt(tx, ty, r.m, myPit.ctrl), brk = pit.brk * (gold ? GAUGE.bonus.brk : 1)
  const slip = !drill && !gold && slipNow(); if (slip) { const o = { cx, cy }; slipOff(o); cx = o.cx; cy = o.cy } // 12-18 rain: a gold release never slips
  if (drill && drill.key === 'spin' && r.cls === 'good') { // a mixed spin breaks less: it starts on the ring's line and ends next to the mitt
    const f = makePitch(aim.type, myPit.v, tx, ty, brk, 0.2, save.hand); cx = tx - (1 - SPIN_GREEN) * f.bx + rnd(-0.02, 0.02); cy = ty - (1 - SPIN_GREEN) * f.by + rnd(-0.02, 0.02); brk *= SPIN_GREEN }
  const p = makePitch(aim.type, pit.v * rnd(0.98, 1.03) * (gold ? GAUGE.bonus.v : 1), cx, cy, brk, 0.2, save.hand), q = qualityOf(r.m); p.slip = slip
  fl = { pitch: p, t: 0, mine: true, ai: drill ? { swing: false } : aiSwing(b, p, q, aim.rep, M.strikes, Math.random, pit), q, done: false, tx, ty, cls: r.cls, gold }
  landMark.position.set(cx, cy, -0.015); landRing.material.color.set(gold ? 0xffd84a : r.cls === 'good' ? 0x7dff8a : 0xff5a5a)
  banner(t(slip ? 'slip' : drill && drill.key === 'spin' ? (gold ? 'sp_clean' : r.cls === 'good' ? 'sp_mixed' : 'sp_slip') : gold ? 'perfect' : r.cls === 'good' ? 'good' : 'miss'), (gold ? 'good' : r.cls === 'good' && !slip ? 'cool' : 'bad') + ' gw', '', 0.7) // under the gauge, away from the thumb
  if (gold) { audio.play('lock'); if (save.tutPitch < 9) { save.tutPitch++; writeSave() } }
  // wind-up: a short cut to my pitcher throwing, then back behind the ball
  const P = defSet.field.P; P.root.visible = true; P.w = 0.3; setMood(P, game.np[0] >= TIRED_N ? 'tired' : 'focus'); camMode('mound'); audio.play('whoosh', 0.5); game.np[0]++; setPhase('mywind')
}
function myRelease() { defSet.field.P.root.visible = false; reticle.visible = true; landMark.visible = true; camMode('pov'); audio.play('throw'); ballG.visible = true; setPhase('flight') }
// ---- the rival pitches
// the show cut lines (BALANCE.md '볼거리'): about one air out in ten is a dive, one deep fly out in ten a jump catch
const SHOW = { leapGap: 6.4, diveRun: 0.745, diveLiner: 2.6 }
// 12-14 the crowd laughs along (FEEDBACK 2026-12-14 웃음: people laugh when others laugh): a recorded laugh / groan + a big wobbling word.
// Too often grates: funny ones at most `max` a match with `gap` s between, a big moment (walk-off, slam, side struck out) gets its own
// `big` slot; never the same clip twice in a row. Values in BALANCE.md '볼거리'.
const LOL = { max: 3, big: 1, gap: 40, dur: 1.0, vol: 0.9 }
const LOL_CLIPS = { lol: ['crowd_laugh_1', 'crowd_laugh_2', 'crowd_laugh_3', 'giggle'], oops: ['aww_crowd', 'aww'], wow: ['crowd_laugh_1', 'laugh_man', 'crowd_laugh_2'] }
function react(kind, big = false) {
  const r = game.lol; if (!r || drill || !M) return false
  if (big ? r.b >= LOL.big || game.time - r.at < 3 : r.n >= LOL.max || game.time - r.at < LOL.gap) return false
  const pool = LOL_CLIPS[kind].filter((c) => c !== r.last), clip = pool[Math.floor(Math.random() * pool.length)]
  if (big) r.b++; else r.n++
  r.at = game.time; r.last = clip; r.log.push({ k: kind, c: clip, t: Math.round(game.time - game.t0), big })
  audio.clip(clip, LOL.vol)
  const e = $('lol'); $('lolText').textContent = t(kind); e.className = ''; e.style.top = ''
  // 12-14 a third-out strikeout shows the inning card at the same moment: keep the word off the card (above it, or below if no room)
  const c = $('card'), cr = c.classList.contains('hide') ? null : c.getBoundingClientRect(), h = Math.min(54, innerWidth * 0.13) * 1.35
  if (cr && cr.height && cr.bottom > innerHeight * 0.18 && cr.top < innerHeight * 0.18 + h) e.style.top = (cr.top - h - 6 >= 4 ? cr.top - h - 6 : cr.bottom + 6) + 'px'
  void e.offsetWidth; e.style.setProperty('--dur', LOL.dur + 's'); e.className = 'on ' + kind
  return true
}
// 12-05 no pitching change, so a long day shows on the face: from this many pitches in a match the pitcher looks tired (BALANCE.md '볼거리')
const TIRED_N = 30
const MG_WAIT = 1.7 // s the wind-up waits for the 마구's name band the first time (BALANCE.md '마구')
function startWindup() {
  let pitch
  let wait = 0
  if (!drill) { // 12-18 the ace's 마구 (sim.js MAGIC): the first one of a match comes with its name on a band, the wind-up waits for the band
    const g = game.mg; pitch = g && g.kind ? magicPitch(g.kind, rv.pit, M.strikes, Math.random, g.force) : null; if (g) g.force = false
    if (pitch && !g.n++) { wait = MG_WAIT; evBand(t('mg_' + g.kind), t('mgSub'), 'magic'); audio.play('charge'); stadium.cheer = Math.max(stadium.cheer, 0.6) }
    pitch ||= aiPitch(rv.pit, M.balls, M.strikes)
    if (!pitch.mg && slipNow()) slipOff(pitch) // 12-18 the wet ball slips out of his hand: a ball, wide
  }
  else if (drill.key === 'track') { pitch = aiPitch(rv.pit, 0, 0); drill.dot = trackDot(drill.i); dotMark.material.color.set(inZone(pitch.cx, pitch.cy) ? 0x2fd06a : 0x3a7bff) }
  else { const q = drill.q = drill.key === 'bp' ? bpPitch(drill.i) : tossPitch(drill.i); pitch = makePitch('fb', q.v, q.cx, q.cy, 0.3) }
  fl = { pitch, t: 0, mine: false, swung: false, done: false, wait }; defSet.field.P.w = 0; if (!drill) setMood(defSet.field.P, game.np[1] >= TIRED_N ? 'tired' : 'focus'); setPhase('windup'); if (save.tutBat < 3) hint('hintBat') }
function release() {
  setPhase('flight'); audio.play('throw'); ballG.visible = true; game.np[1]++
  if (fl.pitch.slip) { pitchPos(fl.pitch, 0.04, bp); burst(bp[0], bp[1], bp[2], 16, [0xbfe4ff, 0xffffff], 2.6, 1, 0.045, 0.45, 6); speedTag(fl.pitch) } // a splash off the wet ball
  if (game.auto) { const e = botSwing(fl.pitch, drill ? (drill.key === 'track' ? 0 : 2) : M.strikes, game.skill, Math.random, drill ? 0 : eyeOf(playP())); fl.autoAt = e === null ? -1 : fl.pitch.T + e }
}
function swing() {
  if (!fl || fl.mine || fl.swung || game.phase !== 'flight') return
  $('tapFinger').classList.remove('on'); fl.swung = true; fl.e = fl.t - fl.pitch.T; fl.contactAt = fl.t + 0.05; offSet.bat.sw = 0; offSet.bat.swLead = 0.05; audio.play('whoosh'); hint('')
  if (save.tutBat < 3) { save.tutBat++; writeSave() }
}
const U_END = 1 + K.MITT_Z / -K.REL_Z, bp = [0, 0, 0]
const AI_LEAD = 0.2 // s from the rival's first move to the bat over the plate
const tapV = new THREE.Vector3()
function stepFlight(dt) {
  const p = fl.pitch; fl.t += dt
  const u = fl.t / p.T; pitchPos(p, Math.min(u, U_END), bp); ball.set(bp[0], bp[1], bp[2])
  const C = defSet.field.C; C.mx = lerp(C.mx, p.cx, 0.2); C.my = lerp(C.my, p.cy - K.ZY, 0.2)
  // the tail: from behind my own pitcher it would sit between the eye and the ball, so there it is small and just under the ball (the seams stay readable)
  if (p.mg && fl.t < p.T + 0.02) spark(ball.x, ball.y, ball.z, 0, 0, 0, 0.55, 0.05, MAGIC[p.mg].color, 0); if (p.mg === 'hover' && u > p.ma && u < p.ma + p.mh) burst(ball.x, ball.y, ball.z, 4, [MAGIC.hover.color, 0xffffff, 0xd9c4ff], 2.2, 0, 0.06, 0.4, 0) // the 마구 leaves a long coloured trail: its path stays on screen
  if (fl.t < p.T + 0.02 && Math.random() < 0.7) { if (fl.mine) spark(ball.x, ball.y - 0.07, ball.z, 0, 0, 0, 0.1, 0.018, 0xffffff, 0); else spark(ball.x, ball.y, ball.z, 0, 0, 0, 0.16, 0.035, 0xffffff, 0) }
  if (fl.mine) {
    const ai = fl.ai
    // the rival's swing starts early enough to be seen: load and stride, the bat over the plate as the ball gets there (it used to start 0.05 s before, so from the mound he seemed to just stand and the ball flew off)
    if (ai.swing && !fl.swung && fl.t >= p.T - AI_LEAD) { fl.swung = true; offSet.bat.sw = 0; offSet.bat.swLead = AI_LEAD; audio.play('whoosh', 0.7) }
    if (ai.swing && !fl.done && fl.t >= p.T) {
      fl.done = true
      if (ai.cls === 'foul') return foulBall()
      if (ai.cls !== 'miss') return startPlay(ai.L, ai.cls)
    }
  } else {
    // the timing ring: closes on the ball as it reaches the plate
    const left = p.T - fl.t, show = left > 0 && left <= rv.ring && !fl.swung
    ring.visible = show
    if (show) { const c = crossNow(p, u); ring.position.set(c[0], c[1], 0.02); ring.scale.setScalar(0.07 + 0.5 * (1 - u)); ring.material.color.set(left < 0.06 ? 0x7dff8a : 0xffe14a) }
    // 12-05 first 60 s: the very first pitch to a new batter shows the moment once, a finger tapping on the ring (TODO 다음 1)
    const fing = !drill && save.tutBat === 0 && !fl.swung && left > -0.05 && left <= 0.16
    $('tapFinger').classList.toggle('on', fing); if (fing) { tapV.copy(ring.position).project(camera); $('tapFinger').style.left = ((tapV.x + 1) / 2 * innerWidth) + 'px'; $('tapFinger').style.top = ((1 - tapV.y) / 2 * innerHeight) + 'px'; hint('hintTap') }
    if (game.auto && fl.autoAt > 0 && fl.t >= fl.autoAt) swing()
    if (fl.swung && !fl.done && fl.t >= fl.contactAt) {
      fl.done = true
      if (!drill || drill.key !== 'track') { // pitch tracking: only the swing / take counts, the ball goes on to the mitt
        const bt = batterOf(M), bm = drill ? null : batMod(save.perks.bat, M, p) // 12-13 my batter's traits at this count (perks.js)
        const mo = moodNow(), pw = (bm ? bm.pow : 0) + (mo ? mo.pow : 0) // 12-18 the morale after the manager's ejection
        const res = playerSwing(fl.e, p, pw ? { ...bt, pow: Math.max(0, Math.min(1, bt.pow + pw)) } : bt, rv.win * (bm ? bm.win : 1) * (mo ? mo.win : 1) * (p.mg ? MAGIC[p.mg].win : 1))
        fl.cls = res.cls
        if (DEBUG && game.forceFoul) { res.cls = fl.cls = 'foul'; game.forceFoul-- } // tools/fan_shot.mjs
        if (res.cls === 'foul') return foulBall()
        if (res.cls !== 'miss') return startPlay(res.L, res.cls)
      }
    }
  }
  if (u >= U_END) { // in the mitt
    ring.visible = false; C.pop = fl.gold && !fl.swung ? 1.6 : 1; audio.play('pop', fl.swung ? 1 : 0.85); if (fl.gold && !fl.swung) { flash(); burst(ball.x, ball.y, ball.z, 14, [0xffd84a, 0xffffff], 2.4, 0.8, 0.04, 0.4, 3); game.shake = 0.05 } burst(ball.x, ball.y, ball.z, 6, [0xffffff, 0xf0e0c0], 1.5, 0.5, 0.035, 0.3, 3); ballG.visible = false
    if (drill) return drillBall(p)
    const strike = fl.swung || inZone(p.cx, p.cy)
    callPitch(strike ? 'strike' : 'ball', fl.swung)
  }
}
function foulBall() {
  const s = Math.random() < 0.5 ? -1 : 1
  foul = { vx: s * rnd(9, 16), vy: rnd(5, 13), vz: rnd(-6, 5) }
  audio.play('tip'); burst(ball.x, ball.y, ball.z, 8, [0xffffff, 0xffe14a], 3, 1, 0.04, 0.3); game.shake = 0.03; ring.visible = false
  if (drill) return drillAdd(0, t('foul'))
  callPitch('foul', true); fanTry(s)
}
// 12-18 a foul into the stands (FEEDBACK 2026-12-18 "다 개발해서 올려"): a fan the camera can see reaches up bare-handed and catches it
// (cheer + word) or fumbles it (groan + word). Only a show, the pitch is already called. At most `max` a match, `gap` s apart. BALANCE.md '볼거리'.
const FAN = { p: 0.35, max: 4, gap: 20, T: 0.85, hold: 1.0, catchP: 0.45, sc: 1.3 }
let fan = null
function fanFigure() {
  if (fan) return fan
  const g = new THREE.Group(), S = new THREE.SphereGeometry(1, 9, 7), shirt = new THREE.MeshLambertMaterial({ color: 0xff6b6b }), skin = new THREE.MeshLambertMaterial({ color: 0xffdcc6 })
  const body = new THREE.Mesh(S, shirt); body.scale.set(0.42, 0.5, 0.36); body.position.y = 0.5
  const head = new THREE.Mesh(S, skin); head.scale.setScalar(0.3); head.position.y = 1.18
  const arms = [-1, 1].map((k) => { const p = new THREE.Group(), a = new THREE.Mesh(S, shirt), h = new THREE.Mesh(S, skin); p.position.set(k * 0.36, 0.8, 0); a.scale.set(0.1, 0.34, 0.1); a.position.y = -0.3; h.scale.setScalar(0.13); h.position.y = -0.64; p.add(a, h); g.add(p); return p })
  g.add(body, head); g.visible = false; scene.add(g)
  return (fan = { g, head, arms, shirt, y0: 0 })
}
function fanHide() { if (fan) fan.g.visible = false; if (cam.mode === 'fan') camMode(cam.back || 'bat') }
// at the rail in front of the first row on the ball's side (nobody in front of him), between the line and the backstop (the 'fan' camera then turns to him)
function fanSpot(s) {
  const ang = s * rnd(0.56, 0.84) * Math.PI, rr = 1.05, R = fenceR(ang) + rr
  return { x: Math.sin(ang) * R, y: K.WALL_H + 0.25 + (rr - 0.7) / 12.8 * 8.75 - 0.1, z: -Math.cos(ang) * R }
}
function fanTry() {
  const f = game.fan; if (!f || drill || !foul || f.n >= FAN.max || game.time - f.at < FAN.gap || !(f.force || Math.random() < FAN.p)) return false
  const sp = fanSpot(foul.vx < 0 ? -1 : 1); if (!sp) return false
  const o = fanFigure(), T = FAN.T, hy = sp.y + FAN.sc * 1.62
  o.g.position.set(sp.x, sp.y, sp.z); o.g.rotation.y = Math.atan2(-sp.x, -sp.z); o.g.scale.setScalar(FAN.sc); o.g.visible = true; o.y0 = sp.y
  o.shirt.color.set(Math.random() < 0.6 ? MINE.look.cap : rv.look.cap); o.head.rotation.set(0, 0, 0)
  // aim the foul so it comes down into his hands T seconds from now (same gravity the call phase uses)
  foul.vx = (sp.x - ball.x) / T; foul.vy = (hy - ball.y) / T + 0.5 * K.G * T; foul.vz = (sp.z - ball.z) / T
  foul.fan = { t: 0, ok: f.force ? f.force === 'catch' : Math.random() < FAN.catchP, done: false, hy }
  f.n++; f.at = game.time; f.force = null; game.callDur = T + FAN.hold
  cam.back = cam.mode; cam.who = o.g; camMode('fan', false)
  return true
}
function fanWord(key, cls) { const e = $('lol'); $('lolText').textContent = t(key); e.className = ''; void e.offsetWidth; e.style.setProperty('--dur', LOL.dur + 's'); e.className = 'on ' + cls }
function stepFan(dt) {
  const r = foul && foul.fan; if (!r || !fan) return
  r.t += dt; const T = FAN.T, u = r.t - T
  let lift = 2.75 * Math.min(1, Math.max(0, (r.t - T + 0.5) / 0.3)), bob = 0 // the arms go up as the ball comes
  if (u >= 0 && !r.done) {
    r.done = true; game.fan.log.push({ ok: r.ok, t: Math.round(game.time - game.t0) })
    if (r.ok) { foul.held = true; stadium.cheer = 1; audio.play('cheer', 0.9); fanWord('fanCatch', 'catch') }
    else { foul.vx = rnd(-2.5, 2.5); foul.vy = rnd(3, 4.5); foul.vz = rnd(-2.5, 2.5); stadium.cheer = 0.5; audio.play('bonk', 0.5); audio.clip(LOL_CLIPS.oops[Math.floor(Math.random() * 2)], LOL.vol); fanWord('fanDrop', 'oops') }
  }
  if (r.done) {
    if (r.ok) { bob = Math.abs(Math.sin(u * 11)) * 0.3; lift = 3.22; ball.y = r.hy + bob; ball.x = fan.g.position.x; ball.z = fan.g.position.z } // holds it up, bouncing
    else { lift = 2.75 - Math.min(1, u * 4) * 1.3 + Math.sin(u * 28) * 0.35; fan.head.rotation.z = Math.sin(u * 18) * 0.35 } // arms flail, head shakes
  }
  fan.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * lift })
  fan.g.position.y = fan.y0 + bob
}
function callPitch(what, swung) {
  const p = fl.pitch, before = M.strikes, res = countPitch(M, what), mine = M.half === 0
  speedTag(p); game.callRes = res; game.callDur = 0.75
  if (res && res.ev === 'k') {
    if (mine && !drill) save.st.ks++
    banner(t('k'), mine ? 'good' : 'bad', '', 1.4); audio.play('k'); game.callDur = 1.5; game.shake = 0.06; buzz(60)
    ump.call = 0.001; setMood(offSet.bat, 'sad'); offSet.bat.job = 'sad'
    if (mine) { stadium.cheer = 0.9; audio.play('cheer'); if (M.halfK >= 3) later(0.5, () => { banner(t('kside'), 'hr', '', 1.2); react('wow', true) }); else if (swung) later(0.35, () => react('lol')) } // the rival swung through strike three
    else { if (!(swung && react('oops'))) audio.play('aw'); setMood(defSet.field.P, 'happy') }
  } else if (res && res.ev === 'walk') {
    banner(t('walk'), mine ? 'bad' : 'cool', '', 1.1); audio.play(mine ? 'aw' : 'safe'); game.callDur = 1.3; applyMoves(res.moves); offSet.bat.root.visible = false
    if (res.runs) later(0.5, () => runsBanner(res.runs))
  } else if (what === 'strike') {
    banner(t('strike'), mine ? 'good' : 'bad', !mine && swung ? t(fl.e < 0 ? 'early' : 'late') : mine && fl.q >= 1 && !swung ? t('nice') : '', 0.75); audio.play('strike'); ump.call = 0.4
    if (!mine && !swung && save.tutBat < 3) hint('hintBat')
  } else if (what === 'ball') { banner(t('ball'), mine ? 'bad' : 'cool', '', 0.7); audio.play('ball'); }
  else { banner(t('foul'), '', !mine ? t(fl.e < 0 ? 'early' : 'late') : '', 0.7); audio.play('foul') }
  updateHud(); if (before !== M.strikes || res) void 0
  closeCall(what, swung, p)
  setPhase('call')
}
// 12-18 the manager is thrown out (FEEDBACK 2026-12-18 "다 개발해서 올려"): a close call against us is a called strike on the edge to my batter or a ball just off
// the edge from my pitcher. From the `after`-th close call each one may (p) bring him out to argue and get ejected, once a match.
// The next half we bat, the dugout is fired up or rattled: contact x win and power + pow for that half only. Values: BALANCE.md '감독 퇴장'.
const MGR = { edgeIn: 0.9, edgeOut: 1.15, after: 2, p: 0.35, up: 0.5, win: [1.06, 0.95], pow: [0.04, -0.03] }
function closeCall(what, swung, p) {
  const g = game.mgr; if (!g || drill || g.out || swung || !p) return
  const l = locOf(p.cx, p.cy), mine = M.half === 0
  if (!(mine ? what === 'ball' && l <= MGR.edgeOut : what === 'strike' && l >= MGR.edgeIn)) return
  g.close++
  if (g.close < MGR.after || !(g.force || Math.random() < MGR.p)) return
  g.out = true; g.pend = g.force === 'down' ? -1 : g.force === 'up' ? 1 : Math.random() < MGR.up ? 1 : -1; g.dir = g.pend; g.force = null; g.at = Math.round(game.time - game.t0)
  game.callDur = Math.max(game.callDur, 2.6)
  later(0.75, () => { evBand(t('mgrOut'), t('mgrOutSub'), 'risk'); ump.call = 0.001; audio.play('whistle', 1.2); audio.play('aw'); stadium.cheer = 0.8; game.shake = 0.04 })
}
// 12-18 rain games (FEEDBACK 2026-12-18 "다 개발해서 올려", BALANCE.md '비 오는 경기'): p = a match is rainy, slip = a pitch slips (both pitchers;
// my gold release never does) and goes `push` m wide, out of the zone. From `from` of the game's innings done (a 9-inning game: after the 5th) the
// rain may turn heavy (once, `heavy`), and while it is heavy and we are behind each half may be the one it is called (`call`): 우천 콜드, a loss.
const RAIN = { p: 1 / 6, slip: 0.12, push: 0.3, from: 5 / 9, heavy: 0.5, call: 0.45 }
function slipNow() { const r = game.rain; if (!r || !r.on || drill || !(r.force === 'slip' || Math.random() < RAIN.slip)) return false; if (r.force === 'slip') r.force = null; r.slips++; return true }
function slipOff(p) {
  let a = Math.atan2(p.cy - ZONE.y, p.cx) + rnd(-0.7, 0.7); if (Math.hypot(p.cx, p.cy - ZONE.y) < 0.05) a = rnd(6.283)
  for (let k = 0; k < 4; k++) { p.cx += Math.cos(a) * RAIN.push / (k ? 3 : 1); p.cy = Math.max(0.18, p.cy + Math.sin(a) * RAIN.push / (k ? 3 : 1)); if (!inZone(p.cx, p.cy)) break }
  p.slip = true
}
function rainCheck() {
  const r = game.rain; if (!r || !r.on || drill || !M || M.over || M.inning - 1 < Math.ceil(M.reg * RAIN.from)) return false
  const at = M.inning + (M.half ? 'b' : 't')
  if (!r.heavy && (r.force === 'heavy' || r.force === 'call' || Math.random() < RAIN.heavy)) { r.heavy = r.news = true; stadium.setRain(2); r.log.push('heavy@' + at); audio.play('aw', 0.4) }
  if (!r.heavy || M.score[1] >= M.score[0] || !(r.force === 'call' || Math.random() < RAIN.call)) return false
  r.force = null; r.news = false; r.log.push('called@' + at); M.over = true; M.result = 'lose'; M.rain = true
  updateHud(); hideCard(); hint(''); camMode('intro'); evBand(t('rainCold'), t('rainColdSub'), 'risk'); audio.play('whistle', 1.2); audio.play('aw'); stadium.cheer = 0.3; setPhase('rain')
  return true
}
// the morale of the half we bat right after the ejection: { win, pow } for my swings, and the chip on the screen
function moodNow() { const g = game.mgr, i = g && g.on ? (g.on > 0 ? 0 : 1) : -1; return i < 0 || M.half !== 1 ? null : { win: MGR.win[i], pow: MGR.pow[i] } }
function moodShow() { const g = game.mgr, on = g && g.on && M && M.half === 1 && !drill; $('mood').classList.toggle('hide', !on); if (on) { $('mood').className = 'mood ' + (g.on > 0 ? 'up' : 'down'); $('moodText').textContent = t(g.on > 0 ? 'moodUp' : 'moodDown') } }
function runsBanner(n) { updateHud(M.half); stadium.cheer = Math.max(stadium.cheer, M.half ? 0.9 : 0.3); if (M.half === 1) audio.play('cheer', 0.8) }
function afterCall() {
  foul = null; fanHide(); ballG.visible = false; landMark.visible = false
  if (drill) return drillNext()
  if (game.callRes) return endPA()
  offSet.bat.sw = -1
  if (M.half === 1) startWindup(); else { setPhase('aim'); if (save.tutPitch < 2) hint('hintPitch') }
}

// ---- the ball is in play
function startPlay(L, cls) {
  const b = batterOf(M), mineBat = M.half === 1
  const play = resolvePlay(L, { def: drill ? NO_DEF : (mineBat ? rv : me).def, run: b.spd, first: !drill && !!M.bases[0], outs: drill ? 0 : M.outs, wet: rv.theme === 'rain' || !!(!drill && game.rain && game.rain.on) })
  const full = M.bases[0] && M.bases[1] && M.bases[2], halfWas = M.half, res = drill ? { runs: 0, moves: [] } : advance(M, play)
  let land = play.pts.length / 3 - 1
  for (let i = 3; i < play.pts.length / 3; i++) if (play.pts[i * 3 + 1] <= 0.06) { land = i; break }
  const F = play.fielder && !drill ? defSet.field[play.fielder] : null
  const coverKey = play.to && !drill ? ({ 1: 'B1', 2: 'B2', 3: 'B3' }[play.to] === play.fielder ? { 1: 'B2', 2: 'SS', 3: 'SS' }[play.to] : { 1: 'B1', 2: 'B2', 3: 'B3' }[play.to]) : null
  const tB = drill ? (play.kind === 'hr' ? play.hrIdx / 60 : land / 60 + 0.1) : play.kind === 'hr' ? play.hrIdx / 60 : play.kind === 'out' ? (play.to ? play.tThrow : play.tField) : play.sub === 'infield' ? play.tThrow : Math.min(play.tField, land / 60 + 0.12)
  pl = { play, res, t: 0, cls, tB, shown: false, F, f0: F ? [F.root.position.x, F.root.position.z] : null, cover: coverKey ? defSet.field[coverKey] : null, c0: null, caught: false, slam: full && play.kind === 'hr', mineBat, last: 1, half: halfWas, mg: !drill && fl && !fl.mine ? fl.pitch.mg : '' }
  if (pl.cover) pl.c0 = [pl.cover.root.position.x, pl.cover.root.position.z]
  // the show: a catch on the fly that took a long run or a low liner is a dive, a deep fly at the fence a jump catch (BALANCE.md '볼거리')
  if (F && play.kind === 'out' && play.sub !== 'ground' && play.sub !== 'dp') {
    const d = Math.hypot(pl.f0[0] - play.P[0], pl.f0[1] - play.P[1]), v = d / Math.max(0.3, play.tField - 0.2), fr = fenceR(Math.atan2(play.P[0], -play.P[1]))
    pl.show = play.sub === 'fly' && play.deep > fr - SHOW.leapGap ? 'leap' : (v > K.FSPD * SHOW.diveRun && d > 2) || (play.sub === 'liner' && d > SHOW.diveLiner) ? 'dive' : ''
  }
  applyMoves(res.moves)
  // contact: stop, flash, shake, sparks, the crack
  const big = cls === 'perfect' || play.kind === 'hr'
  ring.visible = false; reticle.visible = false; landMark.visible = false; hint('')
  if (game.turbo === 1 && !game.auto) { game.hitstop = big ? 0.1 : cls === 'good' ? 0.06 : 0.03; if (big) { game.slow = 0.3; game.slowT = 0.5 } }
  game.shake = big ? 0.16 : cls === 'good' ? 0.08 : 0.035; if (big) flash(); buzz(big ? 90 : 30)
  audio.play(big ? 'crackBig' : 'crack', cls === 'weak' ? 0.6 : 1, cls === 'weak' ? 0.8 : 1)
  burst(ball.x, ball.y, ball.z, big ? 26 : 12, big ? [0xffffff, 0xffe14a, 0xff9a2a] : [0xffffff, 0xffe9a0], big ? 7 : 4, 1.5, 0.05, 0.4)
  impact.position.copy(ball); impactT = 0; impact.material.color.set(big ? 0xffe14a : 0xffffff)
  if (mineBat) { banner(t(cls === 'perfect' ? 'perfect' : cls === 'good' ? 'good' : fl.e < 0 ? 'early' : 'late'), cls === 'weak' ? '' : 'good', '', 0.6); setMood(offSet.bat, big ? 'happy' : 'idle') }
  else { camMode('play'); cam.tp.set(0, 3, 7.5); cam.pos.set(0, 3, 7.5); cam.look.set(0, 1, 0); cam.snap = false; ump.root.visible = false; for (const h of heat) h.visible = false; defSet.field.P.root.visible = true; defSet.field.P.job = 'ready' }
  camMode('play', false); ballG.visible = true
  if (drill) drillHit(play, cls)
  setPhase('play')
}
function ballFrom(pts, f) { const n = pts.length / 3 - 1, i = Math.min(n - 1, Math.floor(f)), k = Math.min(1, f - i), a = i * 3; ball.set(lerp(pts[a], pts[a + 3], k), lerp(pts[a + 1], pts[a + 4], k), lerp(pts[a + 2], pts[a + 5], k)) }
function stepPlay(dt) {
  const p = pl.play; pl.t += dt; const tt = pl.t, hr = p.kind === 'hr', prevY = ball.y
  if (hr || tt <= p.tField) {
    ballFrom(p.pts, tt * 60)
    if (prevY > 0.25 && ball.y <= 0.12 && !hr) { audio.play('thud', 0.6); burst(ball.x, 0.05, ball.z, 5, [0xe6c79a, 0xffffff], 2, 1, 0.05, 0.3) }
    const fast = pl.cls === 'perfect' || hr
    spark(ball.x, ball.y, ball.z, rnd(-0.3, 0.3), rnd(-0.3, 0.3), rnd(-0.3, 0.3), fast ? 0.5 : 0.28, fast ? 0.16 : 0.09, fast ? (Math.random() < 0.5 ? 0xffd23a : 0xff7a2a) : 0xffffff, 0)
  } else if (p.to) {
    const t0 = p.tField + 0.22, u = sat((tt - t0) / Math.max(0.1, p.tThrow - t0)), b = BASES[p.to], d = Math.hypot(b[0] - p.P[0], b[1] - p.P[1])
    ball.set(lerp(p.P[0], b[0], u), 1 + Math.sin(u * Math.PI) * d * 0.05, lerp(p.P[1], b[1], u))
    if (u > 0 && u < 1 && Math.random() < 0.6) spark(ball.x, ball.y, ball.z, 0, 0, 0, 0.14, 0.06, 0xffffff, 0)
    if (u >= 1 && !pl.popped) { pl.popped = true; audio.play('pop', 0.6) }
  } else ball.set(p.P[0], 1.25, p.P[1])
  // the fielder who gets it, and the one who covers the bag
  if (pl.F) {
    const F = pl.F, u = sat((tt - 0.2) / Math.max(0.25, p.tField - 0.2))
    if (tt < p.tField) { F.root.position.set(lerp(pl.f0[0], p.P[0], u), 0, lerp(pl.f0[1], p.P[1], u)); faceTo(F, p.P[0], p.P[1]); if (pl.show && u > 0.55 && cam.mode !== 'show') { cam.who = F; camMode('show', false) } if (pl.show && u > (pl.show === 'leap' ? 0.86 : 0.72)) { if (F.job !== pl.show) { F.job = pl.show; F.w = 0 } F.w = Math.min(0.55, F.w + dt / 0.5) } else F.job = u > 0 && u < 0.92 ? 'run' : 'reach' }
    else if (!pl.caught) {
      pl.caught = true; F.root.position.set(p.P[0], 0, p.P[1]); audio.play(p.kind === 'out' && !p.to ? 'pop' : 'thud', 0.8); burst(p.P[0], 0.3, p.P[1], 6, [0xe6c79a, 0xffffff], 2, 1, 0.05, 0.3)
      if (p.to) { faceTo(F, BASES[p.to][0], BASES[p.to][1]); F.job = 'throw'; F.w = 0 } else if (pl.show) { F.job = pl.show; game.slow = 0.45; game.slowT = 0.45; audio.play(pl.mineBat ? 'aw' : 'cheer', 0.6) } else { F.job = 'reach' }
    } else if (F.job === 'throw') { F.w = Math.min(1, F.w + dt / 0.4); if (F.w >= 1) F.job = 'ready' }
    else if (F.job === 'dive' || F.job === 'leap') F.w = Math.min(1, F.w + dt / 0.6)
  }
  if (pl.cover) { const c = pl.cover, b = BASES[p.to], u = sat(tt / Math.max(0.4, p.tField)); c.root.position.set(lerp(pl.c0[0], b[0], u), 0, lerp(pl.c0[1], b[1], u)); if (u < 1) { faceTo(c, b[0], b[1]); c.job = 'run' } else { faceTo(c, p.P[0], p.P[1]); c.job = 'reach' } }
  stepRunners(dt)
  if (hr && !pl.over && tt >= p.hrIdx / 60) { pl.over = true; fireworks(pl.slam ? 9 : 6, ball.clone()); confetti(ball.x, ball.y + 3, ball.z + 2, 50); audio.play('roar'); audio.play('homer'); stadium.cheer = 1.3; game.shake = 0.1; buzz(200) }
  if (!pl.shown && tt >= pl.tB) { pl.shown = true; if (drill) drillAdd(drill.pend.pts, drill.pend.word, false); else playBanner() }
  if (tt >= (drill ? pl.tB + (hr ? 1.5 : 0.7) : Math.max(p.tEnd, pl.tB + 0.25))) { game.postDur = drill ? 0.35 : hr ? 2.5 : 0.95 + (pl.res.runs ? 0.35 : 0); if (hr && !drill) celebrate(); setPhase('post') }
}
function playBanner() {
  const p = pl.play, r = pl.res, mine = pl.mineBat, sub = r.runs ? t('runs', { n: r.runs }) : ''
  if (mine && (p.kind === 'hr' || p.kind === 'hit') && p.sub !== 'infield') { const e = $('speed'); e.textContent = bpScore(p).m + ' m'; e.classList.add('on'); clearTimeout(speedT); speedT = setTimeout(() => e.classList.remove('on'), 1800) } // 12-05 a stronger batter shows in metres, as the pitcher's km/h does
  if (mine && (p.kind === 'hr' || p.kind === 'hit')) { save.st.hits++; game.cyc?.add(p.kind === 'hr' ? 4 : p.n); if (p.kind === 'hr') { save.st.hr++; save.st.longHr = Math.max(save.st.longHr, bpScore(p).m) } }
  if (p.kind === 'hr') { banner(t(pl.slam ? 'slam' : 'hr'), 'hr', sub, 1.3); if (!mine) { audio.play('aw') } else if (pl.slam) later(0.4, () => react('wow', true)) }
  if (p.kind === 'hr' && mine && pl.mg) { const k = pl.mg; game.mg.hr++; later(1.35, () => { evBand(t('mgHr'), t('mgHrSub', { name: t('mg_' + k) }), 'ok'); fireworks(6); confetti(0, 3.2, 1.5, 70); stadium.cheer = 1.5; audio.play('roar'); game.shake = 0.06; buzz(120); react('wow', true) }) } // 12-18 the ace's 마구 out of the park
  else if (p.kind === 'hit') { banner(t(p.sub === 'infield' ? 'safe' : ['single', 'double', 'triple'][p.n - 1]), mine ? 'good' : 'bad', sub, 1); audio.play(mine ? 'hit' : 'aw'); if (mine) { stadium.cheer = 0.7 + p.n * 0.15; audio.play('cheer', 0.7) } }
  else {
    const sac = r.runs > 0 && p.sub === 'fly'
    banner(pl.show ? t('niceCatch') : t(p.sub === 'dp' ? 'dp' : sac ? 'sac' : p.sub === 'ground' ? 'groundout' : p.sub === 'liner' ? 'lineout' : 'flyout'), mine ? 'bad' : 'good', pl.show ? t(p.sub === 'liner' ? 'lineout' : 'flyout') : sub, pl.show ? 1.3 : 1); audio.play('out')
    if (!mine) { stadium.cheer = p.sub === 'dp' ? 0.9 : 0.5; audio.play('cheer', 0.5) }
    if (p.sub === 'pop' && !pl.show) react(mine ? 'oops' : 'lol') // a sky-high pop-up caught: the crowd giggles (or groans for mine)
    for (const x of runners) if (x.out) { x.kid.job = 'sad'; setMood(x.kid, 'sad') }
    if (pl.F) setMood(pl.F, 'happy')
  }
  updateHud(r.runs ? pl.half : undefined)
  if (M.over && M.gold.walkoff && pl.half === 1) later(0.9, () => { banner(t('walkoff'), 'hr', '', 1.6); fireworks(6); stadium.cheer = 1.3; audio.play('roar'); later(0.5, () => react('wow', true)) })
}
// home run: everyone who scored jumps at the plate, right in front of the camera
function celebrate() {
  const mine = pl.mineBat; let i = 0
  const who = runners.filter((r) => !r.out), n = who.length
  for (const r of who) { const k = r.kid; k.root.visible = true; r.scored = true; r.s = r.to; k.root.position.set((i - (n - 1) / 2) * 0.78, 0, 0.9 + (i % 2) * 0.35); k.root.rotation.y = -(i - (n - 1) / 2) * 0.12; k.job = 'cheer'; k.t = i * 0.7; setMood(k, 'happy'); i++ }
  cam.focus.set(0, 0, 1); cam.n = n; camMode('cele'); confetti(0, 3.2, 1.5, 60); ballG.visible = false
  if (!mine) { audio.play('aw') }
}
function endPA() {
  if (drill) return drillNext()
  const half = M.half; game.no[half] += M.outs - game.prevOuts
  const r = nextBatter(M); game.prevOuts = r === '' ? M.outs : 0; evAfter(r)
  pl = null; fl = null; foul = null; game.slow = 1
  for (const x of runners) if (x.out) x.kid.root.visible = false
  if (r === 'over') { endMatch(); return }
  if (r === 'half') { beginHalf(); return }
  batterUp()
}
// 12-13 event at-bats (events.js): a big moment gets a band and a short pause before the pitch; pulling it off = the clutch gold star
// (counts on a win, like every gold star) + coins at once
function evBand(text, sub, cls) { const e = $('evBand'); $('evText').textContent = text; $('evSub').textContent = sub; e.className = ''; void e.offsetWidth; e.className = 'on ' + cls }
function evCheck() {
  const e = game.ev; if (drill || !M || M.over || game.state !== 'run' || !e || e.on) return 0
  const k = evKind(M, e.done); if (!k) return 0
  e.done.add(k); e.on = evStart(M, k)
  const wait = game.evOkAt !== undefined && game.time - game.evOkAt < 1.6 ? 1.4 : 0 // the last band (a success) is still up
  const show = () => { evBand(t('ev_' + k), t('evSub', { n: EV.coins }), M.half === 1 ? 'chance' : 'risk'); audio.play('charge'); if (M.half === 0) { game.evGripT = game.time + EV.hold + 0.75; $('grip').classList.add('hide'); later(EV.hold + 0.8, () => { if (game.state === 'run' && M.half === 0 && (game.phase === 'aim' || game.phase === 'up') && aim.type && !aim.on && !drill) { $('grip').classList.remove('hide'); showGrip(aim.type); gripGo() } }) } } // the grip card waits under the band, back as it fades
  if (wait) later(wait, show); else show()
  platform.track('event_pa', { k }); return EV.hold + wait
}
function evAfter(r) {
  const e = game.ev && game.ev.on; if (!e) return
  const res = evResult(e, M, r)
  if (res < 0) return
  game.ev.on = null; if (!res) { $('evBand').className = ''; return }
  M.gold.clutch = true; save.coins += EV.coins; game.evCoins += EV.coins; game.evOkAt = game.time
  evBand(t('evOk_' + e.k), t('evGot', { n: EV.coins }), 'ok'); audio.play('gold'); buzz(80); platform.track('event_ok', { k: e.k })
}
function endMatch() {
  setPhase('end'); hint(''); $('speed').classList.remove('on'); updateHud(); hideCard(); ring.visible = false; reticle.visible = false; landMark.visible = false; ballG.visible = false; ballShadow.visible = false
  for (const s of [mySet, rvSet]) for (const k of s.all) k.root.visible = false
  ump.root.visible = false; for (const h of heat) h.visible = false
  const win = M.result === 'win', show = [mySet.bat, ...mySet.run.slice(0, 3)]
  show.forEach((k, i) => { setVariant(k, me.lineup[[3, 0, 2, 4][i]].v, me.lineup[[3, 0, 2, 4][i]].no); k.root.visible = true; k.root.position.set((i - 1.5) * 0.7, 0, 0.9 + (i % 2) * 0.4); k.root.rotation.y = -(i - 1.5) * 0.12; k.job = win ? 'cheer' : 'sad'; k.t = i * 0.6; setMood(k, win ? 'happy' : 'sad'); if (k.bat) k.bat.visible = false })
  cam.focus.set(0, 0, 1); cam.n = 4; camMode('cele')
  if (win) { fireworks(7); confetti(0, 3.4, 1.5, 70); stadium.cheer = 1.4; audio.play('roar'); audio.play('win') } else audio.play('lose')
  if (M.mercy) banner(t('mercy'), win ? 'hr top' : 'bad top', '', 1.6)
}
// xp for one player (train.js LV) -> coins for each level reached; the toast says the new level
function addXp(side, n) {
  const before = levelOf(save.xp[side]).lv; save.xp[side] += n; const after = levelOf(save.xp[side]).lv
  let c = 0; for (let lv = before + 1; lv <= after; lv++) c += LV.coins(lv)
  if (after > before) { save.coins += c; setTimeout(() => toast(t('lvUp', { r: t(side === 'pit' ? 'roleP' : 'roleB'), n: after }) + (c ? ` · +${c}` : ''), true), 700); audio.play('star', 1, 1.25) }
  return c
}
function endRun(done = true) {
  if (game.state !== 'run' && game.state !== 'pause') return
  platform.message('gameplay_stopped'); hideAll(); $('banner').className = ''; hideCard(); mySet.bat.bat.visible = true
  if (!done) { if (drill) { drillClear(); showHub() } else toMap(); return }
  game.state = 'over'; save.runs++
  if (save.tier > 1) save.tiers[save.tier] ||= { stars: {}, gold: {} }
  const S = tierOf(), top0 = tierTop(), s = starsOf(M), id = rv.id, old = S.stars[id] || 0, g = S.gold[id] || []
  // coins (train.js matchCoins): a win by league, new stars and new gold stars on top; a match also rests the arm
  const coins = Math.round(matchCoins(rv, M.result, Math.max(0, s.stars - old), s.gold.filter((x) => !g.includes(x)).length) * tierCoins(save.tier)); save.coins += coins; save.armRest = false
  S.stars[id] = Math.max(old, s.stars); S.gold[id] = [...new Set([...g, ...s.gold])]
  if (tierTop() > top0) { setTimeout(() => toast(t('tierOpen', { n: tierTop() }), true), 1300); platform.track('season_open', { n: tierTop() }) } // all 12 cleared: the next season opens
  seasonAfter(id); for (const sd of sidesOf(game.role)) addXp(sd, M.result === 'win' ? LV.xp.win : LV.xp.lose) // the players who played this match
  if (M.result === 'win' && game.team + 1 < TEAMS.length && save.sel === game.team) save.sel = game.team + 1
  const st = save.st, win = M.result === 'win'; if (win) { st.wins++; if (M.score[0] === 0) st.shutout++; if (M.mercy) st.mercy++; if (M.gold.walkoff) st.walkoff++ }
  if (M.gold.slam) st.slam++; if (M.gold.kside) st.kside++; if ([1, 2, 3, 4].every((n) => game.cyc?.has(n))) st.cycle++
  writeSave(); applyVolume(); showResult(s, old, coins + game.evCoins); goalsNews(); ranks.send()
  platform.track('match_done', { team: id, result: M.result, us: M.score[1], them: M.score[0], stars: s.stars, coins })
}
// 12-05 the season (season.js): my first result against a team counts; the final ends the season (a cup, coins, the next season)
function seasonOf(lg) { save.season ||= {}; const k = save.tier > 1 ? lg + 't' + save.tier : lg; return (save.season[k] ||= newSeason(lg)) } // a league season per map season
function seasonAfter(id) {
  const lg = rv.lg, s = seasonOf(lg)
  if (game.final) {
    const win = M.result === 'win'; save.season[lg] = newSeason(lg, s.n + (win ? 1 : 0))
    if (win) { save.cup ||= [0, 0, 0]; save.cup[lg]++; save.coins += SEASON.prize(lg); setTimeout(() => toast(t('champ') + ` · +${SEASON.prize(lg)}`, true), 900) }
    else setTimeout(() => toast(t('finLost')), 900)
    platform.track('season_final', { lg, n: s.n, result: M.result }); return
  }
  if (!recordMine(s, game.team, M.score[1], M.score[0])) return
  const done = regularDone(s), f = done && finalOf(s)
  setTimeout(() => toast(f && f.mine ? t('finalIn') : t('placeNow', { n: myPlace(s) }), true), 900) // at the top: at the bottom it sat on the result buttons (PC)
  if (done) platform.track('season_regular', { lg, place: myPlace(s), final: !!(f && f.mine) })
}
const tmName = (id) => (id === 'me' ? 'MOCHI' : teamName(id))
function renderTable(lg) {
  const s = seasonOf(lg), f = finalOf(s), body = $('panelBody')
  $('panelTitle').textContent = t(LEAGUES[lg]) + ' · ' + t('season', { n: save.tier }) + (s.n > 1 ? ' · ' + t('round', { n: s.n }) : ''); $('panelClose').textContent = t('close'); body.className = 'list rank'
  const rows = table(s).map((r, k) => `<div class="rk${r.id === 'me' ? ' me' : ''}"><b>${k + 1}</b><span>${tmName(r.id)}</span><em>${t('wl', { w: r.w, l: r.l })}</em></div>`).join('')
  let foot = `<p class="tblNote">${t('gamesLeft', { n: 4 - Object.keys(s.mine).length })}</p>`
  if (f && f.mine) foot = `<p class="tblNote">${t('finalIn')}</p><button class="go" id="finalGo">${t('finalGo')}</button>`
  else if (f) foot = `<p class="tblNote">${t('finOut', { a: tmName(f.a), sa: f.sa, sb: f.sb, b: tmName(f.b) })}</p><button class="go" id="reSeason">${t('reSeason')}</button>`
  body.innerHTML = `<div class="rkList">${rows}</div>${foot}`
  body.querySelector('#finalGo')?.addEventListener('click', () => { audio.play('click'); $('panel').classList.add('hide'); startRun(f.rival, true) })
  body.querySelector('#reSeason')?.addEventListener('click', () => { audio.play('click'); save.season[lg] = newSeason(lg, s.n); writeSave(); $('panel').classList.add('hide'); showTitle() })
}
function toMap() { platform.message('gameplay_stopped'); hideAll(); $('banner').className = ''; hideCard(); game.state = 'title'; applyVolume(); showTitle() }
function pauseRun() { if (game.state !== 'run') return; game.state = 'pause'; aim.on = false; renderPause(); $('pause').classList.remove('hide'); platform.message('gameplay_stopped') }
function resumeRun() { if (game.state !== 'pause') return; platform.paused = false; audio.unlock(); $('pause').classList.add('hide'); game.state = 'run'; applyVolume(); last = performance.now(); platform.message('gameplay_started') }
// "one more inning" after a loss or a draw: a rewarded ad on a portal, free once per match on the web
function oneMore() {
  const give = () => { extend(M); hideAll(); $('hud').classList.remove('hide'); game.state = 'run'; mySet.bat.bat.visible = true; applyVolume(); beginHalf(); platform.message('gameplay_started'); platform.track('one_more', { team: rv.id }) }
  if (!platform.ready) { if (!game.freeMore) return; game.freeMore = false; give(); return }
  $('moreBtn').disabled = true
  platform.rewardedAd((ok) => { $('moreBtn').disabled = false; if (ok) give(); else toast(t('noAd')) })
}

function simulate(dt) {
  game.time += dt; game.pt += dt; game.frameDt += dt
  for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= game.time) { const f = timers[i].fn; timers.splice(i, 1); f() }
  const skip = game.skip; if (drill && drill.walk) stepWalk(dt)
  switch (game.phase) {
    case 'intro': if (drill) { if (game.pt > 1.6 || (skip && game.pt > 0.3)) drillBegin(); break } if (game.pt > 2.3 || (skip && game.pt > 0.4)) beginHalf(); break
    case 'half': if (game.pt > 1.5 || (skip && game.pt > 0.3)) { hideCard(); setPhase('up') } break
    case 'auto': if (game.pt > game.autoDur || (skip && game.pt > 0.3)) { hideCard(); game.prevOuts = 0; if (game.autoRes.next === 'over' || M.over) endMatch(); else beginHalf() } break
    case 'up': if (game.pt > 0.45 + (skip ? 0 : game.evHold)) { if (M.half === 1) startWindup(); else { setPhase('aim'); if (save.tutPitch < 2 && !(drill && drill.key === 'longtoss')) hint('hintPitch') } } break
    case 'toss': stepToss(dt); break
    case 'aim': stepAim(dt); break
    case 'gauge': stepGauge(dt); break
    case 'mywind': defSet.field.P.w = 0.3 + game.pt / 0.3 * 0.42; if (game.pt >= 0.3) myRelease(); break
    case 'windup': { const w = fl && fl.wait || 0; defSet.field.P.w = Math.max(0, game.pt - w) / 0.78 * 0.7; if (game.pt >= 0.78 + w) release(); break }
    case 'flight': stepFlight(dt); break
    case 'call': stepFan(dt); if (foul && !foul.held) { foul.vy -= K.G * dt; ball.x += foul.vx * dt; ball.y = Math.max(0.05, ball.y + foul.vy * dt); ball.z += foul.vz * dt } stepRunners(dt, 1.6); if (game.pt > game.callDur || (skip && game.pt > 0.3)) afterCall(); break
    case 'play': stepPlay(dt); break
    case 'post': stepRunners(dt, 3); if (game.pt > game.postDur || (skip && game.pt > 0.45)) endPA(); break
    case 'end': if (game.pt > 2.2 || (skip && game.pt > 0.6)) endRun(true); break
    case 'rain': if (game.pt > 2.7 || (skip && game.pt > 0.8)) endMatch(); break
  }
  game.skip = false
}

// the pitch spins on its real axis (four-seam backspin, curve topspin, slider gyro with the red dot, knuckle almost still): a batter can read it
const QUAT = ballG.quaternion.constructor, EULER = ballG.rotation.constructor // the trimmed three.js bundle does not export these two
const spinQ = new QUAT(), spinR = new QUAT(), spinA = new THREE.Vector3(), spinWv = new THREE.Vector3(), wobQ = new QUAT(), wobE = new EULER()
let spinOf = null, spinAng = 0
function spinBall(dt) {
  const p = fl.pitch, s = SPIN[p.type] || SPIN.fb
  if (spinOf !== p) { // a lefty's spin is the mirror: the axis (a turning arrow) keeps x and flips y and z
    spinOf = p; spinAng = Math.random() * 6.3; spinA.fromArray(SEAM_AXIS[s.seam]); spinWv.fromArray(s.w); if (p.hand === 'L') spinWv.set(spinWv.x, -spinWv.y, -spinWv.z)
    spinQ.setFromUnitVectors(spinA, spinWv.normalize())
  }
  spinAng += dt * s.rps * Math.PI * 2
  ballG.quaternion.copy(spinQ).multiply(spinR.setFromAxisAngle(spinA, spinAng))
  if (s.wob) ballG.quaternion.premultiply(wobQ.setFromEuler(wobE.set(Math.sin(fl.t * 9) * 0.4, Math.sin(fl.t * 6.3 + 1) * 0.35, Math.sin(fl.t * 4.1) * 0.2)))
}
// ---------------------------------------------------------------- every frame: poses, ball, effects
function animate(dt, raw) {
  for (const k of kids) {
    if (!k.root.visible) continue
    switch (k.job) {
      case 'ready': POSE.ready(k, dt); break
      case 'run': POSE.run(k, dt); break
      case 'cheer': POSE.cheer(k, dt); break
      case 'sad': POSE.sad(k, dt); break
      case 'reach': POSE.reach(k, dt, 1); break
      case 'dive': POSE.dive(k, dt, k.w); break
      case 'leap': POSE.leap(k, dt, k.w); break
      case 'slide': POSE.slide(k, dt, k.w); break
      case 'throw': POSE.throw(k, dt, k.w); break
      case 'bat': { if (k.sw >= 0) k.sw += dt; const L = k.swLead || 0.05, s = k.sw < 0 ? -1 : k.sw < L ? (k.sw / L) ** 1.6 * 0.42 : Math.min(1, 0.42 + (k.sw - L) / 0.26 * 0.58); POSE.bat(k, dt, s); break }
      case 'pitch': { let w = k.w; if (game.phase === 'flight' && fl && !fl.mine) w = Math.min(1, 0.7 + fl.t / 0.3 * 0.3); else if (game.phase !== 'windup' && game.phase !== 'mywind') w = -1; POSE.pitch(k, dt, w); break }
      case 'crouch': k.pop = Math.max(0, k.pop - dt * 5); POSE.crouch(k, dt, -k.mx, k.my, k.pop); break
      case 'ump': if (k.call > 0) k.call = Math.min(1.2, k.call + dt / 0.9); if (k.call >= 1.2) k.call = 0; POSE.ump(k, dt, Math.min(1, k.call)); break
      default: POSE.idle(k, dt)
    }
  }
  // ball: bigger when far so it reads, a soft shadow under it
  if (ballG.visible) {
    ballG.position.copy(ball); const d = ball.distanceTo(camera.position); ballG.scale.setScalar(Math.max(1.3, Math.min(3.4, d / 8))) // never tiny: the seams must read near the plate too
    if (fl && fl.pitch && game.phase === 'flight') spinBall(dt); else if (game.phase !== 'call' || foul) { ballG.rotation.x += dt * 20; ballG.rotation.z += dt * 9 }
    ballShadow.visible = true; ballShadow.position.set(ball.x, 0.025, ball.z); const s = Math.max(0.06, 0.16 - ball.y * 0.004) * ballG.scale.x; ballShadow.scale.set(s, 1, s)
  } else ballShadow.visible = false
  impactT += raw; if (impactT < 0.3) { impact.visible = true; impact.scale.setScalar(0.1 + impactT * 5); impact.material.opacity = 0.9 * (1 - impactT / 0.3); impact.lookAt(camera.position) } else impact.visible = false
  if (mittMark.visible) mittMark.scale.setScalar(1 + Math.sin(game.time * 7) * 0.07)
  dotMark.visible = !!(drill && drill.key === 'track' && drill.dot && ballG.visible && game.phase === 'flight')
  if (dotMark.visible) { const sc = ballG.scale.x; dotMark.position.copy(ball).addScaledVector(dotV.copy(camera.position).sub(ball).normalize(), 0.06 * sc); dotMark.scale.setScalar(sc * (drill.dot === 2 ? 0.045 : 0.024)); dotMark.lookAt(camera.position) }
  zone.visible = game.state === 'run' && !(drill && drill.key === 'longtoss') && (game.phase === 'up' || game.phase === 'aim' || game.phase === 'gauge' || game.phase === 'windup' || game.phase === 'flight' || game.phase === 'call' || game.phase === 'half')
  if (ring.visible) ring.lookAt(camera.position.x, ring.position.y, camera.position.z)
  if (game.slowT > 0) { game.slowT -= raw; if (game.slowT <= 0) game.slow = 1 }
  game.shake *= Math.exp(-9 * raw)
  stepParts(dt); stadium.update(dt, camera.position); stepCamera(raw); stadium.sb.visible = boardClear(stadium.sb.visible ? 3 : 14)
}

// ---------------------------------------------------------------- input
const view = $('view')
// a finger down on the aim: the grip card steps aside while it aims (a pitch button brings it back)
view.addEventListener('pointerdown', (e) => {
  audio.unlock(); if (game.state !== 'run' || game.auto) return
  game.taps = (game.taps || 0) + 1 // play_check: taps the match took (a swing, the gauge, an aim, a skip)
  if (game.phase === 'flight' && fl && !fl.mine) swing()
  else if (game.phase === 'gauge') { if (aim.g.t > 0.12) stopGauge() }
  else if (game.phase === 'aim') { $('grip').classList.add('hide'); aim.on = true; aim.t = 0; aim.id = e.pointerId; aimAt(e.clientX, e.clientY, e.pointerType === 'touch'); try { view.setPointerCapture(e.pointerId) } catch {} }
  else if (game.phase !== 'windup' && game.phase !== 'play' && game.phase !== 'up') game.skip = true
  else if (game.phase === 'play' && pl && pl.t > 1.2) { pl.t = Math.max(pl.t, Math.max(pl.play.tEnd, pl.tB + 0.25) - 0.05); for (const r of runners) if (!r.out) r.s = Math.max(r.s, r.to - 0.05) }
})
// play_check probe (play_check/README.md): a timing game, the value moves only with the player's taps
window.__playType = 'tap'
window.__play = () => (game.state === 'run' && !game.auto ? game.taps || 0 : null)
view.addEventListener('pointermove', (e) => { if (aim.on && game.phase === 'aim' && e.pointerId === aim.id) aimAt(e.clientX, e.clientY, e.pointerType === 'touch') })
const letGo = (e) => { if (!aim.on || game.phase !== 'aim' || game.state !== 'run' || e.pointerId !== aim.id) return; startGauge() }
view.addEventListener('pointerup', letGo); view.addEventListener('pointercancel', () => { aim.on = false })
$('pitches').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { audio.unlock(); audio.play('click'); selectType(b.dataset.type); writeSave(); if ((game.phase === 'aim' || game.phase === 'up') && !drill) $('grip').classList.remove('hide') } })
addEventListener('keydown', (e) => {
  if (game.state !== 'run') { if (e.code === 'Escape' && game.state === 'pause') resumeRun(); return }
  if (e.code === 'Space') { e.preventDefault(); if (game.phase === 'flight') swing(); else if (game.phase === 'gauge') stopGauge(); else game.skip = true }
  else if (e.code === 'Escape' || e.code === 'KeyP') pauseRun()
  else if (/^Digit[1-8]$/.test(e.code)) selectType(TYPES[+e.code.slice(5) - 1])
})

// ---------------------------------------------------------------- screens
function hideAll() { for (const id of ['title', 'result', 'panel', 'pause', 'hud', 'train', 'pick', 'perk']) $(id).classList.add('hide'); camera.clearViewOffset() }
const totalStars = (n) => TEAMS.reduce((s, tm) => s + (tierOf(n).stars[tm.id] || 0), 0), totalGold = (n) => TEAMS.reduce((s, tm) => s + (tierOf(n).gold[tm.id] || []).length, 0)
const allStars = () => { let s = 0; for (let n = 1; n <= tierTop(); n++) s += totalStars(n); return s } // goals and the ranking count every season
const badgeStyle = (tm) => `background:linear-gradient(135deg, ${hex(tm.look.cap)} 0 52%, ${hex(tm.look.trim === tm.look.cap ? tm.look.jersey : tm.look.trim)} 52%)`
function showTitle() {
  if (!save.role) return showPick()
  hideAll(); $('title').classList.remove('hide'); game.state = 'title'
  $('starTotal').textContent = totalStars(); $('goldTotal').textContent = totalGold(); renderTiers(); $('goalBtn').classList.toggle('dot', GOALS.some(goalReady))
  while (save.sel > 0 && !isOpen(save.sel)) save.sel--
  const map = $('map'), W = map.clientWidth || 360, STEP = 112, HEAD = 56
  let y = 14, html = '', pts = []
  TEAMS.forEach((tm, i) => {
    if (i === 0 || tm.lg !== TEAMS[i - 1].lg) { const s = seasonOf(tm.lg), f = finalOf(s), played = Object.keys(s.mine).length, cup = (save.cup || [])[tm.lg]; html += `<button class="lgHead l${tm.lg + 1}${f && f.mine ? ' fin' : ''}" data-lg="${tm.lg}" style="top:${y}px">${t(LEAGUES[tm.lg])}${f && f.mine ? ' · ' + t('final') : played ? ' · ' + t('place', { n: myPlace(s) }) : ''}${cup ? ' · 🏆' + cup : ''}</button>`; y += HEAD }
    const x = W / 2 + Math.sin(i * 1.15 + 0.4) * Math.min(120, W * 0.3), open = isOpen(i), st = cs()[tm.id] || 0, gd = (cg()[tm.id] || []).length
    const now = open && !st && (i === 0 || cs()[TEAMS[i - 1].id])
    pts.push([x, y + 36])
    html += `<button class="node${open ? '' : ' lock'}${tm.boss ? ' boss' : ''}${i === save.sel ? ' sel' : ''}${now ? ' now' : ''}" data-i="${i}" style="left:${x}px;top:${y}px"><span class="badge" style="${badgeStyle(tm)}">${open ? tm.abbr : '<i></i>'}</span><small>${teamName(i)}</small><span class="st">${[0, 1, 2].map((k) => `<i class="${k < st ? 'on' : ''}"></i>`).join('')}${'<i class="g"></i>'.repeat(gd)}</span></button>`
    y += STEP + (tm.boss ? 14 : 0)
  })
  map.style.height = y + 10 + 'px'
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(0) + ' ' + p[1].toFixed(0)).join(' ')
  map.innerHTML = `<svg viewBox="0 0 ${W} ${y + 10}" preserveAspectRatio="none"><path d="${d}" fill="none" stroke="#2b2438" stroke-width="16" stroke-linecap="round" stroke-linejoin="round" opacity=".35"/><path d="${d}" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 16"/></svg>` + html
  renderSel()
  const cur = map.querySelector('.node.sel'); if (cur) $('mapScroll').scrollTop = Math.max(0, cur.offsetTop - 150)
  audio.music(true); applyVolume(); perkCheck()
}
// 12-13 the season row over the map: Season 1 .. the highest open one, then the next one locked with its rule (CLEAR n / 12)
function renderTiers() {
  const top = tierTop(), row = $('tierRow'); let h = ''
  for (let n = 1; n <= top; n++) h += `<button class="tier${n === save.tier ? ' on' : ''}" data-t="${n}">${t('season', { n })}</button>`
  row.innerHTML = h + `<button class="tier lock" data-t="0"><i class="lk"></i>${t('season', { n: top + 1 })}<small>${t('tierLock', { n: clearedIn(top), m: TEAMS.length })}</small></button>`
  $('title').dataset.tier = Math.min(4, save.tier); const on = row.querySelector('.on'); if (on) row.scrollLeft = Math.max(0, on.offsetLeft - 60)
}
$('tierRow').addEventListener('click', (e) => {
  const b = e.target.closest('.tier'); if (!b) return; audio.unlock()
  if (b.classList.contains('lock')) { audio.play('deny'); toast(t('tierLockT', { s: tierTop() })); return }
  const n = +b.dataset.t; if (n === save.tier) return
  audio.play('click'); save.tier = n; save.sel = Math.max(0, TEAMS.findIndex((tm, k) => isOpen(k) && !cs()[tm.id])); writeSave(); showTitle(); platform.track('season_pick', { n })
})
function renderSel() {
  const i = save.sel, tm = TEAMS[i], st = cs()[tm.id] || 0
  $('sel').innerHTML = `<b>${teamName(i)}</b><div class="chips">${tm.traits.map((x) => `<span class="${x === 'tBoss' || x === 'tNight' || x === 'tRain' || x === 'tMagic' ? 'warn' : ''}">${t(x)}</span>`).join('')}<span>${tm.pit.v * 10 | 0} ${t('kmh')}</span>${tm.boss && meanF(save.train) > 0 ? `<span class="warn">${t('tKingsTr')}</span>` : ''}</div>`
  // 12-05 my player: pitcher Lv · batter Lv · both, and the xp bar of the one(s) I play (mock ②)
  const r = save.role, xpRow = (sd) => { const L = levelOf(save.xp[sd]); const pk = PERK_KEYS[sd].filter((k) => save.perks[sd][k]).map((k) => `<em title="${t('pk_' + sd + '_' + k)}">${PERKS[sd][k].ico}<sub>${save.perks[sd][k]}</sub></em>`).join('') || `<em class="none">${t('pkNone')}</em>`; return `<div class="xpRow ${sd}"><small>${t('xpOf', { r: t(sd === 'pit' ? 'roleP' : 'roleB') })} ${L.cur} / ${L.need}<b class="pks">${pk}</b></small><span><i style="width:${Math.round(L.cur / L.need * 100)}%"></i></span></div>` }
  $('sel').insertAdjacentHTML('beforeend', `<div class="me"><span class="mel">${t('myPl')}</span><div class="seg">${['pit', 'bat', 'both'].map((x) => `<button data-r="${x}" class="${x === r ? 'on' : ''}">${x === 'both' ? t('roleBoth') : t(x === 'pit' ? 'roleP' : 'roleB') + ` <small>Lv.${levelOf(save.xp[x]).lv}</small>`}</button>`).join('')}</div>${sidesOf(r).map(xpRow).join('')}</div>`)
  // 12-05 the season final waits for this league: the big button plays it (the league head says so too, but the map scrolls away from it)
  { const f = finalOf(seasonOf(TEAMS[save.sel].lg)); game.finSel = f && f.mine ? f.rival : -1 }
  $('playBtn').textContent = game.finSel >= 0 ? t('finalGo') : t('play'); $('playBtn').classList.toggle('fin', game.finSel >= 0); $('trBtnT').textContent = t(r === 'pit' ? 'trainP' : r === 'bat' ? 'trainB' : 'tr_ground'); $('trBtnC').textContent = save.coins
  $('map').querySelectorAll('.node').forEach((n) => n.classList.toggle('sel', +n.dataset.i === i))
}
$('map').addEventListener('click', (e) => {
  const h = e.target.closest('.lgHead'); if (h) { audio.unlock(); audio.play('click'); renderTable(+h.dataset.lg); $('panelBody').scrollTop = 0; $('panel').classList.remove('hide'); return }
  const n = e.target.closest('.node'); if (!n) return
  audio.unlock(); const i = +n.dataset.i
  if (!isOpen(i)) { audio.play('deny'); toast(t('locked')); return }
  audio.play('click'); save.sel = i; writeSave(); renderSel()
})
$('sel').addEventListener('click', (e) => { const b = e.target.closest('.seg button'); if (!b) return; audio.unlock(); audio.play('click'); setRole(b.dataset.r); renderSel() })
function setRole(r) { save.role = r; if (r !== 'both') save.trTab = r; writeSave(); platform.track('role', { role: r }) }
// the first time: who will you raise? two cards with my own kid (pictures taken from the real scene), or both (mock ①)
let shots = null
function kidShots() {
  if (shots) return shots
  // the trimmed three.js has no render target: draw on the screen canvas at the card's size and copy it at once (same task, the buffer is still there)
  const W = 300, H = 360, cam2 = new THREE.PerspectiveCamera(24, W / H, 0.1, 300), cv = document.createElement('canvas'), cx = cv.getContext('2d'), pr = renderer.getPixelRatio()
  cv.width = W; cv.height = H; shots = {}; renderer.setPixelRatio(1); renderer.setSize(W, H, false)
  const vis = kids.map((k) => k.root.visible); kids.forEach((k) => { k.root.visible = false }); const uv = ump.root.visible; ump.root.visible = false
  const marks = [zone, ...heat, ring, reticle, landMark, ballG, ballShadow], mv = marks.map((o) => o.visible); marks.forEach((o) => { o.visible = false }) // the strike zone draws over everything
  stadium.setTheme('day', MINE.look)
  for (const [role, k] of [['pit', mySet.field.P], ['bat', mySet.bat]]) {
    const p0 = k.root.position.clone(), r0 = k.root.rotation.y, s0 = k.root.scale.clone()
    k.root.visible = true; k.root.position.set(0, 0, 0); k.root.scale.set(1, 1, 1); k.root.rotation.y = role === 'pit' ? 0.25 : 0.55; setMood(k, 'happy'); k.t = 0
    if (role === 'pit') POSE.pitch(k, 0, -1); else { if (k.bat) k.bat.visible = true; POSE.bat(k, 0, -1) }
    cam2.position.set(0.15, 0.95, 3.6); cam2.lookAt(0, 0.66, 0); scene.updateMatrixWorld(true)
    renderer.render(scene, cam2); cx.drawImage(renderer.domElement, 0, 0, W, H); shots[role] = cv.toDataURL('image/jpeg', 0.85)
    k.root.visible = false; k.root.position.copy(p0); k.root.rotation.y = r0; k.root.scale.copy(s0)
  }
  kids.forEach((k, i) => { k.root.visible = vis[i] }); ump.root.visible = uv; marks.forEach((o, i) => { o.visible = mv[i] }); renderer.setPixelRatio(pr); resize()
  return shots
}
function showPick() {
  hideAll(); $('pick').classList.remove('hide'); game.state = 'pick'
  const sh = kidShots(), chips = (sd) => SIDE_STATS[sd].map((x) => `<span>${t('st_' + x)}</span>`).join('')
  $('pickImgP').src = sh.pit; $('pickImgB').src = sh.bat; $('pickTitle').textContent = t('pickTitle')
  $('pickP').textContent = t('roleP'); $('pickP1').textContent = t('pickP1'); $('pickP2').textContent = t('pickP2'); $('pickPc').innerHTML = chips('pit')
  $('pickB').textContent = t('roleB'); $('pickB1').textContent = t('pickB1'); $('pickB2').textContent = t('pickB2'); $('pickBc').innerHTML = chips('bat')
  $('pickBoth').textContent = t('pickBoth'); audio.music(true); applyVolume()
}
$('pick').addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (!b) return; audio.unlock(); audio.play('click'); setRole(b.dataset.r); showTitle() })
$('playBtn').addEventListener('click', () => { audio.unlock(); audio.play('click'); const i = save.sel, f = game.finSel; platform.interstitial(() => (f >= 0 ? startRun(f, true) : startRun(i))) })

// 12-13 traits (perks.js): every new Lv owes one card; three cards, one tap takes one (Lv.1 → MAX 3). Shown over the result, the map or the training ground.
const perkLine = (sd, k) => { const P = PERKS[sd][k], e = []; if (P.win) e.push(t('pe_win', { n: Math.round(P.win * 100) })); if (P.pow) e.push(t('pe_pow', { n: Math.round(P.pow * 100) })); if (P.gold) e.push(t('pe_gold', { n: Math.round(P.gold * 100) })); if (P.v) e.push(t('pe_v', { n: +(P.v * 100).toFixed(1) })); if (P.brk) e.push(t('pe_brk', { n: Math.round(P.brk * 100) })); return t('pw_' + sd + '_' + k) + ' · ' + e.join(' · ') }
const perkOwedOf = (sd) => perkDeal(sd, save.perks[sd]).length ? perksOwed(levelOf(save.xp[sd]).lv, save.perks[sd]) : 0
function perkCheck() {
  if (!$('perk').classList.contains('hide')) return
  const sd = sidesOf(save.role || 'both').find((x) => perkOwedOf(x) > 0); if (!sd) return
  const have = save.perks[sd], owed = perkOwedOf(sd)
  $('pkTitle').textContent = t('lvUp', { r: t(sd === 'pit' ? 'roleP' : 'roleB'), n: levelOf(save.xp[sd]).lv }); $('pkSub').textContent = t('pkPick') + (owed > 1 ? ' · ' + t('pkLeft', { n: owed }) : '')
  $('pkCards').innerHTML = perkDeal(sd, have).map((k) => `<button class="pkc ${sd}" data-k="${k}"><i>${PERKS[sd][k].ico}</i><b>${t('pk_' + sd + '_' + k)}</b><span class="lv">${have[k] ? `Lv.${have[k]} → ${have[k] + 1 >= 3 ? 'MAX' : 'Lv.' + (have[k] + 1)}` : 'NEW'}</span><small>${perkLine(sd, k)}</small></button>`).join('')
  $('perk').dataset.sd = sd; $('perk').classList.remove('hide'); audio.play('star', 1, 1.25)
}
$('pkCards').addEventListener('click', (e) => {
  const b = e.target.closest('[data-k]'), sd = $('perk').dataset.sd; if (!b || !sd) return
  audio.unlock(); audio.play('gold'); save.perks[sd][b.dataset.k] = (save.perks[sd][b.dataset.k] || 0) + 1; writeSave(); platform.track('perk', { side: sd, key: b.dataset.k, lv: save.perks[sd][b.dataset.k] })
  $('perk').classList.add('hide'); if (game.state === 'title') renderSel(); setTimeout(perkCheck, 260)
})
// 12-13 the next match: a waiting league final first, then the first open team with no star yet, then (all cleared) the team with the fewest stars
function nextMatch() {
  const f = rv && rv.lg !== undefined && finalOf(seasonOf(rv.lg)); if (f && f.mine) return { i: f.rival, fin: true }
  let i = TEAMS.findIndex((tm, k) => isOpen(k) && !cs()[tm.id])
  if (i < 0 && tierTop() > save.tier) return { i: TEAMS.findIndex((tm) => !tierOf(save.tier + 1).stars[tm.id]), fin: false, tier: save.tier + 1 } // all cleared: the next season
  if (i < 0) { let lo = 9; TEAMS.forEach((tm, k) => { const st = cs()[tm.id] || 0; if (st < lo) { lo = st; i = k } }) }
  return { i, fin: false }
}
// what a win opens: the cup, the next star's rule, a new league, a new ballpark (a weather not seen yet) or the next team
function unlockOf(nx) {
  const i = nx.i, tm = TEAMS[i], st = tierOf(nx.tier || save.tier).stars[tm.id] || 0
  if (nx.tier) return t('tierNew', { k: tierCoins(nx.tier) })
  if (nx.fin) return t('nxCup', { n: SEASON.prize(tm.lg) })
  if (st) return st < 3 ? t('nxStar', { s: t(['starWin', 'star3', 'starShut'][st]) }) : ''
  const j = i + 1; if (j >= TEAMS.length) return t('nxTier', { n: save.tier + 1 })
  if (isOpen(j)) return ''
  const nt = TEAMS[j]
  if (nt.lg !== tm.lg) return t('nxLg', { x: t(LEAGUES[nt.lg]) })
  return t(TEAMS.some((x, k) => k <= i && x.theme === nt.theme) ? 'nxTeam' : 'nxPark', { x: teamName(j) })
}
function showResult(s, old, coins = 0) {
  hideAll(); $('result').classList.remove('hide')
  const win = M.result === 'win', n = M.line[0].length
  $('resTitle').textContent = t(M.result); $('resTitle').className = win ? '' : 'lose'
  const note = M.rain ? t('rainCold') : M.mercy ? t('mercy') : M.gold.walkoff && win ? t('walkoff') : win && s.stars > old ? t('newBest') : ''
  $('resNote').textContent = note; $('resNote').classList.toggle('hide', !note)
  $('resA').textContent = rv.abbr; $('resA').style.background = hex(rv.look.cap); $('resB').textContent = MINE.abbr; $('resB').style.background = hex(MINE.look.cap)
  $('resSA').textContent = M.score[0]; $('resSB').textContent = M.score[1]
  const row = (name, l, tot, cls) => `<div class="${cls}"><span class="n" style="${cls ? '' : 'background:' + name[1]}">${name[0]}</span>${Array.from({ length: n }, (_, i) => `<span>${cls ? i + 1 : l[i] ?? '-'}</span>`).join('')}<span class="${cls ? '' : 'r'}">${tot}</span></div>`
  const tb = $('resTable'); tb.style.setProperty('--n', n)
  tb.innerHTML = row(['', ''], [], 'R', 'h') + row([rv.abbr, hex(rv.look.cap)], M.line[0], M.score[0], '') + row([MINE.abbr, hex(MINE.look.cap)], M.line[1], M.score[1], '')
  $('resStars').innerHTML = ['starWin', 'star3', 'starShut'].map((k, i) => `<div class="${i < s.stars ? 'on' : ''}${i === s.stars - 1 ? ' cur' : ''}" style="--d:${0.25 + i * 0.25}s"><i class="s"></i><small>${t(k)}</small></div>`).join('')
  $('resGold').innerHTML = [['slam', 'gSlam'], ['kside', 'gKside'], ['walkoff', 'gWalkoff'], ['clutch', 'gClutch']].map(([k, key]) => `<span class="${s.gold.includes(k) ? 'on' : ''}">${t(key)}</span>`).join('')
  for (let i = 0; i < s.stars; i++) setTimeout(() => audio.play('star', 1, 1 + i * 0.12), 250 + i * 250)
  if (s.gold.length) setTimeout(() => audio.play('gold'), 1100)
  $('resCoinN').textContent = t('tr_coin', { n: coins }); $('resCoins').classList.toggle('hide', !coins); if (coins) setTimeout(() => audio.play('score'), 1250)
  // coins x2: a rewarded ad the player chooses, once per match; on a page with no ads the button is not there
  const x2 = $('coinAd'); x2.classList.toggle('hide', !coins || !platform.ready); x2.disabled = game.x2; x2.dataset.n = coins; x2.innerHTML = game.x2 ? t('coinX2done') : `<i>${t('adTag')}</i>${t('coinX2')}`
  $('resTrain').textContent = t('tr_ground')
  // 12-13 the next match (TIMELINE 12-13 "1,2,3,4"): who is next, his stars, what a win opens; the big button plays it at once, the map is a small button
  const nx = game.next = nextMatch(), ntm = TEAMS[nx.i], nT = tierOf(nx.tier || save.tier), nst = nT.stars[ntm.id] || 0
  $('nxHead').textContent = (nx.tier ? t('season', { n: nx.tier }) + ' · ' : '') + t(nx.fin ? 'final' : 'nxHead'); $('nxBadge').textContent = ntm.abbr; $('nxBadge').setAttribute('style', badgeStyle(ntm)); $('nxName').textContent = teamName(nx.i)
  $('nxSt').innerHTML = [0, 1, 2].map((k) => `<i class="${k < nst ? 'on' : ''}"></i>`).join('') + '<i class="g"></i>'.repeat(Math.min(4, (nT.gold[ntm.id] || []).length))
  $('nxWin').textContent = unlockOf(nx)
  $('nextBtn').textContent = nx.fin ? t('finalGo') : t('nextGame')
  $('retryBtn').textContent = t('retry'); $('retryBtn').classList.toggle('hide', nx.i === game.team && !nx.fin); $('mapBtn').textContent = t('map'); $('mapBtn').classList.remove('hide')
  const more = !win && M.inning < M.reg + K.EXTRA + 2 && !M.mercy && !M.rain && (platform.ready || game.freeMore)
  $('moreBtn').classList.toggle('hide', !more); $('moreBtn').textContent = t('oneMore')
  setTimeout(() => { if (game.state === 'over') perkCheck() }, 1700) // a new Lv: the trait cards after the stars
}
$('nextBtn').addEventListener('click', () => { audio.play('click'); const nx = game.next || nextMatch(); if (nx.tier) save.tier = nx.tier; if (!nx.fin) save.sel = nx.i; writeSave(); platform.interstitial(() => startRun(nx.i, nx.fin)) })
$('retryBtn').addEventListener('click', () => { audio.play('click'); const i = game.team; platform.interstitial(() => startRun(i)) })
$('mapBtn').addEventListener('click', () => { audio.play('click'); toMap() })
$('moreBtn').addEventListener('click', () => { audio.play('click'); oneMore() })
$('coinAd').addEventListener('click', () => {
  const b = $('coinAd'), n = +b.dataset.n || 0; if (b.disabled || game.x2 || !n) return
  audio.play('click'); b.disabled = true
  platform.rewardedAd((ok) => {
    if (!ok) { b.disabled = false; toast(t('noAd')); return }
    game.x2 = true; save.coins += n; writeSave(); audio.play('score'); $('resCoinN').textContent = t('tr_coin', { n: n * 2 }); b.textContent = t('coinX2done'); platform.track('coins_x2', { coins: n })
  })
})
$('resTrain').addEventListener('click', () => { audio.play('click'); showHub() })

// ---------------------------------------------------------------- the training ground: six drills on the match's own controls (rules in train.js, numbers in BALANCE.md '훈련')
let drill = null
const DRILL_BAT = 2 // my number 3 takes the batting drills (tools/drills.mjs the same)
const NO_DEF = { rng: 0.02, arm: 1 } // nobody fields in a drill: the ball carries where it carries
const PRACTICE = { ...TEAMS[0].look, cap: 0x8a93a6, jersey: 0xe9edf2, trim: 0x5d6678, pants: 0xcfd5de, extra: '' } // the coach and the partner wear practice grey
const drillSweep = () => { const k = drill.key, i = drill.i; return k === 'bullpen' ? bullpenSweep(i) : k === 'longtoss' ? ltSweep(i) : spinSweep(i) }
const drillCost = (k) => costOf(save.train[DRILLS[k].stat], !save.trDone.includes(k))
// why a drill can't start now ('' = it can)
function drillBlock(k) { const D = DRILLS[k], p = save.train[D.stat]; return D.arm && save.armRest ? 'tr_rest' : p >= PMAX ? 'tr_max' : p >= trCap() ? 'tr_capped' : save.coins < drillCost(k) ? 'poor' : '' }
// the marks: the mitt to hit (a pulsing ring), where a breaking ball starts, the colour dot on a tracking ball, the distance flags
// the mitt: a bright spot the size of the 3-point catch (0.06 m) and a ring the size of the 2-point one (0.15 m)
const mittMark = new THREE.Group(); mittMark.visible = false; scene.add(mittMark)
for (const [g, c, o] of [[new THREE.CircleGeometry(0.06, 24), 0xff7a2a, 0.6], [new THREE.RingGeometry(0.052, 0.068, 28), 0xffffff, 1], [new THREE.RingGeometry(0.138, 0.156, 36), 0xff7a2a, 0.85]]) { const m = new THREE.Mesh(g, zMat(c, o)); m.renderOrder = 8; mittMark.add(m) }
const startMark = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.068, 28), zMat(0xffffff, 0.9)); startMark.renderOrder = 8; startMark.visible = false; scene.add(startMark)
const dotMark = new THREE.Mesh(new THREE.CircleGeometry(1, 20), zMat(0x2fd06a, 1)); dotMark.renderOrder = 10; dotMark.visible = false; scene.add(dotMark)
const dotV = new THREE.Vector3()
let flags = null
function buildFlags() {
  flags = new THREE.Group(); scene.add(flags)
  const pole = basic(0xffffff, { fog: false }), cols = ['#7dff8a', '#ffd23a', '#ff8fa0']
  BP_FLAGS.forEach((d, i) => {
    const a = [-0.32, 0, 0.32][i], g = new THREE.Group(); g.position.set(Math.sin(a) * d, 0, -Math.cos(a) * d); g.rotation.y = -a
    const p = new THREE.Mesh(BOX, pole); p.scale.set(0.16, 3.6, 0.16); p.position.y = 1.8; g.add(p)
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d')
    c.fillStyle = cols[i]; c.fillRect(0, 0, 256, 128); c.lineWidth = 12; c.strokeStyle = '#2b2438'; c.strokeRect(6, 6, 244, 116)
    c.font = '900 74px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2b2438'; c.fillText(Math.round(d * TR.DIST) + ' m', 128, 68)
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), basic(0xffffff, { map: tx, side: THREE.DoubleSide, fog: false })); f.position.set(1.38, 2.9, 0); g.add(f)
    g.userData.fan = [g.position.clone(), g.rotation.y]; flags.add(g)
  })
}
// long toss: the same 70 · 85 · 100 m flags stand beside the throw line (the marks you pass on the way out)
function placeFlags(line) {
  flags.children.forEach((g, i) => { if (line) { g.position.set(i === 1 ? -4.4 : 2.6, 0, -BP_FLAGS[i]); g.rotation.y = 0 } else { g.position.copy(g.userData.fan[0]); g.rotation.y = g.userData.fan[1] } })
}
function startDrill(key, force = false) {
  const why = force ? '' : drillBlock(key)
  if (why) { audio.play('deny'); toast(t(why === 'tr_rest' ? 'tr_rest_t' : why)); return }
  const D = DRILLS[key], base = rivalSide(0)
  hideAll(); if (rvSet) dropSet(rvSet)
  rv = { ...base, id: 'practice', abbr: 'PRC', look: PRACTICE, boss: false, theme: 'day', traits: [], ring: key === 'track' ? 0 : 9, win: winKOf(playP()), pit: key === 'track' ? { ...TRACK_PIT, hand: 'R' } : { ...base.pit, hand: 'R' } }
  applyTraining(); rvSet = makeSet(rv.look, rv); M = newMatch(rv, me); stadium.setTheme('day', rv.look)
  drill = { key, D, i: 0, score: 0, cost: force ? 0 : drillCost(key), ltD: LT.d0, d: LT.d0, tx: 0, ty: K.ZY, q: null, pend: null, toss: null, dot: 0, mate: null }
  M.half = D.side === 'bat' ? 1 : 0; M.at[1] = DRILL_BAT
  $('hud').classList.remove('hide'); $('hud').classList.add('drill'); setupHud(); hint('')
  $('mood').classList.add('hide'); fanHide(); if (game.mgr) game.mgr.on = 0
  game.state = 'run'; game.np = [0, 0]; game.no = [0, 0]; game.gs = { perfect: 0, good: 0, miss: 0 }; game.prevOuts = 0; game.t0 = game.time; aim.last = ''; aim.rep = 0; timers.length = 0; fl = pl = foul = null
  if (key !== 'spin') aim.type = 'fb'
  $('drillTip').textContent = t('tip_' + key); drillHud()
  setSides(); ump.root.visible = false; for (const h of heat) h.visible = false; camMode(M.half ? 'bat' : 'pov'); setPhase('intro')
  card(t('tr_' + key), t('tip_' + key), M.half === 1); audio.play('intro'); stadium.cheer = 0.2
  audio.unlock(); applyVolume(); last = performance.now()
  platform.message('gameplay_started'); platform.track('drill_start', { drill: key }); window.kvCount?.('drill')
}
function drillHud() {
  $('dName').textContent = t('tr_' + drill.key); $('dScore').textContent = drill.key === 'bp' || drill.key === 'longtoss' ? drill.score + ' m' : drill.score
  $('dDots').innerHTML = Array.from({ length: drill.D.n }, (_, i) => `<i class="${i < drill.i ? 'u' : i === drill.i ? 'c' : ''}"></i>`).join('')
}
const drillCam = () => M.half ? 'bat' : drill.key === 'longtoss' ? 'lt' : 'pov'
function drillBegin() { hideCard(); setSides(); batterIn(); drillSet(); camMode(drillCam()); setPhase('up') }
function drillNext() {
  if (drill.i >= drill.D.n) return drillDone()
  pl = fl = foul = null; game.slow = 1; batterIn(); drillSet(); camMode(drillCam(), drill.key === 'longtoss'); setPhase('up')
}
// before each ball: the mitt, the partner, who stands where
function drillSet() {
  const k = drill.key, i = drill.i, F = defSet.field
  M.balls = M.strikes = M.outs = 0; M.bases = [null, null, null]; runners = []
  ump.root.visible = false; for (const h of heat) h.visible = false
  mittMark.visible = startMark.visible = dotMark.visible = false
  if ((k === 'bp' || k === 'longtoss') && !flags) buildFlags(); if (flags) { flags.visible = k === 'bp' || k === 'longtoss'; placeFlags(k === 'longtoss') }
  if (M.half === 1) { if (k !== 'track') for (const key in F) if (key !== 'P' && key !== 'C') F[key].root.visible = false; return } // the coach throws, nobody fields
  offSet.bat.root.visible = false; useZone(null); zone.scale.y = 1; zone.position.y = 0 // nobody at the plate: the plain zone
  if (k === 'longtoss') {
    for (const f of Object.values(F)) f.root.visible = false
    const d = drill.d = drill.ltD, m = drill.mate = rvSet.field.SS; drill.walk = null
    m.root.visible = true; m.root.position.set(0, 0, -d / TR.DIST); m.root.rotation.y = 0; m.job = 'ready'; setMood(m, 'happy')
    const e = $('speed'); e.textContent = d + ' m'; e.classList.add('on'); clearTimeout(speedT)
    return
  }
  if (k === 'spin') {
    aim.type = spinType(i); showGrip(aim.type); [drill.tx, drill.ty] = spinMitt(aim.type, save.hand)
    const f = makePitch(aim.type, myPit.v, drill.tx, drill.ty, myPit.brk, 0.2, save.hand); startMark.position.set(drill.tx - f.bx, drill.ty - f.by, -0.012); startMark.visible = true
  } else [drill.tx, drill.ty] = bullpenMitt(i)
  mittMark.position.set(drill.tx, drill.ty, -0.012); mittMark.visible = true; F.C.mx = drill.tx; F.C.my = drill.ty - K.ZY
}
// a ball reached the mitt (pitching drills, pitch tracking, a miss or a take in the batting drills)
function drillBall(p) {
  const k = drill.key; let pts = 0, word
  if (k === 'bullpen' || k === 'spin') { pts = k === 'spin' ? scoreSpin(fl.cls, p.cx, p.cy, drill.tx, drill.ty) : scoreMitt(p.cx, p.cy, drill.tx, drill.ty); word = t(['ball', 'strike', 'good', 'pop'][pts]); speedTag(p) }
  else if (k === 'track') { const z = inZone(p.cx, p.cy); pts = scoreTrack(drill.i, z, fl.swung); word = t(fl.swung ? (z ? 'tk_swing' : 'tk_chase') : (z ? 'tk_lookK' : 'tk_take')) }
  else word = t(fl.swung ? 'strike' : 'ball')
  drillAdd(pts, word)
}
function drillHit(play, cls) {
  if (drill.key === 'fronttoss') { const r = scoreToss(cls, fl.e, drill.q.side); drill.pend = { pts: r.pts, word: r.sq ? t('ft_square') : t(cls === 'weak' ? (fl.e < 0 ? 'early' : 'late') : cls) } }
  else { const r = bpScore(play); drill.pend = { pts: r.pts, word: r.hr ? t('hr') : r.m + ' m' } }
}
function drillAdd(pts, word, toCall = true) {
  if (drill.key === 'longtoss') drill.score = Math.max(drill.score, pts); else drill.score += pts
  drill.i++; drillHud()
  const top = drill.key === 'bp' ? pts >= 100 : drill.key === 'longtoss' ? pts > 0 && pts >= drill.score : pts >= 3
  banner(word, top ? 'hr' : pts > 0 ? 'good' : 'bad', pts > 0 ? (drill.key === 'longtoss' ? pts + ' m' : '+' + pts) : '', top ? 1.1 : 0.8)
  if (pts > 0) audio.play(top ? 'star' : 'tick'); if (top) stadium.cheer = 0.6
  if (toCall) { game.callRes = null; game.callDur = 0.8; setPhase('call') }
}
// long toss: a high arc to the partner (gold = in the glove, green = one hop, red = short); pull-downs on a line with the speed gun
// long toss: a slight arc out to the partner (gold = in the glove, green = one hop, red = short), the camera rides along with the ball
function ltThrow(r) {
  const d = drill.d, gold = r.cls === 'perfect', good = r.cls === 'good', m = drill.mate, g = d / TR.DIST
  const A = [0.25, 1.45, -0.2], G = [m.root.position.x - 0.15, 1.15, m.root.position.z + 0.3], at = (f) => [lerp(A[0], G[0], f), 0.05, lerp(A[2], G[2], f)]
  const h = 0.5 + g * 0.09, T = 0.95 + d * 0.005 // a slight arc (no pop-ups), longer out the farther he stands: about 1.05 s at 20 m, 1.45 s at 100 m
  const segs = gold ? [{ a: A, b: G, h, T }] : good ? [{ a: A, b: at(0.86), h: h * 0.85, T: T * 0.88 }, { a: at(0.86), b: G, h: 0.35, T: 0.3 }] : [{ a: A, b: at(0.62), h: h * 0.6, T: T * 0.72 }, { a: at(0.62), b: at(0.72), h: 0.15, T: 0.3 }]
  drill.toss = { segs, k: 0, t: 0, r, gold, good }
  aim.on = false; hint(''); reticle.visible = false; game.np[0]++
  banner(t(gold ? 'perfect' : good ? 'good' : 'miss'), (gold ? 'good' : good ? 'cool' : 'bad') + ' gw', '', 0.7); if (gold) audio.play('lock')
  audio.play('throw'); ball.set(A[0], A[1], A[2]); ballG.visible = true; m.job = 'ready'; cam.focus.set(A[0], A[1], A[2]); camMode('ltFly', false); setPhase('toss')
}
function stepToss(dt) {
  const T = drill.toss
  if (game.skip) { T.k = T.segs.length - 1; T.t = T.segs[T.k].T; game.skip = false; cam.snap = true } // a tap: straight to the end of the throw
  const s = T.segs[T.k]; T.t += dt; const u = Math.min(1, T.t / s.T)
  ball.set(lerp(s.a[0], s.b[0], u), lerp(s.a[1], s.b[1], u) + 4 * s.h * u * (1 - u), lerp(s.a[2], s.b[2], u))
  cam.focus.set(ball.x, ball.y, ball.z)
  if (Math.random() < 0.6) spark(ball.x, ball.y, ball.z, 0, 0, 0, 0.14, 0.03, 0xffffff, 0)
  if (u < 1) return
  if (T.k + 1 < T.segs.length) { T.k++; T.t = 0; audio.play('thud', 0.6); burst(ball.x, 0.05, ball.z, 5, [0xe6c79a, 0xffffff], 2, 1, 0.05, 0.3); return }
  const m = drill.mate
  if (T.gold || T.good) { audio.play('pop'); m.job = 'reach'; ballG.visible = false; burst(ball.x, ball.y, ball.z, T.gold ? 12 : 6, [0xffd84a, 0xffffff], 2, 0.8, 0.04, 0.4, 3) } else { audio.play('thud', 0.5); setMood(m, 'sad') }
  // the partner backs up after a throw that reached him, or comes one step in after a short one; the label counts along as he walks
  const to = ltNext(drill.d, T.r.cls); drill.ltD = to; if (to !== drill.d) drill.walk = { from: drill.d, to, t: -0.45 }
  drillAdd(ltScore(drill.d, T.r.cls), t(T.gold ? 'lt_catch' : T.good ? 'lt_bounce' : 'lt_short')); game.callDur = drill.walk ? 1.5 : 0.9
}
function stepWalk(dt) {
  const w = drill && drill.walk; if (!w) return
  const m = drill.mate; w.t += dt; if (w.t < 0) return
  const u = Math.min(1, w.t / 0.9), d = lerp(w.from, w.to, u), back = w.to > w.from
  m.root.position.z = -d / TR.DIST; m.root.rotation.y = u < 1 ? (back ? Math.PI : 0) : 0; m.job = u < 1 ? 'run' : 'ready'
  cam.focus.set(m.root.position.x, 1.0, m.root.position.z); $('speed').textContent = Math.round(d) + ' m'
  if (u >= 1) drill.walk = null
}
// the drill is over: pay, grow the stat, rest the arm, back to the training ground with the medal
function drillDone() {
  const k = drill.key, D = drill.D, before = save.train[D.stat], medal = medalOf(k, drill.score), after = grow(before, medal, trCap())
  save.coins = Math.max(0, save.coins - drill.cost); save.train[D.stat] = after; if (!save.trDone.includes(k)) save.trDone.push(k); save.armRest = D.arm; save.drills++; if (medal === 'gold') save.st.goldMedals++
  addXp(D.side, LV.xp.drill + (medal === 'gold' ? LV.xp.gold : 0))
  const was = save.best[k], rec = drill.score > was; if (rec) save.best[k] = drill.score
  const res = game.lastDrill = { key: k, score: drill.score, medal, stat: D.stat, before, after, cost: drill.cost, was, rec }
  writeSave(); applyTraining(); if (rec && k === 'longtoss') ranks.send()
  platform.track('drill_done', { drill: k, score: drill.score, medal })
  drillClear(); showHub(res); goalsNews()
}
function drillClear() {
  drill = null; mittMark.visible = startMark.visible = dotMark.visible = false; if (flags) flags.visible = false
  $('hud').classList.remove('drill'); $('speed').classList.remove('on'); ballG.visible = ring.visible = reticle.visible = landMark.visible = false; hint(''); platform.message('gameplay_stopped')
}

// the training ground screen: my kid on the field, the six stats as a hexagon, the six drill cards
const HUB_ICON = {
  bullpen: '<svg viewBox="0 0 36 30"><circle cx="18" cy="15" r="13" fill="#fff" stroke="#2b2438" stroke-width="3"/><circle cx="18" cy="15" r="8" fill="#ff6b7d" stroke="#2b2438" stroke-width="2.5"/><circle cx="18" cy="15" r="3" fill="#fff"/></svg>',
  longtoss: '<svg viewBox="0 0 36 30"><path d="M4 27 Q17 -7 31 23" fill="none" stroke="#2b2438" stroke-width="3" stroke-dasharray="4 4" stroke-linecap="round"/><circle cx="29" cy="21" r="5" fill="#fff" stroke="#2b2438" stroke-width="2.5"/></svg>',
  spin: '<svg viewBox="0 0 36 30"><circle cx="14" cy="15" r="10" fill="#fff" stroke="#2b2438" stroke-width="3"/><path d="M8.5 8.5 Q14 15 8.5 21.5 M19.5 8.5 Q14 15 19.5 21.5" fill="none" stroke="#e8453c" stroke-width="2"/><path d="M27 4 Q35 14 28 25" fill="none" stroke="#2b2438" stroke-width="3" stroke-linecap="round"/><path d="M24 22 L28 25.5 L31 21" fill="none" stroke="#2b2438" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  fronttoss: '<svg viewBox="0 0 36 30"><path d="M4 3 H21 V27 H4 Z M4 11 H21 M4 19 H21 M9.7 3 V27 M15.3 3 V27" fill="#e9f7ff" stroke="#2b2438" stroke-width="2" stroke-linejoin="round"/><circle cx="29" cy="15" r="5" fill="#fff" stroke="#2b2438" stroke-width="2.5"/></svg>',
  bp: '<svg viewBox="0 0 36 30"><path d="M5 26 L23 8" stroke="#2b2438" stroke-width="7.5" stroke-linecap="round"/><path d="M5 26 L23 8" stroke="#e7b46a" stroke-width="3.5" stroke-linecap="round"/><circle cx="29" cy="7" r="5" fill="#fff" stroke="#2b2438" stroke-width="2.5"/><path d="M25 17 H33 M28 22 H33" stroke="#2b2438" stroke-width="2.5" stroke-linecap="round"/></svg>',
  track: '<svg viewBox="0 0 36 30"><path d="M3 15 Q18 1 33 15 Q18 29 3 15 Z" fill="#fff" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><circle cx="18" cy="15" r="6" fill="#2fd06a" stroke="#2b2438" stroke-width="2.5"/><circle cx="16" cy="13" r="1.8" fill="#fff"/></svg>',
}
// 12-05: the player of the open tab as a card: Lv, his three stats as bars (the cap as a dashed line), velocity in km/h for the pitcher (mock ④)
const kmOf = (P) => Math.round(trainedPit(MINE.pit, P).v * 10)
function drawStats(P, side = save.trTab) {
  const box = $('trStats'); box.className = 'trStats ' + side
  if (side === 'shop') { box.innerHTML = `<h3>${t('gearTitle')}</h3>` + STATS.map((st) => { const a = gearAdd(save.gear, st), b = save.train[st]; return `<div class="sr"><small>${t('st_' + st)} ${50 + b + a}${a ? ` <em>+${a}</em>` : ''}</small><span><i style="width:${50 + b}%"></i><b style="left:${50 + b}%;width:${a}%"></b></span></div>` }).join(''); return }
  const cap = 50 + trCap(), L = levelOf(save.xp[side])
  box.innerHTML = `<h3>${t(side === 'pit' ? 'roleP' : 'roleB')} Lv.${L.lv}</h3>` + SIDE_STATS[side].map((st) => `<div class="sr"><small id="sl_${st}">${statLabel(st, P)}</small><span><i id="sb_${st}" style="width:${50 + P[st]}%"></i>${cap < 100 ? `<s style="left:${cap}%"></s>` : ''}</span></div>`).join('')
}
const statLabel = (st, P, from) => `${t('st_' + st)} ${50 + Math.round(P[st])}` + (st === 'vel' ? ` <em>${from !== undefined ? kmOf({ ...P, vel: from }) + ' → ' : ''}${kmOf(P)} ${t('kmh')}</em>` : '')
function statTween(stat, from, to) {
  if (!$('sb_' + stat)) return
  const P = { ...save.train, [stat]: to }; $('sb_' + stat).style.width = (50 + to) + '%'; $('sl_' + stat).innerHTML = statLabel(stat, P, from)
}
// drill scores in their own units: long toss and batting practice in metres, the rest in points
const drillUnit = (k, v) => k === 'bp' || k === 'longtoss' ? `${v} m` : t('pts', { v })
const sideNext = (P, armRest, cap, side = save.trTab) => { const D0 = { ...P }; for (const st of STATS) if (!(SIDE_STATS[side] || STATS).includes(st)) D0[st] = PMAX; return nextDrill(D0, armRest, cap) }
// 12-05 the shop: an item card = its icon, name Lv, what the next Lv adds, three pips, the price (or MAX)
const GEAR_ICON = {
  bat: '<svg viewBox="0 0 36 30"><path d="M6 26 L28 5" stroke="#2b2438" stroke-width="8" stroke-linecap="round"/><path d="M6 26 L28 5" stroke="#e7b46a" stroke-width="4" stroke-linecap="round"/></svg>',
  cap: '<svg viewBox="0 0 36 30"><path d="M6 20 Q6 5 18 5 Q30 5 30 20 Z" fill="#ff6b7d" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><path d="M18 20 H34 Q34 25 26 25 H18 Z" fill="#ff6b7d" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><circle cx="17" cy="13" r="3.5" fill="#fff"/></svg>',
  glove: '<svg viewBox="0 0 36 30"><path d="M9 27 Q4 18 6 10 Q8 4 12 7 L13 4 Q16 1 18 4 L20 3 Q23 2 24 6 L26 6 Q29 7 28 12 L31 13 Q34 16 30 21 Q26 28 17 28 Z" fill="#a5612f" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><path d="M12 16 Q18 12 24 16" fill="none" stroke="#2b2438" stroke-width="2"/></svg>',
  spikes: '<svg viewBox="0 0 36 30"><path d="M4 21 L5 9 Q10 7 14 11 Q22 15 30 16 Q34 17 33 22 Z" fill="#333a4d" stroke="#2b2438" stroke-width="3" stroke-linejoin="round"/><path d="M7 25 V22 M14 25 V22 M21 25 V22 M28 25 V22" stroke="#2b2438" stroke-width="3" stroke-linecap="round"/><path d="M15 12 L18 9 M19 14 L22 11" stroke="#fff" stroke-width="2"/></svg>',
}
function gearCard(g) {
  const lv = save.gear[g], cost = gearCost(lv), max = lv >= GEAR_LV.max, poor = !max && save.coins < cost
  const add = GEAR[g].map((st) => t('st_' + st)).join(' · ') + ` <em>+${GEAR_LV.add}</em>`
  return `<button class="tcard gear g${lv} ${poor ? 'poor' : ''} ${max ? 'max' : ''}" data-g="${g}">${GEAR_ICON[g]}<b>${t('g_' + g)}${lv ? ` Lv.${lv}` : ''}</b><span class="sv">${max ? GEAR[g].map((st) => t('st_' + st)).join(' · ') + ` <em>+${GEAR_LV.add * lv}</em>` : add}</span><span class="pips">${[1, 2, 3].map((n) => `<i class="${n <= lv ? 'on' : ''}"></i>`).join('')}</span><span class="cost">${max ? 'MAX' : `<i class="coin"></i>${cost}`}</span></button>`
}
function buyGear(g) {
  const lv = save.gear[g], cost = gearCost(lv)
  if (lv >= GEAR_LV.max) { audio.play('deny'); toast('MAX'); return }
  if (save.coins < cost) { audio.play('deny'); toast(t('poor')); return }
  save.coins -= cost; save.gear[g] = lv + 1; writeSave(); wearMine(); applyTraining(save.armRest)
  platform.track('gear_buy', { item: g, lv: lv + 1, coins: cost })
  $('trCoins').textContent = save.coins; drawStats(save.train); renderCards(); toast(`${t('g_' + g)} Lv.${lv + 1}`, true)
  const k = mySet.bat; k.job = 'cheer'; k.t = 0; setMood(k, 'wow'); confetti(0, 2.2, 0.9, 36); audio.play('star', 1, 1.25)
  setTimeout(() => { if (game.state !== 'hub') return; k.job = 'idle'; setMood(k, 'happy') }, 2000)
}
function renderCards() {
  const side = save.trTab, nx = sideNext(save.train, save.armRest, trCap()), cap = trCap()
  $('trRest').classList.toggle('hide', !save.armRest); $('trRest').innerHTML = `<i class="ice"></i>${t('rest')}`
  $('trCards').classList.toggle('shop', side === 'shop')
  const tabs = `<div class="trTabs">${['pit', 'bat', 'shop'].map((x) => `<button data-s="${x}" class="${x === side ? 'on' : ''}">${t(x === 'pit' ? 'roleP' : x === 'bat' ? 'roleB' : 'shop')}</button>`).join('')}</div>`
  if (side === 'shop') { $('trCards').innerHTML = tabs + GEAR_KEYS.map(gearCard).join(''); return }
  $('trCards').innerHTML = tabs + DRILL_KEYS.filter((k) => DRILLS[k].side === side).map((k) => {
    const D = DRILLS[k], p = save.train[D.stat], why = drillBlock(k), cost = drillCost(k), full = p >= cap
    const cls = ['tcard', D.side, k === nx ? 'next' : '', why === 'tr_rest' ? 'rest' : '', why === 'poor' ? 'poor' : '', full ? 'max' : ''].join(' ')
    return `<button class="${cls}" data-k="${k}" data-next="${t('tr_next')}">${why === 'tr_rest' ? '<i class="ice"></i>' : ''}${HUB_ICON[k]}<b>${t('tr_' + k)}</b><span class="sv">${t('st_' + D.stat)} <em>${50 + p}</em></span><span class="bar"><i style="width:${50 + p}%"></i>${cap < PMAX ? `<s style="left:${50 + cap}%"></s>` : ''}</span><span class="tbst"><i class="tmd ${save.best[k] ? medalOf(k, save.best[k]) || 'none' : 'none'}"></i>${t('tr_best')} ${save.best[k] ? drillUnit(k, save.best[k]) : '–'}</span><span class="cost">${full ? t('tr_max') + (cap < PMAX ? ' ' + (50 + cap) : '') : cost ? `<i class="coin"></i>${cost}` : t('free')}</span></button>`
  }).join('')
}
// the camera puts my kid in the middle of the stage box (the scene shows through it), big enough to fill it
function hubView() {
  if (game.state !== 'hub') return
  const r = $('trStage').getBoundingClientRect(), W = innerWidth, H = innerHeight
  if (!r.width || !r.height) { camera.clearViewOffset(); return }
  camera.setViewOffset(W, H, W / 2 - (r.left + r.width / 2), H / 2 - (r.top + r.height / 2), W, H)
  const vh = Math.max(1.75 * H / (0.9 * r.height), 1.3 * H / (0.9 * r.width)); cam.hubFov = Math.max(12, Math.min(75, 2 * Math.atan(vh / 2 / 3.86) * 180 / Math.PI)); cam.snap = true
}
addEventListener('resize', () => setTimeout(hubView, 60))
function showHub(res) {
  hideAll(); hideCard(); $('banner').className = ''; $('train').classList.remove('hide'); game.state = 'hub'; game.auto = game.auto && !!res
  for (const st of [mySet, rvSet]) if (st) for (const k of st.all) k.root.visible = false
  ump.root.visible = false; ballG.visible = ring.visible = reticle.visible = landMark.visible = false; for (const h of heat) h.visible = false
  stadium.setTheme('day', MINE.look); stadium.cheer = 0.2
  const k = mySet.bat, b = me.lineup[DRILL_BAT]; setVariant(k, b.v, b.no); k.root.visible = true; k.root.position.set(0, 0, 0.9); k.root.rotation.y = 0.3; k.root.scale.setScalar(1 + 0.12 * meanF(save.train)); k.job = 'idle'; setMood(k, 'happy'); if (k.bat) k.bat.visible = save.trTab === 'shop'
  cam.focus.set(0, 0, 0.9); camMode('hub')
  $('trTitle').textContent = t('tr_ground'); $('trPlay').textContent = t('play'); $('trCoins').textContent = save.coins
  const P = { ...save.train }; if (res) P[res.stat] = res.before
  if (res) save.trTab = DRILLS[res.key].side
  drawStats(P); renderCards(); $('trPop').classList.add('hide')
  hubView(); if (res) showPop(res)
  setTimeout(() => { if (game.state === 'hub') perkCheck() }, res ? 2400 : 300)
  audio.music(true); applyVolume(); last = performance.now()
}
function showPop(res) {
  const D = DRILLS[res.key]
  $('popMedal').className = 'medal ' + (res.medal || 'none'); $('popName').textContent = t(res.medal ? 'md_' + res.medal : 'md_none')
  $('popScore').textContent = `${t('tr_' + res.key)} · ${drillUnit(res.key, res.score)}`
  const pr = $('popRec'); pr.classList.toggle('new', !!res.rec); pr.textContent = res.rec ? (res.was ? `${t('newRec')} (${t('recWas', { v: drillUnit(res.key, res.was) })})` : t('newRec')) : `${t('tr_best')} ${drillUnit(res.key, Math.max(res.was || 0, res.score))}`
  $('popUp').innerHTML = `${t('st_' + res.stat)} ${50 + res.before} → <em>${50 + res.after}</em> (+${res.after - res.before})`
  const nx = sideNext(save.train, save.armRest, trCap()), again = !drillBlock(res.key) ? res.key : nx && !drillBlock(nx) ? nx : '', a = $('popAgain')
  a.dataset.k = again; a.innerHTML = again ? `${again === res.key ? t('tr_again') : t('tr_' + again)} <span class="cn">${drillCost(again) ? `<i class="coin"></i>${drillCost(again)}` : t('free')}</span>` : t('play')
  $('popBack').textContent = t('tr_back'); $('trPop').classList.remove('hide')
  audio.play(res.medal === 'gold' ? 'gold' : 'star')
  setTimeout(() => { if (game.state !== 'hub') return; statTween(res.stat, res.before, res.after); const k = mySet.bat; k.job = 'cheer'; k.t = 0; setMood(k, 'wow'); confetti(0, 2.2, 0.9, 36); audio.play('star', 1, 1.25) }, 750)
  setTimeout(() => { if (game.state !== 'hub') return; const k = mySet.bat; k.job = 'idle'; setMood(k, 'happy') }, 2700)
}
$('trCards').addEventListener('click', (e) => { const tb = e.target.closest('.trTabs button'); if (tb) { audio.play('click'); save.trTab = tb.dataset.s; writeSave(); drawStats(save.train); renderCards(); if (mySet.bat.bat) mySet.bat.bat.visible = save.trTab === 'shop'; return } const c = e.target.closest('.tcard'); if (!c) return; audio.unlock(); if (c.dataset.g) { buyGear(c.dataset.g); return } const k = c.dataset.k, why = drillBlock(k); if (why) { audio.play('deny'); toast(t(why === 'tr_rest' ? 'tr_rest_t' : why)); return } audio.play('click'); startDrill(k) })
// a rest day: the arm recovers for free (a batting drill or a match does it too)
$('trRest').addEventListener('click', () => { audio.unlock(); audio.play('click'); save.armRest = false; writeSave(); renderCards(); toast(t('rest_tip')); const k = mySet.bat; k.job = 'cheer'; k.t = 0; setTimeout(() => { if (game.state === 'hub') k.job = 'idle' }, 1200) })
$('trBack').addEventListener('click', () => { audio.play('click'); showTitle() })
$('trPlay').addEventListener('click', () => { audio.unlock(); audio.play('click'); const i = save.sel, f = game.finSel; platform.interstitial(() => (f >= 0 ? startRun(f, true) : startRun(i))) })
$('trInfo').addEventListener('click', (e) => { e.stopPropagation(); openNote('d_' + (sideNext(save.train, save.armRest, trCap()) || (save.trTab === 'bat' ? 'fronttoss' : 'bullpen'))) })
$('trBtn').addEventListener('click', () => { audio.unlock(); audio.play('click'); if (save.role !== 'both') save.trTab = save.role; showHub() })
$('popAgain').addEventListener('click', () => { audio.play('click'); const k = $('popAgain').dataset.k; if (k) startDrill(k); else { const i = save.sel; platform.interstitial(() => startRun(i)) } })
$('popBack').addEventListener('click', () => { audio.play('click'); $('trPop').classList.add('hide') })
$('dInfo').addEventListener('click', (e) => { e.stopPropagation(); if (drill) openNote('d_' + drill.key) })

// ---------------------------------------------------------------- goals (과제) and the leaderboards (lists in goals.js)
const lastOf = (lg) => TEAMS.reduce((k, tm, i) => tm.lg === lg ? i : k, -1)
function goalVal(g) {
  if (g.st === 'drills') return save.drills
  if (g.st === 'stars') return allStars()
  if (g.st.startsWith('lg')) return (save.stars[TEAMS[lastOf(+g.st[2] - 1)].id] || 0) >= 1 ? 1 : 0
  return save.st[g.st] || 0
}
const goalReady = (g) => !save.goals[g.id] && goalVal(g) >= g.n
const goalDesc = (g) => t('gd_' + g.id, g.st.startsWith('lg') ? { t: teamName(lastOf(+g.st[2] - 1)) } : undefined)
let told = null // goals already reached when the page opened (or already told): a toast only for a newly reached one
function goalsNews() {
  if (!told) return
  const fresh = GOALS.filter((g) => goalVal(g) >= g.n && !told.has(g.id)); fresh.forEach((g) => told.add(g.id))
  fresh.forEach((g, i) => setTimeout(() => { toast(`${t('goalDone')} ${t('g_' + g.id)}`, true); audio.play('gold') }, 1800 + i * 1800))
}
function renderGoals() {
  $('panelTitle').textContent = t('goals'); $('panelClose').textContent = t('close')
  const body = $('panelBody'); body.className = 'list'
  // reward waiting first, then the open ones, the taken ones last
  const order = (g) => goalReady(g) ? 0 : save.goals[g.id] ? 2 : 1
  body.innerHTML = [...GOALS].sort((a, b) => order(a) - order(b)).map((g) => {
    const v = Math.min(goalVal(g), g.n), done = !!save.goals[g.id], ready = !done && v >= g.n
    return `<div class="gl${done ? ' done' : ready ? ' ready' : ''}"><div class="gt"><b>${t('g_' + g.id)}</b><small>${goalDesc(g)}</small>${done || ready || g.n < 2 ? '' : `<i class="gprog"><i style="width:${(v / g.n * 100).toFixed(0)}%"></i></i>`}</div>` +
      `<button class="gc" data-id="${g.id}"${ready ? '' : ' disabled'}><span class="cn"><i class="coin"></i>${g.c}</span><small>${ready ? t('claim') : done ? t('claimed') : g.n > 1 ? `${v}/${g.n}` : ''}</small></button></div>`
  }).join('')
}
const ranks = {
  tab: 0, cache: {},
  // Playgama: in_game = we draw the board, native_popup = the portal's own window, native = scores only; anything else = our local board
  type() { try { return platform.ready ? window.bridge.leaderboards?.type || 'not_available' : 'not_available' } catch { return 'not_available' } },
  local(i) { return [allStars(), save.st.longHr, save.best.longtoss][i] || 0 },
  send() {
    if (this.type() === 'not_available') return
    this.cache = {}
    BOARDS.forEach((b, i) => { const v = this.local(i); if (v > 0) try { window.bridge.leaderboards.setScore(b.id, v)?.catch?.(() => {}) } catch {} })
  },
  entries(id) {
    const c = this.cache[id]; if (c && performance.now() - c.at < 60000) return c.ask
    let ask; try { ask = this.type() === 'in_game' ? Promise.resolve(window.bridge.leaderboards.getEntries(id)) : Promise.reject(new Error('local')) } catch (e) { ask = Promise.reject(e) }
    this.cache[id] = { at: performance.now(), ask }; ask.catch(() => { delete this.cache[id] })
    return ask
  },
  open() {
    if (this.type() === 'native_popup') { try { window.bridge.leaderboards.showNativePopup(BOARDS[this.tab].id)?.catch?.(() => {}) } catch {} return }
    renderRank(); $('panelBody').scrollTop = 0; $('panel').classList.remove('hide')
  },
}
function renderRank() {
  $('panelTitle').textContent = t('rank'); $('panelClose').textContent = t('close')
  const body = $('panelBody'), tab = ranks.tab, b = BOARDS[tab]; body.className = 'list rank'
  body.innerHTML = `<div class="rkTabs">${BOARDS.map((x, i) => `<button class="${i === tab ? 'on' : ''}" data-tab="${i}">${t(x.key)}</button>`).join('')}</div><div class="rkList"><div class="rk none"><b></b><span>...</span><em></em></div></div><div class="rkMe"></div>`
  const list = body.querySelector('.rkList'), mine = body.querySelector('.rkMe')
  const line = (rank, name, value, me) => { const d = document.createElement('div'); d.className = 'rk' + (me ? ' me' : ''); d.innerHTML = '<b></b><span></span><em></em>'; d.children[0].textContent = rank; d.children[1].textContent = name; d.children[2].textContent = value === '' ? '' : value + b.unit; return d }
  const draw = (others, myName) => {
    if (ranks.tab !== tab || !list.isConnected) return
    const v = ranks.local(tab), rows = others.map((r) => ({ name: r.name || '?', value: +r.score || 0, me: false }))
    let at = -1; if (v > 0) { at = rows.filter((r) => r.value >= v).length; rows.splice(at, 0, { name: myName ? `${myName} (${t('you')})` : t('you'), value: v, me: true }) }
    if (!rows.length) { const d = line('', t('noRecord'), '', false); d.classList.add('none'); list.replaceChildren(d); return }
    list.replaceChildren(...rows.slice(0, 10).map((r, i) => line(i + 1, r.name, r.value, r.me)))
    if (at >= 10) mine.replaceChildren(line(at + 1, rows[at].name, rows[at].value, true))
  }
  const kids = () => t('kidNames').split(',').map((name, i) => ({ name, score: LOCAL_BOARD[b.id][i] }))
  ranks.entries(b.id).then((all) => {
    let me = null; try { me = window.bridge.player?.id ?? null } catch {}
    const row = (all || []).find((r) => me !== null && String(r.id) === String(me))
    if (row && tab && (+row.score || 0) > ranks.local(tab)) { if (tab === 1) save.st.longHr = +row.score; else save.best.longtoss = +row.score; writeSave() } // a longer homer / throw from another device
    let name = row?.name; try { name = name || window.bridge.player?.name || '' } catch {}
    draw((all || []).filter((r) => r !== row), name)
  }).catch(() => draw(kids(), ''))
}
$('panelBody').addEventListener('click', (e) => {
  const tb = e.target.closest('.rkTabs button'); if (tb) { audio.play('click'); ranks.tab = +tb.dataset.tab; renderRank(); return }
  const c = e.target.closest('.gc'); if (!c || c.disabled) return
  const g = GOALS.find((x) => x.id === c.dataset.id); if (!g || !goalReady(g)) return
  save.goals[g.id] = 1; save.coins += g.c; writeSave(); audio.play('score'); platform.track('goal_claimed', { goal: g.id }); renderGoals()
})
$('goalBtn').addEventListener('click', () => { audio.unlock(); audio.play('click'); renderGoals(); $('panelBody').scrollTop = 0; $('panel').classList.remove('hide') })
$('rankBtn').addEventListener('click', () => { audio.unlock(); audio.play('click'); ranks.open() })

// settings: the same rows in the settings screen and in the pause screen
function optRows(host, again) {
  const seg = (label, opts, cur, on) => { const d = document.createElement('div'); d.className = 'opt'; d.innerHTML = `<span>${label}</span><div class="seg">${opts.map(([v, s]) => `<button class="${String(v) === String(cur) ? 'on' : ''}" data-v="${v}">${s}</button>`).join('')}</div>`; d.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; audio.unlock(); audio.play('click'); on(b.dataset.v); writeSave(); again() }); host.appendChild(d) }
  const slide = (label, key) => { const d = document.createElement('div'); d.className = 'opt'; d.innerHTML = `<span>${label}</span><input type="range" min="0" max="100" value="${Math.round(save[key] * 100)}">`; d.querySelector('input').addEventListener('input', (e) => { audio.unlock(); save[key] = e.target.value / 100; applyVolume(); writeSave(); if (key === 'sfx') audio.play('tick') }); host.appendChild(d) }
  host.innerHTML = ''; const onoff = [[1, t('on')], [0, t('off')]]
  slide(t('music'), 'music'); slide(t('sfx'), 'sfx')
  seg(t('lang'), Object.entries(LANGS), lang, (v) => { lang = v; save.lang = v; if (M && rv) setupHud() })
  // 12-05 the role can be changed here too (a match already going keeps its role; the next one takes the new one)
  seg(t('myPl'), [['pit', t('roleP')], ['bat', t('roleB')], ['both', t('roleBoth')]], save.role || 'both', (v) => { setRole(v); if ($('title') && !$('title').classList.contains('hide')) renderSel() })
  seg(t('hand'), [['R', t('handR')], ['L', t('handL')]], save.hand === 'L' ? 'L' : 'R', (v) => { save.hand = v; if (aim.type) showGrip(aim.type) })
  seg(t('shake'), onoff, save.shake ? 1 : 0, (v) => { save.shake = v === '1' })
  seg(t('vib'), onoff, save.vib ? 1 : 0, (v) => { save.vib = v === '1'; if (save.vib) buzz(40) })
  { const d = document.createElement('div'); d.className = 'opt'; d.innerHTML = `<span>${t('notes')}</span><div class="seg"><button class="on">${t('open')}</button></div>`; d.querySelector('button').addEventListener('click', () => openNote(aim.type || 'fb')); host.appendChild(d) }
  if (document.documentElement.requestFullscreen) seg(t('full'), onoff, document.fullscreenElement ? 1 : 0, (v) => { try { if (v === '1') document.documentElement.requestFullscreen(); else document.exitFullscreen() } catch {} setTimeout(again, 300) })
}
function renderPanel() { $('panelBody').className = ''; $('panelBody').scrollTop = 0; $('panelTitle').textContent = t('settings'); $('panelClose').textContent = t('close'); optRows($('panelBody'), renderPanel) }
function renderPause() { $('pauseTitle').textContent = t('paused'); $('resumeBtn').textContent = t('resume'); $('quitBtn').textContent = t('quit'); optRows($('pauseOpts'), renderPause) }
$('setBtn').addEventListener('click', () => { audio.unlock(); audio.play('click'); renderPanel(); $('panel').classList.remove('hide') })
$('panelClose').addEventListener('click', () => { audio.play('click'); $('panel').classList.add('hide'); showTitle() })
$('pauseBtn').addEventListener('click', () => { audio.unlock(); audio.play('click'); pauseRun() })
$('resumeBtn').addEventListener('click', () => { audio.play('click'); resumeRun() })
$('quitBtn').addEventListener('click', () => { audio.play('click'); $('pause').classList.add('hide'); endRun(false) })

// ---------------------------------------------------------------- notes: real pitching / batting know-how (notes.js), opened from an ⓘ or the settings.
// The match waits while it is open; a tap anywhere but the page tabs closes it.
const NOTE_KEYS = [...TYPES, 'zone', 'match', 'bat'], note = { prev: '' }
const noteLabel = (k) => k.startsWith('d_') ? t('tr_' + k.slice(2)) : k === 'zone' ? t('nZone') : k === 'match' ? t('nMatch') : k === 'bat' ? t('nBat') : t(k)
function openNote(key) {
  if ($('note').classList.contains('hide')) { note.prev = game.state; if (game.state === 'run') { game.state = 'note'; aim.on = false } }
  const lines = (NOTES[lang] || NOTES.en)[key] || NOTES.en[key] || [], esc = (x) => String(x).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
  let html = '', head = ''
  for (const [h, l] of lines) { if (h !== head) { html += `<h4>${esc(h)}</h4>`; head = h } html += `<p>${esc(l)}</p>` }
  $('noteTabs').innerHTML = (key.startsWith('d_') ? DRILL_KEYS.map((k) => 'd_' + k) : NOTE_KEYS).map((k) => `<button data-k="${k}" class="${k === key ? 'on' : ''}">${esc(noteLabel(k))}</button>`).join('')
  $('noteTitle').textContent = noteLabel(key); $('noteBody').innerHTML = html; $('noteClose').textContent = t('noteClose')
  $('note').classList.remove('hide'); $('noteBox').scrollTop = 0
  const on = $('noteTabs').querySelector('.on'); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' })
}
function closeNote() { $('note').classList.add('hide'); if (game.state === 'note') { game.state = note.prev === 'run' ? 'run' : note.prev; last = performance.now() } }
$('note').addEventListener('click', (e) => { const k = e.target.closest && e.target.closest('#noteTabs button'); if (k) { e.stopPropagation(); openNote(k.dataset.k); return } closeNote() })
$('gripInfo').addEventListener('click', (e) => { e.stopPropagation(); openNote(aim.type || 'fb') })
$('gripVs').addEventListener('click', (e) => { e.stopPropagation(); openNote('match') })
$('gripZone').addEventListener('click', (e) => { e.stopPropagation(); openNote('zone') })
$('whoInfo').addEventListener('click', (e) => { e.stopPropagation(); openNote(M && M.half === 1 ? 'bat' : 'zone') })
// ---------------------------------------------------------------- loop
function frame(now) {
  requestAnimationFrame(frame)
  const raw = Math.min(0.05, (now - last) / 1000); last = now
  const frozen = platform.adOpen || platform.paused || game.adHold || document.hidden
  game.frameDt = 0
  if (game.state === 'run' && !frozen) {
    for (let i = 0; i < game.turbo && game.state === 'run'; i++) {
      let dt = raw * (game.turbo > 1 ? 1 : game.slow)
      if (game.hitstop > 0) { game.hitstop -= raw; dt *= 0.04 }
      simulate(dt)
    }
  }
  const live = game.state === 'pause' || frozen ? 0 : raw
  animate(game.state === 'run' ? Math.min(game.frameDt, 0.05) : game.state === 'over' || game.state === 'hub' ? live : 0, live)
  if (game.state !== 'title') renderer.render(scene, camera)
}
async function boot() {
  await platform.init()
  document.documentElement.lang = lang
  applyVolume(); audio.musicOn = true
  // draw one frame of a match setup so the first match starts without a hitch (shaders compiled), then the map
  rv = rivalSide(0); rvSet = makeSet(rv.look, rv); M = newMatch(rv, me); setSides(); batterIn(); camMode('bat'); stepCamera(0); renderer.render(scene, camera)
  told = new Set(GOALS.filter((g) => goalVal(g) >= g.n).map((g) => g.id))
  showTitle()
  requestAnimationFrame((now) => { last = now; frame(now); $('loading').classList.add('gone'); setTimeout(() => $('loading').remove(), 400); platform.message('game_ready'); console.log(`MOCHI READY ${Math.round(performance.now())}ms`) })
}
boot()

if (DEBUG) window.__dbg = {
  game, save, platform, audio, cam, stadium, K, TEAMS, kids, mySet, aim, camera, ballG, ball,
  pMesh, get M() { return M }, get fl() { return fl }, get pl() { return pl }, get rv() { return rv }, get rvSet() { return rvSet }, get runners() { return runners },
  startRun, endRun, toMap, showTitle, swing, throwPitch, startGauge, stopGauge, aimAt, startPlay, beginHalf, batterUp, setPhase, camMode, fireworks, banner, selectType,
  auto(on = true, skill = 0.7) { game.auto = on; game.skill = skill },
  startDrill, showHub, tierTop, evCheck, evAfter, react, fanTry, fanSpot, closeCall, moodShow, rainCheck, get fan() { return fan }, get drill() { return drill }, get myPit() { return myPit }, playP,
  ranks, renderGoals, renderRank, goalsNews, showResult, renderer, numberTextures,
  // put the game into the player's at-bat right now (pictures)
  toBat() { M.half = 1; M.outs = 0; beginHalf() },
  hit(v = 33, a = 28, th = 4, cls = 'perfect') { fl = fl || { pitch: makePitch('fb', 13, 0, K.ZY), e: 0 }; ball.set(0, 0.9, -0.3); startPlay({ v, a, th, cls }, cls) },
  renders: () => renderer.info.render,
  // one frame by hand while frozen (platform.paused): the spin pictures step the pitch 30 ms at a time
  pitchAs(ty) { const o = fl.pitch; fl.pitch = makePitch(ty, rv.pit.v, o.cx, o.cy, rv.pit.brk, undefined, rv.pit.hand) }, // force the rival's next pitch (pictures)
  renderNow() { renderer.render(scene, camera) },
  step(dt = 0.03) { simulate(dt); animate(dt, dt); renderer.render(scene, camera) },
}
