import { siteConfig } from '@/lib/config'
import Link from 'next/link'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import CONFIG from '../config'
import { DarkModeButton } from './DarkModeButton'
import { MenuList } from './MenuList'

export const Header = props => {
  const router = useRouter()
  const {
    searchModalRef,
    mobileToolbarCompact = false,
    mobileCategoryPanelOpen = false,
    setMobileCategoryPanelOpen,
    hasMobileCategoryGroup = false
  } = props
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const progressRef = useRef(null)

  useEffect(() => {
    const update = () => {
      setScrolled(window.scrollY > 12)
      const max = document.documentElement.scrollHeight - window.innerHeight
      const progress = max > 0 ? Math.min(window.scrollY / max, 1) : 0
      progressRef.current?.style.setProperty(
        'transform',
        `scaleX(${progress})`
      )
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  const search = () => {
    const hasAlgolia = Boolean(
      siteConfig('ALGOLIA_APP_ID') &&
        siteConfig('ALGOLIA_SEARCH_ONLY_APP_KEY') &&
        siteConfig('ALGOLIA_INDEX')
    )
    setMobileCategoryPanelOpen?.(false)
    if (hasAlgolia) searchModalRef?.current?.openSearch?.()
    else router.push('/search')
  }

  return (
    <>
      <header className={`l-header ${scrolled ? 'is-scrolled' : ''}`}>
        <i ref={progressRef} className='l-scroll-progress' aria-hidden='true' />
        <Link href='/' className='l-header-brand' aria-label='千逐首页'>
          <span className='l-header-mark'>L</span>
          <span>
            <b>千逐</b>
            <small>QIANZHU / LUCIEN</small>
          </span>
        </Link>

        <div className='l-header-nav'>
          <MenuList {...props} />
        </div>

        <div className='l-header-tools'>
          {hasMobileCategoryGroup && mobileToolbarCompact && (
            <button
              type='button'
              onClick={() => setMobileCategoryPanelOpen?.(open => !open)}
              aria-controls='mobile-category-panel'
              aria-expanded={mobileCategoryPanelOpen}
              aria-label='展开栏目'
            >
              INDEX
            </button>
          )}
          <button type='button' onClick={search} aria-label='搜索'>
            SEARCH
          </button>
          {siteConfig('THEME_SWITCH', false, CONFIG) && <DarkModeButton />}
          <button
            type='button'
            className='l-menu-trigger'
            onClick={() => {
              setMobileCategoryPanelOpen?.(false)
              setMobileMenuOpen(open => !open)
            }}
            aria-expanded={mobileMenuOpen}
            aria-label='展开菜单'
          >
            {mobileMenuOpen ? 'CLOSE' : 'MENU'}
          </button>
        </div>
      </header>

      <div className='lg:hidden'>
        <MenuList
          {...props}
          idPrefix='mobile'
          menuOpen={mobileMenuOpen}
          setMenuOpen={setMobileMenuOpen}
        />
      </div>
    </>
  )
}
