import { useRef } from 'react'

/**
 * 局部聚光 + 细腻 3D 微倾卡片
 * - 直接写入 glowRef/cardRef 的 transform（不改继承 CSS 变量，零子元素 style recalc）
 * - 零 React re-render、零全局 mix-blend-mode
 */
export default function SpotlightTiltCard({
  className = '',
  children,
  maxTilt = 4,
  ...rest
}) {
  const cardRef = useRef(null)
  const glowRef = useRef(null)
  const rectRef = useRef(null)
  const rafRef = useRef(0)
  const latestRef = useRef({ x: 0.5, y: 0.5, px: 0, py: 0 })

  const onPointerEnter = () => {
    const el = cardRef.current
    if (!el) return
    rectRef.current = el.getBoundingClientRect()
    el.dataset.hovered = 'true'
  }

  const flush = () => {
    rafRef.current = 0
    const el = cardRef.current
    if (!el) return
    const { x, y, px, py } = latestRef.current
    const rx = (0.5 - y) * maxTilt * 2
    const ry = (x - 0.5) * maxTilt * 2
    el.style.transform = `perspective(960px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -2px, 0)`
    if (glowRef.current) {
      glowRef.current.style.transform = `translate3d(${px - 190}px, ${py - 190}px, 0)`
    }
  }

  const onPointerMove = e => {
    if (e.pointerType === 'touch') return
    const el = cardRef.current
    if (!el) return
    const rect = rectRef.current || el.getBoundingClientRect()
    rectRef.current = rect
    if (!rect.width || !rect.height) return
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    latestRef.current = {
      x: Math.max(0, Math.min(1, px / rect.width)),
      y: Math.max(0, Math.min(1, py / rect.height)),
      px: Math.round(px),
      py: Math.round(py)
    }
    if (!rafRef.current) rafRef.current = window.requestAnimationFrame(flush)
  }

  const onPointerLeave = () => {
    rectRef.current = null
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = 0
    }
    const el = cardRef.current
    if (!el) return
    el.dataset.hovered = 'false'
    el.style.transform = ''
  }

  return (
    <div
      ref={cardRef}
      onPointerEnter={onPointerEnter}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className={`tangly-spot-card ${className}`}
      {...rest}
    >
      <div ref={glowRef} className='tangly-spot-glow' aria-hidden='true' />
      {children}
    </div>
  )
}
