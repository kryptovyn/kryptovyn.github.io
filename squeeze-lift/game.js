// Squeeze Lift: drag the people waiting on the landing into the lift before the doors close. Floor after floor,
// more people and stranger ones come; miss a floor's count and the run ends. Gold buys slower doors, stronger arms,
// squishier people and a wider lift. Physics and looks are in core.js.
import * as THREE from './vendor/three.module.min.js'
import * as pl from './vendor/planck.js'
import './touch_lock.js'
import { V, clamp, lerp, rnd, pick, KINDS, buildLook, partyProp, operatorLook, LIFT, makeWorld, addPassenger } from './core.js'

const Q = new URLSearchParams(location.search)
const BOT = Q.has('bot')
const TURBO = Number(Q.get('turbo') || 0)
const RENDER = Q.has('render')
const soundLog = []
const $ = (id) => document.getElementById(id)
if (Q.has('seed')) { let a = +Q.get('seed') || 1; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// ---------------------------------------------------------------- text
const TEXT = {
  en: { play: 'PLAY', again: 'PLAY AGAIN', home: 'Home', upgrades: 'Upgrades', skins: 'Lifts', settings: 'Settings', close: 'Close', paused: 'Paused', resume: 'Resume', quit: 'End run', music: 'Music', sfx: 'Sound', shake: 'Screen shake', language: 'Language', on: 'On', off: 'Off', floor: 'FLOOR', best: 'Best floor', inside: 'Inside', leftBehind: 'LEFT BEHIND!', packed: 'PACKED!', ding: 'DING!', jam: 'DOOR JAM!', closing: 'DOORS CLOSING!', double: 'Double gold', drag: 'Drag people into the lift', owned: 'Owned', use: 'Use', used: 'In use', max: 'MAX', lvl: 'Lv', upDoor: 'Slow doors', upDoorD: '+0.6 s each floor', upArm: 'Strong arms', upArmD: 'Pull harder', upSquish: 'Squishy', upSquishD: 'Everyone a bit smaller', upWide: 'Wide lift', upWideD: 'A bigger lift', upGold: 'Gold', upGoldD: '+10% gold' },
  ko: { play: '시작', again: '다시 하기', home: '처음으로', upgrades: '강화', skins: '엘리베이터', settings: '설정', close: '닫기', paused: '일시정지', resume: '계속', quit: '판 끝내기', music: '배경음', sfx: '효과음', shake: '화면 흔들림', language: '언어', on: '켬', off: '끔', floor: '층', best: '최고 층', inside: '탄 사람', leftBehind: '두고 왔다!', packed: '꽉 찼다!', ding: '띵!', jam: '문 끼임!', closing: '문 닫힙니다!', double: '골드 2배', drag: '끌어서 엘리베이터에 태우기', owned: '보유', use: '사용', used: '사용 중', max: 'MAX', lvl: 'Lv', upDoor: '느린 문', upDoorD: '층마다 +0.6초', upArm: '힘센 팔', upArmD: '더 세게 끌기', upSquish: '말랑말랑', upSquishD: '모두 조금 작게', upWide: '넓은 엘리베이터', upWideD: '엘리베이터가 넓어짐', upGold: '골드', upGoldD: '골드 +10%' },
  es: { play: 'JUGAR', again: 'OTRA VEZ', home: 'Inicio', upgrades: 'Mejoras', skins: 'Ascensores', settings: 'Ajustes', close: 'Cerrar', paused: 'Pausa', resume: 'Seguir', quit: 'Terminar', music: 'Música', sfx: 'Sonido', shake: 'Vibración', language: 'Idioma', on: 'Sí', off: 'No', floor: 'PISO', best: 'Mejor piso', inside: 'Dentro', leftBehind: '¡SE QUEDARON FUERA!', packed: '¡LLENO!', ding: '¡DING!', jam: '¡PUERTA ATASCADA!', closing: '¡SE CIERRAN LAS PUERTAS!', double: 'Oro doble', drag: 'Arrastra a la gente al ascensor', owned: 'Tuyo', use: 'Usar', used: 'En uso', max: 'MÁX', lvl: 'Nv', upDoor: 'Puertas lentas', upDoorD: '+0,6 s por piso', upArm: 'Brazos fuertes', upArmD: 'Tira más fuerte', upSquish: 'Blanditos', upSquishD: 'Todos un poco más pequeños', upWide: 'Ascensor ancho', upWideD: 'Un ascensor más grande', upGold: 'Oro', upGoldD: '+10% de oro' },
  pt: { play: 'JOGAR', again: 'DE NOVO', home: 'Início', upgrades: 'Melhorias', skins: 'Elevadores', settings: 'Ajustes', close: 'Fechar', paused: 'Pausa', resume: 'Continuar', quit: 'Encerrar', music: 'Música', sfx: 'Som', shake: 'Tremor', language: 'Idioma', on: 'Sim', off: 'Não', floor: 'ANDAR', best: 'Melhor andar', inside: 'Dentro', leftBehind: 'FICARAM PARA TRÁS!', packed: 'LOTADO!', ding: 'DING!', jam: 'PORTA TRAVOU!', closing: 'PORTAS FECHANDO!', double: 'Ouro em dobro', drag: 'Arraste as pessoas para o elevador', owned: 'Seu', use: 'Usar', used: 'Em uso', max: 'MÁX', lvl: 'Nv', upDoor: 'Portas lentas', upDoorD: '+0,6 s por andar', upArm: 'Braços fortes', upArmD: 'Puxe mais forte', upSquish: 'Fofinhos', upSquishD: 'Todos um pouco menores', upWide: 'Elevador largo', upWideD: 'Um elevador maior', upGold: 'Ouro', upGoldD: '+10% de ouro' },
  ru: { play: 'ИГРАТЬ', again: 'ЕЩЁ РАЗ', home: 'Меню', upgrades: 'Улучшения', skins: 'Лифты', settings: 'Настройки', close: 'Закрыть', paused: 'Пауза', resume: 'Продолжить', quit: 'Завершить', music: 'Музыка', sfx: 'Звук', shake: 'Тряска', language: 'Язык', on: 'Вкл', off: 'Выкл', floor: 'ЭТАЖ', best: 'Лучший этаж', inside: 'Внутри', leftBehind: 'НЕ ВЛЕЗЛИ!', packed: 'ПОД ЗАВЯЗКУ!', ding: 'ДИНЬ!', jam: 'ДВЕРЬ ЗАЖАЛО!', closing: 'ДВЕРИ ЗАКРЫВАЮТСЯ!', double: 'Золото x2', drag: 'Тащи людей в лифт', owned: 'Есть', use: 'Выбрать', used: 'Выбрано', max: 'МАКС', lvl: 'Ур', upDoor: 'Медленные двери', upDoorD: '+0,6 с на этаж', upArm: 'Сильные руки', upArmD: 'Тянуть сильнее', upSquish: 'Мягкие', upSquishD: 'Все чуть меньше', upWide: 'Широкий лифт', upWideD: 'Лифт побольше', upGold: 'Золото', upGoldD: '+10% золота' },
  tr: { play: 'OYNA', again: 'TEKRAR', home: 'Ana menü', upgrades: 'Yükseltmeler', skins: 'Asansörler', settings: 'Ayarlar', close: 'Kapat', paused: 'Duraklatıldı', resume: 'Devam', quit: 'Bitir', music: 'Müzik', sfx: 'Ses', shake: 'Sarsıntı', language: 'Dil', on: 'Açık', off: 'Kapalı', floor: 'KAT', best: 'En iyi kat', inside: 'İçeride', leftBehind: 'DIŞARIDA KALDILAR!', packed: 'TIKLIM TIKLIM!', ding: 'DİNG!', jam: 'KAPI SIKIŞTI!', closing: 'KAPILAR KAPANIYOR!', double: 'İki kat altın', drag: 'İnsanları asansöre sürükle', owned: 'Sende', use: 'Kullan', used: 'Kullanımda', max: 'MAKS', lvl: 'Sv', upDoor: 'Yavaş kapı', upDoorD: 'Kat başına +0,6 sn', upArm: 'Güçlü kollar', upArmD: 'Daha sert çek', upSquish: 'Yumuşacık', upSquishD: 'Herkes biraz daha küçük', upWide: 'Geniş asansör', upWideD: 'Daha büyük asansör', upGold: 'Altın', upGoldD: '+%10 altın' },
  de: { play: 'SPIELEN', again: 'NOCHMAL', home: 'Start', upgrades: 'Upgrades', skins: 'Aufzüge', settings: 'Optionen', close: 'Schließen', paused: 'Pause', resume: 'Weiter', quit: 'Beenden', music: 'Musik', sfx: 'Sound', shake: 'Wackeln', language: 'Sprache', on: 'An', off: 'Aus', floor: 'STOCK', best: 'Bester Stock', inside: 'Drin', leftBehind: 'ZURÜCKGELASSEN!', packed: 'RAPPELVOLL!', ding: 'DING!', jam: 'TÜR KLEMMT!', closing: 'TÜREN SCHLIESSEN!', double: 'Doppeltes Gold', drag: 'Zieh die Leute in den Aufzug', owned: 'Deins', use: 'Nutzen', used: 'Aktiv', max: 'MAX', lvl: 'St', upDoor: 'Langsame Türen', upDoorD: '+0,6 s pro Stock', upArm: 'Starke Arme', upArmD: 'Fester ziehen', upSquish: 'Knautschig', upSquishD: 'Alle etwas kleiner', upWide: 'Breiter Aufzug', upWideD: 'Ein größerer Aufzug', upGold: 'Gold', upGoldD: '+10% Gold' },
  fr: { play: 'JOUER', again: 'REJOUER', home: 'Accueil', upgrades: 'Améliorations', skins: 'Ascenseurs', settings: 'Réglages', close: 'Fermer', paused: 'Pause', resume: 'Reprendre', quit: 'Terminer', music: 'Musique', sfx: 'Son', shake: 'Secousses', language: 'Langue', on: 'Oui', off: 'Non', floor: 'ÉTAGE', best: 'Meilleur étage', inside: 'Dedans', leftBehind: 'RESTÉS DEHORS !', packed: 'BONDÉ !', ding: 'DING !', jam: 'PORTE COINCÉE !', closing: 'LES PORTES SE FERMENT !', double: 'Or doublé', drag: 'Glisse les gens dans l’ascenseur', owned: 'À toi', use: 'Utiliser', used: 'Utilisé', max: 'MAX', lvl: 'Nv', upDoor: 'Portes lentes', upDoorD: '+0,6 s par étage', upArm: 'Bras costauds', upArmD: 'Tire plus fort', upSquish: 'Tout mous', upSquishD: 'Tout le monde un peu plus petit', upWide: 'Ascenseur large', upWideD: 'Un ascenseur plus grand', upGold: 'Or', upGoldD: '+10% d’or' },
  ja: { play: 'プレイ', again: 'もう一度', home: 'ホーム', upgrades: '強化', skins: 'エレベーター', settings: '設定', close: '閉じる', paused: '一時停止', resume: '続ける', quit: '終了', music: '音楽', sfx: '効果音', shake: '画面の揺れ', language: '言語', on: 'オン', off: 'オフ', floor: '階', best: '最高の階', inside: '乗った人', leftBehind: '乗せきれなかった!', packed: 'ぎゅうぎゅう!', ding: 'チーン!', jam: 'ドアに挟まった!', closing: 'ドアが閉まります!', double: 'ゴールド2倍', drag: 'ドラッグでエレベーターに乗せる', owned: '所持', use: '使う', used: '使用中', max: '最大', lvl: 'Lv', upDoor: 'ゆっくりドア', upDoorD: '1階ごとに+0.6秒', upArm: '力持ち', upArmD: 'もっと強く引く', upSquish: 'ふにゃふにゃ', upSquishD: 'みんな少し小さく', upWide: '広いエレベーター', upWideD: 'エレベーターが広くなる', upGold: 'ゴールド', upGoldD: 'ゴールド+10%' },
  zh: { play: '开始', again: '再来一局', home: '主页', upgrades: '升级', skins: '电梯', settings: '设置', close: '关闭', paused: '已暂停', resume: '继续', quit: '结束本局', music: '音乐', sfx: '音效', shake: '屏幕震动', language: '语言', on: '开', off: '关', floor: '楼', best: '最高楼层', inside: '已上电梯', leftBehind: '有人没挤上!', packed: '挤满了!', ding: '叮!', jam: '门被夹住了!', closing: '电梯门要关了!', double: '金币翻倍', drag: '拖动大家进电梯', owned: '已拥有', use: '使用', used: '使用中', max: '满级', lvl: 'Lv', upDoor: '慢速门', upDoorD: '每层+0.6秒', upArm: '大力手臂', upArmD: '拉得更用力', upSquish: '软乎乎', upSquishD: '大家都小一点', upWide: '宽电梯', upWideD: '电梯变大', upGold: '金币', upGoldD: '金币+10%' },
}
const LANGUAGES = { en: 'English', ko: '한국어', es: 'Español', pt: 'Português', ru: 'Русский', tr: 'Türkçe', de: 'Deutsch', fr: 'Français', ja: '日本語', zh: '简体中文' }
const LANG_KEYS = Object.keys(LANGUAGES)
let lang = 'en'
const t = (key) => TEXT[lang][key] ?? key

// ---------------------------------------------------------------- save
const SAVE_KEY = 'squeeze_lift'
const save = { gold: 0, runs: 0, best: 0, bestScore: 0, up: { door: 0, arm: 0, squish: 0, wide: 0, gold: 0 }, skin: 0, skins: [0], party: false, music: 0.6, sfx: 0.9, shake: 1, lang: '' }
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
  try { const old = JSON.parse(text); Object.assign(save, old, { up: { ...save.up, ...old.up } }) } catch {}
}

