import { useEffect, useRef, useState } from 'react'

/**
 * 全局 480px 光标光晕跟随；触屏或减少动态效果时不渲染
 */
export default function CursorGlow() {
  const glowRef = useRef(null)
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
    const coarse =
      window.matchMedia?.('(pointer: coarse)')?.matches || false
    if (reduced || coarse) return

    setEnabled(true)

    let targetX = window.innerWidth * 0.5
    let targetY = window.innerHeight * 0.4
    let currentX = targetX
    let currentY = targetY
    let rafId = 0

    const tick = () => {
      const dx = targetX - currentX
      const dy = targetY - currentY
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
        currentX = targetX
        currentY = targetY
        if (glowRef.current) {
          glowRef.current.style.transform = `translate3d(${currentX - 240}px, ${currentY - 240}px, 0)`
        }
        rafId = 0
        return
      }
      currentX += dx * 0.14
      currentY += dy * 0.14
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${currentX - 240}px, ${currentY - 240}px, 0)`
      }
      rafId = requestAnimationFrame(tick)
    }

    const scheduleTick = () => {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick)
      }
    }

    const onMove = e => {
      targetX = e.clientX
      targetY = e.clientY
      scheduleTick()
    }

    const onVisibilityChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      } else if (!document.hidden && (Math.abs(targetX - currentX) >= 0.5 || Math.abs(targetY - currentY) >= 0.5)) {
        scheduleTick()
      }
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibilityChange)
    scheduleTick()

    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('visibilitychange', onVisibilityChange)
    }
  }, [])

  if (!enabled) return null

  return <div ref={glowRef} className='tangly-cursor-glow' aria-hidden='true' />
}
