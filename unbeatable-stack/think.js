// Runs the AI's thinking off the drawing thread. The same engine runs inside a Worker, or (no module workers, or one
// that fails to load) in small slices on the page itself, so the picture never stops while it thinks.
// A job may start from a drop that is still in the air (`first`): physics is deterministic, so the AI already knows how it
// ends and thinks while the player watches it land or picks an object.
import { trial, makeRng } from './sim.js'
import { bossPlace, bossGive } from './boss.js'

function* work(j, enough) {
  let objs = j.objs, turn = j.turn
  if (j.first) {
    const r = trial(j.stage, objs, turn, j.first.type, j.first.x, j.first.ai, j.first.by); yield {}
    if (r.fallen) return null // the match ends there: nothing to think about
    objs = r.objs; turn++
  }
  const rng = makeRng(j.seed)
  const r = yield* j.kind === 'give' ? bossGive(j.stage, objs, turn, j.offered, j.level, rng, 'human', enough)
    : bossPlace(j.stage, objs, turn, j.type, j.pool, j.level, rng, 'ai', enough)
  return j.kind === 'give' ? { type: r.type, short: r.short } : { x: r.x, ai: r.ai }
}
// post({id, count, ghosts}) while it works, post({id, count, ghosts, out}) at the end.
export function engine(post, slice) {
  const jobs = []; let ticking = false
  const tick = () => {
    const j = jobs[0]; if (!j) { ticking = false; return }
    const t0 = performance.now(), ghosts = []; let out
    do {
      const r = j.gen.next(); if (r.done) { out = r.value || {}; break }
      j.count++
      const c = r.value.c
      if (c && !r.value.look) ghosts.push({ type: r.value.type || j.type, x: c.x, ai: c.ai, pose: c.res.pose, fallen: c.res.fallen })
    } while (performance.now() - t0 < slice)
    if (out) jobs.shift()
    post({ id: j.id, count: j.count, ghosts, out })
    setTimeout(tick, 0)
  }
  return (m) => {
    const i = jobs.findIndex((j) => j.id === m.id)
    if (m.cmd === 'stop') { if (i >= 0) jobs.splice(i, 1) }
    else if (m.cmd === 'hurry') { if (i >= 0) { const j = jobs.splice(i, 1)[0]; j.now = true; jobs.unshift(j) } }
    else { const j = { ...m, count: 0 }; j.gen = work(j, () => j.now); jobs.push(j); if (!ticking) { ticking = true; setTimeout(tick, 0) } }
  }
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  const handle = engine((m) => self.postMessage(m), 30)
  self.onmessage = (e) => handle(e.data)
}

// Page side. start(job) -> a handle {count, ghosts, out}; out is null until the AI has decided.
export class Thinker {
  constructor() {
    this.live = new Map(); this.next = 0; this.lanes = []
    const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1))
    for (let i = 0; i < n; i++) this.lanes.push(this.lane())
  }
  lane() {
    const lane = {}, local = () => { lane.w = null; lane.send = engine((m) => this.got(m), 9); for (const h of this.live.values()) if (h.lane === lane && !h.out) lane.send(h.msg) }
    try {
      const w = lane.w = new Worker(new URL('./think.js', import.meta.url), { type: 'module' })
      w.onmessage = (e) => this.got(e.data)
      w.onerror = (e) => { e.preventDefault(); if (lane.w) { w.terminate(); local() } }
      lane.send = (m) => w.postMessage(m)
    } catch { local() }
    return lane
  }
  got(m) { const h = this.live.get(m.id); if (!h) return; h.count = m.count; h.ghosts.push(...m.ghosts); if (m.out) { h.out = m.out; this.live.delete(m.id) } }
  start(job) {
    const id = ++this.next, h = { id, count: 0, ghosts: [], out: null, lane: this.lanes[id % this.lanes.length], msg: { cmd: 'start', id, ...job } }
    this.live.set(id, h); h.lane.send(h.msg); return h
  }
  stop(h) { if (h && this.live.delete(h.id)) h.lane.send({ cmd: 'stop', id: h.id }) }
  hurry(h) { if (!h.out && !h.hurried) { h.hurried = true; h.lane.send({ cmd: 'hurry', id: h.id }) } }
  clear() { for (const h of [...this.live.values()]) this.stop(h) }
}
