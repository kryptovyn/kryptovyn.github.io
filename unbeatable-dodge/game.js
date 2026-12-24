import { Wall, Climber, Bot, COLS, DT, GAP, SPEED } from './sim.js'
import { T, LANGS, KO_TITLE, pickLang } from './lang.js'
import { portal } from './portal.js'
import { sound } from './sound.js'
const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search), on = (id, c, v) => $(id).classList.toggle(c, v)

// ---------------------------------------------------------------- start: the portal first, then the save, the words, the files
const loading = $('loading'), told = (n) => { portal.progress(n); loading.querySelector('b').textContent = n + '%'; loading.querySelector('i').style.width = n + '%' }
await portal.init(); loading.classList.remove('off'); told(10)
const save = Object.assign({ best: 0, top: [], sound: true, music: true, shake: true, lang: '', runs: 0 }, await portal.load())
if (!save.top.length && save.best) save.top = [save.best]
const store = () => portal.store(save), touch = portal.touch()
let L, lang
function speak(code) {
  lang = code; L = T[code]; document.documentElement.lang = code; const title = code === 'ko' && !portal.on ? KO_TITLE : L.title; document.title = title; $('gameName').textContent = title
  for (const [id, k] of Object.entries({ sub: 'sub', start: 'start', again: 'again', home: 'home', quit: 'home', meL: 'you', aiL: 'ai', musicL: 'music', soundL: 'sound', shakeL: 'shake', langL: 'lang', cup: 'ranks' })) $(id).textContent = L[k]
  $('how').textContent = touch ? L.howT : L.howK
}
speak(pickLang(Q.get('lang'), save.lang, portal.lang()))
$('lang').innerHTML = Object.entries(LANGS).map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); $('lang').value = lang

// ---------------------------------------------------------------- the match
let phase = 'title', me, ai, bot, seed, acc = 0, last = 0, hold = 0, holdBy = null, heldFor = 0, taps = 0, shake = 0, deadAt = 0, passed = 0, aiOutAt = 0, clock = 0, resultAt = 0, wake = 0, flash = [0, 0], pop = 0
let queued = 0, go = false, bits = [], trail = [] // the wall waits for the first touch
const heard = (sw) => () => save[sw] && portal.audio && !portal.adOpen && !held
let held = false // the portal asked for a pause
sound.setup(heard('sound'), heard('music'))
portal.onAudio = () => sound.refresh(phase === 'pause')
function fresh() { seed = +Q.get('seed') || (Math.random() * 2 ** 31) | 0; const w = new Wall(seed); me = new Climber(w); ai = new Climber(w); bot = new Bot(ai); passed = 0; aiOutAt = 0; deadAt = 0; hold = 0; bits = []; trail = [] }
function show(p) { phase = p; for (const s of ['title', 'result', 'pause']) on(s, 'hide', s !== p); document.body.dataset.phase = p; icons(); place(); sound.refresh(p === 'pause') }
function start() { fresh(); acc = 0; go = false; queued = 0; wake = 0; show('play'); portal.say('level_started') }
// ads stay rare (2026-12-24 user): one may come after 10 rounds, only on 'retry', never in the first 10 or right after a new best
let asking = false, record = false, sinceAd = 0
function retry() { if (asking) return; if (++sinceAd < 10 || record) return start(); sinceAd = 0; asking = true; portal.ad(() => { asking = false; last = 0; start() }) }
function press(d, by = 'key') { flash[d < 0 ? 0 : 1] = clock; if (phase !== 'play' || wake > 0 || !me.alive) return; go = true; hold = d; holdBy = by; heldFor = 0; taps++; if (!move(d)) queued = d }
function move(d) { const x = me.x; if (!me.hop(d)) return false; sound.play('hop', 0.94 + Math.random() * 0.12); trail.push({ x, pos: me.pos, t: clock }); return true }
function release(by) { if (by === undefined || by === holdBy) hold = 0 }
function burst(m, robot) { const col = robot ? AI : ME; for (let i = 0; i < 16; i++) { const a = Math.random() * 6.3, v = 2 + Math.random() * 7; bits.push({ robot, x: m.x, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, t: clock, s: 0.12 + Math.random() * 0.2, col: i % 3 ? col : BAD }) } }
function tick() {
  if (me.alive) {
    if (queued && me.x === me.col) { move(queued); queued = 0 }
    if (hold) { heldFor += DT; if (heldFor > 0.2 && me.x === me.col && move(hold)) heldFor = 0.09 }
    me.step()
    if (me.floor > passed) { passed = me.floor; if (passed % 10 === 0) { sound.play('ten', 1 + Math.min(passed, 200) / 500); pop = clock } if (save.best && passed === save.best + 1) { sound.play('win'); pop = clock } }
    if (!me.alive) { deadAt = clock; burst(me, false); sound.play('hit'); if (save.shake) { shake = 1; try { navigator.vibrate?.(80) } catch {} } }
  }
  if (ai.alive) { bot.step(); ai.step(); if (!ai.alive) { aiOutAt = clock; burst(ai, true); sound.play('hit') } }
}
function finish() {
  const mine = me.floor, won = !ai.alive && mine > ai.floor, old = save.best, isBest = mine > old
  record = isBest; save.runs++; if (isBest) save.best = mine; if (mine) save.top = [...save.top, mine].sort((a, b) => b - a).slice(0, 5); store(); portal.send(mine); boardAt = 0
  $('verdict').textContent = won ? L.youWin : L.aiWin; $('verdict').className = won ? 'win' : ''
  $('meF').textContent = mine; $('best').textContent = isBest ? L.newBest : mine === old ? `${L.best} ${old}` : L.left.replace('{n}', old - mine)
  $('barI').style.width = '0'; setTimeout(() => { $('barI').style.width = Math.min(100, mine / Math.max(1, save.best) * 100) + '%' }, 60)
  for (const s of ['.two .ai', '.two i']) document.querySelector(s).classList.toggle('hide', !won); $('aiF').textContent = ai.floor // the AI has a number only when it is out
  resultAt = clock; show('result'); sound.play(won || isBest ? 'win' : 'lose'); portal.say(won ? 'level_completed' : 'level_failed'); if (isBest) portal.say('player_got_achievement')
}
function home() { fresh(); show('title'); board() }

