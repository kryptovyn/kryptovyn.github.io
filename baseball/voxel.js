// Mochi Baseball: voxel kids, the other look (?chars=voxel). Same skeleton as kid.js (root > body > legs / torso > arms / head > cap / face)
// so every pose and mood in kid.js moves them unchanged. Each part is a little voxel model written as boxes and pixel rows,
// meshed once into one geometry per colour slot (hidden faces dropped, corner shading baked into vertex colours, edge darkening
// for a soft bevel) plus one outline shell. Geometry is shared by every kid; a team only brings materials.
import { THREE, toon, basic, OUT, DISC, SHADOW_MAT, numberTexture } from './kid.js?v=73abd29'

// ---------------------------------------------------------------- a voxel model: integer cells -> colour slot
class Vox {
  constructor() { this.c = new Map() }
  set(x, y, z, s) { const k = x + ',' + y + ',' + z; if (s) this.c.set(k, s); else this.c.delete(k); return this }
  has(x, y, z) { return this.c.has(x + ',' + y + ',' + z) }
  box(x0, y0, z0, x1, y1, z1, s) { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) this.set(x, y, z, s); return this }
  // pixel rows, top row first, on the plane z; legend maps a character to a slot ('.' = empty)
  rows(rows, legend, x0, yTop, z) { rows.forEach((r, j) => [...r].forEach((ch, i) => { if (legend[ch]) this.set(x0 + i, yTop - j, z, legend[ch]) })); return this }
  mirrorX(pivot) { for (const [k, s] of [...this.c]) { const [x, y, z] = k.split(',').map(Number); this.set(pivot - x, y, z, s) } return this }
}
const AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
const SHADE = [0.58, 0.72, 0.86, 1]
// -> { geos: { slot: BufferGeometry }, out: BufferGeometry | null }. V = voxel size [x, y, z], o = offset in voxels, line = outline width (m)
function meshVox(vox, V, o, line, ao = true) {
  const per = {}, outFaces = []
  const has = (x, y, z) => vox.has(x, y, z)
  for (const [key, slot] of vox.c) {
    const p = key.split(',').map(Number)
    for (let a = 0; a < 3; a++) for (const d of [1, -1]) {
      const n = [0, 0, 0]; n[a] = d
      if (has(p[0] + n[0], p[1] + n[1], p[2] + n[2])) continue
      const u = (a + 1) % 3, v = (a + 2) % 3, corners = d > 0 ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]
      const g = per[slot] || (per[slot] = { pos: [], col: [], nor: [], idx: [] }), base = g.pos.length / 3, aos = [], quad = []
      for (const [su, sv] of corners) {
        const q = [p[0], p[1], p[2]]; q[a] += d > 0 ? 1 : 0; q[u] += su; q[v] += sv
        let s = 1
        if (ao) {
          const du = su ? 1 : -1, dv = sv ? 1 : -1, c = [p[0] + n[0], p[1] + n[1], p[2] + n[2]]
          const at = (au, av) => { const r = [...c]; r[u] += au; r[v] += av; return has(r[0], r[1], r[2]) ? 1 : 0 }
          const s1 = at(du, 0), s2 = at(0, dv), cn = at(du, dv), lvl = s1 && s2 ? 0 : 3 - (s1 + s2 + cn)
          s = SHADE[lvl]; aos.push(lvl)
          // soft bevel: the face darkens a little toward an outer edge
          const side = (au, av) => { const r = [...p]; r[u] += au; r[v] += av; return has(r[0], r[1], r[2]) }
          if (!side(du, 0)) s *= 0.9
          if (!side(0, dv)) s *= 0.9
        }
        const w = [(q[0] + o[0]) * V[0], (q[1] + o[1]) * V[1], (q[2] + o[2]) * V[2]]
        g.pos.push(...w); g.nor.push(...n); g.col.push(s, s, s); quad.push(w)
      }
      // split the quad along the diagonal that keeps the corner shading smooth
      if (ao && aos[0] + aos[2] < aos[1] + aos[3]) g.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base)
      else g.idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
      if (line) outFaces.push({ quad, n })
    }
  }
  const geos = {}
  for (const s in per) {
    const g = per[s], geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3))
    if (ao) geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3))
    geo.setIndex(g.idx); geo.computeBoundingSphere(); geos[s] = geo
  }
  let out = null
  if (line && outFaces.length) {
    // outline shell: every corner moves out along each distinct face normal that meets there, so each face plane moves by `line`
    const ns = new Map(), K = (w) => w.map((x) => Math.round(x * 1e4)).join(',')
    for (const f of outFaces) for (const w of f.quad) { const k = K(w), b = ns.get(k) || 0; ns.set(k, b | (1 << (AXES.findIndex((ax, i) => f.n[i] !== 0) * 2 + (f.n[0] + f.n[1] + f.n[2] > 0 ? 0 : 1)))) }
    const pos = [], idx = []
    for (const f of outFaces) {
      const b0 = pos.length / 3
      for (const w of f.quad) {
        const m = ns.get(K(w)), off = [0, 0, 0]
        for (let i = 0; i < 6; i++) if (m & (1 << i)) off[i >> 1] += i & 1 ? -line : line
        pos.push(w[0] + off[0], w[1] + off[1], w[2] + off[2])
      }
      idx.push(b0, b0 + 1, b0 + 2, b0, b0 + 2, b0 + 3)
    }
    out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setIndex(idx); out.computeBoundingSphere()
  }
  return { geos, out }
}
// a part made once and shared: build() -> Vox
const PARTS = {}
function part(name, V, o, line, build, ao = true) { return PARTS[name] || (PARTS[name] = meshVox(build(new Vox()), typeof V === 'number' ? [V, V, V] : V, o, line, ao)) }
// put a part into the scene with the slot materials; returns the group, its meshes by slot in g.userData.slots
function inst(P, mats, x = 0, y = 0, z = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.userData.slots = {}
  for (const s in P.geos) { const m = new THREE.Mesh(P.geos[s], mats[s] || mats.def); g.add(m); g.userData.slots[s] = m }
  if (P.out) g.add(new THREE.Mesh(P.out, OUT))
  return g
}

