// The portal (Playgama Bridge) when its script is on the page, the plain web otherwise. The game only talks to this file.
const KEY = 'climb', B = window.bridge && !/[?&]nobridge/.test(location.search) ? window.bridge : null
export const RANK = 'top_rows'
export const portal = {
  on: false, audio: true, adOpen: false, onPause: () => {}, onAudio: () => {}, after: null, fakes: /[?&]fakerank/.test(location.search),
  async init() {
    if (!B) return
    try {
      B.engine = 'javascript'; await B.initialize(); this.on = true; this.audio = B.platform.isAudioEnabled !== false
      const E = B.EVENT_NAME
      B.platform.on(E.AUDIO_STATE_CHANGED, (v) => { this.audio = v; this.onAudio() })
      B.platform.on(E.PAUSE_STATE_CHANGED, (v) => this.onPause(v))
      B.advertisement.on(E.INTERSTITIAL_STATE_CHANGED, (s) => { if (s === 'opened') { this.adOpen = true; this.onAudio() } else if (s === 'closed' || s === 'failed') this.adDone() })
    } catch (e) { console.warn('bridge', e) }
  },
  adDone() { this.adOpen = false; this.onAudio(); const f = this.after; this.after = null; f?.() },
  // a full-screen ad between two rounds; the Bridge decides if one is due. Whatever happens, next() runs once.
  ad(next) {
    if (!this.on) return next()
    this.after = next
    try { B.advertisement.showInterstitial() } catch { return this.adDone() }
    setTimeout(() => { if (this.after === next && !this.adOpen) this.adDone() }, 1500)
  },
  progress(n) { try { if (this.on) B.setGameLoadingProgress(n) } catch {} },
  say(m) { try { if (this.on) B.platform.sendMessage(m) } catch {} },
  async load() { let t = null; try { t = this.on ? await B.storage.get(KEY, false) : localStorage.getItem(KEY) } catch {} try { return (typeof t === 'string' ? JSON.parse(t) : t) || {} } catch { return {} } },
  store(o) { const t = JSON.stringify(o); try { this.on ? B.storage.set(KEY, t).catch(() => {}) : localStorage.setItem(KEY, t) } catch {} },
  lang() { try { return this.on ? B.platform.language : navigator.language } catch { return 'en' } },
  touch() { let d = ''; try { d = this.on ? B.device.type : '' } catch {} if (d === 'desktop' && matchMedia('(pointer: coarse)').matches) d = 'tablet'; return d ? d === 'mobile' || d === 'tablet' : matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches },
  // the board: 'in_game' we draw it, 'native_popup' the portal opens its own, '' none
  rankType() { if (this.fakes) return 'in_game'; try { const t = this.on ? B.leaderboards.type : ''; return t === 'in_game' || t === 'native_popup' ? t : '' } catch { return '' } },
  send(n) { try { if (this.on && B.leaderboards.type !== 'not_available') B.leaderboards.setScore(RANK, n).catch(() => {}) } catch {} },
  popup() { try { B.leaderboards.showNativePopup(RANK).catch(() => {}) } catch {} },
  me() { if (this.fakes) return 'me'; try { return B.player.id } catch { return null } },
  async ranks() { if (this.fakes) return ['Lena', 'Abcdefghijkl', 'Kenji', 'Me', 'Zoë', 'Pablo'].map((name, i) => ({ id: i === 3 ? 'me' : 'p' + i, name, score: 412 - i * 61, rank: i + 1 })); return (await B.leaderboards.getEntries(RANK)) || [] },
}
