// Hero Swarm: drag a squad of heroes through number gates, grow it into thousands, crush the boss at the end.
import * as THREE from './vendor/three.module.min.js'
import './touch_lock.js'

const Q = new URLSearchParams(location.search)
const BOT = Q.has('bot')
const TURBO = Number(Q.get('turbo') || 0)
const RENDER = Q.has('render')
const soundLog = []
const $ = (id) => document.getElementById(id)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const lerp = (a, b, t) => a + (b - a) * t
const rnd = (a, b) => a + Math.random() * (b - a)
const pick = (list) => list[Math.floor(Math.random() * list.length)]
const fmt = (n) => Math.round(n).toLocaleString('en-US')

// ---------------------------------------------------------------- text
const TEXT = {
  en: { play: 'PLAY', again: 'NEXT LEVEL', retry: 'RETRY', home: 'Home', upgrades: 'Upgrades', settings: 'Settings', close: 'Close', paused: 'Paused', resume: 'Resume', quit: 'End run', music: 'Music', sfx: 'Sound', shake: 'Screen shake', language: 'Language', on: 'On', off: 'Off', level: 'Level', win: 'LEVEL CLEAR!', lose: 'SQUAD LOST!', boss: 'BOSS!', heroes: 'Heroes left', double: 'Double gold', drag: 'Drag to steer', mouse: 'Move the mouse', max: 'MAX', lvl: 'Lv', upCrowd: 'Bigger squad', upCrowdD: '+3 heroes at start', upPower: 'Gate power', upPowerD: '+8% from gates', upArmor: 'Armor', upArmorD: 'Lose fewer heroes', upGold: 'Gold', upGoldD: '+10% gold' },
  ko: { play: '시작', again: '다음 레벨', retry: '다시 하기', home: '처음으로', upgrades: '강화', settings: '설정', close: '닫기', paused: '일시정지', resume: '계속', quit: '판 끝내기', music: '배경음', sfx: '효과음', shake: '화면 흔들림', language: '언어', on: '켬', off: '끔', level: '레벨', win: '레벨 클리어!', lose: '군단 전멸!', boss: '보스!', heroes: '남은 영웅', double: '골드 2배', drag: '끌어서 움직이기', mouse: '마우스를 움직이기', max: '최대', lvl: 'Lv', upCrowd: '큰 군단', upCrowdD: '출발 영웅 +3', upPower: '문 효과', upPowerD: '문에서 +8%', upArmor: '갑옷', upArmorD: '영웅을 덜 잃음', upGold: '골드', upGoldD: '골드 +10%' },
  es: { play: 'JUGAR', again: 'SIGUIENTE', retry: 'REINTENTAR', home: 'Inicio', upgrades: 'Mejoras', settings: 'Ajustes', close: 'Cerrar', paused: 'Pausa', resume: 'Seguir', quit: 'Terminar', music: 'Música', sfx: 'Sonido', shake: 'Vibración', language: 'Idioma', on: 'Sí', off: 'No', level: 'Nivel', win: '¡NIVEL SUPERADO!', lose: '¡ESCUADRÓN CAÍDO!', boss: '¡JEFE!', heroes: 'Héroes', double: 'Oro doble', drag: 'Arrastra para guiar', mouse: 'Mueve el ratón', max: 'MÁX', lvl: 'Nv', upCrowd: 'Más héroes', upCrowdD: '+3 al empezar', upPower: 'Poder de puertas', upPowerD: '+8% de las puertas', upArmor: 'Armadura', upArmorD: 'Pierdes menos héroes', upGold: 'Oro', upGoldD: '+10% de oro' },
  pt: { play: 'JOGAR', again: 'PRÓXIMO', retry: 'TENTAR DE NOVO', home: 'Início', upgrades: 'Melhorias', settings: 'Ajustes', close: 'Fechar', paused: 'Pausa', resume: 'Continuar', quit: 'Encerrar', music: 'Música', sfx: 'Som', shake: 'Tremor', language: 'Idioma', on: 'Sim', off: 'Não', level: 'Nível', win: 'NÍVEL CONCLUÍDO!', lose: 'ESQUADRÃO PERDIDO!', boss: 'CHEFE!', heroes: 'Heróis', double: 'Ouro em dobro', drag: 'Arraste para guiar', mouse: 'Mova o mouse', max: 'MÁX', lvl: 'Nv', upCrowd: 'Mais heróis', upCrowdD: '+3 no início', upPower: 'Força dos portões', upPowerD: '+8% dos portões', upArmor: 'Armadura', upArmorD: 'Perde menos heróis', upGold: 'Ouro', upGoldD: '+10% de ouro' },
  ru: { play: 'ИГРАТЬ', again: 'ДАЛЬШЕ', retry: 'ЕЩЁ РАЗ', home: 'Меню', upgrades: 'Улучшения', settings: 'Настройки', close: 'Закрыть', paused: 'Пауза', resume: 'Продолжить', quit: 'Завершить', music: 'Музыка', sfx: 'Звук', shake: 'Тряска', language: 'Язык', on: 'Вкл', off: 'Выкл', level: 'Уровень', win: 'УРОВЕНЬ ПРОЙДЕН!', lose: 'ОТРЯД ПАЛ!', boss: 'БОСС!', heroes: 'Героев', double: 'Золото x2', drag: 'Тяни, чтобы вести', mouse: 'Двигай мышью', max: 'МАКС', lvl: 'Ур', upCrowd: 'Больше героев', upCrowdD: '+3 на старте', upPower: 'Сила ворот', upPowerD: '+8% от ворот', upArmor: 'Броня', upArmorD: 'Меньше потерь', upGold: 'Золото', upGoldD: '+10% золота' },
  tr: { play: 'OYNA', again: 'SONRAKİ', retry: 'TEKRAR', home: 'Ana menü', upgrades: 'Yükseltmeler', settings: 'Ayarlar', close: 'Kapat', paused: 'Duraklatıldı', resume: 'Devam', quit: 'Bitir', music: 'Müzik', sfx: 'Ses', shake: 'Sarsıntı', language: 'Dil', on: 'Açık', off: 'Kapalı', level: 'Seviye', win: 'SEVİYE GEÇİLDİ!', lose: 'ORDU YENİLDİ!', boss: 'BOSS!', heroes: 'Kalan kahraman', double: 'İki kat altın', drag: 'Yönlendirmek için sürükle', mouse: 'Fareyi hareket ettir', max: 'MAKS', lvl: 'Sv', upCrowd: 'Büyük ordu', upCrowdD: 'Başta +3 kahraman', upPower: 'Kapı gücü', upPowerD: 'Kapılardan +%8', upArmor: 'Zırh', upArmorD: 'Daha az kayıp', upGold: 'Altın', upGoldD: '+%10 altın' },
  de: { play: 'SPIELEN', again: 'WEITER', retry: 'NOCHMAL', home: 'Start', upgrades: 'Upgrades', settings: 'Optionen', close: 'Schließen', paused: 'Pause', resume: 'Weiter', quit: 'Beenden', music: 'Musik', sfx: 'Sound', shake: 'Wackeln', language: 'Sprache', on: 'An', off: 'Aus', level: 'Level', win: 'LEVEL GESCHAFFT!', lose: 'TRUPP BESIEGT!', boss: 'BOSS!', heroes: 'Helden übrig', double: 'Doppeltes Gold', drag: 'Ziehen zum Lenken', mouse: 'Maus bewegen', max: 'MAX', lvl: 'St', upCrowd: 'Größerer Trupp', upCrowdD: '+3 Helden zu Beginn', upPower: 'Torkraft', upPowerD: '+8% von Toren', upArmor: 'Rüstung', upArmorD: 'Weniger Verluste', upGold: 'Gold', upGoldD: '+10% Gold' },
  fr: { play: 'JOUER', again: 'SUIVANT', retry: 'REJOUER', home: 'Accueil', upgrades: 'Améliorations', settings: 'Réglages', close: 'Fermer', paused: 'Pause', resume: 'Reprendre', quit: 'Terminer', music: 'Musique', sfx: 'Son', shake: 'Secousses', language: 'Langue', on: 'Oui', off: 'Non', level: 'Niveau', win: 'NIVEAU RÉUSSI !', lose: 'ESCOUADE PERDUE !', boss: 'BOSS !', heroes: 'Héros restants', double: 'Or doublé', drag: 'Glisse pour diriger', mouse: 'Bouge la souris', max: 'MAX', lvl: 'Nv', upCrowd: 'Plus de héros', upCrowdD: '+3 au départ', upPower: 'Force des portes', upPowerD: '+8% des portes', upArmor: 'Armure', upArmorD: 'Moins de pertes', upGold: 'Or', upGoldD: "+10% d'or" },
  ja: { play: 'プレイ', again: '次のレベル', retry: 'もう一度', home: 'ホーム', upgrades: '強化', settings: '設定', close: '閉じる', paused: '一時停止', resume: '続ける', quit: '終了', music: '音楽', sfx: '効果音', shake: '画面の揺れ', language: '言語', on: 'オン', off: 'オフ', level: 'レベル', win: 'レベルクリア!', lose: '全滅!', boss: 'ボス!', heroes: '残りの勇者', double: 'ゴールド2倍', drag: 'ドラッグで操作', mouse: 'マウスで操作', max: '最大', lvl: 'Lv', upCrowd: '大軍団', upCrowdD: '開始時の勇者+3', upPower: 'ゲートの力', upPowerD: 'ゲート効果+8%', upArmor: '鎧', upArmorD: '失う勇者が減る', upGold: 'ゴールド', upGoldD: 'ゴールド+10%' },
  zh: { play: '开始', again: '下一关', retry: '重试', home: '主页', upgrades: '升级', settings: '设置', close: '关闭', paused: '已暂停', resume: '继续', quit: '结束本局', music: '音乐', sfx: '音效', shake: '屏幕震动', language: '语言', on: '开', off: '关', level: '关卡', win: '过关!', lose: '全军覆没!', boss: '首领!', heroes: '剩余英雄', double: '金币翻倍', drag: '拖动来操控', mouse: '移动鼠标', max: '满级', lvl: 'Lv', upCrowd: '更大的队伍', upCrowdD: '开局英雄+3', upPower: '门的力量', upPowerD: '门效果+8%', upArmor: '护甲', upArmorD: '损失更少英雄', upGold: '金币', upGoldD: '金币+10%' },
}
const LANGUAGES = { en: 'English', ko: '한국어', es: 'Español', pt: 'Português', ru: 'Русский', tr: 'Türkçe', de: 'Deutsch', fr: 'Français', ja: '日本語', zh: '简体中文' }
const LANG_KEYS = Object.keys(LANGUAGES)
let lang = 'en'
const t = (key) => TEXT[lang][key] ?? TEXT.en[key] ?? key