// ---------------------------------------------------------------- materials
const vcache = {}
const vtoon = (c) => vcache[c] || (vcache[c] = (() => { const m = toon(c); m.vertexColors = true; return m })())
const SKINS = [0xffdcc6, 0xf7cba8, 0xdda878, 0xa9744f].map(vtoon), HAIRS = [0x7a4a2a, 0x2a2430, 0xf2c14e, 0xe0703a, 0x3b4a8c, 0xc98bd8].map(vtoon)
const DARK = basic(0x2a1e30), WHITE_B = basic(0xffffff), PINK = basic(0xff8f9a), TONGUE = basic(0xff7a8a)
const IRISES = [0x4a3478, 0x24508a, 0x2c6440, 0x6a3e22].map((c) => basic(c))
const WOOD = vtoon(0xe7b46a), WOOD_D = vtoon(0xc98f45), LEATHER = vtoon(0xa5612f), LEATHER_D = vtoon(0x7a4220), SHOE = vtoon(0x333a4d), WHITE_T = vtoon(0xffffff), GEAR = vtoon(0x39425a)
const GOLD = vtoon(0xffd447), LEAF = vtoon(0x7ddc5a)
function vmats(M) { return M.vox || (M.vox = { cap: vtoon(M.look.cap), jersey: vtoon(M.look.jersey), trim: vtoon(M.look.trim), pants: vtoon(M.look.pants) }) }

