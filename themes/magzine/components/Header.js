import Collapse from '@/components/Collapse'
import {
  CopilotMobileMenuTrigger,
  CopilotNavbarTrigger
} from '@/components/TanglyCopilot'
import DarkModeButton from '@/components/DarkModeButton'
import DashboardButton from '@/components/ui/dashboard/DashboardButton'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { SignInButton, SignedIn, SignedOut, UserButton } from '@clerk/nextjs'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import { useMagzineGlobal } from '..'
import CONFIG from '../config'
import LogoBar from './LogoBar'
import { MenuBarMobile } from './MenuBarMobile'
import { MenuItemDrop } from './MenuItemDrop'

/**
 * 顶部导航栏 + 菜单
 * @param {} param0
 * @returns
 */
export default function Header(props) {
  const { customNav, customMenu } = props
  const [isOpen, setOpen] = useState(false)
  const collapseRef = useRef(null)
  const { locale } = useGlobal()
  const router = useRouter()
  const { searchModal } = useMagzineGlobal()

  const defaultLinks = [
    {
      icon: 'fas fa-th',
      name: locale.COMMON.CATEGORY,
      href: '/category',
      show: CONFIG.MENU_CATEGORY
    },
    {
      icon: 'fas fa-tag',
      name: locale.COMMON.TAGS,
      href: '/tag',
      show: CONFIG.MENU_TAG
    },
    {
      icon: 'fas fa-archive',
      name: locale.NAV.ARCHIVE,
      href: '/archive',
      show: CONFIG.MENU_ARCHIVE
    },
    {
      icon: 'fas fa-search',
      name: locale.NAV.SEARCH,
      href: '/search',
      show: CONFIG.MENU_SEARCH
    }
  ]

  let links = defaultLinks.concat(customNav)

  const toggleMenuOpen = () => {
    setOpen(!isOpen)
  }

  useEffect(() => {
    setOpen(false)
  }, [router])

  const [showSearchInput, changeShowSearchInput] = useState(false)

  // 展示搜索框
  const toggleShowSearchInput = () => {
    if (siteConfig('ALGOLIA_APP_ID')) {
      searchModal.current.openSearch()
    } else {
      changeShowSearchInput(!showSearchInput)
    }
  }

  const onKeyUp = e => {
    if (e.keyCode === 13) {
      const search = document.getElementById('simple-search').value
      if (search) {
        router.push({ pathname: '/search/' + search })
      }
    }
  }

  // 如果 开启自定义菜单，则覆盖Page生成的菜单
  if (siteConfig('CUSTOM_MENU')) {
    links = customMenu
  }

  if (!links || links.length === 0) {
    return null
  }

  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

  return (
    <div
      id='top-navbar-wrapper'
      className={
        'sticky top-0 w-full z-40 shadow bg-white dark:bg-hexo-black-gray '
      }>
      {/* 导航栏菜单内容 */}
      <div
        id='top-navbar'
        className='px-4 lg:px-0 flex w-full mx-auto max-w-screen-3xl h-20 transition-all duration-200 items-center justify-between'>
        {/* 搜索栏 */}
        {showSearchInput && (
          <input
            autoFocus
            id='simple-search'
            onKeyUp={onKeyUp}
            className='outline-none dark:bg-hexo-black-gray dark:text-gray-200 flex flex-row text-base relative w-full border-b py-2'
            aria-label='Submit search'
            type='search'
            name='s'
            autoComplete='off'
            placeholder='Type then hit enter to search...'
          />
        )}

        {/* 默认菜单 */}
        {!showSearchInput && (
          <>
            {/* 左侧图标Logo */}
            <div className='flex min-w-0 flex-1 md:flex-initial items-center gap-x-2 lg:gap-x-4 h-full overflow-hidden'>
              <LogoBar {...props} className={'text-sm md:text-md lg:text-lg truncate'} />
              {/* 桌面端顶部菜单 */}
              <ul className='hidden md:flex items-center gap-x-4 py-1 text-sm md:text-md'>
                {links &&
                  links?.map((link, index) => (
                    <MenuItemDrop key={index} link={link} />
                  ))}
              </ul>
            </div>
          </>
        )}

        {/* 右侧按钮 */}
        <div className='flex shrink-0 items-center gap-x-2 pr-2'>
          <div className='hidden md:inline-flex'>
            <CopilotNavbarTrigger />
          </div>
          {/* 搜索按钮 */}
          <div
            onClick={toggleShowSearchInput}
            className='flex text-center items-center cursor-pointer p-2.5 hover:bg-black hover:bg-opacity-10 rounded-full'>
            <i
              className={
                showSearchInput
                  ? 'fa-regular fa-circle-xmark'
                  : 'fa-solid fa-magnifying-glass' +
                    ' align-middle hover:scale-110 transform duration-200'
              }></i>
          </div>

          {/* 深色模式切换 */}
          <div className='p-2.5 hover:bg-black hover:bg-opacity-10 rounded-full'>
            <DarkModeButton />
          </div>

          {/* 移动端显示开关 */}
          <div className='mr-1 flex md:hidden justify-end items-center text-lg space-x-4 font-serif dark:text-gray-200'>
            <div onClick={toggleMenuOpen} className='cursor-pointer p-2'>
              {isOpen ? (
                <i className='fas fa-times' />
              ) : (
                <i className='fas fa-bars' />
              )}
            </div>
          </div>

          {/* 登录相关 */}
          {enableClerk && (
            <>
              <SignedOut>
                <SignInButton mode='modal'>
                  <button className='bg-gray-800 hover:bg-gray-900 text-white rounded-lg px-3 py-2'>
                    {locale.COMMON.SIGN_IN}
                  </button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <UserButton />
                <DashboardButton />
              </SignedIn>
            </>
          )}
        </div>
      </div>

      {/* 移动端折叠菜单 */}
      <Collapse
        type='vertical'
        collapseRef={collapseRef}
        isOpen={isOpen}
        className='md:hidden'>
        <div className='bg-white dark:bg-hexo-black-gray pt-1 py-2'>
          <MenuBarMobile
            {...props}
            onHeightChange={param =>
              collapseRef.current?.updateCollapseHeight(param)
            }
          />
          <div className='px-4 pt-2 pb-2'>
            <CopilotMobileMenuTrigger onAfterOpen={() => setOpen(false)} />
          </div>
        </div>
      </Collapse>
    </div>
  )
}
