// Rules of the climb. No drawing here, so tests and the game run the very same code.
// The wall scrolls down: a row of bricks reaches the climber, the climber hops left or right between columns.
export const COLS = 7, DT = 1 / 120
export const GAP = 2.6 // cells between two rows
export const HOP = 0.08 // seconds for one hop
export const HIT_Y = 0.5, HIT_X = 0.62 // overlap that counts as a hit, in cells
export const VIEW = 40 // rows the AI plans ahead. The player sees about seven: the AI is meant to be unbeatable (4 rows: loses 83 of 100, 20 rows: 0)
export function makeRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
// floor -> rows per second, bricks per row
export const SPEED = [[0, 1.3], [20, 1.9], [60, 2.7], [120, 3.6], [250, 4.8], [500, 6]]
export const DENS = [[0, 1.6], [20, 2.4], [60, 3.1], [120, 3.7], [250, 4.4], [500, 5]]
const at = (t, f) => { for (let i = 1; i < t.length; i++) if (f < t[i][0]) { const [a, x] = t[i - 1], [b, y] = t[i]; return x + (y - x) * (f - a) / (b - a) } return t[t.length - 1][1] }
export const rate = (f) => at(SPEED, f), dens = (f) => at(DENS, f)

// The endless wall. A hidden walk keeps one open way through, one column per row at most.
export class Wall {
  constructor(seed) { this.r = makeRng(seed); this.way = 3; this.rows = [] }
  row(i) {
    while (this.rows.length <= i) {
      const n = this.rows.length, r = this.r
      this.way = Math.max(0, Math.min(COLS - 1, this.way + [-1, -1, 0, 1, 1][(r() * 5) | 0]))
      const want = Math.floor(dens(n) + r()), full = Array(COLS).fill(false), items = []
      let left = want
      for (let k = 0; k < 40 && left > 0; k++) {
        const w = left > 1 && r() < 0.35 ? 2 : 1, c = (r() * (COLS - w + 1)) | 0
        let ok = true; for (let j = c; j < c + w; j++) if (full[j] || j === this.way) ok = false
        if (!ok) continue
        for (let j = c; j < c + w; j++) full[j] = true
        items.push({ c, w, kind: (r() * 1000) | 0, tilt: r() - 0.5 }); left -= w
      }
      this.rows.push({ full, items })
    }
    return this.rows[i]
  }
}

// pos = rows climbed (float). Row n is level with the climber when pos = n + 1.
export class Climber {
  constructor(wall) { this.wall = wall; this.pos = 0; this.col = 3; this.x = 3; this.t = 0; this.alive = true; this.by = null }
  get floor() { return Math.max(0, Math.floor(this.pos - 0.5 / GAP + 1e-9)) }
  full(n, c) { return n >= 0 && this.wall.row(n).full[c] }
  hop(d) { if (!this.alive || this.x !== this.col) return false; const c = this.col + d; if (c < 0 || c >= COLS) return false; this.col = c; return true }
  step() {
    if (!this.alive) return
    this.pos += rate(this.pos) * DT; this.t += DT
    if (this.x !== this.col) { const s = DT / HOP, d = this.col - this.x; this.x = Math.abs(d) <= s ? this.col : this.x + Math.sign(d) * s }
    const n = Math.round(this.pos) - 1
    if (n >= 0 && Math.abs(this.pos - (n + 1)) * GAP < HIT_Y) for (let c = 0; c < COLS; c++) if (Math.abs(this.x - c) < HIT_X && this.full(n, c)) { this.alive = false; this.by = [n, c]; return }
  }
}

// whole hops that surely fit between two rows, at the speed the row arrives with
const hops = (n) => Math.max(1, Math.floor(((GAP - 2 * HIT_Y) / GAP / rate(n + 1.2) - 2 * DT) / (Math.ceil(HOP / DT + 1e-6) * DT)))

// The AI: plans VIEW rows ahead and picks the column that keeps the most ways open.
export class Bot {
  constructor(me) { this.me = me; this.row = -1; this.goal = 3 }
  plan(n) {
    const m = this.me, val = []
    for (let k = VIEW; k >= 0; k--) {
      const reach = hops(n + k + 1)
      val[k] = Array.from({ length: COLS }, (_, c) => {
        if (m.full(n + k, c)) return 0
        if (k === VIEW) return 1000 + 7 - Math.abs(c - 3)
        let best = 0, ways = 0
        for (let d = -reach; d <= reach; d++) { const v = val[k + 1][c + d] || 0; if (v) { ways++; best = Math.max(best, v - Math.abs(d) * 0.2) } }
        return best ? best + 1000 + ways * 2 : 1000
      })
    }
    const reach = hops(n)
    let b = -1, g = m.col
    for (let d = -reach; d <= reach; d++) { const v = (val[0][m.col + d] || 0) - Math.abs(d) * 0.2; if (v > b) { b = v; g = m.col + d } }
    this.goal = g
  }
  step() {
    const m = this.me, n = Math.max(0, Math.floor(m.pos - HIT_Y / GAP)) // the next row still to pass
    if (n !== this.row) { this.row = n; this.plan(n) }
    if (m.x === m.col && m.col !== this.goal) m.hop(Math.sign(this.goal - m.col))
  }
}
