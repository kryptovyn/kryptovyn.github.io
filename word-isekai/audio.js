// Sound with no music files: WebAudio plays a soft loop per mood and short effects. Voice lines are ogg files.
window.Sound = (() => {
  let ctx = null, music = null, sfxBus = null, mood = '', timer = 0, step = 0, voiceEl = null;
  const vol = { music: 0.6, sfx: 0.8, voice: 0.9 };
  const NOTE = n => 440 * Math.pow(2, (n - 69) / 12);
  // mood: notes of a slow arpeggio, a low drone, seconds per step
  const MOODS = {
    rain: { arp: [57, 60, 64, 62, 60, 57, 55, 57], drone: 45, dt: 0.62, wave: 'sine', gain: 0.05 },
    void: { arp: [76, 0, 79, 0, 74, 0, 0, 0], drone: 0, dt: 0.7, wave: 'sine', gain: 0.03 },
    field: { arp: [67, 71, 74, 76, 74, 71, 72, 69, 67, 64, 66, 69], drone: 43, dt: 0.36, wave: 'triangle', gain: 0.045 },
    tense: { arp: [50, 50, 53, 50, 56, 50, 55, 53], drone: 38, dt: 0.19, wave: 'square', gain: 0.022 },
    still: { arp: [72, 0, 0, 79, 0, 0, 76, 0], drone: 48, dt: 0.5, wave: 'sine', gain: 0.03 },
    title: { arp: [64, 67, 71, 72, 71, 67, 69, 72, 76, 74, 72, 67], drone: 40, dt: 0.42, wave: 'triangle', gain: 0.04 },
  };

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    music = ctx.createGain(); music.gain.value = vol.music; music.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(ctx.destination);
    timer = setInterval(tick, 60);
  }

  let nextAt = 0, droneOsc = null;
  function tick() {
    if (!ctx || !mood) return;
    const m = MOODS[mood];
    while (nextAt < ctx.currentTime + 0.3) {
      if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
      const n = m.arp[step % m.arp.length];
      if (n) tone(NOTE(n), nextAt, m.dt * 1.6, m.wave, m.gain, music);
      step++; nextAt += m.dt;
    }
  }

  function tone(f, t, len, wave, g, bus, slideTo) {
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.type = wave; o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + len);
    a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(a); a.connect(bus); o.start(t); o.stop(t + len + 0.05);
  }

  function noise(t, len, g, freq, q) {
    const n = ctx.createBufferSource(), buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    n.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q || 0.7;
    const a = ctx.createGain(); a.gain.value = g;
    n.connect(f); f.connect(a); a.connect(sfxBus); n.start(t);
  }

  function setMood(m) {
    if (!ctx || m === mood) { mood = m; return; }
    mood = m; step = 0; nextAt = ctx.currentTime + 0.1;
    if (droneOsc) { try { droneOsc.g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.4); droneOsc.o.stop(ctx.currentTime + 2); } catch (e) { /* stopped */ } droneOsc = null; }
    const d = MOODS[m] && MOODS[m].drone;
    if (d) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = NOTE(d); g.gain.value = 0.0001; g.gain.setTargetAtTime(0.05, ctx.currentTime, 1);
      o.connect(g); g.connect(music); o.start(); droneOsc = { o, g };
    }
  }

  function sfx(name) {
    if (!ctx) return;
    const t = ctx.currentTime;
    switch (name) {
      case 'tick': tone(1400, t, 0.05, 'sine', 0.04, sfxBus); break;
      case 'pick': tone(880, t, 0.12, 'triangle', 0.18, sfxBus); tone(1320, t + 0.07, 0.18, 'triangle', 0.16, sfxBus); tone(1760, t + 0.14, 0.25, 'sine', 0.12, sfxBus); break;
      case 'slot': tone(660, t, 0.1, 'triangle', 0.15, sfxBus, 990); break;
      case 'unslot': tone(700, t, 0.1, 'triangle', 0.1, sfxBus, 420); break;
      case 'cast': [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.06, 0.6, 'triangle', 0.14, sfxBus)); noise(t, 0.5, 0.2, 4000); break;
      case 'fizzle': tone(300, t, 0.5, 'sawtooth', 0.06, sfxBus, 90); break;
      case 'crash': noise(t, 0.9, 0.9, 1800); tone(70, t, 0.6, 'sine', 0.5, sfxBus, 35); break;
      case 'thud': tone(90, t, 0.35, 'sine', 0.5, sfxBus, 40); noise(t, 0.25, 0.3, 400); break;
      case 'boar': tone(140, t, 0.45, 'sawtooth', 0.12, sfxBus, 90); noise(t, 0.4, 0.25, 700, 3); break;
      case 'whoosh': noise(t, 0.6, 0.35, 2500, 2); break;
      case 'pop': tone(500, t, 0.08, 'square', 0.08, sfxBus, 900); tone(900, t + 0.08, 0.15, 'triangle', 0.1, sfxBus); break;
      case 'wing': for (let i = 0; i < 4; i++) noise(t + i * 0.16, 0.12, 0.3, 900); break;
      case 'chirp': tone(1800, t, 0.09, 'sine', 0.12, sfxBus, 2600); tone(1700, t + 0.12, 0.12, 'sine', 0.1, sfxBus, 2500); break;
      case 'bird': tone(2400, t, 0.07, 'sine', 0.08, sfxBus, 3200); tone(2600, t + 0.1, 0.07, 'sine', 0.07, sfxBus, 3400); break;
      case 'nudge': tone(300, t, 0.08, 'triangle', 0.1, sfxBus); break;
    }
  }

  function voice(id) {
    stopVoice();
    if (!id || vol.voice <= 0) return;
    voiceEl = new Audio('voice/' + id + '.ogg');
    voiceEl.volume = vol.voice;
    voiceEl.play().catch(() => {});
  }
  function stopVoice() { if (voiceEl) { voiceEl.pause(); voiceEl = null; } }

  function setVol(k, v) {
    vol[k] = v;
    if (k === 'music' && music) music.gain.value = v;
    if (k === 'sfx' && sfxBus) sfxBus.gain.value = v;
    if (k === 'voice' && voiceEl) voiceEl.volume = v;
  }

  document.addEventListener('visibilitychange', () => { if (!ctx) return; document.hidden ? ctx.suspend() : ctx.resume(); });
  return { init, setMood, sfx, voice, stopVoice, setVol };
})();
