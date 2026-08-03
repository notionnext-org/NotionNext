const HTTP_PROTOCOLS = new Set(['http:', 'https:'])

const asString = value => (typeof value === 'string' ? value.trim() : '')

export const normalizeSeoPath = value => {
  const rawPath = asString(value).split(/[?#]/, 1)[0]
  if (!rawPath || rawPath === '/') return '/'

  const normalized =
    `/${rawPath.replace(/^\/+/, '').replace(/\/{2,}/g, '/')}`.replace(
      /\/+$/,
      ''
    )

  return normalized || '/'
}

export const normalizeSeoBaseUrl = value => {
  const rawUrl = asString(value)
  if (!rawUrl) return ''

  try {
    const url = new URL(rawUrl)
    if (!HTTP_PROTOCOLS.has(url.protocol)) return ''
    url.search = ''
    url.hash = ''
    url.pathname = normalizeSeoPath(url.pathname)
    return url.toString().replace(/\/$/, '')
  } catch (error) {
    return ''
  }
}

const joinPaths = (basePath, childPath) => {
  const base = normalizeSeoPath(basePath)
  const child = normalizeSeoPath(childPath)

  if (base === '/') return child
  if (child === '/') return base
  return `${base}/${child.replace(/^\/+/, '')}`
}

const joinConfiguredBasePath = (basePath, subPath) => {
  const base = normalizeSeoPath(basePath)
  const configured = normalizeSeoPath(subPath)

  if (configured === '/') return base
  if (base === configured || base.endsWith(`/${configured.slice(1)}`)) {
    return base
  }
  return joinPaths(base, configured)
}

export const buildCanonicalUrl = ({
  baseUrl,
  subPath = '',
  pathname = '/'
} = {}) => {
  const normalizedBaseUrl = normalizeSeoBaseUrl(baseUrl)
  if (!normalizedBaseUrl) return ''

  try {
    const base = new URL(normalizedBaseUrl)
    const configuredBasePath = joinConfiguredBasePath(base.pathname, subPath)
    const routePath = normalizeSeoPath(pathname)
    const fullPath =
      configuredBasePath !== '/' &&
      (routePath === configuredBasePath ||
        routePath.startsWith(`${configuredBasePath}/`))
        ? routePath
        : joinPaths(configuredBasePath, routePath)

    base.pathname = fullPath
    base.search = ''
    base.hash = ''
    return base.toString().replace(/\/$/, fullPath === '/' ? '/' : '')
  } catch (error) {
    return ''
  }
}

export const toAbsoluteSeoUrl = (value, baseUrl) => {
  const rawValue = asString(value)
  const normalizedBaseUrl = normalizeSeoBaseUrl(baseUrl)
  if (!rawValue || !normalizedBaseUrl) return ''

  try {
    const base = new URL(normalizedBaseUrl)
    const absolute = new URL(rawValue, `${base.origin}/`)
    if (!HTTP_PROTOCOLS.has(absolute.protocol)) return ''
    return absolute.toString()
  } catch (error) {
    return ''
  }
}

export const toIsoDate = value => {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toISOString()
}

export const shouldNoIndex = ({
  route = '',
  pathname = '',
  isFallback = false,
  hasPost = true,
  robotsAllow = true
} = {}) => {
  if (robotsAllow === false || isFallback || !hasPost) return true

  const normalizedRoute = asString(route)
  const normalizedPath = normalizeSeoPath(pathname)
  const noIndexRoutes = [
    '/404',
    '/500',
    '/_error',
    '/auth',
    '/dashboard',
    '/search',
    '/sign-in',
    '/sign-up'
  ]

  return noIndexRoutes.some(
    routePrefix =>
      normalizedRoute === routePrefix ||
      normalizedRoute.startsWith(`${routePrefix}/`) ||
      normalizedPath === routePrefix ||
      normalizedPath.startsWith(`${routePrefix}/`)
  )
}

export const buildRobotsContent = ({ sitemapUrl, allow = true } = {}) => {
  const sitemapLine = sitemapUrl ? `Sitemap: ${sitemapUrl}` : ''
  const lines = allow
    ? [
        'User-agent: *',
        'Allow: /',
        'Disallow: /api/',
        'Disallow: /_next/',
        'Disallow: /auth/',
        'Disallow: /dashboard/',
        'Disallow: /sign-in/',
        'Disallow: /sign-up/',
        '',
        sitemapLine
      ]
    : ['User-agent: *', 'Disallow: /', '', sitemapLine]

  return `${lines.join('\n')}\n`
}

const createPublisher = (siteInfo, siteUrl, image) => ({
  '@type': 'Organization',
  name: siteInfo?.title || 'Personal Blog',
  url: siteUrl,
  ...(image
    ? {
        logo: {
          '@type': 'ImageObject',
          url: image
        }
      }
    : {})
})

export const generateStructuredData = ({
  meta,
  siteInfo,
  url,
  image,
  publisherImage,
  author,
  language,
  siteUrl
} = {}) => {
  const name = siteInfo?.title || 'Personal Blog'
  const description = siteInfo?.description || ''
  const authorName = author || 'Unknown author'
  const tags = Array.isArray(meta?.tags)
    ? meta.tags
    : meta?.tags
      ? [meta.tags]
      : []
  const publisher = createPublisher(siteInfo, siteUrl || url, publisherImage)

  if (meta?.type === 'Post') {
    const datePublished = toIsoDate(meta.publishDate || meta.publishDay)
    const dateModified = toIsoDate(
      meta.lastEditedDate ||
        meta.lastEditedDay ||
        meta.publishDate ||
        meta.publishDay
    )

    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: meta.title,
      description: meta.description || description,
      image: image ? [image] : undefined,
      url,
      inLanguage: language,
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
      author: {
        '@type': 'Person',
        name: authorName,
        url: siteUrl || url
      },
      publisher,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': url
      },
      ...(tags.length ? { keywords: tags.join(', ') } : {}),
      ...(meta.category ? { articleSection: meta.category } : {})
    }
  }

  const isHome = meta?.pageKind === 'home'
  return {
    '@context': 'https://schema.org',
    '@type': isHome ? 'WebSite' : 'CollectionPage',
    name: meta?.title || name,
    description: meta?.description || description,
    url,
    inLanguage: language,
    author: {
      '@type': 'Person',
      name: authorName,
      url: siteUrl || url
    },
    publisher,
    ...(isHome
      ? {
          potentialAction: {
            '@type': 'SearchAction',
            target: {
              '@type': 'EntryPoint',
              urlTemplate: `${(siteUrl || url).replace(/\/$/, '')}/search/{search_term_string}`
            },
            'query-input': 'required name=search_term_string'
          }
        }
      : {})
  }
}

export const serializeJsonLd = value =>
  JSON.stringify(value).replace(/</g, '\\u003c')

export const isSitemapEntry = (page, publishStatus = 'Published') => {
  if (!page || page.status !== publishStatus || !page.slug) return false
  const type = String(page.type || '')
  return Boolean(type) && !type.includes('Menu')
}