// ---------------------------------------------------------------- platform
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
  // At most one full-screen ad per 3 minutes; a rewarded ad the player chose also resets the clock.
  lastAd: 0, // 11-08: like AI Invasion, from the end of run 2 (players left before run 3 + page load + 3 min: 0 ads a run)
  // Shown when the player presses Again / Home (not on the result screen: 47% closed the game after that ad in Gulp, 11-05),
  // and the next screen starts only after the ad closes.
  adNext: null,
  afterAd() { const next = this.adNext; this.adNext = null; clearTimeout(this.adWait); next?.() },
  interstitial(next) {
    if (!this.ready || save.runs < 2 || Date.now() - this.lastAd < 180000) { next(); return }
    this.lastAd = Date.now(); this.adNext = next
    this.adWait = setTimeout(() => { if (!this.adOpen) this.afterAd() }, 2500) // no ad came: go on
    try { window.bridge.advertisement.showInterstitial() } catch { this.afterAd() }
  },
  // Bottom banner on the title and result screens only, never during a run (it would sit under the drag area).
  bannerOn: false,
  banner(on) {
    if (on === this.bannerOn) return
    this.bannerOn = on
    // Playgama's own site has no banners (bridge: isBannerSupported false); only other portals show one, so only then keep room for it.
    const real = this.ready && window.bridge.advertisement.isBannerSupported === true
    document.body.classList.toggle('adBanner', on && (real || Q.has('fakebanner')))
    document.body.classList.toggle('fakeBanner', on && Q.has('fakebanner')) // test: draw where the banner goes
    try { if (real) on ? window.bridge.advertisement.showBanner() : window.bridge.advertisement.hideBanner() } catch {}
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
    for (const n of ['crunch', 'big', 'huge', 'click', 'buy', 'deny', 'levelup', 'end']) this.load(n)
    this.load('menu').then(() => this.music(this.wanted))
    this.load('run').then(() => this.music(this.wanted))
  },
  async load(name) {
    try {
      const data = await (await fetch(`audio/${name}.ogg`)).arrayBuffer()
      this.buffers[name] = await this.ctx.decodeAudioData(data)
    } catch (error) { console.warn('sound', name, error) }
  },
  play(name, volume = 1, rate = 1) {
    if (RENDER) soundLog.push({ t: renderClock, name, volume, rate })
    if (!this.ctx || !this.buffers[name]) return
    const source = this.ctx.createBufferSource(); source.buffer = this.buffers[name]; source.playbackRate.value = rate
    const gain = this.ctx.createGain(); gain.gain.value = volume
    source.connect(gain); gain.connect(this.sfxGain); source.start()
  },
  music(name, rate = 1) {
    this.wanted = name
    if (!this.ctx || !this.buffers[name]) return
    if (this.current === name) { if (this.source) this.source.playbackRate.value = rate; return }
    this.source?.stop()
    const source = this.ctx.createBufferSource(); source.buffer = this.buffers[name]; source.loop = true; source.playbackRate.value = rate
    // menu.ogg is mixed about 7 dB quieter than run.ogg; even them out
    const level = this.ctx.createGain(); level.gain.value = name === 'menu' ? 2.2 : 1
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
// The first tap or key anywhere (menus cover the canvas) turns sound on, so the title music starts right away.
addEventListener('pointerdown', () => audio.unlock(), true); addEventListener('keydown', () => audio.unlock(), true)

// ---------------------------------------------------------------- upgrades and lift looks
const UPGRADES = [
  { id: 'door', name: 'upDoor', desc: 'upDoorD', base: 60, grow: 1.5, max: 15 },
  { id: 'arm', name: 'upArm', desc: 'upArmD', base: 50, grow: 1.45, max: 15 },
  { id: 'squish', name: 'upSquish', desc: 'upSquishD', base: 90, grow: 1.6, max: 10 },
  { id: 'wide', name: 'upWide', desc: 'upWideD', base: 140, grow: 1.75, max: 8 },
  { id: 'gold', name: 'upGold', desc: 'upGoldD', base: 100, grow: 1.6, max: 15 },
]
const upCost = (u) => Math.round(u.base * Math.pow(u.grow, save.up[u.id]))
// wall, trim and floor colours of the lift's inside
const SKINS = [
  { wall: 0xffe2a8, trim: 0xc9873a, floor: 0x8a5a3a, cost: 0 }, { wall: 0xcfe8ff, trim: 0x4a7be0, floor: 0x5a6a8a, cost: 800 },
  { wall: 0xffc8dc, trim: 0xe04a8a, floor: 0x8a3a6a, cost: 1500 }, { wall: 0xd6f5c9, trim: 0x3aa05a, floor: 0x4a6a3a, cost: 3000 },
  { wall: 0x2b2450, trim: 0xffd23f, floor: 0x151030, cost: 6000 }, { wall: 0xfff4c0, trim: 0xff8a3d, floor: 0xd0a040, cost: 12000 },
]
const liftW = () => 3.6 + save.up.wide * 0.3
const doorTime = () => 7 + save.up.door * 0.6
const squishAmt = () => save.up.squish * 0.022
const armForce = () => 1 + save.up.arm * 0.12
const CLOSE = 1.4 // seconds the doors take to close
const STARS = [3, 6, 10] // floors for one, two and three stars

// Who waits on a floor: more people each floor, and from floor 3 the strange ones. `need` of them must get in.
function floorPlan(f) {
  const n = Math.min(3 + f, 15), need = Math.ceil(n * 0.68)
  const pool = Object.keys(KINDS).filter((k) => KINDS[k].from <= f)
  const list = []
  for (let i = 0; i < n; i++) {
    let total = 0; for (const k of pool) total += KINDS[k].w
    let r = Math.random() * total, kind = pool[0]
    for (const k of pool) { r -= KINDS[k].w; if (r <= 0) { kind = k; break } }
    list.push(kind)
  }
  if (f >= 3) list[n - 1] = pick(pool.filter((k) => KINDS[k].from >= Math.min(f, 9) - 2) .concat(['sumo'])) // the last one is a big surprise
  return { list, need }
}

// ---------------------------------------------------------------- scene
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x3a3358)
const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200)
scene.add(new THREE.HemisphereLight(0xfff6e8, 0x6a5a8a, 1.9))
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-3, 6, 8); scene.add(sun)
const flat = (c) => new THREE.MeshLambertMaterial({ color: c })
const liftGroup = new THREE.Group(), landGroup = new THREE.Group(), doorGroup = new THREE.Group()
scene.add(liftGroup, landGroup, doorGroup)
const view = { walls: null, wallMat: flat(0xffe2a8), trimMat: flat(0xc9873a), floorMat: flat(0x8a5a3a) }
function buildScene(W) {
  for (const g of [liftGroup, landGroup, doorGroup]) { while (g.children.length) g.remove(g.children[0]) }
  const H = LIFT.H, D = 1.4
  const add = (g, w, h, d, m, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); g.add(mesh); return mesh }
  // the lift: back wall, floor, ceiling, left wall, a handrail and a ceiling light
  add(liftGroup, W, H, 0.1, view.wallMat, W / 2, H / 2, -D / 2)
  add(liftGroup, W + 0.4, 0.3, D, view.floorMat, W / 2, -0.15, 0)
  add(liftGroup, W + 0.4, 0.3, D, view.trimMat, W / 2, H + 0.15, 0)
  add(liftGroup, 0.4, H + 0.6, D, view.trimMat, -0.2, H / 2, 0)
  add(liftGroup, W - 0.4, 0.06, 0.06, flat(0xd8d8e0), W / 2, 1.0, -D / 2 + 0.12)
  add(liftGroup, W * 0.5, 0.06, 0.6, new THREE.MeshBasicMaterial({ color: 0xfff6c8 }), W / 2, H - 0.03, -0.2)
  for (let i = 1; i < 4; i++) add(liftGroup, 0.04, H, 0.04, view.trimMat, W * i / 4, H / 2, -D / 2 + 0.06)
  // the operator in the corner (that's you)
  view.op = operatorLook(); view.op.group.position.set(0.34, 0.55, -0.48); liftGroup.add(view.op.group)
  // the shaft around it, and the cables the lift hangs from
  add(liftGroup, W + 1.4, 120, 0.2, flat(0x2a2444), W / 2, H / 2, -D / 2 - 0.4)
  for (const cx of [W * 0.35, W * 0.65]) add(liftGroup, 0.05, 60, 0.05, flat(0x14101f), cx, H + 30, -D / 2 - 0.25)
  buildTower(W, 1)
  // the door panel (moved each frame with the physics door) and the floor lamp above the doorway
  view.door = add(doorGroup, 0.2, H, 1.2, flat(0xaab4c8), 0, 0, 0)
  view.door.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 1.22), flat(0xffd23f)))
  view.walls = true
}
// The building around the lift, cut open: this floor's landing, the floors above (numbered, the way up) and below,
// the street under floor 1. The wall between floors hides the open door. The whole thing slides down one storey per ride.
const FH = LIFT.H * 2 + 0.4 // one storey: hallway + the wall between floors
const plates = new Map()
function plate(n) {
  if (!plates.has(n)) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d')
    g.fillStyle = '#2a2444'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ffd23f'; g.font = 'bold 46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), 64, 35)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; plates.set(n, new THREE.MeshBasicMaterial({ map: t }))
  }
  return plates.get(n)
}
const towerMat = { wall: flat(0xf2d9c0), dimWall: flat(0xb8a0a8), band: flat(0x6e5f8a), bandEdge: flat(0x5a4c74), floor: flat(0x8a6a5a), trim: flat(0xb98a6a), dimTrim: flat(0x8c6e70), win: flat(0x8fd8ff), street: flat(0x3a3a48), grass: flat(0x4f8a4a) }
// The party upstairs leaks down the building: paper flags from floor 3, balloons from 5, stars from 7, the party itself on 10.
const PARTY = 10, FLAGS = [0xff4f8b, 0xffd23f, 0x2ee6a6, 0x8fd8ff, 0xb06cff]
function decorate(g, n, W, y) {
  const L = LIFT.LAND, z = -0.62, add = (w, h, d, c, x, yy, zz = z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), flat(c)); m.position.set(x, yy, zz); g.add(m); return m }
  const ball = (r, c, x, yy) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), flat(c)); m.position.set(x, yy, z + 0.1); m.scale.y = 1.15; g.add(m) }
  if (n >= 3) for (let i = 0; i < (n >= PARTY ? 14 : 7); i++) add(0.18, 0.18, 0.02, FLAGS[i % 5], W + 1.5 + i * (L - 1.8) / (n >= PARTY ? 13 : 6), y + LIFT.H - 0.3, z).rotation.z = Math.PI / 4
  if (n >= 5) for (let i = 0; i < (n >= PARTY ? 7 : 3); i++) { const bx = W + 0.8 + (i % 3) * 0.32 + Math.floor(i / 3) * 1.6; ball(0.17, FLAGS[(i + n) % 5], bx, y + 2.15 + (i % 2) * 0.28) }
  if (n >= 7) for (let i = 0; i < 3; i++) { const sx = W + 1.9 + i * 0.55, sy = y + LIFT.H - 0.8 - (i % 2) * 0.2; add(0.22, 0.22, 0.02, 0xffd23f, sx, sy).rotation.z = Math.PI / 4; add(0.22, 0.22, 0.02, 0xffd23f, sx, sy) }
  if (n !== PARTY) return
  // the party floor: a cake on a table, and everyone hiding till the door opens (shown by the reveal)
  add(0.9, 0.06, 0.5, 0xffffff, W + L - 1.6, y + 0.72, -0.3); add(0.06, 0.7, 0.06, 0x8a5a3a, W + L - 1.95, y + 0.35, -0.3); add(0.06, 0.7, 0.06, 0x8a5a3a, W + L - 1.25, y + 0.35, -0.3)
  add(0.5, 0.24, 0.4, 0xffd1e8, W + L - 1.6, y + 0.87, -0.3); add(0.34, 0.2, 0.3, 0xfff4fb, W + L - 1.6, y + 1.09, -0.3)
  for (let i = 0; i < 3; i++) add(0.03, 0.14, 0.03, FLAGS[i], W + L - 1.7 + i * 0.1, y + 1.26, -0.3)
  const crowd = new THREE.Group(); crowd.position.set(0, y, 0); g.add(crowd)
  const who = ['person', 'kid', 'grandma', 'chef', 'sumo', 'giraffe', 'cow', 'piano', 'penguin', 'bride']
  who.forEach((k, i) => { const l = buildLook(k); partyProp(l); const top = Math.max(...KINDS[k].fx.map((f) => f[0] === 'box' ? f[2] - (f[4] || 0) : f[1] - (f[3] || 0))); l.group.position.set(W + 0.9 + (i % 5) * 0.55, top * 0.8 + 0.02, -0.75 + Math.floor(i / 5) * 0.3); l.group.scale.setScalar(0.8); l.group.rotation.y = -0.8; l.base = l.group.position.y; crowd.add(l.group); crowd.userData[i] = l })
  // a chef brings the cake to the operator
  const chef = buildLook('chef'); chef.group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.22, 16), flat(0xffd1e8)).translateX(0.35).translateY(0.72))
  chef.group.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), flat(0xffd23f)).translateX(0.35).translateY(0.9))
  chef.group.rotation.y = -0.6; chef.group.position.set(W + L - 1.2, 0.8, -0.2); crowd.add(chef.group); crowd.userData.chef = chef
  crowd.visible = false; view.crowd = crowd
}
function buildTower(W, floor) {
  const g = landGroup; while (g.children.length) g.remove(g.children[0]); view.crowd = null
  const H = LIFT.H, D = 1.4, L = LIFT.LAND, X = W + L / 2, WW = L + 1.2
  const add = (w, h, d, m, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); g.add(mesh); return mesh }
  for (let k = -4; k <= 6; k++) {
    const n = floor + k, y = k * FH
    if (n < 1) continue
    const here = k === 0
    // hallway: back wall, wainscot, tiled floor
    add(WW, H, 0.1, here ? towerMat.wall : towerMat.dimWall, X, y + H / 2, -D / 2)
    add(WW, 0.9, 0.12, here ? towerMat.trim : towerMat.dimTrim, X, y + 0.45, -D / 2 + 0.02)
    add(WW, 0.3, D, towerMat.floor, X, y - 0.15, 0)
    if (here) for (let i = 0; i < 6; i++) add(0.03, 0.31, D, flat(0x9890a8), W + 0.3 + i * L / 6, -0.15, 0.01)
    // other floors: a window
    if (!here) { add(1.0, 0.6, 0.06, towerMat.win, W + 1.2 + (n % 3) * 0.6, y + 2.1, -D / 2 + 0.06) }
    decorate(g, n, W, y)
    // the wall between this floor and the next, and the floor number high on the hallway wall
    add(WW, FH - H, 0.1, towerMat.band, X, y + (H + FH) / 2, -D / 2 - 0.02)
    add(WW, 0.25, 0.4, towerMat.bandEdge, X, y + H + 0.12, -D / 2 + 0.15)
    const pl_ = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), plate(n)); pl_.position.set(W + 0.85, y + H - 0.45, -D / 2 + 0.07); g.add(pl_)
  }
  // in front of the doorway the wall comes forward: the open door slides up behind it
  add(0.7, H + 0.1, 0.3, towerMat.band, W + 0.15, H * 1.5 + 0.05, 0.75)
  // under floor 1: the street
  const y1 = (1 - floor) * FH
  if (y1 > -5 * FH) { add(WW + 20, 0.4, D + 1, towerMat.grass, X, y1 - 0.5, 0); add(WW + 20, 12, D + 1, towerMat.street, X, y1 - 6.7, 0) }
  // this floor's things: a plant and a window
  const pot = add(0.4, 0.4, 0.4, flat(0xc0603a), W + L - 0.4, 0.2, -0.4)
  add(0.6, 0.8, 0.5, flat(0x3fb54a), pot.position.x, 0.8, -0.4)
  add(1.0, 0.6, 0.06, towerMat.win, W + L * 0.6, 2.1, -D / 2 + 0.06)
}
buildScene(3.6)