// ---------------------------------------------------------------- save
const SAVE_KEY = 'hero_swarm'
const save = { gold: 0, runs: 0, level: 1, best: 0, up: { crowd: 0, power: 0, armor: 0, gold: 0 }, music: 0.6, sfx: 0.9, shake: 1, lang: '' }
let saveTimer = 0
function writeSave() {
  if (RENDER) return
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    const text = JSON.stringify(save)
    if (window.bridge?.storage) window.bridge.storage.set(SAVE_KEY, text).catch(() => {})
    else { try { localStorage.setItem(SAVE_KEY, text) } catch {} }
  }, 300)
}
async function readSave() {
  let text = null
  try { text = window.bridge?.storage ? await window.bridge.storage.get(SAVE_KEY, false) : localStorage.getItem(SAVE_KEY) } catch {}
  if (typeof text !== 'string' || !text) return
  try { const old = JSON.parse(text); Object.assign(save, old, { up: { ...save.up, ...old.up } }) } catch {}
}

// ---------------------------------------------------------------- platform
const platform = {
  ready: false, audioOn: true, paused: false, adOpen: false, rewardDone: null, rewarded: false,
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
      bridge.advertisement.on(events.INTERSTITIAL_STATE_CHANGED, (s) => { this.adOpen = s === 'opened' || (this.adOpen && s !== 'closed' && s !== 'failed'); if (s === 'closed' || s === 'failed') this.paused = false; applyVolume() }) // 11-28: the portal may never lift the pause it sent for the ad
      bridge.advertisement.on(events.REWARDED_STATE_CHANGED, (s) => {
        if (s === 'opened') this.adOpen = true
        if (s === 'rewarded') this.rewarded = true
        if (s === 'closed' || s === 'failed') { this.adOpen = false; this.paused = false; const done = this.rewardDone; this.rewardDone = null; done?.(this.rewarded); this.rewarded = false }
        applyVolume()
      })
    } catch (error) { console.warn('bridge', error) }
  },
  // At most one full-screen ad per 3 minutes; a rewarded ad the player chose also resets the clock.
  lastAd: Date.now(),
  interstitial() {
    if (Date.now() - this.lastAd < 180000) return
    this.lastAd = Date.now()
    try { if (this.ready) window.bridge.advertisement.showInterstitial() } catch {}
  },
  rewardedAd(done) {
    if (!this.ready) { done(false); return }
    this.rewardDone = done; this.rewarded = false; this.lastAd = Date.now()
    try { window.bridge.advertisement.showRewarded() } catch { this.rewardDone = null; done(false) }
  },
}

