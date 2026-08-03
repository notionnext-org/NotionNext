import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { loadExternalResource } from '@/lib/utils'
import {
  buildCanonicalUrl,
  generateStructuredData,
  shouldNoIndex,
  serializeJsonLd,
  toAbsoluteSeoUrl,
  toIsoDate
} from '@/lib/utils/seo'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { useEffect } from 'react'

/**
 * 页面的Head头，有用于SEO
 * @param {*} param0
 * @returns
 */
const SEO = props => {
  const { children, siteInfo, post, NOTION_CONFIG } = props
  const router = useRouter()
  const meta = getSEOMeta(props, router, useGlobal()?.locale)
  const LINK = siteConfig('LINK', siteInfo?.link, NOTION_CONFIG)
  const SUB_PATH = siteConfig('SUB_PATH', '', NOTION_CONFIG)
  const currentPath = router.asPath || (meta?.slug ? `/${meta.slug}` : '/')
  const url = buildCanonicalUrl({
    baseUrl: LINK,
    subPath: SUB_PATH,
    pathname: currentPath
  })
  const siteUrl = buildCanonicalUrl({
    baseUrl: LINK,
    subPath: SUB_PATH,
    pathname: '/'
  })
  const imageSource =
    meta?.image ||
    siteInfo?.pageCover ||
    siteConfig('HOME_BANNER_IMAGE') ||
    '/bg_image.jpg'
  const image = toAbsoluteSeoUrl(imageSource, LINK)
  const webFontUrl = siteConfig('FONT_URL')

  useEffect(() => {
    if (!webFontUrl) return

    const timeoutId = window.setTimeout(() => {
      // 使用WebFontLoader字体加载
      loadExternalResource(
        'https://cdnjs.cloudflare.com/ajax/libs/webfont/1.6.28/webfontloader.js',
        'js'
      ).then(url => {
        const WebFont = window?.WebFont
        if (WebFont) {
          // console.log('LoadWebFont', webFontUrl)
          WebFont.load({
            custom: {
              // families: ['"LXGW WenKai"'],
              urls: webFontUrl
            }
          })
        }
      })
    }, 1500)

    return () => window.clearTimeout(timeoutId)
  }, [webFontUrl])

  // SEO关键词
  const KEYWORDS = siteConfig('KEYWORDS', '', NOTION_CONFIG)
  let keywords = meta?.tags || KEYWORDS
  if (post?.tags && post?.tags?.length > 0) {
    keywords = post?.tags?.join(',')
  }
  keywords = Array.isArray(keywords) ? keywords.join(',') : keywords
  const TITLE = siteConfig(
    'TITLE',
    siteInfo?.title || 'Personal Blog',
    NOTION_CONFIG
  )
  const title = meta?.title || TITLE
  const description = meta?.description || siteInfo?.description || ''
  const type = meta?.type === 'Post' ? 'article' : 'website'
  const lang = siteConfig('LANG', 'zh-CN', NOTION_CONFIG).replace('-', '_')
  const category = meta?.category || KEYWORDS
  const favicon = siteConfig('BLOG_FAVICON', '/favicon.ico', NOTION_CONFIG)
  const BACKGROUND_DARK = siteConfig('BACKGROUND_DARK', '', NOTION_CONFIG)
  const ROBOTS_ALLOW = siteConfig('ROBOTS_ALLOW', true, NOTION_CONFIG)
  const isArticleRoute = String(router.route || '').startsWith('/[prefix')
  const noIndex = shouldNoIndex({
    route: router.route,
    pathname: currentPath,
    isFallback: router.isFallback,
    hasPost: !isArticleRoute || Boolean(post),
    robotsAllow: ROBOTS_ALLOW
  })
  const robotsContent = noIndex
    ? 'noindex, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
    : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1'
  const articlePublishedDate = toIsoDate(meta?.publishDate || meta?.publishDay)
  const articleModifiedDate = toIsoDate(
    meta?.lastEditedDate ||
      meta?.lastEditedDay ||
      meta?.publishDate ||
      meta?.publishDay
  )
  const siteIcon = toAbsoluteSeoUrl(siteInfo?.icon || favicon, LINK)
  const structuredData = generateStructuredData({
    meta,
    siteInfo,
    url,
    image,
    publisherImage: siteIcon,
    author: siteConfig('AUTHOR', '', NOTION_CONFIG),
    language: siteConfig('LANG', 'zh-CN', NOTION_CONFIG),
    siteUrl
  })

  const SEO_BAIDU_SITE_VERIFICATION = siteConfig(
    'SEO_BAIDU_SITE_VERIFICATION',
    null,
    NOTION_CONFIG
  )

  const SEO_GOOGLE_SITE_VERIFICATION = siteConfig(
    'SEO_GOOGLE_SITE_VERIFICATION',
    null,
    NOTION_CONFIG
  )

  const COMMENT_WEBMENTION_ENABLE = siteConfig(
    'COMMENT_WEBMENTION_ENABLE',
    null,
    NOTION_CONFIG
  )

  const COMMENT_WEBMENTION_HOSTNAME = siteConfig(
    'COMMENT_WEBMENTION_HOSTNAME',
    null,
    NOTION_CONFIG
  )
  const COMMENT_WEBMENTION_AUTH = siteConfig(
    'COMMENT_WEBMENTION_AUTH',
    null,
    NOTION_CONFIG
  )
  const ANALYTICS_BUSUANZI_ENABLE = siteConfig(
    'ANALYTICS_BUSUANZI_ENABLE',
    null,
    NOTION_CONFIG
  )

  const FACEBOOK_PAGE = siteConfig('FACEBOOK_PAGE', null, NOTION_CONFIG)

  const AUTHOR = siteConfig('AUTHOR', '', NOTION_CONFIG)
  return (
    <Head>
      <link rel='icon' href={favicon} />
      <link rel='apple-touch-icon' href='/apple-touch-icon.png' />
      <title>{title}</title>
      <meta name='theme-color' content={BACKGROUND_DARK} />
      <meta
        name='viewport'
        content='width=device-width, initial-scale=1.0, maximum-scale=5.0, minimum-scale=1.0'
      />
      <meta name='robots' content={robotsContent} />
      <meta charSet='UTF-8' />
      <meta name='format-detection' content='telephone=no' />
      <meta name='mobile-web-app-capable' content='yes' />
      <meta name='apple-mobile-web-app-capable' content='yes' />
      <meta name='apple-mobile-web-app-status-bar-style' content='default' />
      <meta name='apple-mobile-web-app-title' content={title} />

      {/* 搜索引擎验证 */}
      {SEO_GOOGLE_SITE_VERIFICATION && (
        <meta
          name='google-site-verification'
          content={SEO_GOOGLE_SITE_VERIFICATION}
        />
      )}
      {SEO_BAIDU_SITE_VERIFICATION && (
        <meta
          name='baidu-site-verification'
          content={SEO_BAIDU_SITE_VERIFICATION}
        />
      )}

      {/* 基础SEO元数据 */}
      {keywords && <meta name='keywords' content={keywords} />}
      <meta name='description' content={description} />
      <meta name='author' content={AUTHOR} />
      <meta name='generator' content='NotionNext' />

      {/* 语言和地区 */}
      <meta
        httpEquiv='content-language'
        content={siteConfig('LANG', 'zh-CN', NOTION_CONFIG)}
      />
      <meta name='geo.region' content={siteConfig('GEO_REGION', 'CN')} />
      <meta name='geo.country' content={siteConfig('GEO_COUNTRY', 'CN')} />
      {url && <link rel='canonical' href={url} />}
      {/* Open Graph 元数据 */}
      <meta property='og:locale' content={lang} />
      <meta property='og:title' content={title} />
      <meta property='og:description' content={description} />
      {url && <meta property='og:url' content={url} />}
      {image && <meta property='og:image' content={image} />}
      <meta property='og:image:alt' content={title} />
      <meta property='og:site_name' content={TITLE} />
      <meta property='og:type' content={type} />

      {/* Twitter Card 元数据 */}
      <meta name='twitter:card' content='summary_large_image' />
      <meta
        name='twitter:site'
        content={siteConfig('TWITTER_SITE', '', NOTION_CONFIG)}
      />
      <meta
        name='twitter:creator'
        content={siteConfig('TWITTER_CREATOR', '', NOTION_CONFIG)}
      />
      <meta name='twitter:title' content={title} />
      <meta name='twitter:description' content={description} />
      {image && <meta name='twitter:image' content={image} />}
      <meta name='twitter:image:alt' content={title} />

      {COMMENT_WEBMENTION_ENABLE && (
        <>
          <link
            rel='webmention'
            href={`https://webmention.io/${COMMENT_WEBMENTION_HOSTNAME}/webmention`}
          />
          <link
            rel='pingback'
            href={`https://webmention.io/${COMMENT_WEBMENTION_HOSTNAME}/xmlrpc`}
          />
          {COMMENT_WEBMENTION_AUTH && (
            <link href={COMMENT_WEBMENTION_AUTH} rel='me' />
          )}
        </>
      )}

      {ANALYTICS_BUSUANZI_ENABLE && (
        <meta name='referrer' content='no-referrer-when-downgrade' />
      )}
      {/* 文章特定元数据 */}
      {meta?.type === 'Post' && (
        <>
          {articlePublishedDate && (
            <meta
              property='article:published_time'
              content={articlePublishedDate}
            />
          )}
          {articleModifiedDate && (
            <meta
              property='article:modified_time'
              content={articleModifiedDate}
            />
          )}
          <meta property='article:author' content={AUTHOR} />
          <meta property='article:section' content={category} />
          <meta property='article:tag' content={keywords} />
          {FACEBOOK_PAGE && (
            <meta property='article:publisher' content={FACEBOOK_PAGE} />
          )}
        </>
      )}

      {/* 结构化数据 */}
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(structuredData)
        }}
      />

      {/* DNS预取和预连接 */}
      <link rel='dns-prefetch' href='//fonts.googleapis.com' />
      <link rel='dns-prefetch' href='//www.google-analytics.com' />
      <link rel='dns-prefetch' href='//www.googletagmanager.com' />
      <link
        rel='preconnect'
        href='https://fonts.gstatic.com'
        crossOrigin='anonymous'
      />

      {children}
    </Head>
  )
}

