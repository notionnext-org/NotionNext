import { useRouter } from 'next/router'
import { useState, useEffect, useMemo, useContext } from 'react'
import { SoundContext } from './InteractionSounds'
import { siteConfig } from '@/lib/config'
import EndspaceSocial from './EndspaceSocial'
import { useGlobal } from '@/lib/global'
import SmartLink from '@/components/SmartLink'
import { EndspacePlayer } from './EndspacePlayer'
import NotionMenuIcon from './NotionMenuIcon'
import { IconMenu2, IconX, IconChevronDown } from '@tabler/icons-react'
import { getEndspaceActiveMenuName, getEndspaceMenuItems } from './menu'

const pathMatches = (asPath, path) => {
  const cleanPath = asPath.split(/[?#]/)[0] || '/'
  if (!path || path.startsWith('http') || path.startsWith('#')) return false
  if (path === '/') return cleanPath === '/'
  return cleanPath === path || cleanPath.startsWith(`${path}/`)
}

export const MobileNav = (props) => {
  const router = useRouter()
  const { siteInfo } = useGlobal()
  const { customNav, customMenu } = props
  const [activeTab, setActiveTab] = useState('Home')
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const sounds = useContext(SoundContext)
  const toggleMenu = () => {
    sounds?.play(isMenuOpen ? 'close' : 'open')
    setIsMenuOpen(!isMenuOpen)
  }
  const [openSubMenuId, setOpenSubMenuId] = useState(null)
  
  // Get avatar from props or global context
  const avatarUrl = props?.siteInfo?.icon || siteInfo?.icon || siteConfig('AVATAR')

  const menuItems = useMemo(
    () => getEndspaceMenuItems({ customNav, customMenu }),
    [customMenu, customNav]
  )


  useEffect(() => {
    setActiveTab(getEndspaceActiveMenuName(menuItems, router.asPath))
  }, [router.asPath, menuItems])

  // Close menu when route changes
  useEffect(() => {
    setIsMenuOpen(false)
    setOpenSubMenuId(null)
  }, [router.asPath])

  // Release the scroll lock and mobile playlist when switching to the sidebar.
  useEffect(() => {
    if (!isMenuOpen) return
    const desktop = window.matchMedia('(min-width: 720px)')
    const closeOnDesktop = () => {
      if (desktop.matches) setIsMenuOpen(false)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeOnDesktop()
    desktop.addEventListener('change', closeOnDesktop)
    return () => {
      desktop.removeEventListener('change', closeOnDesktop)
      document.body.style.overflow = previousOverflow
    }
  }, [isMenuOpen])

  // Render icon component
  const renderIcon = (item) => {
    const icon = item.pageIcon || item.customIcon || ''
    return (
      <span className="inline-flex h-6 w-6 items-center justify-center">
        <NotionMenuIcon icon={icon} />
      </span>
    )
  }

  return (
    <>
      {/* Top Navigation Bar */}
      <nav className="fixed top-0 left-0 right-0 z-[52] md:hidden bg-[var(--endspace-bg-primary)] border-b border-[var(--endspace-border-base)] safe-area-top">
        <div className="flex items-center justify-between h-20 px-5">
          {/* Left: Avatar */}
          <SmartLink href="/aboutme" title="Profile" className="flex-shrink-0 flex items-center">
            <div className="w-14 h-14 rounded-full overflow-hidden transition-colors">
              <img 
                src={avatarUrl}
                alt="Avatar"
                className="w-full h-full object-cover"
              />
            </div>
          </SmartLink>

          {/* Right: Hamburger Menu Button */}
          <button
            onClick={toggleMenu}
            aria-expanded={isMenuOpen}
            className="w-14 h-14 flex items-center justify-center text-[var(--endspace-text-primary)] hover:text-[#d4d4d8] transition-colors"
            aria-label="Toggle Menu"
          >
            {isMenuOpen ? (
              <IconX size={28} stroke={1.5} />
            ) : (
              <IconMenu2 size={28} stroke={1.5} />
            )}
          </button>
        </div>
      </nav>

      {/* Full Screen Menu Overlay */}
      <div 
        className={`fixed inset-0 z-40 md:hidden bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${
          isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={toggleMenu}
      />

      {/* Slide-in Menu Panel */}
      <div 
        className={`fixed top-20 left-0 right-0 bottom-0 z-[51] md:hidden bg-[var(--endspace-bg-primary)] transition-transform duration-300 ease-out overflow-y-auto ${
          isMenuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Navigation Items */}
        <div className="flex flex-col items-start p-6 space-y-2">
          {menuItems.map(item => {
            const hasSubMenu = item.subMenus?.length > 0
            const isOpen = openSubMenuId === item.id
            const className = `flex items-center gap-4 py-3 w-full transition-all group ${
              activeTab === item.name
                ? 'text-[var(--endspace-text-primary)] font-bold'
                : 'text-[var(--endspace-text-secondary)] hover:text-[var(--endspace-text-primary)]'
            }`

            if (!hasSubMenu) {
              return (
                <SmartLink key={item.id || item.name} href={item.path} data-menu-link='' aria-current={activeTab === item.name ? 'page' : undefined} className={className}>
                  <div className="endspace-menu-icon-wrap transition-colors">
                     {renderIcon(item)}
                  </div>
                  <span className="text-xl font-medium">{item.name}</span>
                </SmartLink>
              )
            }

            return (
              <div key={item.id || item.name} className="w-full">
                <button
                  type="button"
                  className={`${className} text-left`}
                  aria-expanded={isOpen}
                  onClick={() => {
                    sounds?.play(isOpen ? 'close' : 'open')
                    setOpenSubMenuId(isOpen ? null : item.id)
                  }}
                >
                  <div className="endspace-menu-icon-wrap transition-colors">
                     {renderIcon(item)}
                  </div>
                  <span className="text-xl font-medium">{item.name}</span>
                  <IconChevronDown
                    size={18}
                    stroke={1.5}
                    className={`ml-auto transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="ml-10 border-l border-[var(--endspace-border-base)] py-1">
                    {item.subMenus.map(subItem => (
                      <SmartLink
                        key={subItem.id || subItem.path}
                        href={subItem.path}
                        target={subItem.target}
                        className={`block py-2 pl-4 pr-2 text-sm transition-colors hover:text-black ${
                          pathMatches(router.asPath, subItem.path)
                            ? 'font-bold text-[var(--endspace-text-primary)]'
                            : 'text-[var(--endspace-text-secondary)]'
                        }`}
                      >
                        {subItem.name}
                      </SmartLink>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {/* Music Player (No Label, No Divider) */}
        {isMenuOpen && (
          <div className="px-6 pb-2">
            <EndspacePlayer isExpanded />
          </div>
        )}

        <div className="px-6 pb-8">
          <EndspaceSocial />
        </div>
      </div>

      {/* Top spacer for content */}
      <div className="h-20 md:hidden" />
    </>
  )
}

export default MobileNav
