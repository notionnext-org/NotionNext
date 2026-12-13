const nextConfig = {
  eslint: {
    ignoreDuringBuilds: true
  },
  output: getOutput(),
  staticPageGenerationTimeout: getStaticPageGenerationTimeoutSec(),

  compress: true,
  poweredByHeader: false,
  generateEtags: true,

  // 删掉 swcMinify: true,

  modularizeImports: {
    '@heroicons/react/24/outline': {
      transform: '@heroicons/react/24/outline/{{member}}'
    },
    '@heroicons/react/24/solid': {
      transform: '@heroicons/react/24/solid/{{member}}'
    }
  },
  i18n: process.env.EXPORT
    ? undefined
    : {
      defaultLocale: BLOG.LANG,
      locales: locales
    },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**'
      },
      {
        protocol: 'http',
        hostname: '**'
      }
    ],
    loader: 'default',
    minimumCacheTTL: 60 * 60 * 24 * 7,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;"
  },

  redirects: process.env.EXPORT
    ? undefined
    : () => {
      return [
        {
          source: '/feed',
          destination: '/rss/feed.xml',
          permanent: true
        }
      ]
    },
  rewrites: process.env.EXPORT
    ? undefined
    : () => {
      const langsRewrites = []
      if (BLOG.NOTION_PAGE_ID.indexOf(',') > 0) {
        const siteIds = BLOG.NOTION_PAGE_ID.split(',')
        const langs = []
        for (const siteId of siteIds) {
          const prefix = extractLangPrefix(siteId)
          if (prefix) {
            langs.push(prefix)
          }
          console.log('[Locales]', siteId)
        }

        langsRewrites.push(
          {
            source: `/:locale(${langs.join('|')})/:path*`,
            destination: '/:path*'
          },
          {
            source: `/:locale(${langs.join('|')})`,
            destination: '/'
          },
          {
            source: `/:locale(${langs.join('|')})/`,
            destination: '/'
          }
        )
      }

      return [
        ...langsRewrites,
        {
          source: '/rss/feed.xml',
          destination: '/api/rss'
        },
        {
          source: '/rss/atom.xml',
          destination: '/api/rss?format=atom'
        },
        {
          source: '/rss/feed.json',
          destination: '/api/rss?format=json'
        },
        {
          source: '/:path*.html',
          destination: '/:path*'
        }
      ]
    },
  headers: process.env.EXPORT
    ? undefined
    : () => {
      return [
        {
          source: '/vendor/fontawesome/:path*',
          headers: [
            {
              key: 'Cache-Control',
              value: 'public, max-age=31536000, immutable'
            }
          ]
        },
        {
          source: '/:path*{/}?',
          headers: [
            { key: 'Access-Control-Allow-Credentials', value: 'true' },
            { key: 'Access-Control-Allow-Origin', value: '*' },
            {
              key: 'Access-Control-Allow-Methods',
              value: 'GET,OPTIONS,PATCH,DELETE,POST,PUT'
            },
            {
              key: 'Access-Control-Allow-Headers',
              value:
                'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
            }
          ]
        }
      ]
    },
  webpack: (config, { dev, isServer }) => {
    // 新增：关闭 webpack 缓存，不再往共享盘写缓存文件
    config.cache = false

    config.ignoreWarnings = [
      ...(config.ignoreWarnings || []),
      {
        module: /[\\/]next[\\/]dist[\\/]esm[\\/]client[\\/]components[\\/]navigation\.js$/,
        message: /useContext.*not exported from ['"]react['"]/i
      }
    ]

    config.resolve.alias['@'] = path.resolve(__dirname)
    config.resolve.alias['lodash.throttle'] = path.resolve(
      __dirname,
      'lib/utils/throttle.js'
    )

    if (!isServer) {
      console.log(
        '[ThemeResolver][webpack]',
        JSON.stringify({
          note:
            'Layouts load via dynamic import(@/themes/<name>). Theme folder follows runtime NEXT_PUBLIC_THEME / Notion; no compile-time @theme-components alias.',
          envTheme: process.env.NEXT_PUBLIC_THEME || null,
          configTheme: BLOG.THEME,
          themeFolderPath: path.resolve(__dirname, 'themes', BLOG.THEME)
        })
      )
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        dns: false,
        path: false
      }
    }
    return config
  },
  experimental: {
    scrollRestoration: true,
    optimizePackageImports: ['@heroicons/react', 'lodash']
  },
  exportPathMap: function (
    defaultPathMap,
    { dev, dir, outDir, distDir, buildId }
  ) {
    const pages = { ...defaultPathMap }
    delete pages['/sitemap.xml']
    delete pages['/auth']
    return pages
  },
  publicRuntimeConfig: {
    THEMES: themes
  }
}
