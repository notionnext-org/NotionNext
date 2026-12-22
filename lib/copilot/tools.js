/**
 * 生成式 UI 卡片防幻觉校验器 & 站长私人秘书真实后端工具集
 */

import {
  ALLOWED_PRODUCT_HOSTNAMES,
  BLOG_BASE_URL,
  PRODUCT_CATALOG
} from './constants.js'
import {
  createPage,
  extractPlainText,
  markdownToSimpleBlocks,
  queryDatabaseAll,
  retrieveDatabase
} from './notionRest.js'
import {
  bumpCacheEpoch,
  getDailyMetrics,
  getNodeBridge,
  loadPrivateIndex,
  loadPublicIndex,
  todayDateKey
} from './storage.js'

const LEAD_DIRECTION_OPTIONS = new Set([
  'AI工作流顾问',
  '商业建站与IP系统',
  '交易风控交流',
  '其他合作'
])

function sanitizePublicUrl(rawUrl, fallbackList = []) {
  if (!rawUrl || typeof rawUrl !== 'string') return ''
  const trimmed = rawUrl.trim()
  try {
    const parsed = trimmed.startsWith('/')
      ? new URL(trimmed, BLOG_BASE_URL)
      : new URL(trimmed)
    if (ALLOWED_PRODUCT_HOSTNAMES.has(parsed.hostname)) {
      return parsed.toString()
    }
  } catch {
    // try fallback below
  }
  if (fallbackList.length > 0 && fallbackList[0]?.url) {
    return fallbackList[0].url
  }
  return ''
}

function hydrateCitations(items = [], retrievedCitations = [], publicPosts = []) {
  const byUrl = new Map()
  const byTitle = new Map()
  for (const r of [...retrievedCitations, ...(publicPosts || [])]) {
    if (!r?.url) continue
    byUrl.set(r.url.replace(/\/+$/, ''), r)
    if (r.title) byTitle.set(String(r.title).trim().toLowerCase(), r)
  }

  const out = []
  const seen = new Set()
  for (const raw of Array.isArray(items) ? items : []) {
    if (!raw) continue
    const cleanUrl = sanitizePublicUrl(raw.url)
    const matched =
      byUrl.get(cleanUrl.replace(/\/+$/, '')) ||
      byTitle.get(String(raw.title || '').trim().toLowerCase()) ||
      null

    const finalUrl = matched?.url || cleanUrl
    if (!finalUrl) continue

    // Extra anti-hallucination guard for blog links:
    // If pointing to blog.tangly1024.com/* (except root / /about /category /archive), prefer indexed match!
    let verified = true
    try {
      const u = new URL(finalUrl)
      if (
        u.hostname === 'blog.tangly1024.com' &&
        u.pathname !== '/' &&
        !byUrl.has(finalUrl.replace(/\/+$/, ''))
      ) {
        if (retrievedCitations[0]?.url) {
          verified = false
        }
      }
    } catch {
      verified = false
    }

    const record =
      verified || !retrievedCitations[0]
        ? {
            title: matched?.title || raw.title || 'Tangly 实战笔记',
            url: finalUrl,
            summary: raw.summary || matched?.summary || '',
            category: raw.category || matched?.category || '精选文章'
          }
        : {
            title: retrievedCitations[0].title,
            url: retrievedCitations[0].url,
            summary: retrievedCitations[0].summary || raw.summary || '',
            category: retrievedCitations[0].category || '精选文章'
          }

    if (!seen.has(record.url)) {
      seen.add(record.url)
      out.push(record)
    }
    if (out.length >= 4) break
  }

  // Always fallback to top retrieved citations if model emitted empty
  if (out.length === 0 && retrievedCitations.length > 0) {
    return retrievedCitations.slice(0, 3).map(r => ({
      title: r.title,
      url: r.url,
      summary: r.summary || '',
      category: r.category || '精选文章'
    }))
  }
  return out
}

function hydrateProducts(productIds = [], reason = '') {
  const ids = Array.isArray(productIds) ? productIds : []
  const catalogById = new Map(PRODUCT_CATALOG.map(p => [p.id, p]))
  const matched = []
  for (const id of ids) {
    const key = String(id || '').trim().toLowerCase()
    const item =
      catalogById.get(key) ||
      PRODUCT_CATALOG.find(p => p.name.toLowerCase().includes(key))
    if (item && !matched.some(m => m.id === item.id)) {
      matched.push(item)
    }
  }
  if (matched.length === 0) {
    matched.push(PRODUCT_CATALOG[0], PRODUCT_CATALOG[1])
  }
  return {
    type: 'product_bridge',
    reason: String(reason || '').trim(),
    products: matched.slice(0, 3)
  }
}

