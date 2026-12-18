// Mochi Baseball: a plate appearance played with no pictures, by a stand-in of a given skill (the same loop tools/balance.mjs uses).
// The game uses it for the half-innings the player did not pick (role 'pit' -> our batting is AUTO, role 'bat' -> our pitching is AUTO),
// and keeps a short story of the half: hits, runs and the one play worth a line (BALANCE.md '역할').
import { batterOf, countPitch, advance, nextBatter, aiPitch, aiSwing, playerSwing, resolvePlay, makePitch, throwAt, qualityOf, botPitch, gaugeResult, gaugeSweep, GAUGE, botSwing, inZone } from './sim.js?v=8e58e40'
import { batMod, pitMod } from './perks.js?v=8e58e40'

// the stand-in for the side the player did not pick: a little under a fair player (0.7), so playing it yourself still pays
export const AUTO_SKILL = 0.6

// one plate appearance. o = { skill, eye, winK, pow (12-18 morale, added to power), pit (the game's trained pitcher; balance uses the side's own), gauge?: {perfect, good, miss}, last, rep, rnd } (last / rep carry the pitch-type habit)
// -> { ev: 'k' | 'walk' | play kind, sub, runs, n (batting order 1..9), dist (play.pts) }
export function autoPA(m, o) {
  const rnd = o.rnd || Math.random, rival = m.sides[0], mine = m.sides[1], bat = batterOf(m), n = bat.i + 1
  for (let guard = 0; guard < 40; guard++) {
    let res = null, play = null
    if (m.half === 1) { // we bat
      const p = aiPitch(rival.pit, m.balls, m.strikes, rnd), e = botSwing(p, m.strikes, o.skill, rnd, o.eye || 0)
      if (e === null) res = countPitch(m, inZone(p.cx, p.cy) ? 'strike' : 'ball')
      else {
        const bm = batMod(o.perks && o.perks.bat, m, p) // traits (perks.js): only tools/balance.mjs passes them, the game's AUTO half has none
        const pw = bm.pow + (o.pow || 0), s = playerSwing(e, p, pw ? { ...bat, pow: Math.max(0, Math.min(1, bat.pow + pw)) } : bat, rival.win * (o.winK || 1) * bm.win, rnd)
        if (s.cls === 'miss') res = countPitch(m, 'strike')
        else if (s.cls === 'foul') { countPitch(m, 'foul'); continue }
        else play = resolvePlay(s.L, { def: rival.def, run: bat.spd, first: !!m.bases[0], outs: m.outs, wet: rival.theme === 'rain' }, rnd)
      }
    } else { // we pitch
      const plan = botPitch(bat, o.last || '', m.strikes, o.skill, rnd, gaugeSweep(rival.lg, m.inning)); o.rep = plan.type === o.last ? (o.rep || 0) + 1 : 0; o.last = plan.type
      const p0 = o.pit || mine.pit, pm = pitMod(o.perks && o.perks.pit, m, plan.type), pit = o.perks ? { ...p0, v: p0.v * pm.v, brk: p0.brk * pm.brk, goldK: (p0.goldK || 1) * pm.gold } : p0
      const g = gaugeResult(plan.u, plan.type, pit.goldK), gold = g.cls === 'perfect'; if (o.gauge) o.gauge[g.cls]++
      const [cx, cy] = throwAt(plan.tx, plan.ty, g.m, pit.ctrl, rnd), p = makePitch(plan.type, pit.v * (gold ? GAUGE.bonus.v : 1), cx, cy, pit.brk * (gold ? GAUGE.bonus.brk : 1))
      const s = aiSwing(bat, p, qualityOf(g.m), o.rep, m.strikes, rnd, pit)
      if (!s.swing) res = countPitch(m, s.zone ? 'strike' : 'ball')
      else if (s.cls === 'miss') res = countPitch(m, 'strike')
      else if (s.cls === 'foul') { countPitch(m, 'foul'); continue }
      else play = resolvePlay(s.L, { def: mine.def, run: bat.spd, first: !!m.bases[0], outs: m.outs, wet: rival.theme === 'rain' }, rnd)
    }
    if (play) { const a = advance(m, play); return { ev: play.kind, sub: play.sub, runs: a.runs, n, play } }
    if (res) return { ev: res.ev, sub: res.ev, runs: res.runs || 0, n }
  }
  return { ev: 'k', sub: 'k', runs: 0, n } // never reached in practice
}

// the whole half-inning -> { side: 0 | 1 (who batted), hits, runs, ks, next: 'half' | 'over', key: { what, n } | null, pas: [...] }
// key = the line the AUTO card shows: a home run beats a run-scoring hit beats a run on a walk beats a double play; none -> three up, three down
export function autoHalf(m, o) {
  const side = m.half, inn = m.inning, h0 = m.hits[side], s0 = m.score[side], k0 = m.ks[1 - side], pas = []
  let next = ''
  for (let guard = 0; guard < 60 && !next; guard++) { pas.push(autoPA(m, o)); next = nextBatter(m) }
  const rank = (p) => p.ev === 'hr' ? 4 : p.ev === 'hit' && p.runs ? 3 : p.runs ? 2 : p.sub === 'dp' ? 1 : 0
  let key = null; for (const p of pas) if (rank(p) && (!key || rank(p) >= rank(key))) key = p
  const what = !key ? (pas.length === 3 ? 'side' : '') : key.ev === 'hr' ? 'hr' : key.ev === 'hit' ? 'rbi' : key.runs ? 'walkin' : 'dp'
  return { side, inning: inn, hits: m.hits[side] - h0, runs: m.score[side] - s0, ks: m.ks[1 - side] - k0, next: next || 'half', key: what ? { what, n: key ? key.n : 0, runs: key ? key.runs : 0 } : null, pas }
}
