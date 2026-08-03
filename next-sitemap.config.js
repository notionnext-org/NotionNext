const BLOG = require('./blog.config')

const siteUrl = `${BLOG.LINK.replace(/\/+$/, '')}${BLOG.SUB_PATH ? `/${String(BLOG.SUB_PATH).replace(/^\/+|\/+$/g, '')}` : ''}`

/**
 * 通常没啥用，sitemap交给 /pages/sitemap.xml.js 动态生成
 */
module.exports = {
  siteUrl,
  changefreq: 'daily',
  priority: 0.7,
  generateRobotsTxt: true,
  // Keep the runtime Notion sitemap at /sitemap.xml and avoid a public-file collision.
  sitemapBaseFileName: 'static-sitemap',
  exclude: [
    '/sitemap.xml',
    '/search',
    '/search/*',
    '/auth',
    '/auth/*',
    '/dashboard',
    '/dashboard/*',
    '/sign-in',
    '/sign-in/*',
    '/sign-up',
    '/sign-up/*',
    '/api/*',
    '/_rss/*',
    '/rss/*',
    '/feed',
    '/404',
    '/500'
  ],
  robotsTxtOptions: {
    policies: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/_next/',
          '/auth/',
          '/dashboard/',
          '/sign-in/',
          '/sign-up/'
        ]
      }
    ],
    additionalSitemaps: [`${siteUrl}/sitemap.xml`]
  },
  sitemapSize: 7000
  // ...other options
  // https://github.com/iamvishnusankar/next-sitemap#configuration-options
}