export async function getDashboardBrief({ env, config, days = 7 }) {
  const nDays = Math.max(1, Math.min(30, Number(days) || 7))
  const dailyRows = []
  const now = new Date()

  let sumChats = 0
  let sumCacheHits = 0
  let sumHydrogen = 0
  let sumNeon = 0
  let sumSpend = 0
  let sumLeads = 0
  let sumRevenueUsd = 0
  let sumOrdersCount = 0
  const siteBreakdown = { blog: 0, seo: 0, starter: 0 }
  const revenueBySite = { blog: 0, seo: 0, starter: 0 }
  const aggregatedQuestions = {}

  for (let i = 0; i < nDays; i++) {
    const d = new Date(now.getTime() - i * 86400 * 1000)
    const dk = todayDateKey(d)
    const m = await getDailyMetrics(env, dk)
    dailyRows.push({
      date: dk,
      totalChats: m.totalChats || 0,
      cacheHits: m.cacheHits || 0,
      hydrogenTokens: m.hydrogenTokens || 0,
      neonTokens: m.neonTokens || 0,
      spendUsd: m.spendUsd || 0,
      newLeads: m.newLeads || 0,
      revenueUsd: m.revenueUsd || 0,
      ordersCount: m.ordersCount || 0,
      siteBreakdown: m.siteBreakdown || { blog: 0, seo: 0, starter: 0 }
    })
    sumChats += m.totalChats || 0
    sumCacheHits += m.cacheHits || 0
    sumHydrogen += m.hydrogenTokens || 0
    sumNeon += m.neonTokens || 0
    sumSpend += Number(m.spendUsd || 0)
    sumLeads += m.newLeads || 0
    sumRevenueUsd += Number(m.revenueUsd || 0)
    sumOrdersCount += Number(m.ordersCount || 0)
    for (const k of ['blog', 'seo', 'starter']) {
      siteBreakdown[k] += Number(m.siteBreakdown?.[k] || 0)
      revenueBySite[k] = Math.round((revenueBySite[k] + Number(m.revenueBySite?.[k] || 0)) * 100) / 100
    }
    for (const [q, cnt] of Object.entries(m.questionCounts || {})) {
      aggregatedQuestions[q] = (aggregatedQuestions[q] || 0) + cnt
    }
  }

  let recentLeads = []
  let crmDbUrl = config.crmDatabaseUrl || ''
  let metricsDbUrl = config.metricsDatabaseUrl || ''

  if (config.notionToken && config.crmDatabaseId) {
    try {
      const dbMeta = await retrieveDatabase(config.notionToken, config.crmDatabaseId)
      if (dbMeta?.url) crmDbUrl = dbMeta.url
      const pages = await queryDatabaseAll(
        config.notionToken,
        config.crmDatabaseId,
        {
          page_size: 20,
          sorts: [{ timestamp: 'created_time', direction: 'descending' }]
        },
        1
      )
      recentLeads = pages.slice(0, 10).map(p => ({
        id: p.id,
        url: p.url,
        name: extractPlainText(p.properties?.['客户称呼']?.title) || '未留名',
        contact: extractPlainText(p.properties?.['联系方式']?.rich_text),
        direction: p.properties?.['需求方向']?.select?.name || '',
        intent: p.properties?.['意向评级']?.select?.name || '',
        status: p.properties?.['跟进状态']?.select?.name || '',
        sourceSite: p.properties?.['来源站点']?.select?.name || '',
        sku: p.properties?.['购买 SKU']?.select?.name || '',
        amountUsd: p.properties?.['实收金额 (USD)']?.number || 0,
        painPoint: extractPlainText(p.properties?.['AI 提炼痛点与对话摘要']?.rich_text).slice(0, 140),
        sourceUrl: p.properties?.['来源页面 URL']?.url || '',
        createdTime: p.created_time
      }))
    } catch (e) {
      recentLeads = [{ error: e.message }]
    }
  }

  if (config.notionToken && config.metricsDatabaseId && !metricsDbUrl) {
    try {
      const mMeta = await retrieveDatabase(config.notionToken, config.metricsDatabaseId)
      if (mMeta?.url) metricsDbUrl = mMeta.url
    } catch {
      // ignore
    }
  }

  const today = dailyRows[0] || {
    date: todayDateKey(),
    totalChats: 0,
    cacheHits: 0,
    hydrogenTokens: 0,
    neonTokens: 0,
    spendUsd: 0,
    newLeads: 0
  }

  return {
    today: {
      ...today,
      cacheHitRate:
        today.totalChats > 0
          ? `${Math.round((today.cacheHits / today.totalChats) * 100)}%`
          : '0%'
    },
    windowDays: nDays,
    windowSummary: {
      totalChats: sumChats,
      cacheHits: sumCacheHits,
      cacheHitRate: sumChats > 0 ? `${Math.round((sumCacheHits / sumChats) * 100)}%` : '0%',
      hydrogenTokens: sumHydrogen,
      neonTokens: sumNeon,
      spendUsd: Math.round(sumSpend * 10000) / 10000,
      newLeads: sumLeads,
      revenueUsd: Math.round(sumRevenueUsd * 100) / 100,
      ordersCount: sumOrdersCount,
      siteBreakdown,
      revenueBySite
    },
    dailyBudgetUsd: config.dailyBudgetUsd,
    topQuestions: Object.entries(aggregatedQuestions)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([question, count]) => ({ question, count })),
    recentLeads,
    notionLinks: {
      crmDbUrl,
      metricsDbUrl
    }
  }
}

