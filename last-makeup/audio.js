// Sounds are made in code (Web Audio): room hum, drones, cloth, stingers. One music file under them: audio/night.mp3
// (ACE-Step 1.5, local, instrumental: README). Music = the bed + that track (BGM slider), effects = everything else (SFX slider).
// Silent under automation (tests): nothing is loaded or played.
window.Sound = (() => {
  let ctx = null, master, music, sfx, noiseBuf, cloth = null, bed = null, track = null, trackOn = false;
  const TRACK_GAIN = 0.32;   // the track sits under the code sounds
  const vol = { music: 0.7, sfx: 0.8 };
  const muted = !!navigator.webdriver || /[?&]mute/.test(location.search);

  function init() {
    if (ctx || muted) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    music = ctx.createGain(); music.gain.value = vol.music; music.connect(master);
    sfx = ctx.createGain(); sfx.gain.value = vol.sfx; sfx.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function resume() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }
  function setVol(kind, v) {
    vol[kind] = v;
    if (!ctx) return;
    (kind === 'music' ? music : sfx).gain.setTargetAtTime(v, ctx.currentTime, 0.05);
  }
  const now = () => ctx.currentTime;
  function noise(dest, { type = 'lowpass', freq = 1000, q = 0.7, gain = 0.2, t = 0, dur = 0.3, attack = 0.005, loop = false } = {}) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = loop || dur > 1.8;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); const t0 = now() + t;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack);
    if (dur) g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t0, Math.random()); if (dur) src.stop(t0 + dur + 0.05);
    return { src, f, g };
  }
  function tone(dest, { type = 'sine', freq = 220, to = null, gain = 0.2, t = 0, dur = 0.5, attack = 0.005 } = {}) {
    const o = ctx.createOscillator(); o.type = type; const t0 = now() + t;
    o.frequency.setValueAtTime(freq, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.05);
  }

  // ambience beds: 'room' fluorescent hum + low drone, 'memory' tape hiss + lower drone, 'cold' hum + wind
  function ambience(kind) {
    if (!ctx) return;
    if (bed && bed.kind === kind) return;
    if (bed) { const old = bed; old.g.gain.setTargetAtTime(0, now(), 0.6); setTimeout(() => old.nodes.forEach(n => { try { n.stop(); } catch (e) {} }), 3000); }
    bed = null;
    if (!kind) return;
    const g = ctx.createGain(); g.gain.value = 0; g.connect(music); g.gain.setTargetAtTime(1, now(), 1.2);
    const nodes = [];
    const osc = (type, f, gain, lp) => {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
      const gg = ctx.createGain(); gg.gain.value = gain;
      if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); fl.connect(gg); } else o.connect(gg);
      gg.connect(g); o.start(); nodes.push(o); return { o, gg };
    };
    const hiss = (freq, gain, type = 'bandpass') => {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.5;
      const gg = ctx.createGain(); gg.gain.value = gain; s.connect(f); f.connect(gg); gg.connect(g); s.start(); nodes.push(s); return gg;
    };
    const base = kind === 'memory' ? 41.2 : 55;
    osc('sawtooth', base, 0.05, 160); osc('sawtooth', base * 1.012, 0.05, 160); osc('sine', base * 1.5, 0.015);
    if (kind !== 'memory') { osc('sine', 100, 0.012); osc('sine', 200, 0.006); hiss(3200, 0.006); }
    if (kind === 'memory') hiss(1800, 0.012);
    if (kind === 'cold') hiss(400, 0.03, 'lowpass');
    // slow swell
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.25;
    lfo.connect(lg); lg.connect(g.gain); lfo.start(); nodes.push(lfo);
    bed = { kind, g, nodes };
  }

  const fx = {
    phone() { for (let i = 0; i < 3; i++) { tone(sfx, { type: 'square', freq: 150, gain: 0.05, t: i * 0.55, dur: 0.38, attack: 0.02 }); noise(sfx, { type: 'bandpass', freq: 300, gain: 0.08, t: i * 0.55, dur: 0.38 }); } },
    slap() { noise(sfx, { type: 'highpass', freq: 1500, gain: 0.6, dur: 0.12 }); tone(sfx, { freq: 120, to: 60, gain: 0.4, dur: 0.18 }); },
    thud() { tone(sfx, { freq: 90, to: 35, gain: 0.7, dur: 0.5 }); noise(sfx, { freq: 400, gain: 0.4, dur: 0.35 }); for (let i = 1; i < 4; i++) tone(sfx, { freq: 80, to: 40, gain: 0.3 / i, t: i * 0.22, dur: 0.3 }); },
    bite() { for (let i = 0; i < 5; i++) noise(sfx, { type: 'bandpass', freq: 900 + i * 300, q: 3, gain: 0.35, t: i * 0.04, dur: 0.06 }); tone(sfx, { type: 'sawtooth', freq: 300, to: 180, gain: 0.08, t: 0.15, dur: 0.6 }); },
    scratch() { for (let i = 0; i < 3; i++) { const n = noise(sfx, { type: 'bandpass', freq: 2500, q: 4, gain: 0.3, t: i * 0.09, dur: 0.12 }); n.f.frequency.linearRampToValueAtTime(5000, now() + i * 0.09 + 0.12); } },
    static() { noise(sfx, { type: 'highpass', freq: 2000, gain: 0.12, dur: 1.4, attack: 0.05 }); },
    knock() { for (let i = 0; i < 3; i++) { tone(sfx, { freq: 140, to: 70, gain: 0.7, t: i * 0.5, dur: 0.22 }); noise(sfx, { freq: 700, gain: 0.35, t: i * 0.5, dur: 0.1 }); } },
    heart() { for (let i = 0; i < 2; i++) { tone(sfx, { freq: 60, to: 40, gain: 0.6, t: i * 0.9, dur: 0.18 }); tone(sfx, { freq: 55, to: 38, gain: 0.45, t: i * 0.9 + 0.22, dur: 0.18 }); } },
    sting() { [233, 247, 349, 370, 523].forEach((f, i) => tone(sfx, { type: i % 2 ? 'sawtooth' : 'sine', freq: f, gain: 0.07, dur: 2.2, attack: 0.01 })); noise(sfx, { type: 'highpass', freq: 3000, gain: 0.25, dur: 0.6 }); tone(sfx, { freq: 70, to: 30, gain: 0.6, dur: 1.2 }); },
    tick() { noise(sfx, { type: 'bandpass', freq: 4000, q: 8, gain: 0.25, dur: 0.03 }); },
    bell() { tone(sfx, { freq: 392, gain: 0.12, dur: 2.5 }); tone(sfx, { freq: 784, gain: 0.04, dur: 1.5 }); },
    open() { tone(sfx, { freq: 196, to: 98, gain: 0.15, dur: 2.5, attack: 0.3 }); noise(sfx, { freq: 600, gain: 0.08, dur: 2, attack: 0.5 }); },
    puff() { noise(sfx, { freq: 700, gain: 0.08, dur: 0.18, attack: 0.02 }); },
    page() { noise(sfx, { type: 'bandpass', freq: 2200, q: 1, gain: 0.025, dur: 0.07 }); },
  };
  function play(name) { resume(); if (ctx && fx[name]) fx[name](); }
  // the cut before a scare: everything goes silent for sec seconds
  function cut(sec) {
    if (!ctx) return;
    master.gain.cancelScheduledValues(now()); master.gain.setValueAtTime(0, now()); master.gain.setValueAtTime(1, now() + sec);
  }
  // cloth on skin: a noise band that follows the finger speed (0..1), tool 'cloth' or 'puff'
  function rub(speed, tool) {
    if (!ctx) return;
    if (!cloth) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0; s.connect(f); f.connect(g); g.connect(sfx); s.start();
      cloth = { f, g };
    }
    cloth.f.frequency.setTargetAtTime(tool === 'puff' ? 600 : 1500 + speed * 1500, now(), 0.03);
    cloth.g.gain.setTargetAtTime(Math.min(1, speed) * (tool === 'puff' ? 0.12 : 0.22), now(), 0.04);
  }
  // the music track: loaded once, looped, faded in and out (memory scenes keep it, the title stops it)
  let trackBuf = null, trackLoad = null;
  function song(on) {
    trackOn = on;
    if (!ctx) return;
    if (on && !trackBuf) {
      if (!trackLoad) trackLoad = fetch('audio/night.mp3').then(r => r.arrayBuffer()).then(b => ctx.decodeAudioData(b))
        .then(buf => { trackBuf = buf; song(trackOn); }).catch(() => {});
      return;
    }
    if (on && !track) {
      const src = ctx.createBufferSource(); src.buffer = trackBuf; src.loop = true;
      const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(music); src.start();
      g.gain.setTargetAtTime(TRACK_GAIN, now(), 2.5); track = { src, g };
    } else if (!on && track) {
      const t = track; track = null; t.g.gain.setTargetAtTime(0, now(), 0.8); setTimeout(() => { try { t.src.stop(); } catch (e) {} }, 4000);
    }
  }
  return { resume, setVol, ambience, play, cut, rub, song, vol, get muted() { return muted; } };
})();
