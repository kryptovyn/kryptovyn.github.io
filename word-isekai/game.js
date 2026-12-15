// Word Picker (Episode 1 demo): tap glowing words in the dialogue to pick them up, put two into the quote slots,
// and the quote happens word for word. Story data: story/ep01.js. No engine; DOM + one canvas for weather.
(() => {
'use strict';
const VERSION = '0.1.0';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const SET_KEY = 'wp_settings', SAVE_KEY = 'wp_save';

const set = Object.assign({ lang: /^ko/i.test(navigator.language || '') ? 'ko' : 'en', music: 0.6, sfx: 0.8, voice: 0.9, speed: 1, shake: true },
  JSON.parse(localStorage.getItem(SET_KEY) || '{}'));
const saveSet = () => localStorage.setItem(SET_KEY, JSON.stringify(set));
const T = k => (UI[k] ? (UI[k][set.lang] != null ? UI[k][set.lang] : UI[k].ko) : k);
const W = id => WORDS[id][set.lang];
const CPS = [22, 40, 80, 1e9];  // text speed: letters per second

// ---- story tracks: main (scenes 01-10), fizzle (a quote that makes nothing), one per result ----
const SC10 = SCENES[SCENES.length - 1];
const MAIN = [];
SCENES.forEach(sc => sc.lines.forEach(l => MAIN.push({ l, sc })));
const COMPOSE_AT = MAIN.findIndex(e => e.l.act === 'compose');
const ALL_WORDS = Object.keys(WORDS);

let st = { phase: 'title', track: 'main', i: 0, pouch: [], slots: [null, null], found: [], hint: 0, last: null, cast: null, inputs: 0 };

function trackOf(name) {
  if (name === 'main') return MAIN;
  if (name === 'fizzle') return [{ l: FIZZLE, sc: SC10 }, { l: HINTS[(st.hint - 1) % HINTS.length], sc: SC10 }, { l: { act: 'compose' }, sc: SC10 }];
  const r = RESULTS[name], sc = { id: 'r_' + name, bg: r.bg, fx: r.fx, mood: r.mood, chars: r.chars };
  return [...CAST.map(l => ({ l, sc: SC10 })), ...r.lines.map(l => ({ l, sc }))];
}
const saved = () => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { return null; } };
function writeSave() {
  const { track, i, pouch, found, hint, last, cast } = st;
  localStorage.setItem(SAVE_KEY, JSON.stringify({ track, i, pouch, found, hint, last, cast }));
}

// ---- scene look: background, scene picture, characters, weather, music ----
const look = { sc: null, bg: null, img: null, chars: null, fx: null, mood: null };
function lookAt(tr, i) {
  // walk from the first line of this scene to line i so a loaded save gets the same picture
  const sc = tr[i].sc;
  let s = i; while (s > 0 && tr[s - 1].sc === sc) s--;
  const v = { bg: sc.bg, img: '', chars: sc.chars, fx: sc.fx, mood: sc.mood };
  for (let k = s; k <= i; k++) {
    const o = Array.isArray(tr[k].l) ? tr[k].l[4] || {} : {};
    ['bg', 'img', 'chars', 'fx'].forEach(key => { if (o[key] !== undefined) v[key] = o[key]; });
  }
  return v;
}
let bgFlip = false;
function setBg(name) {
  if (look.bg === name) return;
  look.bg = name;
  const a = $(bgFlip ? '#bgA' : '#bgB'), b = $(bgFlip ? '#bgB' : '#bgA');
  bgFlip = !bgFlip;
  a.style.backgroundImage = name ? `url(img/bg/${name}.webp)` : 'none';
  a.classList.add('on'); b.classList.remove('on');
}
function setPic(name) {
  if (look.img === name) return;
  look.img = name;
  const p = $('#pic');
  if (name) { p.style.backgroundImage = `url(img/scn/${name}.webp)`; p.classList.add('on'); } else p.classList.remove('on');
  $('#chars').classList.toggle('hide', !!name);
}
const SPOTS = { 1: [32], 2: [27, 70], 3: [20, 52, 80] };
function setChars(list) {
  const key = list.join(',');
  if (look.chars === key) return;
  look.chars = key;
  const box = $('#chars'), have = {};
  [...box.children].forEach(c => { have[c.dataset.c] = c; });
  Object.keys(have).forEach(c => { if (!list.includes(c)) { have[c].classList.remove('on'); setTimeout(() => have[c].remove(), 400); delete have[c]; } });
  list.forEach((c, k) => {
    let el = have[c];
    if (!el) { el = document.createElement('div'); el.className = 'ch ch-' + c; el.dataset.c = c; el.style.backgroundImage = `url(img/char/${c}.webp)`; box.appendChild(el); requestAnimationFrame(() => el.classList.add('on')); }
    el.style.left = SPOTS[list.length][k] + '%';
  });
}
function speaking(who) {
  const c = { haru: 'haru', haru_in: 'haru', lis: 'lis', popo: 'popo', boar: 'boar' }[who];
  $$('#chars .ch').forEach(el => el.classList.toggle('dim', !!c && el.dataset.c !== c));
  $$('#chars .ch').forEach(el => el.classList.toggle('talk', el.dataset.c === c));
}
function applyLook(tr, i) {
  const v = lookAt(tr, i);
  setBg(v.bg); setPic(v.img); setChars(v.chars || []); FX.mode(v.fx);
  if (look.mood !== v.mood) { look.mood = v.mood; Sound.setMood(v.mood); }
}

// ---- dialogue ----
let typing = null;  // { spans, n, t0 }
const lineOf = () => trackOf(st.track)[st.i];
function textOf(l) {
  let s = set.lang === 'ko' ? l[2] : l[3];
  if (st.cast) s = s.replace('{how}', W(st.cast[1])).replace('{what}', W(st.cast[0]));
  return s;
}
function wordsIn(l) { const out = []; String(l[2]).replace(/\{[^|}]+\|(\w+)\}/g, (m, id) => out.push(id)); return out; }
const blocked = l => Array.isArray(l) && wordsIn(l).some(id => !st.pouch.includes(id));

