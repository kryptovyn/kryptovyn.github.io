// Mochi Baseball: almost every sound is made in code (WebAudio), no lyrics. Music = a light ballpark organ loop. The only files are the
// 12-14 recorded crowd laughs / groans (sfx/, CC0 from gamedev-kit/audio/laugh) for the 'laughs along' moments (game.js react()).
// Noise is only used in short bursts (under 0.25 s): the crowd is many tiny claps plus a soft chord swell, never a long hiss.
export const CLIPS = ['crowd_laugh_1', 'crowd_laugh_2', 'crowd_laugh_3', 'giggle', 'aww', 'aww_crowd', 'laugh_man']
export const audio = {
  ctx: null, master: null, musicGain: null, sfxGain: null, noise: null, log: [], buf: {}, musicOn: false, timer: 0, step: 0, nextT: 0, quiet: false,
  vol: { music: 0.6, sfx: 0.8, live: true },
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return }
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const c = this.ctx = new Ctx()
    this.master = c.createGain(); this.master.connect(c.destination)
    this.musicGain = c.createGain(); this.musicGain.connect(this.master)
    this.sfxGain = c.createGain(); this.sfxGain.connect(this.master)
    const len = c.sampleRate * 0.5, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    this.noise = buf
    this.load()
    this.apply()
    if (this.musicOn) this.music(true)
  },
  // recorded clips: fetched once after the first tap; a clip that has not arrived yet is just skipped
  load() {
    for (const k of CLIPS) fetch('sfx/' + k + '.ogg').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((a) => new Promise((ok, no) => this.ctx.decodeAudioData(a, ok, no))).then((d) => { this.buf[k] = d }).catch(() => {})
  },
  clip(name, vol = 1) {
    this.log.push(name); if (this.log.length > 80) this.log.shift()
    const d = this.buf[name]; if (!this.ctx || !this.vol.live || !d) return false
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = d; g.gain.value = vol; s.connect(g); g.connect(this.sfxGain); s.start()
    return true
  },
  apply() {
    if (!this.ctx) return
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(this.vol.live ? 1 : 0, t, 0.03)
    this.musicGain.gain.setTargetAtTime(this.vol.music * (this.quiet ? 0.22 : 0.5), t, 0.2)
    this.sfxGain.gain.setTargetAtTime(this.vol.sfx, t, 0.03)
  },
  // one tone: type, start freq, end freq, length, volume, delay
  tone(type, f0, f1, len, vol = 0.3, at = 0, out = this.sfxGain) {
    const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain()
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02)
  },
  // one noise burst through a filter: type, freq start, freq end, length, volume, delay
  hiss(type, f0, f1, len, vol = 0.3, at = 0, q = 0.8) {
    const c = this.ctx, t = c.currentTime + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
    s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len)
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(f); f.connect(g); g.connect(this.sfxGain); s.start(t, Math.random() * 0.3); s.stop(t + len + 0.02)
  },
  // a soft chord that swells and fades: the crowd's "waaah" without a voice
  swell(freqs, len, vol, at = 0) {
    const c = this.ctx, t = c.currentTime + at, g = c.createGain(), f = c.createBiquadFilter()
    f.type = 'bandpass'; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1300, t + len * 0.4); f.frequency.linearRampToValueAtTime(800, t + len); f.Q.value = 0.7
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    for (const fr of freqs) for (const det of [-9, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(fr, t); o.frequency.linearRampToValueAtTime(fr * 1.06, t + len * 0.5); o.detune.value = det + Math.random() * 8; o.connect(f); o.start(t); o.stop(t + len + 0.05) }
    f.connect(g); g.connect(this.sfxGain)
  },
  claps(n, len, vol, at = 0) { for (let i = 0; i < n; i++) this.hiss('bandpass', 900 + Math.random() * 1400, 700, 0.03 + Math.random() * 0.02, vol * (0.5 + Math.random() * 0.5), at + Math.random() * len, 1.4) },
  play(name, v = 1, p = 1) {
    this.log.push(name); if (this.log.length > 80) this.log.shift()
    if (!this.ctx || !this.vol.live) return
    const T = (...a) => this.tone(...a), H = (...a) => this.hiss(...a)
    switch (name) {
      case 'click': T('triangle', 660, 880, 0.07, 0.18); break
      case 'deny': T('square', 200, 140, 0.16, 0.12); break
      case 'tick': T('sine', 520 * p, 540 * p, 0.04, 0.09 * v); break
      case 'whoosh': H('bandpass', 420, 2600, 0.16, 0.26 * v, 0, 1.2); break
      case 'throw': H('bandpass', 900, 2200, 0.1, 0.14 * v, 0, 1.4); T('sine', 300, 520, 0.09, 0.06); break
      // bat on ball: a hard click, the wood, a low body, the air
      case 'crack': H('highpass', 2600, 1000, 0.06, 0.6 * v); T('triangle', 1150 * p, 300, 0.08, 0.55 * v); T('sine', 210, 60, 0.2, 0.55 * v); T('square', 2100 * p, 700, 0.025, 0.18 * v); break
      case 'crackBig': H('highpass', 3000, 900, 0.09, 0.8); T('triangle', 1300, 260, 0.11, 0.7); T('sine', 180, 42, 0.42, 0.9); T('square', 2400, 600, 0.03, 0.22); T('sine', 1760, 1760, 0.5, 0.1, 0.03); T('sine', 2640, 2640, 0.6, 0.07, 0.08); break
      case 'tip': T('triangle', 900 * p, 500, 0.05, 0.3 * v); H('highpass', 2400, 1600, 0.04, 0.25 * v); break
      // ball in the mitt: a fat leather pop
      case 'pop': H('lowpass', 1500, 300, 0.09, 0.7 * v); T('sine', 240 * p, 90, 0.12, 0.6 * v); T('triangle', 520, 200, 0.05, 0.25 * v); break
      case 'thud': T('sine', 150 * p, 48, 0.2, 0.5 * v); H('lowpass', 900, 200, 0.09, 0.22 * v); break
      case 'bonk': T('triangle', 320, 150, 0.14, 0.5 * v); T('sine', 120, 60, 0.2, 0.4 * v); break
      case 'strike': T('square', 520, 520, 0.09, 0.14); T('square', 780, 780, 0.2, 0.16, 0.11); break
      case 'ball': T('triangle', 330, 300, 0.14, 0.2); break
      case 'foul': T('triangle', 440, 330, 0.1, 0.2); T('triangle', 330, 250, 0.14, 0.18, 0.1); break
      case 'out': T('square', 392, 392, 0.1, 0.13); T('square', 294, 294, 0.1, 0.13, 0.11); T('square', 196, 196, 0.24, 0.15, 0.22); break
      // strikeout: three punches and a ring
      case 'k': for (let i = 0; i < 3; i++) { T('sine', 190, 60, 0.14, 0.7, i * 0.13); H('lowpass', 1800, 400, 0.06, 0.4, i * 0.13) } T('square', 880, 880, 0.3, 0.14, 0.4); T('square', 1320, 1320, 0.34, 0.1, 0.44); break
      case 'safe': T('triangle', 523, 523, 0.1, 0.2); T('triangle', 784, 784, 0.22, 0.22, 0.1); break
      case 'hit': [523, 659, 784].forEach((f, i) => T('triangle', f, f, 0.16, 0.22, i * 0.07)); break
      case 'score': [784, 988, 1175, 1568].forEach((f, i) => { T('triangle', f, f, 0.2, 0.22, i * 0.07); T('sine', f * 2, f * 2, 0.16, 0.06, i * 0.07) }); break
      case 'cheer': this.claps(Math.round(26 * v), 0.9, 0.16); this.swell([330, 415, 494], 1.0, 0.035 * v); break
      case 'roar': this.claps(90, 2.6, 0.2); this.swell([262, 330, 392, 523], 2.8, 0.07); this.swell([392, 494, 587], 2.2, 0.045, 0.5); break
      case 'aw': this.swell([233, 277], 0.9, 0.035); T('triangle', 392, 330, 0.3, 0.12); break
      case 'homer': [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { T('triangle', f, f, 0.24, 0.24, 0.25 + i * 0.1); T('square', f / 2, f / 2, 0.2, 0.05, 0.25 + i * 0.1) }); break
      case 'whistle': T('sine', 500, 1900, 0.5, 0.08 * v); break
      case 'boom': T('sine', 110, 40, 0.35, 0.6 * v); H('lowpass', 2600, 500, 0.12, 0.45 * v); for (let i = 0; i < 8; i++) H('highpass', 4000, 3000, 0.03, 0.12 * v, 0.1 + Math.random() * 0.5); break
      // the organ call before the player's at-bats
      case 'charge': [392, 523, 659, 784, 659, 784].forEach((f, i) => { const at = [0, 0.13, 0.26, 0.39, 0.6, 0.73][i], len = i === 3 ? 0.2 : i === 5 ? 0.42 : 0.12; T('square', f, f, len, 0.09, at); T('triangle', f / 2, f / 2, len, 0.12, at) }); break
      case 'lock': T('sine', 1320, 1320, 0.12, 0.14); T('sine', 1980, 1980, 0.18, 0.1, 0.05); break
      case 'star': T('triangle', 1047 * p, 1047 * p, 0.14, 0.24); T('sine', 2093 * p, 2093 * p, 0.22, 0.1, 0.03); break
      case 'gold': [1319, 1568, 2093].forEach((f, i) => { T('triangle', f, f, 0.2, 0.2, i * 0.06); T('sine', f * 1.5, f * 1.5, 0.2, 0.06, i * 0.06) }); break
      case 'win': [523, 523, 659, 784, 1047, 784, 1047].forEach((f, i) => { const at = [0, 0.12, 0.24, 0.36, 0.5, 0.7, 0.82][i]; T('triangle', f, f, i === 6 ? 0.5 : 0.14, 0.24, at); T('square', f / 2, f / 2, i === 6 ? 0.5 : 0.12, 0.06, at) }); break
      case 'lose': [392, 370, 330, 262].forEach((f, i) => T('triangle', f, f * 0.97, i === 3 ? 0.5 : 0.2, 0.2, i * 0.2)); break
      case 'intro': T('triangle', 392, 392, 0.14, 0.16); T('triangle', 523, 523, 0.14, 0.16, 0.12); T('triangle', 659, 659, 0.24, 0.18, 0.24); break
      case 'step': T('sine', 140 * p, 90, 0.04, 0.12 * v); break
    }
  },
  // ---- music: a bouncy organ loop (I-IV-V-I), 132 bpm in eighths, scheduled a little ahead
  music(on) {
    this.musicOn = on
    clearInterval(this.timer); this.timer = 0
    if (!on || !this.ctx) return
    this.nextT = this.ctx.currentTime + 0.1; this.step = 0
    this.timer = setInterval(() => this.schedule(), 120)
  },
  schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return
    if (this.nextT < c.currentTime) this.nextT = c.currentTime + 0.05
    const CH = [[262, 330, 392], [349, 440, 523], [392, 494, 587], [262, 330, 392], [220, 262, 330], [349, 440, 523], [392, 494, 587], [392, 494, 587]]
    const MEL = [0, 2, 1, 2, 0, 2, 1, -1, 2, 1, 0, 1, 2, -1, 1, 0], beat = 60 / 132 / 2
    while (this.nextT < c.currentTime + 0.4) {
      const s = this.step++, bar = Math.floor(s / 8) % 8, ch = CH[bar], at = this.nextT - c.currentTime, m = MEL[s % 16]
      if (this.vol.music > 0.01) {
        if (m >= 0) { this.tone('triangle', ch[m] * 2, ch[m] * 2, 0.2, 0.1, at, this.musicGain); this.tone('square', ch[m] * 2, ch[m] * 2, 0.1, 0.018, at, this.musicGain) }
        if (s % 4 === 0) this.tone('sine', ch[0] / 2, ch[0] / 2, 0.36, 0.22, at, this.musicGain)
        if (s % 4 === 2) { this.tone('triangle', ch[1], ch[1], 0.1, 0.07, at, this.musicGain); this.tone('triangle', ch[2], ch[2], 0.1, 0.07, at, this.musicGain) }
      }
      this.nextT += beat
    }
  },
}
