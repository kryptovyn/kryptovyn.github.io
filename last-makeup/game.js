// 마지막 화장 / Last Makeup: the first body. Tap = next line, drag on the face = wipe (cloth) or cover (puff).
// Rules and numbers: BALANCE.md. Words: ui.js (menus) and story/grandmother.js (lines).
'use strict';
(() => {
const $ = id => document.getElementById(id);
const S = window.STORY, U = window.UI;

// The bodies (night one: three, night two: one so far): one table drives every body (pictures, the five places, the clock).
// ZONES: the five places on each face, in the 1024 x 1024 face picture (tools/zones_check.py <body> draws them over the wounds).
const ZONES = {
 "grandma": [
  {"id": "forehead", "x": 462, "y": 304, "rx": 158, "ry": 82},
  {"id": "eye", "x": 664, "y": 498, "rx": 60, "ry": 70},
  {"id": "cheek", "x": 392, "y": 500, "rx": 64, "ry": 104},
  {"id": "lip", "x": 506, "y": 618, "rx": 96, "ry": 46},
  {"id": "neck", "x": 515, "y": 776, "rx": 152, "ry": 114}
 ],
 "bride": [
  {"id": "forehead", "x": 512, "y": 282, "rx": 196, "ry": 76},
  {"id": "eye", "x": 666, "y": 478, "rx": 68, "ry": 92},
  {"id": "cheek", "x": 405, "y": 482, "rx": 64, "ry": 106},
  {"id": "lip", "x": 522, "y": 530, "rx": 82, "ry": 42},
  {"id": "neck", "x": 518, "y": 760, "rx": 156, "ry": 120}
 ],
 "stage": [
  {"id": "forehead", "x": 420, "y": 300, "rx": 96, "ry": 60},
  {"id": "eye", "x": 664, "y": 466, "rx": 76, "ry": 96},
  {"id": "cheek", "x": 365, "y": 512, "rx": 64, "ry": 104},
  {"id": "lip", "x": 512, "y": 621, "rx": 96, "ry": 50},
  {"id": "neck", "x": 518, "y": 819, "rx": 150, "ry": 138}
 ],
 "clown": [
  {"id": "forehead", "x": 512, "y": 292, "rx": 182, "ry": 76},
  {"id": "eye", "x": 664, "y": 486, "rx": 70, "ry": 108},
  {"id": "cheek", "x": 372, "y": 520, "rx": 70, "ry": 102},
  {"id": "lip", "x": 512, "y": 612, "rx": 112, "ry": 50},
  {"id": "neck", "x": 512, "y": 765, "rx": 188, "ry": 95}
 ]
};
// time: minutes after midnight. start = first look at the face, limit = last moment a new place can be opened, due = who looks at the face.
const BODIES = [
  { id: 'grandma', pics: { base: 'face_base', wound: 'face_wound', eyes: 'face_eyes' }, time: { start: 100, limit: 220, due: 240 }, tutorial: 'cheek', focus: { x: 512, y: 520 }, lamp: [330, 470], eyes: [[433, 399], [621, 399]], tint: [150, 10, 14] },
  { id: 'bride', pics: { base: 'bride_base', wound: 'bride_wound', eyes: 'bride_eyes' }, time: { start: 290, limit: 410, due: 420 }, focus: { x: 512, y: 520 }, lamp: [330, 450], eyes: [[433, 363], [634, 363]], tint: [104, 20, 150] },
  { id: 'stage', pics: { base: 'stage_base', wound: 'stage_wound', eyes: 'stage_eyes', cloth: 'stage_cloth' }, time: { start: 440, limit: 560, due: 570 }, focus: { x: 512, y: 520 }, lamp: [300, 470], eyes: [[395, 416], [634, 416]], tint: [58, 30, 168] },
  // night two (EXPANSION_04.md): the next night, from 01:20
  { id: 'clown', pics: { base: 'clown_base', wound: 'clown_wound', eyes: 'clown_eyes' }, time: { start: 80, limit: 200, due: 210 }, focus: { x: 512, y: 520 }, lamp: [320, 480], eyes: [[418, 395], [640, 395]], tint: [168, 12, 8] },
];
// eyes: their centres in the open-eyes picture, tint: the colour the room turns when they open (scare), lamp: where the lamp first stands
const WIPE_COST = 40;
const OPEN_AT = 0.62, COVERED_AT = 0.12, SCARE_AT = 0.45, SCARE_FORCE = 0.58, SPREAD_AT = 0.15, LIFT_PX = 520;
const CLOTH_ALPHA = 0.1;
const MS = 512;                                // wipe mask size (half the picture)
let B = BODIES[0], SB = null, FOCUS = B.focus, START_MIN = 100, LIMIT_MIN = 220, DUE_MIN = 240;

// ---------- settings ----------
const set = Object.assign({ lang: /^ko/i.test(navigator.language || '') ? 'ko' : 'en', music: 0.7, sfx: 0.8, shake: true, film: true },
  JSON.parse(localStorage.getItem('lm_settings') || '{}'));
// effect sets: all / soft (no flash) / still (nothing moves); an old save with shake off starts as still
if (!['all', 'soft', 'still'].includes(set.fx)) set.fx = set.shake === false ? 'still' : 'all';
const saveSet = () => localStorage.setItem('lm_settings', JSON.stringify(set));
const L = o => (o ? (o[set.lang] != null ? o[set.lang] : o.ko) : '');
Sound.setVol('music', set.music); Sound.setVol('sfx', set.sfx);

// ---------- pictures ----------
// each body loads its own face pictures and every background its lines name (the next body loads while this one plays)
const PIC = {}, picLoads = {};
const loadPic = n => picLoads[n] || (picLoads[n] = new Promise(res => {
  const i = new Image(); i.onload = () => { PIC[n] = i; res(); }; i.onerror = () => res(); i.src = 'img/' + n + '.webp';
}));
function bgsOf(o, out = new Set()) {
  if (Array.isArray(o)) o.forEach(x => bgsOf(x, out));
  else if (o && typeof o === 'object') { if (typeof o.bg === 'string' && o.bg !== 'black' && o.bg !== 'face') out.add(o.bg); Object.values(o).forEach(x => bgsOf(x, out)); }
  return out;
}
const loadBody = i => { const b = BODIES[i]; return Promise.all([...Object.values(b.pics), 'room', ...bgsOf(S.bodies[b.id])].map(loadPic)); };
const loaded = loadBody(0);

// ---------- state ----------
const st = {};
function useBody(i) {
  B = BODIES[i]; SB = S.bodies[B.id]; FOCUS = B.focus;
  START_MIN = B.time.start; LIMIT_MIN = B.time.limit; DUE_MIN = B.time.due;
  Z = ZONES[B.id].map(makeZone);
  if (i + 1 < BODIES.length) loadBody(i + 1);
}
function reset(i) {
  useBody(i);
  Object.assign(st, { body: i, cloth: 0, lift: 0, phase: 'text', mode: 'scene', bg: null, min: START_MIN, tool: 'cloth', rubbed: 0, opened: new Set(),
    covered: new Set(), skip: false, spread: false, eyes: false, locked: false, tutorial: false, scared: false, line: null, typing: false, onOpen: null,
    onEncoffin: null, busy: false, ending: null, lit: false, run: (st.run || 0) + 1 });
  Z.forEach(z => clearZone(z, 'clear')); cam.k = fx.black = fx.tint = fx.spot = 0; lampHome(); lamp.dim = DIM[0];
  body.classList.remove('clock', 'tools', 'hush');
  setTag(null); showPaper(null); hideFinger();
}

const body = document.body, app = $('app'), stage = $('stage'), face = $('face'), fctx = face.getContext('2d');
const nameEl = $('name'), textEl = $('text'), boxEl = $('box'), nextEl = $('next');
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };
const small = canvas(64), sctx = small.getContext('2d', { willReadFrequently: true });
const alphaSum = c => { sctx.clearRect(0, 0, 64, 64); sctx.drawImage(c, 0, 0, 64, 64); const d = sctx.getImageData(0, 0, 64, 64).data; let s = 0; for (let i = 3; i < d.length; i += 4) s += d[i]; return s; };

let Z = [];
function makeZone(z) {
  const raw = canvas(MS), eff = canvas(MS), fea = canvas(MS), fc = fea.getContext('2d');
  fc.save(); fc.translate(z.x / 2, z.y / 2); fc.scale(z.rx / 2, z.ry / 2);
  const g = fc.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, '#000'); g.addColorStop(0.7, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  fc.fillStyle = g; fc.beginPath(); fc.arc(0, 0, 1, 0, Math.PI * 2); fc.fill(); fc.restore();
  const powder = canvas(MS);
  return Object.assign({}, z, { powder, pctx: powder.getContext('2d'), peff: canvas(MS), brush: Math.pow(z.rx * z.ry / (64 * 104), 0.25), raw, rctx: raw.getContext('2d'), eff, ectx: eff.getContext('2d'), fea, sum: alphaSum(fea), cov: 0 });
}
const zone = id => Z.find(z => z.id === id);
const mask = canvas(MS), mctx = mask.getContext('2d');
const layer = canvas(1024), lctx = layer.getContext('2d');
// fresh powder: the puff paints this pale matte layer, so a covered place reads as covered
const pmask = canvas(MS), pmctx = pmask.getContext('2d');
const powderTex = canvas(1024), ptx = powderTex.getContext('2d');
ptx.fillStyle = 'rgb(238,222,210)'; ptx.fillRect(0, 0, 1024, 1024);
for (let i = 0; i < 9000; i++) { ptx.fillStyle = `rgba(${Math.random() < 0.5 ? '255,250,245' : '200,180,170'},${0.05 + Math.random() * 0.08})`; ptx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2); }
const plyr = canvas(1024), plctx = plyr.getContext('2d');
let dirty = true;

