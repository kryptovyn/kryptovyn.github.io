// Things that try to break the player's concentration while it is their turn to aim. Eyes and ears only: the physics, the aim and the
// buttons are never touched (pointer-events none), so a drop is always the player's own. Nothing before the first drop that stood;
// one at a time, more kinds and shorter gaps the longer the player holds out.
export const DIS = { first: 0.9, gap: [4.6, 2.4], from: { fly: 1, taunt: 1, bird: 2, paw: 3 }, len: { fly: 5, taunt: 2.4, bird: 3.4, paw: 2.6 } }
const ink = 'stroke="#2b2350" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"'
const ART = {
  fly: `<svg viewBox="0 0 100 100"><g class="wing"><ellipse cx="36" cy="28" rx="13" ry="22" transform="rotate(-28 36 28)" fill="#e8f6ff" ${ink}/><ellipse cx="60" cy="26" rx="13" ry="22" transform="rotate(14 60 26)" fill="#e8f6ff" ${ink}/></g>
<ellipse cx="50" cy="60" rx="31" ry="24" fill="#ffcc3d" ${ink}/><path d="M42 38v44M58 38v43" ${ink} stroke-width="9"/><circle cx="72" cy="55" r="4.5" fill="#2b2350"/><path d="M19 60l-10-1" ${ink}/><path d="M67 68q5 4 9-1" ${ink} fill="none" stroke-width="3.5"/></svg>`,
  bird: `<svg viewBox="0 0 160 120"><path d="M28 66 4 52l4 26z" fill="#8b93b8" ${ink}/><ellipse cx="74" cy="68" rx="50" ry="34" fill="#aab2d6" ${ink}/><circle cx="118" cy="44" r="24" fill="#c3c9e6" ${ink}/><path d="M139 42l17 8-17 7z" fill="#ffb01f" ${ink}/><circle cx="123" cy="40" r="8" fill="#fff" ${ink} stroke-width="4"/><circle cx="125" cy="41" r="3" fill="#2b2350"/>
<g class="flap"><path d="M44 62Q48 6 84 4q10 32 8 60z" fill="#8b93b8" ${ink}/></g></svg>`,
  paw: `<svg viewBox="0 0 120 300"><path d="M30 900V84Q30 28 60 28t30 56v816z" fill="#ffb868" ${ink}/><path d="M32 150h24M32 190h20M88 170H66M88 210H70" stroke="#e08a35" stroke-width="9" stroke-linecap="round"/><ellipse cx="60" cy="56" rx="42" ry="38" fill="#fff3e0" ${ink}/><ellipse cx="60" cy="66" rx="15" ry="12" fill="#ff8fa3"/><circle cx="36" cy="46" r="7.5" fill="#ff8fa3"/><circle cx="52" cy="34" r="7.5" fill="#ff8fa3"/><circle cx="69" cy="34" r="7.5" fill="#ff8fa3"/><circle cx="85" cy="46" r="7.5" fill="#ff8fa3"/></svg>`,
}
// layer: the element to draw in · bot(mood): the AI's face · says(): what it can say · where(): the held object on the screen {x, y, u} (u = one block in px) · sound(name)
export function distractor({ layer, bot, says, where, sound }) {
  let live = [], wait = 0, kept = 0, on = false, last = '', said = -1
  const add = (kind) => {
    const { x, y, u } = where(), W = innerWidth, side = Math.random() < 0.5 ? -1 : 1, it = { kind, t: 0, side, x, y, seed: Math.random() * 9 }
    const e = it.e = document.createElement('div'); e.className = 'dis ' + kind
    if (ART[kind]) e.innerHTML = ART[kind]
    if (kind === 'taunt') { const l = says(); let i; do i = Math.floor(Math.random() * l.length); while (l.length > 1 && i === said); said = i
      e.innerHTML = `<span class="bot">${bot(i % 2 ? 'laugh' : 'smug')}</span><span class="say"></span>`; e.lastChild.textContent = l[i]; if (side > 0) e.classList.add('right') }
    const s = { fly: u * 0.62, bird: u * 1.5, paw: u * 1.15 }[kind]
    if (s) e.style.width = s + 'px'
    it.s = s || 0; layer.appendChild(e); live.push(it); sound({ fly: 'buzz', taunt: 'taunt', bird: 'flap', paw: 'meow' }[kind]); draw(it)
  }
  const draw = (it) => {
    const { x, y, u } = where(), W = innerWidth, k = Math.min(1, it.t / DIS.len[it.kind]), inout = Math.min(1, k * 7, (1 - k) * 7), t = it.t, e = it.e
    const at = (px, py, more = '') => { e.style.transform = `translate(${px - it.s / 2}px, ${py - it.s / 2}px) ${more}` }
    if (it.kind === 'fly') { it.x += (x - it.x) * 0.08; it.y += (y - it.y) * 0.08   // follows the object, and lands on it for a moment
      const a = t * 3.1 + it.seed, r = u * (0.35 + 0.75 * Math.abs(Math.sin(t * 0.9))), away = (1 - inout) * W * 0.7
      at(it.x + Math.cos(a) * r * 1.4 + it.side * away, it.y - u * 0.35 + Math.sin(a * 1.7) * r * 0.7 - away * 0.3, `scaleX(${-Math.sin(a) >= 0 ? 1 : -1})`) }
    if (it.kind === 'bird') at(W / 2 - it.side * (0.5 - k) * (W + it.s * 2), y + Math.sin(k * Math.PI) * u * 0.25 + Math.sin(t * 9) * 4, `scaleX(${it.side})`)
    if (it.kind === 'paw') { const hit = Math.max(0, Math.sin(t * 7)) * u * 0.55; at(x + it.side * (W * 0.62 * (1 - inout) + u * 1.35 - hit), y + it.s * 0.35, `rotate(${it.side * -62}deg)`) }
  }
  const end = (it) => it.e.remove()
  return {
    start(n) { this.stop(); kept = n; on = n > 0; wait = DIS.first },
    stop() { live.forEach(end); live = []; on = false },
    tick(dt) {
      for (const it of live) { it.t += dt; if (it.t < DIS.len[it.kind]) draw(it) }
      live = live.filter((it) => it.t < DIS.len[it.kind] || end(it))
      if (!on || (wait -= dt) > 0) return
      const can = Object.keys(DIS.from).filter((k) => kept >= DIS.from[k] && k !== last && !live.some((i) => i.kind === k))
      if (!live.length && can.length) { last = can[Math.floor(Math.random() * can.length)]; add(last) }
      wait = Math.max(DIS.gap[1], DIS.gap[0] - 0.4 * kept)
    },
    add, get live() { return live.map((i) => i.kind) },
  }
}
