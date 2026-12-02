// Mochi Roll: eight round mochi roll down a course like marbles. Three races, points add up, the top total wins.
// The player steers one mochi (drag left / right, quick tap = hop) and picks one card between races.
// ?watch: every mochi rolls by itself and the camera follows the race (made for long videos). ?mute, ?lang=ko|en, ?seed=n
// Physics is "track space": s = metres along the course, u = metres right of the centre line, y = height above the surface.
import * as THREE from './vendor/three.module.min.js'

const $ = (id) => document.getElementById(id)
const Q = new URLSearchParams(location.search)
const WATCH = Q.has('watch')
const lang = (Q.get('lang') || (navigator.language || 'en')).slice(0, 2) === 'ko' ? 'ko' : 'en'

// ---------- text ----------
const TEXT = {
  ko: {
    goal: '목표: 내 모찌가 3경기 합계 1등',
    steps: ['🍡 모찌 하나 고르기 · 나머지는 저절로 굴러감', '📣 톡 누르면 응원 · 잠깐 빨라짐', '⚡ 경기 사이 카드 하나 골라 강해지기'],
    tap: '눌러서 시작', hint: '톡 = 응원', pickTitle: '내 모찌 고르기', pickGo: '출발', cheer: '응원!',
    traits: ['무난', '허세', '겁쟁이', '먹보', '계산', '졸림', '투덜', '신남'], of: '/8', go: '출발!', photo: '사진 판정!', close: '막판!',
    race: (n, name) => `${n}/3 · ${name}`, after: (n) => `${n}경기 결과`, final: '최종 순위', next: '다음 경기', pick: '카드 하나 고르기', again: '다시 하기',
    win: '우승!', place: (r) => `${r}등`, pts: '점', you: '나',
    courses: ['사탕 언덕', '얼음 계곡', '화산 내리막'],
  },
  en: {
    goal: 'Goal: your mochi wins the 3-race cup',
    steps: ['🍡 Pick a mochi · it rolls by itself', '📣 Tap to cheer · a short burst of speed', '⚡ Pick one card between races'],
    tap: 'Tap to start', hint: 'Tap = cheer', pickTitle: 'Pick your mochi', pickGo: 'GO', cheer: 'Go go!',
    traits: ['Steady', 'Show-off', 'Scaredy', 'Foodie', 'Brainy', 'Sleepy', 'Grumpy', 'Hyper'], of: '/8', go: 'GO!', photo: 'PHOTO FINISH!', close: 'NECK AND NECK!',
    race: (n, name) => `${n}/3 · ${name}`, after: (n) => `Race ${n}`, final: 'Final standings', next: 'Next race', pick: 'Pick one card', again: 'Play again',
    win: 'CHAMPION!', place: (r) => `#${r}`, pts: 'pt', you: 'You',
    courses: ['Candy Hill', 'Ice Canyon', 'Volcano Run'],
  },
}[lang]
// eight mochi: a look, a name and one way of talking each, so they read apart (speech/CONCEPTS 15 · 17 · 20)
const MOCHI = [
  { c: 0xfffaf2, ko: '말랑', en: 'Mallang', v: { ko: { pass: ['먼저 갈게', '실례!'], fall: ['으아아'], bump: ['앗'], win: '말랑 1등!' }, en: { pass: ['Coming through', 'Excuse me!'], fall: ['Waaah'], bump: ['Oof'], win: 'Mallang wins!' } } },
  { c: 0x8fd16a, ko: '콩떡', en: 'Bean', v: { ko: { pass: ['비켜 비켜', '이게 실력'], fall: ['이건 연습'], bump: ['안 아픔'], win: '당연한 1등' }, en: { pass: ['Move it', 'Pure skill'], fall: ['Just practice'], bump: ['Didn\'t hurt'], win: 'Obviously' } } },
  { c: 0xff9ec4, ko: '딸기', en: 'Berry', v: { ko: { pass: ['미안해!', '어… 추월?'], fall: ['엄마아!'], bump: ['꺅'], win: '내가… 1등?' }, en: { pass: ['Sorry!', 'Oh… I passed?'], fall: ['Mommy!'], bump: ['Eek'], win: 'Me… first?' } } },
  { c: 0xffd34d, ko: '꿀떡', en: 'Honey', v: { ko: { pass: ['배고파서 빠름', '간식 냄새'], fall: ['간식 떨굼'], bump: ['내 꿀!'], win: '상품 먹어도 됨?' }, en: { pass: ['Hungry = fast', 'Smell snacks'], fall: ['Dropped my snack'], bump: ['My honey!'], win: 'Can I eat the prize?' } } },
  { c: 0x55525e, ko: '흑임자', en: 'Sesame', v: { ko: { pass: ['계산대로', '추월 성공'], fall: ['변수 발생'], bump: ['충돌 확인'], win: '예측 적중' }, en: { pass: ['As calculated', 'Overtake: done'], fall: ['Variable detected'], bump: ['Impact logged'], win: 'Prediction correct' } } },
  { c: 0x5fc8b8, ko: '쑥', en: 'Mugwort', v: { ko: { pass: ['졸려도 추월', '음냐'], fall: ['쿨…'], bump: ['음?'], win: '자다가 1등' }, en: { pass: ['Sleepy pass', 'Mmh'], fall: ['Zzz…'], bump: ['Hm?'], win: 'Won while napping' } } },
  { c: 0xa8475a, ko: '팥', en: 'Red Bean', v: { ko: { pass: ['늦었네', '비켜라'], fall: ['또 나야?'], bump: ['아 진짜'], win: '이제 알았냐' }, en: { pass: ['Too slow', 'Out of my way'], fall: ['Me again?'], bump: ['Seriously'], win: 'Told you' } } },
  { c: 0xff9a3c, ko: '호박', en: 'Pumpkin', v: { ko: { pass: ['야호!', '최고!'], fall: ['또 해!'], bump: ['와하'], win: '한 번 더!' }, en: { pass: ['Wheee!', 'So fun!'], fall: ['Again!'], bump: ['Haha'], win: 'One more!' } } },
]
const nameOf = (i) => MOCHI[i][lang]
const hex = (i) => '#' + new THREE.Color(MOCHI[i].c).getHexString()
const CARDS = [
  { id: 'weight', ic: '⚓', ko: ['무게', '덜 밀림'], en: ['Heavy', 'Pushed less'] },
  { id: 'grip', ic: '🧲', ko: ['접지', '커브에서 덜 밀려남'], en: ['Grip', 'Less slide in turns'] },
  { id: 'hop', ic: '🦘', ko: ['점프', '더 높이 · 더 자주'], en: ['Hop', 'Higher, more often'] },
  { id: 'dash', ic: '🚀', ko: ['출발 대시', '처음 3초 빠름'], en: ['Start dash', 'Fast first 3 s'] },
  { id: 'draft', ic: '💨', ko: ['바람 타기', '앞 모찌 뒤에서 2배'], en: ['Slipstream', 'Double behind others'] },
  { id: 'boost', ic: '⚡', ko: ['가속판', '가속판 1.5배'], en: ['Booster', 'Boost pads ×1.5'] },
]