function updateZone(z) {
  const e = z.ectx; e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, MS, MS); e.drawImage(z.raw, 0, 0);
  e.globalCompositeOperation = 'destination-in'; e.drawImage(z.fea, 0, 0); e.globalCompositeOperation = 'source-over';
  z.cov = alphaSum(z.eff) / z.sum;
}
function compose() {
  mctx.clearRect(0, 0, MS, MS); mctx.globalCompositeOperation = 'lighter';
  Z.forEach(z => mctx.drawImage(z.eff, 0, 0)); mctx.globalCompositeOperation = 'source-over';
  lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, 1024, 1024);
  if (PIC[B.pics.wound]) lctx.drawImage(PIC[B.pics.wound], 0, 0, 1024, 1024);
  lctx.globalCompositeOperation = 'destination-in'; lctx.drawImage(mask, 0, 0, 1024, 1024); lctx.globalCompositeOperation = 'source-over';
  pmctx.clearRect(0, 0, MS, MS); pmctx.globalCompositeOperation = 'lighter';
  Z.forEach(z => { const e = z.peff.getContext('2d'); e.globalCompositeOperation = 'source-over'; e.clearRect(0, 0, MS, MS); e.drawImage(z.powder, 0, 0);
    e.globalCompositeOperation = 'destination-in'; e.drawImage(z.fea, 0, 0); e.globalCompositeOperation = 'source-over'; pmctx.drawImage(z.peff, 0, 0); });
  pmctx.globalCompositeOperation = 'source-over';
  plctx.globalCompositeOperation = 'source-over'; plctx.clearRect(0, 0, 1024, 1024); plctx.drawImage(powderTex, 0, 0);
  plctx.globalCompositeOperation = 'destination-in'; plctx.drawImage(pmask, 0, 0, 1024, 1024); plctx.globalCompositeOperation = 'source-over';
  dirty = true;
}
function clearZone(z, powder) { z.rctx.clearRect(0, 0, MS, MS); if (powder === 'clear') z.pctx.clearRect(0, 0, MS, MS);
  if (powder === 'fill') { z.pctx.clearRect(0, 0, MS, MS); z.pctx.fillStyle = 'rgba(0,0,0,.82)'; z.pctx.fillRect(0, 0, MS, MS); }
  updateZone(z); compose(); }
function fillZone(z) { z.pctx.clearRect(0, 0, MS, MS); z.rctx.globalCompositeOperation = 'source-over'; z.rctx.fillStyle = '#000'; z.rctx.fillRect(0, 0, MS, MS); updateZone(z); compose(); }