// ---------------------------------------------------------------- pause and settings: one screen, opened by the button, P or leaving the page
let back = 'title'
function pause() { if (phase === 'pause') return; back = phase; hold = 0; $('pauseT').textContent = back === 'play' ? L.pause : L.set; $('go').textContent = back === 'play' ? L.go : L.close; on('quit', 'hide', back !== 'play'); switches(); show('pause'); if (back === 'play') portal.say('level_paused') }
function resume() { if (phase !== 'pause' || held) return; const b = back; show(b); if (b === 'title') board(); if (b === 'play') { portal.say('level_resumed'); if (go && me.alive) { wake = 1.5; sound.play('count') } } }
const switches = () => { for (const k of ['music', 'sound', 'shake']) { $(k).classList.toggle('on', save[k]); $(k).setAttribute('aria-checked', save[k]) } }
for (const k of ['music', 'sound', 'shake']) $(k).onclick = () => { save[k] = !save[k]; store(); switches(); icons(); sound.refresh(true); sound.play('click') }
$('lang').onchange = () => { save.lang = $('lang').value; store(); speak(save.lang); $('pauseT').textContent = back === 'play' ? L.pause : L.set; $('go').textContent = back === 'play' ? L.go : L.close }
const svg = (s) => `<svg viewBox="0 0 24 24" fill="none" stroke="#dbe3ec" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`
function icons() {
  const loud = save.sound || save.music
  $('mute').innerHTML = svg(`<path d="M4 9h4l5-4v14l-5-4H4z" fill="#dbe3ec"/>${loud ? '<path d="M16.5 9q2 3 0 6M19 6.5q4 5.5 0 11"/>' : '<path d="M17 9l5 6M22 9l-5 6"/>'}`)
  $('menu').innerHTML = phase === 'play' ? svg('<path d="M8 5v14M16 5v14" stroke-width="4"/>') : svg('<path d="M4 6h16M4 12h16M4 18h16"/><path d="M9 4v4M16 10v4M7 16v4" stroke-width="3.4"/>')
  on('tools', 'hide', phase === 'pause')
}
$('mute').onclick = () => { const v = !(save.sound || save.music); save.sound = save.music = v; store(); icons(); sound.refresh(); sound.play('click') }
$('menu').onclick = () => { sound.play('click'); pause() }; $('go').onclick = () => { sound.play('click'); resume() }; $('quit').onclick = () => { sound.play('click'); home() }
$('start').onclick = start; $('again').onclick = (e) => { e.stopPropagation(); retry() }; $('home').onclick = (e) => { e.stopPropagation(); sound.play('click'); home() }
$('result').onclick = () => { if (clock - resultAt > 0.4) retry() } // anywhere on the result starts the next round
$('cup').onclick = () => portal.popup()

