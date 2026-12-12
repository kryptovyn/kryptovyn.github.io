// Anonymous visit counter for kryptovyn.github.io.
// No cookies, no personal data: it only bumps anonymous counters at abacus.jasoncameron.dev.
//   v-YYYYMMDD           visitors that day (one per browser per day)
//   o-<game>-YYYYMMDD    times a game page was opened that day
//   play-<game>-YYYYMMDD, drill-<game>-YYYYMMDD  matches / drills started (the game calls window.kvCount)
(function () {
  if (location.hostname !== 'kryptovyn.github.io') return
  try { if (localStorage.getItem('kv_off') === '1') return } catch (e) {}  // ?kv_off=1: the owner's own and test visits are not counted (head block sets the mark)
  var NS = 'kryptovyn-hub', BASE = 'https://abacus.jasoncameron.dev/hit/' + NS + '/'
  var d = new Date(Date.now() + 9 * 3600e3), day = d.toISOString().slice(0, 10).replace(/-/g, '')
  var seg = location.pathname.split('/')[1] || '', game = /^[a-z0-9-]{2,40}$/.test(seg) && seg !== 'devlog' ? seg : ''
  function hit(key) { try { fetch(BASE + key, { mode: 'cors', keepalive: true }).catch(function () {}) } catch (e) {} }
  var seen = null
  try { seen = localStorage.getItem('kv_day') } catch (e) {}
  if (seen !== day) { hit('v-' + day); try { localStorage.setItem('kv_day', day) } catch (e) {} }
  if (game) hit('o-' + game + '-' + day)
  window.kvCount = function (what) { if (game && /^[a-z]{2,12}$/.test(what)) hit(what + '-' + game + '-' + day) }
})()
