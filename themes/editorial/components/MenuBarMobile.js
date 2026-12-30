import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { edConfig } from '../lib/configHelper'
import { MenuItemCollapse } from './MenuItemCollapse'

export const MenuBarMobile = props => {
  const { customMenu, customNav, onHeightChange } = props
  const { locale } = useGlobal()

  let links = [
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
    }
  ]

  if (customNav) {
    links = links.concat(customNav)
  }

  if (siteConfig('CUSTOM_MENU')) {
    links = customMenu
  }

  if (!links || links.length === 0) {
    return null
  }

  return (
    <nav aria-label='移动端导航' className='py-1'>
      {links?.map((link, index) => (
        <MenuItemCollapse
          key={index}
          link={link}
          onHeightChange={onHeightChange}
        />
      ))}
    </nav>
  )
}