// ---------------------------------------------------------------- the board on the title: the portal's ranking, or my own five best
let boardAt = 0
function rows(list) { $('rankL').replaceChildren(...list.map((r) => { const li = document.createElement('li'); if (r.me) li.className = 'me'; for (const [t, v] of [['i', r.rank], ['span', r.name], ['b', r.score]]) { const e = document.createElement(t); e.textContent = v; li.append(e) } return li })); if (!list.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = L.none; $('rankL').append(li) } }
async function board() {
  const type = portal.rankType(), small = H < 760 && W < H ? 3 : 5
  on('cup', 'hide', type !== 'native_popup'); on('ranks', 'hide', type === 'native_popup' || !type && !save.top.length)
  if (!type) { $('rankT').textContent = L.mine; return rows(save.top.slice(0, small).map((n, i) => ({ rank: i + 1, name: L.you, score: n, me: i === 0 }))) }
  if (type === 'native_popup') return
  $('rankT').textContent = L.ranks; const at = boardAt = Date.now(); if (!$('rankL').children.length) rows([])
  try {
    const my = portal.me(), all = (await portal.ranks()).map((r, i) => ({ rank: r.rank ?? i + 1, name: r.name || '?', score: +r.score || 0, me: my !== null && String(r.id) === String(my) }))
    if (at !== boardAt) return
    const i = all.findIndex((r) => r.me), out = all.slice(0, small); if (i >= small) out[small - 1] = all[i]
    for (const r of out) if (r.me) r.name = L.you
    rows(out)
  } catch { if (at === boardAt) rows([]) }
}

// ---------------------------------------------------------------- input
const KEY = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }
addEventListener('keydown', (e) => {
  sound.unlock(); if (e.target.tagName === 'SELECT') return
  const d = KEY[e.code], ok = (e.code === 'Space' || e.code === 'Enter') && !e.repeat
  if (d) { e.preventDefault(); if (!e.repeat) { if (phase === 'title') start(); press(d) } }
  else if (e.code === 'KeyP' && !e.repeat) phase === 'pause' ? resume() : pause()
  else if (ok && phase !== 'play') { if (document.activeElement?.matches?.('button:focus-visible')) return; e.preventDefault(); if (phase === 'title') start(); else if (phase === 'pause') resume(); else if (clock - resultAt > 0.25) retry() }
})
addEventListener('keyup', (e) => { if (KEY[e.code] === hold) release('key') })
$('c').addEventListener('pointerdown', (e) => { press(e.clientX < tapMid ? -1 : 1, e.pointerId) })
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { release(e.pointerId); sound.unlock() })
addEventListener('pointerdown', () => sound.unlock(), true); addEventListener('blur', () => release()); addEventListener('contextmenu', (e) => e.preventDefault())
const leave = () => { hold = 0; if (phase === 'play' && go && me.alive) pause() }
addEventListener('visibilitychange', () => { if (document.hidden) leave(); sound.refresh(phase === 'pause') })
portal.onPause = (v) => { held = v; if (v && !portal.adOpen) leave(); sound.refresh(phase === 'pause') }

