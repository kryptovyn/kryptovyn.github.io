// Squeeze Lift: the lift doors close in a few seconds; drag the people waiting outside into the lift.
// Everyone is a soft-ish physics body (planck.js 2D, drawn in 3D seen from the side). They squash when pressed.
// Floor after floor more people come, and stranger ones (sumo, giraffe, piano, cow); miss the floor's count and the run ends.
import * as THREE from './vendor/three.module.min.js'
import * as pl from './vendor/planck.js'

export const V = (x, y) => new pl.Vec2(x, y)
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const rnd = (a, b) => a + Math.random() * (b - a)
export const pick = (list) => list[Math.floor(Math.random() * list.length)]

// ---------------------------------------------------------------- passengers
// shape: list of fixtures in metres around the body centre (y up). pts: score. from: first floor it can come.
// Kinds differ in size and shape, so each floor is a new packing puzzle.
const SKIN = [0xffd2ad, 0xf1b48a, 0xc98e62, 0x8d5a3b, 0xffe0c4]
export const KINDS = {
  person: { pts: 10, from: 1, fx: [['box', 0.26, 0.78]], w: 1 },
  kid: { pts: 8, from: 1, fx: [['box', 0.22, 0.52]], w: 0.8 },
  grandma: { pts: 12, from: 1, fx: [['box', 0.27, 0.66]], w: 0.8 },
  dog: { pts: 10, from: 2, fx: [['box', 0.38, 0.25]], w: 0.6 },
  cat: { pts: 8, from: 2, fx: [['box', 0.28, 0.2]], w: 0.5 },
  penguin: { pts: 15, from: 2, fx: [['circle', 0.42, 0, 0]], w: 0.5 },
  chef: { pts: 25, from: 3, fx: [['box', 0.28, 0.8], ['box', 0.42, 0.05, 0.35, 0.55]], w: 0.6 },
  bride: { pts: 35, from: 3, fx: [['box', 0.34, 0.8], ['box', 0.26, 0.26, 0, 1.06]], w: 0.5 },
  sumo: { pts: 40, from: 3, fx: [['circle', 0.78, 0, 0]], w: 0.6 },
  robot: { pts: 30, from: 4, fx: [['box', 0.4, 0.7]], w: 0.5 },
  snowman: { pts: 30, from: 4, fx: [['circle', 0.42, 0, -0.35], ['circle', 0.3, 0, 0.3], ['circle', 0.2, 0, 0.75]], w: 0.4 },
  astronaut: { pts: 30, from: 5, fx: [['circle', 0.6, 0, 0]], w: 0.4 },
  baller: { pts: 30, from: 5, fx: [['box', 0.26, 1.03]], w: 0.5 },
  bear: { pts: 35, from: 6, fx: [['circle', 0.7, 0, 0]], w: 0.4 },
  courier: { pts: 30, from: 6, fx: [['box', 0.27, 0.8], ['box', 0.34, 0.44, 0.5, -0.1]], w: 0.4 },
  giraffe: { pts: 50, from: 7, fx: [['box', 0.3, 1.3]], w: 0.35 },
  cow: { pts: 45, from: 8, fx: [['box', 0.75, 0.48]], w: 0.35 },
  piano: { pts: 60, from: 9, fx: [['box', 0.75, 0.55]], w: 0.3 },
}