// ---------- sound (tiny synth) ----------
let muted = Q.has('mute'), actx = null
const tone = (f, d = 0.12, type = 'sine', v = 0.15, slide = 0) => {
  if (muted) return
  try {
    actx ??= new AudioContext(); const t = actx.currentTime, o = actx.createOscillator(), g = actx.createGain()
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d)
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g).connect(actx.destination); o.start(t); o.stop(t + d)
  } catch {}
}
const SND = { count: () => tone(520, 0.15, 'square', 0.08), go: () => tone(880, 0.3, 'square', 0.1), boing: () => tone(300, 0.18, 'sine', 0.2, 2.2), boost: () => tone(400, 0.25, 'sawtooth', 0.06, 3), fall: () => tone(700, 0.5, 'triangle', 0.12, 0.25), bonk: () => tone(160, 0.12, 'square', 0.1, 0.6), win: () => { [660, 880, 1100].forEach((f, i) => setTimeout(() => tone(f, 0.2, 'square', 0.08), i * 110)) }, hop: () => tone(500, 0.12, 'sine', 0.12, 1.8) }

// ---------- renderer ----------
const canvas = $('view')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
const scene = new THREE.Scene()
const camera = new THREE.PerspectiveCamera(55, 1, 0.3, 400)
scene.add(new THREE.HemisphereLight(0xfff6ea, 0x9a7f9a, 1.8))
const sun = new THREE.DirectionalLight(0xffeedd, 1.8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024)
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 80 }); scene.add(sun, sun.target)
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([110, 185, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t })()
const matCache = new Map()
const toon = (c, extra = {}) => { const k = c + JSON.stringify(extra); if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color: c, gradientMap: grad, ...extra })); return matCache.get(k) }
const outlineMat = new THREE.MeshBasicMaterial({ color: 0x23304a, side: THREE.BackSide })
const SPH = new THREE.SphereGeometry(1, 20, 14), BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 14), CONE = new THREE.ConeGeometry(1, 1, 12)
function mesh(geo, color, parent, shadow = true, extra) { const m = new THREE.Mesh(geo, toon(color, extra)); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m }
const outline = (m, s = 1.07) => { const o = new THREE.Mesh(m.geometry, outlineMat); o.scale.setScalar(s); m.add(o); return m }

// ---------- course ----------
const seedN = +(Q.get('seed') || 7)
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const THEMES = [
  { sky: 0xffd6e8, ground: 0xf4b4cf, a: 0xfff3f8, b: 0xffd4e6, rail: 0xff7fb0, grip: 1, props: 'candy' },
  { sky: 0xd4ecff, ground: 0xeef8ff, a: 0xe4f5ff, b: 0xc4e6ff, rail: 0x6fb8f0, grip: 0.55, props: 'ice' },
  { sky: 0xffcfae, ground: 0x6e3434, a: 0xeedccb, b: 0xdcc2aa, rail: 0xff6a3a, grip: 1, props: 'lava' },
]
const DS = 1 // metres per sample
let C = null
const courseRoot = new THREE.Group(); scene.add(courseRoot)

function buildCourse(race) {
  courseRoot.clear()
  const th = THEMES[race], R = rng(seedN * 31 + race * 977)
  scene.background = new THREE.Color(th.sky); scene.fog = new THREE.Fog(th.sky, 60, 170)
  // centre line: steps of 18 m that wander left / right and keep going down
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -0.4, -18)]
  let h = 0, p = pts[1].clone()
  for (let i = 0; i < 30; i++) {
    h = Math.max(-1.0, Math.min(1.0, h + (R() - 0.5) * 1.3))
    const drop = i % 7 === 3 ? 4.2 : 1.6 + R() * 1.4
    p = p.clone().add(new THREE.Vector3(Math.sin(h) * 18, -drop, -Math.cos(h) * 18)); pts.push(p)
  }
  pts.push(p.clone().add(new THREE.Vector3(Math.sin(h) * 18, -0.3, -Math.cos(h) * 18)))
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  const L = Math.floor(curve.getLength()), n = L / DS + 1
  const P = [], T = [], RT = [], N = [], K = new Float32Array(n), W = new Float32Array(n).fill(6), RAIL = new Uint8Array(n).fill(1), GAP = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const u = Math.min(1, (i * DS) / L), pos = curve.getPointAt(u), tg = curve.getTangentAt(u).normalize()
    const r = new THREE.Vector3(-tg.z, 0, tg.x).normalize(), up = new THREE.Vector3().crossVectors(r, tg).normalize()
    P.push(pos); T.push(tg); RT.push(r); N.push(up)
  }
  const head = (i) => Math.atan2(T[i].x, -T[i].z)
  for (let i = 1; i < n - 1; i++) { let d = head(i + 1) - head(i - 1); d = Math.atan2(Math.sin(d), Math.cos(d)); K[i] = d / (2 * DS) }
  // sections of 40 m, one thing in each
  const FIN = L - 14, items = { bump: [], hammer: [], boost: [], gap: [] }
  const POOL = race === 0 ? ['bumpers', 'boost', 'narrow', 'hammer', 'bumpers', 'gap', 'open', 'hammer'] : race === 1 ? ['open', 'bumpers', 'gap', 'narrow', 'hammer', 'boost', 'open', 'bumpers'] : ['gap', 'hammer', 'narrow', 'bumpers', 'gap', 'open', 'boost', 'hammer']
  let last = ''
  for (let s0 = 40, k = 0; s0 < FIN - 40; s0 += 40, k++) {
    let type = POOL[(k + Math.floor(R() * 3)) % POOL.length]; if (type === last) type = POOL[(k + 4) % POOL.length]; last = type
    const i0 = s0 / DS
    if (type === 'narrow') for (let i = i0 + 6; i < i0 + 34; i++) { W[i] = 3.4; RAIL[i] = 0 }
    if (type === 'open') for (let i = i0; i < i0 + 40; i++) RAIL[i] = 0
    if (type === 'bumpers') for (let j = 0; j < 7; j++) items.bump.push({ s: s0 + 8 + j * 4.2, u: (R() - 0.5) * 4.4, r: 0.42 })
    if (type === 'hammer') for (let j = 0; j < 2; j++) items.hammer.push({ s: s0 + 12 + j * 14, w: 0.5 + R() * 0.5, ph: R() * 6.28 })
    if (type === 'boost') for (let j = 0; j < 3; j++) items.boost.push({ s: s0 + 8 + j * 10, u: (R() - 0.5) * 3 })
    if (type === 'gap') { items.boost.push({ s: s0 + 4, u: -1.3 }, { s: s0 + 4, u: 1.3 }); const g0 = s0 + 22; items.gap.push({ s0: g0, s1: g0 + 4.5 }); for (let i = g0; i < g0 + 4.5; i++) GAP[Math.round(i / DS)] = 1 }
  }
  const W2 = Float32Array.from(W); for (let i = 0; i < n; i++) { let a = 0, c = 0; for (let j = -3; j <= 3; j++) { const q = i + j; if (q >= 0 && q < n) { a += W[q]; c++ } } W2[i] = a / c }
  C = { race, th, L, n, FIN, P, T, RT, N, K, W: W2, RAIL, GAP, items }
  drawCourse()
}

