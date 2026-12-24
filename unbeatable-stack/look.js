// Surfaces and drawing-only details for the first place (try/opus56-look). Nothing here touches the physics outline:
// details lie on the front cap or inside the silhouette.
import * as THREE from './vendor/three.module.min.js'

// Procedural surfaces in object space (no image files, no UVs). lkH = height for the bump, lkC = colour.
const COMMON = `
varying vec3 vLk; uniform vec3 lkA; uniform vec3 lkB; uniform float lkS;
float lkHash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float lkN(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(lkHash(i),lkHash(i+vec3(1,0,0)),f.x),mix(lkHash(i+vec3(0,1,0)),lkHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(lkHash(i+vec3(0,0,1)),lkHash(i+vec3(1,0,1)),f.x),mix(lkHash(i+vec3(0,1,1)),lkHash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float lkBand(float x,float a,float b){ float w=fwidth(x)+0.002; return smoothstep(a-w,a+w,x)*(1.0-smoothstep(b-w,b+w,x)); }
`
const KIND = {
  woodz: { h: `return lkN(vec3(p.x*20.0,p.y*20.0,p.z*1.6)+lkS)*0.003;`,
    c: `float f=lkN(vec3(p.x*14.0,p.y*26.0,p.z*1.2)+lkS); c=mix(lkA,lkB,f*0.55);` },
  wood: { h: `float g=lkN(vec3(p.x*1.6,p.y*22.0,p.z*22.0)+lkS); return g*0.006;`,
    c: `float r=lkN(vec3(p.x*0.7,p.y*5.0,p.z*5.0)+lkS); float ring=0.5+0.5*sin((r*5.0+p.z*3.0+p.y*2.0)*6.283); float f=lkN(vec3(p.x*3.0,p.y*40.0,p.z*40.0)+lkS);
        c=mix(lkA,lkB,ring*0.55+f*0.35);` },
  card: { h: `return lkN(p*vec3(30.0,60.0,30.0))*0.0012;`,
    c: `float f=lkN(p*vec3(26.0,70.0,26.0)+lkS); float m=lkN(p*3.0+lkS); c=mix(lkA,lkB,f*0.22+m*0.18);` },
  brick: { h: `float a=lkN(p*15.0+lkS), b=lkN(p*34.0+lkS); return a*0.006+b*0.005-smoothstep(0.8,0.9,lkN(p*38.0-lkS))*0.006;`,
    c: `float a=lkN(p*7.0+lkS), b=lkN(p*30.0+lkS); c=mix(lkA,lkB,a*0.6+b*0.35); c*=1.0-0.22*smoothstep(0.8,0.9,lkN(p*38.0-lkS));
        float mo=smoothstep(0.62,0.72,lkN(p*vec3(5.0,8.0,5.0)+lkS*3.0))*smoothstep(0.1,0.19,abs(p.y)); c=mix(c,vec3(0.72,0.66,0.60),mo*0.75);` },
  cloth: { h: `return (sin(p.x*165.0)*sin(p.y*165.0))*0.0016+lkN(p*8.0)*0.01;`,
    c: `float s=max(lkBand(fract(p.x/0.1267+0.5),0.42,0.58),0.0); float t=lkBand(fract(p.y/0.107),0.42,0.58); c=mix(lkA,lkB,(s+t)*0.42); c*=0.96+0.08*lkN(p*22.0);` },
  gingham: { h: `return (sin(p.x*150.0)*sin(p.y*150.0))*0.0014;`,
    c: `float s=step(0.5,fract(p.x/0.26)), t=step(0.5,fract(p.y/0.26)); c=mix(lkA,lkB,(s+t)*0.5); c*=0.95+0.1*lkN(p*30.0);` },
  pages: { h: `return lkN(vec3(p.x*2.0,p.y*120.0,p.z*2.0))*0.006;`,
    c: `c=mix(lkA,lkB,smoothstep(0.35,0.8,lkN(vec3(p.x*1.5,p.y*110.0,p.z*1.5))));` },
  leather: { h: `return lkN(p*42.0)*0.004;`, c: `c=mix(lkA,lkB,lkN(p*9.0+lkS)*0.5);` },
  ball: { h: `return -0.012*(1.0-smoothstep(0.0,0.012,abs(abs(p.y)-0.215)))*1.0;`,
    c: `c=mix(lkA,lkB,lkBand(abs(p.y),0.215,0.262));` },
  mug: { h: `return lkN(vec3(0.0,p.y*16.0,0.0))*0.004;`,
    c: `c=mix(lkA,lkB,max(lkBand(p.y,0.13,0.21),lkBand(p.y,0.235,0.255)));` },
}
const cache = {}
export function surf(kind, a, b, seed = 0, extra = {}) {
  const key = [kind, a, b, seed, JSON.stringify(extra)].join()
  if (cache[key]) return cache[key]
  const m = new THREE.MeshPhysicalMaterial(Object.assign({ color: 0xffffff, roughness: 0.7, metalness: 0, envMapIntensity: 0.7 }, extra))
  const K = KIND[kind], A = new THREE.Color(a), B = new THREE.Color(b)
  m.onBeforeCompile = (s) => {
    s.uniforms.lkA = { value: A }; s.uniforms.lkB = { value: B }; s.uniforms.lkS = { value: seed * 7.31 }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLk = position;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + COMMON + `float lkH(vec3 p){ ${K.h} }\nvec3 lkC(vec3 p){ vec3 c; ${K.c} return c; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= lkC(vLk);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 px=dFdx(vLk), py=dFdy(vLk); float h0=lkH(vLk); vec2 dh=vec2(lkH(vLk+px)-h0, lkH(vLk+py)-h0);
          vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection;
          normal=normalize(abs(det)*normal-sign(det)*(dh.x*r1+dh.y*r2)); }`)
  }
  m.customProgramCacheKey = () => 'lk-' + kind
  return (cache[key] = m)
}