// ---------------------------------------------------------------- sound
let renderClock = 0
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
    for (const n of ['menu', 'run']) this.load(n).then(() => this.music(this.wanted))
  },
  async load(name) {
    try { this.buffers[name] = await this.ctx.decodeAudioData(await (await fetch(`audio/${name}.ogg`)).arrayBuffer()) } catch (error) { console.warn('sound', name, error) }
  },
  play(name, volume = 1, rate = 1) {
    if (RENDER) soundLog.push({ t: renderClock, name, volume, rate })
    if (!this.ctx || !this.buffers[name]) return
    const source = this.ctx.createBufferSource(); source.buffer = this.buffers[name]; source.playbackRate.value = rate
    const gain = this.ctx.createGain(); gain.gain.value = volume
    source.connect(gain); gain.connect(this.sfxGain); source.start()
  },
  music(name) {
    this.wanted = name
    if (!this.ctx || !this.buffers[name] || this.current === name) return
    this.source?.stop()
    const source = this.ctx.createBufferSource(); source.buffer = this.buffers[name]; source.loop = true
    source.connect(this.musicGain); source.start(); this.source = source; this.current = name
  },
}
function applyVolume() {
  if (!audio.ctx) return
  audio.master.gain.value = !platform.audioOn || platform.adOpen || platform.paused || document.hidden ? 0 : 1
  audio.musicGain.gain.value = save.music * 0.5
  audio.sfxGain.gain.value = save.sfx
}
document.addEventListener('visibilitychange', () => { applyVolume(); if (document.hidden) pauseRun() })

// ---------------------------------------------------------------- tuning
const UPGRADES = [
  { id: 'crowd', name: 'upCrowd', desc: 'upCrowdD', base: 40, grow: 1.45, max: 20 },
  { id: 'power', name: 'upPower', desc: 'upPowerD', base: 60, grow: 1.5, max: 20 },
  { id: 'armor', name: 'upArmor', desc: 'upArmorD', base: 60, grow: 1.5, max: 20 },
  { id: 'gold', name: 'upGold', desc: 'upGoldD', base: 90, grow: 1.6, max: 20 },
]
const upCost = (u) => Math.round(u.base * Math.pow(u.grow, save.up[u.id]))
const HALF = 6, SPEED = 15, GAP = 30
const THEMES = [
  { sky: 0x8fe0ff, fog: 0xbfeeff, side: 0x7fd65a, track: '#f4d27a', stripe: '#e9bf5c', tree: [0x3fb54a, 0x2f9e44] },
  { sky: 0xffd1f0, fog: 0xffe8f7, side: 0xffb3d9, track: '#c7f5ee', stripe: '#a8ebe0', tree: [0xff5da2, 0x6fe3d2] },
  { sky: 0xa8d6ff, fog: 0xe6f4ff, side: 0xe9f4ff, track: '#c9d8ee', stripe: '#b5c7e2', tree: [0x2e8b7a, 0x4aa7a0] },
  { sky: 0x1a1140, fog: 0x2b1f63, side: 0x2d2653, track: '#4c4285', stripe: '#5d52a0', tree: [0x2ee6a6, 0xff4fd8] },
]

// ---------------------------------------------------------------- scene
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 400)
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8fc0, 2))
const sun = new THREE.DirectionalLight(0xfff2d8, 1.2); sun.position.set(-0.4, 1, 0.5); scene.add(sun)

// Sprites: one 4 x 4 atlas, drawn as camera-facing quads in one draw call per group.
const atlas = new THREE.TextureLoader().load('art/atlas.webp', () => { atlasReady = true })
atlas.colorSpace = THREE.SRGBColorSpace
let atlasReady = false
const HERO_TILES = [0, 1, 2, 3, 4, 5], ENEMY_TILES = [6, 7, 8, 9, 10, 11, 12], BOSS_TILES = [13, 14, 15]
function spriteMesh(count) {
  const geometry = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)
  const tile = new THREE.InstancedBufferAttribute(new Float32Array(count * 2), 2)
  geometry.setAttribute('tile', tile)
  const material = new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.45, transparent: false })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute vec2 tile;\n' + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv * 0.25 + tile;')
  }
  const mesh = new THREE.InstancedMesh(geometry, material, count)
  mesh.frustumCulled = false; mesh.count = 0
  mesh.setTile = (i, n) => { tile.setXY(i, (n % 4) * 0.25, (3 - Math.floor(n / 4)) * 0.25); tile.needsUpdate = true }
  return mesh
}
const MAX_SHOWN = 360
const heroMesh = spriteMesh(MAX_SHOWN); scene.add(heroMesh)
const enemyMesh = spriteMesh(1200); scene.add(enemyMesh)
const bossMesh = spriteMesh(1); scene.add(bossMesh)
const shadowMesh = new THREE.InstancedMesh(new THREE.CircleGeometry(0.5, 10).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x241a4a, transparent: true, opacity: 0.22, depthWrite: false }), MAX_SHOWN + 1201)
shadowMesh.frustumCulled = false; shadowMesh.renderOrder = -1; scene.add(shadowMesh)
for (let i = 0; i < MAX_SHOWN; i++) heroMesh.setTile(i, HERO_TILES[i % HERO_TILES.length])

const dummy = new THREE.Object3D()
const world = { track: null, side: null, trees: null, gates: [], squads: [], saws: [], length: 0, theme: 0, decor: [] }

function trackTexture(theme) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = theme.track; g.fillRect(0, 0, 64, 256)
  g.fillStyle = theme.stripe; g.fillRect(0, 0, 64, 128)
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(0, 0, 3, 256); g.fillRect(61, 0, 3, 256)
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  return texture
}
function gateTexture(text, good) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 192
  const g = c.getContext('2d')
  g.fillStyle = good ? 'rgba(40,150,255,0.55)' : 'rgba(255,60,80,0.55)'; g.fillRect(0, 0, 256, 192)
  g.strokeStyle = good ? '#cfe8ff' : '#ffd0d6'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 182)
  g.font = '900 96px Arial Rounded MT Bold, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.lineWidth = 14; g.strokeStyle = '#24183f'; g.strokeText(text, 128, 100); g.fillStyle = '#fff'; g.fillText(text, 128, 100)
  const texture = new THREE.CanvasTexture(c); texture.colorSpace = THREE.SRGBColorSpace
  return texture
}
const gateGeometry = new THREE.PlaneGeometry(HALF - 0.3, 3.2).translate(0, 1.6, 0)
const postGeometry = new THREE.BoxGeometry(0.35, 3.6, 0.35).translate(0, 1.8, 0)
const postMaterial = new THREE.MeshLambertMaterial({ color: 0xffffff })
const sawGeometry = new THREE.CylinderGeometry(1.25, 1.25, 0.25, 16).rotateZ(Math.PI / 2)
const sawMaterial = new THREE.MeshLambertMaterial({ color: 0xb8c2d6 })

