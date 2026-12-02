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

    const onMove = e => {
      targetX = e.clientX
      targetY = e.clientY
    }

    const tick = () => {
      currentX += (targetX - currentX) * 0.14
      currentY += (targetY - currentY) * 0.14
      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${currentX - 240}px, ${currentY - 240}px, 0)`
      }
      rafId = requestAnimationFrame(tick)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    rafId = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  if (!enabled) return null

  return <div ref={glowRef} className='tangly-cursor-glow' aria-hidden='true' />
}
