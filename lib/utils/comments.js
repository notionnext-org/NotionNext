const providers = [
  'COMMENT_ARTALK_SERVER',
  'COMMENT_TWIKOO_ENV_ID',
  'COMMENT_WALINE_SERVER_URL',
  'COMMENT_VALINE_APP_ID',
  'COMMENT_GISCUS_REPO',
  'COMMENT_CUSDIS_APP_ID',
  'COMMENT_UTTERRANCES_REPO',
  'COMMENT_GITALK_CLIENT_ID',
  'COMMENT_WEBMENTION_ENABLE'
]

export function isCommentProviderEnabled(value) {
  return Boolean(value) && value !== 'false'
}

export function hasEnabledComments(readConfig) {
  return (
    providers.some(key => isCommentProviderEnabled(readConfig(key))) ||
    [true, 'true'].includes(readConfig('COMMENT_NOTION_ENABLE'))
  )
}

// Twikoo 默认按 location.pathname 计数。使用文章链接保留伪静态后缀，
// 仅在旧数据缺少 href 时回退到 slug。
export function getTwikooCommentPath(post, { locale, defaultLocale } = {}) {
  const href = post?.href || post?.slug
  if (typeof href !== 'string') return null
  const path = href.trim().split(/[?#]/, 1)[0]
  if (!path || /^[a-z][a-z\d+.-]*:/i.test(path)) return null

  // 用浏览器的路径规则处理中文和已编码的字符，不依赖当前列表页的目录。
  const url = new URL('https://notionnext.invalid')
  url.pathname = path
  const { pathname } = url
  if (pathname.startsWith('//')) return null

  if (locale && locale !== defaultLocale && pathname.split('/')[1] !== locale) {
    return `/${locale}${pathname}`
  }
  return pathname
}
