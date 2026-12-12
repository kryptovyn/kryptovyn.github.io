// Click + source tracking for kryptovyn.github.io (served as /track.js; written by gamedev-kit/tools/hub_track.py).
// Service-free: it only calls window.kvTrack(name, params), which the head block defines when a measurement id is set
// (gamedev-kit/web/hub_analytics.json). No id = no kvTrack = this script stops at once: no event, no storage, no error.
//   visit           once per tab session on landing: source_group (search · ai · youtube · other · direct), landing page, referrer host
//   <data-track>    a click on any [data-track] element: link_url, page_path, game (data-game), source_group
(function () {
  var AI = ['chatgpt.com', 'chat.openai.com', 'perplexity.ai', 'gemini.google.com', 'copilot.microsoft.com', 'claude.ai']
  var AI_UTM = /^(chatgpt(\.com)?|chat\.openai\.com|openai|perplexity(\.ai)?|gemini(\.google\.com)?|copilot(\.microsoft\.com)?|claude(\.ai)?)$/
  function host(u) { try { return new URL(u).hostname.toLowerCase() } catch (e) { return '' } }
  function under(h, d) { return h === d || h.slice(-d.length - 1) === '.' + d }
  function search(h) { return /(^|\.)google\.[a-z.]+$/.test(h) || under(h, 'naver.com') || under(h, 'daum.net') || under(h, 'bing.com') }
  // AI first: gemini.google.com is a google host but an AI answer
  function group(ref, utm) {
    utm = String(utm || '').toLowerCase().trim()
    if (utm) {
      if (AI_UTM.test(utm)) return 'ai'
      if (/^(youtube|youtube\.com|yt)$/.test(utm)) return 'youtube'
      if (/^(google|naver|daum|bing)$/.test(utm)) return 'search'
    }
    var h = host(ref)
    if (!h) return utm ? 'other' : 'direct'
    if (AI.some(function (d) { return under(h, d) })) return 'ai'
    if (under(h, 'youtube.com') || h === 'youtu.be') return 'youtube'
    if (search(h)) return 'search'
    return 'other'
  }
  window.kvSourceGroup = group
  if (typeof window.kvTrack !== 'function') return
  var sg = ''
  try { sg = sessionStorage.getItem('kv_sg') || '' } catch (e) {}
  if (!sg) {
    var rh = host(document.referrer), utm = ''
    try { utm = new URLSearchParams(location.search).get('utm_source') || '' } catch (e) {}
    if (rh && rh === location.hostname && !utm) sg = 'internal'  // opened from our own page (new tab): not a new visit
    else {
      sg = group(document.referrer, utm)
      window.kvTrack('visit', { source_group: sg, landing_page: location.pathname, referrer_host: rh })
    }
    try { sessionStorage.setItem('kv_sg', sg) } catch (e) {}
  }
  function click(e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-track]') : null
    if (!a) return
    var name = a.getAttribute('data-track')
    if (!/^[a-z][a-z0-9_]{1,30}$/.test(name)) return
    window.kvTrack(name, { link_url: a.href || '', page_path: location.pathname, game: a.getAttribute('data-game') || '', source_group: sg })
  }
  document.addEventListener('click', click, true)
  document.addEventListener('auxclick', function (e) { if (e.button === 1) click(e) }, true)
})()