function build(text) {
  const el = $('#text'); el.innerHTML = '';
  const spans = [];
  const chars = (parent, s) => { for (const ch of Array.from(s)) { const sp = document.createElement('span'); sp.className = 'c'; sp.textContent = ch; parent.appendChild(sp); spans.push(sp); } };
  const re = /\{([^|}]+)\|(\w+)\}|\[([^\]]+)\]/g;
  let at = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > at) chars(el, text.slice(at, m.index));
    const w = document.createElement('span');
    if (m[2]) { w.className = 'w' + (st.pouch.includes(m[2]) ? ' got' : ''); w.dataset.w = m[2]; chars(w, m[1]); }
    else { w.className = 'cardw'; chars(w, m[3]); }
    el.appendChild(w); at = re.lastIndex;
  }
  if (at < text.length) chars(el, text.slice(at));
  return spans;
}

function show() {
  const tr = trackOf(st.track), e = tr[st.i];
  if (!e) return;
  writeSave();
  if (e.l.act === 'compose') { applyLook(tr, st.i); openCompose(); return; }
  if (e.l.act === 'end') { showEnd(); return; }
  st.phase = 'story';
  applyLook(tr, st.i);
  const [who, face, , , o = {}] = e.l;
  const box = $('#box');
  box.className = who === 'sys' ? 'sys' : who === 'narr' ? 'narr' : who === 'haru_in' ? 'inner' : '';
  $('#name').textContent = NAMES[who] ? NAMES[who][set.lang] : '';
  const fc = (who === 'haru' || who === 'haru_in' || who === 'lis') && face ? `img/face/${who === 'lis' ? 'liselle' : 'haru'}_${face}.webp` : '';
  $('#face').style.backgroundImage = fc ? `url(${fc})` : 'none';
  box.classList.toggle('noface', !fc);
  speaking(who);
  LED.set(o.led || 0);
  if (o.flash) flash();
  if (o.shake) shake(o.shake);
  if (o.sfx) Sound.sfx(o.sfx);
  if (o.fly) flyLetter();
  Sound.voice(o.v);
  const spans = build(textOf(e.l));
  spans.forEach(s => s.classList.add('h'));
  typing = { spans, n: 0, t0: performance.now() };
  $('#next').classList.remove('on');
  requestAnimationFrame(typeStep);
}
function typeStep(now) {
  if (!typing) return;
  const n = Math.max(typing.n, Math.min(typing.spans.length, Math.floor((now - typing.t0) / 1000 * CPS[set.speed]) + 1));  // rAF 시각이 t0보다 이를 수 있음(음수 → spans[-1])
  for (let k = typing.n; k < n; k++) typing.spans[k].classList.remove('h');
  typing.n = n;
  if (n >= typing.spans.length) { typing = null; ready(); } else requestAnimationFrame(typeStep);
}
function finishTyping() { if (!typing) return; typing.spans.forEach(s => s.classList.remove('h')); typing = null; ready(); }
function ready() {
  const l = lineOf() && lineOf().l;
  const b = blocked(l);
  $('#next').classList.toggle('on', !b);
  $('#text').classList.toggle('wait', b);
}

