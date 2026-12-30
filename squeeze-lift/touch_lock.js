// 폰에서 끌 때 페이지가 밀리거나, 당겨서 새로고침되거나, 앱 안 창이 내려가는 일 막기
// 쓰는 법: 게임 폴더에 복사 → import './touch_lock.js' (또는 <script src>) → 시작 단추에서 touchFull()
{
  const css = document.createElement('style')
  css.textContent = 'html,body{overscroll-behavior:none}*{overscroll-behavior:contain;-webkit-touch-callout:none}'
  document.head.append(css)
  let y0 = 0, x0 = 0, box = null
  const scroller = e => {
    for (; e && e !== document.body && e.nodeType === 1; e = e.parentElement) {
      const o = getComputedStyle(e)
      if ((/auto|scroll/.test(o.overflowY) && e.scrollHeight > e.clientHeight + 1) || (/auto|scroll/.test(o.overflowX) && e.scrollWidth > e.clientWidth + 1)) return e
    }
    return null
  }
  addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; box = scroller(e.target) }, { passive: true, capture: true })
  addEventListener('touchmove', e => {
    if (!e.cancelable || e.target.type === 'range') return
    if (box && e.touches.length === 1) {
      const t = e.touches[0], dy = t.clientY - y0, dx = t.clientX - x0
      if (Math.abs(dx) > Math.abs(dy) && box.scrollWidth > box.clientWidth + 1) return
      // 목록 끝에서 더 끌 때만 막음
      if (dy > 0 ? box.scrollTop > 0 : box.scrollTop + box.clientHeight < box.scrollHeight - 1) return
    }
    e.preventDefault()
  }, { passive: false, capture: true })
  for (const n of ['gesturestart', 'contextmenu']) addEventListener(n, e => e.preventDefault(), { passive: false })
  // 안드로이드: 전체 화면이면 주소창 · 알림창이 끌기에 안 걸림. 아이폰 사파리는 이 기능이 없어 조용히 넘어감
  window.touchFull = () => {
    const r = document.documentElement
    if (matchMedia('(pointer:coarse)').matches && window === top && !document.fullscreenElement && r.requestFullscreen) r.requestFullscreen({ navigationUI: 'hide' }).catch(() => {})
  }
}
