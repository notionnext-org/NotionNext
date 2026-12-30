#!/usr/bin/env node
/**
 * 审计、备份并清理 NotionNext 站点在 Algolia 中的已下架/失效历史文章索引
 * Modes: plan (只读审计) | apply (删前备份 + 批量清理) | verify (读回验收) | rollback (快照恢复)
 * Apply/Rollback require --authorized="<reason>" 与环境变量 ALGOLIA_ADMIN_APP_KEY
 * Exit codes: 0 = 成功, 1 = 参数/熔断/执行错误, 2 = 读回验收不匹配
 */
import algoliasearch from 'algoliasearch'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const defaultProjectRoot = path.resolve(here, '../..')

const DEFAULT_MAX_DELETE_RATIO = 0.5
const DEFAULT_MAX_PLAN_AGE_HOURS = 24
const MAX_SITEMAP_PAGE_RESOLVE = 25
const DELETE_BATCH_SIZE = 500
const SAVE_BATCH_SIZE = 500
const SYSTEM_ROUTES = new Set(['', 'archive', 'category', 'tag', 'search', 'page'])

const createAlgoliaClient =
  typeof algoliasearch === 'function'
    ? algoliasearch
    : algoliasearch?.default

function trimSlashes(value) {
  const str = String(value || '')
  let start = 0
  let end = str.length
  while (start < end && str.charCodeAt(start) === 47) start++
  while (end > start && str.charCodeAt(end - 1) === 47) end--
  return str.slice(start, end)
}

export function normalizeBaseUrl(siteUrl) {
  const parsed = new URL(siteUrl)
  const trimmedPath = trimSlashes(parsed.pathname)
  return trimmedPath ? `${parsed.origin}/${trimmedPath}` : parsed.origin
}

