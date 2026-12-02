import SmartLink from '@/components/SmartLink'
import { useEffect, useRef } from 'react'

const isExternal = href => typeof href === 'string' && /^https?:\/\//.test(href)

/**
 * 带磁吸跟随效果的按钮；触屏或减少动态效果时自动退化为普通按钮
 */
export default function MagneticButton({
  href = '#',
  primary = false,
  className = '',
  children
}) {
  const ref = useRef(null)
  const disabledRef = useRef(false)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
    const coarse =
      window.matchMedia?.('(pointer: coarse)')?.matches || false
    disabledRef.current = reduced || coarse
  }, [])

  const onPointerMove = e => {
    if (disabledRef.current || !ref.current) return
    const rect = ref.current.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const rx = (e.clientX - rect.left) / rect.width - 0.5
    const ry = (e.clientY - rect.top) / rect.height - 0.5
    const maxShift = 12
    const tx = Math.max(-maxShift, Math.min(maxShift, rx * maxShift * 2))
    const ty = Math.max(-maxShift, Math.min(maxShift, ry * maxShift * 2))
    ref.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`
  }

  const onPointerLeave = () => {
    if (!ref.current) return
    ref.current.style.transform = 'translate3d(0, 0, 0)'
  }

  return (
    <span
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className='tangly-magnetic-wrap inline-block'
    >
      <SmartLink
        href={href}
        target={isExternal(href) ? '_blank' : undefined}
        rel={isExternal(href) ? 'noreferrer' : undefined}
        className={`${primary ? 'tangly-p-btn-primary' : 'tangly-p-btn-secondary'} ${className}`}
      >
        {children}
      </SmartLink>
    </span>
  )
}