// ---------------------------------------------------------------- the parts (voxel 0.05 m unless said)
const V = 0.05, LN = 0.02
// leg: hangs from the hip (pivot), toes to +z
const LEGP = () => part('leg', V, [-0.5, 0, -0.5], LN, (v) => v.box(-1, -5, -1, 1, -1, 1, 'pants').box(-1, -6, -1, 1, -6, 1, 'trim').box(-1, -7, -1, 1, -7, 2, 'shoe').box(-1, -8, -1, 1, -8, 2, 'sole'))
// torso: belt, jersey, a V collar; the corners shaved so it is not a plain brick
const TORSOP = (pad) => part('torso' + pad, V, [0, 0, 0], LN, (v) => {
  v.box(-4, 0, -3, 3, 0, 2, 'pants').box(-4, 1, -3, 3, 1, 2, 'trim').box(-4, 2, -3, 3, 7, 2, 'jersey')
  for (const [x, z] of [[-4, -3], [3, -3], [-4, 2], [3, 2]]) v.box(x, 0, z, x, 7, z, null)
  v.set(-4, 7, -2, null).set(3, 7, -2, null).set(-4, 7, 1, null).set(3, 7, 1, null)
  v.box(-2, 7, 2, 1, 7, 2, 'trim').box(-1, 6, 2, 0, 6, 2, 'trim')
  if (pad) v.box(-3, 2, 3, 2, 6, 3, 'pad')
  return v
})
// arm from the shoulder along +z: sleeve, cuff, arm; the hand is its own part (hidden under a glove)
const ARMP = () => part('arm', V, [0, 0, 0], LN, (v) => v.box(-1, -1, 0, 0, 0, 1, 'jersey').box(-1, -1, 2, 0, 0, 2, 'trim').box(-1, -1, 3, 0, 0, 4, 'skin'))
const HANDP = () => part('hand', 0.06, [0, 0, 4], LN, (v) => v.box(-1, -1, 0, 0, 0, 1, 'skin'))
const GLOVEP = () => part('glove', 0.065, [-0.5, -0.5, -1], LN, (v) => v.box(-1, -1, 0, 1, 1, 1, 'leather').box(-1, 1, 1, 1, 1, 1, 'lace').set(0, 0, 1, 'lace').box(2, -1, 0, 2, 0, 0, 'leather'))
const BATP = () => [part('batKnob', 0.035, [-1, -1, -1], 0.012, (v) => v.box(-1, 0, -1, 0, 0, 0, 'wood_d')),
  part('batHandle', [0.025, 0.025, 0.025], [0, 0, 0], 0.012, (v) => v.box(-1, 0, -1, 0, 13, 0, 'wood')),
  part('batNeck', 0.035, [0, 9.4, 0], 0.012, (v) => v.box(-1, 0, -1, 0, 3, 0, 'wood')),
  part('batBarrel', 0.05, [0, 9, 0], 0.014, (v) => v.box(-1, 0, -1, 0, 6, 0, 'wood').box(-1, 6, -1, 0, 6, 0, 'wood_d'))]
// head: 14 x 12 x 12, face on +z at z 0.3, hair at the back and sides, ears; edges shaved
const HEADP = () => part('head', V, [0, 0, 0], LN, (v) => {
  v.box(-7, -7, -6, 6, 4, 5, 'skin')
  for (const [x, z] of [[-7, -6], [6, -6], [-7, 5], [6, 5]]) v.box(x, -7, z, x, 4, z, null)
  v.box(-7, -7, -6, 6, -7, -6, null).box(-7, -7, 5, 6, -7, 5, null).box(-7, -7, -6, -7, -7, 5, null).box(6, -7, -6, 6, -7, 5, null)
  v.box(-6, -4, -6, 5, 4, -6, 'hair').box(-7, -5, -5, -7, 4, -4, 'hair').box(6, -5, -5, 6, 4, -4, 'hair').box(-7, -1, -3, -7, 4, 1, 'hair').box(6, -1, -3, 6, 4, 1, 'hair')
  v.box(-8, -4, -1, -8, -3, 0, 'skin').box(7, -4, -1, 7, -3, 0, 'skin')
  return v
})
// hair styles: 1 twin tails, 2 side bangs, 3 long locks in front of the ears
const STYLEP = [null,
  () => part('tails', V, [0, 0, 0], LN, (v) => v.box(-9, -6, -5, -8, -3, -3, 'hair').box(7, -6, -5, 8, -3, -3, 'hair').box(-9, -7, -4, -9, -7, -4, 'hair').box(8, -7, -4, 8, -7, -4, 'hair')),
  () => part('bangs', V, [0, 0, 0], LN, (v) => v.box(-7, -1, 6, -5, 1, 6, 'hair').box(-7, -2, 6, -6, -2, 6, 'hair').box(4, -1, 6, 6, 1, 6, 'hair').box(5, -2, 6, 6, -2, 6, 'hair')),
  () => part('locks', V, [0, 0, 0], LN, (v) => v.box(-8, -6, 1, -8, 1, 3, 'hair').box(7, -6, 1, 7, 1, 3, 'hair'))]