const _r = new THREE.Vector3(), _u = new THREE.Vector3()
function world(s, u, y, out = new THREE.Vector3()) {
  const f = Math.max(0, Math.min(C.n - 1.001, s / DS)), i = Math.floor(f), t = f - i
  out.copy(C.P[i]).lerp(C.P[i + 1], t); _r.copy(C.RT[i]).lerp(C.RT[i + 1], t); _u.copy(C.N[i]).lerp(C.N[i + 1], t)
  return out.addScaledVector(_r, u).addScaledVector(_u, y)
}
const at = (arr, s) => arr[Math.max(0, Math.min(C.n - 1, Math.round(s / DS)))]
// a flat thing lying on the road, its top (+y) pointing down the course
function lay(m, s, u, lift) { world(s, u, lift, m.position); m.up.copy(at(C.T, s)); m.lookAt(world(s, u, lift + 1)) }

function drawCourse() {
  const { P, RT, N, W, RAIL, GAP, n, th } = C
  // road: top + side skirts, colour bands every 4 m for a sense of speed
  const pos = [], col = [], idx = []
  const ca = new THREE.Color(th.a), cb = new THREE.Color(th.b), ce = new THREE.Color(th.rail).multiplyScalar(0.8)
  for (let i = 0; i < n; i++) {
    const hw = W[i] / 2, c = Math.floor((i * DS) / 4) % 2 ? ca : cb
    const l = P[i].clone().addScaledVector(RT[i], -hw), r = P[i].clone().addScaledVector(RT[i], hw)
    const ld = l.clone().addScaledVector(N[i], -0.6), rd = r.clone().addScaledVector(N[i], -0.6)
    for (const [v, cc] of [[l, c], [r, c], [ld, ce], [rd, ce]]) { pos.push(v.x, v.y, v.z); col.push(cc.r, cc.g, cc.b) }
    if (i < n - 1 && !GAP[i] && !GAP[i + 1]) { const a = i * 4, b = a + 4; idx.push(a, b, a + 1, a + 1, b, b + 1, a + 2, b + 2, a, a, b + 2, b, a + 1, b + 1, a + 3, a + 3, b + 1, b + 3) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals()
  const road = new THREE.Mesh(g, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad, side: THREE.DoubleSide })); road.receiveShadow = true; courseRoot.add(road)
  // rails: low walls where RAIL is on
  const rp = [], ri = []
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    const e = P[i].clone().addScaledVector(RT[i], (side * W[i]) / 2), t = e.clone().addScaledVector(N[i], 0.55)
    const b = rp.length / 3; rp.push(e.x, e.y, e.z, t.x, t.y, t.z)
    if (i < n - 1 && RAIL[i] && RAIL[i + 1] && !GAP[i]) ri.push(b, b + 2, b + 1, b + 1, b + 2, b + 3)
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setIndex(ri); rg.computeVertexNormals()
  courseRoot.add(new THREE.Mesh(rg, new THREE.MeshToonMaterial({ color: th.rail, gradientMap: grad, side: THREE.DoubleSide })))
  // pillars under the road, ground far below
  let minY = 0; for (const p of P) minY = Math.min(minY, p.y)
  C.groundY = minY - 12
  for (let i = 10; i < n; i += 22) { const m = mesh(CYL, th.rail, courseRoot, false); const top = P[i].y - 0.6, hh = top - C.groundY; m.scale.set(0.35, hh, 0.35); m.position.set(P[i].x, top - hh / 2, P[i].z) }
  const ground = mesh(new THREE.PlaneGeometry(700, 700), th.ground, courseRoot, false); ground.rotation.x = -Math.PI / 2; ground.position.set(P[n >> 1].x, C.groundY, P[n >> 1].z)
  // scenery on the ground
  const R = rng(seedN + C.race * 13)
  for (let i = 0; i < n; i += 6) for (const side of [-1, 1]) {
    if (R() < 0.35) continue
    const q = P[i].clone().addScaledVector(RT[i], side * (6 + R() * 22)); q.y = C.groundY
    const grp = new THREE.Group(); grp.position.copy(q); courseRoot.add(grp); const s = 1 + R() * 2.2
    if (th.props === 'candy') { const st = mesh(CYL, 0xffffff, grp, false); st.scale.set(0.12 * s, 3 * s, 0.12 * s); st.position.y = 1.5 * s; const b = mesh(SPH, [0xff6fa8, 0x8fd16a, 0xffd34d, 0x7fb6ff][i % 4], grp, false); b.scale.setScalar(0.9 * s); b.position.y = 3.2 * s; outline(b) }
    else if (th.props === 'ice') { const c2 = mesh(CONE, 0xbfe6ff, grp, false); c2.scale.set(0.8 * s, 3.5 * s, 0.8 * s); c2.position.y = 1.75 * s; outline(c2, 1.05) }
    else { const r2 = mesh(SPH, 0x4a2a2a, grp, false); r2.scale.set(1.4 * s, 0.9 * s, 1.2 * s); r2.position.y = 0.4 * s; outline(r2, 1.04); if (R() < 0.3) { const l = mesh(new THREE.CircleGeometry(1.6 * s, 20), 0xff7a2a, grp, false, { emissive: 0xff5a1a, emissiveIntensity: 0.8 }); l.rotation.x = -Math.PI / 2; l.position.set(2.5 * s, 0.05, 0) } }
  }
  // items
  for (const b of C.items.bump) { const m = mesh(CYL, 0xffd24a, courseRoot); m.scale.set(b.r, 0.8, b.r); world(b.s, b.u, 0.4, m.position); outline(m, 1.1); const t = mesh(SPH, 0xff5a5a, m, false); t.scale.set(1, 0.3, 1); t.position.y = 0.5 }
  for (const hm of C.items.hammer) {
    const g2 = new THREE.Group(); courseRoot.add(g2); hm.g = g2
    const blk = mesh(BOX, 0xff5a5a, g2); blk.scale.set(2.2, 1.2, 0.9); blk.position.y = 0.6; outline(blk, 1.05)
    const st = mesh(BOX, 0xffffff, g2, false); st.scale.set(2.25, 0.25, 0.95); st.position.y = 0.6
  }
  for (const bo of C.items.boost) {
    const m = mesh(new THREE.PlaneGeometry(1.8, 2.4), 0xffe14a, courseRoot, false, { emissive: 0xffc000, emissiveIntensity: 0.5 }); lay(m, bo.s + 1.2, bo.u, 0.03)
    const arrow = mesh(CONE, 0xff8a00, m, false); arrow.scale.set(0.5, 0.9, 0.05); arrow.position.z = 0.03
  }
  for (const gp of C.items.gap) { const m = mesh(new THREE.PlaneGeometry(1, 1.2), 0x23304a, courseRoot, false); m.scale.x = at(C.W, gp.s0 - 1); lay(m, gp.s0 - 1, 0, 0.02) }
  // start gate + finish arch with a checkered line
  for (const [s, c] of [[6, 0x6fb8f0], [C.FIN, 0xffd24a]]) {
    const w = at(C.W, s) / 2 + 0.4
    for (const sd of [-1, 1]) { const m = mesh(CYL, c, courseRoot); m.scale.set(0.25, 4, 0.25); world(s, sd * w, 2, m.position); outline(m, 1.1) }
    const top = mesh(BOX, c, courseRoot); top.scale.set(w * 2 + 0.5, 0.7, 0.5); world(s, 0, 4, top.position); top.lookAt(world(s + 1, 0, 4)); outline(top, 1.05)
    if (s === C.FIN) {
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 16; const g3 = cv.getContext('2d')
      for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) { g3.fillStyle = (x + y) % 2 ? '#23304a' : '#fff'; g3.fillRect(x * 8, y * 8, 8, 8) }
      const chk = new THREE.CanvasTexture(cv); chk.magFilter = THREE.NearestFilter
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(w * 2, 1), new THREE.MeshBasicMaterial({ map: chk })); courseRoot.add(fl); lay(fl, s, 0, 0.03); fl.rotateZ(Math.PI / 2)
    }
  }
}

