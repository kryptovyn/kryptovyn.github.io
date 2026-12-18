// Mochi Baseball: the ballpark. Field picture painted once on a canvas, chalk and bases as meshes, a wall all the way round,
// stands with a crowd that jumps, a scoreboard that shows the real line score, light towers, and four kinds of weather.
import { THREE, basic, lam, toon, tp, BOX, CYL, BALL_S } from './kid.js?v=8e58e40'
import { K, BASES, fenceR } from './sim.js?v=8e58e40'

const THEMES = {
  day: { sky: ['#2f8ff0', '#9fdcff', '#e6f7ff'], hemi: [0xffffff, 0x8fbf7a, 1.55], sun: [0xfff4dc, 1.7], fog: [0xcfeeff, 120, 420], grass: 0xffffff, crowd: 1, glow: 0 },
  sunset: { sky: ['#4a5fd0', '#ff9a6a', '#ffe0a8'], hemi: [0xffd9c0, 0x9a8a6a, 1.35], sun: [0xffb070, 1.8], fog: [0xffc9a0, 110, 400], grass: 0xfff0d8, crowd: 0.95, glow: 0.4 },
  night: { sky: ['#070b24', '#1b2560', '#3a3f8a'], hemi: [0xbfd0ff, 0x4a6a5a, 1.15], sun: [0xffffff, 1.55], fog: [0x1b2560, 120, 420], grass: 0xdfeaff, crowd: 0.8, glow: 1 },
  rain: { sky: ['#5d6f84', '#93a4b5', '#b9c5d0'], hemi: [0xdde6f0, 0x6f8a78, 1.3], sun: [0xe6eef8, 1.0], fog: [0xa3b2c2, 70, 260], grass: 0xd6e6dc, crowd: 0.85, glow: 0.5 },
}
const hex = (c) => '#' + c.toString(16).padStart(6, '0')
const pol = (ang, r) => [Math.sin(ang) * r, -Math.cos(ang) * r]

function fieldTexture() {
  const S = 1024, W = 110, cv = document.createElement('canvas'); cv.width = cv.height = S
  const g = cv.getContext('2d'), X = (x) => (x + 55) / W * S, Z = (z) => (z + 80) / W * S, M = S / W
  g.fillStyle = '#3d8f44'; g.fillRect(0, 0, S, S)
  const fence = () => { g.beginPath(); for (let i = 0; i <= 180; i++) { const a = -Math.PI + i / 180 * Math.PI * 2, [x, z] = pol(a, fenceR(a)); if (i) g.lineTo(X(x), Z(z)); else g.moveTo(X(x), Z(z)) } g.closePath() }
  g.save(); fence(); g.clip()
  for (let r = 48, i = 0; r > 0; r -= 3.4, i++) { g.fillStyle = i % 2 ? '#5fc253' : '#55b64b'; g.beginPath(); g.arc(X(0), Z(0), r * M, 0, 7); g.fill() }
  fence(); g.lineWidth = 5.4 * M; g.strokeStyle = '#c98f5e'; g.stroke()
  // infield dirt inside the fair wedge, then the grass diamond, then the dirt around the bags and the mound
  g.save(); g.beginPath(); g.moveTo(X(0), Z(3.4)); g.lineTo(X(-42), Z(-38.6)); g.lineTo(X(42), Z(-38.6)); g.closePath(); g.clip()
  g.fillStyle = '#d9a26a'; g.beginPath(); g.arc(X(0), Z(-9.2), 16.6 * M, 0, 7); g.fill(); g.restore()
  const cz = -BASES[1][0]
  g.fillStyle = '#62c656'; g.beginPath(); BASES.slice(0, 4).forEach(([x, z], i) => { const px = X(x * 0.8), pz = Z(cz + (z - cz) * 0.8); if (i) g.lineTo(px, pz); else g.moveTo(px, pz) }); g.closePath(); g.fill()
  g.fillStyle = '#d9a26a'
  for (const [x, z, r] of [[0, 0, 2.9], [0, -9.2, 1.7], [BASES[1][0], BASES[1][1], 1.5], [BASES[2][0], BASES[2][1], 1.5], [BASES[3][0], BASES[3][1], 1.5]]) { g.beginPath(); g.arc(X(x), Z(z), r * M, 0, 7); g.fill() }
  g.strokeStyle = '#d9a26a'; g.lineWidth = 1.5 * M; g.beginPath(); g.moveTo(X(BASES[3][0]), Z(BASES[3][1])); g.lineTo(X(0), Z(0)); g.lineTo(X(BASES[1][0]), Z(BASES[1][1])); g.stroke()
  // a little grain so the dirt and grass are not flat
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,40,0,.06)'; g.fillRect(Math.random() * S, Math.random() * S, 2, 2) }
  g.restore()
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
// a strip that follows the wall line: from (fence + r0, y0) to (fence + r1, y1) for every direction
function ring(r0, y0, r1, y1, n = 144, uRep = 1) {
  const pos = [], uv = [], idx = []
  for (let i = 0; i <= n; i++) {
    const a = -Math.PI + i / n * Math.PI * 2, R = fenceR(a), [x0, z0] = pol(a, R + r0), [x1, z1] = pol(a, R + r1)
    pos.push(x0, y0, z0, x1, y1, z1); uv.push(i / n * uRep, 1, i / n * uRep, 0)
    if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g
}
function wallTexture(colA, colB) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const g = cv.getContext('2d')
  const words = ['MOCHI', 'GO! GO!', 'HOME RUN', 'PLAY BALL', 'MOCHI', 'BIG FLY', 'YUM!', 'STRIKE']
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? colA : colB; g.fillRect(i * 128, 0, 128, 64); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(i * 128, 0, 3, 64)
    g.fillStyle = i % 2 ? '#ffffff' : '#ffe27a'; g.font = '900 26px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words[i], i * 128 + 65, 36)
  }
  g.fillStyle = '#ffd84a'; g.fillRect(0, 0, 1024, 7)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t
}
function seatTexture() {
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 64; const g = cv.getContext('2d')
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#5d6f9c' : '#7385b3'; g.fillRect(0, i * 8, 8, 8) }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t
}