// one cloth or puff touch at picture point (x, y)
function stamp(z, x, y, tool) {
  const c = z.rctx, r = (tool === 'puff' ? 30 : 22) * z.brush;
  c.globalCompositeOperation = tool === 'puff' ? 'destination-out' : 'source-over';
  for (let k = 0; k < 5; k++) {
    const a = Math.random() * Math.PI * 2, d = Math.random() * r * 0.55;
    const px = x / 2 + Math.cos(a) * d, py = y / 2 + Math.sin(a) * d, rr = r * (0.4 + Math.random() * 0.3);
    const g = c.createRadialGradient(px, py, 0, px, py, rr);
    const al = tool === 'puff' ? 0.2 : CLOTH_ALPHA;   // one pass lifts only part of the powder: the bruise comes up slowly
    g.addColorStop(0, `rgba(0,0,0,${al})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.beginPath(); c.arc(px, py, rr, 0, Math.PI * 2); c.fill();
    const q = z.pctx; q.globalCompositeOperation = tool === 'puff' ? 'source-over' : 'destination-out';
    q.fillStyle = g; q.beginPath(); q.arc(px, py, rr, 0, Math.PI * 2); q.fill(); q.globalCompositeOperation = 'source-over';
  }
  c.globalCompositeOperation = 'source-over';
}
function stroke(z, a, b, tool) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 7));
  for (let i = 1; i <= n; i++) stamp(z, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, tool);
  st.rubbed += d / 10;
}

// ---------- face view ----------
const view = { s: 1, ox: 0, oy: 0, w: 1, h: 1, dpr: 1 };
function fitFace() {
  const r = stage.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  view.w = r.width; view.h = r.height; view.dpr = dpr;
  face.width = Math.round(r.width * dpr); face.height = Math.round(r.height * dpr);
  const zoom = body.classList.contains('portrait') ? 1.15 : 1;
  const s = Math.max(r.width / 1024, r.height / 1024) * zoom;
  view.s = s;
  view.ox = Math.min(0, Math.max(r.width - 1024 * s, r.width / 2 - FOCUS.x * s));
  view.oy = Math.min(0, Math.max(r.height - 1024 * s, r.height / 2 - FOCUS.y * s));
  dirty = true; placeFinger();
}
// ---------- light and camera over the face ----------
// cam: k 0..1 = how far the camera has gone in to picture point (x, y) at zoom z. It only moves while the player can't wipe.
const cam = { k: 0, x: 512, y: 520, z: 1 };
// fx: black 0..1 = the room goes dark, tint 0..1 = only the open eyes are left in the body's colour, spot 0..1 = only place z is lit
const fx = { black: 0, tint: 0, spot: 0, z: null };
// the lamp: until the wiping is over the face lies in the dark and one lamp lights it. dim 0..1 = how dark, (x, y) = the lamp,
// tx, ty, tdim = where they are going. The lamp goes where the hand goes; opened places keep a little light of their own.
const lamp = { dim: 0, tdim: 0, x: 300, y: 430, tx: 300, ty: 430, flick: 1 };
const DIM = [0.93, 0.85, 0.76, 0.66, 0.5, 0.3];            // by the number of opened places (BALANCE.md)
function lampTo(x, y) { lamp.tx = Math.max(120, Math.min(904, x)); lamp.ty = Math.max(160, Math.min(930, y)); }
function lampHome() { lampTo(B.lamp[0], B.lamp[1]); lamp.x = lamp.tx; lamp.y = lamp.ty; }
let lampAt = 0;
function lampStep(t) {   // every frame; redraws only when something moved
  if (st.mode !== 'face') { lampAt = t; return; }
  const dt = Math.min(0.1, (t - lampAt) / 1000); lampAt = t;
  const go = (v, to, rate) => { const n = v + (to - v) * (1 - Math.exp(-rate * dt)); return Math.abs(to - n) < 0.002 ? to : n; };
  lamp.tdim = st.lit ? 0 : DIM[Math.min(DIM.length - 1, st.opened.size)];
  const b = [lamp.dim, lamp.x, lamp.y];
  lamp.dim = go(lamp.dim, lamp.tdim, st.lit ? 1.3 : 2.5); lamp.x = go(lamp.x, lamp.tx, 11); lamp.y = go(lamp.y, lamp.ty, 11);
  if (set.fx !== 'still' && lamp.dim > 0.02) lamp.flick = 1 + 0.035 * Math.sin(t / 210) + 0.025 * Math.sin(t / 77 + 1);   // a candle, not a blink
  else lamp.flick = 1;
  if (b[0] !== lamp.dim || Math.abs(b[1] - lamp.x) > 0.3 || Math.abs(b[2] - lamp.y) > 0.3 || lamp.flick !== 1) dirty = true;
}
function camView() {
  if (!cam.k) return view;
  const s = view.s * (1 + (cam.z - 1) * cam.k), px = view.ox + cam.x * view.s, py = view.oy + cam.y * view.s;
  const ox = px + (view.w / 2 - px) * cam.k - cam.x * s, oy = py + (view.h * 0.46 - py) * cam.k - cam.y * s;
  return { s, ox: Math.min(0, Math.max(view.w - 1024 * s, ox)), oy: Math.min(0, Math.max(view.h - 1024 * s, oy)) };
}
const ease = k => 1 - Math.pow(1 - k, 3);
const tween = (ms, f) => new Promise(res => { const t0 = performance.now();
  const go = t => { const k = Math.max(0, Math.min(1, (t - t0) / ms)); f(k); dirty = true; if (k < 1) requestAnimationFrame(go); else res(); }; requestAnimationFrame(go); });
// the light map: one small picture multiplied over the face (white = as painted, black = dark)
const LM = 256, lmap = canvas(LM), lm = lmap.getContext('2d'), smap = canvas(LM), sm = smap.getContext('2d');
function glow(c, x, y, rx, ry, stops) {   // x, y, rx, ry in face picture pixels
  const q = LM / 1024; c.save(); c.translate(x * q, y * q); c.scale(rx * q, ry * q);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); stops.forEach(([p, col]) => g.addColorStop(p, col));
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill(); c.restore();
}
function lightMap() {   // false = nothing to darken
  if (!fx.black && !fx.tint && !fx.spot && !lamp.dim) return false;
  lm.globalCompositeOperation = 'source-over'; lm.globalAlpha = 1; lm.fillStyle = '#fff'; lm.fillRect(0, 0, LM, LM);
  if (lamp.dim) {
    const d = lamp.dim, mix = c => Math.round(255 + (c - 255) * d);
    lm.fillStyle = `rgb(${mix(14)},${mix(17)},${mix(27)})`; lm.fillRect(0, 0, LM, LM);   // what is left in the dark is cold
    lm.globalCompositeOperation = 'lighter';
    for (const z of Z) if (st.opened.has(z.id)) glow(lm, z.x, z.y, z.rx * 2, z.ry * 2, [[0, `rgba(150,140,135,${0.55 * d})`], [1, 'rgba(0,0,0,0)']]);
    const r = 285 * lamp.flick, a = d * lamp.flick * 0.94;
    glow(lm, lamp.x, lamp.y, r, r * 1.08, [[0, `rgba(255,232,196,${a})`], [0.32, `rgba(250,214,166,${a * 0.86})`], [0.66, `rgba(170,118,74,${a * 0.42})`], [1, 'rgba(60,34,20,0)']]);
    lm.globalCompositeOperation = 'source-over';
  }
  if (fx.spot) {   // one place in plain white light, the rest of the face in the dark
    sm.globalCompositeOperation = 'source-over'; sm.clearRect(0, 0, LM, LM); sm.fillStyle = 'rgba(10,9,14,.93)'; sm.fillRect(0, 0, LM, LM);
    sm.globalCompositeOperation = 'destination-out'; const R = Math.max(fx.z.rx, fx.z.ry) * 0.8;   // round and soft, also for a flat place like the lips
    glow(sm, fx.z.x, fx.z.y, Math.max(R, fx.z.rx) * 2.1, Math.max(R, fx.z.ry) * 2.1, [[0, '#000'], [0.36, '#000'], [0.6, 'rgba(0,0,0,.7)'], [0.82, 'rgba(0,0,0,.2)'], [1, 'rgba(0,0,0,0)']]);
    lm.globalAlpha = fx.spot; lm.drawImage(smap, 0, 0); lm.globalAlpha = 1;
  }
  if (fx.black) { lm.fillStyle = `rgba(0,0,0,${fx.black})`; lm.fillRect(0, 0, LM, LM); }
  if (fx.tint) {
    const [a, b] = B.eyes, cx = (a[0] + b[0]) / 2, col = B.tint.join(',');
    lm.globalAlpha = fx.tint; lm.fillStyle = `rgb(${col})`; lm.fillRect(0, 0, LM, LM);
    glow(lm, cx, a[1] + 110, 330, 430, [[0, 'rgba(0,0,0,.97)'], [0.55, 'rgba(0,0,0,.94)'], [1, 'rgba(0,0,0,0)']]);   // the face goes black, the room keeps the colour
    for (const [x, y] of B.eyes) glow(lm, x, y, 92, 66, [[0, '#fff'], [0.5, 'rgba(255,255,255,.95)'], [1, `rgba(${col},0)`]]);
    lm.globalAlpha = 1;
  }
  return true;
}
function drawFace() {
  if (!dirty || st.mode !== 'face') return;
  dirty = false;
  const { s, ox, oy } = camView(), dpr = view.dpr;
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.fillStyle = '#000'; fctx.fillRect(0, 0, view.w, view.h);
  const P = B.pics, base = st.eyes && PIC[P.eyes] ? PIC[P.eyes] : PIC[P.base];
  if (base) fctx.drawImage(base, ox, oy, 1024 * s, 1024 * s);
  fctx.drawImage(layer, ox, oy, 1024 * s, 1024 * s);
  fctx.globalAlpha = 0.72; fctx.drawImage(plyr, ox, oy, 1024 * s, 1024 * s); fctx.globalAlpha = 1;
  // the white cloth over the third face: dragging thins it until it comes off
  if (st.cloth > 0 && PIC[P.cloth]) { fctx.globalAlpha = st.cloth; fctx.drawImage(PIC[P.cloth], ox, oy, 1024 * s, 1024 * s); fctx.globalAlpha = 1; }
  if (lightMap()) { fctx.globalCompositeOperation = 'multiply'; fctx.drawImage(lmap, ox, oy, 1024 * s, 1024 * s); fctx.globalCompositeOperation = 'source-over'; }
}
const toImg = e => { const r = face.getBoundingClientRect(), v = camView(); return { x: (e.clientX - r.left - v.ox) / v.s, y: (e.clientY - r.top - v.oy) / v.s }; };
const toScreen = (x, y) => ({ x: view.ox + x * view.s, y: view.oy + y * view.s });
function zoneAt(p) {
  let best = null, bd = 1.08;
  for (const z of Z) { const d = Math.hypot((p.x - z.x) / z.rx, (p.y - z.y) / z.ry); if (d < bd) { bd = d; best = z; } }
  return best;
}

// ---------- the tutorial finger ----------
const finger = $('finger');
let fingerOn = false, fingerIdle = 0;
function placeFinger() {
  const z = zone(B.tutorial || 'cheek'), a = toScreen(z.x - 10, z.y - z.ry * 0.7), b = toScreen(z.x + 8, z.y + z.ry * 0.6);
  finger.style.setProperty('--x1', a.x + 'px'); finger.style.setProperty('--y1', a.y + 'px');
  finger.style.setProperty('--x2', b.x + 'px'); finger.style.setProperty('--y2', b.y + 'px');
}
function showFinger() { fingerOn = true; placeFinger(); finger.classList.add('on'); }
function hideFinger() { fingerOn = false; finger.classList.remove('on'); }

// ---------- dragging on the face ----------
let drag = null;
const interactive = () => (st.phase === 'wipe' || st.phase === 'cover' || st.phase === 'lift') && !st.locked && !st.busy;
face.addEventListener('pointerdown', e => {
  if (!interactive()) return;
  e.preventDefault(); Sound.resume();
  const p = toImg(e);
  if (st.phase === 'lift') { try { face.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ } drag = { z: null, last: p, moved: performance.now(), id: e.pointerId }; return; }
  if (st.phase === 'wipe') lampTo(p.x, p.y);
  const z = zoneAt(p);
  if (!z) return;
  if (st.tutorial && z.id !== B.tutorial) return;
  if (st.tool === 'cloth' && !st.opened.has(z.id) && (st.phase === 'cover' || st.min + WIPE_COST > LIMIT_MIN)) { hint(S.hint.notime); return; }
  try { face.setPointerCapture(e.pointerId); } catch (err) { /* synthetic pointer */ }
  drag = { z, last: p, moved: performance.now(), id: e.pointerId };
  if (st.tutorial || fingerOn) hideFinger();
});
face.addEventListener('pointermove', e => {
  if (!interactive()) return;
  if (st.phase === 'wipe') { const q = toImg(e); lampTo(q.x, q.y); }   // a mouse over the face or a finger on it carries the lamp
  if (!drag) return;
  const p = toImg(e), d = Math.hypot(p.x - drag.last.x, p.y - drag.last.y);
  if (d < 1.5) return;
  const t = performance.now(), speed = Math.min(1, d / Math.max(8, t - drag.moved) / 1.2);
  if (st.phase === 'lift') { drag.last = p; drag.moved = t; st.rubbed += d / 10; Sound.rub(speed * 0.6, 'puff'); return liftBy(d); }
  stroke(drag.z, drag.last, p, st.tool); drag.last = p; drag.moved = t;
  Sound.rub(speed, st.tool);
  afterStroke(drag.z);
});
const endDrag = () => {
  if (!drag) return;
  const z = drag.z; drag = null; Sound.rub(0, st.tool);
  if (z && !st.scared && st.phase === 'wipe' && z.cov >= SCARE_AT) scare();
};
face.addEventListener('pointerup', endDrag); face.addEventListener('pointercancel', endDrag);

function afterStroke(z) {
  updateZone(z); compose();
  if (st.tool === 'cloth') {
    if (!st.scared) {   // every body: the first place wiped half-way makes the eyes open once, before anything opens
      if (!st.spread && z.cov >= SPREAD_AT) { st.spread = true; hint(SB.hint.spread); }
      if (z.cov >= SCARE_FORCE) scare();
      return;
    }
    if (!st.opened.has(z.id) && z.cov >= OPEN_AT) return openZone(z);
    if (st.opened.has(z.id) && st.covered.has(z.id) && z.cov >= OPEN_AT) { st.covered.delete(z.id); fillZone(z); }
  } else if (st.opened.has(z.id) && !st.covered.has(z.id) && z.cov <= COVERED_AT) {
    st.covered.add(z.id); clearZone(z, 'fill'); Sound.play('puff');
  }
}
// the white cloth: LIFT_PX of dragging (picture pixels) takes it off
function liftBy(d) {
  st.lift += d; st.cloth = Math.max(0.25, 1 - st.lift / LIFT_PX * 0.75); dirty = true;
  if (st.lift >= LIFT_PX && st.onLift) { const f = st.onLift; st.onLift = null; drag = null; Sound.rub(0); f(); }
}
function openZone(z) {
  drag = null; Sound.rub(0); fillZone(z); st.opened.add(z.id);
  if (st.onOpen) { const f = st.onOpen; st.onOpen = null; f(z.id); }
}
// the eyes open, once per body: a beat of silence in the dark -> the room turns the body's colour and only the eyes are left -> the camera jumps in -> back.
// soft / still: no jump, no shake, no cut, the light just changes
async function scare() {
  const run = st.run, hard = set.fx === 'all', left = () => run !== st.run;
  st.scared = true; st.locked = true; drag = null; Sound.rub(0); hideFinger(); hint({ ko: '', en: '' }); body.classList.add('hush');
  Sound.cut(hard ? 0.62 : 0.5);
  await tween(hard ? 160 : 500, k => { fx.black = k * 0.94; });
  await wait(hard ? 440 : 150); if (left()) return;
  const [a, b] = B.eyes, span = Math.abs(b[0] - a[0]) + 170;
  Object.assign(cam, { k: 0, x: (a[0] + b[0]) / 2, y: a[1] + 12, z: Math.min(2.4, Math.max(1.3, view.w / (span * view.s))) });
  st.eyes = true; Sound.play('sting');
  if (hard) { fx.tint = 1; shake(true); await tween(190, k => { cam.k = ease(k) * 0.9; }); await tween(1150, k => { cam.k = 0.9 + k * 0.1; }); }
  else { await tween(700, k => { fx.tint = k; }); await wait(900); }
  if (left()) return;
  if (hard) { fx.tint = 0; fx.black = 1; } else await tween(600, k => { fx.tint = 1 - k; });
  cam.k = 0; st.eyes = false; dirty = true; await wait(hard ? 200 : 0); if (left()) return;
  body.classList.remove('hush');
  hint(SB.hint.scare1); await tween(700, k => { fx.black = (hard ? 1 : 0.94) * (1 - ease(k)); });
  await wait(900); if (left()) return;
  hint(SB.hint.scare2); st.locked = false;
}

// a wound comes up: the light closes on it and the camera goes in, no words until it has been seen
async function reveal(z) {
  const run = st.run, hard = set.fx === 'all';
  st.busy = true; hint({ ko: '', en: '' }); fx.z = z;
  Object.assign(cam, { k: 0, x: z.x, y: z.y, z: Math.min(2, Math.max(1.2, Math.min(view.w / (z.rx * 3.2 * view.s), view.h / (z.ry * 3 * view.s)))) });
  await tween(hard ? 900 : 1100, k => { fx.spot = ease(k); if (hard) cam.k = k * k * (3 - 2 * k); });
  await wait(650);
  if (run !== st.run) throw new Error('restart');
  st.busy = false;
}

// ---------- screen helpers ----------
const wait = ms => new Promise(r => setTimeout(r, ms));
async function flash(ms) { const f = $('flash');
  if (set.fx !== 'all') { f.style.transition = 'opacity .12s'; f.style.opacity = .7; await wait(ms); f.style.transition = 'opacity .5s'; f.style.opacity = 0; return; } f.style.transition = 'none'; f.style.opacity = 1; await wait(ms); f.style.transition = 'opacity .5s'; f.style.opacity = 0; }
function shake(strong) {
  if (!set.shake) return;
  app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
  if (navigator.vibrate) try { navigator.vibrate(strong ? [80, 40, 120] : 60); } catch (e) { /* not allowed */ }
}
function setTag(t) { const el = $('tag'); if (t) { el.textContent = L(t); el._t = t; el.classList.add('on'); } else { el._t = null; el.classList.remove('on'); } }
function showPaper(k) { const el = $('paper'); if (k) { el.textContent = L(SB.paper[k]); el._k = k; el.classList.add('on'); } else { el._k = null; el.classList.remove('on'); } }
function clockText(m) { const h = Math.floor(m / 60), mm = m % 60; return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); }
function drawClock() { $('clockT').textContent = clockText(st.min); $('clockD').textContent = L((SB && SB.due) || U.due) + ' ' + clockText(DUE_MIN); }
async function addTime(m) {
  const from = st.min;
  for (let i = 1; i <= m; i++) { st.min = from + i; drawClock(); if (i % 5 === 0) Sound.play('tick'); await wait(28); }
  Sound.play('bell');
}
function layoutClass() {
  const portrait = innerWidth / innerHeight < 0.95;
  body.classList.toggle('portrait', portrait); body.classList.toggle('landscape', !portrait);
  fitFace();
}
function ambienceFor(bg) {
  if (!bg || bg === 'black') return Sound.ambience(null);
  Sound.ambience(bg.startsWith('mem') ? 'memory' : bg === 'cold' ? 'cold' : 'room');
}
async function swap(fn) {
  st.busy = true; stage.classList.add('fade'); await wait(330); fn(); fitFace(); stage.classList.remove('fade'); await wait(360); st.busy = false;
}
async function showScene(bg) {
  if (st.mode === 'scene' && st.bg === bg) return;
  await swap(() => {
    cam.k = fx.spot = 0; st.mode = 'scene'; st.bg = bg; body.classList.remove('mode-face'); body.classList.add('mode-scene');
    const el = $('bg');
    el.style.backgroundImage = bg === 'black' || !PIC[bg] ? 'none' : `url(${PIC[bg].src})`;
    el.style.backgroundPosition = bg === 'yunseo' || bg === 'mirror_end' ? 'center 22%' : 'center';
    stage.classList.toggle('memory', bg.startsWith('mem'));
    ambienceFor(bg);
  });
}
async function showFace() {
  if (st.mode === 'face') return;
  await swap(() => {
    st.mode = 'face'; st.bg = 'face'; body.classList.remove('mode-scene'); body.classList.add('mode-face');
    stage.classList.remove('memory'); ambienceFor('room'); body.classList.add('clock');
    if (PIC.room) $('backdrop').style.backgroundImage = `url(${PIC.room.src})`; drawClock(); dirty = true;
  });
}

// ---------- words ----------
let typer = null, waiter = null;
const seen = new Set(JSON.parse(localStorage.getItem('lm_seen') || '[]'));
const keyOf = l => l.ko;
let seenSave = 0;
function markSeen(l) { if (seen.has(keyOf(l))) return; seen.add(keyOf(l)); clearTimeout(seenSave); seenSave = setTimeout(() => localStorage.setItem('lm_seen', JSON.stringify([...seen])), 400); }
function skipButton() { $('bSkip').classList.toggle('on', st.phase === 'text' && !!st.line && seen.has(keyOf(st.line)) && !st.skip); }
function render(l, isHint) {
  nameEl.textContent = l.s ? L(S.names[l.s]) : '';
  boxEl.className = isHint ? 'hint' : [(l.inner ? 'inner' : ''), (l.s === 'sun' ? 'sun' : '')].join(' ');
}
function type(full, done) {
  clearInterval(typer); st.typing = true; nextEl.classList.remove('on');
  const chars = Array.from(full); let i = 0; const step = set.lang === 'ko' ? 2 : 3;
  textEl.textContent = '';
  typer = setInterval(() => {
    i = Math.min(chars.length, i + step); textEl.textContent = chars.slice(0, i).join('');
    if (i >= chars.length) { clearInterval(typer); st.typing = false; done && done(); }
  }, 45);
  st.finishType = () => { clearInterval(typer); textEl.textContent = full; st.typing = false; done && done(); };
}
function hint(t) { st.skip = false; $('bSkip').classList.remove('on'); st.hintObj = t; st.line = null; render({}, true); clearInterval(typer); st.typing = false; textEl.textContent = L(t); nextEl.classList.remove('on'); }
const visible = id => st.opened.has(id) && !st.covered.has(id);
// what the people at the earlier bodies saw: 'grandma.neck', 'any.neck' (either earlier body) or 'any' (anything at all)
function prevSeen(k) {
  const [b, z] = k.split('.'), done = Object.entries(save.done).filter(([id]) => id !== B.id && (b === 'any' || id === b));
  return done.some(([, r]) => z ? r.seen.includes(z) : r.seen.length > 0);
}
// the ending an earlier body got: 'stage.face'
function ended(k) { const [b, e] = k.split('.'); return !!(save.done[b] && save.done[b].ending === e); }
async function say(l) {
  if (l.if && !st.opened.has(l.if)) return;
  if (l.ifnot && st.opened.has(l.ifnot)) return;
  if (l.see && !visible(l.see)) return;
  if (l.prev && !prevSeen(l.prev)) return;
  if (l.noprev && prevSeen(l.noprev)) return;
  if (l.end && !ended(l.end)) return;
  if (l.noend && ended(l.noend)) return;
  if (l.atLeast && st.opened.size < l.atLeast) return;
  if (l.under && st.opened.size >= l.under) return;
  if ('cloth' in l) { st.cloth = l.cloth ? 1 : 0; st.lift = 0; dirty = true; }
  showPaper(null);
  if ('tag' in l) setTag(l.tag);
  if (l.bg) await showScene(l.bg);
  if (l.face) await showFace();
  st.eyes = !!l.eyes; dirty = true;
  if (l.paper) showPaper(l.paper);
  if (l.cut) Sound.cut(0.35);
  if (l.sfx) Sound.play(l.sfx);
  if (l.shake) shake(l.cut);
  const run = st.run;
  if (st.skip && seen.has(keyOf(l))) {
    st.line = l; st.hintObj = null; render(l); clearInterval(typer); st.typing = false; textEl.textContent = L(l);
    await wait(l.sfx || l.shake ? 160 : 60);
    if (run !== st.run) throw new Error('restart');
    return;
  }
  st.skip = false;
  st.line = l; st.hintObj = null; render(l); skipButton();
  await new Promise(res => { type(L(l), () => nextEl.classList.add('on')); waiter = res; });
  markSeen(l); $('bSkip').classList.remove('on');
  if (run !== st.run) throw new Error('restart');
}
async function lines(arr) { for (const l of arr) await say(l); }
function advance() {
  if (st.phase !== 'text' || st.busy || $('settings').classList.contains('on')) return;
  if (st.typing) { st.finishType(); return; }
  if (waiter) { const w = waiter; waiter = null; nextEl.classList.remove('on'); Sound.play('page'); w(); }
}
stage.addEventListener('pointerdown', e => { if (e.target !== face || st.phase === 'text') advance(); });
$('panel').addEventListener('pointerdown', e => { if (!e.target.closest('button')) advance(); });
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input') && e.code !== 'Escape') return;   // typing a save code
  if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') { e.preventDefault(); advance(); }
  if (e.code === 'Escape') toggleSettings();
});

// ---------- tools ----------
function setTool(t) { st.tool = t; $('tCloth').classList.toggle('sel', t === 'cloth'); $('tPuff').classList.toggle('sel', t === 'puff'); }
function tools(on) {
  body.classList.toggle('tools', on);
  $('tFinish').classList.toggle('on', on && st.phase === 'wipe' && st.opened.size > 0);
  $('tEncoffin').classList.toggle('on', on && st.phase === 'cover');
}
$('bSkip').onclick = e => { e.stopPropagation(); st.skip = true; $('bSkip').classList.remove('on'); markSeen(st.line); if (st.typing) st.finishType(); if (waiter) { const w = waiter; waiter = null; w(); } };
$('tCloth').onclick = () => { setTool('cloth'); Sound.play('page'); };
$('tPuff').onclick = () => { setTool('puff'); Sound.play('page'); };
$('tFinish').onclick = () => { if (st.onOpen) { const f = st.onOpen; st.onOpen = null; f('finish'); } };
$('tEncoffin').onclick = () => { if (st.onEncoffin) { const f = st.onEncoffin; st.onEncoffin = null; f(); } };

// ---------- the night ----------
// saved only between bodies (never mid-body: a wiped place can't be taken back by reloading)
const SAVE_KEY = 'lm_save';
let save = Object.assign({ next: 0, done: {} }, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'));
const writeSave = () => localStorage.setItem(SAVE_KEY, JSON.stringify(save));
async function zoneOpened(id) {
  const z = SB.zones[id];
  st.phase = 'text'; tools(false); hideFinger(); Sound.play('open'); await reveal(zone(id));
  await say({ inner: 1, ko: z.found.ko, en: z.found.en });
  await addTime(WIPE_COST);
  setTag(z.tag); await lines(z.mem); setTag(null);
  await say(Object.assign({ face: 1 }, z.after[0])); await lines(z.after.slice(1));
}
const waitOpen = () => new Promise(res => { st.onOpen = res; });
async function night(i) {
  reset(i); body.classList.remove('mode-title'); Sound.song(true);
  await lines(SB.intro);
  if (SB.lift) {   // the third body comes down with a white cloth over the face: drag it off
    st.phase = 'lift'; hint(SB.hint.lift);
    await new Promise(res => { st.onLift = res; });
    st.phase = 'text';
    for (let k = 0; k < 12; k++) { st.cloth = Math.max(0, st.cloth - 0.1); dirty = true; await wait(40); }
    st.cloth = 0; dirty = true;
    await lines(SB.lift);
  }
  let r;
  if (B.tutorial) {
    lampTo(zone(B.tutorial).x, zone(B.tutorial).y); st.phase = 'wipe'; st.tutorial = true; setTool('cloth'); tools(true); hint({ ko: '', en: '' }); showFinger();
    r = await waitOpen();
    st.tutorial = false; guideAgain = false; await zoneOpened(r);
  }
  while (st.min + WIPE_COST <= LIMIT_MIN && st.opened.size < Z.length) {
    st.phase = 'wipe'; setTool('cloth'); tools(true); hint(st.opened.size ? S.hint.where : SB.hint.start);
    if (guideAgain) { guideAgain = false; showFinger(); }
    r = await waitOpen();
    if (r === 'finish') break;
    await zoneOpened(r);
  }
  st.phase = 'text'; tools(false); st.lit = true;   // the wiping is over: the light comes up on the whole face
  if (SB.reveal) await lines(SB.reveal);
  if (st.min + WIPE_COST > LIMIT_MIN) await lines(SB.timeUp);
  await lines(SB.cover);
  st.phase = 'cover'; setTool('puff'); tools(true); hint(SB.hint.cover || S.hint.cover);
  await new Promise(res => { st.onEncoffin = res; });
  st.phase = 'text'; tools(false);
  Z.forEach(z => { if (!st.opened.has(z.id)) clearZone(z, 'clear'); });   // by the book: half-wiped places get powdered again
  await addTime(DUE_MIN - st.min);
  await lines(SB.viewing);
  st.ending = SB.pick(visible, prevSeen, ended);
  await lines(SB.endings[st.ending].lines);
  st.eyes = false;
  save.done[B.id] = { opened: [...st.opened], seen: [...st.opened].filter(visible), ending: st.ending };
  save.next = Math.max(save.next, i + 1); writeSave();
  await lines(SB.teaser);
  setTag(null); Sound.ambience(null);
  showEnd();
}
function showEnd() {
  $('endName').textContent = L(SB.endings[st.ending].name); $('endBody').textContent = L(SB.endBody);
  $('bNext').style.display = st.body + 1 < BODIES.length ? '' : 'none';
  $('bHome2').classList.toggle('primary', st.body + 1 >= BODIES.length);
  $('end').classList.add('on'); st.phase = 'end';
}
function startNight(i) {
  $('end').classList.remove('on');
  loadBody(i).then(() => night(i)).catch(e => { if (e.message !== 'restart') throw e; });
}

// ---------- menus ----------
// button icons: inline SVG lines (no picture files), drawn with currentColor so a button's state colours them too
const ICON = {
  continue: 'M8 5l11 7-11 7z', start: 'M12 3c2.2 3 2.2 5 0 6.4-2.2-1.4-2.2-3.4 0-6.4zM9.5 11h5v10h-5zM7 21h10',
  settings: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1',
  go: 'M5 12h13M13 6l6 6-6 6', next: 'M5 12h13M13 6l6 6-6 6', home: 'M4 11l8-7 8 7M6.5 9.5V20h11V9.5M10 20v-5h4v5',
  close: 'M6 6l12 12M18 6L6 18', retry: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 3.5v3.7h3.7', finish: 'M5 12.5l4.5 4.5L19 7',
  encoffin: 'M9 2.5h6l3.5 5.5-2.5 13.5H8L5.5 8zM12 7.5v8M9.5 10h5',
  guide: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01', copy: 'M9 9h10v11H9zM5 15V4h10',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14', upload: 'M12 15V4M7 9l5-5 5 5M5 20h14', file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
  bug: 'M9 7a3 3 0 0 1 6 0M8 9h8v6a4 4 0 0 1-8 0zM12 9v10M4 13h4M16 13h4M5 8l3 2M19 8l-3 2M5 19l3-2M19 19l-3-2',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
};
document.querySelectorAll('[data-i]').forEach(b => b.insertAdjacentHTML('afterbegin',
  `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[b.dataset.i]}"/></svg>`));
function applyLang() {
  document.documentElement.lang = set.lang;
  document.querySelectorAll('[data-t]').forEach(el => { el.textContent = L(U[el.dataset.t]); });
  document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('sel', b.dataset.lang === set.lang));
  if (st.line) { textEl.textContent = L(st.line); nameEl.textContent = st.line.s ? L(S.names[st.line.s]) : ''; if (st.typing) st.finishType(); }
  else if (st.hintObj) textEl.textContent = L(st.hintObj);
  const tg = $('tag'); if (tg._t) tg.textContent = L(tg._t);
  const pp = $('paper'); if (pp._k) pp.textContent = L(SB.paper[pp._k]);
  if (st.ending) { $('endName').textContent = L(SB.endings[st.ending].name); $('endBody').textContent = L(SB.endBody); }
  $('sCode').placeholder = L(U.pasteCode); const m = $('sMsg'); if (m._k) m.textContent = L(U[m._k]);
  drawClock();
}
function applyFx() {
  body.classList.toggle('fx-soft', set.fx !== 'all'); body.classList.toggle('fx-still', set.fx === 'still');
  body.classList.toggle('nofilm', !set.film);
}
function syncSettings() {
  ['all', 'soft', 'still'].forEach(k => $('sFx' + k[0].toUpperCase() + k.slice(1)).classList.toggle('sel', set.fx === k));
  $('sFilmOn').classList.toggle('sel', set.film); $('sFilmOff').classList.toggle('sel', !set.film);
  $('sMusic').value = Math.round(set.music * 100); $('sSfx').value = Math.round(set.sfx * 100);
  $('sShakeOn').classList.toggle('sel', set.shake); $('sShakeOff').classList.toggle('sel', !set.shake);
  const fs = !!document.fullscreenElement;
  $('sFullOn').classList.toggle('sel', fs); $('sFullOff').classList.toggle('sel', !fs);
  $('bHome').style.display = body.classList.contains('mode-title') ? 'none' : '';
}
function toggleSettings(on) {
  const el = $('settings'); on = on == null ? !el.classList.contains('on') : on;
  el.classList.toggle('on', on); if (on) { syncSettings(); msg(null); } else $('wipeAsk').classList.remove('on');
}
function msg(k, bad) { const m = $('sMsg'); m._k = k; m.textContent = k ? L(U[k]) : ''; m.classList.toggle('bad', !!bad); }
const fxSet = (fx, shakeOn) => () => { set.fx = fx; set.shake = shakeOn; saveSet(); applyFx(); syncSettings(); if (shakeOn) shake(); };
$('sFxAll').onclick = fxSet('all', true); $('sFxSoft').onclick = fxSet('soft', true); $('sFxStill').onclick = fxSet('still', false);
$('sFilmOn').onclick = () => { set.film = true; saveSet(); applyFx(); syncSettings(); };
$('sFilmOff').onclick = () => { set.film = false; saveSet(); applyFx(); syncSettings(); };
let guideAgain = false;
$('sGuide').onclick = () => {
  if (st.phase === 'wipe' && !st.locked && !body.classList.contains('mode-title')) { toggleSettings(false); showFinger(); }
  else { guideAgain = true; msg('guideSoon'); }
};
// moving the save to another device: the save (and read lines) as one base64 code, copied or kept in a file
const saveCode = () => btoa(unescape(encodeURIComponent(JSON.stringify({ g: 'lm', v: 1, save, seen: [...seen] }))));
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) { /* not allowed here: fall back to the box */ }
  const i = $('sCode'); i.value = t; i.select();
  try { return document.execCommand('copy'); } catch (e) { return false; }
}
function loadCode(text) {
  try {
    const d = JSON.parse(decodeURIComponent(escape(atob(String(text).trim()))));
    if (d.g !== 'lm' || !d.save || typeof d.save.next !== 'number' || typeof d.save.done !== 'object') throw new Error('bad');
    save = { next: Math.max(0, Math.min(BODIES.length, d.save.next | 0)), done: d.save.done || {} }; writeSave();
    seen.clear(); (d.seen || []).forEach(k => seen.add(String(k))); localStorage.setItem('lm_seen', JSON.stringify([...seen]));
    titleButtons(); $('sCode').value = ''; msg('loaded');
  } catch (e) { msg('badCode', true); }
}
$('sCopy').onclick = async () => msg(await copyText(saveCode()) ? 'copied' : 'copyHere');
$('sLoad').onclick = () => loadCode($('sCode').value);
$('sSaveFile').onclick = () => {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([saveCode()], { type: 'text/plain' }));
  a.download = 'last-makeup-save.txt'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$('sLoadFile').onclick = () => $('sFile').click();
