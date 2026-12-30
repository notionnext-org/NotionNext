import BLOG from '@/blog.config'
import { siteConfig } from '@/lib/config'
import { cleanPostSummaries, fetchGlobalAllData } from '@/lib/db/SiteDataApi'
import { prunePagePropsForRoute } from '@/lib/db/pagePropsPruner'
import { isBrowser } from '@/lib/utils'
import { formatDateFmt } from '@/lib/utils/formatDate'
import { DynamicLayout } from '@/themes/theme'
import { useEffect } from 'react'

/**
 * 归档首页
 * @param {*} props
 * @returns
 */
const ArchiveIndex = props => {
  useEffect(() => {
    if (isBrowser) {
      const anchor = window.location.hash
      if (anchor) {
        setTimeout(() => {
          const anchorElement = document.getElementById(anchor.substring(1))
          if (anchorElement) {
            anchorElement.scrollIntoView({ block: 'start', behavior: 'smooth' })
          }
        }, 300)
      }
    }
  }, [])

  const theme = siteConfig('THEME', BLOG.THEME, props.NOTION_CONFIG)
  return <DynamicLayout theme={theme} layoutName='LayoutArchive' {...props} />
}

export async function getStaticProps({ locale }) {
  const props = await fetchGlobalAllData({ from: 'archive-index', locale })
  const activeTheme = String(
    siteConfig('THEME', BLOG.THEME, props.NOTION_CONFIG) || ''
  )
    .split(',')[0]
    .trim()
    .toLowerCase()
  const envThemeSwitch = process.env.NEXT_PUBLIC_THEME_SWITCH
  const themeSwitchVal =
    envThemeSwitch !== undefined && envThemeSwitch !== null && envThemeSwitch !== ''
      ? envThemeSwitch
      : (props?.NOTION_CONFIG?.THEME_SWITCH ?? BLOG.THEME_SWITCH ?? false)
  const themeSwitchEnabled =
    (themeSwitchVal === true || themeSwitchVal === 'true') &&
    !process.env.NEXT_PUBLIC_SITE_MODE

  const allPublishedPosts =
    props.allPages?.filter(
      page => page.type === 'Post' && page.status === 'Published'
    ) || []
  delete props.allPages

  const postsSortByDate = [...allPublishedPosts].sort((a, b) => {
    return b?.publishDate - a?.publishDate
  })

  const archivePosts = {}

  postsSortByDate.forEach(post => {
    const date = formatDateFmt(post.publishDate, 'yyyy-MM')
    if (archivePosts[date]) {
      archivePosts[date].push(post)
    } else {
      archivePosts[date] = [post]
    }
  })

  Object.keys(archivePosts).forEach(date => {
    archivePosts[date] = cleanPostSummaries(archivePosts[date])
  })

  props.archivePosts = archivePosts
  // claude / typography / starter / proxio 的 LayoutArchive 读取 props.posts；其余主题只消费 archivePosts
  if (
    themeSwitchEnabled ||
    ['claude', 'typography', 'starter', 'proxio'].includes(activeTheme)
  ) {
    props.posts = cleanPostSummaries(allPublishedPosts)
  } else {
    delete props.posts
  }
  prunePagePropsForRoute(props, { route: 'archive' })

  return {
    props,
    revalidate: process.env.EXPORT
      ? undefined
      : siteConfig(
          'NEXT_REVALIDATE_SECOND',
          BLOG.NEXT_REVALIDATE_SECOND,
          props.NOTION_CONFIG
        )
  }
}

export default ArchiveIndex