export async function queryVisitorPainpoints({ env, config, request, limit = 10 }) {
  const brief = await getDashboardBrief({ env, config, days: 14 })
  const pub = await loadPublicIndex(env, request)
  const existingTitles = (pub.posts || []).map(p => `${p.title} (${p.category || ''})`)

  let historicalMetricsQuestions = []
  if (config.notionToken && config.metricsDatabaseId) {
    try {
      const pages = await queryDatabaseAll(
        config.notionToken,
        config.metricsDatabaseId,
        { page_size: 14 },
        1
      )
      historicalMetricsQuestions = pages.map(p => ({
        date: extractPlainText(p.properties?.['日期']?.title),
        topQuestions: extractPlainText(p.properties?.['访客 Top 10 真实提问摘要']?.rich_text)
      }))
    } catch {
      // ignore
    }
  }

  return {
    topQuestions: brief.topQuestions.slice(0, limit),
    historicalQuestions: historicalMetricsQuestions.slice(0, 7),
    existingCoverageCount: existingTitles.length,
    sampleExistingTitles: existingTitles.slice(0, 25),
    instruction:
      '请根据以上真实访客提问分布，与现有已覆盖文章对比，识别内容薄弱点，提炼出 3 个高转化博客选题大纲。'
  }
}

export async function searchPrivateDrafts({ env, config, query = '', limit = 8 }) {
  const priv = await loadPrivateIndex(env, true)
  const qLower = String(query || '').trim().toLowerCase()
  let matches = (priv.chunks || [])
    .filter(c => {
      if (!qLower) return true
      const hay = `${c.title} ${c.category || ''} ${(c.tags || []).join(' ')} ${c.text || ''}`.toLowerCase()
      return hay.includes(qLower)
    })
    .slice(0, limit)
    .map(c => ({
      pageId: c.pageId,
      title: c.title,
      status: c.status || 'Draft',
      category: c.category || '',
      tags: c.tags || [],
      excerpt: String(c.text || '').slice(0, 320),
      notionUrl: c.notionUrl || `https://www.notion.so/${String(c.pageId || '').replace(/-/g, '')}`
    }))

  // Also check live Notion DB for Draft / Invisible in case freshly created
  if (config.notionToken && config.blogDatabaseId) {
    try {
      const livePages = await queryDatabaseAll(
        config.notionToken,
        config.blogDatabaseId,
        {
          filter: {
            or: [
              { property: 'status', select: { equals: 'Draft' } },
              { property: 'status', select: { equals: 'Invisible' } }
            ]
          },
          page_size: 20
        },
        1
      )
      for (const p of livePages) {
        const title = extractPlainText(p.properties?.title?.title) || '未命名草稿'
        const status = p.properties?.status?.select?.name || 'Draft'
        const category = p.properties?.category?.select?.name || ''
        if (qLower && !`${title} ${category}`.toLowerCase().includes(qLower)) continue
        if (!matches.some(m => m.pageId === p.id)) {
          matches.push({
            pageId: p.id,
            title,
            status,
            category,
            tags: (p.properties?.tags?.multi_select || []).map(t => t.name),
            excerpt: extractPlainText(p.properties?.summary?.rich_text),
            notionUrl: p.url
          })
        }
      }
    } catch (e) {
      matches.push({ warning: `Live Notion query partial: ${e.message}` })
    }
  }

  return {
    totalMatched: matches.length,
    drafts: matches.slice(0, limit)
  }
}

