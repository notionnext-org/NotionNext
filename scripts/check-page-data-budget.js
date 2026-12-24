const fs = require('fs')
const path = require('path')

const projectRoot = path.resolve(__dirname, '..')
const reportDir = path.join(projectRoot, '.perf')
const reportFile = path.join(reportDir, 'page-data-budget.json')
const warnBudgetKb = Number(process.env.PERF_PAGE_DATA_WARN_KB || 128)
const args = process.argv.slice(2)

const getArgValue = name => {
  const prefix = `--${name}=`
  const hit = args.find(arg => arg.startsWith(prefix))
  return hit ? hit.slice(prefix.length) : null
}

const hasFlag = name => args.includes(`--${name}`)

const failOnBudget =
  process.env.PERF_PAGE_DATA_FAIL === 'true' || hasFlag('fail')
const checkRegistry = hasFlag('check-registry')
const checkSsr = hasFlag('check-ssr')
const requireHomeH1 = hasFlag('require-home-h1')
const expectTheme = getArgValue('expect-theme')
const customDir = getArgValue('dir')
const customHtmlDir = getArgValue('html-dir')
const pagesDir = customDir
  ? path.resolve(projectRoot, customDir)
  : path.join(projectRoot, '.next', 'server', 'pages')
const htmlDir = customHtmlDir
  ? path.resolve(projectRoot, customHtmlDir)
  : pagesDir

function walkFiles(dir, predicate) {
  if (!fs.existsSync(dir)) return []

  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) return walkFiles(fullPath, predicate)
    if (entry.isFile() && predicate(entry.name, fullPath)) return [fullPath]
    return []
  })
}

function routeFromFile(baseDir, file, ext) {
  const relative = path.relative(baseDir, file).replace(/\\/g, '/')
  const withoutExt = relative.slice(0, -ext.length)
  if (withoutExt === 'index') return '/'
  return `/${withoutExt.replace(/\/index$/, '')}`
}

function formatKb(bytes) {
  return Math.round((bytes / 1024) * 10) / 10
}

function getTopFieldBreakdown(jsonFile) {
  try {
    const parsed = JSON.parse(fs.readFileSync(jsonFile, 'utf8'))
    const target =
      parsed && typeof parsed === 'object' && parsed.pageProps
        ? parsed.pageProps
        : parsed
    if (!target || typeof target !== 'object') return []
    return Object.entries(target)
      .map(([key, value]) => ({
        field: key,
        kb: formatKb(Buffer.byteLength(JSON.stringify(value), 'utf8'))
      }))
      .sort((a, b) => b.kb - a.kb)
      .slice(0, 10)
  } catch {
    return []
  }
}

function extractObjectKeys(source, exportName) {
  const anchor = `export const ${exportName} = {`
  const start = source.indexOf(anchor)
  if (start < 0) return null
  const bodyStart = start + anchor.length
  let depth = 1
  let end = bodyStart
  while (end < source.length && depth > 0) {
    const ch = source[end]
    if (ch === '{') depth++
    else if (ch === '}') depth--
    end++
  }
  const body = source.slice(bodyStart, end - 1)
  const keys = []
  const re = /^\s*(?:'([^']+)'|"([^"]+)"|([a-zA-Z0-9_-]+))\s*:/gm
  let match
  while ((match = re.exec(body))) {
    keys.push(match[1] || match[2] || match[3])
  }
  return keys
}

function extractArrayStrings(source, exportName) {
  const anchor = `export const ${exportName} = [`
  const start = source.indexOf(anchor)
  if (start < 0) return null
  const end = source.indexOf(']', start + anchor.length)
  if (end < 0) return null
  const body = source.slice(start + anchor.length, end)
  return Array.from(body.matchAll(/['"]([^'"]+)['"]/g), m => m[1])
}