// ---------------------------------------------------------------- sparks
const SPARKS = 160
const sparkMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 0.08, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff }), SPARKS)
sparkMesh.frustumCulled = false; scene.add(sparkMesh)
const sparks = Array.from({ length: SPARKS }, () => ({ life: 0, x: 0, y: 0, vx: 0, vy: 0, s: 1 }))
const dummy = new THREE.Object3D(), COLOR = new THREE.Color()
let sparkAt = 0
for (let i = 0; i < SPARKS; i++) { sparkMesh.setColorAt(i, COLOR.set(0xffffff)); dummy.position.set(0, -500, 0); dummy.updateMatrix(); sparkMesh.setMatrixAt(i, dummy.matrix) }
function burst(x, y, count, size = 1, color = null) {
  for (let i = 0; i < count; i++) {
    const s = sparks[sparkAt], a = rnd(0, 6.28), v = rnd(2, 6) * size
    s.life = rnd(0.5, 1); s.x = x; s.y = y; s.vx = Math.cos(a) * v; s.vy = Math.abs(Math.sin(a)) * v + 2; s.s = rnd(0.7, 1.6) * size
    sparkMesh.setColorAt(sparkAt, COLOR.set(color ?? pick([0xffd23f, 0xff4f8b, 0x2ee6a6, 0x7b4dff, 0xffffff])))
    sparkAt = (sparkAt + 1) % SPARKS
  }
  sparkMesh.instanceColor.needsUpdate = true
}
function updateSparks(dt) {
  for (let i = 0; i < SPARKS; i++) {
    const s = sparks[i]
    if (s.life <= 0) continue
    s.life -= dt; s.vy -= 14 * dt; s.x += s.vx * dt; s.y += s.vy * dt
    dummy.position.set(s.x, s.life > 0 ? s.y : -500, 0.5); dummy.rotation.set(s.life * 8, s.life * 6, 0); dummy.scale.setScalar(s.life > 0 ? s.s : 0); dummy.updateMatrix()
    sparkMesh.setMatrixAt(i, dummy.matrix)
  }
  sparkMesh.instanceMatrix.needsUpdate = true
}