export async function createNotionDraft({ config, args = {} }) {
  if (!config.notionToken || !config.blogDatabaseId) {
    throw new Error('Missing NOTION_TOKEN or blog database id')
  }
  const title = String(args.title || '').trim() || `AI 选题草稿 ${new Date().toISOString().slice(0, 10)}`
  const category = String(args.category || '').trim() || 'AI 一人公司'
  const summary = String(args.summary || '').trim().slice(0, 400)
  const slugBase = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32)
  const slug = `${slugBase || 'copilot-draft'}-${Date.now().toString(36)}`
  const tags = (Array.isArray(args.tags) ? args.tags : [])
    .map(t => String(t || '').trim())
    .filter(Boolean)
    .slice(0, 5)
    .map(name => ({ name }))

  const children = markdownToSimpleBlocks(args.outlineMarkdown || `## 核心观点\n\n${summary}`)
  const created = await createPage(config.notionToken, {
    parent: { database_id: config.blogDatabaseId },
    properties: {
      title: { title: [{ type: 'text', text: { content: title.slice(0, 180) } }] },
      status: { select: { name: 'Draft' } },
      type: { select: { name: 'Post' } },
      category: { select: { name: category } },
      ...(tags.length ? { tags: { multi_select: tags } } : {}),
      slug: { rich_text: [{ type: 'text', text: { content: slug } }] },
      ...(summary
        ? { summary: { rich_text: [{ type: 'text', text: { content: summary } }] } }
        : {})
    },
    children
  })

  return {
    ok: true,
    pageId: created.id,
    title,
    slug,
    status: 'Draft',
    notionUrl: created.url
  }
}

export async function triggerKnowledgeSync({ env, clearCache = true }) {
  let cacheEpoch = null
  if (clearCache) {
    cacheEpoch = await bumpCacheEpoch(env)
  }

  const bridge = getNodeBridge()
  if (bridge?.runSync) {
    const syncResult = await bridge.runSync()
    return {
      ok: true,
      mode: 'node_full_sync',
      cacheEpoch,
      ...syncResult
    }
  }

  // In Cloudflare Edge Workers, invalidate memory cache & report KV readiness
  const pub = await loadPublicIndex(env, null)
  return {
    ok: true,
    mode: 'edge_cache_refresh',
    cacheEpoch,
    docsCount: pub?.stats?.docsCount || 0,
    chunksCount: pub?.stats?.chunksCount || 0,
    generatedAt: pub?.generatedAt || null,
    note: '已刷新 Edge L0 语义缓存；若需全量重抓最新文章与外部主站 HTML，可在本地/CI 执行 npm run copilot:sync 推送至 KV。'
  }
}

/**
 * 统一执行 Gemini 返回的单个 Tool Call，并严格校验管理员权限。
 */
export async function executeCopilotToolCall({
  name,
  args = {},
  isAdmin = false,
  env,
  config,
  request,
  retrievedCitations = [],
  publicPosts = []
}) {
  switch (name) {
    case 'render_citation_cards': {
      const citations = hydrateCitations(args.items, retrievedCitations, publicPosts)
      return {
        uiCard: citations.length ? { type: 'citation', citations } : null,
        toolResult: { rendered: citations.length, citations }
      }
    }
    case 'render_product_bridge': {
      const card = hydrateProducts(args.productIds, args.reason)
      return {
        uiCard: card,
        toolResult: { rendered: card.products.length, productIds: card.products.map(p => p.id) }
      }
    }
    case 'render_lead_capture_card': {
      const dir = LEAD_DIRECTION_OPTIONS.has(args.presetDirection)
        ? args.presetDirection
        : 'AI工作流顾问'
      const card = {
        type: 'lead_capture',
        presetDirection: dir,
        suggestedPainPoint: String(args.suggestedPainPoint || '').slice(0, 300),
        reason: String(args.reason || '留下联系方式后，Tangly 将带着本次对话上下文简报与你直接对接。')
      }
      return {
        uiCard: card,
        toolResult: { rendered: true, presetDirection: dir }
      }
    }
    case 'admin_get_dashboard_brief': {
      if (!isAdmin) throw new Error('Forbidden: Admin authentication required')
      const res = await getDashboardBrief({ env, config, days: args.days })
      return { uiCard: null, toolResult: res }
    }
    case 'admin_query_visitor_painpoints': {
      if (!isAdmin) throw new Error('Forbidden: Admin authentication required')
      const res = await queryVisitorPainpoints({
        env,
        config,
        request,
        limit: args.limit
      })
      return { uiCard: null, toolResult: res }
    }
    case 'admin_search_private_drafts': {
      if (!isAdmin) throw new Error('Forbidden: Admin authentication required')
      const res = await searchPrivateDrafts({
        env,
        config,
        query: args.query,
        limit: args.limit
      })
      return { uiCard: null, toolResult: res }
    }
    case 'admin_create_notion_draft': {
      if (!isAdmin) throw new Error('Forbidden: Admin authentication required')
      const res = await createNotionDraft({ config, args })
      return { uiCard: null, toolResult: res }
    }
    case 'admin_trigger_sync': {
      if (!isAdmin) throw new Error('Forbidden: Admin authentication required')
      const res = await triggerKnowledgeSync({ env, clearCache: args.clearCache !== false })
      return { uiCard: null, toolResult: res }
    }
    default:
      return {
        uiCard: null,
        toolResult: { error: `Unknown tool: ${name}` }
      }
  }
}
