import dynamic from 'next/dynamic'
import {
  DefaultLayoutLoading,
  EditorialIndexLoading,
  EditorialPageLoading,
  MagzineIndexLoading,
  MagzinePageLoading,
  TanglyIndexLoading,
  TanglyPageLoading
} from './themeLoading'

export const REGISTERED_THEMES = [
  'claude',
  'commerce',
  'editorial',
  'endspace',
  'example',
  'fukasawa',
  'fuwari',
  'game',
  'gitbook',
  'heo',
  'hexo',
  'landing',
  'magzine',
  'matery',
  'medium',
  'movie',
  'nav',
  'next',
  'nobelium',
  'opc',
  'photo',
  'plog',
  'proxio',
  'simple',
  'starter',
  'tangly',
  'thoughtlite',
  'typography',
  'xuhome'
]

export const EmptyBaseLayout = ({ children }) => <>{children}</>
export const EmptyPageLayout = () => null

const resolvedThemeConfigCache = new Map()

export const getThemeExport = (mod, exportName) => {
  if (mod?.[exportName]) return mod[exportName]
  if (mod?.default?.[exportName]) return mod.default[exportName]
  if (exportName === 'LayoutBase' && typeof mod?.default === 'function') {
    return mod.default
  }
  return null
}

export const setResolvedThemeConfig = (themeName, config) => {
  if (themeName && config && typeof config === 'object') {
    resolvedThemeConfigCache.set(themeName, config)
  }
}

export const getResolvedThemeConfigSync = themeName => {
  if (!themeName) return null
  return resolvedThemeConfigCache.get(themeName) || null
}

/**
 * 将动态导入的主题模块封装为稳定的 React 组件：
 * 1. resolve 时顺带将 THEME_CONFIG 写入同步缓存，供 SSR/水合首帧同步读取
 * 2. 剥离内部调度字段 __layoutName，避免透传到 DOM 或子组件
 */
export const createThemeLayoutWrapper =
  (themeName, fixedLayoutName, emptyLayout) => mod => {
    const themeConfig = getThemeExport(mod, 'THEME_CONFIG')
    if (themeConfig) {
      setResolvedThemeConfig(themeName, themeConfig)
    }

    const ThemeLayoutSlot = props => {
      const { __layoutName, ...rest } = props || {}
      const targetLayoutName = fixedLayoutName || __layoutName
      const Comp =
        getThemeExport(mod, targetLayoutName) ||
        getThemeExport(mod, 'LayoutSlug') ||
        emptyLayout
      return Comp ? <Comp {...rest} /> : null
    }

    ThemeLayoutSlot.displayName = `ThemeLayoutSlot(${themeName}:${fixedLayoutName || 'dynamic'})`
    return ThemeLayoutSlot
  }