$('sFile').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(loadCode); e.target.value = ''; };
$('sBug').onclick = async () => {
  const t = [`Last Makeup ${window.BUILD}`, navigator.userAgent, `${innerWidth}x${innerHeight} dpr ${devicePixelRatio}`,
    `lang ${set.lang} fx ${set.fx} film ${set.film} phase ${st.phase} body ${st.body}`, `save ${saveCode()}`].join('\n');
  msg(await copyText(t) ? 'copied' : 'copyHere');
};
// reset: a red box that asks once more
$('bWipe').onclick = () => $('wipeAsk').classList.add('on');
$('bWipeNo').onclick = () => $('wipeAsk').classList.remove('on');
$('bWipeYes').onclick = () => {
  localStorage.removeItem(SAVE_KEY); localStorage.removeItem('lm_seen'); save = { next: 0, done: {} }; seen.clear();
  $('wipeAsk').classList.remove('on'); msg('wiped');
  if (body.classList.contains('mode-title')) titleButtons(); else goHome();
};
$('sVer').textContent = window.BUILD;
document.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { set.lang = b.dataset.lang; saveSet(); applyLang(); });
$('sMusic').oninput = e => { set.music = e.target.value / 100; Sound.setVol('music', set.music); saveSet(); };
$('sSfx').oninput = e => { set.sfx = e.target.value / 100; Sound.setVol('sfx', set.sfx); saveSet(); Sound.play('tick'); };
$('sShakeOn').onclick = () => { set.shake = true; saveSet(); syncSettings(); shake(); };
$('sShakeOff').onclick = () => { set.shake = false; saveSet(); syncSettings(); };
$('sFullOn').onclick = () => { const d = document.documentElement; (d.requestFullscreen ? d.requestFullscreen() : Promise.reject()).catch(() => {}).then(syncSettings); };
$('sFullOff').onclick = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}).then(syncSettings); };
document.addEventListener('fullscreenchange', () => { syncSettings(); setTimeout(layoutClass, 100); });
$('gear').onclick = () => toggleSettings(true);
$('bSet').onclick = () => toggleSettings(true);
$('bClose').onclick = () => toggleSettings(false);
function titleButtons() {
  const c = save.next > 0 && save.next < BODIES.length;
  $('bCont').style.display = c ? '' : 'none'; $('bCont').classList.toggle('primary', c); $('bStart').classList.toggle('primary', !c);
}
function goHome() {
  st.run++; waiter = null; st.onOpen = null; st.onEncoffin = null; st.onLift = null; st.phase = 'title';
  ['settings', 'end', 'warn'].forEach(k => $(k).classList.remove('on'));
  $('title').classList.add('on'); body.classList.add('mode-title'); Sound.ambience(null); Sound.song(false); titleButtons();
}
$('bHome').onclick = goHome; $('bHome2').onclick = goHome;
$('bRetry').onclick = () => startNight(st.body);
$('bNext').onclick = () => startNight(st.body + 1);
let pending = 0;
const toWarn = async i => { pending = i; Sound.resume(); await loaded; $('title').classList.remove('on'); $('warn').classList.add('on'); };
$('bStart').onclick = () => { save = { next: 0, done: {} }; writeSave(); toWarn(0); };
$('bCont').onclick = () => toWarn(Math.min(save.next, BODIES.length - 1));
$('bGo').onclick = () => { Sound.resume(); $('warn').classList.remove('on'); startNight(pending); };

