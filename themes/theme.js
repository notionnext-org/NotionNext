import BLOG, { LAYOUT_MAPPINGS } from '@/blog.config'
import getConfig from 'next/config'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/router'
import { getQueryParam, getQueryVariable, isBrowser } from '../lib/utils'

// 在next.config.js中扫描所有主题
export const { THEMES = [] } = getConfig()?.publicRuntimeConfig || {}
const baseLayoutCache = new Map()
const layoutByThemeCache = new Map()
let domFixTimer = null

const TANGLY_AMBIENT_GLOW_STYLE = {
  background: [
    'radial-gradient(circle at 22% 28%, rgba(255, 90, 31, 0.34), transparent 46%)',
    'radial-gradient(circle at 76% 24%, rgba(255, 179, 71, 0.22), transparent 42%)',
    'radial-gradient(circle at 64% 76%, rgba(29, 58, 138, 0.4), transparent 50%)',
    'radial-gradient(circle at 20% 78%, rgba(15, 181, 166, 0.22), transparent 44%)',
    '#07070a'
  ].join(', ')
}

const EmptyBaseLayout = ({ children }) => <>{children}</>
const EmptyPageLayout = () => null

/**
 * Tangly 首页加载骨架：严格对齐海报首屏的碳黑光晕与左下排布，防止白底闪屏
 */
const TanglyIndexLoading = () => (
  <section
    data-loading-theme='tangly'
    data-loading-layout='LayoutIndex'
    aria-hidden='true'
    className='relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden border-b border-white/[0.08] bg-[#07070a] pt-[6.5rem] pb-[clamp(2.5rem,6vh,4.5rem)]'>
    <div
      className='pointer-events-none absolute -inset-[10%] z-0'
      style={TANGLY_AMBIENT_GLOW_STYLE}
    />
    <div className='relative z-10 mx-auto flex w-full max-w-[78rem] flex-col justify-between gap-10 px-[clamp(1.25rem,4vw,2.5rem)]'>
      <div className='max-w-5xl'>
        <div className='inline-flex items-center gap-2.5'>
          <span className='h-2 w-2 rounded-full bg-[#ff5a1f]/80' />
          <div className='h-3 w-44 animate-pulse rounded-full bg-white/[0.10]' />
        </div>

        <div className='mt-6 space-y-4'>
          <div className='h-[clamp(2.6rem,6.8vw,6.4rem)] w-[58%] max-w-[34rem] animate-pulse rounded-2xl bg-white/[0.08]' />
          <div className='h-[clamp(2.6rem,6.8vw,6.4rem)] w-[82%] max-w-[46rem] animate-pulse rounded-2xl bg-white/[0.06]' />
        </div>

        <div className='mt-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-end'>
          <div className='max-w-xl flex-1'>
            <div className='space-y-2.5'>
              <div className='h-4 w-full max-w-[26rem] animate-pulse rounded-full bg-white/[0.07]' />
              <div className='h-4 w-3/4 max-w-[19rem] animate-pulse rounded-full bg-white/[0.05]' />
            </div>
            <div className='mt-7 flex flex-wrap items-center gap-3.5'>
              <div className='h-12 w-36 animate-pulse rounded-full bg-[#ff5a1f]/30 ring-1 ring-[#ff5a1f]/40' />
              <div className='h-12 w-36 animate-pulse rounded-full bg-white/[0.05] ring-1 ring-white/[0.12]' />
            </div>
          </div>

          <div className='hidden shrink-0 lg:flex lg:flex-col lg:items-center lg:gap-2.5'>
            <div className='h-2.5 w-10 animate-pulse rounded-full bg-white/[0.08]' />
            <div className='h-11 w-px bg-gradient-to-b from-white/30 to-transparent' />
          </div>
        </div>
      </div>
    </div>
  </section>
)

/**
 * Tangly 内页加载骨架：保持一致碳黑底与克制阅读宽度
 */
const TanglyPageLoading = () => (
  <div
    data-loading-theme='tangly'
    data-loading-layout='page'
    aria-hidden='true'
    className='min-h-screen w-full bg-[#07070a] px-6 py-16'>
    <div className='mx-auto w-full max-w-[45rem] space-y-6'>
      <div className='h-3 w-32 animate-pulse rounded-full bg-[#ff5a1f]/30' />
      <div className='h-10 w-4/5 animate-pulse rounded-xl bg-white/[0.08]' />
      <div className='space-y-3 pt-4'>
        <div className='h-4 w-full animate-pulse rounded-full bg-white/[0.05]' />
        <div className='h-4 w-11/12 animate-pulse rounded-full bg-white/[0.05]' />
        <div className='h-4 w-3/4 animate-pulse rounded-full bg-white/[0.04]' />
      </div>
    </div>
  </div>
)

