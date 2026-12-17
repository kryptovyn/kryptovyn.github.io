// Bonk Golf: the gallery and the animals on the course (2026-12-10 user picked, scenes for the videos). Round little fans behind a rope at the fairway and green
// edges, drawn in code with instanced meshes (a few draw calls for all of them). They watch the ball, jump and cheer at a nice shot,
// and one hit by the ball falls over backwards and gets up again (the ball bounces off, no penalty).
import * as THREE from './vendor/three.module.min.js?v=7dd5104'
import { R, WATER_Y, ellD } from './course.js?v=7dd5104'

// vendor/three.module.min.js only carries the classes game.js / life.js name; these two come with every Object3D
const _o = new THREE.Object3D(), Quaternion = _o.quaternion.constructor, Matrix4 = _o.matrix.constructor
const BALLG = new THREE.SphereGeometry(1, 12, 9), CYL = new THREE.CylinderGeometry(1, 1, 1, 8), DISC = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2)
const OUTM = new THREE.MeshBasicMaterial({ color: 0x1d2a3a, side: THREE.BackSide })
const SHIRTS = [0xff6b5e, 0xffd23a, 0x4ad2ff, 0x7dff6a, 0xb06aff, 0xff8ad0, 0xffffff, 0xff9a3a, 0x3a7aff], SKINS = [0xffdcc6, 0xf2c4a0, 0xd9a27a, 0xa8714f, 0xffe6d6]
const FAN = { r: 0.42, top: 1.5 } // the body the ball hits, at scale 1
// ---------------------------------------------------------------- animals (2026-12-10): ducks on the pond, a flock of sheep on the
// fairway, one cow in the rough. Each kind is a list of round parts; parts with the same shape and colour share one instanced mesh.
// p = centre, s = size, v = pivot it turns around (legs, wings, the head), a = what moves it, o = outlined
const KINDS = {
  sheep: { r: 0.62, top: 1.15, speed: 0.55, roam: 6, parts: [
    { g: 'b', c: 0xf6f2e6, p: [0, 0.66, 0], s: [0.5, 0.42, 0.62], o: 1 }, { g: 'b', c: 0xf6f2e6, p: [0, 0.98, 0.18], s: [0.3, 0.24, 0.3] }, { g: 'b', c: 0xf6f2e6, p: [0, 0.96, -0.24], s: [0.32, 0.24, 0.3] },
    { g: 'b', c: 0x3a3040, p: [0, 0.8, 0.64], s: [0.2, 0.24, 0.26], v: [0, 0.8, 0.45], a: 'head', o: 1 }, { g: 'b', c: 0x3a3040, p: [-0.21, 0.88, 0.58], s: [0.13, 0.05, 0.07], v: [0, 0.8, 0.45], a: 'head' }, { g: 'b', c: 0x3a3040, p: [0.21, 0.88, 0.58], s: [0.13, 0.05, 0.07], v: [0, 0.8, 0.45], a: 'head' },
    { g: 'b', c: 0xffffff, p: [-0.09, 0.87, 0.82], s: [0.05, 0.055, 0.03], v: [0, 0.8, 0.45], a: 'head' }, { g: 'b', c: 0xffffff, p: [0.09, 0.87, 0.82], s: [0.05, 0.055, 0.03], v: [0, 0.8, 0.45], a: 'head' },
    { g: 'c', c: 0x3a3040, p: [-0.22, 0.17, 0.3], s: [0.07, 0.36, 0.07], v: [-0.22, 0.36, 0.3], a: 'leg0' }, { g: 'c', c: 0x3a3040, p: [0.22, 0.17, 0.3], s: [0.07, 0.36, 0.07], v: [0.22, 0.36, 0.3], a: 'leg1' },
    { g: 'c', c: 0x3a3040, p: [-0.22, 0.17, -0.3], s: [0.07, 0.36, 0.07], v: [-0.22, 0.36, -0.3], a: 'leg1' }, { g: 'c', c: 0x3a3040, p: [0.22, 0.17, -0.3], s: [0.07, 0.36, 0.07], v: [0.22, 0.36, -0.3], a: 'leg0' }] },
  cow: { r: 1.05, top: 1.75, speed: 0.4, roam: 5, parts: [
    { g: 'b', c: 0xffffff, p: [0, 1.05, 0], s: [0.62, 0.55, 1.05], o: 1 }, { g: 'b', c: 0x2a2630, p: [0.5, 1.15, 0.25], s: [0.14, 0.28, 0.32] }, { g: 'b', c: 0x2a2630, p: [-0.48, 1.0, -0.35], s: [0.15, 0.3, 0.36] }, { g: 'b', c: 0x2a2630, p: [0.1, 1.55, -0.45], s: [0.32, 0.1, 0.3] },
    { g: 'b', c: 0xffb0b8, p: [0, 0.52, -0.25], s: [0.2, 0.13, 0.22] },
    { g: 'b', c: 0xffffff, p: [0, 1.38, 1.2], s: [0.36, 0.36, 0.42], v: [0, 1.3, 0.85], a: 'head', o: 1 }, { g: 'b', c: 0xffb0b8, p: [0, 1.24, 1.55], s: [0.3, 0.2, 0.17], v: [0, 1.3, 0.85], a: 'head' },
    { g: 'b', c: 0x2a2630, p: [-0.17, 1.48, 1.5], s: [0.055, 0.06, 0.04], v: [0, 1.3, 0.85], a: 'head' }, { g: 'b', c: 0x2a2630, p: [0.17, 1.48, 1.5], s: [0.055, 0.06, 0.04], v: [0, 1.3, 0.85], a: 'head' },
    { g: 'b', c: 0xffffff, p: [-0.4, 1.52, 1.08], s: [0.17, 0.06, 0.1], v: [0, 1.3, 0.85], a: 'head' }, { g: 'b', c: 0xffffff, p: [0.4, 1.52, 1.08], s: [0.17, 0.06, 0.1], v: [0, 1.3, 0.85], a: 'head' },
    { g: 'c', c: 0xfff0c8, p: [-0.2, 1.74, 1.12], s: [0.05, 0.16, 0.05], v: [0, 1.3, 0.85], a: 'head' }, { g: 'c', c: 0xfff0c8, p: [0.2, 1.74, 1.12], s: [0.05, 0.16, 0.05], v: [0, 1.3, 0.85], a: 'head' },
    { g: 'c', c: 0xffffff, p: [-0.36, 0.3, 0.62], s: [0.13, 0.62, 0.13], v: [-0.36, 0.6, 0.62], a: 'leg0' }, { g: 'c', c: 0xffffff, p: [0.36, 0.3, 0.62], s: [0.13, 0.62, 0.13], v: [0.36, 0.6, 0.62], a: 'leg1' },
    { g: 'c', c: 0xffffff, p: [-0.36, 0.3, -0.62], s: [0.13, 0.62, 0.13], v: [-0.36, 0.6, -0.62], a: 'leg1' }, { g: 'c', c: 0xffffff, p: [0.36, 0.3, -0.62], s: [0.13, 0.62, 0.13], v: [0.36, 0.6, -0.62], a: 'leg0' },
    { g: 'c', c: 0x2a2630, p: [0, 1.05, -1.12], s: [0.04, 0.5, 0.04], v: [0, 1.3, -1.05], a: 'tail' }] },
  duck: { r: 0.32, top: 0.6, speed: 0.5, roam: 4, parts: [
    { g: 'b', c: 0xffd23a, p: [0, 0.22, 0], s: [0.21, 0.17, 0.29], o: 1 }, { g: 'b', c: 0xffd23a, p: [0, 0.3, -0.27], s: [0.09, 0.07, 0.07] },
    { g: 'b', c: 0xffd23a, p: [0, 0.47, 0.18], s: [0.14, 0.14, 0.14], v: [0, 0.34, 0.15], a: 'head', o: 1 }, { g: 'b', c: 0xff8a1e, p: [0, 0.44, 0.33], s: [0.08, 0.035, 0.09], v: [0, 0.34, 0.15], a: 'head' },
    { g: 'b', c: 0x2a1e30, p: [-0.075, 0.5, 0.28], s: [0.025, 0.03, 0.02], v: [0, 0.34, 0.15], a: 'head' }, { g: 'b', c: 0x2a1e30, p: [0.075, 0.5, 0.28], s: [0.025, 0.03, 0.02], v: [0, 0.34, 0.15], a: 'head' },
    { g: 'b', c: 0xf2b02a, p: [-0.2, 0.25, -0.02], s: [0.05, 0.11, 0.2], v: [-0.17, 0.3, 0], a: 'wingL' }, { g: 'b', c: 0xf2b02a, p: [0.2, 0.25, -0.02], s: [0.05, 0.11, 0.2], v: [0.17, 0.3, 0], a: 'wingR' }] },
  // 2026-12-18: a goat by the green (picks up a ball that stops next to it and carries it off) and a goose by the cup (pecks a slow ball away)
  goat: { r: 0.55, top: 1.3, speed: 0.5, roam: 3, parts: [
    { g: 'b', c: 0xf4efe4, p: [0, 0.74, 0], s: [0.34, 0.32, 0.58], o: 1 },
    { g: 'c', c: 0x8a6a50, p: [-0.18, 0.26, 0.34], s: [0.06, 0.52, 0.06], v: [-0.18, 0.52, 0.34], a: 'leg0' }, { g: 'c', c: 0x8a6a50, p: [0.18, 0.26, 0.34], s: [0.06, 0.52, 0.06], v: [0.18, 0.52, 0.34], a: 'leg1' },
    { g: 'c', c: 0x8a6a50, p: [-0.18, 0.26, -0.34], s: [0.06, 0.52, 0.06], v: [-0.18, 0.52, -0.34], a: 'leg1' }, { g: 'c', c: 0x8a6a50, p: [0.18, 0.26, -0.34], s: [0.06, 0.52, 0.06], v: [0.18, 0.52, -0.34], a: 'leg0' },
    { g: 'c', c: 0xf4efe4, p: [0, 1.0, 0.48], s: [0.11, 0.32, 0.11], v: [0, 0.95, 0.45], a: 'head' },
    { g: 'b', c: 0xf4efe4, p: [0, 1.16, 0.66], s: [0.17, 0.17, 0.25], v: [0, 0.95, 0.45], a: 'head', o: 1 }, { g: 'b', c: 0xd8cfbe, p: [0, 0.98, 0.8], s: [0.05, 0.1, 0.05], v: [0, 0.95, 0.45], a: 'head' },
    { g: 'c', c: 0x8a7a6a, p: [-0.08, 1.37, 0.58], s: [0.035, 0.2, 0.035], v: [0, 0.95, 0.45], a: 'head' }, { g: 'c', c: 0x8a7a6a, p: [0.08, 1.37, 0.58], s: [0.035, 0.2, 0.035], v: [0, 0.95, 0.45], a: 'head' },
    { g: 'b', c: 0xf4efe4, p: [-0.21, 1.2, 0.6], s: [0.13, 0.04, 0.07], v: [0, 0.95, 0.45], a: 'head' }, { g: 'b', c: 0xf4efe4, p: [0.21, 1.2, 0.6], s: [0.13, 0.04, 0.07], v: [0, 0.95, 0.45], a: 'head' },
    { g: 'b', c: 0x2a1e30, p: [-0.08, 1.21, 0.86], s: [0.035, 0.045, 0.03], v: [0, 0.95, 0.45], a: 'head' }, { g: 'b', c: 0x2a1e30, p: [0.08, 1.21, 0.86], s: [0.035, 0.045, 0.03], v: [0, 0.95, 0.45], a: 'head' },
    { g: 'b', c: 0xf4efe4, p: [0, 0.94, -0.6], s: [0.07, 0.13, 0.07], v: [0, 0.88, -0.56], a: 'tail' }] },
  goose: { r: 0.3, top: 1.0, speed: 0.45, roam: 2.5, parts: [
    { g: 'b', c: 0xf6f6f2, p: [0, 0.4, 0], s: [0.26, 0.22, 0.38], o: 1 }, { g: 'b', c: 0xf6f6f2, p: [0, 0.48, -0.36], s: [0.12, 0.08, 0.11] },
    { g: 'c', c: 0xff8a1e, p: [-0.08, 0.1, 0], s: [0.025, 0.22, 0.025] }, { g: 'c', c: 0xff8a1e, p: [0.08, 0.1, 0], s: [0.025, 0.22, 0.025] },
    { g: 'c', c: 0xf6f6f2, p: [0, 0.68, 0.26], s: [0.065, 0.36, 0.065], v: [0, 0.52, 0.24], a: 'head' },
    { g: 'b', c: 0xf6f6f2, p: [0, 0.88, 0.3], s: [0.1, 0.1, 0.12], v: [0, 0.52, 0.24], a: 'head', o: 1 }, { g: 'b', c: 0xff8a1e, p: [0, 0.86, 0.45], s: [0.05, 0.035, 0.1], v: [0, 0.52, 0.24], a: 'head' },
    { g: 'b', c: 0x2a1e30, p: [-0.065, 0.91, 0.37], s: [0.02, 0.025, 0.02], v: [0, 0.52, 0.24], a: 'head' }, { g: 'b', c: 0x2a1e30, p: [0.065, 0.91, 0.37], s: [0.02, 0.025, 0.02], v: [0, 0.52, 0.24], a: 'head' },
    { g: 'b', c: 0xe2e2da, p: [-0.24, 0.44, -0.03], s: [0.06, 0.14, 0.28], v: [-0.2, 0.5, 0], a: 'wingL' }, { g: 'b', c: 0xe2e2da, p: [0.24, 0.44, -0.03], s: [0.06, 0.14, 0.28], v: [0.2, 0.5, 0], a: 'wingR' }] },
}
const GOOSE_REACH = 0.9, GOOSE_SLOW = 5, GOOSE_KNOCK = 3.2 // the goose pecks a rolling ball slower than GOOSE_SLOW m/s within its reach, away at GOOSE_KNOCK m/s
const NO_GOAT = new Set(['lava', 'sky', 'space'])
const FARM = new Set(['meadow', 'lake', 'autumn', 'creek', 'sunset', 'blossom', 'snow', 'glacier', 'cliff', 'savanna', 'harbor', 'castle', 'rainbow', 'storm', 'bamboo'])
const NO_DUCKS = new Set(['lava', 'sky', 'space', 'city', 'factory', 'arcade', 'crystal'])
const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a, b) => Math.max(a, Math.min(b, v))