// ---------------------------------------------------------------- run
const game = { state: 'load', floor: 1, time: 7, phase: 'board', score: 0, gold: 0, shake: 0, need: 3, inside: 0, queue: [], spawnT: 0, jams: 0, ride: 0, finished: false, firstAction: false, doubled: false }
let phys = null, people = []
const input = { active: false, id: null, x: 0, y: 0, joint: null, body: null }

function newFloor() {
  const plan = floorPlan(game.floor)
  game.queue = plan.list.slice(); game.need = plan.need; game.spawnT = 0
  game.time = doorTime(); game.phase = 'board'; game.jams = 0; game.jamCool = 0; buildTower(liftW(), game.floor)
  view.op.hat.visible = save.party && game.floor >= PARTY
  // the first time at the party floor: the doors open on a surprise party for you (the clock waits)
  if (game.floor === PARTY && !save.party) { game.phase = 'party'; game.partyT = 0; audio.music('menu', 1.2) }
  phys.door.setPosition(V(liftW() + 0.1, LIFT.H * 1.5)); phys.door.setLinearVelocity(V(0, 0))
  updateHud()
}
function clearPeople() { for (const p of people) { scene.remove(p.look.group); phys?.world.destroyBody(p.body) } people = [] }
function resetRun() {
  dropGrab(); clearPeople(); endPartyLook()
  const W = liftW()
  phys = makeWorld(W)
  phys.world.on('post-solve', (contact, impulse) => {
    const a = contact.getFixtureA().getBody(), b = contact.getFixtureB().getBody(), n = impulse.normalImpulses[0] || 0
    if (a.person) a.person.press += n
    if (b.person) b.person.press += n
  })
  buildScene(W); applySkin()
  Object.assign(game, { floor: Math.max(1, +(Q.get('floor') || 1)), score: 0, gold: 0, shake: 0, finished: false, firstAction: false, doubled: false })
  newFloor()
}
function spawn(kind) {
  const W = liftW(), top = Math.max(...KINDS[kind].fx.map((f) => f[0] === 'box' ? f[2] - (f[4] || 0) : f[1] - (f[3] || 0)))
  const body = addPassenger(phys.world, kind, W + LIFT.LAND - 0.7, top + 0.05, squishAmt())
  const look = buildLook(kind)
  if (Math.random() < 0.35) partyProp(look)
  look.group.scale.setScalar(1 - squishAmt())
  scene.add(look.group)
  // the floor's big surprise guest (the last one from floor 3) arrives big for a moment
  const p = { kind, body, look, press: 0, p: 0, wait: rnd(0.4, 1.2), hop: 0, pop: game.floor >= 3 && !game.queue.length ? 1 : 0 }
  if (p.pop) audio.play('huge', 0.7)
  body.person = p; people.push(p)
  audio.play('click', 0.5, rnd(0.8, 1.1))
}
const isInside = (p) => { const x = p.body.getPosition().x; return x < liftW() - 0.05 && x > 0 }

