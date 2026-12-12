// Click + source tracking for kryptovyn.github.io (served as /track.js; written by gamedev-kit/tools/hub_track.py).
// Service-free: it only calls window.kvTrack(name, params), which the head block defines when a measurement id is set
// (gamedev-kit/web/hub_analytics.json). No id = no kvTrack = this script stops at once: no event, no storage, no error.
//   page_view       every page, with source_group (the service's own page_view is off, so the first hit carries the source)
//   site_visit      on landing: source_group (search · ai · youtube · other · direct). Landing = first page of the tab session,
//                   a page opened with utm_source (classified again every time), or a page reached again from another site
//   site_click      a click on any [data-track] element: track_name (the mark), link_url, source_group, game (data-game, hub only)
//   play            also sent for track_name play: game, source_group (mark it as a key event)
// The three sites (game hub · 주식 · 아이티) share one measurement id and these names (2026-12-12 코디네이터 지시).
// Clicks go with transport_type beacon, but GA4 still holds events a few seconds and drops them when the page goes away
// (seen in Chrome's net log on the real address). So a click on a link to our own site in the same tab is kept in
// sessionStorage and sent by the next page; outside links open in a new tab (hub_track.py), so their page stays and sends.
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
  var sg = '', utm = '', rh = host(document.referrer), visit = false
  try { sg = sessionStorage.getItem('kv_sg') || '' } catch (e) {}
  try { utm = new URLSearchParams(location.search).get('utm_source') || '' } catch (e) {}
  if (!sg || utm || (rh && rh !== location.hostname)) {
    if (rh && rh === location.hostname && !utm) sg = sg || 'internal'  // opened from our own page (new tab): not a new visit
    else { sg = group(document.referrer, utm); visit = true }
    try { sessionStorage.setItem('kv_sg', sg) } catch (e) {}
  }
  window.kvTrack('page_view', { source_group: sg })
  if (visit) window.kvTrack('site_visit', { source_group: sg })
  var held = []
  try { held = JSON.parse(sessionStorage.getItem('kv_pending') || '[]'); sessionStorage.removeItem('kv_pending') } catch (e) {}
  for (var i = 0; i < held.length; i++) if (held[i] && /^(site_click|play)$/.test(held[i][0])) window.kvTrack(held[i][0], held[i][1])
  function keep(list) {
    try { sessionStorage.setItem('kv_pending', JSON.stringify(JSON.parse(sessionStorage.getItem('kv_pending') || '[]').concat(list).slice(-10))); return true } catch (e) { return false }
  }
  function click(e) {
    var a = e.target && e.target.closest ? e.target.closest('[data-track]') : null
    if (!a) return
    var name = a.getAttribute('data-track')
    if (!/^[a-z][a-z0-9_]{1,30}$/.test(name)) return
    var game = a.getAttribute('data-game') || ''
    var list = [['site_click', { track_name: name, link_url: a.href || '', source_group: sg, game: game, transport_type: 'beacon' }]]
    if (name === 'play') list.push(['play', { game: game, source_group: sg, transport_type: 'beacon' }])
    // our own page in this tab: this page goes away at once, the next page sends it
    var here = e.type === 'click' && a.tagName === 'A' && a.origin === location.origin && (!a.target || a.target === '_self') &&
      e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && a.href.split('#')[0] !== location.href.split('#')[0]
    if (here && keep(list)) return
    for (var i = 0; i < list.length; i++) window.kvTrack(list[i][0], list[i][1])
  }
  document.addEventListener('click', click, true)
  document.addEventListener('auxclick', function (e) { if (e.button === 1) click(e) }, true)
})()
