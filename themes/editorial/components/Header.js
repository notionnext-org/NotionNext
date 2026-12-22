import Collapse from '@/components/Collapse'
import {
  CopilotMobileMenuTrigger,
  CopilotNavbarTrigger
} from '@/components/TanglyCopilot'
import { Moon, Sun } from '@/components/HeroIcons'
import LazyImage from '@/components/LazyImage'
import SmartLink from '@/components/SmartLink'
import DashboardButton from '@/components/ui/dashboard/DashboardButton'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { SignInButton, SignedIn, SignedOut, UserButton } from '@clerk/nextjs'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import { edConfig } from '../lib/configHelper'
import { useEditorialGlobal } from '../lib/context'
import { MenuBarMobile } from './MenuBarMobile'
import { MenuItemDrop } from './MenuItemDrop'

/**
 * 顶部三段居中对称毛玻璃导航栏
 */
export default function Header(props) {
  const { customNav, customMenu, siteInfo } = props
  const [isOpen, setOpen] = useState(false)
  const [showSearchInput, setShowSearchInput] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [mounted, setMounted] = useState(false)
  const collapseRef = useRef(null)
  const searchInputRef = useRef(null)
  const { locale, isDarkMode, toggleDarkMode } = useGlobal()
  const router = useRouter()
  const { searchModal } = useEditorialGlobal()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    setOpen(false)
    setShowSearchInput(false)
  }, [router.asPath])

  useEffect(() => {
    if (showSearchInput) {
      searchInputRef.current?.focus()
    }
  }, [showSearchInput])

  const defaultLinks = [
    {
      name: locale.COMMON.CATEGORY,
      href: '/category',
      show: edConfig('EDITORIAL_MENU_CATEGORY', true)
    },
    {
      name: locale.COMMON.TAGS,
      href: '/tag',
      show: edConfig('EDITORIAL_MENU_TAG', true)
    },
    {
      name: locale.NAV.ARCHIVE,
      href: '/archive',
      show: edConfig('EDITORIAL_MENU_ARCHIVE', true)
    },
    {
      name: locale.NAV.SEARCH,
      href: '/search',
      show: edConfig('EDITORIAL_MENU_SEARCH', true)
    }
  ]

  let links = defaultLinks.concat(customNav || [])
  if (siteConfig('CUSTOM_MENU') && Array.isArray(customMenu)) {
    links = customMenu
  }

  const toggleSearch = () => {
    if (siteConfig('ALGOLIA_APP_ID') && searchModal?.current?.openSearch) {
      searchModal.current.openSearch()
    } else {
      setShowSearchInput(prev => !prev)
    }
  }

  const submitSearch = () => {
    const q = searchTerm.trim()
    if (q) {
      router.push(`/search/${encodeURIComponent(q)}`)
      setShowSearchInput(false)
    }
  }

  const mainSiteUrl = edConfig('EDITORIAL_MAIN_SITE_URL')
  const mainSiteLabel = edConfig('EDITORIAL_MAIN_SITE_LABEL', 'Tangly 主站')
  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  const isDark = mounted ? isDarkMode : false

  return (
    <header className='ed-header'>
      <div className='ed-container h-16'>
        {showSearchInput ? (
          <div className='flex h-full w-full items-center gap-3'>
            <i className='fas fa-magnifying-glass text-sm ed-muted' />
            <input
              ref={searchInputRef}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') submitSearch()
                if (e.key === 'Escape') setShowSearchInput(false)
              }}
              aria-label='站内搜索'
              type='search'
              autoComplete='off'
              placeholder='输入关键词，按 Enter 搜索文章…'
              className='w-full bg-transparent py-2 text-sm outline-none'
              style={{ color: 'var(--ed-text)' }}
            />
            <button
              type='button'
              onClick={submitSearch}
              className='ed-btn-primary inline-flex items-center justify-center !min-h-8 !px-3.5 !text-xs whitespace-nowrap'>
              搜索
            </button>
            <button
              type='button'
              aria-label='关闭搜索'
              onClick={() => setShowSearchInput(false)}
              className='ed-icon-btn inline-flex items-center justify-center'>
              <i className='fas fa-times text-xs' />
            </button>
          </div>
        ) : (
          <div className='flex h-full items-center justify-between gap-2 sm:gap-4 md:grid md:grid-cols-[1fr_auto_1fr]'>
            {/* 左区：品牌 Logo 与衬线名 */}
            <div className='flex min-w-0 flex-1 items-center justify-start md:flex-initial'>
              <SmartLink
                href='/'
                className='inline-flex min-w-0 max-w-full items-center gap-2.5 overflow-hidden whitespace-nowrap'>
                {siteInfo?.icon && (
                  <LazyImage
                    src={siteInfo.icon}
                    width={24}
                    height={24}
                    alt={siteConfig('AUTHOR') || siteConfig('TITLE')}
                    className='h-6 w-6 shrink-0 rounded-md object-cover'
                  />
                )}
                <span
                  className='ed-serif truncate text-base font-bold tracking-tight sm:text-lg'
                  style={{ color: 'var(--ed-text)' }}>
                  {siteConfig('TITLE')}
                </span>
              </SmartLink>
            </div>

            {/* 中区：严格居中的主导航 */}
            <div className='hidden justify-center md:flex'>
              {links && links.length > 0 && (
                <nav aria-label='主导航'>
                  <ul className='flex items-center gap-1'>
                    {links.map((link, index) => (
                      <MenuItemDrop key={index} link={link} />
                    ))}
                  </ul>
                </nav>
              )}
            </div>

            {/* 右区：桌面 Copilot + 主站回链 + 搜索 + 深浅切换 + 移动汉堡 */}
            <div className='flex shrink-0 items-center justify-end gap-2'>
              <div className='hidden md:inline-flex'>
                <CopilotNavbarTrigger />
              </div>
              {mainSiteUrl && (
                <SmartLink
                  href={mainSiteUrl}
                  target='_blank'
                  rel='noreferrer'
                  className='ed-pill-link hidden items-center gap-2 sm:inline-flex'>
                  <span className='ed-pill-dot' aria-hidden='true' />
                  <span>{mainSiteLabel} ↗</span>
                </SmartLink>
              )}

              <button
                type='button'
                onClick={toggleSearch}
                aria-label='搜索文章'
                title='搜索文章'
                className='ed-icon-btn inline-flex items-center justify-center'>
                <i className='fas fa-magnifying-glass text-xs' />
              </button>

              <button
                type='button'
                onClick={toggleDarkMode}
                aria-label={isDark ? '切换浅色模式' : '切换深色模式'}
                title={isDark ? '切换浅色模式' : '切换深色模式'}
                className='ed-icon-btn inline-flex items-center justify-center'>
                <span className='h-4 w-4'>{isDark ? <Sun /> : <Moon />}</span>
              </button>

              {enableClerk && (
                <div className='hidden items-center gap-2 sm:flex'>
                  <SignedOut>
                    <SignInButton mode='modal'>
                      <button
                        type='button'
                        className='ed-btn-secondary inline-flex items-center justify-center !min-h-8 !px-3 !text-xs'>
                        {locale.COMMON.SIGN_IN}
                      </button>
                    </SignInButton>
                  </SignedOut>
                  <SignedIn>
                    <UserButton />
                    <DashboardButton />
                  </SignedIn>
                </div>
              )}

              <button
                type='button'
                onClick={() => setOpen(prev => !prev)}
                aria-label='展开菜单'
                aria-expanded={isOpen}
                className='ed-icon-btn inline-flex items-center justify-center md:hidden'>
                <i className={`fas ${isOpen ? 'fa-times' : 'fa-bars'} text-xs`} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 移动端折叠菜单 */}
      <Collapse
        type='vertical'
        collapseRef={collapseRef}
        isOpen={isOpen}
        className='md:hidden'>
        <div
          style={{
            backgroundColor: 'var(--ed-surface)',
            borderTop: '1px solid var(--ed-line)'
          }}>
          <MenuBarMobile
            {...props}
            onHeightChange={param => collapseRef.current?.updateCollapseHeight(param)}
          />
          <div className='px-4 pt-2 pb-1'>
            <CopilotMobileMenuTrigger onAfterOpen={() => setOpen(false)} />
          </div>
          {mainSiteUrl && (
            <div className='px-4 py-3'>
              <SmartLink
                href={mainSiteUrl}
                target='_blank'
                rel='noreferrer'
                className='ed-pill-link flex w-full items-center justify-center gap-2'>
                <span className='ed-pill-dot' aria-hidden='true' />
                <span>返回 {mainSiteLabel} ↗</span>
              </SmartLink>
            </div>
          )}
        </div>
      </Collapse>
    </header>
  )
}