function startRun() {
  audio.unlock(); audio.play('click')
  resetRun()
  show('hud'); hide_('title'); hide_('result'); hide_('pause'); hide_('panel')
  game.state = 'run'; audio.music('run')
  platform.message('gameplay_started')
  if (save.runs === 0) setHint(t('drag'))
}
function setHint(text) { $('hint').textContent = text; $('hint').classList.toggle('on', !!text) }
function pauseRun() { if (game.state !== 'run') return; game.state = 'pause'; dropGrab(); show('pause'); platform.message('gameplay_stopped') }
function resumeRun() { if (game.state !== 'pause') return; platform.paused = false; audio.unlock(); hide_('pause'); game.state = 'run'; last = performance.now(); platform.message('gameplay_started') }
function banner(text) { const b = $('banner'); b.textContent = text; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on') }
function floatText(text, x, y, big) {
  const v = new THREE.Vector3(x, y, 0).project(camera), span = document.createElement('span')
  span.textContent = text; span.style.left = `${(v.x * 0.5 + 0.5) * 100}%`; span.style.top = `${(-v.y * 0.5 + 0.5) * 100}%`
  if (big) span.style.fontSize = '34px'
  $('float').appendChild(span); setTimeout(() => span.remove(), 900)
}

function endRun() {
  if (game.finished) return
  game.finished = true; game.state = 'over'; dropGrab()
  platform.message('gameplay_stopped'); setHint('')
  audio.play('end'); audio.music('menu')
  const reached = game.floor - 1
  const stars = STARS.filter((f) => reached >= f).length
  game.gold = Math.round((game.score / 6 + 15 + reached * 12) * (1 + save.up.gold * 0.1))
  save.gold += game.gold; save.runs++
  save.best = Math.max(save.best, reached); save.bestScore = Math.max(save.bestScore, Math.round(game.score))
  writeSave()
  $('resTitle').textContent = t('leftBehind')
  $('resStars').innerHTML = [0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : ''}" style="animation-delay:${i * 0.18}s"></i>`).join('')
  $('resEatenLabel').textContent = t('floor'); $('resEaten').textContent = `${reached}`
  $('resBestLabel').textContent = t('best'); $('resBest').textContent = `${save.best}`
  $('resGold').textContent = `+${game.gold}`
  $('doubleBtn').textContent = t('double'); $('doubleBtn').disabled = false
  $('resNew').classList.add('hide')
  const want = STARS.find((f) => f > reached)
  $('resNext').classList.toggle('hide', !want)
  if (want) $('resNext').innerHTML = `<span class="stars">${[0, 1, 2].map((i) => `<i class="${i < stars ? 'on' : i === stars ? 'want' : ''}"></i>`).join('')}</span><b>${t('floor')} ${want}</b>`
  $('againBtn').textContent = t('again'); $('homeBtn').textContent = t('home')
  $('doubleBtn').classList.toggle('hide', !platform.ready)
  renderUpgrades($('resUp'))
  $('againBtn').classList.add('pulse')
  setTimeout(() => { show('result'); hide_('hud') }, 900)
  window.__runs = window.__runs || []; window.__runs.push({ floor: reached, score: Math.round(game.score), stars, gold: game.gold })
}

// The doors shut: count who is inside. Enough → ding, ride up, they step out, next floor. Too few → the run ends.
function doorsShut() {
  const inside = people.filter(isInside)
  game.inside = inside.length
  const full = inside.length === people.length + game.queue.length && people.length > 0
  let gain = 0
  for (const p of inside) gain += KINDS[p.kind].pts
  gain *= 1 + inside.length * 0.1 * (full ? 2 : 1)
  if (inside.length >= game.need) {
    game.score += gain
    banner(full ? t('packed') : t('ding')); audio.play('levelup', 0.9); audio.play('buy', 0.7, 1.3)
    floatText(`+${Math.round(gain)}`, liftW() / 2, LIFT.H + 0.5, true)
    game.phase = 'ride'; game.ride = 0; game.rideOut = people.filter((p) => !isInside(p))
  } else {
    banner(t('leftBehind')); game.shake = 0.4
    game.phase = 'fail'; game.ride = 0
  }
}

function updateDoor(dt) {
  const W = liftW(), door = phys.door, y = door.getPosition().y, H = LIFT.H
  if (game.phase === 'board') {
    // floor 1: the clock waits for the first grab, so a new player first sees how it works
    if (game.floor > 1 || game.firstAction) game.time -= dt
    if (game.time <= CLOSE) { game.phase = 'closing'; banner(t('closing')); audio.play('deny', 0.6, 0.7) }
    door.setLinearVelocity(V(0, 0)); return
  }
  if (game.phase === 'closing') {
    game.time = Math.max(0, game.time - dt)
    const bottom = y - H / 2
    // just jammed: the door backs up for a moment before it tries again
    if (game.jamCool > 0) { game.jamCool -= dt; door.setLinearVelocity(V(0, bottom < H * 0.9 ? H / 0.4 : 0)); return }
    // someone in the doorway under the door: it jams, pops back up a little and shoves them
    for (const p of people) {
      const pos = p.body.getPosition()
      if (Math.abs(pos.x - (W + 0.1)) > 0.45) continue
      const top = yRange(p.body)[1]
      if (top > bottom - 0.02 && bottom < H * 0.95) {
        // third jam on a floor: the door has had enough and shoves them out onto the landing
        if (game.jams >= 3) { p.body.applyLinearImpulse(V(p.body.getMass() * 3, 0), p.body.getWorldCenter(), true); if (input.body === p.body) dropGrab(); continue }
        game.jams++; game.jamCool = 0.4
        banner(t('jam')); audio.play('crunch', 0.9, 0.7); game.shake = Math.max(game.shake, 0.35)
        const push = pos.x < W + 0.1 ? -1 : 1
        p.body.applyLinearImpulse(V(push * p.body.getMass() * 4, p.body.getMass() * 2), p.body.getWorldCenter(), true)
        game.time = CLOSE * 0.8
        if (input.body === p.body) dropGrab()
        return
      }
    }
    door.setLinearVelocity(V(0, -H / CLOSE))
    if (bottom <= 0.02) { door.setPosition(V(W + 0.1, H / 2)); door.setLinearVelocity(V(0, 0)); doorsShut() }
  }
}

function updatePeople(dt) {
  const W = liftW()
  for (const p of people) {
    const b = p.body, pos = b.getPosition(), vel = b.getLinearVelocity(), grabbed = input.body === b
    // stay upright like a wobbly toy unless being dragged
    if (!grabbed) b.applyTorque(-b.getAngle() * b.getInertia() * 40 - b.getAngularVelocity() * b.getInertia() * 6, true)
    // outside: amble toward the doorway and wait there, now and then turn round
    if (!grabbed && pos.x > W + 0.5 && game.phase !== 'ride') {
      p.wait -= dt
      const goal = W + 0.8
      if (pos.x > goal + 0.2 && Math.abs(vel.y) < 0.5) b.setLinearVelocity(V(Math.max(vel.x - dt * 8, -1.4), vel.y))
      if (p.wait < 0) { p.wait = rnd(1.2, 2.5); if (Math.abs(vel.y) < 0.3) b.applyLinearImpulse(V(0, b.getMass() * 2.2), b.getWorldCenter(), true) }
    }
    if (pos.y < -0.6 || pos.x < -0.8 || pos.x > W + LIFT.LAND + 0.8) {
      if (grabbed) dropGrab()
      b.setPosition(V(W + LIFT.LAND - 1, 1.5)); b.setLinearVelocity(V(0, 0)); b.setAngularVelocity(0); b.setAngle(0)
    }
    p.p = lerp(p.p, clamp(p.press / (b.getMass() * 3.5), 0, 1), clamp(dt * 10, 0, 1)); p.press = 0
    if (p.pop > 0) p.pop = Math.max(0, p.pop - dt)
    // floors 8-9 before the party: whoever just got in turns to the operator and goes "shh"
    const inNow = isInside(p)
    if (inNow && !grabbed && !p.shushed && game.floor >= PARTY - 2 && game.floor < PARTY && !save.party && p.look.shh) { p.shhT = 0.6; p.shushed = true }
    if (p.shhT > 0) p.shhT -= dt
  }
}
function placePeople() {
  for (const p of people) {
    const pos = p.body.getPosition(), g = p.look.group, s = 1 - squishAmt()
    g.position.set(pos.x, pos.y, 0); g.rotation.z = p.body.getAngle()
    const q = p.p
    const big = 1 + 0.6 * Math.sin(Math.min(p.pop, 1) * Math.PI / 2)
    g.scale.set(s * big * (1 + q * 0.16), s * big * (1 - q * 0.22), s * big * (1 + q * 0.08))
    if (p.look.shh) { const on = p.shhT > 0; p.look.shh.visible = on; p.look.shh.scale.setScalar(on ? 1.3 : 1); g.rotation.y = on ? -0.55 : 0 }
    if (p.look.face) for (const e of p.look.face) e.w.scale.y = q > 0.45 ? 0.25 : 1
  }
}

const REWIND = 4.2, PARTY_END = REWIND + 1.5
function updateParty(dt) {
  const t0 = game.partyT; game.partyT += dt; const t = game.partyT, W = liftW(), L = LIFT.LAND
  $('hud').classList.add('party')
  if (view.crowd && t0 < 0.15 && t >= 0.15) { view.crowd.visible = true; game.shake = 0.5; audio.play('levelup', 1); audio.play('huge', 0.8) }
  if (t0 < 0.6 && t >= 0.6) { view.op.hat.visible = true; audio.play('buy', 0.9, 1.2) }
  // confetti goes off around the operator: it is their party
  if (Math.floor(t0 / 0.3) !== Math.floor(t / 0.3) && t < 3.6) { const k = Math.floor(t / 0.3) % 2; burst(k ? rnd(0.2, 1.2) : W + rnd(0.3, 1.5), rnd(1.4, 2.4), 14, 1.1); audio.play('click', 0.5, rnd(1.4, 1.9)) }
  if (view.crowd) {
    for (let i = 0; i < 10; i++) { const l = view.crowd.userData[i]; if (l) l.group.position.y = l.base + Math.abs(Math.sin(t * 7 + i)) * 0.25 }
    const chef = view.crowd.userData.chef; if (chef) chef.group.position.x = lerp(W + L - 1.2, 0.95, clamp((t - 0.6) / 1.4, 0, 1))
  }
  // then a quick look back: the balloon, the decorations on the way up, the "shh" (sepia, a tap skips)
  if (t >= REWIND && t < PARTY_END) rewindCut(Math.min(2, Math.floor((t - REWIND) / 0.5)))
  if (t >= PARTY_END) endParty()
}
function rewindCut(k) {
  if (view.cut === k) return
  view.cut = k; canvas.style.filter = 'sepia(0.85) contrast(1.05)'; audio.play('click', 0.6, 0.7)
  if (view.crowd) view.crowd.visible = false
  if (!view.stage) {
    const a = buildLook('kid'); partyProp(a); a.group.position.set(1.7, 0.55, 0)
    const b = buildLook('grandma'); b.shh.visible = true; b.shh.scale.setScalar(1); b.group.rotation.y = -1.35; b.group.position.set(1.4, 0.66, 0)
    view.stage = [a.group, b.group]; liftGroup.add(a.group, b.group)
  }
  view.stage[0].visible = k === 0; view.stage[1].visible = k === 2
  view.cam = k === 0 ? { x: 1.6, y: 1.3, w: 1.6, h: 1.5 } : k === 1 ? { x: liftW() + LIFT.LAND / 2, y: -1.5 * FH + LIFT.H / 2, w: LIFT.LAND / 2 + 0.3, h: FH * 0.85 } : { x: 0.85, y: 1.3, w: 1.4, h: 1.5 }
  view.op.hat.visible = false
}
function endPartyLook() { if (view.stage) { for (const g of view.stage) liftGroup.remove(g); view.stage = null } view.cam = null; view.cut = -1; canvas.style.filter = ''; $('hud').classList.remove('party') }
function endParty() {
  save.party = true; writeSave(); game.phase = 'board'; audio.music('run'); view.op.hat.visible = true
  if (view.crowd) view.crowd.visible = false
  if (view.stage) { for (const g of view.stage) liftGroup.remove(g); view.stage = null }
  view.cam = null; view.cut = -1; canvas.style.filter = ''; $('hud').classList.remove('party')
}
function updateRide(dt) {
  game.ride += dt
  const H = LIFT.H
  if (game.phase === 'fail') { if (game.ride > 1.1) endRun(); return }
  // the building slides down one storey past the lift, the floor number ticks
  const p = game.ride
  landGroup.position.y = -Math.min(p, 1.2) / 1.2 * FH
  if (p >= 0.6 && !game.ticked) { game.ticked = true; game.ticked = true; game.floor++; for (const o of game.rideOut) { scene.remove(o.look.group); phys.world.destroyBody(o.body) } people = people.filter((x) => !game.rideOut.includes(x)); updateHud() }
  game.shake = Math.max(game.shake, 0.05)
  if (p >= 1.2) {
    landGroup.position.y = 0; game.ticked = false
    // they step out: everyone delivered pops out with confetti
    for (const o of people) { const pos = o.body.getPosition(); burst(pos.x, pos.y, 6, 0.8); scene.remove(o.look.group); phys.world.destroyBody(o.body) }
    people = []
    audio.play('buy', 0.6)
    newFloor()
  }
}

function tick(dt) {
  if (game.phase === 'party') { updateParty(dt); updatePeople(dt); stepWorld(dt); updateHud(); return }
  if (game.phase === 'ride' || game.phase === 'fail') { updateRide(dt); updatePeople(dt); stepWorld(dt); updateHud(); return }
  if (game.queue.length) { game.spawnT -= dt; if (game.spawnT <= 0) { game.spawnT = 0.45; const blocked = people.some((p) => p.body.getPosition().x > liftW() + LIFT.LAND - 1.5 && p.body.getPosition().y < 1.6); if (!blocked) spawn(game.queue.shift()) } }
  if (BOT) botStep(dt)
  updateDoor(dt)
  updatePeople(dt)
  stepWorld(dt)
  game.inside = people.filter(isInside).length
  updateHud()
}
let acc = 0
function stepWorld(dt) { acc += dt; let n = 0; while (acc >= 1 / 60 && n < 4) { aimGrab(); phys.world.step(1 / 60, 8, 3); floorGuard(); acc -= 1 / 60; n++ } }
// a hard drag (or a piano dropped on a kid) still presses people into the floor: put their feet back on it, stop the fall
function floorGuard() { for (const p of people) { const b = p.body, low = yRange(b)[0]; if (low < -0.01) { const q = b.getPosition(), v = b.getLinearVelocity(); b.setPosition(V(q.x, q.y - low)); if (v.y < 0) b.setLinearVelocity(V(v.x, 0)) }
  // nobody stays on the lift's roof: whoever ends up there is set down outside the door
  if (b !== input.body && low > LIFT.H - 0.1) { const xl = xRange(b)[0]; if (xl < liftW()) { const q = b.getPosition(); b.setPosition(V(q.x + liftW() - xl + 0.1, q.y)) } } } }

function updateHud() {
  $('time').textContent = Math.ceil(game.time)
  $('time').classList.toggle('low', game.time <= CLOSE + 1.5)
  $('score').textContent = Math.round(game.score).toLocaleString('en-US')
  $('sizeText').textContent = lang === 'en' ? `${t('floor')} ${game.floor}` : `${game.floor} ${t('floor')}`
  $('eatenBar').style.width = `${clamp(game.inside / game.need, 0, 1) * 100}%`
  $('eatenText').textContent = `${t('inside')} ${game.inside} / ${game.need}`
  $('eatenBar').classList.toggle('ok', game.inside >= game.need)
}

// ---------------------------------------------------------------- grabbing
const RAY = new THREE.Raycaster(), PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), HIT = new THREE.Vector3(), NDC = new THREE.Vector2()
function toWorld(cx, cy) { NDC.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); RAY.setFromCamera(NDC, camera); RAY.ray.intersectPlane(PLANE, HIT); return HIT }
let grabs = 0
function grabAt(x, y) {
  if (!phys || game.state !== 'run' || (game.phase !== 'board' && game.phase !== 'closing')) return false
  let best = null, bestD = 0.9
  for (const p of people) { const pos = p.body.getPosition(), d = Math.hypot(pos.x - x, pos.y - y); if (d < bestD) { bestD = d; best = p } }
  if (!best) return false
  dropGrab()
  const b = best.body
  input.joint = phys.world.createJoint(new pl.MouseJoint({ maxForce: b.getMass() * 90 * armForce(), frequencyHz: 5, dampingRatio: 0.8 }, phys.ground, b, V(x, y)))
  input.body = b; best.hop = 1; grabs++
  input.tx = x; input.ty = y
  audio.play('click', 0.6, rnd(1.2, 1.5))
  if (!game.firstAction) { game.firstAction = true; setTimeout(() => setHint(''), 900) }
  return true
}
// The target never goes below the floor or above the lift's ceiling, measured from the body's shape right now:
// a held person tips over, so the gap between the grab point and their feet changes every frame
// (11-07 사용자 "마우스 밑으로하면 밑으로 나가버리네": dragging down pulled people through the floor).
function yRange(b) { let low = Infinity, high = -Infinity; const xf = b.getTransform(); for (let f = b.getFixtureList(); f; f = f.getNext()) { f.getShape().computeAABB(BOX, xf, 0); low = Math.min(low, BOX.lowerBound.y); high = Math.max(high, BOX.upperBound.y) } return [low, high] }
function xRange(b) { let low = Infinity, high = -Infinity; const xf = b.getTransform(); for (let f = b.getFixtureList(); f; f = f.getNext()) { f.getShape().computeAABB(BOX, xf, 0); low = Math.min(low, BOX.lowerBound.x); high = Math.max(high, BOX.upperBound.x) } return [low, high] }
const BOX = new pl.AABB()
function dragTo(x, y) { input.tx = x; input.ty = y; aimGrab() }
function aimGrab() {
  if (!input.joint || !input.body) return
  const a = input.joint.getAnchorB()
  const [low, high] = yRange(input.body)
  const lift = Math.max(0.1, a.y - low + 0.03), head = Math.max(0, high - a.y + 0.03)
  let x = clamp(input.tx, 0.2, liftW() + LIFT.LAND - 0.2)
  // lifted above the doorway outside: stay outside until lowered, or they land on the lift's roof (11-08 render: a cow rode up there)
  if (low > LIFT.H - 0.1) x = Math.max(x, liftW() + (a.x - xRange(input.body)[0]) + 0.05)
  const top = x < liftW() ? Math.max(lift, LIFT.H - head) : LIFT.H + 2
  input.joint.setTarget(V(x, clamp(input.ty, lift, top)))
}
function dropGrab() { if (input.joint && phys) phys.world.destroyJoint(input.joint); input.joint = null; input.body = null }

