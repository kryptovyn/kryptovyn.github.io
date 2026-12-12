// Click + source tracking for kryptovyn.github.io (served as /track.js; written by gamedev-kit/tools/hub_track.py).
// Service-free: it only calls window.kvTrack(name, params), which the head block defines when a measurement id is set
// (gamedev-kit/web/hub_analytics.json) and the browser has no ?kv_off=1 mark. No kvTrack = this script stops at once.
// The three sites (game hub · 주식 · 아이티) share one measurement id and these names, letter for letter (2026-12-12 코디네이터 지시);
// the head block adds site (game · economy · it) to every event.
//   page_view       every page: source_group (ai · search · youtube · other · direct), ai_source (which AI: host or utm
//                   name, only for ai), not_found=1 on the 404 page. The service's own page_view is off, so the first hit
//                   carries the source. utm_source is classified again every time it is in the address.
//   site_visit      on landing (first page of the tab session, a page with utm_source, or reached again from another
//                   site): source_group, ai_source
//   site_click      a click on any [data-track] element: track_name (the mark), link_url, source_group, game (hub only)
//   play            also sent for track_name play: game, source_group
//   game_start      game hub copies (/golf/ ...): the first press on the game, once per page: game, source_group
// GA4 holds events a few seconds and drops them when the page goes away (seen in Chrome's net log on the real address),
// so a click on a link to our own site in the same tab is kept in sessionStorage and sent by the next page; outside
// links open in a new tab (hub_track.py), so their page stays and sends. Clicks also carry transport_type beacon.
(function () {
  var AI = ['chatgpt.com', 'chat.openai.com', 'openai.com', 'perplexity.ai', 'gemini.google.com', 'copilot.microsoft.com', 'claude.ai',
    'wrtn.ai', 'clova-x.naver.com', 'cue.search.naver.com', 'grok.com', 'x.ai', 'chat.deepseek.com', 'you.com', 'phind.com',
    'genspark.ai', 'felo.ai', 'kagi.com', 'meta.ai', 'chat.mistral.ai']
  var AI_UTM = AI.concat(['chatgpt', 'perplexity', 'gemini', 'copilot', 'claude'])
  var SEARCH_UTM = ['google', 'naver', 'daum', 'bing', 'zum', 'duckduckgo', 'yahoo']
  function host(u) { try { return new URL(u).hostname.toLowerCase() } catch (e) { return '' } }
  function under(h, d) { return h === d || h.slice(-d.length - 1) === '.' + d }
  function search(h) {
    return /(^|\.)google\.[a-z.]+$/.test(h) || /(^|\.)yahoo\.[a-z.]+$/.test(h) ||
      ['naver.com', 'daum.net', 'bing.com', 'zum.com', 'duckduckgo.com'].some(function (d) { return under(h, d) })
  }
  // -> [source_group, ai_source]. AI first: clova-x / cue are naver hosts and gemini a google host, but AI answers
  function source(ref, utm) {
    utm = String(utm || '').toLowerCase().trim()
    if (utm) {
      if (AI_UTM.indexOf(utm) >= 0) return ['ai', utm]
      if (/^(youtube|youtube\.com|yt)$/.test(utm)) return ['youtube', '']
      if (SEARCH_UTM.indexOf(utm) >= 0) return ['search', '']
    }
    var h = host(ref)
    if (!h) return [utm ? 'other' : 'direct', '']
    if (AI.some(function (d) { return under(h, d) })) return ['ai', h]
    if (under(h, 'youtube.com') || h === 'youtu.be') return ['youtube', '']
    if (search(h)) return ['search', '']
    return ['other', '']
  }
  window.kvSourceGroup = function (ref, utm) { return source(ref, utm)[0] }
  window.kvSource = source
  if (typeof window.kvTrack !== 'function') return
  var sg = '', ai = '', utm = '', rh = host(document.referrer), visit = false
  try { var s = (sessionStorage.getItem('kv_sg') || '').split('|'); sg = s[0]; ai = s[1] || '' } catch (e) {}
  try { utm = new URLSearchParams(location.search).get('utm_source') || '' } catch (e) {}
  if (!sg || utm || (rh && rh !== location.hostname)) {
    if (rh && rh === location.hostname && !utm) sg = sg || 'internal'  // opened from our own page (new tab): not a new visit
    else { var r = source(document.referrer, utm); sg = r[0]; ai = r[1]; visit = true }
    try { sessionStorage.setItem('kv_sg', sg + '|' + ai) } catch (e) {}
  }
  function base(p) { p.source_group = sg; if (ai) p.ai_source = ai; return p }
  var pv = base({})
  if (document.querySelector('meta[name="kv-not-found"]')) pv.not_found = 1
  window.kvTrack('page_view', pv)
  if (visit) window.kvTrack('site_visit', base({}))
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
    var list = [['site_click', base({ track_name: name, link_url: a.href || '', game: game, transport_type: 'beacon' })]]
    if (name === 'play') list.push(['play', base({ game: game, transport_type: 'beacon' })])
    // our own page in this tab: this page goes away at once, the next page sends it
    var here = e.type === 'click' && a.tagName === 'A' && a.origin === location.origin && (!a.target || a.target === '_self') &&
      e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && a.href.split('#')[0] !== location.href.split('#')[0]
    if (here && keep(list)) return
    for (var j = 0; j < list.length; j++) window.kvTrack(list[j][0], list[j][1])
  }
  document.addEventListener('click', click, true)
  document.addEventListener('auxclick', function (e) { if (e.button === 1) click(e) }, true)
  var gm = document.querySelector('meta[name="kv-game"]')
  if (gm) {
    var started = false
    var start = function () {
      if (started) return
      started = true
      window.kvTrack('game_start', base({ game: gm.getAttribute('content') || '', transport_type: 'beacon' }))
    };
    // capture on window: a game canvas that stops the event still lets this see the first press
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, start, { capture: true, passive: true }) })
  }
})()