// ---------------------------------------------------------------- mesh helpers (flat colours)
const M = {}
const mat = (c) => (M[c] ??= new THREE.MeshLambertMaterial({ color: c }))
const boxM = (w, h, d, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); return m }
const ballM = (r, c, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m }
const cylM = (r, h, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), mat(c)); m.position.set(x, y, z); return m }
const coneM = (r, h, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), mat(c)); m.position.set(x, y, z); return m }
// Two googly eyes; `look` turns them into >< when squashed.
function eyes(g, x, y, z, s = 1) {
  const list = []
  for (const side of [-1, 1]) {
    const w = ballM(0.09 * s, 0xffffff, x + side * 0.1 * s, y, z, 1, 1, 0.6)
    const p = ballM(0.045 * s, 0x15102b, x + side * 0.1 * s + 0.02 * s, y, z + 0.05 * s)
    g.add(w, p); list.push({ w, p })
  }
  return list
}
const SHIRTS = [0xff5d5d, 0x4a90e2, 0xffc145, 0x34c759, 0xb06cff, 0xff8fb1, 0x2ee6a6, 0xff8a3d]
// Each kind's look, built around the body centre to match its fixtures.
export function buildLook(kind) {
  const g = new THREE.Group(), skin = pick(SKIN), shirt = pick(SHIRTS)
  let face = null, shh = null, hand = null
  const human = (hw, hh, top = shirt, legs = 0x3b3f6b) => {
    g.add(boxM(hw * 2, hh * 1.1, 0.5, top, 0, hh * 0.35))
    g.add(boxM(hw * 1.8, hh * 0.9, 0.46, legs, 0, -hh * 0.55))
    g.add(ballM(hw * 0.95, skin, 0, hh * 1.05, 0))
    face = eyes(g, 0, hh * 1.08, hw * 0.8, hw * 2.2)
    // a finger on the lips, shown on the floors just before the party ("shh")
    shh = new THREE.Group(); shh.add(boxM(0.055, 0.2, 0.055, skin, 0, 0.06, 0), ballM(0.075, skin, 0, -0.07, 0)); shh.position.set(0, hh * 0.86, hw * 1.12); shh.visible = false; g.add(shh)
    hand = { x: hw + 0.06, y: hh * 0.1 }
  }
  switch (kind) {
    case 'person': human(0.26, 0.6); g.add(ballM(0.24, 0x3a2a1a, 0, 0.78, -0.05, 1, 0.6, 1)); break
    case 'kid': human(0.22, 0.4, pick(SHIRTS), 0x4a90e2); g.add(coneM(0.12, 0.2, 0xff5d5d, 0, 0.72, 0)); break
    case 'grandma': human(0.27, 0.5, 0xb06cff, 0x6b4a8a); g.add(ballM(0.2, 0xdddddd, 0, 0.78, -0.1)); g.add(cylM(0.03, 1, 0x8a5a33, 0.38, -0.15, 0.1)); break
    case 'dog': g.add(boxM(0.76, 0.36, 0.42, 0xd99a5b, 0, 0)); g.add(ballM(0.2, 0xd99a5b, 0.38, 0.14, 0)); g.add(boxM(0.08, 0.2, 0.08, 0x8a5a33, 0.42, 0.34, 0)); face = eyes(g, 0.45, 0.18, 0.15, 1.2); g.add(boxM(0.1, 0.24, 0.1, 0xd99a5b, -0.4, 0.15, 0)); break
    case 'cat': g.add(boxM(0.56, 0.3, 0.34, 0x555566, 0, -0.03)); g.add(ballM(0.17, 0x555566, 0.28, 0.12, 0)); g.add(coneM(0.06, 0.12, 0x555566, 0.22, 0.32, 0)); g.add(coneM(0.06, 0.12, 0x555566, 0.34, 0.32, 0)); face = eyes(g, 0.32, 0.14, 0.12, 1); break
    case 'penguin': g.add(ballM(0.42, 0x34467a, 0, 0, 0, 1, 1.05, 0.9)); g.add(ballM(0.3, 0xffffff, 0, -0.04, 0.16, 1, 1.1, 0.7)); g.add(coneM(0.06, 0.16, 0xffa53a, 0, 0.14, 0.42).rotateX(Math.PI / 2)); face = eyes(g, 0, 0.24, 0.32, 1.3); break
    case 'chef': human(0.28, 0.62, 0xffffff, 0x333344); g.add(cylM(0.2, 0.3, 0xffffff, 0, 1.0, 0)); g.add(boxM(0.84, 0.06, 0.5, 0xcccccc, 0.35, 0.55)); g.add(ballM(0.18, 0xff8a3d, 0.5, 0.68, 0)); break
    case 'bride': human(0.34, 0.6, 0xffffff, 0xffffff); g.add(boxM(0.5, 0.18, 0.4, 0xfff4fb, 0, 0.88)); g.add(boxM(0.38, 0.16, 0.32, 0xffd1e8, 0, 1.05)); g.add(boxM(0.26, 0.16, 0.24, 0xfff4fb, 0, 1.21)); g.add(ballM(0.05, 0xff4f8b, 0, 1.33)); break
    case 'sumo': g.add(ballM(0.78, skin, 0, 0, 0, 1, 1, 0.85)); g.add(boxM(1.2, 0.22, 0.75, 0x2a2a7a, 0, -0.38)); g.add(ballM(0.12, 0x111111, 0, 0.8, -0.1)); face = eyes(g, 0, 0.35, 0.62, 2); break
    case 'robot': g.add(boxM(0.8, 1.0, 0.5, 0x9aa6b8, 0, -0.15)); g.add(boxM(0.6, 0.4, 0.46, 0xc0cad8, 0, 0.5)); g.add(cylM(0.02, 0.24, 0x555555, 0, 0.82)); g.add(ballM(0.05, 0xff4f4f, 0, 0.95)); face = eyes(g, 0, 0.52, 0.24, 1.6); break
    case 'snowman': g.add(ballM(0.42, 0xffffff, 0, -0.35)); g.add(ballM(0.3, 0xffffff, 0, 0.3)); g.add(ballM(0.2, 0xffffff, 0, 0.75)); g.add(coneM(0.04, 0.2, 0xff8a3d, 0, 0.73, 0.22).rotateX(Math.PI / 2)); g.add(cylM(0.16, 0.2, 0x222222, 0, 0.98)); face = eyes(g, 0, 0.8, 0.17, 1); break
    case 'astronaut': g.add(ballM(0.6, 0xf2f2f2, 0, 0)); g.add(ballM(0.38, 0x2a3a6a, 0, 0.12, 0.3, 1, 0.8, 0.6)); g.add(ballM(0.1, 0x8fd8ff, -0.12, 0.22, 0.48)); face = eyes(g, 0, 0.1, 0.5, 1.5); break
    case 'baller': human(0.26, 0.86, 0xff8a3d, 0xff8a3d); g.add(ballM(0.16, 0xe06a1a, 0.34, 0.2, 0.1)); break
    case 'bear': g.add(ballM(0.7, 0x9a6a3a, 0, 0)); g.add(ballM(0.18, 0x9a6a3a, -0.45, 0.58)); g.add(ballM(0.18, 0x9a6a3a, 0.45, 0.58)); g.add(ballM(0.22, 0xe8c9a0, 0, 0.0, 0.58, 1, 0.8, 0.5)); face = eyes(g, 0, 0.28, 0.6, 1.8); break
    case 'courier': human(0.27, 0.62, 0x6b4a2a, 0x3b3f6b); g.add(boxM(0.68, 0.88, 0.6, 0xc78a4a, 0.5, -0.1)); g.add(boxM(0.7, 0.06, 0.62, 0xe8b070, 0.5, 0.2)); break
    case 'giraffe': g.add(boxM(0.6, 1.2, 0.5, 0xf2c14e, 0, -0.75)); g.add(boxM(0.3, 1.4, 0.3, 0xf2c14e, 0.05, 0.55)); g.add(boxM(0.5, 0.28, 0.32, 0xf2c14e, 0.18, 1.22)); for (let i = 0; i < 6; i++) g.add(ballM(0.07, 0xa0602a, rnd(-0.2, 0.2), rnd(-1.2, 1), 0.26, 1, 1, 0.3)); g.add(cylM(0.03, 0.16, 0xa0602a, 0, 1.42)); face = eyes(g, 0.24, 1.26, 0.17, 1); break
    case 'cow': g.add(boxM(1.5, 0.7, 0.6, 0xffffff, 0, 0.05)); for (let i = 0; i < 4; i++) g.add(ballM(0.15, 0x222222, rnd(-0.6, 0.5), rnd(-0.1, 0.3), 0.31, 1, 1, 0.2)); g.add(boxM(0.42, 0.4, 0.5, 0xffffff, 0.82, 0.25)); g.add(boxM(0.2, 0.16, 0.5, 0xffb6c1, 0.98, 0.14)); for (const x of [-0.55, 0.5]) g.add(boxM(0.14, 0.3, 0.5, 0xffffff, x, -0.38)); face = eyes(g, 0.86, 0.4, 0.26, 1.2); break
    case 'piano': g.add(boxM(1.5, 0.9, 0.6, 0x4a3f6e, 0, 0.05)); g.add(boxM(1.54, 0.06, 0.64, 0xd4a63a, 0, 0.52)); g.add(boxM(0.5, 0.3, 0.02, 0x6b5f94, -0.35, 0.25, 0.31)); g.add(boxM(1.4, 0.1, 0.25, 0xffffff, 0, 0.0, 0.32)); for (let i = 0; i < 9; i++) g.add(boxM(0.06, 0.05, 0.12, 0x111111, -0.6 + i * 0.15, 0.06, 0.4)); for (const x of [-0.65, 0.65]) g.add(boxM(0.1, 0.22, 0.4, 0x4a3f6e, x, -0.45)); break
  }
  return { group: g, face, shh, hand }
}