// ---------------------------------------------------------------- drawing: a dark board, squares, two square faces
const cv = $('c'), g = cv.getContext('2d'), FONT = 'StackBlocks, "Malgun Gothic", system-ui, sans-serif', ME = '#ffb020', AI = '#3dff8b', BAD = '#ff4d4d'
const TINT = ['#707b8a', '#6c86b8', '#8a78c4', '#b56fa6', '#c07a63', '#b3a04f'] // the squares change colour where the wall gets faster
const tint = (n) => { let i = 0; while (i + 1 < SPEED.length && n >= SPEED[i + 1][0]) i++; return TINT[i] }
let W = 0, H = 0, S = 1, tapMid = 0, A, B, PAD = null
function resize() {
  W = innerWidth; H = innerHeight; S = Math.min(devicePixelRatio || 1, 2); cv.width = W * S; cv.height = H * S; tapMid = W / 2
  if (W > H * 1.15) {
    const top = Math.max(50, H * 0.1), h = H - top - 14, w = Math.min(h * 0.72, W * 0.36), gap = Math.min(48, W * 0.04)
    A = { x: W / 2 - gap / 2 - w, y: top, w, h }; B = { x: W / 2 + gap / 2, y: top, w, h }
    const m = A.x - 24; PAD = touch && m > 60 ? [{ x: 12, y: H * 0.42, w: m, h: H * 0.5 }, { x: W - 12 - m, y: H * 0.42, w: m, h: H * 0.5 }] : null
  } else {
    const low = touch ? Math.min(124, H * 0.17) : 0, top = 52, room = H - top - low - (touch ? 26 : 14), all = Math.min(W - 24, room * 0.75), x0 = (W - all) / 2, w = (all - 12) * 0.64, v = (all - 12) * 0.36, h = Math.min(room, w * 2.75)
    A = { x: x0, y: top, w, h }; B = { x: x0 + w + 12, y: top, w: v, h: Math.min(h - 118, v * 2.75) }
    PAD = touch ? [{ x: 12, y: H - low - 12, w: W / 2 - 18, h: low }, { x: W / 2 + 6, y: H - low - 12, w: W / 2 - 18, h: low }] : null
  }
  if (me) { place(); if (phase === 'title') board() }
}
// the two round buttons: under the AI's board while playing upright, in the corner otherwise
function place() { const t = $('tools').style, inside = phase === 'play' && W <= H * 1.15; t.top = inside ? B.y + B.h + 12 + 'px' : ''; t.right = inside ? W - B.x - B.w + 'px' : '' }
addEventListener('resize', resize)
const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) }
const text = (s, x, y, size, col, al = 'center', max) => { g.font = `${size}px ${FONT}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, max) }
function drawBoard(P, m, robot, now) {
  const c = P.w / COLS, py = P.y + P.h - c * 0.9, col = robot ? AI : ME, since = m.alive ? -1 : now - (robot ? aiOutAt : deadAt), big = robot ? 0 : Math.max(0, 1 - (now - pop) * 3)
  text(robot ? L.ai : L.you, P.x + 2, P.y - 19, Math.min(22, P.w * 0.13), col, 'left', P.w * 0.5); text(m.floor, P.x + P.w - 2, P.y - 20, Math.min(34, P.w * 0.2) * (1 + big * 0.35), big ? ME : '#fff', 'right')
  g.save(); box(P.x, P.y, P.w, P.h, 12); g.fillStyle = m.alive ? '#0b1118' : '#2a1218'; g.fill(); g.clip()
  g.fillStyle = '#ffffff0d'; for (let i = 1; i < COLS; i++) g.fillRect(P.x + i * c, P.y, 1, P.h)
  const yOf = (n) => py - (n + 1 - m.pos) * GAP * c, top = Math.ceil((py - P.y) / (GAP * c)) + 1
  if (!robot && save.best > 0) { const y = yOf(save.best + 0.5); if (y > P.y - 20 && y < P.y + P.h) { g.fillStyle = '#ffb02099'; for (let x = P.x + 6; x < P.x + P.w; x += 14) g.fillRect(x, y - 1, 8, 2); text(`${L.best} ${save.best}`, P.x + P.w - 8, y - 11, 13, ME, 'right', P.w * 0.6) } }
  for (let n = Math.max(0, Math.floor(m.pos) - 2); n < m.pos + top; n++) {
    const y = yOf(n), hit = m.by && m.by[0] === n, body = tint(n)
    for (let i = 0; i < COLS; i++) if (m.full(n, i)) { const s = c * 0.84; box(P.x + (i + 0.5) * c - s / 2, y - s / 2, s, s, s * 0.18); g.fillStyle = hit && i === m.by[1] ? BAD : body; g.fill(); g.fillStyle = '#ffffff26'; g.fillRect(P.x + (i + 0.5) * c - s * 0.36, y - s * 0.4, s * 0.72, s * 0.09) }
  }
  const s = c * 0.84, x = P.x + (m.x + 0.5) * c
  if (!robot) for (const t of trail) { const k = 1 - (now - t.t) * 5; if (k > 0) { g.globalAlpha = k * 0.4; box(P.x + (t.x + 0.5) * c - s / 2, py - s / 2, s, s, s * 0.2); g.fillStyle = col; g.fill(); g.globalAlpha = 1 } }
  const q = Math.min(0.16, Math.abs(m.x - m.col) * 0.3); box(x - s * (0.5 + q / 2), py - s * (0.5 - q / 2), s * (1 + q), s * (1 - q), s * 0.2); g.fillStyle = m.alive ? col : BAD; g.shadowColor = col; g.shadowBlur = m.alive ? 14 : 0; g.fill(); g.shadowBlur = 0
  g.fillStyle = '#0b1118'; const look = Math.sign(m.col - m.x) * s * 0.1; for (const e of [-1, 1]) { g.beginPath(); g.arc(x + e * s * 0.18 + look, py - s * 0.04, s * 0.075, 0, 7); g.fill() }
  for (const b of bits) if (b.robot === robot) { const t = now - b.t, k = 1 - t * 1.4; if (k <= 0) continue; const z = b.s * c; g.globalAlpha = Math.min(1, k * 2); g.fillStyle = b.col; g.fillRect(P.x + (b.x + 0.5 + b.vx * t) * c - z / 2, py + (b.vy * t + 12 * t * t) * c - z / 2, z, z); g.globalAlpha = 1 }
  if (since >= 0 && phase !== 'result') { const k = Math.min(1, 0.6 + since * 4); box(P.x + P.w * 0.14, P.y + P.h * 0.4, P.w * 0.72, P.w * 0.3, 10); g.fillStyle = '#1b090c'; g.fill(); g.strokeStyle = BAD; g.lineWidth = 2; g.stroke(); text(L.hit, P.x + P.w / 2, P.y + P.h * 0.4 + P.w * 0.16, P.w * 0.17 * k, BAD, 'center', P.w * 0.64) }
  g.restore(); box(P.x, P.y, P.w, P.h, 12); g.strokeStyle = m.alive ? col : BAD; g.lineWidth = 2; g.stroke()
}
const arrow = (x, y, d, s, col) => { g.beginPath(); g.moveTo(x - d * s * 0.6, y - s); g.lineTo(x + d * s * 0.7, y); g.lineTo(x - d * s * 0.6, y + s); g.closePath(); g.fillStyle = col; g.fill() }
function draw(now) {
  g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = '#05080c'; g.fillRect(0, 0, W, H); g.save()
  if (shake > 0.02) { g.translate((Math.random() - 0.5) * 12 * shake, (Math.random() - 0.5) * 12 * shake); shake *= 0.9 }
  drawBoard(A, me, false, now); drawBoard(B, ai, true, now); g.restore()
  if (W <= H * 1.15 && save.best) { text(L.best, B.x + B.w, B.y + B.h + 78, 14, '#93a1b2', 'right', B.w); text(save.best, B.x + B.w, B.y + B.h + 100, 24, '#fff', 'right') }
  const wait = phase === 'play' && !go, beat = 0.5 + Math.sin(now * 6) * 0.5
  if (PAD) PAD.forEach((p, i) => { const k = Math.max(hold === (i ? 1 : -1) ? 1 : 0, 1 - (now - flash[i]) * 5, wait ? beat * 0.45 : 0); box(p.x, p.y, p.w, p.h, 16); g.fillStyle = '#111922'; g.fill(); if (k > 0) { g.globalAlpha = Math.min(1, k) * 0.45; g.fillStyle = ME; g.fill(); g.globalAlpha = 1 } arrow(p.x + p.w / 2, p.y + p.h / 2, i ? 1 : -1, Math.min(24, p.h * 0.2), k > 0.4 ? '#fff' : '#8fa0b3') })
  if (wait) for (const d of [-1, 1]) arrow(A.x + A.w / 2 + d * A.w * (0.26 + Math.sin(now * 5) * 0.03), A.y + A.h * 0.6, d, 20, ME)
  if (phase === 'play' && wake > 0) { const s = Math.min(120, A.w * 0.4); text(Math.ceil(wake * 2), A.x + A.w / 2, A.y + A.h * 0.42, s, '#fff') }
}
function frame(t) {
  const dt = Math.min(0.05, last ? (t - last) / 1000 : 0); last = t; clock += dt
  if (phase === 'play' && wake > 0) { const a = Math.ceil(wake * 2); wake -= dt; if (wake > 0 && Math.ceil(wake * 2) !== a) sound.play('count') }
  else if (phase === 'play' && go) { acc += dt; while (acc >= DT) { tick(); acc -= DT } if (!me.alive && clock - deadAt > 0.6) finish() }
  if (trail.length > 12) trail.shift(); draw(clock); requestAnimationFrame(frame)
}

// ---------------------------------------------------------------- files, then the first picture, then the portal hears we are ready
let done = 0; const step = () => told(Math.min(95, 15 + ++done * 10))
await Promise.all([sound.load(step), document.fonts ? document.fonts.load('20px StackBlocks').catch(() => {}).then(step) : 0])
fresh(); resize(); show('title'); board(); document.body.classList.remove('wait')
requestAnimationFrame((t) => { frame(t); told(100); loading.classList.add('hide'); portal.say('game_ready'); window.__ready = true; sound.later() })
window.__playType = 'keys'
window.__play = () => phase === 'title' ? null : taps
window.__state = () => ({ phase, me: me.floor, ai: ai.floor, col: me.col, wake, lang, best: save.best, sound: sound.state(), asking })
window.__board = board // pictures and checks
if (Q.has('auto')) { let b, m; setInterval(() => { if (phase === 'play') { if (m !== me) { m = me; b = new Bot(me); go = true } b.step() } }, 8) } // for pictures only
