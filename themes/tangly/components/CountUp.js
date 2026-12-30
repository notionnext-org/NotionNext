import { useEffect, useRef, useState } from 'react'

/**
 * 真实数字滚动计数（进入视口时用 ease-out rAF 丝滑滚动到目标值）
 */
export default function CountUp({ value = 0, suffix = '', className = '' }) {
  const num = Number(value) || 0
  const ref = useRef(null)
  const [display, setDisplay] = useState(num)
  const animatedRef = useRef(false)

  useEffect(() => {
    const el = ref.current
    if (!el || typeof window === 'undefined' || num <= 0) {
      setDisplay(num)
      return
    }
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
    if (reduced || typeof IntersectionObserver === 'undefined') {
      setDisplay(num)
      return
    }

    let rafId = 0
    const startAnim = () => {
      if (animatedRef.current) return
      animatedRef.current = true
      const start = performance.now()
      const duration = 720
      const step = now => {
        const t = Math.min(1, (now - start) / duration)
        const eased = 1 - Math.pow(1 - t, 3)
        setDisplay(Math.round(eased * num))
        if (t < 1) rafId = window.requestAnimationFrame(step)
      }
      setDisplay(0)
      rafId = window.requestAnimationFrame(step)
    }

    const io = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          startAnim()
          io.disconnect()
        }
      },
      { threshold: 0.4 }
    )
    io.observe(el)

    return () => {
      io.disconnect()
      if (rafId) window.cancelAnimationFrame(rafId)
    }
  }, [num])

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {display}
      {suffix}
    </span>
  )
}