// The test bot: grabs the person outside nearest the door and carries them to the emptiest spot inside.
const bot = { holding: null, tx: 0, ty: 0, x: 0, y: 0, wait: 0 }
function botStep(dt) {
  const W = liftW()
  bot.wait -= dt
  if (!input.body) {
    if (bot.wait > 0) return
    const out = people.filter((p) => !isInside(p)).sort((a, b) => a.body.getPosition().x - b.body.getPosition().x)[0]
    if (!out) return
    const pos = out.body.getPosition()
    if (grabAt(pos.x, pos.y)) { bot.x = pos.x; bot.y = pos.y; bot.tx = rnd(0.5, W - 0.6); bot.ty = LIFT.H - 0.6 }
    return
  }
  bot.x = lerp(bot.x, bot.tx, clamp(dt * 3, 0, 1)); bot.y = lerp(bot.y, bot.ty, clamp(dt * 3, 0, 1))
  dragTo(bot.x, bot.y)
  if (Math.hypot(bot.x - bot.tx, bot.y - bot.ty) < 0.3) { dropGrab(); bot.wait = 0.25 }
}

// ---------------------------------------------------------------- camera
function updateView(dt) {
  const W = liftW(), left = -0.6, right = W + LIFT.LAND + 0.3, bottom = -0.5, top = LIFT.H + 1.4 // tight: the lift fills a vertical short
  const cx = (left + right) / 2, cy = (bottom + top) / 2, aspect = innerWidth / innerHeight
  const half = Math.tan(camera.fov * Math.PI / 360)
  const dist = Math.max((top - bottom) / 2 / half, (right - left) / 2 / half / aspect) * 1.04
  // tall screens: this floor sits a little below the middle so the floors above (the way up) show
  // tight (vertical shorts): fit the height, centre on the doorway where the shoving and jams happen
  const tight = Q.has('tight')
  const shake = game.shake * (save.shake ? 1 : 0); game.shake = Math.max(0, game.shake - dt * 2)
  const X = tight ? W - 1.3 : cx, Y = tight ? LIFT.H / 2 + 0.3 : cy, Dz = tight ? (LIFT.H + 1.2) / half : dist
  view.up = lerp(view.up || 0, aspect < 1 && !tight && game.state !== 'title' ? 0.3 : 0, clamp(dt * 3, 0, 1)); const up = Dz * half * view.up
  if (view.cam) { const c = view.cam, d = Math.max(c.h / half, c.w / half / aspect); camera.position.set(c.x, c.y, d); camera.lookAt(c.x, c.y, 0); return }
  camera.position.set(X + rnd(-shake, shake) * 0.3, Y + up + rnd(-shake, shake) * 0.3, Dz)
  camera.lookAt(X, Y + up, 0)
  if (phys && view.door) { const d = phys.door.getPosition(); view.door.position.set(d.x, d.y, 0.1) }
}
function applySkin() { const s = SKINS[save.skin]; view.wallMat.color.set(s.wall); view.trimMat.color.set(s.trim); view.floorMat.color.set(s.floor) }

