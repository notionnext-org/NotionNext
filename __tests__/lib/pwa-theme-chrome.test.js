import {
  isDarkHexColor,
  normalizeOpaqueHexColor,
  resolvePwaThemeColors,
  sampleThemeDomColors,
  syncDocumentThemeChrome
} from '@/lib/pwa'

describe('PWA theme chrome helpers', () => {
  afterEach(() => {
    document.head.innerHTML = ''
    document.body.innerHTML = ''
    document.body.removeAttribute('style')
    document.documentElement.removeAttribute('style')
    document.documentElement.className = ''
    document.documentElement.removeAttribute('data-theme')
  })

  describe('normalizeOpaqueHexColor', () => {
    it('normalizes opaque hex and rgb colors to lowercase #rrggbb', () => {
      expect(normalizeOpaqueHexColor('#000')).toBe('#000000')
      expect(normalizeOpaqueHexColor('#0D1117')).toBe('#0d1117')
      expect(normalizeOpaqueHexColor('#0d1117ff')).toBe('#0d1117')
      expect(normalizeOpaqueHexColor('rgb(13, 17, 23)')).toBe('#0d1117')
      expect(normalizeOpaqueHexColor('rgba(13, 17, 23, 1)')).toBe('#0d1117')
      expect(normalizeOpaqueHexColor('rgb(13 17 23 / 1)')).toBe('#0d1117')
      expect(normalizeOpaqueHexColor('rgb(13 17 23 / 98%)')).toBe('#0d1117')
    })

    it('rejects transparent, translucent and invalid colors', () => {
      expect(normalizeOpaqueHexColor('transparent')).toBeNull()
      expect(normalizeOpaqueHexColor('#0d111780')).toBeNull()
      expect(normalizeOpaqueHexColor('#0000')).toBeNull()
      expect(normalizeOpaqueHexColor('rgba(13, 17, 23, 0.8)')).toBeNull()
      expect(normalizeOpaqueHexColor('rgb(13 17 23 / 0.5)')).toBeNull()
      expect(normalizeOpaqueHexColor('not-a-color')).toBeNull()
      expect(normalizeOpaqueHexColor(null)).toBeNull()
    })
  })

  describe('isDarkHexColor', () => {
    it('distinguishes dark and light normalized colors', () => {
      expect(isDarkHexColor('#000000')).toBe(true)
      expect(isDarkHexColor('#0d1117')).toBe(true)
      expect(isDarkHexColor('#18171d')).toBe(true)
      expect(isDarkHexColor('#ffffff')).toBe(false)
      expect(isDarkHexColor('#f8fafc')).toBe(false)
      expect(isDarkHexColor('invalid')).toBe(false)
    })
  })

  describe('resolvePwaThemeColors', () => {
    it('resolves built-in theme light and dark palette colors automatically', () => {
      expect(resolvePwaThemeColors({ themeId: 'editorial' })).toMatchObject({
        light: '#f7f6f3',
        dark: '#07070a'
      })
      expect(resolvePwaThemeColors({ themeId: 'opc' })).toMatchObject({
        light: '#f8fafc',
        dark: '#020617'
      })
      expect(resolvePwaThemeColors({ themeId: 'heo' })).toMatchObject({
        light: '#f7f9fe',
        dark: '#18171d'
      })
      expect(resolvePwaThemeColors({ themeId: 'thoughtlite' })).toMatchObject({
        light: '#faf9f7',
        dark: '#0c0c0d'
      })
      expect(resolvePwaThemeColors({ themeId: 'claude' })).toMatchObject({
        light: '#ffffff',
        dark: '#000000'
      })
    })

    it('prefers explicit PWA_THEME_COLOR and PWA_THEME_COLOR_DARK overrides', () => {
      expect(
        resolvePwaThemeColors({
          themeId: 'heo',
          notionConfig: {
            PWA_THEME_COLOR: '#fefefe',
            PWA_THEME_COLOR_DARK: '#101216'
          }
        })
      ).toMatchObject({
        light: '#fefefe',
        dark: '#101216',
        explicitLight: '#fefefe',
        explicitDark: '#101216'
      })
    })

    it('ignores light BACKGROUND_DARK misconfigurations and falls back safely for unknown themes', () => {
      expect(
        resolvePwaThemeColors({
          themeId: 'ode',
          fallbackLight: '#faf9f7',
          fallbackDark: '#ffffff'
        })
      ).toMatchObject({
        light: '#faf9f7',
        dark: '#000000'
      })

      expect(
        resolvePwaThemeColors({
          themeId: 'ode',
          fallbackDark: '#0d0f11'
        })
      ).toMatchObject({
        light: '#ffffff',
        dark: '#0d0f11'
      })
    })
  })

  describe('syncDocumentThemeChrome', () => {
    it('syncs theme-color, color-scheme, apple status bar and root backgrounds on mode toggle', () => {
      const darkMeta = document.createElement('meta')
      darkMeta.setAttribute('name', 'theme-color')
      darkMeta.setAttribute('media', '(prefers-color-scheme: dark)')
      darkMeta.setAttribute('content', '#ffffff')
      document.head.appendChild(darkMeta)

      const extraMeta = document.createElement('meta')
      extraMeta.setAttribute('name', 'theme-color')
      extraMeta.setAttribute('content', '#eeeeee')
      document.head.appendChild(extraMeta)

      const darkRes = syncDocumentThemeChrome({
        isDarkMode: true,
        themeId: 'heo',
        preferDomSample: false
      })
      expect(darkRes).toEqual({
        mode: 'dark',
        themeColor: '#18171d',
        backgroundColor: '#18171d'
      })
      expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)
      const themeMeta = document.head.querySelector('meta[name="theme-color"]')
      expect(themeMeta).toHaveAttribute('content', '#18171d')
      expect(themeMeta).not.toHaveAttribute('media')
      expect(document.head.querySelector('meta[name="color-scheme"]')).toHaveAttribute(
        'content',
        'dark'
      )
      expect(
        document.head.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
      ).toHaveAttribute('content', 'black')
      expect(document.documentElement.style.colorScheme).toBe('dark')
      expect(normalizeOpaqueHexColor(document.documentElement.style.backgroundColor)).toBe('#18171d')
      expect(normalizeOpaqueHexColor(document.body.style.backgroundColor)).toBe('#18171d')

      const lightRes = syncDocumentThemeChrome({
        isDarkMode: false,
        themeId: 'heo',
        preferDomSample: false
      })
      expect(lightRes).toEqual({
        mode: 'light',
        themeColor: '#f7f9fe',
        backgroundColor: '#f7f9fe'
      })
      expect(themeMeta).toHaveAttribute('content', '#f7f9fe')
      expect(document.head.querySelector('meta[name="color-scheme"]')).toHaveAttribute(
        'content',
        'light'
      )
      expect(
        document.head.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
      ).toHaveAttribute('content', 'default')
      expect(document.documentElement.style.colorScheme).toBe('light')
      expect(normalizeOpaqueHexColor(document.body.style.backgroundColor)).toBe('#f7f9fe')
    })

    it('samples custom theme DOM background while skipping translucent headers and stale white backgrounds', () => {
      const root = document.createElement('div')
      root.id = 'theme-ode'
      root.style.backgroundColor = 'rgb(13, 15, 17)'
      const header = document.createElement('header')
      header.style.backgroundColor = 'rgba(13, 15, 17, 0.82)'
      header.getBoundingClientRect = () => ({ top: 0, height: 56, left: 0, right: 390, bottom: 56, width: 390 })
      root.appendChild(header)
      document.body.appendChild(root)

      expect(sampleThemeDomColors({ isDarkMode: true })).toEqual({
        themeColor: '#0d0f11',
        backgroundColor: '#0d0f11'
      })

      const synced = syncDocumentThemeChrome({
        isDarkMode: true,
        themeId: 'ode'
      })
      expect(synced).toEqual({
        mode: 'dark',
        themeColor: '#0d0f11',
        backgroundColor: '#0d0f11'
      })

      // Opaque header overrides root background
      header.style.backgroundColor = 'rgb(18, 22, 28)'
      expect(sampleThemeDomColors({ isDarkMode: true })).toEqual({
        themeColor: '#12161c',
        backgroundColor: '#0d0f11'
      })

      // Stale light DOM background is rejected when isDarkMode is true
      root.style.backgroundColor = 'rgb(255, 255, 255)'
      header.style.backgroundColor = 'rgb(255, 255, 255)'
      expect(sampleThemeDomColors({ isDarkMode: true })).toEqual({
        themeColor: null,
        backgroundColor: null
      })
    })

    it('remains idempotent across repeated invocations', () => {
      syncDocumentThemeChrome({ isDarkMode: true, themeId: 'opc', preferDomSample: false })
      syncDocumentThemeChrome({ isDarkMode: true, themeId: 'opc', preferDomSample: false })
      expect(document.head.querySelectorAll('meta[name="theme-color"]')).toHaveLength(1)
      expect(document.head.querySelectorAll('meta[name="color-scheme"]')).toHaveLength(1)
      expect(
        document.head.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]')
      ).toHaveLength(1)
    })

    it('preserves data-next-head managed meta tag when deduplicating', () => {
      const inlineMeta = document.createElement('meta')
      inlineMeta.setAttribute('name', 'theme-color')
      inlineMeta.setAttribute('content', '#ffffff')
      document.head.appendChild(inlineMeta)

      const nextHeadMeta = document.createElement('meta')
      nextHeadMeta.setAttribute('name', 'theme-color')
      nextHeadMeta.setAttribute('data-next-head', '')
      nextHeadMeta.setAttribute('content', '#ffffff')
      document.head.appendChild(nextHeadMeta)

      syncDocumentThemeChrome({ isDarkMode: true, themeId: 'heo', preferDomSample: false })
      const metas = document.head.querySelectorAll('meta[name="theme-color"]')
      expect(metas).toHaveLength(1)
      expect(metas[0]).toBe(nextHeadMeta)
      expect(metas[0]).toHaveAttribute('data-next-head')
      expect(metas[0]).toHaveAttribute('content', '#18171d')
    })

    it('resolves editorial dark background cleanly when .ed-header uses translucent backdrop', () => {
      const root = document.createElement('div')
      root.id = 'theme-editorial'
      root.style.backgroundColor = 'rgb(7, 7, 10)'
      const header = document.createElement('header')
      header.className = 'ed-header'
      header.style.backgroundColor = 'rgba(7, 7, 10, 0.85)'
      header.getBoundingClientRect = () => ({ top: 0, height: 64, left: 0, right: 390, bottom: 64, width: 390 })
      root.appendChild(header)
      document.body.appendChild(root)

      expect(
        syncDocumentThemeChrome({ isDarkMode: true, themeId: 'editorial' })
      ).toEqual({
        mode: 'dark',
        themeColor: '#07070a',
        backgroundColor: '#07070a'
      })
    })
  })
})