/**
 * Editorial 首页加载骨架：暖纸白 / 碳黑原生双模对称刊物排版
 */
const EditorialIndexLoading = () => (
  <div
    data-loading-theme='editorial'
    data-loading-layout='LayoutIndex'
    aria-hidden='true'
    className='min-h-[85vh] w-full bg-[#f7f6f3] dark:bg-[#07070a]'>
    <div className='mx-auto w-full max-w-[1440px] px-5 py-10 sm:px-8'>
      <div className='grid gap-10 lg:grid-cols-12'>
        <section className='space-y-5 lg:col-span-7'>
          <div className='aspect-[16/10] w-full animate-pulse rounded-2xl bg-black/[0.06] dark:bg-white/[0.06]' />
          <div className='h-8 w-4/5 animate-pulse rounded-lg bg-black/[0.06] dark:bg-white/[0.06]' />
          <div className='h-4 w-2/3 animate-pulse rounded-full bg-black/[0.05] dark:bg-white/[0.05]' />
        </section>
        <section className='space-y-6 lg:col-span-5 lg:border-l lg:border-black/[0.07] lg:pl-10 dark:lg:border-white/[0.08]'>
          <div className='h-44 w-full animate-pulse rounded-2xl bg-black/[0.05] dark:bg-white/[0.05]' />
          {[0, 1].map(item => (
            <div
              key={item}
              className='flex items-center gap-5 border-t border-black/[0.07] pt-6 dark:border-white/[0.08]'>
              <div className='min-w-0 flex-1 space-y-2.5'>
                <div className='h-5 w-4/5 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.06]' />
                <div className='h-3.5 w-2/3 animate-pulse rounded-full bg-black/[0.04] dark:bg-white/[0.04]' />
              </div>
              <div className='h-24 w-32 shrink-0 animate-pulse rounded-xl bg-black/[0.06] dark:bg-white/[0.06]' />
            </div>
          ))}
        </section>
      </div>

      <div className='mt-12 grid gap-6 border-t border-black/[0.07] pt-8 md:grid-cols-2 lg:grid-cols-4 dark:border-white/[0.08]'>
        {[0, 1, 2, 3].map(item => (
          <div key={item} className='space-y-3'>
            <div className='aspect-[16/10] w-full animate-pulse rounded-xl bg-black/[0.05] dark:bg-white/[0.05]' />
            <div className='h-4 w-4/5 animate-pulse rounded bg-black/[0.06] dark:bg-white/[0.06]' />
            <div className='h-3 w-1/3 animate-pulse rounded-full bg-black/[0.04] dark:bg-white/[0.04]' />
          </div>
        ))}
      </div>
    </div>
  </div>
)

const EditorialPageLoading = () => (
  <div
    data-loading-theme='editorial'
    data-loading-layout='page'
    aria-hidden='true'
    className='min-h-screen w-full bg-[#f7f6f3] px-5 py-12 sm:px-8 dark:bg-[#07070a]'>
    <div className='mx-auto w-full max-w-[48rem] space-y-5'>
      <div className='h-9 w-3/4 animate-pulse rounded-lg bg-black/[0.06] dark:bg-white/[0.06]' />
      <div className='h-4 w-full animate-pulse rounded-full bg-black/[0.04] dark:bg-white/[0.04]' />
      <div className='h-4 w-5/6 animate-pulse rounded-full bg-black/[0.04] dark:bg-white/[0.04]' />
    </div>
  </div>
)

/**
 * 保留 Magzine 原有杂志风骨架，确保存量站长首屏稳定
 */
const MagzinePageLoading = () => (
  <div
    data-loading-theme='magzine'
    data-loading-layout='page'
    className='min-h-screen w-full bg-[#f6f6f1] dark:bg-black'
  />
)