// ---------------------------------------------------------------- menus
function show(id) { $(id).classList.remove('hide') }
function hide_(id) { $(id).classList.add('hide') }
function sync() {
  $('townName').textContent = `${t('best')} ${save.best}`
  $('townStars').innerHTML = [0, 1, 2].map((i) => `<i class="${save.best >= STARS[i] ? 'on' : ''}"></i>`).join('')
  $('townLock').textContent = ''
  $('prevTown').classList.add('hide'); $('nextTown').classList.add('hide')
  $('playBtn').disabled = false; $('playBtn').textContent = t('play')
  $('upBtn').textContent = t('upgrades'); $('skinBtn').textContent = t('skins')
  $('upBtn').classList.toggle('dot', UPGRADES.some((u) => save.up[u.id] < u.max && save.gold >= upCost(u)))
  $('goldTitle').textContent = save.gold.toLocaleString('en-US'); $('goldPanel').textContent = save.gold.toLocaleString('en-US')
  $('pauseTitle').textContent = t('paused'); $('resumeBtn').textContent = t('resume'); $('quitBtn').textContent = t('quit')
  $('panelClose').textContent = t('close')
  $('playBtn').classList.add('pulse')
  applySkin()
}
function renderUpgrades(host) {
  host.innerHTML = ''; host.className = 'upgrades'
  for (const u of UPGRADES) {
    const level = save.up[u.id], full = level >= u.max, cost = upCost(u), can = !full && save.gold >= cost
    const b = document.createElement('button')
    b.className = `up${can ? ' can' : ''}`
    b.innerHTML = `<span>${t(u.name)} ${t('lvl')}${level}</span><small>${t(u.desc)}</small><span class="cost">${full ? t('max') : `<i class="coin"></i>${cost.toLocaleString('en-US')}`}</span>`
    b.addEventListener('click', () => {
      if (full) return
      if (save.gold < cost) { audio.play('deny'); return }
      save.gold -= cost; save.up[u.id]++; audio.play('buy'); writeSave(); sync(); renderUpgrades(host)
      if (u.id === 'wide' && game.state !== 'run') { buildScene(liftW()); applySkin(); demo() }
    })
    host.appendChild(b)
  }
}
function openPanel(kind) {
  audio.unlock(); audio.play('click')
  const body = $('panelBody'); body.innerHTML = ''
  hide_('title'); show('panel'); sync()
  $('panelTitle').textContent = t(kind === 'up' ? 'upgrades' : kind === 'skin' ? 'skins' : 'settings')
  $('goldPanel').parentElement.classList.toggle('hide', kind === 'set')
  if (kind === 'up') renderUpgrades(body)
  if (kind === 'skin') renderSkins(body)
  if (kind === 'set') renderSettings(body)
}
function renderSkins(host) {
  host.innerHTML = ''; host.className = 'skins'
  SKINS.forEach((skin, index) => {
    const have = save.skins.includes(index), b = document.createElement('button')
    b.className = `skin${save.skin === index ? ' on' : ''}`
    const hex = (c) => `#${c.toString(16).padStart(6, '0')}`
    b.innerHTML = `<i style="border-color:${hex(skin.trim)};background:${hex(skin.wall)}"></i><span>${save.skin === index ? t('used') : have ? t('use') : skin.cost.toLocaleString('en-US')}</span>`
    b.addEventListener('click', () => {
      if (!have) { if (save.gold < skin.cost) { audio.play('deny'); return } save.gold -= skin.cost; save.skins.push(index); audio.play('buy') } else audio.play('click')
      save.skin = index; writeSave(); sync(); renderSkins(host)
    })
    host.appendChild(b)
  })
}
function renderSettings(host) {
  host.innerHTML = ''; host.className = ''
  const slider = (label, key) => {
    const row = document.createElement('label'); row.className = 'opt'
    row.innerHTML = `<span>${t(label)}</span><input type="range" min="0" max="1" step="0.05" value="${save[key]}">`
    row.querySelector('input').addEventListener('input', (e) => { save[key] = Number(e.target.value); applyVolume(); writeSave() })
    host.appendChild(row)
  }
  slider('music', 'music'); slider('sfx', 'sfx')
  const toggle = (label, text, press) => {
    const row = document.createElement('div'); row.className = 'opt'
    row.innerHTML = `<span>${t(label)}</span><button class="sub">${text()}</button>`
    row.querySelector('button').addEventListener('click', (e) => { audio.play('click'); press(); e.target.textContent = text(); writeSave() })
    host.appendChild(row)
  }
  toggle('shake', () => t(save.shake ? 'on' : 'off'), () => { save.shake = save.shake ? 0 : 1 })
  toggle('language', () => LANGUAGES[lang], () => { lang = LANG_KEYS[(LANG_KEYS.indexOf(lang) + 1) % LANG_KEYS.length]; save.lang = lang; sync(); $('panelTitle').textContent = t('settings'); renderSettings(host) })
}
// The title screen shows a full lift with people waiting, so the game reads at a glance.
function demo() {
  resetRun(); game.queue = []
  const W = liftW(), kinds = ['person', 'sumo', 'kid', 'bride', 'dog', 'grandma']
  kinds.forEach((k, i) => { spawn(k); const b = people[people.length - 1].body; b.setPosition(V(0.5 + (i % 3) * (W - 1) / 2, 0.9 + Math.floor(i / 3) * 1.3)) })
  for (const k of ['giraffe', 'cow']) { spawn(k); const b = people[people.length - 1].body; b.setPosition(V(W + 1.4 + (k === 'cow' ? 2 : 0), k === 'cow' ? 0.6 : 1.4)) }
  game.phase = 'demo'
}
function goHome() {
  hide_('result'); hide_('pause'); hide_('hud'); hide_('panel'); show('title'); sync()
  game.state = 'title'; audio.music('menu'); demo()
}