// film grain: one noise tile, moved by CSS
(() => {
  const c = canvas(180), x = c.getContext('2d'), d = x.createImageData(180, 180);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  x.putImageData(d, 0, 0); $('grain').style.backgroundImage = `url(${c.toDataURL()})`;
})();

addEventListener('resize', layoutClass);
function frame(t) {
  if (fingerOn && st.phase === 'wipe' && !drag && !st.locked) { /* keeps showing */ }
  else if (st.tutorial && !drag && !st.locked && !fingerOn && st.phase === 'wipe' && zone(B.tutorial).cov < 0.1) {
    if (++fingerIdle > 300) { fingerIdle = 0; showFinger(); }
  }
  if (drag && drag.z && st.phase === 'wipe' && !st.scared && drag.z.cov >= SCARE_AT && performance.now() - drag.moved > 420) scare();
  lampStep(t || 0); drawFace(); requestAnimationFrame(frame);
}
body.classList.add('mode-title');
reset(0); layoutClass(); applyLang(); applyFx(); titleButtons(); requestAnimationFrame(frame);
$('bStart').classList.add('wait');
loaded.then(() => { compose(); $('bStart').classList.remove('wait'); });

// first-input check (play_check): only the player's wiping changes this value
window.__playType = 'drag';
window.__play = () => (st.phase === 'wipe' || st.phase === 'cover' || st.phase === 'lift') ? Math.round(st.rubbed) : null;
// for tests: wipe a place the way a finger would (zig-zag strokes through the same code)
window.__lm = {
  st, get Z() { return Z; }, view, get save() { return save; }, lift() { liftBy(LIFT_PX); },
  wipe(id, tool) {
    const z = zone(id), t = tool || st.tool, saveTool = st.tool; st.tool = t;
    for (let y = z.y - z.ry; y <= z.y + z.ry; y += 12) {
      const w = z.rx * Math.sqrt(Math.max(0, 1 - ((y - z.y) / z.ry) ** 2));
      stroke(z, { x: z.x - w, y }, { x: z.x + w, y }, t); afterStroke(z);
      if (st.locked || st.phase !== 'wipe' && st.phase !== 'cover') break;
    }
    st.tool = saveTool;
  },
  advance, finish: () => $('tFinish').onclick(), encoffin: () => $('tEncoffin').onclick(),
};
})();