// ---------- mochi ----------
const marbles = []
const tags = $('tags')
function makeMochi(i) {
  const g = new THREE.Group(); scene.add(g)
  const roll = new THREE.Group(); g.add(roll)
  const body = mesh(SPH, MOCHI[i].c, roll); body.scale.set(0.5, 0.47, 0.5); outline(body, 1.08)
  for (const [x, y, z] of [[0.3, 0.25, 0.2], [-0.28, -0.1, 0.3], [0.05, -0.32, -0.3], [-0.2, 0.3, -0.25]]) { const d = mesh(SPH, new THREE.Color(MOCHI[i].c).multiplyScalar(0.82).getHex(), roll, false); d.scale.setScalar(0.07); d.position.set(x, y, z) }
  const face = new THREE.Group(); g.add(face)
  for (const sx of [-1, 1]) { const e = mesh(SPH, 0x23304a, face, false); e.scale.set(0.055, 0.075, 0.04); e.position.set(sx * 0.15, 0.08, 0.46); const ch = mesh(SPH, 0xff8fb1, face, false); ch.scale.set(0.07, 0.04, 0.02); ch.position.set(sx * 0.26, -0.04, 0.42) }
  const tag = document.createElement('div'); tag.className = 'tag'; tag.style.borderBottom = `3px solid ${hex(i)}`; tags.appendChild(tag)
  const dot = document.createElement('i'); dot.className = 'dot'; dot.style.background = hex(i); $('track').appendChild(dot)
  return { i, g, roll, tag, dot, label: nameOf(i), cheerT: 0, cheerCd: 0, shown: '', s: 0, u: 0, y: 0, vs: 0, vu: 0, vy: 0, mass: 1, grip: 1, hopP: 1, dash: 0, draftK: 1, boostK: 1, steer: 0, state: 'run', fallT: 0, ghost: 0, fin: 0, place: 0, got: 0, pts: 0, skill: 0.8, line: 0, hopCd: 0, bub: '', bubT: 0, saidT: -9, boosted: new Set(), squash: 0, falls: 0, passes: 0, prevRank: 9 }
}

// ---------- game state ----------
const G = { state: 'title', race: 0, t: 0, speed: 1, slow: 1, slowT: 0, bot: false, picked: [], pick: null, pool: [], closeShown: false, photo: false, camFocus: 0, focusT: 0, firstFin: 0, hintT: 0, steered: false }
for (let i = 0; i < 8; i++) marbles.push(makeMochi(i))
let me = marbles[0]
function setMine(m) {
  me = m
  for (const x of marbles) { const mine = x === me && !WATCH; x.tag.classList.toggle('me', mine); x.dot.classList.toggle('me', mine); x.label = mine ? TEXT.you : nameOf(x.i); x.shown = '' }
}
const human = () => !WATCH && !G.bot