$('playBtn').addEventListener('click', startRun)
$('againBtn').addEventListener('click', () => platform.interstitial(startRun))
$('moreBtn').addEventListener('click', () => {})
$('moreNo').addEventListener('click', () => {})
$('homeBtn').addEventListener('click', () => { audio.play('click'); platform.interstitial(goHome) })
$('upBtn').addEventListener('click', () => openPanel('up'))
$('skinBtn').addEventListener('click', () => openPanel('skin'))
$('setBtn').addEventListener('click', () => openPanel('set'))
$('panelClose').addEventListener('click', () => { audio.play('click'); hide_('panel'); show('title'); sync() })
$('pauseBtn').addEventListener('click', () => { audio.play('click'); pauseRun() })
$('resumeBtn').addEventListener('click', resumeRun)
$('quitBtn').addEventListener('click', () => { hide_('pause'); game.state = 'run'; endRun() })
$('doubleBtn').addEventListener('click', () => {
  $('doubleBtn').disabled = true
  platform.rewardedAd((ok) => {
    if (ok && !game.doubled) { game.doubled = true; save.gold += game.gold; $('resGold').textContent = `+${game.gold * 2}`; audio.play('buy'); writeSave(); renderUpgrades($('resUp')) } else if (!ok) $('doubleBtn').disabled = false
  })
})

// Input: press on someone to grab them, drag, let go to drop. Mouse and touch the same.
canvas.addEventListener('pointerdown', (e) => {
  audio.unlock()
  if (game.phase === 'party' && game.partyT >= REWIND) { endParty(); return }
  const w = toWorld(e.clientX, e.clientY)
  if (grabAt(w.x, w.y)) { input.id = e.pointerId; canvas.setPointerCapture?.(e.pointerId) }
})
addEventListener('pointermove', (e) => { if (e.pointerId !== input.id || !input.joint) return; const w = toWorld(e.clientX, e.clientY); dragTo(w.x, w.y) })
const lift = (e) => { if (e.pointerId === input.id) { input.id = null; dropGrab() } }
addEventListener('pointerup', lift); addEventListener('pointercancel', lift)
addEventListener('keydown', (e) => {
  if (e.code === 'KeyP') { if (game.state === 'run') pauseRun(); else if (game.state === 'pause') resumeRun() }
  if (e.code === 'Enter' && game.state === 'title' && $('panel').classList.contains('hide')) startRun()
})

function resize() {
  const w = innerWidth, h = innerHeight
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w < 800 ? 2 : 1.5))
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix()
}
addEventListener('resize', resize)

// ---------------------------------------------------------------- loop
let last = performance.now()
function frame(now) {
  if (RENDER) return
  requestAnimationFrame(frame)
  const dt = Math.min(0.05, (now - last) / 1000); last = now
  platform.banner(game.state === 'title' || (game.state === 'over' && !$('result').classList.contains('hide')))
  if (game.state === 'run' && !platform.adOpen && !platform.paused) { if (TURBO) { for (let i = 0; i < TURBO && game.state === 'run'; i++) tick(1 / 60) } else tick(dt) }
  else if (game.state === 'title' && phys) { updatePeople(dt); stepWorld(dt) }
  placePeople(); updateSparks(dt); updateView(dt)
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
  $('loadbar').style.width = '75%'
  resize(); game.state = 'title'; audio.music('menu')
  sync(); demo(); show('title')
  $('loadbar').style.width = '100%'
  requestAnimationFrame(frame)
  requestAnimationFrame(() => { hide_('loading'); platform.message('game_ready') })
  if (BOT && !RENDER) setTimeout(startRun, 200)
}
if (RENDER) window.__render = {
  soundLog,
  // Advances the run by whole frames at 60 per second; draws only when asked, so a recording never drops a frame.
  step(frames, draw = true) {
    for (let i = 0; i < frames && game.state === 'run'; i++) { renderClock += 1 / 60; tick(1 / 60) }
    placePeople(); updateSparks(1 / 60 * frames); updateView(1 / 60 * frames)
    if (draw) renderer.render(scene, camera)
    return { state: game.state, floor: game.floor, phase: game.phase, inside: game.inside, clock: renderClock }
  },
}
if (BOT || RENDER || Q.has('debug')) window.__gt = { game, save, startRun, endRun, audio, platform, get people() { return people }, yRange, liftW, LIFT, get phys() { return phys }, get input() { return input }, toScreen(x, y) { const v = new THREE.Vector3(x, y, 0).project(camera); return { x: (v.x + 1) / 2 * innerWidth, y: (1 - v.y) / 2 * innerHeight } } }
// first-input check (play_check): people picked up so far, null when not in a run
window.__playType = 'drag'
window.__play = () => game.state === 'run' ? grabs : null
window.addEventListener('error', (e) => console.error('page error', e.message))
boot()