export function buildStadium(scene) {
  const st = { cheer: 0, t: 0, theme: 'day' }
  const skyCv = document.createElement('canvas'); skyCv.width = 4; skyCv.height = 256
  const skyTex = new THREE.CanvasTexture(skyCv); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex
  const hemi = new THREE.HemisphereLight(0xffffff, 0x88aa66, 1.5), sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.position.set(-30, 70, 40); scene.add(hemi, sun)
  scene.fog = new THREE.Fog(0xcfeeff, 120, 420)
  const groundMat = lam(0xffffff, { map: fieldTexture() })
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(110, 110).rotateX(-Math.PI / 2), groundMat); ground.position.set(0, 0, -25); scene.add(ground)
  const far = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), lam(0x3d8f44)); far.position.y = -0.2; scene.add(far)
  // chalk: foul lines, batter's boxes; bags; plate; rubber
  const chalk = basic(0xffffff), fixed = new THREE.Group(); scene.add(fixed)
  for (const s of [-1, 1]) { const l = new THREE.Mesh(BOX, chalk); l.scale.set(0.13, 0.02, 33.2); l.position.set(s * 12.1, 0.012, -12.1); l.rotation.y = -s * Math.PI / 4; fixed.add(l) }
  for (const s of [-1, 1]) for (const [x, z, w, d] of [[0.36, 0, 0.05, 1.5], [1.2, 0, 0.05, 1.5], [0.78, -0.75, 0.89, 0.05], [0.78, 0.75, 0.89, 0.05]]) { const l = new THREE.Mesh(BOX, chalk); l.scale.set(w, 0.02, d); l.position.set(x * s, 0.012, z + 0.05); fixed.add(l) }
  const bagM = toon(0xffffff)
  for (let i = 1; i < 4; i++) { const b = tp(BOX, bagM, BASES[i][0], 0.05, BASES[i][1], 0.5, 0.1, 0.5, 1, 0.25, 0.05, 0.25); b.rotation.y = Math.PI / 4; fixed.add(b) }
  fixed.add(tp(CYL, bagM, 0, 0.02, 0, 0.3, 0.04, 0.3, 1, 0.3, 0.04, 0.3)); fixed.add(tp(BOX, bagM, 0, 0.03, -9.2, 0.7, 0.06, 0.16, 1, 0.35, 0.03, 0.08))
  const poleM = toon(0xffd84a)
  for (const s of [-1, 1]) { const [x, z] = pol(s * Math.PI / 4, 34); fixed.add(tp(CYL, poleM, x, 5, z, 0.14, 10, 0.14, 1, 0.14, 5, 0.14)) }
  // wall, stands, back rim
  const wallMat = lam(0xffffff, { map: wallTexture('#1f6a4a', '#2456a6'), side: THREE.DoubleSide })
  scene.add(new THREE.Mesh(ring(0, K.WALL_H, 0, 0, 144, 6), wallMat))
  scene.add(new THREE.Mesh(ring(0, K.WALL_H, 0.7, K.WALL_H + 0.25, 144), lam(0x8b93a8, { side: THREE.DoubleSide })))
  scene.add(new THREE.Mesh(ring(0.7, K.WALL_H + 0.25, 13.5, 11, 144), lam(0xffffff, { map: seatTexture(), side: THREE.DoubleSide })))
  scene.add(new THREE.Mesh(ring(13.5, 11, 13.5, 14.5, 144), lam(0x39425a, { side: THREE.DoubleSide })))
  scene.add(new THREE.Mesh(ring(13.5, 14.5, 15.5, 14.5, 144), lam(0x4a5470, { side: THREE.DoubleSide })))
  // crowd: bodies + heads, seven rows all the way round
  const fans = [], ICO = new THREE.SphereGeometry(1, 9, 7)
  for (let row = 0; row < 7; row++) {
    const rr = 1.6 + row * 1.75, y = K.WALL_H + 0.25 + (rr - 0.7) / 12.8 * 8.75 + 0.3
    let a = -Math.PI
    while (a < Math.PI) { const R = fenceR(a) + rr; a += (0.92 + Math.random() * 0.3) / R; if (Math.random() < 0.12) continue; const [x, z] = pol(a, R); fans.push({ x, y, z, ph: Math.random() * 6.28 }) }
  }
  const N = fans.length, bodies = new THREE.InstancedMesh(ICO, lam(0xffffff), N), heads = new THREE.InstancedMesh(ICO, lam(0xffffff), N), d = new THREE.Object3D(), col = new THREE.Color()
  const SK = [0xffdcc6, 0xf7cba8, 0xdda878, 0xa9744f]
  fans.forEach((f, i) => {
    d.position.set(f.x, f.y, f.z); d.rotation.set(0, Math.random() * 6, 0); d.scale.set(0.34, 0.4, 0.3); d.updateMatrix(); bodies.setMatrixAt(i, d.matrix); bodies.setColorAt(i, col.set(0xffffff))
    d.position.y += 0.55; d.scale.setScalar(0.25); d.updateMatrix(); heads.setMatrixAt(i, d.matrix); heads.setColorAt(i, col.set(SK[i % 4]))
  })
  bodies.frustumCulled = heads.frustumCulled = false; scene.add(bodies, heads); st.fans = N
  // scoreboard beyond centre field
  const sbCv = document.createElement('canvas'); sbCv.width = 512; sbCv.height = 224
  const sbTex = new THREE.CanvasTexture(sbCv); sbTex.colorSpace = THREE.SRGBColorSpace
  const sb = new THREE.Group(); sb.position.set(0, 17.4, -(fenceR(0) + 15)); scene.add(sb); st.sb = sb
  sb.add(tp(BOX, lam(0x2a3350), 0, 0, 0, 21, 9.6, 1.2, 0)); const face = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 8.4), basic(0xffffff, { map: sbTex, fog: false })); face.position.z = 0.62; sb.add(face)
  for (const s of [-1, 1]) sb.add(tp(BOX, lam(0x39425a), 8 * s, -7.5, -0.2, 0.9, 6, 0.9, 0))
  // light towers: bright panels, a soft halo at night
  const lampMat = basic(0xfffbe0, { fog: false }), lamps = []
  for (const a of [-1.15, -0.42, 0.42, 1.15]) {
    const [x, z] = pol(a, fenceR(a) + 16.5), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -a
    g.add(tp(CYL, lam(0x59627a), 0, 12, 0, 0.35, 24, 0.35, 0)); const p = new THREE.Mesh(BOX, lampMat); p.scale.set(6, 3, 0.5); p.position.set(0, 24.5, 0.3); p.rotation.x = 0.35; g.add(p)
    const hal = new THREE.Mesh(BALL_S, basic(0xfff6c0, { transparent: true, opacity: 0.22, depthWrite: false, fog: false })); hal.scale.set(7, 5, 2); hal.position.set(0, 24.5, 1); g.add(hal); lamps.push(hal); scene.add(g)
  }
  // clouds, stars, rain
  const clouds = new THREE.Group(); scene.add(clouds)
  { const m = basic(0xffffff, { fog: false }); for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(ICO, m); p.scale.set(8 + Math.random() * 7, 3.5 + Math.random() * 2, 6); p.position.set(k * 9 - 9, Math.random() * 2, Math.random() * 3); g.add(p) } g.position.set(-220 + Math.random() * 440, 55 + Math.random() * 50, -140 - Math.random() * 160); clouds.add(g) } }
  const stars = new THREE.InstancedMesh(ICO, basic(0xffffff, { fog: false }), 140)
  for (let i = 0; i < 140; i++) { const a = Math.random() * 6.28, e = 0.15 + Math.random() * 1.1, r = 380; d.position.set(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); d.rotation.set(0, 0, 0); d.scale.setScalar(0.5 + Math.random() * 0.9); d.updateMatrix(); stars.setMatrixAt(i, d.matrix) }
  stars.frustumCulled = false; scene.add(stars)
  const RN = 520, rain = new THREE.InstancedMesh(BOX, basic(0xdbeaff, { transparent: true, opacity: 0.5, depthWrite: false, fog: false }), RN), drops = []
  // 12-18 never right in front of the lens (a drop there is a big white bar): at least 3.5 m from the camera across the ground
  const dropAt = (p) => { do { p[0] = Math.random() * 30 - 15; p[2] = Math.random() * 30 - 15 } while (Math.hypot(p[0], p[2] - 6) < 3.5); return p }
  for (let i = 0; i < RN; i++) drops.push(dropAt([0, Math.random() * 14, 0]))
  rain.frustumCulled = false; rain.count = 260; scene.add(rain)

  st.setTheme = (name, rival) => {
    const T = THEMES[name] || THEMES.day; st.theme = name; st.rainLv = 0; rain.count = 260
    paintSky(T, 1)
    hemi.color.set(T.hemi[0]); hemi.groundColor.set(T.hemi[1]); hemi.intensity = T.hemi[2]; sun.color.set(T.sun[0]); sun.intensity = T.sun[1]
    scene.fog.color.set(T.fog[0]); scene.fog.near = T.fog[1]; scene.fog.far = T.fog[2]
    groundMat.color.set(T.grass); clouds.visible = name === 'day' || name === 'sunset'; stars.visible = name === 'night'; rain.visible = name === 'rain'
    lamps.forEach((l) => { l.material.opacity = 0.08 + T.glow * 0.3 })
    // the crowd wears both teams' colours; the wall takes the rival's
    const pal = [0xff6b7d, 0xffffff, 0xffd84a, 0x6bc5ff, 0xff9a4a, 0x9be07a, rival ? rival.cap : 0x58c45a, rival ? rival.trim : 0x2f8f3c, 0xff6b7d]
    for (let i = 0; i < N; i++) bodies.setColorAt(i, col.set(pal[Math.floor(Math.random() * pal.length)]).multiplyScalar(T.crowd))
    bodies.instanceColor.needsUpdate = true; heads.instanceColor.needsUpdate = true
    if (rival) { wallMat.map.dispose(); wallMat.map = wallTexture(hex(rival.trim), '#2a3350'); wallMat.needsUpdate = true }
  }
  const paintSky = (T, k) => { const g = skyCv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256), c = (s) => '#' + new THREE.Color(s).multiplyScalar(k).getHexString(); gr.addColorStop(0, c(T.sky[0])); gr.addColorStop(0.5, c(T.sky[1])); gr.addColorStop(0.62, c(T.sky[2])); gr.addColorStop(1, c(T.sky[2])); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); skyTex.needsUpdate = true }
  // 12-18 a rain game (game.js RAIN) over the theme of the day: 1 = rain, 2 = heavy rain (twice the drops, darker still). setTheme clears it.
  const RAIN_LV = [null, { k: 0.72, light: 0.78, drops: 300, fog: 0.75 }, { k: 0.5, light: 0.6, drops: RN, fog: 0.55 }]
  st.setRain = (lv) => {
    const T = THEMES[st.theme] || THEMES.day, R = RAIN_LV[lv]; st.rainLv = lv
    if (!R) return st.setTheme(st.theme)
    paintSky(T, R.k); hemi.intensity = T.hemi[2] * R.light; sun.intensity = T.sun[1] * R.light
    scene.fog.color.set(T.fog[0]).multiplyScalar(R.k); scene.fog.near = T.fog[1] * R.fog; scene.fog.far = T.fog[2] * R.fog
    clouds.visible = false; rain.visible = true; rain.count = R.drops
  }
  // crowd bounce (cheer 0..1) and rain; cam = where the rain should fall
  st.update = (dt, cam) => {
    st.t += dt; st.cheer = Math.max(0, st.cheer - dt * 0.45)
    const c = st.cheer, B = bodies.instanceMatrix.array, H = heads.instanceMatrix.array
    if (c > 0.01 || st.moved) {
      for (let i = 0; i < N; i++) { const f = fans[i], j = c > 0.01 ? Math.abs(Math.sin(st.t * 9 + f.ph)) * 0.55 * c : 0; B[i * 16 + 13] = f.y + j; H[i * 16 + 13] = f.y + 0.55 + j * 1.15 }
      bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true; st.moved = c > 0.01
    }
    if (rain.visible) {
      for (let i = 0; i < rain.count; i++) { const p = drops[i]; p[1] -= dt * (st.rainLv > 1 ? 34 : 26); if (p[1] < 0) { p[1] = 14; dropAt(p) } d.position.set(cam.x + p[0], p[1], cam.z + p[2] - 6); d.rotation.set(0, 0, 0.12); d.scale.set(0.025, 0.9, 0.025); d.updateMatrix(); rain.setMatrixAt(i, d.matrix) }
      rain.instanceMatrix.needsUpdate = true
    }
    for (const g of clouds.children) { g.position.x += dt * 1.2; if (g.position.x > 240) g.position.x = -240 }
  }
  // the big board: both line scores
  st.board = (m, names, cols) => {
    const g = sbCv.getContext('2d'); g.fillStyle = '#10162b'; g.fillRect(0, 0, 512, 224)
    g.textBaseline = 'middle'; g.font = '900 30px Arial, sans-serif'
    const n = Math.max(3, m.line[0].length), cw = Math.min(56, 250 / n)
    g.fillStyle = '#8fa0c8'; g.textAlign = 'center'; for (let i = 0; i < n; i++) g.fillText(i + 1, 190 + cw * i + cw / 2, 34)
    g.fillStyle = '#ffd84a'; g.fillText('R', 475, 34)
    for (let s = 0; s < 2; s++) {
      const y = 96 + s * 72; g.fillStyle = cols[s]; g.fillRect(14, y - 28, 150, 56)
      g.fillStyle = '#fff'; g.font = '900 40px Arial, sans-serif'; g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 5; g.strokeText(names[s], 89, y + 2); g.fillText(names[s], 89, y + 2)
      g.font = '900 38px Arial, sans-serif'; g.fillStyle = '#eaf2ff'
      for (let i = 0; i < n; i++) { const v = m.line[s][i]; if (v !== undefined) g.fillText(v, 190 + cw * i + cw / 2, y + 2) }
      g.fillStyle = '#ffd84a'; g.font = '900 50px Arial, sans-serif'; g.fillText(m.score[s], 475, y + 2)
    }
    sbTex.needsUpdate = true
  }
  st.setTheme('day')
  return st
}