// 以下注册表必须在模块顶层逐一保留静态字面量 import('@/themes/<name>')，
// 确保 Next.js SWC next_dynamic 能为每个主题注入 loadableGenerated，并在 SSR preloadAll() 阶段完整预加载。
// 同时 Webpack 会将 29 套主题拆分为独立异步 chunk，首屏仅下发当前激活的 1 套主题。
export const THEME_BASE_LOADERS = {
  claude: dynamic(() => import('@/themes/claude').then(createThemeLayoutWrapper('claude', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  commerce: dynamic(() => import('@/themes/commerce').then(createThemeLayoutWrapper('commerce', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  editorial: dynamic(() => import('@/themes/editorial').then(createThemeLayoutWrapper('editorial', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  endspace: dynamic(() => import('@/themes/endspace').then(createThemeLayoutWrapper('endspace', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  example: dynamic(() => import('@/themes/example').then(createThemeLayoutWrapper('example', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  fukasawa: dynamic(() => import('@/themes/fukasawa').then(createThemeLayoutWrapper('fukasawa', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  fuwari: dynamic(() => import('@/themes/fuwari').then(createThemeLayoutWrapper('fuwari', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  game: dynamic(() => import('@/themes/game').then(createThemeLayoutWrapper('game', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  gitbook: dynamic(() => import('@/themes/gitbook').then(createThemeLayoutWrapper('gitbook', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  heo: dynamic(() => import('@/themes/heo').then(createThemeLayoutWrapper('heo', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  hexo: dynamic(() => import('@/themes/hexo').then(createThemeLayoutWrapper('hexo', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  landing: dynamic(() => import('@/themes/landing').then(createThemeLayoutWrapper('landing', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  magzine: dynamic(() => import('@/themes/magzine').then(createThemeLayoutWrapper('magzine', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  matery: dynamic(() => import('@/themes/matery').then(createThemeLayoutWrapper('matery', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  medium: dynamic(() => import('@/themes/medium').then(createThemeLayoutWrapper('medium', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  movie: dynamic(() => import('@/themes/movie').then(createThemeLayoutWrapper('movie', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  nav: dynamic(() => import('@/themes/nav').then(createThemeLayoutWrapper('nav', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  next: dynamic(() => import('@/themes/next').then(createThemeLayoutWrapper('next', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  nobelium: dynamic(() => import('@/themes/nobelium').then(createThemeLayoutWrapper('nobelium', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  opc: dynamic(() => import('@/themes/opc').then(createThemeLayoutWrapper('opc', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  photo: dynamic(() => import('@/themes/photo').then(createThemeLayoutWrapper('photo', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  plog: dynamic(() => import('@/themes/plog').then(createThemeLayoutWrapper('plog', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  proxio: dynamic(() => import('@/themes/proxio').then(createThemeLayoutWrapper('proxio', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  simple: dynamic(() => import('@/themes/simple').then(createThemeLayoutWrapper('simple', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  starter: dynamic(() => import('@/themes/starter').then(createThemeLayoutWrapper('starter', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  tangly: dynamic(() => import('@/themes/tangly').then(createThemeLayoutWrapper('tangly', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  thoughtlite: dynamic(() => import('@/themes/thoughtlite').then(createThemeLayoutWrapper('thoughtlite', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  typography: dynamic(() => import('@/themes/typography').then(createThemeLayoutWrapper('typography', 'LayoutBase', EmptyBaseLayout)), { ssr: true }),
  xuhome: dynamic(() => import('@/themes/xuhome').then(createThemeLayoutWrapper('xuhome', 'LayoutBase', EmptyBaseLayout)), { ssr: true })
}

export const THEME_PAGE_LOADERS = {
  claude: dynamic(() => import('@/themes/claude').then(createThemeLayoutWrapper('claude', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  commerce: dynamic(() => import('@/themes/commerce').then(createThemeLayoutWrapper('commerce', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  editorial: dynamic(() => import('@/themes/editorial').then(createThemeLayoutWrapper('editorial', null, EmptyPageLayout)), { ssr: true, loading: EditorialPageLoading }),
  endspace: dynamic(() => import('@/themes/endspace').then(createThemeLayoutWrapper('endspace', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  example: dynamic(() => import('@/themes/example').then(createThemeLayoutWrapper('example', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  fukasawa: dynamic(() => import('@/themes/fukasawa').then(createThemeLayoutWrapper('fukasawa', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  fuwari: dynamic(() => import('@/themes/fuwari').then(createThemeLayoutWrapper('fuwari', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  game: dynamic(() => import('@/themes/game').then(createThemeLayoutWrapper('game', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  gitbook: dynamic(() => import('@/themes/gitbook').then(createThemeLayoutWrapper('gitbook', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  heo: dynamic(() => import('@/themes/heo').then(createThemeLayoutWrapper('heo', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  hexo: dynamic(() => import('@/themes/hexo').then(createThemeLayoutWrapper('hexo', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  landing: dynamic(() => import('@/themes/landing').then(createThemeLayoutWrapper('landing', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  magzine: dynamic(() => import('@/themes/magzine').then(createThemeLayoutWrapper('magzine', null, EmptyPageLayout)), { ssr: true, loading: MagzinePageLoading }),
  matery: dynamic(() => import('@/themes/matery').then(createThemeLayoutWrapper('matery', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  medium: dynamic(() => import('@/themes/medium').then(createThemeLayoutWrapper('medium', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  movie: dynamic(() => import('@/themes/movie').then(createThemeLayoutWrapper('movie', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  nav: dynamic(() => import('@/themes/nav').then(createThemeLayoutWrapper('nav', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  next: dynamic(() => import('@/themes/next').then(createThemeLayoutWrapper('next', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  nobelium: dynamic(() => import('@/themes/nobelium').then(createThemeLayoutWrapper('nobelium', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  opc: dynamic(() => import('@/themes/opc').then(createThemeLayoutWrapper('opc', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  photo: dynamic(() => import('@/themes/photo').then(createThemeLayoutWrapper('photo', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  plog: dynamic(() => import('@/themes/plog').then(createThemeLayoutWrapper('plog', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  proxio: dynamic(() => import('@/themes/proxio').then(createThemeLayoutWrapper('proxio', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  simple: dynamic(() => import('@/themes/simple').then(createThemeLayoutWrapper('simple', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  starter: dynamic(() => import('@/themes/starter').then(createThemeLayoutWrapper('starter', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  tangly: dynamic(() => import('@/themes/tangly').then(createThemeLayoutWrapper('tangly', null, EmptyPageLayout)), { ssr: true, loading: TanglyPageLoading }),
  thoughtlite: dynamic(() => import('@/themes/thoughtlite').then(createThemeLayoutWrapper('thoughtlite', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  typography: dynamic(() => import('@/themes/typography').then(createThemeLayoutWrapper('typography', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading }),
  xuhome: dynamic(() => import('@/themes/xuhome').then(createThemeLayoutWrapper('xuhome', null, EmptyPageLayout)), { ssr: true, loading: DefaultLayoutLoading })
}

export const THEME_INDEX_LOADERS = {
  editorial: dynamic(() => import('@/themes/editorial').then(createThemeLayoutWrapper('editorial', 'LayoutIndex', EmptyPageLayout)), { ssr: true, loading: EditorialIndexLoading }),
  magzine: dynamic(() => import('@/themes/magzine').then(createThemeLayoutWrapper('magzine', 'LayoutIndex', EmptyPageLayout)), { ssr: true, loading: MagzineIndexLoading }),
  tangly: dynamic(() => import('@/themes/tangly').then(createThemeLayoutWrapper('tangly', 'LayoutIndex', EmptyPageLayout)), { ssr: true, loading: TanglyIndexLoading })
}

export const THEME_CONFIG_LOADERS = {
  claude: () => import('@/themes/claude/config'),
  commerce: () => import('@/themes/commerce/config'),
  editorial: () => import('@/themes/editorial/config'),
  endspace: () => import('@/themes/endspace/config'),
  example: () => import('@/themes/example/config'),
  fukasawa: () => import('@/themes/fukasawa/config'),
  fuwari: () => import('@/themes/fuwari/config'),
  game: () => import('@/themes/game/config'),
  gitbook: () => import('@/themes/gitbook/config'),
  heo: () => import('@/themes/heo/config'),
  hexo: () => import('@/themes/hexo/config'),
  landing: () => import('@/themes/landing/config'),
  magzine: () => import('@/themes/magzine/config'),
  matery: () => import('@/themes/matery/config'),
  medium: () => import('@/themes/medium/config'),
  movie: () => import('@/themes/movie/config'),
  nav: () => import('@/themes/nav/config'),
  next: () => import('@/themes/next/config'),
  nobelium: () => import('@/themes/nobelium/config'),
  opc: () => import('@/themes/opc/config'),
  photo: () => import('@/themes/photo/config'),
  plog: () => import('@/themes/plog/config'),
  proxio: () => import('@/themes/proxio/config'),
  simple: () => import('@/themes/simple/config'),
  starter: () => import('@/themes/starter/config'),
  tangly: () => import('@/themes/tangly/config'),
  thoughtlite: () => import('@/themes/thoughtlite/config'),
  typography: () => import('@/themes/typography/config'),
  xuhome: () => import('@/themes/xuhome/config')
}