const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
const flat = {}
const ink = (c, extra = {}) => flat[c] || (flat[c] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.75, envMapIntensity: 0.6 }, extra)))
const Z = 0.25

// Body material per object; v = place in the tower, so two boxes never look identical.
const BODY = {
  box: (v) => surf('card', 0xcf9a62, 0xa8713f, v, { roughness: 0.85 }),
  ball: () => surf('ball', 0xe8263f, 0xfff3df, 0, { roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  brick: (v) => surf('brick', 0xc9573a, 0xa8432b, v, { roughness: 0.92 }),
  cup: () => surf('mug', 0xfffaf0, 0x2f6fb0, 0, { roughness: 0.22, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
  cushion: () => surf('cloth', 0x8d62d6, 0xe2cdfb, 0, { roughness: 0.95, sheen: 1, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xc9a8ff) }),
}
export const bodyMat = (type, v) => BODY[type] ? BODY[type](v) : null

// Details of part i. H = { clayGeo, moved }. Returns meshes; `replace` means the plain body is not drawn.
const geo = {}
const G = (k, f) => geo[k] || (geo[k] = f())
export function dress(type, i, H) {
  const out = [], put = (key, make, mat, shadow = false) => { const m = new THREE.Mesh(G(type + i + key, make), mat); m.castShadow = shadow; m.receiveShadow = true; out.push(m) }
  const slab = (x0, x1, y0, y1, d, z, o = {}) => () => H.moved(H.clayGeo(rect(x0, x1, y0, y1), Object.assign({ b: 0.004, depth: d, rc: 0.004, segs: 2 }, o)), 0, 0, z)
  if (type === 'box') {
    const tape = ink(0xe9cf9a, { roughness: 0.35 }), pr = ink(0x5d3a1c)
    put('tapeF', slab(-0.075, 0.075, 0.2, 0.312, 0.012, Z), tape)
    put('tapeT', slab(-0.075, 0.075, 0.3, 0.324, 0.44, 0), tape)
    for (const [k, x] of [['a', 0.27], ['b', 0.345]]) { // this way up
      put('arS' + k, slab(x - 0.009, x + 0.009, -0.26, -0.2, 0.006, Z), pr)
      put('arH' + k, () => H.moved(H.clayGeo([[x - 0.028, -0.205], [x + 0.028, -0.205], [x, -0.165]], { b: 0.002, depth: 0.006, rc: 0, segs: 1 }), 0, 0, Z), pr)
    }
    put('arL', slab(0.235, 0.38, -0.278, -0.268, 0.006, Z), pr)
    ;[0.02, 0.008, 0.014, 0.006, 0.02, 0.008].reduce((x, w, j) => { put('bar' + j, slab(x, x + w, -0.27, -0.2, 0.006, Z, { b: 0.001, rc: 0 }), pr); return x + w + 0.009 }, -0.365)
  } else if (type === 'book') {
    const cover = surf('leather', 0x2f62c4, 0x1f4796, 1, { roughness: 0.5 }), pages = surf('pages', 0xfff6df, 0xd9c49a, 0, { roughness: 0.9 }), gold = ink(0xe0b04a, { metalness: 0.6, roughness: 0.35 })
    put('top', slab(-0.6, 0.6, 0.08, 0.12, 0.54, 0, { b: 0.014, rc: 0.01, segs: 4 }), cover, true)
    put('bot', slab(-0.6, 0.6, -0.12, -0.08, 0.54, 0, { b: 0.014, rc: 0.01, segs: 4 }), cover, true)
    put('spine', slab(-0.6, -0.535, -0.12, 0.12, 0.54, 0, { b: 0.025, rc: 0.02, segs: 4 }), cover, true)
    put('pages', slab(-0.55, 0.575, -0.085, 0.085, 0.49, 0, { b: 0.008 }), pages, true)
    put('rib', slab(-0.38, -0.335, -0.1, 0.082, 0.012, Z + 0.003), ink(0xd8344a))
    for (const y of [-0.07, 0.07]) put('g' + y, slab(-0.596, -0.54, y - 0.007, y + 0.007, 0.012, 0.268), gold)
  } else if (type === 'cushion') {
    const cord = ink(0xf6e7c8), n = 0.19
    for (const y of [-0.122, 0.122]) put('cord' + y, () => { const g = new THREE.CylinderGeometry(0.014, 0.014, n * 2 - (i === 1 ? 0 : 0.05), 10); g.rotateZ(Math.PI / 2); g.translate(i === 1 ? 0 : (i ? -0.025 : 0.025), y, Z - 0.012); return g }, cord)
    if (i !== 1) { const s = i ? 1 : -1; put('cordE', () => { const g = new THREE.CylinderGeometry(0.014, 0.014, 0.24, 10); g.translate(s * 0.14, 0, Z - 0.012); return g }, cord) }
  }
  return out
}
export const replaces = (type) => type === 'book'
export const FACE_Z = { book: 0.0 }

// Kitchen stand: a grained maple board with a juice groove on a walnut block, a gingham runner in one draped sheet.
export function kitchen(W, H) {
  const h = W / 2, g = new THREE.Group()
  const maple = surf('wood', 0xd9a05e, 0xa9692f, 2, { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }), walnut = surf('wood', 0x7a4526, 0x47230f, 5, { roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.35 })
  const add = (geom, mat, z = 0, shadow = true) => { const m = new THREE.Mesh(geom, mat); m.position.z = z; m.castShadow = shadow; m.receiveShadow = true; g.add(m); return m }
  const block = (x0, x1, y0, y1, dz, mat, z = 0, rc = 0.04, b = 0.04) => add(H.clayGeo(rect(x0, x1, y0, y1), { b, depth: dz, rc, segs: 5 }), mat, z)
  block(-h, h, -0.16, 0, 1.2, maple, 0, [0.06, 0.06, 0, 0], 0.03)
  const groove = ink(0x7d4a22)
  for (const z of [0.47, -0.47]) add(new THREE.BoxGeometry(W - 0.42, 0.004, 0.03), groove, z, false).position.y = 0.0015
  for (const sx of [-1, 1]) { const m = add(new THREE.BoxGeometry(0.03, 0.004, 0.97), groove, 0, false); m.position.set(sx * (h - 0.21), 0.0015, 0) }
  block(-h, h, -0.42, -0.175, 1.7, walnut, -0.25, [0.05, 0.05, 0.03, 0.03])
  add(new THREE.BoxGeometry(W - 0.08, 0.03, 1.1), ink(0x2a140a), 0, false).position.y = -0.17
  const w = W - 0.5, c = new THREE.PlaneGeometry(w, 0.95, 120, 24), p = c.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - 0.475, k = -y / 0.95 // folds open toward the hem
    p.setXYZ(i, x, y - 0.2 - 0.02 * k * Math.cos(x * 9), 0.625 + 0.012 + k * 0.05 * (Math.sin(x * 9) + 0.4 * Math.sin(x * 21 + 1))) }
  c.computeVertexNormals()
  add(c, surf('gingham', 0xfff8ec, 0xd22f3f, 0, { roughness: 0.95, side: THREE.DoubleSide }), 0)
  for (const sx of [-1, 1]) block(sx * (h - 0.13) - 0.1, sx * (h - 0.13) + 0.1, -5, -0.42, 0.24, walnut, 0.3)
  return { group: g, topMat: surf('woodz', 0xd9a05e, 0xa9692f, 3, { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }) }
}
