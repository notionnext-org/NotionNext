import { useEffect, useRef, useState } from 'react'

const BLOBS = [
  { color: 'rgba(255, 90, 31, 0.48)', r: 0.42, x: 0.25, y: 0.32, vx: 0.22, vy: 0.16, p: 0.0 },
  { color: 'rgba(255, 179, 71, 0.38)', r: 0.36, x: 0.72, y: 0.28, vx: -0.18, vy: 0.21, p: 1.7 },
  { color: 'rgba(29, 58, 138, 0.52)', r: 0.46, x: 0.62, y: 0.72, vx: 0.15, vy: -0.19, p: 3.1 },
  { color: 'rgba(15, 181, 166, 0.36)', r: 0.34, x: 0.22, y: 0.76, vx: -0.2, vy: -0.14, p: 4.5 },
  { color: 'rgba(255, 90, 31, 0.35)', r: 0.28, x: 0.5, y: 0.48, vx: 0.14, vy: 0.18, p: 2.3 }
]

/**
 * 电影感流体光影背景：桌面高性能设备启用 2D Canvas，移动端/低核数/减少动效自动降级为静态渐变
 */
export default function PosterCanvas() {
  const wrapRef = useRef(null)
  const canvasRef = useRef(null)
  const [canvasMode, setCanvasMode] = useState('off')

  useEffect(() => {
    if (typeof window === 'undefined') return

    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
    const isMobile =
      window.matchMedia?.('(max-width: 767px)')?.matches ||
      window.matchMedia?.('(pointer: coarse)')?.matches ||
      false
    const lowCores =
      typeof navigator !== 'undefined' &&
      typeof navigator.hardwareConcurrency === 'number' &&
      navigator.hardwareConcurrency <= 4

    if (reduced || isMobile || lowCores) {
      setCanvasMode('off')
      return
    }

    setCanvasMode('on')

    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      setCanvasMode('off')
      return
    }

    let rafId = 0
    let inView = true
    let width = 0
    let height = 0
    let pointerX = 0.5
    let pointerY = 0.5
    let smoothX = 0.5
    let smoothY = 0.5
    const startTime = performance.now()

    const resize = () => {
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = Math.max(1, Math.floor(rect.width))
      height = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const onPointerMove = e => {
      const rect = wrap.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      pointerX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
      pointerY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height))
    }

    const draw = now => {
      if (!inView || document.hidden) {
        rafId = 0
        return
      }

      const t = (now - startTime) * 0.00045
      smoothX += (pointerX - smoothX) * 0.05
      smoothY += (pointerY - smoothY) * 0.05

      ctx.clearRect(0, 0, width, height)
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#07070a'
      ctx.fillRect(0, 0, width, height)

      ctx.globalCompositeOperation = 'lighter'
      const base = Math.max(width, height)

      for (let i = 0; i < BLOBS.length; i++) {
        const b = BLOBS[i]
        const ox = (smoothX - 0.5) * (i % 2 === 0 ? 0.08 : -0.06)
        const oy = (smoothY - 0.5) * (i % 2 === 0 ? 0.08 : -0.06)
        const cx = (b.x + Math.sin(t * (1 + b.vx) + b.p) * 0.14 + ox) * width
        const cy = (b.y + Math.cos(t * (1 + b.vy) + b.p) * 0.14 + oy) * height
        const radius = b.r * base

        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius)
        grad.addColorStop(0, b.color)
        grad.addColorStop(1, 'rgba(7, 7, 10, 0)')

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = requestAnimationFrame(draw)
    }

    const startLoop = () => {
      if (!rafId && inView && !document.hidden) {
        rafId = requestAnimationFrame(draw)
      }
    }

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const onVisibility = () => {
      if (document.hidden) stopLoop()
      else startLoop()
    }

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(entries => {
            inView = entries[0]?.isIntersecting ?? true
            if (inView) startLoop()
            else stopLoop()
          })
        : null

    resize()
    if (observer) observer.observe(wrap)
    window.addEventListener('resize', resize, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)
    startLoop()

    return () => {
      stopLoop()
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      data-canvas={canvasMode}
      className='tangly-poster-bg'
      aria-hidden='true'
    >
      <div className='tangly-poster-static-glow' />
      <canvas
        ref={canvasRef}
        className={`tangly-poster-canvas ${canvasMode === 'on' ? 'opacity-100' : 'opacity-0'}`}
      />
      <div className='tangly-poster-noise' />
    </div>
  )
}
