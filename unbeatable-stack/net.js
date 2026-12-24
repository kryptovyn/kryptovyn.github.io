// World record line and top 10 (server/worker.js). No words on the screen: the robot's wins, people's wins, places and
// three-letter names. If the server does not answer, all of it stays hidden and the game goes on as before.
// Local runs and ?auto never send anything; tools/net_check.mjs tests against its own copy with ?net.
const QS = new URLSearchParams(location.search), HERE = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)
const API = QS.has('auto') ? '' : HERE ? (QS.has('net') ? '/api' : '') : 'https://unbeatable-stack.kryptovyn.workers.dev'
const $ = (id) => document.getElementById(id), num = (n) => Number(n).toLocaleString('en')
const PERSON = '<svg viewBox="0 0 24 24" fill="#ffd2a8" stroke="#2b2350" stroke-width="2.4" stroke-linejoin="round"><path d="M3.5 21c.6-5 4-7.5 8.5-7.5s7.9 2.5 8.5 7.5z" fill="#ff5470"/><circle cx="12" cy="7.5" r="5"/></svg>'
let data = null, my = null, G = null, ticket = null
async function call(path, body) {
  if (!API) return null
  const c = new AbortController(), t = setTimeout(() => c.abort(), 6000)
  try { const r = await fetch(API + path, body ? { method: 'POST', body: JSON.stringify(body), keepalive: true, signal: c.signal } : { signal: c.signal }); return r.ok ? await r.json() : null } catch { return null } finally { clearTimeout(t) }
}
// G: { save, store, bot(mood) -> svg, show(screen), crown }
export function initNet(g) {
  G = g
  $('netLine').addEventListener('click', () => open('title')); $('rankBtn').addEventListener('click', () => open('result'))
  $('ranksClose').addEventListener('click', close); $('nameOk').addEventListener('click', named)
  $('nameIn').addEventListener('input', () => { $('nameIn').value = $('nameIn').value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3); $('nameOk').disabled = $('nameIn').value.length < 3 })
  $('nameIn').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && !$('nameOk').disabled) named() })
  load()
}
async function load() { const d = await call('/top'); if (d && Array.isArray(d.top)) { data = d; draw() } }
let from = 'title'
function open(where) { from = where; draw(); G.show('ranks') }
function close() { if (my && !my.sent) post(); G.show(from) }
function named() { G.save.name = $('nameIn').value; G.store(); $('nameIn').blur(); if (my && !my.sent) post(); draw() }
function draw() {
  $('netLine').classList.toggle('hide', !data); $('rankBtn').classList.toggle('hide', !data)
  if (!data) return
  $('netLine').innerHTML = `<span class="vs"><span class="bot">${G.bot('smug')}</span>${num(data.plays - data.wins)}<i>:</i>${num(data.wins)}${PERSON}</span>`
  const mini = document.createElement('ol'); let mine = false
  mini.append(...data.top.map((r, i) => { const li = document.createElement('li'); if (!mine && G.save.name === r.name && G.save.best === r.kept) { mine = true; li.className = 'me' } for (const [tag, v] of [['i', i + 1], ['span', r.name], ['b', r.kept]]) { const e = document.createElement(tag); e.textContent = v; li.append(e) } return li }))
  if (data.top.length) $('netLine').append(mini)
  $('rankBtn').innerHTML = G.crown + (my?.rank ? `<b>${num(my.rank)}</b>` : '')
  const ask = !!my && !my.sent && !G.save.name; $('nameRow').classList.toggle('hide', !ask); $('nameOk').disabled = $('nameIn').value.length < 3
  const rows = data.top.map((r) => ({ ...r })); let me = -1
  if (my && my.kept > 0) { // my run at its place, once: the server's list may or may not hold it yet
    const name = G.save.name || '???'; me = my.listed ? rows.findLastIndex((r) => r.kept === my.kept && r.name === (G.save.name || 'AAA')) : -1
    if (me < 0 && !my.listed) { me = rows.findIndex((r) => r.kept < my.kept); if (me < 0) me = rows.length; rows.splice(me, 0, { name, kept: my.kept }) }
  }
  $('ranksList').replaceChildren(...rows.slice(0, 10).map((r, i) => { const li = document.createElement('li'); if (i === me) li.className = 'me'
    for (const [tag, v] of [['i', i + 1], ['span', r.name], ['b', r.kept]]) { const e = document.createElement(tag); e.textContent = v; li.append(e) } return li }))
}
async function post() {
  const m = my; m.sent = true
  const r = await call('/run', { kept: m.kept, won: m.won, name: G.save.name || 'AAA', log: m.log, ticket: await m.ticket })
  if (!r || !data) return
  data.plays = r.plays; data.wins = r.wins; if (my === m) my.rank = r.rank
  const t = await call('/top'); if (t && Array.isArray(t.top)) { data = t; m.listed = true }
  draw()
}
// Every match starts with a ticket from the server (one ticket, one run).
export function matchStart() { ticket = API ? call('/start').then((r) => r?.ticket) : null }
// A match is over. A place in the top 10 without a name yet: the list opens and asks for three letters first.
export function matchOver(kept, won, log) {
  if (!API) return
  my = { kept, won, log: log.map(({ type, x, ai, by }) => ({ type, x, ai, by })), sent: false, rank: null, ticket }
  const mine = my, top = data && kept > 0 && (data.top.length < 10 || kept > data.top[data.top.length - 1].kept)
  draw()
  if (top && !G.save.name) setTimeout(() => { if (my === mine && !mine.sent && !$('result').classList.contains('hide')) open('result') }, 1500)
  else post()
}
// The next place on the list for a run that has survived `kept` drops: {r, n} = n more drops to place r. null: no list, or first already.
export function nextPlace(kept) {
  if (!data) return null
  const above = data.top.filter((r) => r.kept >= kept).length
  if (!above) return data.top.length || kept > 0 ? null : { r: 1, n: 1 }
  if (above === data.top.length && above < 10 && !kept) return { r: above + 1, n: 1 }
  return { r: above, n: data.top[above - 1].kept - kept + 1 }
}
// Leaving the result without looking at the list: the run still counts.
// Closing the page on the result or the name screen still sends the match.
addEventListener('pagehide', () => { if (my && !my.sent) post() })
export function leaveResult() { if (my && !my.sent) post(); my = null; if (data) draw() }
