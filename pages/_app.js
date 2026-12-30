// import '@/styles/animate.css' // @see https://animate.style/
import '@/styles/globals.css'
import '@/styles/utility-patterns.css'

// core styles shared by all of react-notion-x (required)
import 'react-notion-x/src/styles.css' // 原版的react-notion-x
import '@/styles/notion.css' //  重写部分notion样式

import useAdjustStyle from '@/hooks/useAdjustStyle'
import { GlobalContextProvider } from '@/lib/global'
import {
  getBaseLayoutByTheme,
  isThemeQueryAllowed,
  resolveActiveTheme
} from '@/themes/theme'
import { useRouter } from 'next/router'
import { useEffect, useMemo } from 'react'
import TanglyMatrixBar from '@/components/TanglyMatrixBar'
import { getQueryParam } from '../lib/utils'
import ErrorHandler from '@/lib/utils/errorHandler'

// 各种扩展插件 这个要阻塞引入
import BLOG from '@/blog.config'
import ExternalPlugins from '@/components/ExternalPlugins'
import PWAInstaller from '@/components/PWAInstaller'
import SEO from '@/components/SEO'
import { zhCN } from '@clerk/localizations'
import dynamic from 'next/dynamic'
// import { ClerkProvider } from '@clerk/nextjs'
const ClerkProvider = dynamic(() =>
  import('@clerk/nextjs').then(m => m.ClerkProvider)
)
const AppErrorBoundary = ErrorHandler.createErrorBoundary(
  <div style={{ padding: '2rem', textAlign: 'center', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
    <h1 style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Something went wrong</h1>
    <p style={{ color: '#666', marginBottom: '1.5rem' }}>An unexpected error occurred. Please refresh the page.</p>
    <button onClick={() => window.location.reload()} style={{ padding: '0.5rem 1.5rem', cursor: 'pointer', border: '1px solid #ccc', borderRadius: '4px', background: 'transparent' }}>Refresh</button>
  </div>
)

/**
 * App挂载DOM 入口文件
 * @param {*} param0
 * @returns
 */
const MyApp = ({ Component, pageProps }) => {
  // 一些可能出现 bug 的样式，可以统一放入该钩子进行调整
  useAdjustStyle()

  const route = useRouter()
  const rawQueryTheme = getQueryParam(route.asPath, 'theme')
  const allowThemeQuery = isThemeQueryAllowed(pageProps?.NOTION_CONFIG)
  const queryTheme = allowThemeQuery ? rawQueryTheme : null
  const notionTheme = pageProps?.NOTION_CONFIG?.THEME
  const configTheme = BLOG.THEME
  const theme = useMemo(() => {
    return resolveActiveTheme({
      asPath: route.asPath,
      notionConfig: pageProps?.NOTION_CONFIG,
      fallbackTheme: configTheme
    })
  }, [route.asPath, pageProps?.NOTION_CONFIG, configTheme])

  useEffect(() => {
    const source = queryTheme
      ? 'url:theme'
      : notionTheme
        ? 'notion:config'
        : 'blog/env:config'
    console.log(
      '[ThemeResolver][runtime-final]',
      JSON.stringify(
        {
          note: 'This is the final theme used for rendering.',
          configTheme,
          notionTheme: notionTheme || null,
          queryTheme: queryTheme || null,
          finalTheme: theme,
          source
        },
        null,
        2
      )
    )
  }, [configTheme, notionTheme, queryTheme, theme])

  // 整体布局（稳定组件引用，防止无谓整树 remount）
  const BaseLayout = useMemo(() => getBaseLayoutByTheme(theme), [theme])

  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  const showMatrixBar =
    process.env.NEXT_PUBLIC_TANGLY_MATRIX_BAR === 'true' ||
    ['blog', 'seo', 'starter'].includes(process.env.NEXT_PUBLIC_SITE_MODE) ||
    pageProps?.NOTION_CONFIG?.TANGLY_MATRIX_BAR === true ||
    pageProps?.NOTION_CONFIG?.TANGLY_MATRIX_BAR === 'true'
  const isCustomCommercialShell =
    ['seo', 'starter'].includes(process.env.NEXT_PUBLIC_SITE_MODE) &&
    (route.route === '/' ||
      route.route?.startsWith('/playbook') ||
      route.route?.startsWith('/orders'))
  const shouldWrapClerk = Boolean(enableClerk && !isCustomCommercialShell)

  const content = (
    <AppErrorBoundary>
      <GlobalContextProvider
        {...pageProps}
        activeTheme={theme}
        enableSyncThemeConfig={!isCustomCommercialShell}
        clerkEnabled={shouldWrapClerk}>
        {isCustomCommercialShell ? (
          <>
            <SEO {...pageProps} />
            <Component {...pageProps} />
          </>
        ) : (
          <BaseLayout {...pageProps}>
            <SEO {...pageProps} />
            <Component {...pageProps} />
          </BaseLayout>
        )}
        <PWAInstaller NOTION_CONFIG={pageProps?.NOTION_CONFIG} />
        <ExternalPlugins {...pageProps} />
      </GlobalContextProvider>
    </AppErrorBoundary>
  )
  return (
    <>
      {showMatrixBar && !isCustomCommercialShell && <TanglyMatrixBar />}
      {shouldWrapClerk ? (
        <ClerkProvider localization={zhCN}>{content}</ClerkProvider>
      ) : (
        content
      )}
    </>
  )
}

export default MyApp
