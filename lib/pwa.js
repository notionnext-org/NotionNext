import BLOG from '@/blog.config'
import { getThemeColorDefault } from '@/conf/themeColorPalette'

const DEFAULT_ICON = '/favicon.png'
const DEFAULT_ICON_192 = '/icon-192.png'
const DEFAULT_ICON_512 = '/icon-512.png'
const DEFAULT_ICON_192_MASKABLE = '/icon-192-maskable.png'
const DEFAULT_ICON_512_MASKABLE = '/icon-512-maskable.png'

const clampByte = value => Math.max(0, Math.min(255, Math.round(value)))

const byteToHex = value => clampByte(value).toString(16).padStart(2, '0')

const parseAlpha = raw => {
  if (raw == null || raw === '') return 1
  const text = String(raw).trim()
  if (text.endsWith('%')) {
    const pct = Number.parseFloat(text.slice(0, -1))
    return Number.isFinite(pct) ? pct / 100 : NaN
  }
  return Number.parseFloat(text)
}

const parseRgbChannel = raw => {
  if (raw == null) return NaN
  const text = String(raw).trim()
  if (text.endsWith('%')) {
    const pct = Number.parseFloat(text.slice(0, -1))
    return Number.isFinite(pct) ? (pct / 100) * 255 : NaN
  }
  return Number.parseFloat(text)
}

/**
 * 将不透明的颜色值（#rgb/#rrggbb/#rrggbbaa/rgb()/rgba()）归一化为小写 #rrggbb；
 * 透明色或非法值返回 null。
 */
export const normalizeOpaqueHexColor = value => {
  if (typeof value !== 'string') return null
  const raw = value.trim().toLowerCase()
  if (!raw || raw === 'transparent' || raw === 'none' || raw === 'inherit') {
    return null
  }

  if (raw.startsWith('#')) {
    const hex = raw.slice(1)
    if (/^[0-9a-f]{3}$/.test(hex)) {
      return `#${hex
        .split('')
        .map(ch => ch + ch)
        .join('')}`
    }
    if (/^[0-9a-f]{4}$/.test(hex)) {
      const alpha = Number.parseInt(hex[3] + hex[3], 16)
      if (alpha < 245) return null
      return `#${hex
        .slice(0, 3)
        .split('')
        .map(ch => ch + ch)
        .join('')}`
    }
    if (/^[0-9a-f]{6}$/.test(hex)) {
      return `#${hex}`
    }
    if (/^[0-9a-f]{8}$/.test(hex)) {
      const alpha = Number.parseInt(hex.slice(6, 8), 16)
      if (alpha < 245) return null
      return `#${hex.slice(0, 6)}`
    }
    return null
  }

  const fnMatch = raw.match(/^rgba?\(([^)]+)\)$/)
  if (!fnMatch) return null

  const inner = fnMatch[1].trim()
  let rStr
  let gStr
  let bStr
  let alphaStr

  if (inner.includes(',')) {
    const parts = inner.split(',').map(part => part.trim())
    if (parts.length !== 3 && parts.length !== 4) return null
    ;[rStr, gStr, bStr, alphaStr] = parts
  } else {
    const [rgbPart, slashAlpha] = inner.split('/').map(part => part.trim())
    const channels = rgbPart.split(/\s+/).filter(Boolean)
    if (channels.length !== 3) return null
    ;[rStr, gStr, bStr] = channels
    alphaStr = slashAlpha
  }

  const r = parseRgbChannel(rStr)
  const g = parseRgbChannel(gStr)
  const b = parseRgbChannel(bStr)
  const alpha = parseAlpha(alphaStr)
  if (![r, g, b, alpha].every(Number.isFinite)) return null
  if (alpha < 0.96) return null

  return `#${byteToHex(r)}${byteToHex(g)}${byteToHex(b)}`
}

/**
 * 基于 sRGB 相对亮度判断归一化后的十六进制颜色是否为深色（< 0.45）。
 */
export const isDarkHexColor = hex => {
  const normalized = normalizeOpaqueHexColor(hex)
  if (!normalized) return false
  const r = Number.parseInt(normalized.slice(1, 3), 16)
  const g = Number.parseInt(normalized.slice(3, 5), 16)
  const b = Number.parseInt(normalized.slice(5, 7), 16)
  const linear = [r, g, b].map(channel => {
    const s = channel / 255
    return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  })
  const luminance = 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
  return luminance < 0.45
}

