import BLOG, { LAYOUT_MAPPINGS } from '@/blog.config'
import getConfig from 'next/config'
import { useRouter } from 'next/router'
import { getQueryParam, getQueryVariable, isBrowser } from '../lib/utils'
import { getLayoutLoading } from './themeLoading'
import {
  EmptyBaseLayout,
  EmptyPageLayout,
  REGISTERED_THEMES,
  THEME_BASE_LOADERS,
  THEME_CONFIG_LOADERS,
  THEME_INDEX_LOADERS,
  THEME_PAGE_LOADERS,
  getResolvedThemeConfigSync,
  setResolvedThemeConfig
} from './themeRegistry'

export { getLayoutLoading, REGISTERED_THEMES }

const runtimeThemes = getConfig()?.publicRuntimeConfig?.THEMES
export const THEMES =
  Array.isArray(runtimeThemes) && runtimeThemes.length > 0
    ? runtimeThemes
    : REGISTERED_THEMES

let domFixTimer = null

const resolveValidThemeName = themeValue => {
  if (!themeValue || typeof themeValue !== 'string') return null
  const firstTheme = themeValue.split(',')[0].trim().toLowerCase()
  if (!firstTheme) return null
  if (THEMES.includes(firstTheme) && THEME_BASE_LOADERS[firstTheme]) {
    return firstTheme
  }
  return null
}

const normalizeThemeName = themeValue => {
  const defaultTheme = String(BLOG.THEME || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
  const safeDefault = THEME_BASE_LOADERS[defaultTheme]
    ? defaultTheme
    : THEME_BASE_LOADERS.example
      ? 'example'
      : REGISTERED_THEMES[0]

  return resolveValidThemeName(themeValue) || safeDefault
}

/**
 * 统一判定当前环境是否允许通过 URL ?theme= 覆盖站点主题。
 * 商业矩阵模式（NEXT_PUBLIC_SITE_MODE 非空）或 THEME_SWITCH 未开启时一律拒绝。
 */
export const isThemeQueryAllowed = notionConfig => {
  const envVal = process.env.NEXT_PUBLIC_THEME_SWITCH
  const themeSwitchCfg =
    envVal !== undefined && envVal !== null && envVal !== ''
      ? envVal
      : (notionConfig?.THEME_SWITCH ?? BLOG.THEME_SWITCH ?? false)
  return (
    (themeSwitchCfg === true || themeSwitchCfg === 'true') &&
    !process.env.NEXT_PUBLIC_SITE_MODE
  )
}

/**
 * 统一解析最终生效主题：
 * 允许时合法 URL ?theme= > NOTION_CONFIG.THEME > fallbackTheme > BLOG.THEME
 */
export const resolveActiveTheme = ({
  asPath,
  notionConfig,
  fallbackTheme
} = {}) => {
  if (isThemeQueryAllowed(notionConfig)) {
    const queryTheme = resolveValidThemeName(getQueryParam(asPath, 'theme'))
    if (queryTheme) {
      return queryTheme
    }
  }
  return normalizeThemeName(notionConfig?.THEME || fallbackTheme || BLOG.THEME)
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

/**
 * 同步读取已被当前主题 chunk 预加载缓存的 THEME_CONFIG
 */
export const getThemeConfigSync = themeQuery => {
  const themeName = normalizeThemeName(themeQuery)
  return getResolvedThemeConfigSync(themeName)
}

/**
 * 获取主题配置（优先读同步缓存，未命中则通过静态注册表按需异步加载）
 * @param {string} themeQuery - 主题查询参数（支持多个主题用逗号分隔）
 * @returns {Promise<object>} 主题配置对象
 */
export const getThemeConfig = async themeQuery => {
  const themeName = normalizeThemeName(themeQuery)
  const cached = getResolvedThemeConfigSync(themeName)
  if (cached) {
    return cached
  }

  const loadConfig = async name => {
    const loader = THEME_CONFIG_LOADERS[name]
    if (!loader) return null
    try {
      const mod = await loader()
      const cfg = mod?.default || mod || null
      if (cfg && typeof cfg === 'object') {
        setResolvedThemeConfig(name, cfg)
        return cfg
      }
      return null
    } catch (err) {
      console.error(`Failed to load theme config "${name}":`, err)
      return null
    }
  }

  let cfg = await loadConfig(themeName)
  if (cfg) {
    return cfg
  }

  const fallback = normalizeThemeName(BLOG.THEME)
  if (fallback !== themeName) {
    cfg = getResolvedThemeConfigSync(fallback) || (await loadConfig(fallback))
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
 * 获取全局基础布局（从模块顶层静态注册表直接返回，确保 SSR preloadAll() 生效）
 * @param {string} theme
 */
export const getBaseLayoutByTheme = theme => {
  const normalizedTheme = normalizeThemeName(theme)
  return THEME_BASE_LOADERS[normalizedTheme] || EmptyBaseLayout
}

/**
 * 动态获取布局（保持 SSR 真直出与客户端按需分包）
 * @param {*} props
 */
export const DynamicLayout = props => {
  const { theme, layoutName, NOTION_CONFIG } = props
  const SelectedLayout = useLayoutByTheme({
    layoutName,
    theme,
    notionConfig: NOTION_CONFIG
  })
  return <SelectedLayout {...props} __layoutName={layoutName} />
}

/**
 * 按当前激活主题从静态注册表返回对应的 Loadable 页面组件
 */
export const useLayoutByTheme = ({ layoutName, theme, notionConfig }) => {
  const router = useRouter()
  const resolvedTheme = resolveActiveTheme({
    asPath: router?.asPath,
    notionConfig,
    fallbackTheme: theme
  })

  scheduleFixThemeDOM(resolvedTheme === normalizeThemeName(BLOG.THEME) ? 80 : 240)

  if (layoutName === 'LayoutIndex' && THEME_INDEX_LOADERS[resolvedTheme]) {
    return THEME_INDEX_LOADERS[resolvedTheme]
  }
  return THEME_PAGE_LOADERS[resolvedTheme] || EmptyPageLayout
}

/**
 * 根据路径 获取对应的layout名称
 * @param {*} path
 * @returns
 */
const getLayoutNameByPath = path => {
  const layoutName = LAYOUT_MAPPINGS[path] || 'LayoutSlug'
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
