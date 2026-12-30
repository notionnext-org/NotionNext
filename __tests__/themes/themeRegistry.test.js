/**
 * @jest-environment node
 */
import fs from 'node:fs'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import Loadable from 'next/dist/shared/lib/loadable.shared-runtime'
import {
  REGISTERED_THEMES,
  createThemeLayoutWrapper,
  getResolvedThemeConfigSync
} from '@/themes/themeRegistry'
import { isThemeQueryAllowed, resolveActiveTheme } from '@/themes/theme'

const actualDynamic = jest.requireActual('next/dynamic')

const projectRoot = path.resolve(__dirname, '../..')

function extractObjectKeys(source, exportName) {
  const anchor = `export const ${exportName} = {`
  const start = source.indexOf(anchor)
  if (start < 0) return []
  const bodyStart = start + anchor.length
  let depth = 1
  let end = bodyStart
  while (end < source.length && depth > 0) {
    if (source[end] === '{') depth++
    else if (source[end] === '}') depth--
    end++
  }
  const body = source.slice(bodyStart, end - 1)
  return Array.from(
    body.matchAll(/^\s*(?:'([^']+)'|"([^"]+)"|([a-zA-Z0-9_-]+))\s*:/gm),
    m => m[1] || m[2] || m[3]
  )
}

describe('themeRegistry & SSR direct render contracts', () => {
  const originalSiteMode = process.env.NEXT_PUBLIC_SITE_MODE
  const originalThemeSwitch = process.env.NEXT_PUBLIC_THEME_SWITCH

  afterEach(() => {
    if (originalSiteMode === undefined) delete process.env.NEXT_PUBLIC_SITE_MODE
    else process.env.NEXT_PUBLIC_SITE_MODE = originalSiteMode
    if (originalThemeSwitch === undefined) delete process.env.NEXT_PUBLIC_THEME_SWITCH
    else process.env.NEXT_PUBLIC_THEME_SWITCH = originalThemeSwitch
  })

  it('registers every theme directory 1:1 without dynamic template imports', () => {
    const diskThemes = fs
      .readdirSync(path.join(projectRoot, 'themes'), { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)
      .sort()

    expect([...REGISTERED_THEMES].sort()).toEqual(diskThemes)

    const registrySource = fs.readFileSync(
      path.join(projectRoot, 'themes', 'themeRegistry.js'),
      'utf8'
    )
    const themeEntrySource = fs.readFileSync(
      path.join(projectRoot, 'themes', 'theme.js'),
      'utf8'
    )

    expect(extractObjectKeys(registrySource, 'THEME_BASE_LOADERS').sort()).toEqual(diskThemes)
    expect(extractObjectKeys(registrySource, 'THEME_PAGE_LOADERS').sort()).toEqual(diskThemes)
    expect(extractObjectKeys(registrySource, 'THEME_CONFIG_LOADERS').sort()).toEqual(diskThemes)
    expect(registrySource).not.toMatch(/import\s*\(\s*`/)
    expect(themeEntrySource).not.toMatch(/import\s*\(\s*`/)
    expect(themeEntrySource).not.toMatch(/\bdynamic\s*\(/)
  })

  it('enforces unified ?theme= gating and precedence across app and layout', () => {
    delete process.env.NEXT_PUBLIC_SITE_MODE
    expect(isThemeQueryAllowed({ THEME_SWITCH: false })).toBe(false)
    expect(isThemeQueryAllowed({ THEME_SWITCH: true })).toBe(true)
    expect(isThemeQueryAllowed({ THEME_SWITCH: 'true' })).toBe(true)

    expect(
      resolveActiveTheme({
        asPath: '/?theme=hexo',
        notionConfig: { THEME: 'editorial', THEME_SWITCH: false },
        fallbackTheme: 'simple'
      })
    ).toBe('editorial')

    expect(
      resolveActiveTheme({
        asPath: '/?theme=hexo',
        notionConfig: { THEME: 'editorial', THEME_SWITCH: true },
        fallbackTheme: 'simple'
      })
    ).toBe('hexo')

    expect(
      resolveActiveTheme({
        asPath: '/?theme=nonexistent-theme',
        notionConfig: { THEME: 'TANGLY,magzine', THEME_SWITCH: true },
        fallbackTheme: 'simple'
      })
    ).toBe('tangly')

    expect(
      resolveActiveTheme({
        asPath: '/?theme=HEO',
        notionConfig: { THEME: 'editorial', THEME_SWITCH: true },
        fallbackTheme: 'simple'
      })
    ).toBe('heo')

    process.env.NEXT_PUBLIC_THEME_SWITCH = 'false'
    delete process.env.NEXT_PUBLIC_SITE_MODE
    expect(isThemeQueryAllowed({ THEME_SWITCH: true })).toBe(false)
    expect(
      resolveActiveTheme({
        asPath: '/?theme=hexo',
        notionConfig: { THEME: 'editorial', THEME_SWITCH: true },
        fallbackTheme: 'simple'
      })
    ).toBe('editorial')
    delete process.env.NEXT_PUBLIC_THEME_SWITCH

    process.env.NEXT_PUBLIC_SITE_MODE = 'blog'
    expect(isThemeQueryAllowed({ THEME_SWITCH: true })).toBe(false)
    expect(
      resolveActiveTheme({
        asPath: '/?theme=hexo',
        notionConfig: { THEME: 'editorial', THEME_SWITCH: true },
        fallbackTheme: 'simple'
      })
    ).toBe('editorial')
  })

  it('renders full HTML without skeleton after Loadable.preloadAll() and caches THEME_CONFIG', async () => {
    let seenProps = null
    const mockThemeModule = {
      THEME_CONFIG: { TEST_KEY: 'ssr-ready' },
      LayoutBase: ({ children }) => <div id='theme-mock'>{children}</div>,
      LayoutIndex: props => {
        seenProps = props
        return <h1>SSR Real Heading</h1>
      }
    }

    const Base = actualDynamic(
      () =>
        Promise.resolve(mockThemeModule).then(
          createThemeLayoutWrapper('__ssr_test_theme__', 'LayoutBase', () => null)
        ),
      { ssr: true }
    )
    const Page = actualDynamic(
      () =>
        Promise.resolve(mockThemeModule).then(
          createThemeLayoutWrapper('__ssr_test_theme__', null, () => null)
        ),
      {
        ssr: true,
        loading: () => <div data-loading-theme='mock'>skeleton</div>
      }
    )

    await Loadable.preloadAll()

    const html = renderToString(
      <Base>
        <Page __layoutName='LayoutIndex' title='Hello' />
      </Base>
    )

    expect(html).toContain('id="theme-mock"')
    expect(html).toContain('<h1>SSR Real Heading</h1>')
    expect(html).not.toContain('data-loading-theme=')
    expect(seenProps).toEqual({ title: 'Hello' })
    expect(seenProps).not.toHaveProperty('__layoutName')
    expect(getResolvedThemeConfigSync('__ssr_test_theme__')).toEqual({
      TEST_KEY: 'ssr-ready'
    })
  })
})