export function makeLife(scene) {
  const root = new THREE.Group(); scene.add(root)
  let fans = [], meshes = [], C = null, cheerLeft = 0
  // one hierarchy of empty nodes = one fan; each part's world matrix goes into its instanced mesh
  const rig = new THREE.Object3D(), pose = new THREE.Object3D(); rig.add(pose)
  const node = (x, y, z, sx, sy, sz, parent = pose) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.scale.set(sx, sy, sz); parent.add(o); return o }
  const body = node(0, 0.52, 0, 0.42, 0.5, 0.38), head = node(0, 1.12, 0.02, 0.32, 0.31, 0.31)
  const shL = node(-0.36, 0.78, 0, 1, 1, 1), shR = node(0.36, 0.78, 0, 1, 1, 1), armL = node(0, -0.22, 0, 0.11, 0.26, 0.11, shL), armR = node(0, -0.22, 0, 0.11, 0.26, 0.11, shR)
  const eyeL = node(-0.1, 1.15, 0.29, 0.05, 0.065, 0.04), eyeR = node(0.1, 1.15, 0.29, 0.05, 0.065, 0.04)
  const qFace = new Quaternion(), qFall = new Quaternion(), axis = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new Matrix4(), col = new THREE.Color()
  const im = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; root.add(m); meshes.push(m); return m }
  let M = null, events = []
  let herd = [], AM = [], okW = () => true
  const tmpl = {}
  function rigOf(kind) { // one node tree per kind, reused for every animal of that kind
    if (tmpl[kind]) return tmpl[kind]
    const K = KINDS[kind], rig = new THREE.Object3D(), pose = new THREE.Object3D(); rig.add(pose)
    const piv = {}, nodes = []
    for (const q of K.parts) {
      let parent = pose
      if (q.v) { const key = q.a + q.v.join(); if (!piv[key]) { const o = new THREE.Object3D(); o.position.set(...q.v); o.userData.a = q.a; pose.add(o); piv[key] = o } parent = piv[key] }
      const n = new THREE.Object3D(); n.position.set(q.p[0] - (q.v ? q.v[0] : 0), q.p[1] - (q.v ? q.v[1] : 0), q.p[2] - (q.v ? q.v[2] : 0)); n.scale.set(...q.s); parent.add(n); nodes.push(n)
    }
    return (tmpl[kind] = { rig, pose, nodes, piv: Object.values(piv) })
  }
  // where they live: the cow in the rough by the first half of the fairway, the flock on the fairway further on, the ducks on the pond
  function buildHerd(H, rand, ok, hole = 0) {
    herd = []
    const land = (x, z) => !C.out(x, z) && C.landness(x, z) >= 0.999 && Math.hypot(x, z) > 22 && ellD(x, z, C.green) > 1.7 && !C.wet(x, z)
    const farm = FARM.has(H.theme), f = (H.fair || [])[0]
    const along = (d, off) => { // a point d (0..1) along the first fairway, off metres to the side
      const P = f.pts, L = []; let tot = 0; for (let i = 0; i < P.length - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); L.push(l); tot += l }
      let k = d * tot, i = 0; while (i < L.length - 1 && k > L[i]) { k -= L[i]; i++ }
      const ux = (P[i + 1][0] - P[i][0]) / L[i], uz = (P[i + 1][1] - P[i][1]) / L[i]; return [P[i][0] + ux * k - uz * off, P[i][1] + uz * k + ux * off, ux, uz]
    }
    const add = (kind, x, z, home, extra = {}) => herd.push({ kind, x, z, y: 0, face: rand() * 6.3, home, tgt: null, wait: rand() * 3, walk: rand() * 6, flee: 0, vx: 0, vz: 0, fly: null, kick: 0, graze: 0, s: 0.92 + rand() * 0.16, ...extra })
    if (farm && f) {
      for (let tries = 0; tries < 30; tries++) { // the flock: on the fairway, past the tee shot's first look
        const [hx, hz] = along(0.42 + rand() * 0.3, (rand() - 0.5) * f.w * 0.5)
        if (!land(hx, hz) || C.surf(hx, hz) !== 'fairway' || !ok(hx, hz)) continue
        const home = { x: hx, z: hz, r: KINDS.sheep.roam, on: (x, z) => land(x, z) && ok(x, z) && (C.surf(x, z) === 'fairway' || C.surf(x, z) === 'rough') }
        const n = 5 + Math.floor(rand() * 3)
        for (let i = 0, k = 0; i < 60 && k < n; i++) { const a = rand() * 6.3, r = 0.8 + rand() * 2.8, x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r; if (home.on(x, z) && !herd.some((q) => Math.hypot(q.x - x, q.z - z) < 1.3)) { add('sheep', x, z, home); k++ } }
        break
      }
      for (let tries = 0; tries < 30; tries++) { // one cow in the rough beside the fairway
        const side = rand() < 0.5 ? -1 : 1, [x, z] = along(0.25 + rand() * 0.35, side * (f.w / 2 + 3 + rand() * 4))
        const home = { x, z, r: KINDS.cow.roam, on: (x, z) => land(x, z) && ok(x, z) && C.surf(x, z) === 'rough' }
        if (!home.on(x, z) || herd.some((q) => Math.hypot(q.x - x, q.z - z) < 6)) continue
        add('cow', x, z, home); break
      }
    }
    const ponds = C.sea || NO_DUCKS.has(H.theme) ? [] : (H.water || []).slice().sort((a, b) => b[2] * b[3] - a[2] * a[3])
    for (const w of ponds.slice(0, 1)) { // ducks: swimming on the biggest pond
      const home = { x: w[0], z: w[1], r: Math.max(w[2], w[3]), water: true, on: (x, z) => C.wet(x, z) && ellD(x, z, w) < 0.72 }
      const n = 3 + Math.floor(rand() * 2)
      for (let i = 0, k = 0; i < 80 && k < n; i++) { const x = w[0] + (rand() - 0.5) * w[2], z = w[1] + (rand() - 0.5) * w[3]; if (home.on(x, z) && !herd.some((q) => Math.hypot(q.x - x, q.z - z) < 0.9)) { add('duck', x, z, home); k++ } }
    }
    // 2026-12-18: one goat in the rough by the green on holes 2, 5, 8 ... (never hole 1)
    if (hole > 0 && !NO_GOAT.has(H.theme) && hole % 3 === 1) for (let tries = 0; tries < 40; tries++) {
      const an = rand() * 6.3, want = 1.9 + rand() * 0.5, ux = Math.cos(an), uz = Math.sin(an)
      let r = 1; while (r < 60 && ellD(C.pin[0] + ux * r, C.pin[1] + uz * r, C.green) < want) r += 0.25
      const gx = C.pin[0] + ux * r, gz = C.pin[1] + uz * r
      const home = { x: gx, z: gz, r: KINDS.goat.roam, on: (x, z) => land(x, z) && ok(x, z) && (C.surf(x, z) === 'rough' || C.surf(x, z) === 'fairway') }
      if (!home.on(gx, gz) || C.surf(gx, gz) !== 'rough' || herd.some((q) => Math.hypot(q.x - gx, q.z - gz) < 4)) continue
      add('goat', gx, gz, home); break
    }
    // 2026-12-18: one goose on the green near the cup on holes 3, 6, 9 ...
    if (hole > 0 && !NO_GOAT.has(H.theme) && hole % 3 === 2) for (let tries = 0; tries < 40; tries++) {
      const an = rand() * 6.3, d = 2.2 + rand() * 1.8, gx = C.pin[0] + Math.cos(an) * d, gz = C.pin[1] + Math.sin(an) * d
      const home = { x: gx, z: gz, r: KINDS.goose.roam, on: (x, z) => !C.out(x, z) && !C.wet(x, z) && C.surf(x, z) === 'green' && ellD(x, z, C.green) < 0.85 && Math.hypot(x - C.pin[0], z - C.pin[1]) > 1.4 && ok(x, z) }
      if (!home.on(gx, gz)) continue
      add('goose', gx, gz, home, { peck: 0 }); break
    }
    okW = ok
    for (const a of herd) a.y = groundOf(a)
    // instanced meshes: one per (kind, shape, colour), one outline mesh per kind
    AM = []
    for (const kind of Object.keys(KINDS)) {
      const list = herd.filter((a) => a.kind === kind); if (!list.length) continue
      const K = KINDS[kind], groups = new Map(), outl = []
      K.parts.forEach((q, j) => { const key = q.g + q.c; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(j); if (q.o) outl.push(j) })
      const slots = []
      for (const [key, js] of groups) { const q = K.parts[js[0]], m = im(q.g === 'b' ? BALLG : CYL, new THREE.MeshLambertMaterial({ color: q.c }), list.length * js.length); m.userData.own = true; slots.push({ m, js }) }
      const om2 = outl.length ? im(BALLG, OUTM, list.length * outl.length) : null
      AM.push({ kind, list, slots, outl, om: om2, shade: (() => { const s = im(DISC, new THREE.MeshBasicMaterial({ color: 0x10301a, transparent: true, opacity: 0.22, depthWrite: false }), list.length); s.userData.own = true; return s })() })
    }
  }
  const groundOf = (a) => a.fly ? a.y : a.home.water ? WATER_Y + 0.02 : C.h(a.x, a.z)
  function takeOff(a, fx, fz) { // a duck flaps away from (fx, fz) and lands somewhere else on the pond after a loop
    if (a.fly) return
    let dx = a.x - fx, dz = a.z - fz, d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d
    let tx = a.x, tz = a.z
    for (let i = 0; i < 30; i++) { const x = a.home.x + (Math.random() - 0.5) * a.home.r * 1.4, z = a.home.z + (Math.random() - 0.5) * a.home.r * 1.4; if (a.home.on(x, z) && Math.hypot(x - fx, z - fz) > 4) { tx = x; tz = z; break } }
    a.fly = { t: 0, T: 4 + Math.random(), p0: [a.x, a.y, a.z], p1: [a.x + dx * 12 + (Math.random() - 0.5) * 6, a.y + 7, a.z + dz * 12 + (Math.random() - 0.5) * 6], p2: [tx, WATER_Y + 0.02, tz] }
    if (!events.some((e) => e.kind === 'duckUp')) events.push({ kind: 'duckUp', x: a.x, y: a.y + 0.5, z: a.z })
  }
  function stepHerd(dt, time, ball, rest) {
    for (const a of herd) {
      const K = KINDS[a.kind]
      a.kick *= Math.exp(-4 * dt); if (a.peck) a.peck = Math.max(0, a.peck - dt * 2.5)
      let moving = 0
      if (a.carry) { // the goat with the ball: 0 walk to it, 1 pick it up, 2 trot off with it, 3 put it down
        const c = a.carry; c.t += dt
        if (c.s === 0 || c.s === 2) {
          const px = c.s ? c.tx : c.bx, pz = c.s ? c.tz : c.bz, dx = px - a.x, dz = pz - a.z, d = Math.hypot(dx, dz), reach = mouthZ(a) * a.s
          if (d > 0.01) { const want = Math.atan2(dx, dz), da = Math.atan2(Math.sin(want - a.face), Math.cos(want - a.face)); a.face += clamp(da, -7 * dt, 7 * dt) }
          if (d > reach + 0.04 && c.t < (c.s ? 7 : 2.5)) { const st = Math.min((c.s ? 3 : 1.3) * dt, d - reach); a.x += dx / d * st; a.z += dz / d * st; moving = c.s ? 2 : 1 }
          else { c.s++; c.t = 0 }
        } else if (c.s === 1 && c.t > 0.5) { c.s = 2; c.t = 0 }
        else if (c.s === 3 && c.t > 0.8) { a.carry = null; a.home = { ...a.home, x: a.x, z: a.z }; a.wait = 2; a.tgt = null }
        const g = !a.carry ? 0 : c.s === 1 ? (c.t < 0.25 ? 2 : 0.4) : c.s === 3 ? 2 : c.s === 2 ? 0.4 : 0.3
        a.graze += (g - a.graze) * Math.min(1, dt * 10)
      } else if (a.fly) {
        const F = a.fly; F.t += dt; const u = Math.min(1, F.t / F.T), w0 = (1 - u) ** 2, w1 = 2 * u * (1 - u), w2 = u * u
        const nx = w0 * F.p0[0] + w1 * F.p1[0] + w2 * F.p2[0], ny = w0 * F.p0[1] + w1 * F.p1[1] + w2 * F.p2[1], nz = w0 * F.p0[2] + w1 * F.p1[2] + w2 * F.p2[2]
        if (Math.hypot(nx - a.x, nz - a.z) > 1e-4) a.face = Math.atan2(nx - a.x, nz - a.z)
        a.x = nx; a.y = ny; a.z = nz; moving = 2
        if (u >= 1) a.fly = null
      } else if (a.flee > 0) {
        a.flee -= dt; const nx = a.x + a.vx * dt, nz = a.z + a.vz * dt
        if (a.home.on(nx, nz)) { a.x = nx; a.z = nz } else a.flee = 0
        a.face = Math.atan2(a.vx, a.vz); moving = 2
      } else {
        if (rest && !a.home.water && a.kind !== 'goat') { const dx = a.x - rest.x, dz = a.z - rest.z, d = Math.hypot(dx, dz); if (d < 2.8) a.tgt = [a.x + dx / (d || 1) * 2, a.z + dz / (d || 1) * 2], a.wait = 0 }
        if (a.wait > 0) { a.wait -= dt; a.graze = Math.min(1, a.graze + dt * 2) }
        else {
          a.graze = Math.max(0, a.graze - dt * 3)
          if (!a.tgt) for (let i = 0; i < 12 && !a.tgt; i++) { const an = Math.random() * 6.3, r = Math.random() * a.home.r, x = a.home.x + Math.cos(an) * r, z = a.home.z + Math.sin(an) * r; if (a.home.on(x, z)) a.tgt = [x, z] }
          if (a.tgt) {
            const dx = a.tgt[0] - a.x, dz = a.tgt[1] - a.z, d = Math.hypot(dx, dz), sp = K.speed * a.s
            if (d < 0.2) { a.tgt = null; a.wait = 1.5 + Math.random() * 4 }
            else { const want = Math.atan2(dx, dz), da = Math.atan2(Math.sin(want - a.face), Math.cos(want - a.face)); a.face += clamp(da, -2 * dt, 2 * dt)
              if (Math.abs(da) < 0.8) { const nx = a.x + Math.sin(a.face) * sp * dt, nz = a.z + Math.cos(a.face) * sp * dt; if (a.home.on(nx, nz)) { a.x = nx; a.z = nz; moving = 1 } else { a.tgt = null; a.wait = 0.5 } } }
          } else a.wait = 1
        }
        if (a.kind === 'duck' && ball) { const d = Math.hypot(ball.x - a.x, ball.z - a.z); if (d < 3.5 && ball.y < a.y + 5) for (const q of herd) if (q.kind === 'duck' && Math.hypot(q.x - a.x, q.z - a.z) < 6) takeOff(q, ball.x, ball.z) }
      }
      if (!a.fly) a.y = groundOf(a)
      a.walk += dt * (moving === 2 ? 14 : moving ? 7 : 0)
    }
    // pose every animal and copy the parts into the instanced meshes
    for (const G of AM) {
      const T = rigOf(G.kind)
      G.list.forEach((a, i) => {
        const sw = Math.sin(a.walk), bob = a.home.water && !a.fly ? Math.sin(time * 2 + a.walk) * 0.02 : 0
        T.rig.position.set(a.x, a.y + bob, a.z); T.rig.rotation.set(0, a.face, 0); T.rig.scale.setScalar(a.s)
        const k = a.kick; T.pose.scale.set(1 + k * 0.25, 1 - k * 0.3 * Math.cos(k * 10), 1 + k * 0.25)
        T.pose.position.y = a.flee > 0 && G.kind === 'sheep' ? Math.abs(Math.sin(a.walk)) * 0.25 : 0
        for (const p of T.piv) {
          const tag = p.userData.a
          if (tag === 'leg0') p.rotation.x = sw * (G.kind === 'cow' ? 0.3 : 0.5); else if (tag === 'leg1') p.rotation.x = -sw * (G.kind === 'cow' ? 0.3 : 0.5)
          else if (tag === 'head') p.rotation.x = a.peck ? Math.sin(Math.min(1, (1 - a.peck) * 2.5) * Math.PI) * 1.3 : a.graze * 0.7 - (a.kind === 'cow' ? k * 0.4 : 0)
          else if (tag === 'tail') p.rotation.x = 0.3 + Math.sin(time * 3 + a.walk) * 0.3
          else if (tag === 'wingL') p.rotation.z = a.peck ? -0.6 - Math.sin(time * 30) * 0.6 : a.fly ? -0.4 - Math.sin(time * 28) * 1.1 : 0
          else if (tag === 'wingR') p.rotation.z = a.peck ? 0.6 + Math.sin(time * 30) * 0.6 : a.fly ? 0.4 + Math.sin(time * 28) * 1.1 : 0
        }
        T.rig.updateMatrixWorld(true)
        for (const S of G.slots) S.js.forEach((j, n) => S.m.setMatrixAt(i * S.js.length + n, T.nodes[j].matrixWorld))
        if (G.om) G.outl.forEach((j, n) => G.om.setMatrixAt(i * G.outl.length + n, outlineOf(T.nodes[j])))
        const gy = a.home.water ? WATER_Y : C.h(a.x, a.z), hgt = Math.max(0, a.y - gy), sz = KINDS[G.kind].r * a.s * 1.1 / (1 + hgt * 0.3)
        m4.makeScale(sz, 1, sz * (G.kind === 'duck' ? 1.3 : 1.4)); m4.setPosition(a.x, gy + 0.05, a.z); G.shade.setMatrixAt(i, m4)
      })
      for (const S of G.slots) S.m.instanceMatrix.needsUpdate = true
      if (G.om) G.om.instanceMatrix.needsUpdate = true
      G.shade.instanceMatrix.needsUpdate = true
    }
  }
  function hitHerd(b, real) {
    for (const a of herd) {
      if (a.fly || a.carry || b.lastPet === a) continue
      const K = KINDS[a.kind], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), r = K.r * a.s + R
      if (a.kind === 'goose' && b.mode === 'roll' && d < GOOSE_REACH * a.s + R && d > 1e-3 && Math.hypot(b.vx, b.vz) < GOOSE_SLOW) { // the goose pecks a slow ball away (only from the ball and the goose: the ace look-ahead sees the same)
        const sp = Math.hypot(b.vx, b.vz), nx = dx / d, nz = dz / d; b.vx = nx * GOOSE_KNOCK; b.vz = nz * GOOSE_KNOCK; b.vy = 0; b.lastPet = a
        if (real) { a.peck = 1; a.face = Math.atan2(nx, nz); a.tgt = null; a.wait = 1.5 }
        return { kind: 'goose', x: a.x, y: a.y + K.top * a.s, z: a.z, sp }
      }
      if (d >= r || b.y > a.y + K.top * a.s || b.y < a.y - 0.4) continue
      const nx = dx / (d || 1), nz = dz / (d || 1), vn = b.vx * nx + b.vz * nz
      if (vn >= 0) continue
      const sp = Math.hypot(b.vx, b.vz, b.vy), keep = a.kind === 'cow' ? 0.85 : a.kind === 'sheep' ? 0.5 : 0.4
      b.vx = (b.vx - 2 * vn * nx) * keep; b.vz = (b.vz - 2 * vn * nz) * keep; b.x = a.x + nx * (r + 0.02); b.z = a.z + nz * (r + 0.02); b.lastPet = a
      if (a.kind === 'cow') { b.vy = Math.max(b.vy, 9); b.mode = 'air' } // the cow is a trampoline
      else if (b.mode === 'air') b.vy = Math.min(b.vy * 0.4, 2.5)
      if (real) {
        a.kick = 1
        if (a.kind === 'sheep') for (const q of herd) if (q.kind === 'sheep' && q.home === a.home) { const ex = q.x - b.x, ez = q.z - b.z, e = Math.hypot(ex, ez) || 1, an = Math.atan2(ex / e, ez / e) + (Math.random() - 0.5) * 0.9, v = 3 + Math.random() * 1.5; q.vx = Math.sin(an) * v; q.vz = Math.cos(an) * v; q.flee = 1.3 + Math.random() * 0.6; q.tgt = null }
        if (a.kind === 'duck') for (const q of herd) if (q.kind === 'duck' && Math.hypot(q.x - a.x, q.z - a.z) < 6) takeOff(q, b.x, b.z)
        if (a.kind === 'cow') { a.wait = 2; a.tgt = null }
      }
      return { kind: a.kind, x: a.x, y: a.y + K.top * a.s, z: a.z, sp }
    }
    return null
  }

  // the goat's mouth: just under and in front of the snout, (0, -0.14, 0.56) from the head pivot (0, 0.95, 0.45); the head turns down by graze * 0.7
  const mouthZ = (a) => { const g = a.graze * 0.7; return 0.45 - 0.14 * Math.sin(g) + 0.56 * Math.cos(g) }
  function mouth(a) {
    const g = a.graze * 0.7, ly = (0.95 - 0.14 * Math.cos(g) - 0.56 * Math.sin(g)) * a.s, lz = mouthZ(a) * a.s
    return [a.x + Math.sin(a.face) * lz, a.y + ly, a.z + Math.cos(a.face) * lz]
  }
  // a ball that stopped next to the goat: it takes it a few metres further from the pin, to dry, playable rough or fairway (no stroke).
  // Returns the goat (a.carry = the trip) or null when no goat is near or no such spot exists
  function goatTake(bx, bz) {
    const a = herd.find((q) => q.kind === 'goat' && !q.carry && Math.hypot(q.x - bx, q.z - bz) < 1.5 + KINDS.goat.r * q.s)
    if (!a) return null
    const px = C.pin[0], pz = C.pin[1], d0 = Math.hypot(bx - px, bz - pz), base = Math.atan2(bz - pz, bx - px)
    const fine = (x, z) => !C.out(x, z) && !C.wet(x, z) && C.landness(x, z) >= 0.999
    for (const r of [7, 6, 8, 5]) for (const k of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const an = base + k * Math.PI / 8, x = bx + Math.cos(an) * r, z = bz + Math.sin(an) * r, sf = C.surf(x, z)
      if (!fine(x, z) || (sf !== 'rough' && sf !== 'fairway') || !okW(x, z) || Math.hypot(x - px, z - pz) < d0 + 2.5) continue
      let dry = true; for (let u = 0.2; u < 1; u += 0.2) if (!fine(bx + (x - bx) * u, bz + (z - bz) * u)) dry = false
      if (!dry) continue
      a.carry = { s: 0, t: 0, bx, bz, tx: x, tz: z }; a.tgt = null; a.flee = 0; a.wait = 0
      return a
    }
    return null
  }

  function clear() { for (const m of meshes) { m.removeFromParent(); m.dispose(); if (m.userData.own) m.material.dispose() } meshes = []; fans = []; herd = []; AM = []; M = null; cheerLeft = 0; events = [] }

  // where the groups stand: beside the landing part of each fairway and beside / behind the green, never between the tee and the pin
  function build(course, H, rand, ok, near, hole = 0) {
    clear(); C = course
    const cands = [], green = C.green, px = C.pin[0], pz = C.pin[1]
    for (const f of H.fair || []) for (let i = 0; i < f.pts.length - 1; i++) {
      const a = f.pts[i], b = f.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L
      for (let d = 0.35; d <= 0.9; d += 0.18) for (const side of [-1, 1]) {
        const off = f.w / 2 + 5.5, x = a[0] + ux * L * d - uz * side * off, z = a[1] + uz * L * d + ux * side * off
        if (Math.hypot(x, z) > 30) cands.push({ x, z, tx: ux, tz: uz, fx: uz * side, fz: -ux * side, green: false })
      }
    }
    const last = (H.fair || []).at(-1)?.pts.at(-2) || [0, 0], ax = px - last[0], az = pz - last[1], al = Math.hypot(ax, az) || 1
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a), front = -(dx * ax + dz * az) / al
      if (front > 0.35) continue // in front of the green: it would stand in the way of the approach
      let r = 2; while (r < 60 && ellD(px + dx * r, pz + dz * r, green) < 1.95 && C.landness(px + dx * (r + 4), pz + dz * (r + 4)) >= 0.999) r += 0.5 // island greens: stop where the rows behind would reach the water
      if (ellD(px + dx * r, pz + dz * r, green) < 1.15) continue
      cands.push({ x: px + dx * r, z: pz + dz * r, tx: -dz, tz: dx, fx: -dx, fz: -dz, green: true })
    }
    for (const L of C.sea ? H.land || [] : []) { // island holes: the little islands on the way, facing the green
      if (ellD(0, 0, L) < 1.2 || ellD(px, pz, L) < 1.2) continue
      const dx = px - L[0], dz = pz - L[1], d = Math.hypot(dx, dz) || 1
      cands.push({ x: L[0] + dx / d * 1.5, z: L[1] + dz / d * 1.5, tx: -dz / d, tz: dx / d, fx: dx / d, fz: dz / d, green: false })
    }
    for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [cands[i], cands[j]] = [cands[j], cands[i]] }
    cands.sort((a, b) => (b.green ? 1 : 0) - (a.green ? 1 : 0)) // one by the green first, then the fairways
    const want = 2 + Math.floor(rand() * 3), groups = [], ropes = []
    for (const c of cands) {
      if (groups.length >= want) break
      if (groups.some((g) => Math.hypot(g.x - c.x, g.z - c.z) < 12) || (c.green && (H.fair || []).length && groups.some((g) => g.green))) continue // no fairway (island holes): both sides of the green
      const people = []
      for (let row = 0; row < 2; row++) for (let i = -3; i <= 3; i++) {
        const s = 1.15 + rand() * 0.25, along = i * 1.25 + (row ? 0.62 : 0) + (rand() - 0.5) * 0.3, back = 1.4 + row * 1.25 + rand() * 0.25
        const x = c.x + c.tx * along - c.fx * back, z = c.z + c.tz * along - c.fz * back
        if (ok(x, z, 1.2) && rand() < 0.86) people.push({ x, z, s })
      }
      const rope = []
      for (let i = -4; i <= 4; i++) { const x = c.x + c.tx * i * 1.3, z = c.z + c.tz * i * 1.3; if (ok(x, z, 0.6)) rope.push([x, z]) }
      if (people.length < 4) continue
      groups.push({ ...c, people }); ropes.push(rope)
    }
    for (const g of groups) for (const p of g.people) {
      const y = C.h(p.x, p.z)
      fans.push({ x: p.x, z: p.z, y, s: p.s, face: Math.atan2(g.fx, g.fz), look: 0, ph: rand() * 6.3, hop: 0, cheer: -1, cheerK: 0, fall: -1, fx: 0, fz: 0, ox: 0, oz: 0,
        shirt: SHIRTS[Math.floor(rand() * SHIRTS.length)], skin: SKINS[Math.floor(rand() * SKINS.length)], group: g })
    }
    buildHerd(H, rand, (x, z) => near(x, z, 1.4) && !fans.some((f) => Math.hypot(f.x - x, f.z - z) < 3), hole)
    const n = fans.length
    if (!n) { step(0, 0, null); return }
    const lam = (c) => { const m = new THREE.MeshLambertMaterial({ color: c }); return m }
    M = { body: im(BALLG, lam(0xffffff), n), head: im(BALLG, lam(0xffffff), n), arm: im(BALLG, lam(0xffffff), n * 2), eye: im(BALLG, new THREE.MeshBasicMaterial({ color: 0x2a1e30 }), n * 2),
      bodyO: im(BALLG, OUTM, n), headO: im(BALLG, OUTM, n), shade: im(DISC, new THREE.MeshBasicMaterial({ color: 0x10301a, transparent: true, opacity: 0.24, depthWrite: false }), n) }
    for (const k of ['body', 'head', 'arm', 'eye', 'shade']) M[k].userData.own = true
    fans.forEach((f, i) => { M.body.setColorAt(i, col.set(f.shirt)); M.head.setColorAt(i, col.set(f.skin)); M.arm.setColorAt(i * 2, col.set(f.shirt)); M.arm.setColorAt(i * 2 + 1, col.set(f.shirt)) })
    // ropes: short white posts with a red rope between them
    const posts = ropes.flat(), segs = ropes.flatMap((r) => r.slice(1).map((p, i) => [r[i], p]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.6))
    const P = im(CYL, lam(0xf4f4f4), Math.max(1, posts.length)), S = im(CYL, lam(0xff4a4a), Math.max(1, segs.length)); P.userData.own = S.userData.own = true; P.count = posts.length; S.count = segs.length
    posts.forEach(([x, z], i) => { m4.compose(new THREE.Vector3(x, C.h(x, z) + 0.45, z), new Quaternion(), new THREE.Vector3(0.06, 0.9, 0.06)); P.setMatrixAt(i, m4) })
    segs.forEach(([a, b], i) => { const ya = C.h(a[0], a[1]) + 0.78, yb = C.h(b[0], b[1]) + 0.78, mid = new THREE.Vector3((a[0] + b[0]) / 2, (ya + yb) / 2 - 0.04, (a[1] + b[1]) / 2), dir = new THREE.Vector3(b[0] - a[0], yb - ya, b[1] - a[1]), len = dir.length()
      m4.compose(mid, new Quaternion().setFromUnitVectors(up, dir.normalize()), new THREE.Vector3(0.03, len, 0.03)); S.setMatrixAt(i, m4) })
    step(0, 0, null)
  }

  // dt = game seconds; ball = the ball (they turn to watch it while it moves); rest = where it lies (they make room for the golfer)
  function step(dt, time, ball, rest) {
    if (herd.length) stepHerd(dt, time, ball, rest)
    if (!M) return
    if (cheerLeft > 0) cheerLeft -= dt
    fans.forEach((f, i) => {
      // watch the ball
      let want = 0
      if (ball) { const a = Math.atan2(ball.x - f.x, ball.z - f.z) - f.face; want = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1, 1) }
      f.look += (want - f.look) * (1 - Math.exp(-4 * dt))
      // make room when the ball lies right next to them
      let wx = 0, wz = 0
      if (rest) { const dx = f.x - rest.x, dz = f.z - rest.z, d = Math.hypot(dx, dz); if (d < 2.6) { wx = dx / (d || 1) * (2.6 - d); wz = dz / (d || 1) * (2.6 - d) } }
      f.ox += (wx - f.ox) * (1 - Math.exp(-3 * dt)); f.oz += (wz - f.oz) * (1 - Math.exp(-3 * dt))
      let hop = Math.max(0, Math.sin(time * 1.3 + f.ph)) * 0.015, arm = 0.12 + Math.sin(time * 1.7 + f.ph) * 0.05, wave = 0, tilt = 0, sq = 1
      if (f.cheer >= 0) {
        f.cheer += dt; const c = f.cheer - f.delay
        if (c > 0) { const k = f.cheerK * clamp(1 - (c - 1.4) / 0.6, 0, 1); hop = Math.abs(Math.sin(c * 8.5)) * 0.55 * k; arm = 0.12 + 2.6 * Math.min(1, c * 5) * Math.min(1, k * 1.5); wave = Math.sin(c * 16) * 0.35 * k; sq = 1 + Math.sin(c * 17) * 0.06 * k }
        if (c > 2) f.cheer = -1
      }
      if (f.fall >= 0) { // knocked over backwards, lies a moment kicking, gets up
        f.fall += dt; const u = f.fall
        tilt = u < 0.22 ? ease(u / 0.22) * 1.5 : u < 1.35 ? 1.5 + Math.sin((u - 0.22) * 20) * 0.04 * (1.35 - u) : u < 1.95 ? 1.5 * (1 - ease((u - 1.35) / 0.6)) : 0
        arm = u < 1.35 ? 1.6 + Math.sin(u * 22) * 0.5 : arm; hop = 0
        if (u > 1.95) f.fall = -1
      }
      qFace.setFromAxisAngle(up, f.face + f.look * (f.fall >= 0 ? 0 : 0.8))
      if (tilt > 0) { axis.set(f.fz, 0, -f.fx).normalize(); qFall.setFromAxisAngle(axis, tilt); rig.quaternion.multiplyQuaternions(qFall, qFace) } else rig.quaternion.copy(qFace)
      rig.position.set(f.x + f.ox, f.y, f.z + f.oz); rig.scale.setScalar(f.s)
      pose.position.y = hop; pose.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))
      shL.rotation.set(0, 0, -arm - wave); shR.rotation.set(0, 0, arm - wave)
      rig.updateMatrixWorld(true)
      M.body.setMatrixAt(i, body.matrixWorld); M.head.setMatrixAt(i, head.matrixWorld)
      M.bodyO.setMatrixAt(i, outlineOf(body))
      M.headO.setMatrixAt(i, outlineOf(head))
      M.arm.setMatrixAt(i * 2, armL.matrixWorld); M.arm.setMatrixAt(i * 2 + 1, armR.matrixWorld)
      M.eye.setMatrixAt(i * 2, eyeL.matrixWorld); M.eye.setMatrixAt(i * 2 + 1, eyeR.matrixWorld)
      m4.makeScale(0.55 * f.s * (1 - hop * 0.6), 1, 0.55 * f.s * (1 - hop * 0.6)); m4.setPosition(f.x + f.ox + (tilt > 0 ? f.fx * tilt * 0.5 : 0), f.y + 0.04, f.z + f.oz + (tilt > 0 ? f.fz * tilt * 0.5 : 0)); M.shade.setMatrixAt(i, m4)
    })
    for (const k in M) M[k].instanceMatrix.needsUpdate = true
  }
  const om = new Matrix4(), os = new Matrix4().makeScale(1.1, 1.07, 1.1)
  const outlineOf = (o) => om.copy(o.matrixWorld).multiply(os)

  // a nice shot: everyone jumps with their arms up (k = how big, 0..1)
  function cheer(k = 1) {
    for (const f of fans) if (f.fall < 0) { f.cheer = 0; f.cheerK = Math.max(0.5, k) * (0.8 + Math.random() * 0.3); f.delay = Math.random() * 0.25 }
    cheerLeft = 2
    return fans.length > 0
  }

  // the ball against the fans. real = false: only bounces the ball (the look-ahead of the ace cam)
  function hit(b, real) {
    if (herd.length) { const e = hitHerd(b, real); if (e) return e }
    for (const f of fans) {
      if (f.fall >= 0 || b.lastFan === f) continue
      const x = f.x + f.ox, z = f.z + f.oz, dx = b.x - x, dz = b.z - z, d = Math.hypot(dx, dz), r = FAN.r * f.s + R
      if (d >= r || b.y > f.y + FAN.top * f.s || b.y < f.y - 0.5) continue
      const nx = dx / (d || 1), nz = dz / (d || 1), vn = b.vx * nx + b.vz * nz
      if (vn >= 0) continue
      const sp = Math.hypot(b.vx, b.vz)
      b.vx = (b.vx - 2 * vn * nx) * 0.45; b.vz = (b.vz - 2 * vn * nz) * 0.45; b.x = x + nx * (r + 0.02); b.z = z + nz * (r + 0.02); b.lastFan = f
      if (b.mode === 'air') b.vy = Math.min(b.vy * 0.4, 2)
      if (real) { f.fall = 0; f.cheer = -1; const l = sp || 1; f.fx = -nx; f.fz = -nz; if (l < 0.01) { f.fx = Math.sin(f.face); f.fz = Math.cos(f.face) } }
      return { kind: 'fan', x, y: f.y + 1.2 * f.s, z, sp }
    }
    return null
  }
  const drain = () => { const e = events; events = []; return e } // ducks that took off on their own (the ball flew close)
  return { build, step, cheer, hit, clear, drain, goatTake, mouth, get count() { return fans.length }, fans: () => fans, herd: () => herd, root }
}