export function normalizeId(id) {
  return String(id || '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '')
}

export function normalizeSlug(slug, subPath = '') {
  let clean = String(slug || '').trim()
  if (!clean || /^https?:\/\//i.test(clean) || clean.startsWith('#')) {
    return ''
  }
  clean = clean.split('?')[0].split('#')[0]
  try {
    clean = decodeURIComponent(clean)
  } catch (_) {
    // 保留原始字符串以兼容非标准百分号编码
  }
  const hasLeadingSlash = clean.startsWith('/')
  const trimmedClean = trimSlashes(clean)
  if (!trimmedClean) return ''
  const normalizedLeading = hasLeadingSlash ? `/${trimmedClean}` : trimmedClean
  if (subPath) {
    const trimmedSub = trimSlashes(subPath)
    const prefix = `/${trimmedSub}`
    if (trimmedSub) {
      if (normalizedLeading === prefix) return ''
      if (normalizedLeading.startsWith(`${prefix}/`)) {
        return trimSlashes(normalizedLeading.slice(prefix.length))
      }
    }
  }
  return trimmedClean
}

export function extractNextDataFromHtml(html) {
  const source = String(html || '')
  const lower = source.toLowerCase()
  let searchFrom = 0
  while (searchFrom < source.length) {
    const doubleIdx = source.indexOf('id="__NEXT_DATA__"', searchFrom)
    const singleIdx = source.indexOf("id='__NEXT_DATA__'", searchFrom)
    let attrIdx = -1
    if (doubleIdx !== -1 && singleIdx !== -1) {
      attrIdx = Math.min(doubleIdx, singleIdx)
    } else {
      attrIdx = Math.max(doubleIdx, singleIdx)
    }
    if (attrIdx === -1) break

    const tagStart = lower.lastIndexOf('<script', attrIdx)
    const tagEnd = source.indexOf('>', attrIdx)
    const prevClose = tagStart !== -1 ? source.lastIndexOf('>', attrIdx) : -1
    const nextChar = tagStart !== -1 ? source[tagStart + 7] : ''
    const isScriptTag =
      nextChar === '>' ||
      nextChar === ' ' ||
      nextChar === '\t' ||
      nextChar === '\r' ||
      nextChar === '\n'
    if (tagStart !== -1 && isScriptTag && tagEnd !== -1 && tagStart > prevClose) {
      const closeScriptIdx = lower.indexOf('</script>', tagEnd + 1)
      if (closeScriptIdx !== -1) {
        return JSON.parse(source.slice(tagEnd + 1, closeScriptIdx))
      }
    }
    searchFrom = attrIdx + 18
  }
  throw new Error('Unable to locate __NEXT_DATA__ script tag in HTML.')
}

export function extractNextStaticScriptSrcs(html) {
  const source = String(html || '')
  const lower = source.toLowerCase()
  const srcs = []
  let pos = 0
  while (pos < source.length) {
    const tagStart = lower.indexOf('<script', pos)
    if (tagStart === -1) break
    const nextChar = source[tagStart + 7]
    if (
      nextChar !== '>' &&
      nextChar !== ' ' &&
      nextChar !== '\t' &&
      nextChar !== '\r' &&
      nextChar !== '\n'
    ) {
      pos = tagStart + 7
      continue
    }
    const tagEnd = source.indexOf('>', tagStart + 7)
    if (tagEnd === -1) break

    const tagText = source.slice(tagStart, tagEnd)
    const tagLower = lower.slice(tagStart, tagEnd)
    let attrPos = 0
    while (attrPos < tagText.length) {
      const srcIdx = tagLower.indexOf('src=', attrPos)
      if (srcIdx === -1) break
      if (srcIdx > 0 && !' \t\r\n'.includes(tagText[srcIdx - 1])) {
        attrPos = srcIdx + 4
        continue
      }
      const quote = tagText[srcIdx + 4]
      if (quote !== '"' && quote !== "'") {
        attrPos = srcIdx + 4
        continue
      }
      const valueStart = srcIdx + 5
      const valueEnd = tagText.indexOf(quote, valueStart)
      if (valueEnd === -1) break
      const rawSrc = tagText.slice(valueStart, valueEnd)
      const cleanSrc = rawSrc.split('?')[0].split('#')[0]
      if (cleanSrc.includes('/_next/static/') && cleanSrc.endsWith('.js')) {
        srcs.push(rawSrc)
      }
      attrPos = valueEnd + 1
    }
    pos = tagEnd + 1
  }
  return srcs
}

export function extractUrlsFromSitemapXml(xml, siteUrl) {
  const origin = new URL(siteUrl).origin
  const locs = []
  const re = /<loc>([^<]+)<\/loc>/gi
  let m
  while ((m = re.exec(String(xml || ''))) !== null) {
    const raw = m[1].trim()
    try {
      const parsed = new URL(raw, origin)
      if (parsed.origin === origin) {
        locs.push(parsed.pathname)
      }
    } catch (_) {
      // 跳过非法 URL
    }
  }
  return locs
}

export function extractAlgoliaFromChunkText(text) {
  const source = String(text || '')
  const result = {}
  const appIdMatch =
    source.match(/ALGOLIA_APP_ID\s*[:=]\s*["']([A-Z0-9]{6,20})["']/) ||
    source.match(/NEXT_PUBLIC_ALGOLIA_APP_ID\s*[:=]\s*["']([A-Z0-9]{6,20})["']/)
  const searchKeyMatch =
    source.match(/ALGOLIA_SEARCH_ONLY_APP_KEY\s*[:=]\s*["']([a-f0-9]{20,64})["']/i) ||
    source.match(/NEXT_PUBLIC_ALGOLIA_SEARCH_ONLY_APP_KEY\s*[:=]\s*["']([a-f0-9]{20,64})["']/i)
  const indexMatch =
    source.match(/ALGOLIA_INDEX\s*[:=]\s*["']([^"'\s]{1,120})["']/) ||
    source.match(/NEXT_PUBLIC_ALGOLIA_INDEX\s*[:=]\s*["']([^"'\s]{1,120})["']/)

  if (appIdMatch) result.appId = appIdMatch[1]
  if (searchKeyMatch) result.searchOnlyKey = searchKeyMatch[1]
  if (indexMatch) result.indexName = indexMatch[1]

  if (!result.appId || !result.searchOnlyKey) {
    // 兼容 Next.js 编译内联后直接变成 (0, r.Z)("APP_ID", "SEARCH_KEY") 或 algoliasearch("...", "...")
    const pairMatch = source.match(
      /algoliasearch(?:\.default)?\(["']([A-Z0-9]{8,16})["']\s*,\s*["']([a-f0-9]{20,64})["']\)\.initIndex\(["']([^"']+)["']\)/i
    )
    if (pairMatch) {
      result.appId = result.appId || pairMatch[1]
      result.searchOnlyKey = result.searchOnlyKey || pairMatch[2]
      result.indexName = result.indexName || pairMatch[3]
    }
  }
  return result
}

async function defaultFetchText(url, timeoutMs = 15000) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'NotionNext-Algolia-Prune/1.0' },
    signal: AbortSignal.timeout(timeoutMs)
  })
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`)
  }
  return await response.text()
}

const logProgress = msg => {
  process.stderr.write(`[algolia-prune] ${msg}\n`)
}

export async function discoverSiteCatalog({
  siteUrl,
  fetchText = defaultFetchText,
  appIdOverride = '',
  indexOverride = '',
  searchKeyOverride = ''
}) {
  const parsedUrl = new URL(siteUrl)
  const origin = parsedUrl.origin
  const initialPath = trimSlashes(parsedUrl.pathname)
  const initialBase = normalizeBaseUrl(siteUrl)
  logProgress(`fetching ${initialBase}/archive`)
  const archiveHtml = await fetchText(`${initialBase}/archive`)
  const nextData = extractNextDataFromHtml(archiveHtml)
  const pageProps = nextData?.props?.pageProps || {}
  const notionConfig = pageProps.NOTION_CONFIG || {}
  const subPath = notionConfig.SUB_PATH || ''
  const effectiveSubPath = trimSlashes(subPath || initialPath)
  const siteBaseUrl = effectiveSubPath ? `${origin}/${effectiveSubPath}` : origin

  // 从 archivePosts 与 posts 提取全部公开文章
  const collectedPosts = []
  if (Array.isArray(pageProps.posts)) {
    collectedPosts.push(...pageProps.posts)
  }
  if (pageProps.archivePosts && typeof pageProps.archivePosts === 'object') {
    for (const bucket of Object.values(pageProps.archivePosts)) {
      if (Array.isArray(bucket)) collectedPosts.push(...bucket)
    }
  }
  if (Array.isArray(pageProps.latestPosts)) {
    collectedPosts.push(...pageProps.latestPosts)
  }

  const validPostsMap = new Map()
  const protectedPostIds = new Set()
  const validSlugs = new Set()

  for (const post of collectedPosts) {
    if (!post?.id) continue
    if (post.slug === 'oops' || String(post.id) === '1') continue
    if (post.password) {
      protectedPostIds.add(normalizeId(post.id))
      continue
    }
    const normId = normalizeId(post.id)
    if (!validPostsMap.has(normId)) {
      validPostsMap.set(normId, {
        id: String(post.id),
        normId,
        title: post.title || '',
        slug: normalizeSlug(post.slug, effectiveSubPath)
      })
    }
    const normSlug = normalizeSlug(post.slug, effectiveSubPath)
    if (normSlug) validSlugs.add(normSlug)
  }

  // 拉取 sitemap.xml 补充独立 Page 路由（如 /about 等）
  let sitemapPaths = []
  try {
    logProgress(`fetching ${siteBaseUrl}/sitemap.xml`)
    let sitemapXml
    try {
      sitemapXml = await fetchText(`${siteBaseUrl}/sitemap.xml`)
    } catch (err) {
      if (effectiveSubPath) {
        logProgress(`fallback fetching ${origin}/sitemap.xml`)
        sitemapXml = await fetchText(`${origin}/sitemap.xml`)
      } else {
        throw err
      }
    }
    sitemapPaths = extractUrlsFromSitemapXml(sitemapXml, origin)
  } catch (_) {
    // 某些静态导出站点可能不含动态 sitemap.xml，仅依赖 archive 时继续并记录
  }

  const sitemapExtraSlugs = new Set()
  for (const rawPath of sitemapPaths) {
    const norm = normalizeSlug(rawPath, effectiveSubPath)
    if (!norm || SYSTEM_ROUTES.has(norm) || norm.startsWith('page/')) continue
    if (norm.startsWith('category/') || norm.startsWith('tag/')) continue
    if (norm === 'rss/feed.xml' || norm === 'sitemap.xml') continue
    if (!validSlugs.has(norm)) {
      sitemapExtraSlugs.add(norm)
    }
  }

  // 解析 sitemap 中独立单页（如 /about、/links）的当前真实 pageProps.post.id，剔除同 slug 历史废弃单页副本
  const validPageIdSet = new Set()
  const resolvedSitemapPageSlugs = new Set()
  const allExtraSlugs = Array.from(sitemapExtraSlugs)
  const extraTargets = allExtraSlugs.slice(0, MAX_SITEMAP_PAGE_RESOLVE)
  const unresolvedSitemapPageCount = Math.max(0, allExtraSlugs.length - extraTargets.length)
  if (unresolvedSitemapPageCount > 0) {
    logProgress(
      `warning: ${allExtraSlugs.length} standalone sitemap pages found; truncated ID resolution at ${MAX_SITEMAP_PAGE_RESOLVE} (${unresolvedSitemapPageCount} unresolved, using slug fallback)`
    )
  }
  if (extraTargets.length > 0) {
    logProgress(`resolving ${extraTargets.length} standalone page IDs from sitemap`)
    for (let i = 0; i < extraTargets.length; i += 5) {
      const batch = extraTargets.slice(i, i + 5)
      const results = await Promise.allSettled(
        batch.map(async slug => {
          const encodedPath = slug
            .split('/')
            .map(seg => encodeURIComponent(seg))
            .join('/')
          const pageHtml = await fetchText(`${siteBaseUrl}/${encodedPath}`)
          const pageNextData = extractNextDataFromHtml(pageHtml)
          const post = pageNextData?.props?.pageProps?.post
          return { slug, post }
        })
      )
      for (const r of results) {
        if (r.status !== 'fulfilled') continue
        const { slug, post } = r.value
        if (post?.id && !post.password) {
          validPageIdSet.add(normalizeId(post.id))
          resolvedSitemapPageSlugs.add(slug)
        } else if (post?.password) {
          protectedPostIds.add(normalizeId(post.id))
          resolvedSitemapPageSlugs.add(slug)
        }
      }
    }
  }

  // 自动探测 Algolia 公开配置（先查 NOTION_CONFIG，再扫描前端静态 chunk）
  let discoveredAppId =
    appIdOverride ||
    notionConfig.ALGOLIA_APP_ID ||
    process.env.NEXT_PUBLIC_ALGOLIA_APP_ID ||
    ''
  let discoveredIndex =
    indexOverride ||
    notionConfig.ALGOLIA_INDEX ||
    process.env.NEXT_PUBLIC_ALGOLIA_INDEX ||
    ''
  let discoveredSearchKey =
    searchKeyOverride ||
    notionConfig.ALGOLIA_SEARCH_ONLY_APP_KEY ||
    process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_ONLY_APP_KEY ||
    ''

  if (!discoveredAppId || !discoveredIndex || !discoveredSearchKey) {
    logProgress('scanning frontend chunks for public Algolia config')
    let homeHtml = ''
    try {
      homeHtml = await fetchText(`${siteBaseUrl}/`)
    } catch (_) {
      homeHtml = ''
    }
    const rawMatches = [
      ...extractNextStaticScriptSrcs(archiveHtml),
      ...extractNextStaticScriptSrcs(homeHtml)
    ]
    const uniqueSrcs = Array.from(new Set(rawMatches)).slice(0, 30)
    for (let i = 0; i < uniqueSrcs.length; i += 5) {
      const batch = uniqueSrcs.slice(i, i + 5)
      const results = await Promise.allSettled(
        batch.map(async src => {
          const scriptUrl = new URL(src, `${siteBaseUrl}/`).toString()
          return extractAlgoliaFromChunkText(await fetchText(scriptUrl))
        })
      )
      for (const r of results) {
        if (r.status !== 'fulfilled') continue
        const parsed = r.value
        discoveredAppId = discoveredAppId || parsed.appId || ''
        discoveredSearchKey = discoveredSearchKey || parsed.searchOnlyKey || ''
        discoveredIndex = discoveredIndex || parsed.indexName || ''
      }
      if (discoveredAppId && discoveredIndex && discoveredSearchKey) break
    }
  }

  return {
    siteUrl: siteBaseUrl,
    siteTitle: pageProps?.siteInfo?.title || '',
    theme: notionConfig?.THEME || '',
    subPath: effectiveSubPath,
    appId: discoveredAppId,
    indexName: discoveredIndex,
    searchOnlyKey: discoveredSearchKey,
    validPosts: Array.from(validPostsMap.values()),
    validPostIdSet: new Set(validPostsMap.keys()),
    validPageIdSet,
    resolvedSitemapPageSlugs,
    validSlugSet: validSlugs,
    protectedPostIdSet: protectedPostIds,
    sitemapExtraSlugs,
    sitemapUrlCount: sitemapPaths.length,
    unresolvedSitemapPageCount
  }
}

export function classifyRemoteRecords({ remoteRecords, catalog }) {
  const keep = []
  const stale = []

  for (const record of remoteRecords) {
    const objectID = String(record?.objectID || '')
    const normId = normalizeId(objectID)
    const normSlug = normalizeSlug(record?.slug, catalog.subPath)
    const entry = {
      objectID,
      title: record?.title || '',
      slug: record?.slug || '',
      lastEditedDate: record?.lastEditedDate || null,
      lastIndexDate: record?.lastIndexDate || null
    }

    if (catalog.protectedPostIdSet?.has(normId)) {
      stale.push({ ...entry, reason: 'password-protected-post' })
      continue
    }

    if (normId && catalog.validPostIdSet.has(normId)) {
      keep.push({ ...entry, reason: 'matched-archive-id' })
      continue
    }

    if (normId && catalog.validPageIdSet?.has(normId)) {
      keep.push({ ...entry, reason: 'matched-sitemap-page-id' })
      continue
    }

    if (normSlug && catalog.validSlugSet.has(normSlug)) {
      stale.push({ ...entry, reason: 'stale-duplicate-or-replaced-slug' })
      continue
    }

    if (normSlug && catalog.resolvedSitemapPageSlugs?.has(normSlug)) {
      stale.push({ ...entry, reason: 'stale-duplicate-or-replaced-page' })
      continue
    }

    if (normSlug && catalog.sitemapExtraSlugs?.has(normSlug)) {
      keep.push({ ...entry, reason: 'matched-sitemap-page' })
      continue
    }

    stale.push({ ...entry, reason: 'not-in-archive-or-sitemap' })
  }

  return { keep, stale }
}

function createFetchRequester() {
  return {
    async send(request) {
      const controller = new AbortController()
      // algoliasearch v4 传入的 connectTimeout / responseTimeout 单位为秒
      const connectMs = Math.max(request.connectTimeout || 5, 5) * 1000
      const responseMs = Math.max(request.responseTimeout || 15, 15) * 1000
      const timer = setTimeout(() => controller.abort(), connectMs + responseMs)
      try {
        const response = await fetch(request.url, {
          method: request.method,
          headers: request.headers,
          body: request.data,
          signal: controller.signal
        })
        const content = await response.text()
        return {
          status: response.status,
          content,
          isTimedOut: false
        }
      } catch (error) {
        if (error?.name === 'AbortError') {
          return { status: 0, content: 'Request timed out', isTimedOut: true }
        }
        return {
          status: 0,
          content: error?.message || 'Network error',
          isTimedOut: false
        }
      } finally {
        clearTimeout(timer)
      }
    }
  }
}

function createIndexClient({ appId, apiKey, indexName, clientFactory }) {
  const factory = clientFactory || createAlgoliaClient
  if (!factory) {
    throw new Error('algoliasearch client factory unavailable.')
  }
  const options =
    factory === createAlgoliaClient ? { requester: createFetchRequester() } : undefined
  return factory(appId, apiKey, options).initIndex(indexName)
}

export async function fetchAllRemoteRecords({
  appId,
  indexName,
  adminKey = '',
  searchOnlyKey = '',
  clientFactory = createAlgoliaClient
}) {
  if (!appId || !indexName) {
    throw new Error('Missing Algolia appId or indexName.')
  }

  if (adminKey) {
    const index = createIndexClient({
      appId,
      apiKey: adminKey,
      indexName,
      clientFactory
    })
    const records = []
    await index.browseObjects({
      query: '',
      attributesToRetrieve: ['objectID', 'title', 'slug', 'lastEditedDate', 'lastIndexDate'],
      batch: hits => {
        if (Array.isArray(hits)) {
          records.push(...hits)
        }
      }
    })
    return { records, scanMode: 'browseObjects-admin', complete: true }
  }

  if (!searchOnlyKey) {
    throw new Error('Missing both ALGOLIA_ADMIN_APP_KEY and search-only key.')
  }

  const index = createIndexClient({
    appId,
    apiKey: searchOnlyKey,
    indexName,
    clientFactory
  })
  const attributesToRetrieve = ['objectID', 'title', 'slug', 'lastEditedDate', 'lastIndexDate']
  const first = await index.search('', { page: 0, hitsPerPage: 1000, attributesToRetrieve })
  const records = [...(first.hits || [])]
  const totalPages = Math.min(first.nbPages || 1, 10)
  for (let page = 1; page < totalPages; page++) {
    const res = await index.search('', { page, hitsPerPage: 1000, attributesToRetrieve })
    if (!Array.isArray(res.hits) || res.hits.length === 0) break
    records.push(...res.hits)
  }
  const complete = records.length >= (first.nbHits ?? records.length)
  return {
    records,
    nbHits: first.nbHits ?? records.length,
    scanMode: complete ? 'search-only-complete' : 'search-only-truncated',
    complete
  }
}

function chunkArray(items, size) {
  const chunks = []
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size))
  }
  return chunks
}

async function waitTask(task) {
  if (task && typeof task.wait === 'function') {
    return await task.wait()
  }
  return await task
}

async function writeEvidence(dir, prefix, payload) {
  await mkdir(dir, { recursive: true })
  const filePath = path.join(dir, `${prefix}-${Date.now()}.json`)
  await writeFile(filePath, JSON.stringify(payload, null, 2) + '\n', 'utf8')
  return filePath
}

export async function run({
  mode = 'plan',
  siteUrl = '',
  appId = '',
  indexName = '',
  searchKey = '',
  adminKey = process.env.ALGOLIA_ADMIN_APP_KEY || '',
  planPath = '',
  applyPath = '',
  backupPath = '',
  authorized = '',
  allowHighRatio = false,
  allowStalePlan = false,
  maxDeleteRatio = DEFAULT_MAX_DELETE_RATIO,
  maxPlanAgeHours = DEFAULT_MAX_PLAN_AGE_HOURS,
  dryRun = false,
  projectRoot = defaultProjectRoot,
  outDir = '',
  fetchText = defaultFetchText,
  clientFactory = createAlgoliaClient
} = {}) {
  if (!['plan', 'apply', 'verify', 'rollback'].includes(mode)) {
    throw new Error(`Unsupported mode: ${mode}. Expected plan|apply|verify|rollback.`)
  }
  if (
    typeof maxDeleteRatio !== 'number' ||
    !Number.isFinite(maxDeleteRatio) ||
    maxDeleteRatio < 0 ||
    maxDeleteRatio > 1
  ) {
    throw new Error(
      `Invalid maxDeleteRatio: ${maxDeleteRatio}. Expected a number in [0, 1].`
    )
  }
  if (
    typeof maxPlanAgeHours !== 'number' ||
    !Number.isFinite(maxPlanAgeHours) ||
    maxPlanAgeHours <= 0
  ) {
    throw new Error(
      `Invalid maxPlanAgeHours: ${maxPlanAgeHours}. Expected a positive number.`
    )
  }

  const evidenceDir = outDir
    ? path.resolve(outDir)
    : path.join(projectRoot, 'results', 'algolia')

  if (mode === 'plan') {
    if (!siteUrl) throw new Error('--site-url=<url> is required for plan mode.')
    const catalog = await discoverSiteCatalog({
      siteUrl,
      fetchText,
      appIdOverride: appId,
      indexOverride: indexName,
      searchKeyOverride: searchKey
    })
    if (!catalog.appId || !catalog.indexName) {
      throw new Error('Failed to resolve Algolia appId or indexName; pass --app-id and --index.')
    }
    logProgress(`querying Algolia index ${catalog.appId}/${catalog.indexName}`)
    const remote = await fetchAllRemoteRecords({
      appId: catalog.appId,
      indexName: catalog.indexName,
      adminKey,
      searchOnlyKey: catalog.searchOnlyKey,
      clientFactory
    })

    const { keep, stale } = classifyRemoteRecords({
      remoteRecords: remote.records,
      catalog
    })
    const staleRatio =
      remote.records.length > 0
        ? Number((stale.length / remote.records.length).toFixed(4))
        : 0

    const report = {
      at: new Date().toISOString(),
      script: 'scripts/algolia/prune-index.mjs',
      mode: 'plan',
      status: 'ok',
      target: {
        siteUrl: catalog.siteUrl,
        siteTitle: catalog.siteTitle,
        theme: catalog.theme,
        appId: catalog.appId,
        indexName: catalog.indexName
      },
      scanMode: remote.scanMode,
      scanComplete: remote.complete,
      stats: {
        validArchivePostCount: catalog.validPosts.length,
        sitemapUrlCount: catalog.sitemapUrlCount,
        unresolvedSitemapPageCount: catalog.unresolvedSitemapPageCount,
        remoteRecordCount: remote.records.length,
        keepCount: keep.length,
        staleCount: stale.length,
        staleRatio
      },
      keepSample: keep.slice(0, 10),
      staleRecords: stale
    }

    if (!dryRun) {
      report.reportPath = await writeEvidence(evidenceDir, 'plan', report)
    }
    return report
  }

  if (mode === 'apply') {
    if (String(authorized).trim().length < 5) {
      throw new Error('Explicit --authorized="<reason>" is required for apply.')
    }
    if (!adminKey) {
      throw new Error('ALGOLIA_ADMIN_APP_KEY is required for apply.')
    }
    if (!planPath || !siteUrl) {
      throw new Error('--plan=<plan.json> and --site-url=<url> are required for apply.')
    }

    const planData = JSON.parse(await readFile(path.resolve(planPath), 'utf8'))
    if (planData?.mode !== 'plan') {
      throw new Error('Provided --plan file is not a valid plan report.')
    }

    const planTimestamp = Date.parse(planData.at || '')
    const planAgeMs = Number.isFinite(planTimestamp)
      ? Date.now() - planTimestamp
      : Number.POSITIVE_INFINITY
    const maxPlanAgeMs = maxPlanAgeHours * 60 * 60 * 1000
    if ((!Number.isFinite(planTimestamp) || planAgeMs > maxPlanAgeMs) && !allowStalePlan) {
      const ageDesc = Number.isFinite(planTimestamp)
        ? `${(planAgeMs / (60 * 60 * 1000)).toFixed(1)}h old`
        : 'missing valid timestamp'
      throw new Error(
        `Refusing apply: plan report is stale (${ageDesc}, limit ${maxPlanAgeHours}h). Re-run plan or pass --allow-stale-plan if confirmed.`
      )
    }

    const targetSiteUrl = normalizeBaseUrl(siteUrl)
    const planSiteUrl = planData.target?.siteUrl ? normalizeBaseUrl(planData.target.siteUrl) : ''
    if (planSiteUrl !== targetSiteUrl) {
      throw new Error(
        `Target siteUrl mismatch: plan=${planData.target?.siteUrl}, arg=${targetSiteUrl}`
      )
    }
    if (appId && planData.target?.appId !== appId) {
      throw new Error(`Target appId mismatch: plan=${planData.target?.appId}, arg=${appId}`)
    }
    if (indexName && planData.target?.indexName !== indexName) {
      throw new Error(
        `Target indexName mismatch: plan=${planData.target?.indexName}, arg=${indexName}`
      )
    }
    if (!planData.scanComplete) {
      throw new Error(
        'Plan scan was incomplete (search-only-truncated). Re-run plan with ALGOLIA_ADMIN_APP_KEY first.'
      )
    }
    if ((planData.stats?.validArchivePostCount || 0) === 0) {
      throw new Error('Refusing apply: validArchivePostCount in plan is 0.')
    }

    const staleRecords = Array.isArray(planData.staleRecords) ? planData.staleRecords : []
    const remoteCount = Number(planData.stats?.remoteRecordCount || 0)
    const ratio = remoteCount > 0 ? staleRecords.length / remoteCount : 0
    if (ratio > maxDeleteRatio && !allowHighRatio) {
      throw new Error(
        `Refusing apply: stale ratio ${(ratio * 100).toFixed(1)}% (${staleRecords.length}/${remoteCount}) exceeds limit ${(maxDeleteRatio * 100).toFixed(1)}%. Inspect plan and pass --allow-high-ratio if confirmed.`
      )
    }

    const index = createIndexClient({
      appId: planData.target.appId,
      apiKey: adminKey,
      indexName: planData.target.indexName,
      clientFactory
    })

    const staleIdSet = new Set(staleRecords.map(r => String(r.objectID)))
    const backupObjects = []
    if (staleIdSet.size > 0) {
      await index.browseObjects({
        query: '',
        batch: hits => {
          for (const hit of hits || []) {
            if (staleIdSet.has(String(hit.objectID))) {
              backupObjects.push(hit)
            }
          }
        }
      })
    }

    let backupFile = null
    if (!dryRun && backupObjects.length > 0) {
      const backupPayload = {
        at: new Date().toISOString(),
        target: planData.target,
        recordCount: backupObjects.length,
        records: backupObjects
      }
      backupFile = await writeEvidence(evidenceDir, 'backup', backupPayload)
    }

    const deletedIds = []
    if (!dryRun && backupObjects.length > 0) {
      const targetIds = backupObjects.map(r => String(r.objectID))
      for (const chunk of chunkArray(targetIds, DELETE_BATCH_SIZE)) {
        await waitTask(index.deleteObjects(chunk))
        deletedIds.push(...chunk)
      }
    }

    const applyReport = {
      at: new Date().toISOString(),
      script: 'scripts/algolia/prune-index.mjs',
      mode: 'apply',
      dryRun,
      status: 'ok',
      authorized,
      target: planData.target,
      planPath: path.resolve(planPath),
      backupPath: backupFile,
      plannedStaleCount: staleRecords.length,
      backedUpCount: backupObjects.length,
      deletedCount: deletedIds.length,
      deletedIds
    }
    if (!dryRun) {
      applyReport.reportPath = await writeEvidence(evidenceDir, 'apply', applyReport)
    }
    return applyReport
  }

  if (mode === 'verify') {
    const sourcePath = applyPath || planPath
    if (!sourcePath && !siteUrl) {
      throw new Error('--apply=<apply.json> or --plan=<plan.json> or --site-url=<url> is required for verify.')
    }

    let sourceData = null
    if (sourcePath) {
      sourceData = JSON.parse(await readFile(path.resolve(sourcePath), 'utf8'))
    }
    const resolvedSiteUrl = siteUrl || sourceData?.target?.siteUrl
    if (!resolvedSiteUrl) {
      throw new Error('Unable to resolve target siteUrl for verify.')
    }

    const catalog = await discoverSiteCatalog({
      siteUrl: resolvedSiteUrl,
      fetchText,
      appIdOverride: appId || sourceData?.target?.appId || '',
      indexOverride: indexName || sourceData?.target?.indexName || '',
      searchKeyOverride: searchKey
    })
    const remote = await fetchAllRemoteRecords({
      appId: catalog.appId,
      indexName: catalog.indexName,
      adminKey,
      searchOnlyKey: catalog.searchOnlyKey,
      clientFactory
    })
    const { keep, stale } = classifyRemoteRecords({
      remoteRecords: remote.records,
      catalog
    })

    const deletedSet = new Set((sourceData?.deletedIds || []).map(String))
    const stillPresentDeleted = remote.records
      .map(r => String(r.objectID))
      .filter(id => deletedSet.has(id))

    const verified =
      remote.complete &&
      stale.length === 0 &&
      stillPresentDeleted.length === 0 &&
      catalog.validPosts.length > 0

    const verifyReport = {
      at: new Date().toISOString(),
      script: 'scripts/algolia/prune-index.mjs',
      mode: 'verify',
      status: verified ? 'verified' : 'mismatch',
      target: {
        siteUrl: catalog.siteUrl,
        appId: catalog.appId,
        indexName: catalog.indexName
      },
      scanMode: remote.scanMode,
      scanComplete: remote.complete,
      stats: {
        validArchivePostCount: catalog.validPosts.length,
        remoteRecordCount: remote.records.length,
        keepCount: keep.length,
        remainingStaleCount: stale.length,
        stillPresentDeletedCount: stillPresentDeleted.length
      },
      remainingStaleSample: stale.slice(0, 20),
      stillPresentDeleted
    }
    if (!dryRun) {
      verifyReport.reportPath = await writeEvidence(evidenceDir, 'verify', verifyReport)
    }
    return verifyReport
  }

  // rollback
  if (String(authorized).trim().length < 5) {
    throw new Error('Explicit --authorized="<reason>" is required for rollback.')
  }
  if (!adminKey) {
    throw new Error('ALGOLIA_ADMIN_APP_KEY is required for rollback.')
  }
  if (!backupPath) {
    throw new Error('--backup=<backup.json> is required for rollback.')
  }

  const backupData = JSON.parse(await readFile(path.resolve(backupPath), 'utf8'))
  const target = backupData?.target || {}
  const resolvedAppId = appId || target.appId
  const resolvedIndex = indexName || target.indexName
  if (!resolvedAppId || !resolvedIndex) {
    throw new Error('Backup file is missing target appId/indexName.')
  }
  if (siteUrl && target.siteUrl && normalizeBaseUrl(siteUrl) !== normalizeBaseUrl(target.siteUrl)) {
    throw new Error(`Target siteUrl mismatch: backup=${target.siteUrl}, arg=${siteUrl}`)
  }
  const records = Array.isArray(backupData.records) ? backupData.records : []
  if (records.length === 0) {
    throw new Error('Backup file contains no records to restore.')
  }
  const index = createIndexClient({
    appId: resolvedAppId,
    apiKey: adminKey,
    indexName: resolvedIndex,
    clientFactory
  })

  if (!dryRun && records.length > 0) {
    for (const chunk of chunkArray(records, SAVE_BATCH_SIZE)) {
      await waitTask(index.saveObjects(chunk))
    }
  }

  const rollbackReport = {
    at: new Date().toISOString(),
    script: 'scripts/algolia/prune-index.mjs',
    mode: 'rollback',
    dryRun,
    status: 'ok',
    authorized,
    target: {
      siteUrl: target.siteUrl || siteUrl || '',
      appId: resolvedAppId,
      indexName: resolvedIndex
    },
    backupPath: path.resolve(backupPath),
    restoredCount: records.length
  }
  if (!dryRun) {
    rollbackReport.reportPath = await writeEvidence(evidenceDir, 'rollback', rollbackReport)
  }
  return rollbackReport
}

export function parseCliArgs(argv) {
  const getOpt = prefix => argv.find(a => a.startsWith(prefix))?.slice(prefix.length) || ''
  const hasMaxDeleteRatio = argv.some(a => a.startsWith('--max-delete-ratio='))
  const rawMaxDeleteRatio = getOpt('--max-delete-ratio=').trim()
  const maxDeleteRatio = hasMaxDeleteRatio
    ? rawMaxDeleteRatio === ''
      ? Number.NaN
      : Number(rawMaxDeleteRatio)
    : DEFAULT_MAX_DELETE_RATIO
  const mode =
    getOpt('--mode=') ||
    argv.find(a => !a.startsWith('--') && ['plan', 'apply', 'verify', 'rollback'].includes(a)) ||
    'plan'

  return {
    mode,
    siteUrl: getOpt('--site-url='),
    appId: getOpt('--app-id='),
    indexName: getOpt('--index='),
    searchKey: getOpt('--search-key='),
    planPath: getOpt('--plan='),
    applyPath: getOpt('--apply='),
    backupPath: getOpt('--backup='),
    authorized: getOpt('--authorized='),
    outDir: getOpt('--out='),
    allowHighRatio: argv.includes('--allow-high-ratio'),
    allowStalePlan: argv.includes('--allow-stale-plan'),
    dryRun: argv.includes('--dry-run'),
    maxDeleteRatio
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseCliArgs(process.argv.slice(2))
  run(opts)
    .then(result => {
      console.log(JSON.stringify(result, null, 2))
      if (result.mode === 'verify' && result.status !== 'verified') {
        process.exitCode = 2
      }
    })
    .catch(err => {
      console.error(JSON.stringify({ status: 'error', message: err.message }))
      process.exitCode = 1
    })
}