const MagzineIndexLoading = () => (
  <div
    data-loading-theme='magzine'
    data-loading-layout='LayoutIndex'
    className='pt-10 md:pt-18 w-full bg-[#f6f6f1] dark:bg-black'>
    <div className='mx-auto w-full max-w-screen-3xl px-4 py-10 lg:px-0'>
      <div className='grid gap-10 xl:grid-cols-2'>
        <section className='space-y-5'>
          <div className='h-80 w-full animate-pulse bg-gray-200 dark:bg-gray-800' />
          <div className='h-10 w-4/5 animate-pulse bg-gray-200 dark:bg-gray-800' />
          <div className='h-4 w-2/3 animate-pulse bg-gray-200 dark:bg-gray-800' />
          <div className='h-4 w-24 animate-pulse bg-gray-200 dark:bg-gray-800' />
        </section>
        <section className='space-y-6'>
          <div className='h-48 w-full animate-pulse bg-gray-200 dark:bg-gray-800' />
          {[0, 1].map(item => (
            <div
              key={item}
              className='flex gap-6 border-t border-gray-300 pt-6 dark:border-gray-800'>
              <div className='min-w-0 flex-1 space-y-3'>
                <div className='h-6 w-4/5 animate-pulse bg-gray-200 dark:bg-gray-800' />
                <div className='h-4 w-2/3 animate-pulse bg-gray-200 dark:bg-gray-800' />
                <div className='h-4 w-20 animate-pulse bg-gray-200 dark:bg-gray-800' />
              </div>
              <div className='h-32 w-32 shrink-0 animate-pulse bg-gray-200 dark:bg-gray-800' />
            </div>
          ))}
        </section>
      </div>

      <section className='mt-12'>
        <div className='flex items-center justify-between'>
          <div className='h-7 w-28 animate-pulse bg-gray-200 dark:bg-gray-800' />
          <div className='h-5 w-24 animate-pulse bg-gray-200 dark:bg-gray-800' />
        </div>
        <div className='mt-6 grid gap-8 md:grid-cols-2 xl:grid-cols-4'>
          {[0, 1, 2, 3].map(item => (
            <div
              key={item}
              className='space-y-4 border-t border-gray-300 pt-5 dark:border-gray-800'>
              <div className='h-5 w-3/4 animate-pulse bg-gray-200 dark:bg-gray-800' />
              <div className='h-4 w-24 animate-pulse bg-gray-200 dark:bg-gray-800' />
            </div>
          ))}
        </div>
      </section>
    </div>
  </div>
)

/**
 * 其余内置主题兜底骨架：透明继承外层主题底色与前景色，避免强行覆盖杂志暖白底
 */
const DefaultLayoutLoading = () => (
  <div
    data-loading-theme='default'
    data-loading-layout='page'
    aria-hidden='true'
    className='min-h-[75vh] w-full bg-transparent px-6 py-16'>
    <div className='mx-auto w-full max-w-4xl space-y-5'>
      <div className='h-8 w-2/3 animate-pulse rounded-lg bg-current opacity-[0.06]' />
      <div className='h-4 w-full animate-pulse rounded-full bg-current opacity-[0.06]' />
      <div className='h-4 w-5/6 animate-pulse rounded-full bg-current opacity-[0.06]' />
    </div>
  </div>
)

/**
 * 按当前激活主题与布局返回对应的加载骨架组件，避免跨主题闪屏割裂
 *
 * @param {string} themeName 当前主题名（支持多主题逗号列表）
 * @param {string} layoutName 当前布局名
 */