function clearWorld() {
  for (const g of world.gates) for (const side of g.sides) { scene.remove(side.mesh); side.mesh.material.map.dispose(); side.mesh.material.dispose() }
  for (const g of world.gates) for (const p of g.posts) scene.remove(p)
  for (const s of world.saws) scene.remove(s.mesh)
  for (const d of world.decor) scene.remove(d)
  world.gates = []; world.squads = []; world.saws = []; world.decor = []
}

const good = (g) => g.op === '+' || g.op === 'x'
const result = (v, n) => (v.op === '+' ? n + v.v : v.op === 'x' ? n * v.v : v.op === '-' ? n - v.v : n / v.v)
const nice = (v) => (v < 20 ? Math.round(v) : v < 200 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10)
function rollPair(n, level) {
  n = Math.max(1, n)
  if (Math.random() < 0.26 && n >= 6) {
    // A little sum: two helpful gates, one clearly better once you count.
    const k = pick([2, 3])
    const add = nice(n * (k - 1) * pick([0.6, 0.7, 1.4, 1.6]))
    return [{ op: 'x', v: k }, { op: '+', v: Math.max(5, add) }]
  }
  const helpful = pick([{ op: 'x', v: pick([2, 2, 3]) }, { op: '+', v: nice(Math.max(4 + level * 2, n * rnd(0.4, 0.9))) }])
  const harmful = pick([{ op: '-', v: nice(Math.max(3, n * rnd(0.3, 0.6))) }, { op: '/', v: pick([2, 3]) }, { op: '+', v: nice(Math.max(2, n * 0.05)) }])
  return [helpful, harmful]
}
const label = (g) => (g.op === 'x' ? '×' : g.op === '/' ? '÷' : g.op) + g.v

function setGate(gate, pair, n) {
  if (Math.random() < 0.5) pair = [pair[1], pair[0]]
  gate.sides.forEach((side, i) => {
    side.value = pair[i]
    side.mesh.material.map?.dispose()
    side.mesh.material.map = gateTexture(label(pair[i]), good(pair[i]) && !(pair[i].op === '+' && pair[i].v < n * 0.1 && n > 20))
    side.mesh.material.opacity = 1; side.mesh.material.needsUpdate = true
  })
  gate.set = true
}

function buildLevel(level) {
  clearWorld()
  const theme = THEMES[(level - 1) % THEMES.length]
  world.theme = theme
  scene.background = new THREE.Color(theme.sky); scene.fog = new THREE.Fog(theme.fog, 60, 170)
  const segments = 9 + Math.min(10, Math.floor(level / 2))
  world.length = segments * GAP + 40
  if (!world.track) {
    world.track = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial())
    world.side = new THREE.Mesh(new THREE.PlaneGeometry(600, 1).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial())
    world.side.position.y = -0.05
    scene.add(world.track, world.side)
  }
  const length = world.length + 120
  world.track.scale.z = length; world.track.position.z = -length / 2 + 20
  world.side.scale.z = length; world.side.position.z = -length / 2 + 20
  world.track.material.map?.dispose()
  world.track.material.map = trackTexture(theme); world.track.material.map.repeat.set(1, length / 8); world.track.material.needsUpdate = true
  world.side.material.color.set(theme.side)
  const treeGeometry = new THREE.ConeGeometry(1.2, 3.2, 7).translate(0, 1.6, 0)
  for (let z = 10; z > -length; z -= 7) for (const side of [-1, 1]) {
    const tree = new THREE.Mesh(treeGeometry, new THREE.MeshLambertMaterial({ color: pick(theme.tree) }))
    tree.position.set(side * rnd(HALF + 2, HALF + 14), 0, z + rnd(-2, 2)); tree.scale.setScalar(rnd(0.8, 1.5))
    scene.add(tree); world.decor.push(tree)
  }
  let z = -30, depth = 0, best = 1 + save.up.crowd * 3
  for (let i = 0; i < segments; i++, z -= GAP) {
    const kind = i === 0 ? 'gate' : pick(['gate', 'gate', 'gate', 'squad', 'saw'])
    if (kind === 'gate') {
      const gate = { z, used: false, set: false, sides: [], posts: [] }
      for (const x of [-HALF / 2, HALF / 2]) {
        const mesh = new THREE.Mesh(gateGeometry, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0 }))
        mesh.position.set(x, 0, z); scene.add(mesh)
        gate.sides.push({ x, value: null, mesh })
      }
      for (const x of [-HALF, 0, HALF]) { const post = new THREE.Mesh(postGeometry, postMaterial); post.position.set(x, 0, z); scene.add(post); gate.posts.push(post) }
      const pair = rollPair(best, level)
      setGate(gate, pair, best)
      const p = 1 + save.up.power * 0.08
      best = Math.max(...pair.map((v) => (v.op === '+' ? best + v.v * p : v.op === 'x' ? best * (1 + (v.v - 1) * p) : result(v, best))))
      world.gates.push(gate); depth++
    } else if (kind === 'squad') {
      const n = Math.max(3, Math.round(best * rnd(0.2, 0.35)))
      world.squads.push({ z, x: rnd(-2, 2), n, fighting: false, tile: pick(ENEMY_TILES) })
      best -= n * (1 - Math.min(0.6, save.up.armor * 0.03))
    } else {
      const mesh = new THREE.Mesh(sawGeometry, sawMaterial); const x = pick([-3, 0, 3])
      mesh.position.set(x, 1.1, z); scene.add(mesh)
      world.saws.push({ z, x, mesh, hit: false })
      best *= 1 - 0.3 * (1 - Math.min(0.6, save.up.armor * 0.03))  // a big squad cannot fully dodge a saw
    }
  }
  world.bossZ = -world.length
  // The boss falls if the squad arrives with more than hp / 4.7 heroes (see the fight in step()).
  const share = Math.min(0.6, 0.3 + (level - 1) * 0.03)
  world.best = Math.round(best)
  world.boss = { hp: Math.round(Math.max(30, best * share * 4.7)), max: 0, tile: BOSS_TILES[(level - 1) % BOSS_TILES.length], alive: true }
  world.boss.max = world.boss.hp
}

