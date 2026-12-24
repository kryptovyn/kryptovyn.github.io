// Sound files only (portals refuse sound made in code). Music: Juhani Junkala, effects: Kenney, both CC0.
const FX = { hop: 0.35, hit: 0.9, ten: 0.4, win: 0.7, lose: 0.55, click: 0.45, count: 0.4 }, buf = {}
let ac = null, src = null, gain = null, ok = () => false, music = () => false
const quiet = navigator.webdriver || /[?&]mute/.test(location.search), raw = {}
export const sound = {
  setup(fx, mus) { ok = fx; music = mus },
  // the small effects first (part of the loading), the music while the title is up
  load: (tick) => Promise.all(Object.keys(FX).map((n) => fetch(`audio/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => { raw[n] = b }).catch(() => {}).finally(tick))),
  later: () => fetch('audio/music.mp3').then((r) => r.arrayBuffer()).then((b) => { raw.music = b; if (ac) decode() }).catch(() => {}),
  unlock() {
    if (quiet) return
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); gain = ac.createGain(); gain.gain.value = 0.28; gain.connect(ac.destination); decode() }
    if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {})
  },
  play(n, rate = 1) { if (!ac || !buf[n] || !ok()) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = FX[n]; s.connect(g); g.connect(ac.destination); s.start() },
  // called whenever a switch, a pause, an ad or a hidden page changes what may be heard
  refresh(down = false) {
    if (!ac) return
    if (document.hidden) { ac.suspend(); return } if (ac.state === 'suspended') ac.resume().catch(() => {})
    const want = music() && buf.music
    if (want && !src) { src = ac.createBufferSource(); src.buffer = buf.music; src.loop = true; src.connect(gain); src.start() }
    if (!want && src) { src.stop(); src = null }
    gain.gain.setTargetAtTime(down ? 0.1 : 0.28, ac.currentTime, 0.1)
  },
  state: () => ({ ready: Object.keys(buf).length, music: !!src, ctx: ac?.state }),
}
function decode() { for (const n of Object.keys(raw)) { const b = raw[n]; delete raw[n]; ac.decodeAudioData(b, (d) => { buf[n] = d; if (n === 'music') sound.refresh() }, () => {}) } }