export const getLayoutLoading = (themeName, layoutName) => {
  const resolvedTheme = String(themeName || BLOG.THEME || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
  const isIndex = layoutName === 'LayoutIndex'

  if (resolvedTheme === 'tangly') {
    return isIndex ? TanglyIndexLoading : TanglyPageLoading
  }
  if (resolvedTheme === 'editorial') {
    return isIndex ? EditorialIndexLoading : EditorialPageLoading
  }
  if (resolvedTheme === 'magzine') {
    return isIndex ? MagzineIndexLoading : MagzinePageLoading
  }
  return DefaultLayoutLoading
}

const normalizeThemeName = themeValue => {
  if (!themeValue || typeof themeValue !== 'string') return BLOG.THEME
  const firstTheme = themeValue.split(',')[0].trim()
  if (!firstTheme) return BLOG.THEME
  return THEMES.includes(firstTheme) ? firstTheme : BLOG.THEME
}

const getFallbackThemeName = themeName => {
  const preferred = normalizeThemeName(BLOG.THEME)
  if (preferred && preferred !== themeName) return preferred
  if (THEMES.includes('example') && themeName !== 'example') return 'example'
  return THEMES.find(item => item !== themeName) || null
}

const getThemeExport = (mod, exportName) => {
  if (mod?.[exportName]) return mod[exportName]
  if (mod?.default?.[exportName]) return mod.default[exportName]
  if (exportName === 'LayoutBase' && typeof mod?.default === 'function') {
    return mod.default
  }
  return null
}

const scheduleFixThemeDOM = (delay = 120) => {
  if (!isBrowser) return
  if (domFixTimer) {
    clearTimeout(domFixTimer)
  }
  domFixTimer = setTimeout(() => {
    fixThemeDOM()
    domFixTimer = null
  }, delay)
}

async function importThemeConfig(themeFolderName) {
  try {
    const mod = await import(`@/themes/${themeFolderName}`)
    return getThemeExport(mod, 'THEME_CONFIG')
  } catch (err) {
    console.error(`Failed to load theme config "${themeFolderName}":`, err)
    return null
  }
}

async function importThemeLayout(themeFolderName, layoutName) {
  try {
    const mod = await import(`@/themes/${themeFolderName}`)
    return (
      getThemeExport(mod, layoutName) ||
      getThemeExport(mod, 'LayoutSlug') ||
      null
    )
  } catch (err) {
    console.error(`Failed to load theme "${themeFolderName}":`, err)
    return null
  }
}

async function resolveThemeLayout(themeName, layoutName, emptyLayout) {
  let Layout = await importThemeLayout(themeName, layoutName)
  if (Layout) return Layout

  const fallback = getFallbackThemeName(themeName)
  if (fallback) {
    Layout = await importThemeLayout(fallback, layoutName)
    if (Layout) {
      console.warn(
        `[theme] "${themeName}" missing "${layoutName}", using fallback "${fallback}".`
      )
      return Layout
    }
  }

  console.warn(`[theme] "${themeName}" missing "${layoutName}", using empty layout.`)
  return emptyLayout
}

/**
 * 获取主题配置（始终动态加载，与运行时 BLOG.THEME / URL ?theme 一致；不依赖编译期别名）。
 * @param {string} themeQuery - 主题查询参数（支持多个主题用逗号分隔）
 * @returns {Promise<object|null>} 主题配置对象
 */
export const getThemeConfig = async themeQuery => {
  const themeName = normalizeThemeName(themeQuery)
  let cfg = await importThemeConfig(themeName)
  if (cfg) {
    return cfg
  }
  const fallback = normalizeThemeName(BLOG.THEME)
  if (fallback !== themeName) {
    cfg = await importThemeConfig(fallback)
    if (cfg) {
      console.warn(
        `[theme] "${themeName}" config unavailable, using fallback "${fallback}".`
      )
      return cfg
    }
  }
  console.warn('[theme] No theme configuration could be loaded, using empty config.')
  return {}
}

/**
 * 获取当前主题（query 主题优先，且做合法性校验）
 */
const getCurrentTheme = (router, fallbackTheme) => {
  const queryTheme = getQueryParam(router?.asPath, 'theme')
  if (queryTheme) {
    return normalizeThemeName(queryTheme)
  }
  return normalizeThemeName(fallbackTheme || BLOG.THEME)
}

/**
 * 加载全局布局
 * @param {*} theme
 * @returns
 */
export const getBaseLayoutByTheme = theme => {
  const normalizedTheme = normalizeThemeName(theme)
  if (baseLayoutCache.has(normalizedTheme)) {
    return baseLayoutCache.get(normalizedTheme)
  }
  const DynamicBaseLayout = dynamic(
    () =>
      resolveThemeLayout(normalizedTheme, 'LayoutBase', EmptyBaseLayout),
    { ssr: true }
  )
  baseLayoutCache.set(normalizedTheme, DynamicBaseLayout)
  return DynamicBaseLayout
}

/**
 * 动态获取布局
 * @param {*} props
 */
export const DynamicLayout = props => {
  const { theme, layoutName } = props
  const SelectedLayout = useLayoutByTheme({ layoutName, theme })
  return <SelectedLayout {...props} />
}

/**
 * 加载主题文件
 * @param {*} layoutName
 * @param {*} theme
 * @returns
 */
export const useLayoutByTheme = ({ layoutName, theme }) => {
  const router = useRouter()
  const themeQuery = getCurrentTheme(router, theme)
  const cacheKey = `${themeQuery}:${layoutName}`

  if (layoutByThemeCache.has(cacheKey)) {
    scheduleFixThemeDOM(themeQuery === BLOG.THEME ? 80 : 240)
    return layoutByThemeCache.get(cacheKey)
  }

  const loadLayout = () =>
    resolveThemeLayout(themeQuery, layoutName, EmptyPageLayout)
  const DynamicLayoutComponent = dynamic(loadLayout, {
    ssr: true,
    loading: getLayoutLoading(themeQuery, layoutName)
  })
  layoutByThemeCache.set(cacheKey, DynamicLayoutComponent)
  scheduleFixThemeDOM(themeQuery === BLOG.THEME ? 80 : 240)
  return DynamicLayoutComponent
}

/**
 * 根据路径 获取对应的layout名称
 * @param {*} path
 * @returns
 */
const getLayoutNameByPath = path => {
  const layoutName = LAYOUT_MAPPINGS[path] || 'LayoutSlug'
  //   console.log('path-layout',path,layoutName)
  return layoutName
}

/**
 * 切换主题时的特殊处理
 * 删除多余的元素
 */
const fixThemeDOM = () => {
  if (isBrowser) {
    const elements = document.querySelectorAll('[id^="theme-"]')
    if (elements?.length > 1) {
      for (let i = 0; i < elements.length - 1; i++) {
        if (
          elements[i] &&
          elements[i].parentNode &&
          elements[i].parentNode.contains(elements[i])
        ) {
          elements[i].parentNode.removeChild(elements[i])
        }
      }
      elements[0]?.scrollIntoView()
    }
  }
}

/**
 * 初始化主题 , 优先级 query > cookies > systemPrefer
 * @param isDarkMode
 * @param updateDarkMode 更改主题ChangeState函数
 * @description 读取cookie中存的用户主题
 */
export const initDarkMode = (updateDarkMode, defaultDarkMode) => {
  // 查看用户设备浏览器是否深色模型
  let newDarkMode = isPreferDark()

  // 查看localStorage中用户记录的是否深色模式
  const userDarkMode = loadDarkModeFromLocalStorage()
  if (userDarkMode) {
    newDarkMode = userDarkMode === 'dark' || userDarkMode === 'true'
    saveDarkModeToLocalStorage(newDarkMode) // 用户手动的才保存
  }

  // 如果站点强制设置默认深色，则优先级改过用
  if (defaultDarkMode === 'true') {
    newDarkMode = true
  }

  // url查询条件中是否深色模式
  const queryMode = getQueryVariable('mode')
  if (queryMode) {
    newDarkMode = queryMode === 'dark'
  }

  updateDarkMode(newDarkMode)
  const htmlElement = document.getElementsByTagName('html')[0]
  if (htmlElement) {
    const mode = newDarkMode ? 'dark' : 'light'
    htmlElement.classList?.remove(newDarkMode ? 'light' : 'dark')
    htmlElement.classList?.add(mode)
    htmlElement.style.colorScheme = mode
  }
  return newDarkMode
}

/**
 * 是否优先深色模式， 根据系统深色模式以及当前时间判断
 * @returns {*}
 */
export function isPreferDark() {
  if (BLOG.APPEARANCE === 'dark') {
    return true
  }
  if (BLOG.APPEARANCE === 'auto') {
    // 系统深色模式或时间是夜间时，强行置为夜间模式
    const date = new Date()
    const prefersDarkMode = window.matchMedia(
      '(prefers-color-scheme: dark)'
    ).matches
    return (
      prefersDarkMode ||
      (BLOG.APPEARANCE_DARK_TIME &&
        (date.getHours() >= BLOG.APPEARANCE_DARK_TIME[0] ||
          date.getHours() < BLOG.APPEARANCE_DARK_TIME[1]))
    )
  }
  return false
}

/**
 * 读取深色模式
 * @returns {*}
 */
export const loadDarkModeFromLocalStorage = () => {
  return localStorage.getItem('darkMode')
}

/**
 * 保存深色模式
 * @param newTheme
 */
export const saveDarkModeToLocalStorage = newTheme => {
  localStorage.setItem('darkMode', newTheme)
}