// ---------------------------------------------------------------- run state
const game = { state: 'load', n: 1, shownN: 1, x: 0, z: 0, vx: 0, phase: 'run', bossTime: 0, finished: false, gold: 0, shake: 0, firstAction: false, doubled: false, won: false, fight: 0 }
const input = { x: 0, active: false, id: null, ox: 0, base: 0, keys: new Set() }
const startCrowd = () => 1 + save.up.crowd * 3
const armor = () => 1 - Math.min(0.6, save.up.armor * 0.03)
const power = () => 1 + save.up.power * 0.08

const LANE = HALF / 2 - 0.45
const spacing = (shown) => Math.min(0.62, LANE / Math.sqrt(Math.max(1, shown)))
function radius(n) { const list = units(n); const area = list.reduce((a, s) => a + s * s, 0); return Math.min(LANE, Math.sqrt(area / 6)) }

function startRun() {
  audio.unlock(); audio.play('click')
  buildLevel(save.level)
  Object.assign(game, { n: startCrowd(), shownN: startCrowd(), x: 0, z: 0, vx: 0, phase: 'run', bossTime: 0, finished: false, gold: 0, shake: 0, firstAction: false, doubled: false, won: false, fight: 0 })
  show('hud'); show('count'); hide_('title'); hide_('result'); hide_('pause'); hide_('panel'); hide_('bossBar')
  game.state = 'run'; audio.music('run')
  platform.message('gameplay_started')
  if (save.runs === 0) setHint(navigator.maxTouchPoints > 0 ? t('drag') : t('mouse'))
}
function setHint(text) { $('hint').textContent = text; $('hint').classList.toggle('on', !!text) }
function pauseRun() { if (game.state !== 'run') return; game.state = 'pause'; show('pause'); platform.message('gameplay_stopped') }
function resumeRun() { if (game.state !== 'pause') return; platform.paused = false; audio.unlock(); hide_('pause'); game.state = 'run'; last = performance.now(); platform.message('gameplay_started') }

function changeCount(next, at) {
  const before = game.n
  game.n = Math.max(0, Math.round(next))
  const diff = game.n - before
  if (!diff) return
  const c = $('count'); c.classList.remove('hit', 'up'); void c.offsetWidth; c.classList.add(diff > 0 ? 'up' : 'hit')
  floatText((diff > 0 ? '+' : '') + fmt(diff), game.x, at ?? game.z, diff > 0 ? '#2ee6a6' : '#ff4f6b', Math.abs(diff) > 200)
  if (game.n <= 0) endRun(false)
}

function step(dt) {
  steer(dt)
  if (game.phase === 'run') {
    game.z -= SPEED * dt * (game.fight > 0 ? 0.25 : 1)
    const next = world.gates.find((g) => !g.used)
    if (next) {
      const near = game.z - next.z < 22
      next.sides.forEach((side, i) => {
        const chosen = (game.x < 0) === (i === 0)
        side.mesh.material.opacity = near ? (chosen ? 1 : 0.4) : 1
        side.mesh.scale.y = near && chosen ? 1.08 : 1
      })
    }
    for (const gate of world.gates) {
      if (gate.used || game.z > gate.z) continue
      gate.used = true
      const side = game.x < 0 ? gate.sides[0] : gate.sides[1]
      const v = side.value, p = power()
      const next = v.op === '+' ? game.n + v.v * p : v.op === 'x' ? game.n * (1 + (v.v - 1) * p) : v.op === '-' ? game.n - v.v * armor() : game.n / v.v
      side.mesh.material.opacity = 0.15
      audio.play(good(v) ? 'levelup' : 'deny', good(v) ? 0.55 : 0.6, good(v) ? clamp(0.9 + Math.log10(game.n + 1) * 0.08, 0.9, 1.4) : 1)
      if (good(v)) burst(side.x, gate.z, 18, 0x7fd3ff)
      changeCount(next, gate.z)
    }
    for (const saw of world.saws) {
      saw.mesh.rotation.x += dt * 12
      if (saw.hit || Math.abs(game.z - saw.z) > 0.8) continue
      const r = radius(game.n)
      if (Math.abs(saw.x - game.x) < r + 1.1) {
        saw.hit = true
        const overlap = clamp((r + 1.1 - Math.abs(saw.x - game.x)) / (2 * r + 0.1), 0.15, 0.6)
        audio.play('crunch', 0.8); game.shake = 0.4
        changeCount(game.n * (1 - overlap * armor()))
      }
    }
    for (const squad of world.squads) {
      if (squad.n <= 0 || game.z > squad.z + 1.5) continue
      if (game.z <= squad.z + 1.5) {
        // Both sides lose heroes at the same rate until one is gone.
        const rate = Math.max(10, (game.n + squad.n) * 1.6) * dt
        const loss = Math.min(rate, squad.n, game.n / armor())
        squad.n -= loss; game.fight = 0.15
        if (Math.random() < 0.5) audio.play(Math.random() < 0.5 ? 'gulp1' : 'gulp2', 0.4, rnd(0.8, 1.3))
        if (Math.random() < 0.3) burst(rnd(-2, 2) + squad.x, squad.z, 2, 0xffffff)
        changeCount(game.n - loss * armor())
        if (squad.n <= 0) { audio.play('big', 0.8); game.shake = 0.3 }
      }
    }
    game.fight -= dt
    if (game.z <= world.bossZ + 6 && game.n > 0) { $('bossText').textContent = fmt(world.boss.hp); game.phase = 'boss'; banner(t('boss')); audio.play('huge', 0.9); show('bossBar') }
  } else if (game.phase === 'boss') {
    const boss = world.boss
    game.bossTime += dt
    game.z = lerp(game.z, world.bossZ + 3.2, clamp(dt * 3, 0, 1))
    const hit = Math.max(1, game.n) * 2.2 * dt
    boss.hp -= hit
    const back = (boss.max / 10) * dt * armor()
    if (Math.random() < 0.6) audio.play('crunch', 0.35, rnd(0.8, 1.2))
    if (Math.random() < 0.4) burst(rnd(-2.5, 2.5), world.bossZ, 3)
    game.shake = Math.max(game.shake, 0.12)
    $('bossFill').style.width = `${clamp(boss.hp / boss.max, 0, 1) * 100}%`; $('bossText').textContent = fmt(Math.max(0, boss.hp))
    if (boss.hp <= 0) { boss.alive = false; burst(0, world.bossZ, 80, null, 2.2); audio.play('huge', 1); game.shake = 1; endRun(true); return }
    changeCount(game.n - back)
  }
  updateHud()
}