export const resolvePwaThemeColors = ({
  themeId,
  notionConfig,
  themeConfig,
  fallbackLight,
  fallbackDark
} = {}) => {
  const safeNotion = notionConfig || {}
  const safeThemeConfig = themeConfig || {}
  const normalizedThemeId = String(themeId || safeNotion.THEME || BLOG.THEME || '')
    .split(',')[0]
    .trim()
    .toLowerCase()
  const prefix = normalizedThemeId ? normalizedThemeId.toUpperCase() : ''

  const readValue = key => {
    if (!key) return undefined
    if (safeNotion[key] != null && String(safeNotion[key]).trim() !== '') {
      return safeNotion[key]
    }
    if (safeThemeConfig[key] != null && String(safeThemeConfig[key]).trim() !== '') {
      return safeThemeConfig[key]
    }
    if (BLOG?.[key] != null && String(BLOG[key]).trim() !== '') {
      return BLOG[key]
    }
    return undefined
  }

  const pickFirstOpaque = candidates => {
    for (const candidate of candidates) {
      const hex = normalizeOpaqueHexColor(candidate)
      if (hex) return hex
    }
    return null
  }

  const explicitLight = normalizeOpaqueHexColor(readValue('PWA_THEME_COLOR'))
  const explicitDark = normalizeOpaqueHexColor(readValue('PWA_THEME_COLOR_DARK'))

  const paletteLight = normalizedThemeId
    ? normalizeOpaqueHexColor(getThemeColorDefault(normalizedThemeId, 'BG'))
    : null
  const paletteDark = normalizedThemeId
    ? normalizeOpaqueHexColor(getThemeColorDefault(normalizedThemeId, 'BG_DARK'))
    : null

  const themeLight = prefix
    ? pickFirstOpaque([
        readValue(`${prefix}_COLOR_BG`),
        readValue(`${prefix}_COLOR_BG_BASE`),
        paletteLight && paletteLight !== '#ffffff' ? paletteLight : null
      ])
    : paletteLight && paletteLight !== '#ffffff'
      ? paletteLight
      : null

  const themeDarkExplicit = prefix
    ? pickFirstOpaque([
        readValue(`${prefix}_COLOR_BG_DARK`),
        readValue(`${prefix}_COLOR_BG_BASE_DARK`),
        readValue(`${prefix}_COLOR_DARK`)
      ])
    : null

  const normalizedFallbackLight = normalizeOpaqueHexColor(fallbackLight)
  const normalizedFallbackDark = normalizeOpaqueHexColor(fallbackDark)
  const safeFallbackDark =
    normalizedFallbackDark && isDarkHexColor(normalizedFallbackDark)
      ? normalizedFallbackDark
      : null

  const light =
    explicitLight || themeLight || normalizedFallbackLight || paletteLight || '#ffffff'
  const dark =
    explicitDark ||
    themeDarkExplicit ||
    (paletteDark && paletteDark !== '#000000' ? paletteDark : null) ||
    safeFallbackDark ||
    paletteDark ||
    '#000000'

  return {
    light,
    dark,
    explicitLight,
    explicitDark
  }
}

export const sampleThemeDomColors = ({ isDarkMode } = {}) => {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { themeColor: null, backgroundColor: null }
  }

  const roots = document.querySelectorAll('[id^="theme-"]')
  const themeRoot = roots.length > 0 ? roots[roots.length - 1] : null
  if (!themeRoot) {
    return { themeColor: null, backgroundColor: null }
  }

  const isAcceptable = hex => Boolean(hex) && (!isDarkMode || isDarkHexColor(hex))

  const rootBg = normalizeOpaqueHexColor(
    window.getComputedStyle(themeRoot).backgroundColor
  )
  const validRootBg = isAcceptable(rootBg) ? rootBg : null

  let validHeaderBg = null
  const headerCandidates = themeRoot.querySelectorAll(
    'header, [class*="header"], nav'
  )
  for (const el of headerCandidates) {
    if (!el || typeof el.getBoundingClientRect !== 'function') continue
    const rect = el.getBoundingClientRect()
    if (rect.top <= 12 && rect.height >= 32) {
      const headerBg = normalizeOpaqueHexColor(
        window.getComputedStyle(el).backgroundColor
      )
      if (isAcceptable(headerBg)) {
        validHeaderBg = headerBg
        break
      }
    }
  }

  return {
    themeColor: validHeaderBg || validRootBg || null,
    backgroundColor: validRootBg || null
  }
}

