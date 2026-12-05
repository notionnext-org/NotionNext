import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useState } from 'react'

/**
 * 桌面端顶栏下拉菜单项（纯文本克制风格，移除杂乱前置图标）
 */
export const MenuItemDrop = ({ link }) => {
  const [show, setShow] = useState(false)
  const router = useRouter()

  if (!link || !link.show) {
    return null
  }

  const hasSubMenu = link?.subMenus?.length > 0
  const selected = router.pathname === link.href || router.asPath === link.href

  return (
    <li
      className='relative flex h-full list-none items-center'
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}>
      {hasSubMenu ? (
        <button
          type='button'
          aria-expanded={show}
          className={`ed-nav-link inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
            selected ? 'is-active font-semibold' : ''
          }`}>
          <span>{link?.name}</span>
          <i
            className={`fas fa-chevron-down text-[10px] opacity-60 transition-transform duration-200 ${
              show ? 'rotate-180' : ''
            }`}
          />
        </button>
      ) : (
        <SmartLink
          href={link?.href || '#'}
          target={link?.target}
          className={`ed-nav-link inline-flex items-center rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap ${
            selected ? 'is-active font-semibold' : ''
          }`}>
          <span>{link?.name}</span>
        </SmartLink>
      )}

      {hasSubMenu && (
        <ul
          className={`absolute left-1/2 top-full z-30 min-w-[10.5rem] -translate-x-1/2 pt-2 transition-all duration-150 ${
            show
              ? 'pointer-events-auto translate-y-0 opacity-100'
              : 'pointer-events-none translate-y-1 opacity-0'
          }`}>
          <div
            className='rounded-xl p-1.5 shadow-2xl'
            style={{
              backgroundColor: 'var(--ed-surface)',
              border: '1px solid var(--ed-line)'
            }}>
            {link?.subMenus?.map((sLink, idx) => (
              <li key={sLink.id || `${sLink.href}-${idx}`}>
                <SmartLink
                  href={sLink.href || '#'}
                  target={sLink.target || link?.target}
                  className='ed-nav-link flex items-center rounded-lg px-3 py-2 text-sm hover:bg-[var(--ed-accent-soft)]'>
                  <span className='whitespace-nowrap'>{sLink.title}</span>
                </SmartLink>
              </li>
            ))}
          </div>
        </ul>
      )}
    </li>
  )
}