function advance() {
  if (st.phase !== 'story') return;
  Sound.init();
  st.inputs++;
  if (typing) { finishTyping(); return; }
  const l = lineOf().l;
  if (blocked(l)) { nudge(); return; }
  Sound.sfx('tick');
  st.i++;
  show();
}
function nudge() {
  Sound.sfx('nudge');
  $$('#text .w:not(.got)').forEach(w => { w.classList.remove('bump'); void w.offsetWidth; w.classList.add('bump'); });
  toast(T('pickHint'));
}
function pick(el) {
  const id = el.dataset.w;
  if (st.pouch.includes(id)) return;
  Sound.init();
  st.inputs++;
  st.pouch.push(id);
  el.classList.add('got');
  Sound.sfx('pick');
  toast(`${T('picked')} [${W(id)}]`, true);
  flyChip(el, id);
  renderPouch(id);
  writeSave();
  if (!typing) ready();
}

// ---- pouch (top left) ----
function renderPouch(fresh) {
  const p = $('#pouch');
  p.innerHTML = '';
  if (!st.pouch.length) { p.classList.remove('on'); return; }
  p.classList.add('on');
  const lab = document.createElement('span'); lab.className = 'plab'; lab.textContent = T('pouch'); p.appendChild(lab);
  st.pouch.forEach(id => { const c = document.createElement('span'); c.className = 'chip' + (id === fresh ? ' fresh' : ''); c.dataset.w = id; c.textContent = W(id); p.appendChild(c); });
}
function flyChip(from, id) {
  const r = from.getBoundingClientRect(), g = document.createElement('div');
  g.className = 'flychip'; g.textContent = W(id);
  g.style.left = r.left + 'px'; g.style.top = r.top + 'px';
  document.body.appendChild(g);
  requestAnimationFrame(() => {
    const t = $(`#pouch .chip[data-w="${id}"]`), tr = t ? t.getBoundingClientRect() : { left: 12, top: 12 };
    g.style.transform = `translate(${tr.left - r.left}px, ${tr.top - r.top}px) scale(.9)`; g.style.opacity = '0.2';
  });
  setTimeout(() => g.remove(), 650);
}