function placeGrid() {
  // race 1 in number order, later races put the points leaders on the back row
  const order = G.race === 0 ? [...marbles] : [...marbles].sort((a, b) => b.pts - a.pts)
  order.forEach((m, k) => {
    Object.assign(m, { s: 1 + Math.floor(k / 4) * 1.6, u: ((k % 4) - 1.5) * 1.3, y: 0, vs: 0, vu: 0, vy: 0, state: 'run', fin: 0, place: 0, ghost: 0, fallT: 0, prevRank: 9, bubT: 0 })
    m.boosted.clear()
    m.skill = m === me && human() ? 0.84 : 0.72 + ((m.i * 37 + G.race * 11) % 23) / 100
    m.cheerT = 0; m.cheerCd = 0
    m.line = ((m.i * 53 + G.race * 7) % 10) / 10 - 0.5
  })
}
function applyCards() {
  const give = (m, id) => { if (id === 'weight') m.mass += 0.5; if (id === 'grip') m.grip *= 0.7; if (id === 'hop') m.hopP *= 1.35; if (id === 'dash') m.dash = 3; if (id === 'draft') m.draftK = 2; if (id === 'boost') m.boostK = 1.5 }
  for (const m of marbles) Object.assign(m, { mass: 1, grip: 1, hopP: 1, dash: 0, draftK: 1, boostK: 1 })
  for (const id of G.picked) give(me, id)
  // watch mode: every mochi gets a card per race so later races differ
  if (WATCH) for (const m of marbles) for (let r = 0; r < G.race; r++) give(m, CARDS[(m.i * 5 + r * 3) % CARDS.length].id)
}
function newCup() { G.race = 0; G.picked = []; for (const m of marbles) m.pts = 0; if (human()) showPick(); else startRace() }
// before the cup: eight mochi to choose from, a trait word each
function showPick() {
  $('title').classList.add('hide'); $('hud').classList.add('hide')
  $('boardTitle').textContent = TEXT.pickTitle; $('boardRows').innerHTML = ''; $('boardSub').textContent = ''
  const cards = $('cards'), btn = $('boardBtn'); cards.innerHTML = ''; cards.classList.add('pick')
  for (const m of marbles) {
    const b = document.createElement('button'); b.className = 'card'
    b.innerHTML = `<div class="ball" style="background:${hex(m.i)}"></div><div class="nm">${nameOf(m.i)}</div><div class="ds">${TEXT.traits[m.i]}</div>`
    b.onclick = () => { setMine(m); for (const x of cards.children) x.classList.toggle('on', x === b); btn.disabled = false; tone(500 + m.i * 60, 0.1, 'sine', 0.1) }
    cards.appendChild(b)
  }
  btn.textContent = TEXT.pickGo; btn.disabled = true; btn.onclick = () => { cards.classList.remove('pick'); startRace() }
  $('board').classList.remove('hide'); G.state = 'pick'
}
function cheer() {
  if (G.state !== 'race' || me.cheerCd > 0 || me.fin) return
  me.cheerT = 0.9; me.cheerCd = 3; SND.boost(); if (me.bubT <= 0) { me.bub = TEXT.cheer; me.bubT = 0.9 }
}
function startRace() {
  buildCourse(G.race); applyCards(); placeGrid()
  Object.assign(G, { state: 'count', t: -3, firstFin: 0, closeShown: false, photo: false, slow: 1, slowT: 0 })
  $('raceName').textContent = TEXT.race(G.race + 1, TEXT.courses[G.race]); $('rankOf').textContent = TEXT.of
  $('board').classList.add('hide'); $('title').classList.add('hide'); $('hud').classList.remove('hide')
  if (G.race === 0 && human()) { $('hint').textContent = TEXT.hint; $('hint').classList.remove('gone'); G.hintT = 6 }
  window.kvCount?.('play')
}

// ---------- input ----------
addEventListener('pointerdown', (e) => {
  if (e.target.closest('button,.card')) return
  if (G.state === 'title') { newCup(); return }
  cheer(); G.steered = true
})
addEventListener('keydown', (e) => { if (e.repeat) return; if (G.state === 'title' && (e.key === 'Enter' || e.key === ' ')) newCup(); else if (e.key === ' ' || e.key === 'ArrowUp') cheer() })
function hop(m) { if (G.state !== 'race' || m.state !== 'run' || m.y > 0.05 || m.hopCd > 0) return; m.vy = 4.2 * Math.sqrt(m.hopP); m.hopCd = 1.2 / m.hopP; if (m === me) SND.hop() }
$('muteBtn').onclick = () => { muted = !muted; $('muteBtn').classList.toggle('off', muted) }
$('retryBtn').onclick = newCup
$('muteBtn').classList.toggle('off', muted)

// ---------- speech bubbles ----------
function say(m, kind, force = false) {
  if (!force && (G.t - m.saidT < 3.5 || marbles.filter((x) => x.bubT > 0).length >= 3)) return
  const v = MOCHI[m.i].v[lang][kind]
  m.bub = Array.isArray(v) ? v[(m.passes + m.falls + m.i) % v.length] : v; m.saidT = G.t; m.bubT = 1.8
}

// ---------- AI ----------
const hammerU = (h, t) => Math.sin(t * 1.6 * h.w + h.ph) * (at(C.W, h.s) / 2 - 1.1)
function aiSteer(m) {
  const ahead = m.s + 6 + m.vs * 0.25, w = at(C.W, ahead), k = at(C.K, m.s + 10)
  let target = Math.max(-1, Math.min(1, k * 25)) * (w / 2 - 0.9) * 0.7 + m.line * (w / 2 - 1) * 0.6
  for (const b of C.items.bump) if (b.s > m.s && b.s < m.s + 8 && Math.abs(target - b.u) < 1.2) target = b.u + (target >= b.u ? 1.35 : -1.35)
  for (const h of C.items.hammer) if (h.s > m.s && h.s < m.s + 9) { const c = hammerU(h, G.t + (h.s - m.s) / Math.max(4, m.vs)); if (Math.abs(target - c) < 1.6) target = c + (target >= c ? 1.8 : -1.8) }
  for (const bo of C.items.boost) if (bo.s > m.s + 2 && bo.s < m.s + 12 && !m.boosted.has(bo)) { target = bo.u; break }
  if (!at(C.RAIL, ahead)) target *= 0.35
  for (const gp of C.items.gap) if (gp.s0 > m.s && gp.s0 < m.s + 25) target *= 0.3
  target = Math.max(-(w / 2 - 0.7), Math.min(w / 2 - 0.7, target + Math.sin(G.t * 0.9 + m.i * 2.1) * (1 - m.skill) * 1.6))
  m.steer = Math.max(-1, Math.min(1, ((target - m.u) * 1.1 - m.vu * 0.32) * (0.55 + m.skill * 0.5)))
  for (const b of C.items.bump) if (b.s > m.s && b.s < m.s + 2.2 && Math.abs(b.u - m.u) < 0.8 && ((m.i * 7 + Math.floor(G.t)) % 10) / 10 < m.skill - 0.3) hop(m)
}