/**
 * 获取SEO信息
 * @param {*} props
 * @param {*} router
 */
const getSEOMeta = (props, router, locale) => {
  const { post, siteInfo, tag, category, page } = props
  const keyword = router?.query?.s || router?.query?.keyword || ''
  const siteTitle = siteInfo?.title || siteConfig('TITLE', 'Personal Blog')
  const siteDescription = siteInfo?.description || ''
  const siteImage = siteInfo?.pageCover || '/bg_image.jpg'
  const nav = locale?.NAV || {}
  const common = locale?.COMMON || {}

  switch (router.route) {
    case '/':
      return {
        title: siteTitle,
        description: siteDescription,
        image: siteImage,
        slug: '',
        type: 'website',
        pageKind: 'home'
      }
    case '/archive':
      return {
        title: `${nav.ARCHIVE || 'Archive'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'archive',
        type: 'website',
        pageKind: 'collection'
      }
    case '/page/[page]':
      return {
        title: `${page} | Page | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'page/' + page,
        type: 'website',
        pageKind: 'collection'
      }
    case '/category/[category]':
      return {
        title: `${category} | ${common.CATEGORY || 'Category'} | ${siteTitle}`,
        description: siteDescription,
        slug: 'category/' + category,
        image: siteImage,
        type: 'website',
        pageKind: 'collection'
      }
    case '/category/[category]/page/[page]':
      return {
        title: `${category} ${page} | ${common.CATEGORY || 'Category'} | ${siteTitle}`,
        description: siteDescription,
        slug: `category/${category}/page/${page}`,
        image: siteImage,
        type: 'website',
        pageKind: 'collection'
      }
    case '/tag/[tag]':
      return {
        title: `${tag} | ${common.TAGS || 'Tag'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'tag/' + tag,
        type: 'website',
        pageKind: 'collection'
      }
    case '/tag/[tag]/page/[page]':
      return {
        title: `${tag} ${page} | ${common.TAGS || 'Tag'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: `tag/${tag}/page/${page}`,
        type: 'website',
        pageKind: 'collection'
      }
    case '/search':
      return {
        title: `${keyword || ''}${keyword ? ' | ' : ''}${nav.SEARCH || 'Search'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'search',
        type: 'website',
        pageKind: 'search'
      }
    case '/search/[keyword]':
      return {
        title: `${keyword || ''}${keyword ? ' | ' : ''}${nav.SEARCH || 'Search'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'search/' + (keyword || ''),
        type: 'website',
        pageKind: 'search'
      }
    case '/search/[keyword]/page/[page]':
      return {
        title: `${keyword || ''} ${page} | ${nav.SEARCH || 'Search'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: `search/${keyword || ''}/page/${page}`,
        type: 'website',
        pageKind: 'search'
      }
    case '/404':
      return {
        title: `${siteTitle} | ${nav.PAGE_NOT_FOUND || 'Page not found'}`,
        description: siteDescription,
        image: siteImage,
        pageKind: 'error'
      }
    case '/tag':
      return {
        title: `${common.TAGS || 'Tags'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'tag',
        type: 'website',
        pageKind: 'collection'
      }
    case '/category':
      return {
        title: `${common.CATEGORY || 'Category'} | ${siteTitle}`,
        description: siteDescription,
        image: siteImage,
        slug: 'category',
        type: 'website',
        pageKind: 'collection'
      }
    default:
      return {
        title: post
          ? `${post?.title} | ${siteTitle}`
          : `${siteTitle} | loading`,
        description: post?.summary || siteDescription,
        type: post?.type,
        pageKind: post ? 'article' : 'error',
        slug: post?.slug,
        image: post?.pageCoverThumbnail || post?.pageCover || siteImage,
        category: Array.isArray(post?.category)
          ? post.category[0]
          : post?.category,
        tags: post?.tags,
        publishDate: post?.publishDate,
        publishDay: post?.publishDay,
        lastEditedDate: post?.lastEditedDate,
        lastEditedDay: post?.lastEditedDay
      }
  }
}

export default SEO