// Party things a guest carries (a balloon on a string or a wrapped present): only people with hands.
const PASTEL = [0xff8fb1, 0x8fd8ff, 0xffd23f, 0x9be38a, 0xc9a2ff]
export function partyProp(look) {
  if (!look.hand) return
  const { x, y } = look.hand, c = pick(PASTEL)
  if (Math.random() < 0.5) { look.group.add(cylM(0.012, 0.9, 0xeeeeee, x, y + 0.45, 0.1)); look.group.add(ballM(0.2, c, x, y + 1.0, 0.1, 1, 1.15, 1)) }
  else { look.group.add(boxM(0.3, 0.26, 0.3, c, x + 0.05, y - 0.05, 0.2)); look.group.add(boxM(0.06, 0.27, 0.31, 0xffffff, x + 0.05, y - 0.05, 0.2)); look.group.add(boxM(0.31, 0.06, 0.31, 0xffffff, x + 0.05, y - 0.05, 0.2)) }
}
// The lift operator: that's you. Stands in the corner the whole time; the party at the top is for them.
export function operatorLook() {
  const g = new THREE.Group(), hw = 0.24, hh = 0.55
  g.add(boxM(hw * 2, hh * 1.1, 0.5, 0x2a4a9a, 0, hh * 0.35)); g.add(boxM(hw * 1.8, hh * 0.9, 0.46, 0x1a2a5a, 0, -hh * 0.55))
  g.add(ballM(hw * 0.95, 0xf1b48a, 0, hh * 1.05, 0)); const face = eyes(g, 0, hh * 1.08, hw * 0.8, hw * 2.2)
  g.add(cylM(0.25, 0.12, 0x2a4a9a, 0, hh * 1.32, 0)); g.add(boxM(0.36, 0.04, 0.3, 0x111a3a, 0.12, hh * 1.27, 0.1))
  g.add(boxM(0.12, 0.08, 0.02, 0xffd23f, -0.1, hh * 0.6, 0.26))
  const hat = coneM(0.16, 0.34, 0xff4f8b, 0, hh * 1.55, 0); hat.visible = false; g.add(hat)
  return { group: g, face, hat }
}

