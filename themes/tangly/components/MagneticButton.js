import SmartLink from '@/components/SmartLink'

const isExternal = href => typeof href === 'string' && /^https?:\/\//.test(href)

/**
 * 轻量按钮组件（已移除 pointermove 磁吸位移、getBoundingClientRect 读取与常驻 will-change）
 */
export default function MagneticButton({
  href = '#',
  primary = false,
  className = '',
  children
}) {
  return (
    <SmartLink
      href={href}
      target={isExternal(href) ? '_blank' : undefined}
      rel={isExternal(href) ? 'noreferrer' : undefined}
      className={`${primary ? 'tangly-p-btn-primary' : 'tangly-p-btn-secondary'} ${className}`}
    >
      {children}
    </SmartLink>
  )
}
