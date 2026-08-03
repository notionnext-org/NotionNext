import {
  buildCanonicalUrl,
  buildRobotsContent,
  generateStructuredData,
  isSitemapEntry,
  normalizeSeoBaseUrl,
  normalizeSeoPath,
  serializeJsonLd,
  shouldNoIndex,
  toAbsoluteSeoUrl,
  toIsoDate
} from '@/lib/utils/seo'

describe('seo utilities', () => {
  describe('URL normalization', () => {
    it('normalizes paths and removes query/hash components', () => {
      expect(
        normalizeSeoPath('///article/demo/?utm_source=test#comments')
      ).toBe('/article/demo')
      expect(normalizeSeoBaseUrl('https://example.com///?preview=1')).toBe(
        'https://example.com'
      )
    })

    it('builds absolute self-referencing canonical URLs', () => {
      expect(
        buildCanonicalUrl({
          baseUrl: 'https://example.com',
          subPath: '/blog',
          pathname: '/blog/article/demo?utm_source=test#comments'
        })
      ).toBe('https://example.com/blog/article/demo')
    })

    it('does not duplicate a configured sub path', () => {
      expect(
        buildCanonicalUrl({
          baseUrl: 'https://example.com/blog',
          subPath: 'blog',
          pathname: '/article/demo'
        })
      ).toBe('https://example.com/blog/article/demo')
    })

    it('resolves relative media URLs against the site origin', () => {
      expect(toAbsoluteSeoUrl('/cover.jpg', 'https://example.com/blog')).toBe(
        'https://example.com/cover.jpg'
      )
      expect(
        toAbsoluteSeoUrl(
          'https://cdn.example.com/cover.jpg',
          'https://example.com'
        )
      ).toBe('https://cdn.example.com/cover.jpg')
    })
  })

  describe('index controls', () => {
    it('noindexes utility and search pages but keeps published article pages indexable', () => {
      expect(shouldNoIndex({ route: '/search/[keyword]' })).toBe(true)
      expect(shouldNoIndex({ route: '/dashboard' })).toBe(true)
      expect(shouldNoIndex({ route: '/[prefix]', hasPost: false })).toBe(true)
      expect(shouldNoIndex({ route: '/[prefix]', hasPost: true })).toBe(false)
    })

    it('generates a crawler-readable robots policy', () => {
      const robots = buildRobotsContent({
        sitemapUrl: 'https://example.com/sitemap.xml'
      })

      expect(robots).toContain('Allow: /')
      expect(robots).toContain('Disallow: /dashboard/')
      expect(robots).toContain('Sitemap: https://example.com/sitemap.xml')
      expect(robots).not.toContain('Host:')
    })
  })

  describe('structured data', () => {
    it('creates BlogPosting data with crawlable media and ISO dates', () => {
      const data = generateStructuredData({
        meta: {
          type: 'Post',
          title: 'A post',
          description: 'A summary',
          category: 'SEO',
          tags: ['Next.js'],
          publishDate: '2026-08-03T00:00:00.000Z',
          lastEditedDate: '2026-08-03T01:00:00.000Z'
        },
        siteInfo: { title: 'Example Blog', description: 'A blog' },
        url: 'https://example.com/article/a-post',
        siteUrl: 'https://example.com',
        image: 'https://example.com/cover.jpg',
        publisherImage: 'https://example.com/avatar.png',
        author: 'Qianzhu',
        language: 'zh-CN'
      })

      expect(data['@type']).toBe('BlogPosting')
      expect(data.image).toEqual(['https://example.com/cover.jpg'])
      expect(data.datePublished).toBe('2026-08-03T00:00:00.000Z')
      expect(data.author.url).toBe('https://example.com')
      expect(data.publisher.logo.url).toBe('https://example.com/avatar.png')
    })

    it('adds site search markup only to the home page', () => {
      const data = generateStructuredData({
        meta: { type: 'website', pageKind: 'home', title: 'Example Blog' },
        siteInfo: { title: 'Example Blog' },
        url: 'https://example.com',
        siteUrl: 'https://example.com'
      })

      expect(data['@type']).toBe('WebSite')
      expect(data.potentialAction.target.urlTemplate).toContain(
        '/search/{search_term_string}'
      )
    })

    it('escapes script-closing characters before embedding JSON-LD', () => {
      expect(serializeJsonLd({ headline: '</script>' })).toBe(
        '{"headline":"\\u003c/script>"}'
      )
      expect(toIsoDate('not-a-date')).toBe('')
    })
  })

  describe('sitemap eligibility', () => {
    it('only keeps published routable entries', () => {
      expect(
        isSitemapEntry({ status: 'Published', type: 'Post', slug: 'post' })
      ).toBe(true)
      expect(
        isSitemapEntry({ status: 'Invisible', type: 'Post', slug: 'post' })
      ).toBe(false)
      expect(
        isSitemapEntry({ status: 'Published', type: 'Menu', slug: 'menu' })
      ).toBe(false)
      expect(isSitemapEntry({ status: 'Published', type: 'Post' })).toBe(false)
    })
  })
})