function runRegistryCheck() {
  const failures = []
  const themesDir = path.join(projectRoot, 'themes')
  const registryPath = path.join(themesDir, 'themeRegistry.js')
  const themeEntryPath = path.join(themesDir, 'theme.js')

  if (!fs.existsSync(registryPath)) {
    return ['Missing themes/themeRegistry.js']
  }

  const diskThemes = fs
    .readdirSync(themesDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)
    .sort()
  const registrySource = fs.readFileSync(registryPath, 'utf8')
  const registeredThemes = extractArrayStrings(
    registrySource,
    'REGISTERED_THEMES'
  )
  const baseKeys = extractObjectKeys(registrySource, 'THEME_BASE_LOADERS')
  const pageKeys = extractObjectKeys(registrySource, 'THEME_PAGE_LOADERS')
  const configKeys = extractObjectKeys(registrySource, 'THEME_CONFIG_LOADERS')

  const compareSet = (label, actual) => {
    if (!actual) {
      failures.push(`Could not parse ${label} in themes/themeRegistry.js`)
      return
    }
    const actualSet = new Set(actual)
    const diskSet = new Set(diskThemes)
    const missing = diskThemes.filter(name => !actualSet.has(name))
    const extra = [...actualSet].filter(name => !diskSet.has(name))
    if (missing.length) failures.push(`${label} missing: ${missing.join(', ')}`)
    if (extra.length) failures.push(`${label} extra: ${extra.join(', ')}`)
    if (actual.length !== actualSet.size) {
      failures.push(`${label} contains duplicate theme keys`)
    }
  }

  compareSet('REGISTERED_THEMES', registeredThemes)
  compareSet('THEME_BASE_LOADERS', baseKeys)
  compareSet('THEME_PAGE_LOADERS', pageKeys)
  compareSet('THEME_CONFIG_LOADERS', configKeys)

  if (/import\s*\(\s*`/.test(registrySource)) {
    failures.push('themes/themeRegistry.js must not use template-string dynamic import()')
  }
  if (fs.existsSync(themeEntryPath)) {
    const themeSource = fs.readFileSync(themeEntryPath, 'utf8')
    if (/import\s*\(\s*`/.test(themeSource)) {
      failures.push('themes/theme.js must not use template-string dynamic import()')
    }
    if (/\bdynamic\s*\(/.test(themeSource)) {
      failures.push('themes/theme.js must not call next/dynamic() at runtime')
    }
  }

  console.log(
    `[check-registry] disk=${diskThemes.length} failures=${failures.length}`
  )
  if (failures.length) {
    failures.forEach(msg => console.error(`  - ${msg}`))
  }
  return failures
}

function loadManifestModuleNames() {
  const manifestPath = path.join(
    projectRoot,
    '.next',
    'react-loadable-manifest.json'
  )
  if (!fs.existsSync(manifestPath)) return new Map()
  try {
    const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
    const byId = new Map()
    for (const [key, entry] of Object.entries(raw)) {
      const normalizedKey = key.replace(/\\/g, '/')
      if (entry?.id != null) {
        const idStr = String(entry.id)
        if (!byId.has(idStr)) byId.set(idStr, [])
        byId.get(idStr).push(normalizedKey)
      }
      if (!byId.has(normalizedKey)) byId.set(normalizedKey, [])
      byId.get(normalizedKey).push(normalizedKey)
    }
    return byId
  } catch {
    return new Map()
  }
}

function stripHtmlText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function runSsrCheck() {
  const failures = []
  const skipRoutes = new Set(['/404', '/500', '/_error', '/orders/lookup'])
  const htmlFiles = walkFiles(htmlDir, name => name.endsWith('.html')).filter(
    file => !skipRoutes.has(routeFromFile(htmlDir, file, '.html'))
  )

  if (!htmlFiles.length) {
    return [`No HTML files found in ${htmlDir}. Run build first.`]
  }

  const isHomeRoute = route =>
    route === '/' || /^\/[a-z]{2}(?:-[A-Z]{2})?$/i.test(route)
  const indexFile = htmlFiles.find(file =>
    isHomeRoute(routeFromFile(htmlDir, file, '.html'))
  )
  if (!indexFile) {
    failures.push(`Missing home HTML (index.html or locale home) under ${htmlDir}`)
  }

  const manifestMap = loadManifestModuleNames()
  const themesDir = path.join(projectRoot, 'themes')
  const allThemes = fs.existsSync(themesDir)
    ? fs
        .readdirSync(themesDir, { withFileTypes: true })
        .filter(e => e.isDirectory())
        .map(e => e.name)
    : []

  const results = []
  for (const file of htmlFiles) {
    const route = routeFromFile(htmlDir, file, '.html')
    const html = fs.readFileSync(file, 'utf8')
    const issues = []

    if (html.includes('data-loading-theme=')) {
      issues.push('contains SSR skeleton (data-loading-theme=)')
    }

    const bodyText = stripHtmlText(html)
    if (!bodyText || bodyText.length < 10) {
      issues.push(`body text too short (${bodyText.length} chars)`)
    }

    const hasH1 = /<h1[\s>]/i.test(html)
    const hasHeading = hasH1 || /<h2[\s>]/i.test(html)
    if (isHomeRoute(route)) {
      if (requireHomeH1 && !hasH1) {
        issues.push('missing <h1> on home page (--require-home-h1)')
      } else if (!hasHeading) {
        issues.push('missing <h1>/<h2> heading on home page')
      }
    }

    const nextDataMatch = html.match(
      /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i
    )
    let dynamicIds = []
    if (!nextDataMatch) {
      issues.push('missing __NEXT_DATA__ script')
    } else {
      try {
        const nextData = JSON.parse(nextDataMatch[1])
        dynamicIds = Array.isArray(nextData.dynamicIds)
          ? nextData.dynamicIds
          : []
        if (dynamicIds.length === 0) {
          issues.push('__NEXT_DATA__.dynamicIds is empty')
        }
        if (expectTheme) {
          // 仅匹配 themeRegistry.js -> @/themes/<name>，避免共享组件（如 GoogleAdsense）因多处 import 被误判
          const registryModuleNames = dynamicIds.flatMap(id => {
            const list = manifestMap.get(String(id)) || [String(id)]
            return list.filter(name =>
              /themeRegistry\.js\s*->\s*@\/themes\//.test(name)
            )
          })
          const resolvedFallback = dynamicIds.map(
            id => (manifestMap.get(String(id)) || [String(id)]).join('|')
          )
          const themeHits = registryModuleNames.filter(name =>
            new RegExp(`@/themes/${expectTheme}(?:/|$)`).test(name)
          )
          if (themeHits.length === 0) {
            issues.push(
              `dynamicIds missing theme "${expectTheme}" (got: ${resolvedFallback.join(', ')})`
            )
          }
          const wrongThemes = allThemes.filter(
            other =>
              other !== expectTheme &&
              registryModuleNames.some(name =>
                new RegExp(`@/themes/${other}(?:/|$)`).test(name)
              )
          )
          if (wrongThemes.length > 0) {
            issues.push(
              `dynamicIds leaked unexpected themes: ${wrongThemes.join(', ')}`
            )
          }
        }
      } catch (err) {
        issues.push(`invalid __NEXT_DATA__ JSON: ${err.message}`)
      }
    }

    results.push({
      route,
      bodyChars: bodyText.length,
      homeHasH1: isHomeRoute(route) ? hasH1 : '-',
      dynamicIdsCount: dynamicIds.length,
      ok: issues.length === 0
    })

    if (issues.length > 0) {
      failures.push(`${route}: ${issues.join('; ')}`)
    }
  }

  console.log(
    `[check-ssr] checked=${htmlFiles.length} failures=${failures.length}${expectTheme ? ` expectTheme=${expectTheme}` : ''}`
  )
  console.table(results.slice(0, 15))
  if (failures.length) {
    failures.slice(0, 20).forEach(msg => console.error(`  - ${msg}`))
  }
  return failures
}

function runPageDataBudget() {
  const files = walkFiles(
    pagesDir,
    name => name.endsWith('.json') && !name.endsWith('.js.nft.json')
  )
  if (!files.length) {
    console.error(`No page-data JSON files found in ${pagesDir}. Run \`yarn build\` first.`)
    return { exitCode: 1, failures: ['No page-data JSON files found'] }
  }

  const pages = files
    .map(file => {
      const bytes = fs.statSync(file).size
      return {
        file,
        route: routeFromFile(pagesDir, file, '.json'),
        bytes,
        kb: formatKb(bytes),
        overBudget: bytes > warnBudgetKb * 1024
      }
    })
    .sort((a, b) => b.bytes - a.bytes)

  const largestBreakdown = getTopFieldBreakdown(pages[0].file)
  const report = {
    generatedAt: new Date().toISOString(),
    warnBudgetKb,
    totalPages: pages.length,
    overBudgetPages: pages.filter(page => page.overBudget).length,
    largestPageBreakdown: {
      route: pages[0].route,
      kb: pages[0].kb,
      fields: largestBreakdown
    },
    largestPages: pages.slice(0, 20).map(({ file: _file, ...rest }) => rest),
    pages: pages.map(({ file: _file, ...rest }) => rest)
  }

  fs.mkdirSync(reportDir, { recursive: true })
  fs.writeFileSync(reportFile, `${JSON.stringify(report, null, 2)}\n`)

  console.log(`Page-data budget report written to ${reportFile}`)
  console.table(
    report.largestPages.map(page => ({
      route: page.route,
      kb: page.kb,
      overBudget: page.overBudget
    }))
  )
  if (largestBreakdown.length > 0) {
    console.log(`Top field breakdown for largest page (${pages[0].route}):`)
    console.table(largestBreakdown)
  }

  const failures = []
  if (failOnBudget && report.overBudgetPages > 0) {
    const msg = `${report.overBudgetPages} page-data files exceed ${warnBudgetKb}KB.`
    console.error(msg)
    failures.push(msg)
  }
  return { exitCode: failures.length ? 1 : 0, failures }
}

function main() {
  const allFailures = []
  const onlyAuxiliaryChecks =
    (checkRegistry || checkSsr) && !customDir && !failOnBudget && !args.includes('--budget')

  if (checkRegistry) {
    allFailures.push(...runRegistryCheck())
  }
  if (checkSsr) {
    allFailures.push(...runSsrCheck())
  }
  if (!onlyAuxiliaryChecks || fs.existsSync(pagesDir)) {
    const budget = runPageDataBudget()
    if (budget.failures.length) allFailures.push(...budget.failures)
  }

  if (allFailures.length > 0) {
    process.exit(1)
  }
}

main()