const upsertSingleHeadMeta = (name, content, { removeMedia = false } = {}) => {
  if (!document.head) return
  const existing = Array.from(
    document.head.querySelectorAll(`meta[name="${name}"]`)
  )
  const primary =
    existing.find(el => el.hasAttribute('data-next-head')) ||
    existing[0] ||
    document.createElement('meta')
  if (!primary.parentNode) {
    primary.setAttribute('name', name)
    document.head.appendChild(primary)
  }
  for (const el of existing) {
    if (el !== primary) {
      el.parentNode?.removeChild(el)
    }
  }
  if (removeMedia && primary.hasAttribute('media')) {
    primary.removeAttribute('media')
  }
  if (primary.getAttribute('content') !== content) {
    primary.setAttribute('content', content)
  }
}

export const syncDocumentThemeChrome = ({
  isDarkMode,
  themeId,
  notionConfig,
  themeConfig,
  fallbackLight,
  fallbackDark,
  preferDomSample = true
} = {}) => {
  if (typeof document === 'undefined') {
    return null
  }

  const dark = Boolean(isDarkMode)
  const resolved = resolvePwaThemeColors({
    themeId,
    notionConfig,
    themeConfig,
    fallbackLight,
    fallbackDark
  })
  const dom = preferDomSample
    ? sampleThemeDomColors({ isDarkMode: dark })
    : { themeColor: null, backgroundColor: null }

  const finalBg = dark
    ? resolved.explicitDark
      ? resolved.dark
      : dom.backgroundColor || resolved.dark
    : resolved.explicitLight
      ? resolved.light
      : dom.backgroundColor || resolved.light

  const finalThemeColor = dark
    ? resolved.explicitDark || dom.themeColor || finalBg
    : resolved.explicitLight || dom.themeColor || finalBg

  const mode = dark ? 'dark' : 'light'
  const root = document.documentElement
  if (root) {
    if (root.style.colorScheme !== mode) {
      root.style.colorScheme = mode
    }
    if (normalizeOpaqueHexColor(root.style.backgroundColor) !== finalBg) {
      root.style.backgroundColor = finalBg
    }
  }
  if (document.body) {
    if (normalizeOpaqueHexColor(document.body.style.backgroundColor) !== finalBg) {
      document.body.style.backgroundColor = finalBg
    }
  }

  upsertSingleHeadMeta('theme-color', finalThemeColor, { removeMedia: true })
  upsertSingleHeadMeta('color-scheme', mode)
  upsertSingleHeadMeta(
    'apple-mobile-web-app-status-bar-style',
    dark ? 'black' : 'default'
  )

  return {
    mode,
    themeColor: finalThemeColor,
    backgroundColor: finalBg
  }
}