// ---- compose: two slots (what + how) ----
function openCompose() {
  st.phase = 'compose';
  st.slots = [null, null];
  $('#box').classList.add('hide');
  $('#pouch').classList.remove('on');
  LED.set(0);
  Sound.setMood('still'); look.mood = 'still';
  $('#compose').classList.add('on');
  renderCompose();
}
function renderCompose() {
  const cards = $('#cards'); cards.innerHTML = '';
  st.pouch.forEach(id => {
    const b = document.createElement('button');
    b.className = 'wcard' + (st.slots.includes(id) ? ' used' : '');
    b.dataset.w = id; b.textContent = W(id);
    cards.appendChild(b);
  });
  $$('.slot').forEach(s => { const id = st.slots[+s.dataset.s]; s.querySelector('b').textContent = id ? W(id) : ''; s.classList.toggle('full', !!id); });
  $('#bCast').disabled = !(st.slots[0] && st.slots[1]);
}
function putCard(id, slot) {
  if (st.slots.includes(id)) return;
  if (slot == null) slot = st.slots[0] ? (st.slots[1] ? -1 : 1) : 0;
  if (slot < 0) { Sound.sfx('nudge'); return; }
  st.slots[slot] = id;
  st.inputs++;
  Sound.sfx('slot');
  renderCompose();
}
function takeCard(slot) {
  if (!st.slots[slot]) return;
  st.slots[slot] = null; st.inputs++;
  Sound.sfx('unslot');
  renderCompose();
}
function cast() {
  if (!(st.slots[0] && st.slots[1])) return;
  st.inputs++;
  const pair = [...st.slots].sort().join('+');
  const r = RECIPES.find(x => [...x.words].sort().join('+') === pair);
  $('#compose').classList.remove('on');
  $('#box').classList.remove('hide');
  if (r) {
    st.cast = [...st.slots];
    st.last = r.id;
    if (!st.found.includes(r.id)) st.found.push(r.id);
    st.pouch = st.pouch.filter(id => !st.slots.includes(id));  // a word is gone once used
    st.track = r.id;
  } else {
    st.hint++;
    st.track = 'fizzle';
  }
  st.i = 0;
  renderPouch();
  show();
}
// tap a card = first empty slot; drag a card onto a slot = that slot; tap a full slot = take the card back
let drag = null;
$('#cards').addEventListener('pointerdown', e => {
  const c = e.target.closest('.wcard'); if (!c || c.classList.contains('used')) return;
  e.preventDefault();
  Sound.init();
  drag = { id: c.dataset.w, x: e.clientX, y: e.clientY, ghost: null };
});
window.addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) {
    drag.ghost = document.createElement('div'); drag.ghost.className = 'flychip drag'; drag.ghost.textContent = W(drag.id); document.body.appendChild(drag.ghost);
  }
  if (drag.ghost) { drag.ghost.style.left = e.clientX - 40 + 'px'; drag.ghost.style.top = e.clientY - 24 + 'px'; }
});
window.addEventListener('pointerup', e => {
  if (!drag) return;
  const d = drag; drag = null;
  if (d.ghost) {
    d.ghost.remove();
    const s = document.elementFromPoint(e.clientX, e.clientY);
    const slot = s && s.closest('.slot');
    if (slot) { const k = +slot.dataset.s; if (st.slots[k]) st.slots[k] = null; putCard(d.id, k); }
  } else putCard(d.id);
});
$$('.slot').forEach(s => s.addEventListener('click', () => takeCard(+s.dataset.s)));
$('#bCast').onclick = cast;

