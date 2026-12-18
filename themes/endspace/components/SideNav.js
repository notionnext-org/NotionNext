import { useRouter } from 'next/router'
import { useState, useEffect, useMemo, useRef, useContext } from 'react'
import { siteConfig } from '@/lib/config'
import EndspaceSocial from './EndspaceSocial'
import { useGlobal } from '@/lib/global'
import SmartLink from '@/components/SmartLink'
import { EndspacePlayer } from './EndspacePlayer'
import { AudioContext } from './EndspaceAudio'
import NotionMenuIcon from './NotionMenuIcon'
import { IconChevronDown, IconRadar, IconChevronLeft } from '@tabler/icons-react'
import { getEndspaceActiveMenuName, getEndspaceMenuItems } from './menu'

const pathMatches = (asPath, path) => {
  const cleanPath = asPath.split(/[?#]/)[0] || '/'
  if (!path || path.startsWith('http') || path.startsWith('#')) return false
  if (path === '/') return cleanPath === '/'
  return cleanPath === path || cleanPath.startsWith(`${path}/`)
}

export const SideNav = (props) => {
  const router = useRouter()
  const { siteInfo } = useGlobal()
  const { customNav, customMenu } = props
  const [mouseInside, setMouseInside] = useState(false)
  const [keyboardInside, setKeyboardInside] = useState(false)
  const isHovered = mouseInside || keyboardInside
  const [activeTab, setActiveTab] = useState('Home')
  const [openSubMenuId, setOpenSubMenuId] = useState(null)
  const [indicatorStyle, setIndicatorStyle] = useState({ top: 0, opacity: 0 })
  const navRef = useRef(null)
  const itemRefs = useRef({})
  
  // Get avatar from props or global context (Hexo way uses props)
  const avatarUrl = props?.siteInfo?.icon || siteInfo?.icon || siteConfig('AVATAR')

  const menuItems = useMemo(
    () => getEndspaceMenuItems({ customNav, customMenu }),
    [customMenu, customNav]
  )

  const musicEnabled = useContext(AudioContext).tracks.length > 0

  // Update indicator position - with validation to prevent stuck indicator
  const updateIndicatorPosition = (tabName) => {
    const itemEl = itemRefs.current[tabName]
    const navEl = navRef.current
    if (itemEl && navEl) {
      const navRect = navEl.getBoundingClientRect()
      const itemRect = itemEl.getBoundingClientRect()
      
      // Validate that elements have proper dimensions (not zero-height)
      if (itemRect.height > 0 && navRect.height > 0) {
        setIndicatorStyle({
          top: itemRect.top - navRect.top,
          opacity: 1
        })
      }
    }
  }

  useEffect(() => {
    setActiveTab(getEndspaceActiveMenuName(menuItems, router.asPath))
  }, [router.asPath, menuItems])

  // Update indicator position when activeTab changes
  useEffect(() => {
    // Use requestAnimationFrame to ensure DOM is fully rendered
    const rafId = requestAnimationFrame(() => {
      updateIndicatorPosition(activeTab)
    })
    return () => cancelAnimationFrame(rafId)
  }, [activeTab])
  
  // Also update on window resize to prevent stuck indicator
  useEffect(() => {
    const handleResize = () => {
      updateIndicatorPosition(activeTab)
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [activeTab])

  // Render icon component
  const renderIcon = (item, isActive) => {
    const icon = item.pageIcon || item.customIcon || ''
    return (
      <span
        className={`inline-flex h-5 w-5 items-center justify-center transition-all duration-300 ${isActive ? 'scale-110' : ''}`}
      >
        <NotionMenuIcon icon={icon} active={isActive} />
      </span>
    )
  }

  return (
    <div 
      className={`fixed left-0 top-0 bottom-0 z-40 hidden md:flex flex-col bg-[var(--endspace-bg-base)] border-r border-[var(--endspace-border-base)] transition-all duration-300 ease-in-out shadow-md ${isHovered ? 'w-[16rem]' : 'w-[5rem]'}`}
      onMouseEnter={() => setMouseInside(true)}
      onMouseLeave={() => setMouseInside(false)}
      onFocus={event => {
        if (event.target.matches(':focus-visible')) setKeyboardInside(true)
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardInside(false)
      }}
    >
      {/* Avatar Section - Top of sidebar, clickable to personal page */}
      {/* Fixed height container to prevent layout shift when expanded */}
      <div className="flex-shrink-0 h-[10rem] py-6 flex flex-col items-center">
        <SmartLink href="/aboutme" title="Profile">
          <div className="w-[3rem] h-[3rem] flex-shrink-0 transition-transform duration-300 cursor-pointer hover:scale-105">
            <img 
              src={avatarUrl}
              alt="Avatar"
              className="w-full h-full rounded-full object-cover shadow-lg transition-colors"
            />
          </div>
        </SmartLink>
        {/* Author Info - shown when expanded, fills the reserved space below avatar */}
        <div className={`mt-3 text-center transition-all duration-300 overflow-hidden ${isHovered ? 'opacity-100 max-h-20' : 'opacity-0 max-h-0'}`}>
          <SmartLink href="/aboutme" className="hover:text-[var(--endspace-text-secondary)] transition-colors">
            <div className="text-sm font-bold text-[var(--endspace-text-primary)] uppercase tracking-wider">
              {siteConfig('AUTHOR') || ''}
            </div>
          </SmartLink>
          <div className="text-xs text-[var(--endspace-text-muted)] mt-1 px-3 line-clamp-3 leading-relaxed">
            {siteConfig('BIO') || ''}
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION - Navigation Items */}
      {/* Reverted to flex-1 as requested to restore original behavior */}
      <div ref={navRef} className="flex-1 py-4 flex flex-col gap-2 overflow-y-auto overflow-x-hidden relative">
        {/* Animated Active Indicator Bar - Higher z-index */}
        <div 
          className="absolute left-0 w-1.5 h-[3rem] bg-[var(--endspace-text-primary)] transition-all duration-300 ease-out z-10"
          style={{ top: indicatorStyle.top, opacity: indicatorStyle.opacity }}
        />
        
        {menuItems.map((item) => {
          const isActive = activeTab === item.name
          const hasSubMenu = item.subMenus?.length > 0
          const isOpen = openSubMenuId === item.id
          const toggleSubMenu = () => setOpenSubMenuId(isOpen ? null : item.id)

          const itemContent = (
            <div
              ref={el => itemRefs.current[item.name] = el}
              className={`nier-nav-item relative h-[3rem] flex items-center cursor-pointer group transition-colors duration-300 hover:bg-[#d4d4d8] ${isActive ? 'active bg-[#d4d4d8]' : ''}`}
              onClick={hasSubMenu ? toggleSubMenu : undefined}
              role={hasSubMenu ? 'button' : undefined}
              tabIndex={hasSubMenu ? 0 : undefined}
              aria-expanded={hasSubMenu ? isOpen : undefined}
              onKeyDown={hasSubMenu
                ? e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggleSubMenu()
                    }
                  }
                : undefined}
            >
              {/* Icon Container */}
              <div className="endspace-menu-icon-wrap w-[5rem] flex-shrink-0 flex items-center justify-center z-10">
                {renderIcon(item, isActive)}
              </div>

              {/* Text Label (Reveal on Hover) */}
              <span className={`text-sm font-medium tracking-wide uppercase whitespace-nowrap transition-opacity duration-300 z-10 ${isHovered ? 'opacity-100 delay-75' : 'opacity-0 w-0'}`}>
                {item.name.toUpperCase()}
              </span>
              {hasSubMenu && (
                <IconChevronDown
                  size={16}
                  stroke={1.5}
                  className={`ml-auto mr-4 transition-all duration-300 ${isHovered ? 'opacity-100' : 'opacity-0'} ${isOpen ? 'rotate-180' : ''}`}
                />
              )}
            </div>
          )

          return (
            <div key={item.id || item.name}>
              {hasSubMenu ? itemContent : <SmartLink href={item.path}>{itemContent}</SmartLink>}
              {hasSubMenu && isOpen && isHovered && (
                <div className="ml-[5rem] mr-3 border-l border-[var(--endspace-border-base)] py-1">
                  {item.subMenus.map(subItem => (
                    <SmartLink key={subItem.id || subItem.path} href={subItem.path} target={subItem.target}>
                      <div className={`py-2 pl-4 pr-2 text-xs uppercase tracking-wide transition-colors hover:bg-[var(--endspace-bg-secondary)] ${
                        pathMatches(router.asPath, subItem.path)
                          ? 'font-bold text-[var(--endspace-text-primary)]'
                          : 'text-[var(--endspace-text-secondary)]'
                      }`}>
                        {subItem.name}
                      </div>
                    </SmartLink>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* BOTTOM SECTION - Tools & Config */}
      {/* Music Player, Contact, and Toggle */}
      <div className="flex-shrink-0 flex flex-col justify-end h-auto pb-4">
        <div className={`mx-auto transition-[width] duration-300 ease-out ${isHovered ? 'w-[15rem]' : 'w-[3.5rem]'}`}>
          <div className={`border border-[var(--endspace-border-base)] bg-[var(--endspace-bg-primary)] py-2 shadow-sm transition-[border-radius] duration-200 ${isHovered ? 'rounded-2xl px-2' : 'rounded-full'}`}>
            {/* Music Player Section */}
            {musicEnabled && (
              <>
                <EndspacePlayer isExpanded={isHovered} embedded />

                <div className={`mx-auto h-px bg-[var(--endspace-border-base)] transition-[width] duration-300 ease-out ${isHovered ? 'my-1.5 w-full' : 'my-2 w-5'}`} />
              </>
            )}

            {isHovered ? (
              <EndspaceSocial />
            ) : (
              <div className="flex h-10 items-center justify-center text-[var(--endspace-text-secondary)]">
                <IconRadar size={18} stroke={1.8} />
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-center py-4 text-[var(--endspace-text-secondary)]" aria-hidden="true">
          <IconChevronLeft size={22} stroke={1.8}
            className={`h-8 transition-transform motion-reduce:transition-none ${isHovered ? '' : 'rotate-180'}`} />
        </div>
      </div>
    </div>
  )
}