function steer(dt) {
  let target = game.x
  if (BOT) target = botTarget()
  else {
    const k = input.keys
    if (k.has('ArrowLeft') || k.has('KeyA')) target = game.x - 12 * dt
    else if (k.has('ArrowRight') || k.has('KeyD')) target = game.x + 12 * dt
    else if (input.active) target = input.x
  }
  if (Math.abs(target - game.x) > 0.05 && !game.firstAction) { game.firstAction = true; setTimeout(() => setHint(''), 900) }
  const r = radius(game.n)
  target = clamp(target, -HALF + r, HALF - r)
  game.x = lerp(game.x, target, clamp(dt * 10, 0, 1))
}
function botTarget() {
  const gate = world.gates.find((g) => !g.used)
  const saw = world.saws.find((s) => !s.hit && s.z < game.z)
  if (saw && (!gate || saw.z > gate.z) && game.z - saw.z < 12) return saw.x > 0 ? -HALF : saw.x < 0 ? HALF : HALF
  if (!gate) return 0
  return result(gate.sides[0].value, game.n) >= result(gate.sides[1].value, game.n) ? -HALF : HALF
}

function endRun(won) {
  if (game.finished) return
  game.finished = true; game.state = 'over'; game.won = won
  platform.message('gameplay_stopped')
  audio.play(won ? 'levelup' : 'end'); audio.music('menu')
  const bonus = 1 + save.up.gold * 0.1
  game.gold = Math.round((won ? 40 + save.level * 15 + Math.sqrt(game.n) * 4 : 10 + save.level * 4) * bonus)
  save.gold += game.gold; save.runs++
  if (won) { save.level++; save.best = Math.max(save.best, Math.round(game.n)) }
  writeSave()
  $('resTitle').textContent = won ? t('win') : t('lose')
  $('resEatenLabel').textContent = t('heroes'); $('resEaten').textContent = fmt(game.n)
  $('resGold').textContent = `+${fmt(game.gold)}`
  $('doubleBtn').textContent = t('double'); $('doubleBtn').disabled = false; $('doubleBtn').classList.toggle('hide', !platform.ready)
  $('againBtn').textContent = won ? t('again') : t('retry'); $('homeBtn').textContent = t('home')
  renderUpgrades($('resUp')); $('againBtn').classList.add('pulse')
  window.__runs = window.__runs || []; window.__runs.push({ won, n: Math.round(game.n), level: save.level - (won ? 1 : 0), gold: game.gold })
  setTimeout(() => { show('result'); hide_('hud'); hide_('count'); hide_('bossBar') }, won ? 1100 : 700)
  if (save.runs >= 2) setTimeout(() => platform.interstitial(), 1200)
}

// ---------------------------------------------------------------- effects
const SPARKS = 200
const sparkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.25, 0.25), new THREE.MeshBasicMaterial({ color: 0xffffff }), SPARKS)
sparkMesh.frustumCulled = false; scene.add(sparkMesh)
const sparks = Array.from({ length: SPARKS }, () => ({ life: 0 }))
let sparkAt = 0
for (let i = 0; i < SPARKS; i++) { sparkMesh.setColorAt(i, new THREE.Color(0xffffff)); dummy.position.set(0, -99, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); sparkMesh.setMatrixAt(i, dummy.matrix) }
const tmpColor = new THREE.Color()
function burst(x, z, count, color, size = 1) {
  for (let i = 0; i < count; i++) {
    const s = sparks[sparkAt], a = rnd(0, 6.28), v = rnd(3, 9) * size
    Object.assign(s, { life: rnd(0.4, 0.8), x, y: 1, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: rnd(5, 12) * size, s: rnd(0.6, 1.4) * size })
    sparkMesh.setColorAt(sparkAt, tmpColor.set(color ?? pick([0xffd23f, 0xff4f8b, 0x2ee6a6, 0x7b4dff, 0xffffff])))
    sparkAt = (sparkAt + 1) % SPARKS
  }
  sparkMesh.instanceColor.needsUpdate = true
}
function updateSparks(dt) {
  for (let i = 0; i < SPARKS; i++) {
    const s = sparks[i]
    if (s.life <= 0) continue
    s.life -= dt; s.vy -= 24 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt
    dummy.position.set(s.x, s.life > 0 ? Math.max(0.1, s.y) : -99, s.z); dummy.rotation.set(s.life * 8, s.life * 5, 0); dummy.scale.setScalar(s.life > 0 ? s.s : 0); dummy.updateMatrix()
    sparkMesh.setMatrixAt(i, dummy.matrix)
  }
  sparkMesh.instanceMatrix.needsUpdate = true
}
const projected = new THREE.Vector3()
function screenOf(x, y, z) { projected.set(x, y, z).project(camera); return [(projected.x * 0.5 + 0.5) * innerWidth, (-projected.y * 0.5 + 0.5) * innerHeight] }
function floatText(text, x, z, color, big) {
  const [sx, sy] = screenOf(x, 2.5, z)
  const span = document.createElement('span')
  span.textContent = text; span.style.left = `${sx}px`; span.style.top = `${sy}px`; span.style.color = color
  if (big) span.style.fontSize = '38px'
  $('float').appendChild(span); setTimeout(() => span.remove(), 800)
}
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on') }

