import Collapse from '@/components/Collapse'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { useEffect, useState } from 'react'

export const MenuItemCollapse = ({ link, onHeightChange }) => {
  const hasSubMenu = link?.subMenus?.length > 0
  const [isOpen, setOpen] = useState(false)
  const router = useRouter()

  useEffect(() => {
    setOpen(false)
  }, [router.asPath])

  if (!link || !link.show) {
    return null
  }

  const selected = router.pathname === link.href || router.asPath === link.href

  return (
    <div style={{ borderBottom: '1px solid var(--ed-line)' }}>
      {!hasSubMenu ? (
        <SmartLink
          href={link?.href || '#'}
          target={link?.target}
          className={`ed-nav-link flex items-center justify-between px-4 py-3 text-sm font-medium ${
            selected ? 'is-active font-semibold' : ''
          }`}>
          <span className='flex items-center gap-2.5'>
            {link.icon && <i className={`${link.icon} w-4 text-center text-xs opacity-75`} />}
            <span>{link.name}</span>
          </span>
        </SmartLink>
      ) : (
        <button
          type='button'
          onClick={() => setOpen(!isOpen)}
          className='ed-nav-link flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium'>
          <span className='flex items-center gap-2.5'>
            {link.icon && <i className={`${link.icon} w-4 text-center text-xs opacity-75`} />}
            <span>{link.name}</span>
          </span>
          <i
            className={`fas fa-chevron-right text-xs transition-transform duration-200 ${
              isOpen ? 'rotate-90' : ''
            }`}
          />
        </button>
      )}

      {hasSubMenu && (
        <Collapse isOpen={isOpen} onHeightChange={onHeightChange}>
          <div className='pb-2 pl-8 pr-4'>
            {link?.subMenus?.map((sLink, idx) => (
              <SmartLink
                key={sLink.id || `${sLink.href}-${idx}`}
                href={sLink.href || '#'}
                target={sLink.target || link?.target}
                className='ed-nav-link flex items-center gap-2 rounded-lg px-3 py-2 text-sm'>
                {sLink.icon && <i className={`${sLink.icon} text-xs opacity-75`} />}
                <span>{sLink.title}</span>
              </SmartLink>
            ))}
          </div>
        </Collapse>
      )}
    </div>
  )
}
