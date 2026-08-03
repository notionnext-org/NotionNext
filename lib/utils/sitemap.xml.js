import BLOG from '@/blog.config'
import fs from 'fs'
import { siteConfig } from '../config'
import {
  buildSitemapLoc,
  normalizeSitemapBaseUrl,
  toSitemapDateString
} from '../sitemap-utils'
import { buildCanonicalUrl, isSitemapEntry } from './seo'
/**
 * 生成站点地图
 * @param {*} param0
 */
export function generateSitemapXml({ allPages, NOTION_CONFIG }) {
  const configuredLink = siteConfig('LINK', BLOG.LINK, NOTION_CONFIG)
  const link = normalizeSitemapBaseUrl(
    buildCanonicalUrl({
      baseUrl: configuredLink,
      subPath: siteConfig('SUB_PATH', '', NOTION_CONFIG),
      pathname: '/'
    }) || configuredLink
  )
  const dateNow = toSitemapDateString(new Date())
  const publishStatus =
    NOTION_CONFIG?.NOTION_PROPERTY_NAME?.status_publish ||
    BLOG.NOTION_PROPERTY_NAME.status_publish ||
    'Published'
  const urls = [
    {
      loc: buildSitemapLoc({ baseUrl: link }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: 1.0
    },
    {
      loc: buildSitemapLoc({ baseUrl: link, slug: 'archive' }),
      lastmod: dateNow,
      changefreq: 'daily',
      priority: 1.0
    },
    {
      loc: buildSitemapLoc({ baseUrl: link, slug: 'category' }),
      lastmod: dateNow,
      changefreq: 'daily'
    },
    {
      loc: buildSitemapLoc({ baseUrl: link, slug: 'tag' }),
      lastmod: dateNow,
      changefreq: 'daily'
    }
  ].filter(item => Boolean(item?.loc))
  // 循环页面生成
  allPages
    ?.filter(post => isSitemapEntry(post, publishStatus))
    .forEach(post => {
      const loc = buildSitemapLoc({
        baseUrl: link,
        slug: post?.slug
      })
      if (!loc) return

      urls.push({
        loc,
        lastmod: toSitemapDateString(
          post?.lastEditedDate || post?.publishDay,
          dateNow
        ),
        changefreq: 'daily'
      })
    })
  const xml = createSitemapXml(urls)
  try {
    fs.writeFileSync('sitemap.xml', xml)
    // The runtime /sitemap.xml page owns this path during `next build`.
    // Static export has no runtime page, so keep a public fallback there.
    if (process.env.EXPORT === 'true') {
      fs.writeFileSync('./public/sitemap.xml', xml)
    }
  } catch (error) {
    console.warn('无法写入文件', error)
  }
}

/**
 * 生成站点地图
 * @param {*} urls
 * @returns
 */
function createSitemapXml(urls) {
  let urlsXml = ''
  urls.forEach(u => {
    urlsXml += `<url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${escapeXml(u.changefreq)}</changefreq>
    </url>
    `
  })

  return `
    <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
    xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"
    xmlns:xhtml="http://www.w3.org/1999/xhtml"
    xmlns:mobile="http://www.google.com/schemas/sitemap-mobile/1.0"
    xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
    ${urlsXml}
    </urlset>
    `
}

function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}