export const getPwaConfig = ({ siteInfo, notionConfig } = {}) => {
  // Guard against null (default params only catch undefined, not null)
  siteInfo = siteInfo || {}
  notionConfig = notionConfig || {}

  const title =
    notionConfig.PWA_NAME || siteInfo.title || notionConfig.TITLE || 'NotionNext'
  const description =
    notionConfig.PWA_DESCRIPTION ||
    siteInfo.description ||
    notionConfig.DESCRIPTION ||
    title
  const icon = notionConfig.PWA_ICON || siteInfo.icon || DEFAULT_ICON
  // Manifest icons: use built-in properly-sized icons as default.
  // Override priority: Notion config → blog.config.js (env vars) → built-in default.
  // PWA_ICON and siteInfo.icon are NOT used for manifest icons because
  // they are typically favatars/avatars without guaranteed 192/512 dimensions.
  const icon192 =
    notionConfig.PWA_ICON_192 || BLOG.PWA_ICON_192 || DEFAULT_ICON_192
  const icon512 =
    notionConfig.PWA_ICON_512 || BLOG.PWA_ICON_512 || DEFAULT_ICON_512
  const icon192Maskable =
    notionConfig.PWA_ICON_192_MASKABLE ||
    BLOG.PWA_ICON_192_MASKABLE ||
    DEFAULT_ICON_192_MASKABLE
  const icon512Maskable =
    notionConfig.PWA_ICON_512_MASKABLE ||
    BLOG.PWA_ICON_512_MASKABLE ||
    DEFAULT_ICON_512_MASKABLE

  const explicitBackgroundColor = String(
    notionConfig.PWA_BACKGROUND_COLOR || BLOG.PWA_BACKGROUND_COLOR || ''
  ).trim()
  const explicitThemeColor = String(
    notionConfig.PWA_THEME_COLOR || BLOG.PWA_THEME_COLOR || ''
  ).trim()
  const explicitBackgroundColorDark = String(
    notionConfig.PWA_BACKGROUND_COLOR_DARK || BLOG.PWA_BACKGROUND_COLOR_DARK || ''
  ).trim()
  const explicitThemeColorDark = String(
    notionConfig.PWA_THEME_COLOR_DARK || BLOG.PWA_THEME_COLOR_DARK || ''
  ).trim()

  const backgroundColor = explicitBackgroundColor || '#ffffff'
  const themeColor = explicitThemeColor || backgroundColor
  const themeColorDark = explicitThemeColorDark || '#000000'
  const backgroundColorDark =
    explicitBackgroundColorDark || explicitThemeColorDark || '#000000'

  return {
    name: title,
    shortName: notionConfig.PWA_SHORT_NAME || title,
    description,
    icon,
    icon192,
    icon512,
    icon192Maskable,
    icon512Maskable,
    backgroundColor,
    themeColor,
    backgroundColorDark,
    themeColorDark,
    explicitBackgroundColor,
    explicitThemeColor,
    startUrl: '/',
    scope: '/',
    display: 'standalone'
  }
}

export const buildPwaManifest = ({ siteInfo, notionConfig } = {}) => {
  // Guard against null (default params only catch undefined, not null)
  siteInfo = siteInfo || {}
  notionConfig = notionConfig || {}

  const pwa = getPwaConfig({ siteInfo, notionConfig })
  const appearance = String(
    notionConfig.APPEARANCE || BLOG.APPEARANCE || ''
  )
    .trim()
    .toLowerCase()
  const useDarkManifestDefaults = appearance === 'dark'

  const manifestBackgroundColor =
    useDarkManifestDefaults && !pwa.explicitBackgroundColor
      ? pwa.backgroundColorDark
      : pwa.backgroundColor
  const manifestThemeColor =
    useDarkManifestDefaults && !pwa.explicitThemeColor
      ? pwa.themeColorDark
      : pwa.themeColor

  return {
    name: pwa.name,
    short_name: pwa.shortName,
    description: pwa.description,
    start_url: pwa.startUrl,
    scope: pwa.scope,
    display: pwa.display,
    background_color: manifestBackgroundColor,
    theme_color: manifestThemeColor,
    icons: [
      {
        src: pwa.icon192,
        sizes: '192x192',
        type: getIconMimeType(pwa.icon192),
        purpose: 'any'
      },
      {
        src: pwa.icon512,
        sizes: '512x512',
        type: getIconMimeType(pwa.icon512),
        purpose: 'any'
      },
      {
        src: pwa.icon192Maskable,
        sizes: '192x192',
        type: getIconMimeType(pwa.icon192Maskable),
        purpose: 'maskable'
      },
      {
        src: pwa.icon512Maskable,
        sizes: '512x512',
        type: getIconMimeType(pwa.icon512Maskable),
        purpose: 'maskable'
      }
    ]
  }
}

const getIconMimeType = icon => {
  if (typeof icon !== 'string') return 'image/png'
  const normalized = icon.split('?')[0].toLowerCase()
  if (normalized.endsWith('.svg')) return 'image/svg+xml'
  if (normalized.endsWith('.ico')) return 'image/x-icon'
  if (normalized.endsWith('.webp')) return 'image/webp'
  return 'image/png'
}