// ---------- physics ----------
const GRAV = 9.8, RAD = 0.5
function fall(m) { if (m.state === 'fall') return; m.state = 'fall'; m.fallT = 0; m.vy = Math.min(m.vy, 0); m.vu = Math.sign(m.u || 1) * 3; m.falls++; say(m, 'fall', m === me || m.i === G.camFocus); if (m === me || m.i === G.camFocus) SND.fall() }
const ranking = () => [...marbles].sort((a, b) => (a.fin && b.fin ? a.fin - b.fin : a.fin ? -1 : b.fin ? 1 : b.s - a.s))
function step(dt) {
  G.t += dt
  if (G.state === 'count') {
    if (Math.ceil(G.t) !== Math.ceil(G.t - dt) && Math.ceil(G.t) <= 0) { $('count').textContent = String(1 - Math.ceil(G.t)); SND.count() }
    if (G.t >= 0) { G.state = 'race'; G.t = 0; $('count').textContent = ''; banner(TEXT.go, 0.8); SND.go() }
    return
  }
  if (G.state !== 'race' && G.state !== 'after') return
  const ice = C.th.grip < 1
  if (G.bot && G.state === 'race') cheer()
  for (const m of marbles) {
    if (m.hopCd > 0) m.hopCd -= dt
    if (m.ghost > 0) m.ghost -= dt
    if (m.state === 'fall') {
      m.fallT += dt; m.vy -= GRAV * dt; m.y += m.vy * dt; m.u += m.vu * dt; m.s += m.vs * dt * 0.5
      if (m.fallT > 1.4) { // back on the course a bit behind, slow, see-through for a moment
        let back = m.s - 12; for (const gp of C.items.gap) if (back > gp.s0 - 8 && back < gp.s1 + 2) back = gp.s0 - 30
        Object.assign(m, { s: Math.max(1, back), u: 0, y: 0, vy: 0, vu: 0, vs: 5, state: 'run', ghost: 1.2, fallT: 0 })
      }
      continue
    }
    if (m.fin && m.s > C.L - 3) { m.vs *= 0.9; continue }
    aiSteer(m)
    if (m.cheerCd > 0) m.cheerCd -= dt
    const slope = -at(C.T, m.s).y
    let acc = GRAV * slope * 0.85 - 0.005 * m.vs * m.vs - 0.15
    if (m.dash && G.t < m.dash) acc += 3.5
    if (m.cheerT > 0) { m.cheerT -= dt; acc += 3.2 }
    if (m.fin) acc = -4
    for (const o of marbles) if (o !== m && o.state === 'run') { const ds = o.s - m.s; if (ds > 0.6 && ds < 3.5 && Math.abs(o.u - m.u) < 0.75) { acc += 0.9 * m.draftK; break } }
    m.vs = Math.max(0, m.vs + acc * dt)
    // turns push outward (more on ice), steering pushes back (less on ice)
    const k = at(C.K, m.s)
    m.vu += (-k * m.vs * m.vs * 0.55 * m.grip * (ice ? 1.4 : 1) + m.steer * 20 * (ice ? 0.65 : 1)) * dt
    m.vu *= Math.exp(-(ice ? 0.9 : 2.6) * dt)
    m.vu = Math.max(-7, Math.min(7, m.vu))
    const sPrev = m.s
    m.s += m.vs * dt; m.u += m.vu * dt
    for (const gp of C.items.gap) if (m.s >= gp.s0 - 0.6 && sPrev < gp.s0 - 0.6 && m.y < 0.05) m.vy = Math.max(m.vy, 0.3 * m.vs)
    if (m.y > 0 || m.vy > 0) {
      m.vy -= GRAV * dt; m.y += m.vy * dt
      if (m.y <= 0) { if (at(C.GAP, m.s)) { fall(m); continue } m.y = 0; if (m.vy < -3) m.squash = 0.25; m.vy = 0 }
    } else if (at(C.GAP, m.s)) { fall(m); continue }
    // edges: rails bounce, open edges drop you
    const hw = at(C.W, m.s) / 2
    if (Math.abs(m.u) > hw - RAD) {
      if (at(C.RAIL, m.s) && m.y < 0.5) { m.u = Math.sign(m.u) * (hw - RAD); if (Math.abs(m.vu) > 2.5) { if (m === me || m.i === G.camFocus) SND.bonk(); m.vs *= 0.97 } m.vu = -m.vu * 0.4 }
      else if (Math.abs(m.u) > hw + 0.15) { fall(m); continue }
    }
    for (const b of C.items.bump) {
      const ds = m.s - b.s, du = m.u - b.u, d = Math.hypot(ds, du), min = b.r + RAD
      if (d < min && d > 1e-4 && m.y < 0.7) {
        const nx = ds / d, ny = du / d, vn = m.vs * nx + m.vu * ny
        if (vn < 0) { m.vs -= 1.7 * vn * nx; m.vu -= 1.7 * vn * ny; m.vs = Math.max(2, m.vs * 0.8); m.vu += ny * 3 }
        m.s = b.s + nx * min; m.u = b.u + ny * min; m.squash = 0.2; if (m === me || m.i === G.camFocus) SND.boing(); say(m, 'bump')
      }
    }
    for (const h of C.items.hammer) {
      const c = hammerU(h, G.t)
      if (Math.abs(m.s - h.s) < 0.45 + RAD && Math.abs(m.u - c) < 1.1 + RAD && m.y < 1.2) { m.vu = (Math.sign(m.u - c) || 1) * (8 / m.mass); m.vs *= 0.55; m.s = h.s - 0.46 - RAD; m.squash = 0.3; if (m === me || m.i === G.camFocus) SND.bonk(); say(m, 'bump') }
    }
    for (const bo of C.items.boost) if (!m.boosted.has(bo) && m.s > bo.s && m.s < bo.s + 2.4 && Math.abs(m.u - bo.u) < 1.15 && m.y < 0.3) { m.boosted.add(bo); m.vs = Math.min(24, m.vs + 6 * m.boostK); if (m === me || m.i === G.camFocus) SND.boost() }
    if (!m.fin && m.s >= C.FIN) { m.fin = G.t; m.place = marbles.filter((x) => x.fin).length; if (m.place === 1) { G.firstFin = G.t; say(m, 'win', true); SND.win() } }
  }
  // mochi bump each other (circles in s / u, the heavier one pushes harder)
  for (let a = 0; a < 8; a++) for (let b = a + 1; b < 8; b++) {
    const A = marbles[a], B = marbles[b]
    if (A.state !== 'run' || B.state !== 'run' || A.ghost > 0 || B.ghost > 0 || Math.abs(A.y - B.y) > 0.8) continue
    const ds = B.s - A.s, du = B.u - A.u, d = Math.hypot(ds, du)
    if (d < RAD * 2 && d > 1e-4) {
      const nx = ds / d, ny = du / d, over = RAD * 2 - d, wa = B.mass / (A.mass + B.mass), wb = 1 - wa
      A.s -= nx * over * wa; A.u -= ny * over * wa; B.s += nx * over * wb; B.u += ny * over * wb
      const rel = (B.vs - A.vs) * nx + (B.vu - A.vu) * ny
      if (rel < 0) { const j = (-1.5 * rel) / (1 / A.mass + 1 / B.mass); A.vs -= (j * nx) / A.mass; A.vu -= (j * ny) / A.mass + ny * 0.6; B.vs += (j * nx) / B.mass; B.vu += (j * ny) / B.mass + ny * 0.6; if (-rel > 2) { say(A, 'bump'); say(B, 'bump') } }
    }
  }
  // order, passes, slow motion near the line
  const order = ranking()
  order.forEach((m, k) => { if (G.state === 'race' && k < m.prevRank && m.prevRank < 9 && m.s > 20 && !m.fin) { m.passes++; if (k < 4 || m === me) say(m, 'pass') } m.prevRank = k })
  const lead = order[0], second = order[1]
  if (!G.firstFin && lead.s > C.FIN - 7 && second.s > lead.s - 1.6 && !G.closeShown) { G.closeShown = true; G.slow = 0.35; G.slowT = 1.6; banner(TEXT.close, 1.2) }
  if (G.firstFin && second.fin && second.fin - G.firstFin < 0.12 && !G.photo) { G.photo = true; banner(TEXT.photo, 1.6) }
  if (G.state === 'race' && (marbles.every((m) => m.fin) || (G.firstFin && G.t - G.firstFin > 14) || (human() && me.fin && G.t - me.fin > 2.2) || G.t > 150)) endRace()
}