// ---------------------------------------------------------------- drawing the crowd and enemies
const GOLDEN = Math.PI * (3 - Math.sqrt(5))
const TIERS = [[10000, 5.6], [1000, 4.4], [100, 3.3], [10, 2.3], [1, 1.45]]
// Units to draw for a count, biggest first: 8,926 -> 8 giants, 9 big, 2 medium, 6 small.
function units(n) {
  const list = []
  let left = Math.max(0, Math.round(n))
  for (const [value, size] of TIERS) {
    let k = Math.floor(left / value)
    if (value === 10000) k = Math.min(k, 12)
    left -= k * value
    for (let i = 0; i < k; i++) list.push(size)
  }
  return list
}
// Spiral placement that keeps the whole group inside one lane.
function layout(list, maxR) {
  const area = list.reduce((a, s) => a + s * s, 0) || 1
  const scale = Math.min(1, (maxR * maxR * 10) / area)
  let cum = 0
  return list.map((size, i) => {
    cum += size * size
    const r = Math.sqrt(Math.max(0, cum - size * size * 0.5) / area) * Math.min(maxR, Math.sqrt(area / 6))
    const a = i * GOLDEN
    return [Math.cos(a) * r, Math.sin(a) * r, size * Math.sqrt(scale)]
  })
}
let clock = 0
function drawCrowd(now) {
  game.shownN = lerp(game.shownN, game.n, 0.25)
  const q = camera.quaternion
  const mine = layout(units(game.n > 0 ? Math.max(1, game.shownN) : 0), LANE)
  const shown = Math.min(MAX_SHOWN, mine.length)
  for (let i = 0; i < shown; i++) {
    const [ox, oz, size] = mine[i]
    const bob = Math.abs(Math.sin(now * 0.012 + i * 1.7)) * 0.16 * size
    dummy.position.set(game.x + ox, bob, game.z + oz * 0.85)
    dummy.quaternion.copy(q); dummy.scale.setScalar(size); dummy.updateMatrix()
    heroMesh.setMatrixAt(i, dummy.matrix)
    dummy.quaternion.identity(); dummy.position.y = 0.03; dummy.scale.set(size * 0.45, 1, size * 0.45); dummy.updateMatrix()
    shadowMesh.setMatrixAt(i, dummy.matrix)
  }
  heroMesh.count = shown; heroMesh.instanceMatrix.needsUpdate = true
  let e = 0
  for (const squad of world.squads) {
    if (squad.n <= 0 || squad.z < game.z - 70) continue
    for (const [ox, oz, size] of layout(units(squad.n), HALF - 1.2)) {
      if (e >= 1200) break
      dummy.position.set(squad.x + ox, Math.abs(Math.sin(now * 0.01 + e)) * 0.1 * size, squad.z - 1 - oz * 0.8)
      dummy.quaternion.copy(q); dummy.scale.setScalar(size); dummy.updateMatrix()
      enemyMesh.setMatrixAt(e, dummy.matrix); enemyMesh.setTile(e, squad.tile)
      dummy.quaternion.identity(); dummy.position.y = 0.03; dummy.scale.set(size * 0.45, 1, size * 0.45); dummy.updateMatrix()
      shadowMesh.setMatrixAt(MAX_SHOWN + 1 + e, dummy.matrix)
      e++
    }
  }
  enemyMesh.count = e; enemyMesh.instanceMatrix.needsUpdate = true
  for (let i = shown; i < MAX_SHOWN; i++) { dummy.position.set(0, -99, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); shadowMesh.setMatrixAt(i, dummy.matrix) }
  for (let i = MAX_SHOWN + 1 + e; i < MAX_SHOWN + 1201; i++) { dummy.position.set(0, -99, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); shadowMesh.setMatrixAt(i, dummy.matrix) }
  shadowMesh.instanceMatrix.needsUpdate = true
  const boss = world.boss
  if (boss && boss.alive && world.bossZ > game.z - 90) {
    const pulse = game.phase === 'boss' ? 1 + Math.sin(now * 0.03) * 0.04 : 1
    dummy.position.set(0, 0, world.bossZ); dummy.quaternion.copy(q); dummy.scale.setScalar(7.5 * pulse); dummy.updateMatrix()
    bossMesh.setMatrixAt(0, dummy.matrix); bossMesh.setTile(0, boss.tile); bossMesh.count = 1
  } else bossMesh.count = 0
  bossMesh.instanceMatrix.needsUpdate = true
  const c = $('count')
  if (!c.classList.contains('hide')) {
    const [sx, sy] = screenOf(game.x, 2.6 + radius(game.n) * 0.4, game.z)
    c.style.left = `${sx}px`; c.style.top = `${sy}px`; c.textContent = fmt(game.n)
  }
}

const enemyTags = []
function drawTags() {
  let used = 0
  for (const squad of world.squads) {
    if (squad.n <= 0 || squad.z < game.z - 60 || squad.z > game.z + 2 || game.state === 'title') continue
    let tag = enemyTags[used]
    if (!tag) { tag = document.createElement('div'); tag.className = 'count hit'; document.body.appendChild(tag); enemyTags.push(tag) }
    const [sx, sy] = screenOf(squad.x, 2.4, squad.z - 1)
    tag.style.left = `${sx}px`; tag.style.top = `${sy}px`; tag.textContent = fmt(squad.n); tag.style.display = ''
    used++
  }
  for (let i = used; i < enemyTags.length; i++) enemyTags[i].style.display = 'none'
}

function updateView(dt) {
  const wide = innerWidth / innerHeight
  const r = radius(game.n)
  const height = (6.5 + r * 1.3) * (wide < 1 ? 1.3 : 1), back = height * 1.2
  const shake = game.shake * (save.shake ? 1 : 0)
  game.shake = Math.max(0, game.shake - dt * 2)
  camera.position.x = lerp(camera.position.x, game.x * 0.5, clamp(dt * 4, 0, 1)) + rnd(-shake, shake) * 0.4
  camera.position.y = lerp(camera.position.y, height, clamp(dt * 3, 0, 1))
  camera.position.z = game.z + back + rnd(-shake, shake) * 0.4
  camera.lookAt(camera.position.x * 0.6, 0, game.z - 7)
}

function updateHud() {
  $('time').textContent = `${t('lvl')} ${save.level}`
  $('score').textContent = fmt(save.gold)
  $('sizeText').textContent = ''
  $('eatenBar').style.width = `${clamp(-game.z / world.length, 0, 1) * 100}%`
  $('eatenText').textContent = ''
}