// ---- end card ----
function showEnd() {
  st.phase = 'end';
  writeSave();
  LED.set(0);
  Sound.stopVoice();
  const info = RESULT_INFO[st.last];
  $('#endName').textContent = info ? info[set.lang] : '';
  $('#endName').className = 'stamp r-' + st.last;
  const f = $('#found'); f.innerHTML = '';
  ['solve', 'odd', 'back'].forEach(id => {
    const d = document.createElement('div'), got = st.found.includes(id), rc = RECIPES.find(x => x.id === id);
    d.className = 'fd' + (got ? ' got' : '') + (id === st.last ? ' now' : '');
    const a = document.createElement('b'); a.textContent = RESULT_INFO[id][set.lang];
    const s = document.createElement('small'); s.textContent = got ? rc.words.map(w => `[${W(w)}]`).join(' + ') : '? + ?';
    d.append(a, s); f.appendChild(d);
  });
  if (st.found.length >= 3) { const c = document.createElement('p'); c.className = 'clear'; c.textContent = T('allFound'); f.appendChild(c); }
  $('#end').classList.add('on');
}
$('#bRetry').onclick = () => {
  Sound.init();
  $('#end').classList.remove('on');
  st.track = 'main'; st.i = COMPOSE_AT; st.pouch = ALL_WORDS.slice(); st.cast = null;
  renderPouch(); show();
};
$('#bRestart').onclick = () => { $('#end').classList.remove('on'); newGame(); };