// cap: band around the head, a flat top a step in, the brim forward, a white front panel and a button
const CAPP = () => part('cap', V, [0, 0, 0], LN, (v) => {
  v.box(-8, 2, -7, 7, 4, 6, 'cap').box(-7, 5, -6, 6, 5, 5, 'cap')
  for (const [x, z] of [[-8, -7], [7, -7], [-8, 6], [7, 6]]) v.box(x, 2, z, x, 4, z, null)
  v.box(-6, 2, 7, 5, 2, 9, 'cap').set(-6, 2, 9, null).set(5, 2, 9, null)
  v.box(-2, 3, 6, 1, 4, 6, 'white').box(-1, 6, -1, 0, 6, 0, 'trim')
  return v
})
// face pixels: thin tiles 0.012 m deep in front of the face
const PIX = [V, V, 0.012]
const sprite = (name, rows, legend) => part(name, PIX, [-rows[0].length / 2, rows.length / 2 - 1, 0], 0, (v) => v.rows(rows, legend, 0, 0, 0), false)
const EYEP = () => sprite('eye', ['wD', 'DD', 'II'], { w: 'white', D: 'dark', I: 'iris' })
const JOYP = () => sprite('joy', ['.D.', 'D.D'], { D: 'dark' })
const BROWP = () => sprite('brow', ['DD'], { D: 'dark' })
const BLUSHP = () => sprite('blush', ['PP'], { P: 'pink' })
const MOUTHS = { smile: ['D..D', '.DD.'], open: ['DDDD', '.TT.'], frown: ['.DD.', 'D..D'], o: ['DD', 'DD'], flat: ['DD'] }
// rows on the face (0.05 each, cap band from y 0.1): brows 0.05..0.1, eyes -0.1..0.05, blush -0.15..-0.1, mouth -0.25..-0.15
const FACE_Z = 0.3 + 0.002, EYE_X = 0.15, EYE_Y = -0.025, MOUTH_Y = -0.2