let bannerTimer = 0
function banner(text, sec) { const b = $('banner'); b.textContent = text; b.classList.add('show'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('show'), sec * 1000) }

// ---------- end of a race: points, board, a card ----------
const POINTS = [10, 8, 6, 5, 4, 3, 2, 1]
function endRace() {
  G.state = 'after'
  ranking().forEach((m, k) => { m.place = k + 1; m.got = POINTS[k]; m.pts += POINTS[k] })
  setTimeout(showBoard, WATCH ? 2500 : 1400)
}
function showBoard() {
  const last = G.race === 2
  const byTotal = [...marbles].sort((a, b) => b.pts - a.pts || a.place - b.place)
  const mine = (m) => m === me && !WATCH
  $('boardTitle').textContent = last ? TEXT.final : TEXT.after(G.race + 1)
  $('boardRows').innerHTML = byTotal.map((m, k) => `<li class="${mine(m) ? 'me' : ''}"><b>${k + 1}</b><i style="background:${hex(m.i)}"></i><span>${mine(m) ? TEXT.you + ' · ' : ''}${nameOf(m.i)}</span><em>+${m.got}</em><b>${m.pts}${TEXT.pts}</b></li>`).join('')
  const cards = $('cards'), btn = $('boardBtn'); cards.innerHTML = ''; G.pick = null; G.pool = []
  if (last) {
    const myRank = byTotal.indexOf(me) + 1
    $('boardSub').textContent = WATCH ? `${nameOf(byTotal[0].i)} ${TEXT.win}` : myRank === 1 ? TEXT.win : TEXT.place(myRank)
    btn.textContent = TEXT.again; btn.disabled = false; btn.onclick = newCup
  } else {
    $('boardSub').textContent = WATCH ? '' : TEXT.pick
    btn.textContent = TEXT.next; btn.disabled = !WATCH
    if (!WATCH) {
      const R = rng(seedN * 7 + G.race * 101)
      G.pool = CARDS.filter((c) => !G.picked.includes(c.id)).map((c) => [R(), c]).sort((a, b) => a[0] - b[0]).slice(0, 3).map((x) => x[1])
      for (const c of G.pool) { const b = document.createElement('button'); b.className = 'card'; b.innerHTML = `<div class="ic">${c.ic}</div><div class="nm">${c[lang][0]}</div><div class="ds">${c[lang][1]}</div>`; b.onclick = () => { G.pick = c.id; for (const x of cards.children) x.classList.toggle('on', x === b); btn.disabled = false }; cards.appendChild(b) }
    }
    btn.onclick = () => { if (G.pick) G.picked.push(G.pick); G.race++; startRace() }
  }
  $('board').classList.remove('hide')
  G.state = 'board'
}