// ---- effects ----
function flash() { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
function shake(n) { if (!set.shake) return; const s = $('#stage'); s.classList.remove('shake1', 'shake2'); void s.offsetWidth; s.classList.add('shake' + n); }
function toast(msg, good) { const t = $('#toast'); t.textContent = msg; t.className = 'on' + (good ? ' good' : ''); clearTimeout(toast.t); toast.t = setTimeout(() => { t.className = ''; }, 1600); }
function flyLetter() {
  const l = document.createElement('div'); l.className = 'letter';
  $('#stage').appendChild(l); setTimeout(() => l.remove(), 1400);
}
const LED = {
  set(n) {
    const el = $('#led');
    el.classList.toggle('on', n > 0);
    el.style.setProperty('--near', Math.min(1, n / 7));
    $('#ledText').textContent = (window.LED_TEXT || '');
  },
};
function ledText() { window.LED_TEXT = (window.LED[set.lang] || '').repeat(4); $('#ledText').textContent = window.LED_TEXT; }

const FX = (() => {
  const cv = $('#fx'), g = cv.getContext('2d');
  let mode = '', parts = [], w = 0, h = 0;
  function size() { const r = cv.getBoundingClientRect(); w = cv.width = Math.max(1, Math.round(r.width)); h = cv.height = Math.max(1, Math.round(r.height)); }
  function seed() {
    parts = [];
    const n = mode === 'rain' ? 140 : mode === 'void' ? 46 : mode === 'sun' ? 26 : mode === 'dust' ? 34 : 0;
    const glyphs = Array.from((window.LED[set.lang] || '').replace(/[\s✦]/g, ''));
    for (let k = 0; k < n; k++) parts.push({ x: Math.random() * w, y: Math.random() * h, v: 0.4 + Math.random(), s: Math.random(), ch: glyphs[k % glyphs.length] || '*' });
  }
  function frame() {
    g.clearRect(0, 0, w, h);
    for (const p of parts) {
      if (mode === 'rain') {
        p.y += 14 * p.v; p.x -= 2 * p.v; if (p.y > h) { p.y = -20; p.x = Math.random() * w * 1.1; }
        g.strokeStyle = `rgba(200,220,255,${0.18 + p.s * 0.25})`; g.lineWidth = 1; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 3, p.y + 16 + p.s * 10); g.stroke();
      } else if (mode === 'void') {
        p.y += 0.6 * p.v; if (p.y > h + 30) { p.y = -30; p.x = Math.random() * w; }
        g.fillStyle = `rgba(255,236,170,${0.25 + p.s * 0.55})`; g.font = `${14 + p.s * 22}px sans-serif`; g.fillText(p.ch, p.x, p.y);
      } else if (mode === 'sun') {
        p.y -= 0.15 * p.v; p.x += Math.sin((p.y + p.s * 300) / 50) * 0.4; if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        g.fillStyle = `rgba(255,250,210,${0.25 + p.s * 0.35})`; g.beginPath(); g.arc(p.x, p.y, 1.5 + p.s * 2.5, 0, 7); g.fill();
      } else if (mode === 'dust') {
        p.x += 0.5 * p.v; p.y += Math.sin(p.x / 40 + p.s * 9) * 0.3; if (p.x > w + 10) { p.x = -10; p.y = h * (0.45 + Math.random() * 0.55); }
        g.fillStyle = `rgba(190,160,120,${0.18 + p.s * 0.25})`; g.beginPath(); g.arc(p.x, p.y, 2 + p.s * 4, 0, 7); g.fill();
      }
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('resize', () => { size(); seed(); });
  size(); requestAnimationFrame(frame);
  return { mode(m) { m = m || ''; if (m === mode) return; mode = m; $('#stage').classList.toggle('still', m === 'still'); $('#stage').classList.toggle('void', m === 'void'); size(); seed(); } };
})();

// ---- input ----
$('#text').addEventListener('pointerdown', e => {
  const w = e.target.closest('.w');
  if (w && !w.classList.contains('got') && st.phase === 'story') { e.stopPropagation(); e.preventDefault(); pick(w); }
});
['#stage', '#box'].forEach(s => $(s).addEventListener('pointerdown', e => {
  if (e.target.closest('.w:not(.got)')) return;
  if (e.button > 0) return;
  advance();
}));
window.addEventListener('keydown', e => {
  if (e.repeat) return;
  if (e.code === 'Escape') { $('#settings').classList.contains('on') ? closeSettings() : openSettings(); return; }
  if (st.phase === 'story' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight')) { e.preventDefault(); advance(); }
  else if (st.phase === 'compose' && e.code === 'Enter') { e.preventDefault(); cast(); }
});

// ---- title, settings ----
function applyLang() {
  document.documentElement.lang = set.lang;
  document.title = T('title');
  $$('[data-t]').forEach(el => { el.textContent = T(el.dataset.t); });
  $$('[data-lang]').forEach(b => b.classList.toggle('sel', b.dataset.lang === set.lang));
  ledText();
  renderPouch();
  if (st.phase === 'story') { const e = lineOf(); if (e && Array.isArray(e.l)) { $('#name').textContent = NAMES[e.l[0]][set.lang]; build(textOf(e.l)); ready(); } }
  if (st.phase === 'compose') renderCompose();
  if (st.phase === 'end') showEnd();
}
function applySet() {
  $('#sMusic').value = Math.round(set.music * 100); $('#sSfx').value = Math.round(set.sfx * 100); $('#sVoice').value = Math.round(set.voice * 100);
  Sound.setVol('music', set.music); Sound.setVol('sfx', set.sfx); Sound.setVol('voice', set.voice);
  $$('#sSpeed button').forEach(b => b.classList.toggle('sel', +b.dataset.sp === set.speed));
  $('#sShakeOn').classList.toggle('sel', set.shake); $('#sShakeOff').classList.toggle('sel', !set.shake);
  const fs = !!document.fullscreenElement;
  $('#sFullOn').classList.toggle('sel', fs); $('#sFullOff').classList.toggle('sel', !fs);
}
let before = 'title';
function openSettings() { if (st.phase === 'settings') return; before = st.phase; st.phase = 'settings'; applySet(); $('#settings').classList.add('on'); }
function closeSettings() { $('#settings').classList.remove('on'); st.phase = before; }
$('#gear').onclick = e => { e.stopPropagation(); openSettings(); };
$('#bSet').onclick = openSettings;
$('#bClose').onclick = closeSettings;
$('#bHome').onclick = () => { $('#settings').classList.remove('on'); goTitle(); };
[['#sMusic', 'music'], ['#sSfx', 'sfx'], ['#sVoice', 'voice']].forEach(([s, k]) => $(s).addEventListener('input', e => { set[k] = e.target.value / 100; Sound.setVol(k, set[k]); saveSet(); }));
$$('#sSpeed button').forEach(b => b.onclick = () => { set.speed = +b.dataset.sp; saveSet(); applySet(); });
$('#sShakeOn').onclick = () => { set.shake = true; saveSet(); applySet(); };
$('#sShakeOff').onclick = () => { set.shake = false; saveSet(); applySet(); };
$('#sFullOn').onclick = () => { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); setTimeout(applySet, 300); };
$('#sFullOff').onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); setTimeout(applySet, 300); };
$$('[data-lang]').forEach(b => b.onclick = e => { e.stopPropagation(); set.lang = b.dataset.lang; saveSet(); applyLang(); });