// ---------------------------------------------------------------- menus
function show(id) { $(id).classList.remove('hide') }
function hide_(id) { $(id).classList.add('hide') }
function sync() {
  $('townName').textContent = `${t('level')} ${save.level}`
  $('townLock').textContent = ''
  $('playBtn').textContent = t('play'); $('upBtn').textContent = t('upgrades')
  $('goldTitle').textContent = fmt(save.gold); $('goldPanel').textContent = fmt(save.gold)
  $('pauseTitle').textContent = t('paused'); $('resumeBtn').textContent = t('resume'); $('quitBtn').textContent = t('quit')
  $('panelClose').textContent = t('close'); $('playBtn').classList.add('pulse')
}
function renderUpgrades(host) {
  host.innerHTML = ''; host.className = 'upgrades'
  for (const u of UPGRADES) {
    const level = save.up[u.id], full = level >= u.max, cost = upCost(u), can = !full && save.gold >= cost
    const b = document.createElement('button')
    b.className = `up${can ? ' can' : ''}`
    b.innerHTML = `<span>${t(u.name)} ${t('lvl')}${level}</span><small>${t(u.desc)}</small><span class="cost">${full ? t('max') : `<i class="coin"></i>${fmt(cost)}`}</span>`
    b.addEventListener('click', () => {
      if (full) return
      if (save.gold < cost) { audio.play('deny'); return }
      save.gold -= cost; save.up[u.id]++; audio.play('buy'); writeSave(); sync(); renderUpgrades(host)
    })
    host.appendChild(b)
  }
}
function openPanel(kind) {
  audio.unlock(); audio.play('click')
  const body = $('panelBody'); body.innerHTML = ''
  hide_('title'); show('panel'); sync()
  $('panelTitle').textContent = t(kind === 'up' ? 'upgrades' : 'settings')
  $('goldPanel').parentElement.classList.toggle('hide', kind === 'set')
  if (kind === 'up') renderUpgrades(body)
  else renderSettings(body)
}
function renderSettings(host) {
  host.innerHTML = ''; host.className = ''
  for (const key of ['music', 'sfx']) {
    const row = document.createElement('label'); row.className = 'opt'
    row.innerHTML = `<span>${t(key)}</span><input type="range" min="0" max="1" step="0.05" value="${save[key]}">`
    row.querySelector('input').addEventListener('input', (e) => { save[key] = Number(e.target.value); applyVolume(); writeSave() })
    host.appendChild(row)
  }
  const toggle = (label, text, press) => {
    const row = document.createElement('div'); row.className = 'opt'
    row.innerHTML = `<span>${t(label)}</span><button class="sub">${text()}</button>`
    row.querySelector('button').addEventListener('click', (e) => { audio.play('click'); press(); e.target.textContent = text(); writeSave() })
    host.appendChild(row)
  }
  toggle('shake', () => t(save.shake ? 'on' : 'off'), () => { save.shake = save.shake ? 0 : 1 })
  toggle('language', () => LANGUAGES[lang], () => { lang = LANG_KEYS[(LANG_KEYS.indexOf(lang) + 1) % LANG_KEYS.length]; save.lang = lang; sync(); $('panelTitle').textContent = t('settings'); renderSettings(host) })
}
function goHome() {
  hide_('result'); hide_('pause'); hide_('hud'); hide_('panel'); hide_('count'); hide_('bossBar'); show('title'); sync()
  game.state = 'title'; audio.music('menu')
  buildLevel(save.level); Object.assign(game, { n: startCrowd(), shownN: startCrowd(), x: 0, z: 0 })
}

$('playBtn').addEventListener('click', startRun)
$('againBtn').addEventListener('click', startRun)
$('homeBtn').addEventListener('click', () => { audio.play('click'); goHome() })
$('upBtn').addEventListener('click', () => openPanel('up'))
$('setBtn').addEventListener('click', () => openPanel('set'))
$('panelClose').addEventListener('click', () => { audio.play('click'); hide_('panel'); show('title'); sync() })
$('pauseBtn').addEventListener('click', () => { audio.play('click'); pauseRun() })
$('resumeBtn').addEventListener('click', resumeRun)
$('quitBtn').addEventListener('click', () => { hide_('pause'); game.state = 'run'; endRun(false) })
$('doubleBtn').addEventListener('click', () => {
  $('doubleBtn').disabled = true
  platform.rewardedAd((ok) => {
    if (ok && !game.doubled) { game.doubled = true; save.gold += game.gold; $('resGold').textContent = `+${fmt(game.gold * 2)}`; audio.play('buy'); writeSave(); renderUpgrades($('resUp')) } else if (!ok) $('doubleBtn').disabled = false
  })
})

// Input: the squad follows the finger or the mouse sideways.
const toTrack = (clientX) => clamp((clientX / innerWidth - 0.5) * 2, -1, 1) * HALF * 1.15
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock()
  if (e.pointerType === 'mouse') return
  input.id = e.pointerId; input.ox = e.clientX; input.base = game.x; input.active = true; input.x = game.x
  canvas.setPointerCapture?.(e.pointerId)
})
addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { input.active = true; input.x = toTrack(e.clientX); return }
  if (e.pointerId !== input.id) return
  input.x = input.base + ((e.clientX - input.ox) / innerWidth) * HALF * 3
})
const lift = (e) => { if (e.pointerId === input.id) { input.id = null; input.active = false } }
addEventListener('pointerup', lift); addEventListener('pointercancel', lift)
addEventListener('keydown', (e) => {
  input.keys.add(e.code); if (input.id == null) input.active = false // keys take over until the mouse moves again
  if (e.code === 'KeyP') { if (game.state === 'run') pauseRun(); else if (game.state === 'pause') resumeRun() }
  if (e.code === 'Enter' && game.state === 'title' && $('panel').classList.contains('hide')) startRun()
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault()
})
addEventListener('keyup', (e) => input.keys.delete(e.code))
addEventListener('blur', () => input.keys.clear())

function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 2 : 1.5))
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 58 : 48; camera.updateProjectionMatrix()
}
addEventListener('resize', resize)

// ---------------------------------------------------------------- loop
let last = performance.now()
function frame(now) {
  if (RENDER) return
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  if (game.state === 'run' && !platform.adOpen && !platform.paused) {
    if (TURBO) { for (let i = 0; i < TURBO && game.state === 'run'; i++) step(1 / 60) } else step(dt)
  }
  if (game.state === 'title') game.z -= dt * 2
  updateSparks(dt); drawCrowd(now); updateView(dt); drawTags()
  renderer.render(scene, camera)
}

async function boot() {
  $('loadbar').style.width = '30%'
  await platform.init()
  $('loadbar').style.width = '55%'
  await readSave()
  const asked = (window.bridge?.platform?.language || navigator.language || 'en').toLowerCase().slice(0, 2)
  lang = save.lang || (LANGUAGES[asked] ? asked : 'en')
  if (LANGUAGES[Q.get('lang')]) lang = Q.get('lang')
  $('loadbar').style.width = '80%'
  resize(); buildLevel(save.level)
  Object.assign(game, { n: startCrowd(), shownN: startCrowd() })
  camera.position.set(0, 12, 14)
  game.state = 'title'; sync(); show('title')
  for (let i = 0; i < 100 && !atlasReady; i++) await new Promise((r) => setTimeout(r, 30))
  $('loadbar').style.width = '100%'
  requestAnimationFrame(frame)
  requestAnimationFrame(() => { hide_('loading'); platform.message('game_ready') })
  if (BOT && !RENDER) setTimeout(startRun, 200)
}
if (RENDER) window.__render = {
  soundLog,
  step(frames, draw = true) {
    for (let i = 0; i < frames && game.state === 'run'; i++) { renderClock += 1 / 60; step(1 / 60); updateSparks(1 / 60); updateView(1 / 60) }
    if (draw) { drawCrowd(renderClock * 1000); drawTags(); renderer.render(scene, camera) }
    return { state: game.state, n: game.n, phase: game.phase, clock: renderClock, won: game.won }
  },
}
if (BOT || RENDER || Q.has('debug')) window.__gt = { game, save, world, startRun }
window.addEventListener('error', (e) => console.error('page error', e.message))
window.__playType = 'move'; window.__play = () => ({ x: Math.round(game.x * 10) / 10 }) // first-input check
boot()