// ---------- camera + drawing ----------
const camPos = new THREE.Vector3(0, 6, 10), camLook = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3()
function focusMarble(dt) {
  if (human()) return me
  // watch: the leader, cut to a fight near the front or a fall in the top four for a moment
  G.focusT -= dt
  if (G.focusT <= 0) {
    const order = ranking()
    let pick = order[0]; G.focusT = 3
    const fallen = order.slice(0, 4).find((m) => m.state === 'fall')
    if (fallen) { pick = fallen; G.focusT = 2.2 } else for (let k = 1; k < 4; k++) if (Math.abs(order[k].s - order[k - 1].s) < 1.2 && !order[k].fin) { pick = order[k]; break }
    G.camFocus = pick.i
  }
  return marbles[G.camFocus]
}
function draw(dt) {
  for (const m of marbles) {
    world(m.s, m.u, RAD * 0.94 + m.y, m.g.position)
    tmp.copy(m.g.position).add(at(C.T, m.s)); m.g.lookAt(tmp)
    m.roll.rotation.x += (m.vs * dt) / RAD
    if (m.squash > 0) m.squash -= dt
    const sq = Math.max(0, m.squash) * 1.2; m.g.scale.set(1 + sq, 1 - sq, 1 + sq)
    m.g.visible = !(m.ghost > 0 && Math.floor(m.ghost * 10) % 2)
  }
  for (const h of C.items.hammer) { world(h.s, hammerU(h, G.t), 0, h.g.position); tmp.copy(h.g.position).add(at(C.T, h.s)); h.g.lookAt(tmp) }
  // camera: behind and above the followed mochi, looking down the course
  const f = focusMarble(dt), tg = at(C.T, f.s), portrait = innerHeight > innerWidth
  const back = portrait ? 8.5 : 7, up = portrait ? 5.2 : 4.2, fy = f.state === 'fall' ? Math.max(f.y, -6) : 0
  world(f.s, f.u * 0.6, fy * 0.5, tmp).addScaledVector(tg, -back); tmp.y += up
  world(f.s + 8, f.u * 0.4, fy * 0.3, tmp2)
  const k = 1 - Math.exp(-dt * 5); camPos.lerp(tmp, k); camLook.lerp(tmp2, k)
  if (G.state === 'title') { const a = performance.now() / 4000; camPos.set(Math.sin(a) * 9, 5, 9 + Math.cos(a) * 3); camLook.set(0, -1, -10) }
  camera.position.copy(camPos); camera.lookAt(camLook)
  sun.position.copy(f.g.position).add(tmp.set(-8, 20, 10)); sun.target.position.copy(f.g.position)
  // name tags / bubbles, rank, the progress line
  // in a bunch the tags would pile up: place them by priority (mine, bubbles, nearest) and skip one that would overlap
  const w = innerWidth, hgt = innerHeight, placed = [], cand = []
  for (const m of marbles) {
    if (m.bubT > 0) m.bubT -= dt
    tmp.copy(m.g.position); tmp.y += 0.9
    const dist = tmp.distanceTo(camera.position); tmp.project(camera)
    const ok = G.state !== 'title' && tmp.z < 1 && Math.abs(tmp.x) < 1.1 && Math.abs(tmp.y) < 1.1 && dist < 40
    const text = m.bubT > 0 ? m.bub : m.label
    if (text !== m.shown) { m.shown = text; m.tag.textContent = text; m.tag.classList.toggle('bub', m.bubT > 0) }
    m.dot.style.top = 100 - Math.min(1, m.s / C.FIN) * 100 + '%'
    if (ok) cand.push({ m, x: ((tmp.x + 1) / 2) * w, y: ((1 - tmp.y) / 2) * hgt, p: (m === me && human() ? 0 : m.bubT > 0 ? 100 : 200) + dist, wd: text.length * (m.bubT > 0 ? 15 : 12) + 18, ht: m.bubT > 0 ? 30 : 20 })
    else m.tag.style.display = 'none'
  }
  cand.sort((a, b) => a.p - b.p)
  for (const c of cand) {
    const hit = placed.some((o) => Math.abs(o.x - c.x) * 2 < o.wd + c.wd && Math.abs(o.y - c.y) * 2 < o.ht + c.ht)
    c.m.tag.style.display = hit ? 'none' : ''
    if (!hit) { placed.push(c); c.m.tag.style.left = c.x + 'px'; c.m.tag.style.top = c.y + 'px' }
  }
  $('rank').textContent = ranking().indexOf(human() ? me : marbles[G.camFocus]) + 1
  $('timer').textContent = Math.max(0, G.t).toFixed(1)
  $('cheerBtn').classList.toggle('cd', me.cheerCd > 0); $('cheerBtn').classList.toggle('hot', me.cheerT > 0)
  if (G.hintT > 0) { G.hintT -= dt; if (G.hintT <= 0 || G.steered) $('hint').classList.add('gone') }
}

function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = h > w ? 62 : 52; camera.updateProjectionMatrix() }
addEventListener('resize', resize); resize()

// ---------- title ----------
$('goalText').textContent = TEXT.goal
$('steps').innerHTML = TEXT.steps.map((s) => `<li>${s}</li>`).join('')
$('tapText').textContent = TEXT.tap
buildCourse(0); placeGrid()
if (WATCH) { $('rankBox').style.display = 'none'; $('cheerBtn').style.display = 'none'; newCup() }

let lastT = performance.now(), fpsN = 0, fpsT = 0, fps = 0
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now
  fpsN++; fpsT += dt; if (fpsT >= 1) { fps = fpsN; fpsN = 0; fpsT = 0 }
  if (G.slowT > 0) { G.slowT -= dt; if (G.slowT <= 0) G.slow = 1 }
  const sim = dt * G.speed * G.slow, n = Math.ceil(sim / 0.02)
  for (let i = 0; i < n; i++) step(sim / n)
  draw(dt * G.slow)
  renderer.render(scene, camera)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)

// test / recording hooks
window.__r = {
  start: newCup,
  pick(i) { setMine(marbles[i]); $('cards').classList.remove('pick'); startRace() },
  bot() { G.bot = true },
  speed(v) { G.speed = v },
  next(card) { if (G.state !== 'board') return false; G.pick = card || G.pool[0]?.id || null; $('boardBtn').disabled = false; $('boardBtn').click(); return true },
  info() { const o = ranking(); return { state: G.state, race: G.race, t: +G.t.toFixed(1), rank: o.indexOf(me) + 1, meS: +me.s.toFixed(1), lead: nameOf(o[0].i), leadS: +o[0].s.toFixed(1), fin: C.FIN, falls: marbles.reduce((a, m) => a + m.falls, 0), passes: marbles.reduce((a, m) => a + m.passes, 0), pts: marbles.map((m) => m.pts), fps } },
}