// what only one team wears, in voxels
function extras(k, head, cap, mats) {
  const x = k.M.look.extra
  if (x === 'leaf') cap.add(inst(part('leaf', V, [0, 0, 0], LN, (v) => v.box(-4, 6, -1, -1, 6, 0, 'leaf').box(-3, 7, -1, -2, 7, 0, 'leaf').box(0, 6, -1, 3, 6, 0, 'leaf').box(1, 7, -1, 2, 7, 0, 'leaf').box(-1, 7, -1, 0, 7, 0, 'leaf')), { leaf: LEAF }))
  if (x === 'ears') cap.add(inst(part('ears', V, [0, 0, 0], LN, (v) => { v.box(-7, 6, -2, -3, 6, 0, 'cap').box(-7, 7, -2, -4, 7, 0, 'cap').box(-7, 8, -2, -5, 8, 0, 'cap').box(-7, 9, -2, -6, 9, 0, 'cap').box(-6, 7, 1, -5, 7, 1, 'white').set(-6, 8, 1, 'white'); return v.mirrorX(-1) }), { ...mats, white: WHITE_T }))
  if (x === 'glasses') { for (const s of [-1, 1]) head.add(inst(sprite('glass', ['DDDD', 'D..D', 'D..D', 'D..D', 'DDDD'], { D: 'dark' }), { dark: DARK }, EYE_X * s, EYE_Y, FACE_Z + 0.004)); head.add(inst(sprite('bridge', ['DD'], { D: 'dark' }), { dark: DARK }, 0, EYE_Y + 0.025, FACE_Z + 0.004)) }
  if (x === 'black') for (const s of [-1, 1]) head.add(inst(sprite('eyeblack', ['DD'], { D: 'dark' }), { dark: DARK }, EYE_X * s, EYE_Y - 0.1, FACE_Z))
  if (x === 'band') cap.add(inst(part('band', V, [0, 0, 0], LN, (v) => { v.box(-9, 2, -8, 8, 2, 7, 'trim').box(-8, 2, -7, 7, 2, 6, null).box(-2, -1, -9, -1, 1, -9, 'trim').box(1, -2, -9, 2, 1, -9, 'trim'); return v }), mats))
  if (x === 'mask') { head.add(inst(part('mask', V, [0, 0, 0], LN, (v) => v.box(-7, -7, 6, 6, -4, 6, 'cap').box(-8, -6, -5, -8, -4, 5, 'cap').box(7, -6, -5, 7, -4, 5, 'cap')), mats)); k.masked = true }
  if (x === 'star') {
    cap.visible = false
    head.add(inst(part('wizard', V, [0, 0, 0], LN, (v) => {
      v.box(-10, 2, -9, 9, 2, 8, 'cap').box(-7, 3, -6, 6, 4, 5, 'cap').box(-7, 3, -6, 6, 3, 5, 'trim').box(-5, 5, -4, 4, 6, 3, 'cap').box(-4, 7, -3, 3, 8, 2, 'cap').box(-3, 9, -2, 2, 10, 1, 'cap').box(-2, 11, -1, 1, 11, 0, 'cap').box(-1, 12, -1, 0, 13, 0, 'trim')
      for (const [a, b] of [[-10, -9], [9, -9], [-10, 8], [9, 8]]) v.set(a, 2, b, null)
      return v
    }), mats))
  }
  if (x === 'crown') cap.add(inst(part('crown', V, [0, 0, 0], LN, (v) => { v.box(-4, 6, -4, 3, 6, 3, 'gold').box(-3, 6, -3, 2, 6, 2, null); for (const [a, b] of [[-4, -4], [3, -4], [-4, 3], [3, 3], [-1, 3], [0, -4], [-4, 0], [3, -1]]) v.set(a, 7, b, 'gold'); v.set(-1, 7, 3, 'red').set(0, 7, 3, 'red'); return v }), { gold: GOLD, red: vtoon(0xe8453c) }))
}