// ---------------------------------------------------------------- the lift and the landing
// x: the lift's inside is 0..W, the landing W..W + LAND. Doors: one panel that slides down over the doorway.
export const LIFT = { H: 3.0, LAND: 4.6, spawnX: 0 }
export function makeWorld(W) {
  const world = new pl.World({ gravity: V(0, -22) })
  const ground = world.createBody()
  ground.createFixture(new pl.Box(W / 2 + LIFT.LAND / 2 + 1, 0.25, V((W + LIFT.LAND) / 2, -0.25)), { friction: 0.9 })
  ground.createFixture(new pl.Box(0.2, LIFT.H / 2 + 0.4, V(-0.2, LIFT.H / 2)), { friction: 0.4 })
  ground.createFixture(new pl.Box(W / 2 + 0.2, 0.15, V(W / 2, LIFT.H + 0.15)), { friction: 0.4 })
  // the far end of the landing: a wall so nobody walks off the screen
  ground.createFixture(new pl.Box(0.2, 4, V(W + LIFT.LAND + 0.2, 4)), { friction: 0.4 })
  const door = world.createBody({ type: 'kinematic', position: V(W + 0.1, LIFT.H * 1.5) })
  door.createFixture(new pl.Box(0.1, LIFT.H / 2), { friction: 0.2 })
  door.isDoor = true
  return { world, ground, door }
}
export function addPassenger(world, kind, x, y, squish) {
  const k = KINDS[kind], s = 1 - squish
  const body = world.createBody({ type: 'dynamic', position: V(x, y), angularDamping: 2.5, linearDamping: 0.3 })
  for (const f of k.fx) {
    const shape = f[0] === 'box' ? new pl.Box(f[1] * s, f[2] * s, V((f[3] || 0) * s, (f[4] || 0) * s)) : new pl.Circle(V((f[2] || 0) * s, (f[3] || 0) * s), f[1] * s)
    body.createFixture(shape, { density: kind === 'piano' || kind === 'cow' ? 3 : kind === 'sumo' ? 2.2 : 1, friction: 0.55, restitution: 0.05 })
  }
  return body
}
