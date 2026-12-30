import { useEffect } from 'react'

/**
 * 轻量惯性阻尼平滑滚动（Lenis 同款帧率无关 lerp 阻尼引擎，零外部依赖）
 * - 仅在桌面精细指针设备启用，移动端保留原生惯性滚动
 * - 自动放行 Ctrl/Cmd 缩放、输入框、可横滚/内滚容器及 prefers-reduced-motion
 * - 停稳后立即停止 rAF 循环，静置零 CPU 占用
 */
export default function SmoothScroll({ enabled = true, lerp = 0.095 }) {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
    const coarse =
      window.matchMedia?.('(pointer: coarse)')?.matches || false
    if (reduced || coarse) return

    let target = window.scrollY
    let current = window.scrollY
    let rafId = 0
    let lastTime = 0

    const maxScroll = () =>
      Math.max(0, document.documentElement.scrollHeight - window.innerHeight)

    const clamp = (val, min, max) => Math.max(min, Math.min(max, val))

    const canInnerScroll = (el, deltaY) => {
      let node = el
      while (node && node !== document.body && node !== document.documentElement) {
        if (
          node.matches?.(
            'input, textarea, select, [contenteditable="true"], .tangly-lab-track'
          )
        ) {
          return node.scrollHeight > node.clientHeight && (
            (deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) ||
            (deltaY < 0 && node.scrollTop > 1)
          )
        }
        const cs = window.getComputedStyle(node)
        const oy = cs.overflowY
        if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
          const canDown = deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1
          const canUp = deltaY < 0 && node.scrollTop > 1
          if (canDown || canUp) return true
        }
        node = node.parentElement
      }
      return false
    }

    const tick = now => {
      const dt = lastTime ? Math.min(64, now - lastTime) : 16.67
      lastTime = now
      const factor = 1 - Math.pow(1 - lerp, dt / 16.67)
      const diff = target - current

      if (Math.abs(diff) < 0.6) {
        current = target
        window.scrollTo({ top: current, behavior: 'instant' })
        rafId = 0
        lastTime = 0
        return
      }

      current += diff * factor
      window.scrollTo({ top: current, behavior: 'instant' })
      rafId = window.requestAnimationFrame(tick)
    }

    const ensureLoop = () => {
      if (!rafId && !document.hidden) {
        lastTime = 0
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const onWheel = e => {
      if (e.ctrlKey || e.metaKey || e.defaultPrevented) return
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      if (canInnerScroll(e.target, e.deltaY)) return

      const unit =
        e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1
      const delta = e.deltaY * unit

      // Keep external programmatic scroll in sync before adding wheel delta
      if (!rafId) {
        current = window.scrollY
        target = window.scrollY
      }
      target = clamp(target + delta, 0, maxScroll())
      e.preventDefault()
      ensureLoop()
    }

    const onAnchorClick = e => {
      const link = e.target?.closest?.('a[href^="#"]')
      if (!link) return
      const hash = link.getAttribute('href')
      if (!hash || hash === '#') return
      const el = document.querySelector(hash)
      if (!el) return
      e.preventDefault()
      current = window.scrollY
      const rect = el.getBoundingClientRect()
      target = clamp(window.scrollY + rect.top - 56, 0, maxScroll())
      ensureLoop()
    }

    const onKeyOrResize = () => {
      if (!rafId) {
        current = window.scrollY
        target = window.scrollY
      } else {
        target = clamp(target, 0, maxScroll())
      }
    }

    const onScrollSync = () => {
      if (!rafId) {
        current = window.scrollY
        target = window.scrollY
      }
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('resize', onKeyOrResize, { passive: true })
    window.addEventListener('scroll', onScrollSync, { passive: true })
    document.addEventListener('click', onAnchorClick)

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('resize', onKeyOrResize)
      window.removeEventListener('scroll', onScrollSync)
      document.removeEventListener('click', onAnchorClick)
    }
  }, [enabled, lerp])

  return null
}