export function makeVoxelKid(M, role = 'field') {
  const mats = vmats(M)
  const k = { root: new THREE.Group(), role, t: Math.random() * 10, mood: '', blink: 1 + Math.random() * 3, blinkT: 0, skin: [], hair: [], styles: [], M, vox: true }
  const skinOf = (g) => { if (g.userData.slots.skin) k.skin.push(g.userData.slots.skin); return g }, hairOf = (g) => { if (g.userData.slots.hair) k.hair.push(g.userData.slots.hair); return g }
  const body = k.body = new THREE.Group(); k.root.add(body)
  const sh = k.shadow = new THREE.Mesh(DISC, SHADOW_MAT); sh.scale.set(0.5, 1, 0.42); sh.position.y = 0.03; k.root.add(sh)
  const torso = k.torso = new THREE.Group(); torso.position.y = 0.38; body.add(torso)
  k.legs = [1, -1].map((s) => { const g = inst(LEGP(), { ...mats, shoe: SHOE, sole: WHITE_T }); g.position.set(0.1 * s, 0.4, 0); body.add(g); return g })
  const pad = role === 'catcher' || role === 'ump'
  torso.add(inst(TORSOP(pad), { ...mats, pad: role === 'ump' ? GEAR : mats.trim }))
  k.num = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.225), basic(0xffffff, { transparent: true, depthWrite: false })); k.num.position.set(0, 0.235, -0.153); k.num.rotation.y = Math.PI; torso.add(k.num)
  k.arms = [1, -1].map((s) => {
    const g = new THREE.Group(); g.position.set(0.225 * s, 0.34, 0); g.rotation.order = 'YXZ'
    g.add(skinOf(inst(ARMP(), { ...mats, skin: SKINS[0] })))
    const hand = skinOf(inst(HANDP(), { skin: SKINS[0] })); g.add(hand); g.userData.hand = hand
    torso.add(g); return g
  })
  if (role === 'field' || role === 'catcher') { const s = role === 'catcher' ? 1.3 : 1; k.glove = inst(GLOVEP(), { leather: LEATHER, lace: LEATHER_D }, 0, 0, 0.33); k.glove.scale.setScalar(s); k.arms[0].add(k.glove); k.arms[0].userData.hand.visible = false }
  if (role === 'bat') { const b = k.bat = new THREE.Group(); for (const P of BATP()) b.add(inst(P, { wood: WOOD, wood_d: WOOD_D })); torso.add(b) }

  const head = k.head = new THREE.Group(); head.position.set(0, 0.74, 0); torso.add(head)
  head.add(hairOf(skinOf(inst(HEADP(), { skin: SKINS[0], hair: HAIRS[0] }))))
  STYLEP.forEach((P, i) => { if (!P) return; const g = hairOf(inst(P(), { hair: HAIRS[0] })); g.userData.style = i; k.styles.push(g); head.add(g) })
  const cap = k.cap = inst(CAPP(), { ...mats, white: WHITE_T }); head.add(cap)
  extras(k, head, cap, mats)
  if (pad) head.add(inst(part('cage', [V, V, 0.02], [0, 0, 0], 0.01, (v) => v.box(-6, -1, 16, 5, -1, 16, 'g').box(-6, -5, 16, 5, -5, 16, 'g').box(-6, -6, 16, -6, 0, 16, 'g').box(5, -6, 16, 5, 0, 16, 'g').box(-1, -6, 16, 0, -1, 16, 'g')), { g: GEAR }))
  // face
  const fc = k.face = { eyes: [], joy: [], brows: [], mouths: {}, iris: [] }
  for (const s of [-1, 1]) {
    const e = inst(EYEP(), { white: WHITE_B, dark: DARK, iris: IRISES[0] }, EYE_X * s, EYE_Y, FACE_Z); head.add(e); fc.eyes.push(e); fc.iris.push(e.userData.slots.iris)
    const j = inst(JOYP(), { dark: DARK }, EYE_X * s, EYE_Y - 0.025, FACE_Z); j.visible = false; head.add(j); fc.joy.push(j)
    const b = new THREE.Group(); b.position.set(EYE_X * s, EYE_Y + 0.1, FACE_Z); b.add(inst(BROWP(), { dark: DARK })); head.add(b); fc.brows.push(b)
    head.add(inst(BLUSHP(), { pink: PINK }, 0.25 * s, EYE_Y - 0.1, FACE_Z))
  }
  for (const n in MOUTHS) { const m = inst(sprite('m_' + n, MOUTHS[n], { D: 'dark', T: 'tongue' }), { dark: DARK, tongue: TONGUE }, 0, MOUTH_Y, FACE_Z); m.visible = false; head.add(m); fc.mouths[n] = m }
  k.setVariant = (v, no) => {
    const s = SKINS[v % 4], h = HAIRS[(v >> 2) % 6], style = (v >> 5) % 4
    for (const m of k.skin) m.material = s
    for (const m of k.hair) m.material = h
    for (const g of k.styles) g.visible = g.userData.style === style
    for (const i of fc.iris) i.material = IRISES[(v >> 7) % 4]
    if (no) { k.num.material.map = numberTexture(no, M.num); k.num.material.needsUpdate = true; k.num.visible = true } else k.num.visible = false
  }
  return k
}
