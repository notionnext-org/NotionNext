import fs from 'fs'
import { siteConfig } from '@/lib/config'
import { buildCanonicalUrl, buildRobotsContent } from '@/lib/utils/seo'

export function generateRobotsTxt(props = {}) {
  const { siteInfo, NOTION_CONFIG } = props
  const LINK = siteConfig('LINK', siteInfo?.link, NOTION_CONFIG)
  const SUB_PATH = siteConfig('SUB_PATH', '', NOTION_CONFIG)
  const sitemapUrl = buildCanonicalUrl({
    baseUrl: LINK,
    subPath: SUB_PATH,
    pathname: '/sitemap.xml'
  })
  const allow = siteConfig('ROBOTS_ALLOW', true, NOTION_CONFIG) !== false
  const content = buildRobotsContent({ sitemapUrl, allow })

  try {
    fs.mkdirSync('./public', { recursive: true })
    fs.writeFileSync('./public/robots.txt', content)
  } catch (error) {
    // 在vercel运行环境是只读的，这里会报错；
    // 但在vercel编译阶段、或VPS等其他平台这行代码会成功执行
  }
}