function goTitle() {
  st.phase = 'title';
  Sound.stopVoice(); LED.set(0);
  $$('.screen').forEach(s => s.classList.remove('on'));
  $('#title').classList.add('on');
  const s = saved();
  $('#bCont').style.display = s && (s.track !== 'main' || s.i > 0) ? '' : 'none';
  Sound.setMood('title'); look.mood = 'title';
}
function newGame() {
  const keep = (saved() || {}).found || st.found || [];
  st = Object.assign(st, { track: 'main', i: 0, pouch: [], slots: [null, null], found: keep, hint: 0, last: null, cast: null });
  look.bg = look.img = look.chars = look.mood = null;
  $$('.screen').forEach(s => s.classList.remove('on'));
  renderPouch();
  show();
}
function cont() {
  const s = saved(); if (!s) return newGame();
  Object.assign(st, { track: s.track, i: s.i, pouch: s.pouch || [], found: s.found || [], hint: s.hint || 0, last: s.last, cast: s.cast, slots: [null, null] });
  if (!trackOf(st.track)[st.i]) { st.track = 'main'; st.i = 0; }
  $$('.screen').forEach(x => x.classList.remove('on'));
  renderPouch();
  show();
}
$('#bStart').onclick = () => { Sound.init(); newGame(); };
$('#bCont').onclick = () => { Sound.init(); cont(); };
$('#sVer').textContent = VERSION;

// preload pictures once the title is up
window.addEventListener('load', () => {
  const imgs = ['bg/bg_field_morning', 'bg/bg_field_hill', 'bg/bg_field_path', 'bg/bg_forest_edge', 'bg/bg_village_hill', 'scn/scn_liselle_arrive', 'scn/scn_boar_boxed', 'scn/scn_alt_haru_parcel', 'scn/plaza_box', 'char/haru', 'char/liselle', 'char/popo', 'char/boar'];
  setTimeout(() => imgs.forEach(n => { const i = new Image(); i.src = `img/${n}.webp`; }), 800);
});

// test address for screenshots: ?at=compose | ?at=<track>:<line> (e.g. odd:15) | ?at=end:odd
const qs = new URLSearchParams(location.search), at = qs.get('at');
if (qs.get('lang') && UI.title[qs.get('lang')]) set.lang = qs.get('lang');
applyLang(); applySet(); goTitle();
setBg('bg_crosswalk_rain');
if (at) {
  const [tk, n] = at.split(':');
  $$('.screen').forEach(s => s.classList.remove('on'));
  if (tk === 'compose') { st.track = 'main'; st.i = COMPOSE_AT; st.pouch = ALL_WORDS.slice(); renderPouch(); show(); }
  else if (tk === 'end') { st.found = ['odd']; st.last = n || 'odd'; if (!st.found.includes(st.last)) st.found.push(st.last); showEnd(); }
  else { st.track = tk; st.i = +n || 0; st.pouch = ALL_WORDS.slice(); st.cast = (RECIPES.find(r => r.id === tk) || {}).words ? [RECIPES.find(r => r.id === tk).words[1], RECIPES.find(r => r.id === tk).words[0]] : null; renderPouch(); show(); }
}

// play_check probe: accepted inputs (advance, pick, slot) while the player is in the story or the quote slots
window.__playType = 'tap';
window.__play = () => (st.phase === 'story' || st.phase === 'compose') ? st.inputs : null;
})();
