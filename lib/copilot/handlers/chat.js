/**
 * /api/copilot/chat 核心流式网关处理器（TransformStream 即刻建连 + 公开单轮直出 + 私人秘书多轮工具调用）
 * 分层：L0 缓存 -> 并发 Embedding/索引 + 混合检索 -> L1 gemini-4-hydrogen / L2 gemini-4-neon -> L3 限流与日预算熔断
 */

import { COPILOT_MODELS, PRODUCT_CATALOG, corsHeaders, jsonResponse } from '../constants.js'
import {
  getClientIdentity,
  getCopilotRuntimeConfig,
  normalizeEnv,
  sha256Hex,
  verifyAdminSecret
} from '../env.js'
import { embedText, streamGenerateContent } from '../gemini.js'
import {
  ADMIN_TOOL_DECLARATIONS,
  buildAdminSystemPrompt,
  buildPublicSystemPrompt
} from '../prompts.js'
import { retrieveHybridChunks } from '../retriever.js'
import { decideRouting } from '../router.js'
import {
  computeUsageCostUsd,
  consumeTurnQuota,
  getQuotaStatus,
  loadPrivateIndex,
  loadPublicIndex,
  lookupExactSemanticCache,
  lookupVectorSemanticCache,
  normalizeQueryText,
  recordMetricsEvent,
  saveSemanticCache
} from '../storage.js'
import { executeCopilotToolCall } from '../tools.js'

const encoder = new TextEncoder()

export const SSE_HEADERS = {
  'content-type': 'text/event-stream; charset=utf-8',
  'cache-control': 'no-cache, no-store, no-transform',
  'x-accel-buffering': 'no'
}

const META_OPEN = '<!--TC_META:'
const META_CLOSE = '-->'
const LEAD_DIRECTION_OPTIONS = new Set([
  'AI工作流顾问',
  '商业建站与IP系统',
  '交易风控交流',
  '其他合作'
])

function sseEvent(event, data) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

/**
 * 纯 indexOf 扫描的流式尾标剥离器：
 * 正常正文零延迟逐块直通；仅当末尾出现 `<!--TC_META:` 前缀（最多 11 字符）或进入尾标区时暂存，
 * flush() 时解析 JSON 元信息并丢弃注释框，确保不触发 HTML 清洗正则风险且不泄露原始标记。
 */
export function createMetaStrippingEmitter(onVisibleDelta) {
  let pending = ''
  let inMeta = false
  let metaBuf = ''

  const findTrailingPrefixLen = str => {
    const maxLen = Math.min(str.length, META_OPEN.length - 1)
    for (let len = maxLen; len >= 1; len--) {
      if (META_OPEN.startsWith(str.slice(str.length - len))) {
        return len
      }
    }
    return 0
  }

  return {
    push(chunk) {
      const piece = String(chunk || '')
      if (!piece) return
      if (inMeta) {
        metaBuf += piece
        return
      }
      const combined = pending + piece
      pending = ''
      const openIdx = combined.indexOf(META_OPEN)
      if (openIdx !== -1) {
        if (openIdx > 0 && onVisibleDelta) {
          onVisibleDelta(combined.slice(0, openIdx))
        }
        inMeta = true
        metaBuf = combined.slice(openIdx)
        return
      }
      const tailLen = findTrailingPrefixLen(combined)
      const safeEnd = combined.length - tailLen
      if (safeEnd > 0 && onVisibleDelta) {
        onVisibleDelta(combined.slice(0, safeEnd))
      }
      pending = tailLen > 0 ? combined.slice(safeEnd) : ''
    },
    flush() {
      let meta = null
      if (!inMeta) {
        if (pending && onVisibleDelta) {
          onVisibleDelta(pending)
        }
        pending = ''
        return { meta: null }
      }

      const startIdx = metaBuf.indexOf(META_OPEN)
      const endIdx =
        startIdx !== -1 ? metaBuf.indexOf(META_CLOSE, startIdx + META_OPEN.length) : -1
      if (startIdx !== -1 && endIdx !== -1) {
        const rawJson = metaBuf.slice(startIdx + META_OPEN.length, endIdx).trim()
        try {
          const parsed = JSON.parse(rawJson)
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            meta = parsed
          }
        } catch {
          meta = null
        }
        const trailing = metaBuf.slice(endIdx + META_CLOSE.length)
        if (trailing.trim() && onVisibleDelta) {
          onVisibleDelta(trailing)
        }
      }
      inMeta = false
      metaBuf = ''
      pending = ''
      return { meta }
    }
  }
}

/**
 * 根据回答正文中的 [1] [2] 编号从真实检索切片中映射防幻觉溯源卡片，未命中则回退 Top citations。
 */
export function selectCitationsFromProse(fullText, chunks = [], fallbackCitations = []) {
  const seen = new Set()
  const out = []
  const matches = String(fullText || '').matchAll(/\[(\d+)\]/g)
  for (const m of matches) {
    const idx = Number(m[1]) - 1
    if (idx < 0 || idx >= chunks.length) continue
    const chunk = chunks[idx]
    if (!chunk?.url || chunk.scope === 'private_admin') continue
    const normUrl = String(chunk.url).replace(/\/+$/, '')
    if (seen.has(normUrl)) continue
    seen.add(normUrl)
    out.push({
      title: chunk.title || 'Tangly 实战笔记',
      url: chunk.url,
      summary: chunk.summary || '',
      category: chunk.category || chunk.sourceType || '精选文章'
    })
    if (out.length >= 3) break
  }

  if (out.length === 0 && Array.isArray(fallbackCitations) && fallbackCitations.length > 0) {
    return fallbackCitations.slice(0, 3).map(r => ({
      title: r.title,
      url: r.url,
      summary: r.summary || '',
      category: r.category || '精选文章'
    }))
  }
  return out
}

function buildConversationContents(history = [], latestQuery = '') {
  const contents = []
  const recent = Array.isArray(history) ? history.slice(-8) : []
  for (const msg of recent) {
    if (!msg) continue
    const role = msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user'
    const text = String(msg.text || msg.content || '').trim()
    if (!text) continue
    contents.push({ role, parts: [{ text: text.slice(0, 2000) }] })
  }
  const cleanLatest = String(latestQuery || '').trim()
  if (cleanLatest) {
    const last = contents[contents.length - 1]
    if (!last || last.role !== 'user' || last.parts[0].text !== cleanLatest) {
      contents.push({ role: 'user', parts: [{ text: cleanLatest.slice(0, 2500) }] })
    }
  }
  return contents
}

function formatChunksForPrompt(chunks = []) {
  return chunks
    .map((c, idx) => {
      const prefix = c.scope === 'private_admin' ? `[私有草稿:${c.status || 'Draft'}] ` : ''
      return `[${idx + 1}] ${prefix}《${c.title}》 (${c.category || c.sourceType || 'note'})\nURL: ${c.url}\n片段:\n${c.text}`
    })
    .join('\n\n---\n\n')
}

function buildCacheKeySource(normQuery, context = {}) {
  const hasPostPointer = /(这篇文章|本文|这段|上面|作者在文中|当前文章)/.test(normQuery)
  if (hasPostPointer && (context.currentPostId || context.currentSlug)) {
    return `${context.currentPostId || context.currentSlug}::${normQuery}`
  }
  return normQuery
}

function textContainsDomain(text, rootDomain) {
  const matches = String(text || '').match(/https?:\/\/[^\s"'<>]+/gi) || []
  const target = String(rootDomain || '').toLowerCase()
  for (const raw of matches) {
    try {
      const host = new URL(raw).hostname.toLowerCase()
      if (host === target || host.endsWith(`.${target}`)) return true
    } catch {
      // ignore invalid URL token
    }
  }
  return false
}

function extractProductMatches(text = '') {
  const lower = String(text || '').toLowerCase()
  const matchedIds = []
  if (lower.includes('starter') || lower.includes('脚手架') || lower.includes('建站')) {
    matchedIds.push('tangly-starter')
  }
  if (lower.includes('risk') || lower.includes('交易') || lower.includes('风控')) {
    matchedIds.push('tangly-risk-lab')
  }
  if (lower.includes('seo') || lower.includes('搜索')) {
    matchedIds.push('tangly-seo')
  }
  if (lower.includes('主站') || lower.includes('工具') || textContainsDomain(text, 'tangly1024.com')) {
    if (!matchedIds.includes('main-site')) matchedIds.unshift('main-site')
  }
  return matchedIds.slice(0, 3)
}

function createImmediateSseResponse(headers, runStream) {
  const { readable, writable } = new TransformStream()
  const writer = writable.getWriter()
  let writeQueue = Promise.resolve()

  const enqueueRaw = bytes => {
    writeQueue = writeQueue.then(() => writer.write(bytes)).catch(() => {})
    return writeQueue
  }
  const emit = (evt, data) => enqueueRaw(sseEvent(evt, data))

  const execute = async () => {
    try {
      await runStream({ emit, enqueueRaw })
    } catch (err) {
      emit('error', { message: `推演遇到临时波动：${err?.message || '请稍后重试'}` })
    } finally {
      await writeQueue
      await writer.close().catch(() => {})
    }
  }
  void execute()

  return new Response(readable, {
    status: 200,
    headers: {
      ...headers,
      ...SSE_HEADERS
    }
  })
}

function resolvePublicCards({
  userQuery,
  fullText,
  ragResult,
  routing,
  meta
}) {
  const cards = []
  const citations = selectCitationsFromProse(fullText, ragResult.chunks, ragResult.citations)
  if (citations.length > 0) {
    cards.push({ type: 'citation', citations })
  }

  const metaLead = meta?.lead && typeof meta.lead === 'object' ? meta.lead : null
  if (routing.isCommercial || metaLead) {
    const rawDir = String(metaLead?.direction || '').trim()
    const presetDirection = LEAD_DIRECTION_OPTIONS.has(rawDir)
      ? rawDir
      : /建站|官网|notionnext/i.test(userQuery)
        ? '商业建站与IP系统'
        : 'AI工作流顾问'
    const painPoint = String(metaLead?.painPoint || userQuery).slice(0, 180)
    cards.push({
      type: 'lead_capture',
      presetDirection,
      suggestedPainPoint: painPoint,
      reason: '如果你需要针对自身场景做 1v1 落地方案或官网/工作流定制评估，欢迎留下联系方式与 Tangly 对接。'
    })
  }

  const metaProdIds = Array.isArray(meta?.products)
    ? meta.products.map(p => String(p || '').trim().toLowerCase()).filter(Boolean)
    : []
  const regexProdIds = /(主站|工具|starter|risk\s*lab|tangly\s*seo|体验|项目|产品)/i.test(`${userQuery}\n${fullText}`)
    ? extractProductMatches(`${userQuery}\n${fullText}`)
    : []

  const mergedIds = []
  for (const id of [...metaProdIds, ...regexProdIds]) {
    if (!mergedIds.includes(id)) mergedIds.push(id)
  }
  const products = mergedIds
    .map(id => PRODUCT_CATALOG.find(p => p.id === id))
    .filter(Boolean)
    .slice(0, 3)

  if (products.length > 0 && (metaProdIds.length > 0 || !cards.some(c => c.type === 'lead_capture'))) {
    cards.push({
      type: 'product_bridge',
      reason: '主站在线实战工具直达入口',
      products
    })
  }

  return cards
}

export async function handleChatRequest(request, rawEnv) {
  const baseHeaders = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: baseHeaders })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers: baseHeaders })
  }

  let body = {}
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, { status: 400, headers: baseHeaders })
  }

  const config = getCopilotRuntimeConfig(rawEnv)
  const adminAuth = await verifyAdminSecret(request, rawEnv, body)

  // Strict admin request gate: requesting admin mode or supplying a wrong secret MUST reject 401/403
  if ((adminAuth.provided && !adminAuth.isAdmin) || (body.mode === 'admin' && !adminAuth.isAdmin)) {
    return jsonResponse(
      {
        error:
          adminAuth.reason === 'invalid_secret'
            ? '管理员口令错误，已拒绝私人秘书权限访问。'
            : '需要有效的 COPILOT_ADMIN_SECRET 才可访问私人秘书模态与私有草稿/账单数据。'
      },
      { status: adminAuth.provided ? 403 : 401, headers: baseHeaders }
    )
  }

  const isAdmin = adminAuth.isAdmin === true
  const rawMessages = Array.isArray(body.messages) ? body.messages : []
  const lastUserMsg = [...rawMessages].reverse().find(m => m && m.role === 'user')
  const userQuery = String(body.query || lastUserMsg?.text || lastUserMsg?.content || '').trim()

  if (!userQuery) {
    return jsonResponse({ error: '请输入有效的问题内容' }, { status: 400, headers: baseHeaders })
  }
  if (userQuery.length > 3500) {
    return jsonResponse({ error: '单次输入过长，请精简至 3500 字以内。' }, { status: 413, headers: baseHeaders })
  }

  const shouldStream = body.stream !== false && new URL(request.url).searchParams.get('stream') !== 'false'
  const envMap = normalizeEnv(rawEnv)
  const siteMode = String(envMap.NEXT_PUBLIC_SITE_MODE || '').toLowerCase()
  const context = body.context && typeof body.context === 'object' ? body.context : {}
  const rawSourceUrl = String(context.sourceUrl || request.headers.get('referer') || '')
  let detectedHost = ''
  try {
    detectedHost = rawSourceUrl ? new URL(rawSourceUrl).hostname.toLowerCase() : ''
  } catch {}
  const sourceSite = ['blog', 'seo', 'starter'].includes(String(context.sourceSite || '').toLowerCase())
    ? String(context.sourceSite).toLowerCase()
    : detectedHost === 'seo.tangly1024.com'
      ? 'seo'
      : detectedHost === 'starter.tangly1024.com'
        ? 'starter'
        : ['blog', 'seo', 'starter'].includes(siteMode)
          ? siteMode
          : 'blog'
  const identity = await getClientIdentity(request, body)
  const quotaStatus = isAdmin
    ? { unlocked: true, limit: 9999, used: 0, remaining: 9999, exceeded: false }
    : await getQuotaStatus(rawEnv, identity, config)

  // Layer 3 Soft Quota Gate (no 429 crash, gracefully offer unlock card)
  if (!isAdmin && quotaStatus.exceeded) {
    const softMessage = `今日免费深度对话额度（${quotaStatus.limit} 轮）已用完啦 ☕\n\n为了避免公网 API 被刷爆，匿名访客每天限额 ${quotaStatus.limit} 轮深度推演。你可以直接在下方卡片留下邮箱或微信，**原地立即解锁至每日 ${config.unlockedDailyTurns} 轮额度**，或直接附上你的需求，由 Tangly 本人带着上下文和你 1v1 对接。`
    const leadCard = {
      type: 'lead_capture',
      presetDirection: 'AI工作流顾问',
      suggestedPainPoint: userQuery.slice(0, 180),
      reason: `填写邮箱/微信即可立即解锁每日 ${config.unlockedDailyTurns} 轮额度，或预约 Tangly 1v1 对接`
    }
    const headers = {
      ...baseHeaders,
      'X-Copilot-Cache': 'BYPASS',
      'X-Copilot-Model': 'quota-gate',
      'X-Copilot-Remaining-Turns': '0',
      'X-Copilot-Budget-Mode': 'quota_soft_gate'
    }
    if (!shouldStream) {
      return jsonResponse({ text: softMessage, cards: [leadCard], quota: quotaStatus }, { headers })
    }
    return createImmediateSseResponse(headers, ({ emit }) => {
      emit('status', { step: 'quota', text: '今日匿名额度已达上限，已为你准备快速解锁通道' })
      for (let i = 0; i < softMessage.length; i += 24) {
        emit('delta', { text: softMessage.slice(i, i + 24) })
      }
      emit('card', leadCard)
      emit('done', {
        model: 'quota-gate',
        cache: 'BYPASS',
        budgetMode: 'quota_soft_gate',
        remainingTurns: 0,
        usage: { totalTokens: 0, spendUsd: 0 }
      })
    })
  }

  const routing = await decideRouting({
    env: rawEnv,
    config,
    query: userQuery,
    history: rawMessages.slice(0, -1),
    isAdmin,
    quotaStatus
  })

  const normQuery = normalizeQueryText(userQuery)
  const cacheSeed = buildCacheKeySource(normQuery, context)
  const normHash = await sha256Hex(cacheSeed)

  const canCheckL0 =
    !isAdmin &&
    rawMessages.filter(m => m?.role === 'user').length <= 1 &&
    !context.selectionText

  const streamCachedChunks = (emit, answerText = '') => {
    const text = String(answerText)
    const stepSize = 18
    for (let i = 0; i < text.length; i += stepSize) {
      emit('delta', { text: text.slice(i, i + stepSize) })
    }
  }

  const buildL0HitResponse = async (cached, preConsumedQuota = null) => {
    // 命中缓存不消耗额度、不写 KV 配额/指标，仅记内存与日志（0 次 KV put）
    const nextQuota = preConsumedQuota || quotaStatus
    void recordMetricsEvent(rawEnv, {
      chat: true,
      cacheHit: true,
      question: userQuery,
      spendUsd: 0,
      tokens: 0,
      sourceSite
    })

    const hitHeaders = {
      ...baseHeaders,
      'X-Copilot-Cache': 'HIT',
      'X-Copilot-Model': cached.model || COPILOT_MODELS.fast,
      'X-Copilot-Remaining-Turns': String(nextQuota.remaining),
      'X-Copilot-Budget-Mode': 'l0_cache'
    }

    if (!shouldStream) {
      return jsonResponse(
        {
          text: cached.answer,
          cards: cached.cards || [],
          cache: 'HIT',
          matchType: cached.matchType || 'exact',
          usage: { totalTokens: 0, spendUsd: 0 },
          remainingTurns: nextQuota.remaining
        },
        { headers: hitHeaders }
      )
    }

    return createImmediateSseResponse(hitHeaders, ({ emit, enqueueRaw }) => {
      enqueueRaw(encoder.encode(': connected\n\n'))
      emit('status', { step: 'cache', text: '⚡ 命中高频语义缓存，极速零成本输出中...' })
      streamCachedChunks(emit, cached.answer)
      for (const card of cached.cards || []) {
        emit('card', card)
      }
      emit('done', {
        model: cached.model || COPILOT_MODELS.fast,
        cache: 'HIT',
        matchType: cached.matchType || 'exact',
        budgetMode: 'l0_cache',
        remainingTurns: nextQuota.remaining,
        usage: { totalTokens: 0, promptTokens: 0, outputTokens: 0, spendUsd: 0 }
      })
    })
  }

  // Layer 0 Fast Path (<50ms, $0.00): Check Exact Cache BEFORE calling embedText!
  if (canCheckL0) {
    const exactCached = await lookupExactSemanticCache(rawEnv, { normHash, scopeKey: 'public' })
    if (exactCached?.answer) {
      return buildL0HitResponse(exactCached)
    }
  }

  // Offline circuit breaker safeguard if no active key exists
  if (!routing.activeApiKey) {
    const publicIndex = await loadPublicIndex(rawEnv, request)
    const ragResult = retrieveHybridChunks({
      query: context.selectionText ? `${userQuery}\n${context.selectionText}` : userQuery,
      queryVector: null,
      publicChunks: publicIndex.chunks || [],
      privateChunks: [],
      allowPrivateAdmin: false,
      currentPostId: context.currentPostId || '',
      currentSlug: context.currentSlug || '',
      currentCategory: context.currentCategory || '',
      topK: 5,
      maxTokensBudget: 2400
    })
    const offlineText = `当前站点今日公开 AI 调用已触及每日安全预算上限（$${config.dailyBudgetUsd}），已自动切换至省流护航模式。\n\n以下为你精准匹配到的双站相关资料，你也可以直接通过下方预约卡留下联系方式与 Tangly 对接：`
    const offlineCards = []
    if (ragResult.citations.length) {
      offlineCards.push({ type: 'citation', citations: ragResult.citations.slice(0, 3) })
    }
    offlineCards.push({
      type: 'lead_capture',
      presetDirection: routing.isCommercial ? '商业建站与IP系统' : 'AI工作流顾问',
      suggestedPainPoint: userQuery.slice(0, 180),
      reason: '预算保护触发期间，欢迎留下联系方式由 Tangly 直接沟通'
    })
    const headers = {
      ...baseHeaders,
      'X-Copilot-Cache': 'MISS',
      'X-Copilot-Model': 'circuit-breaker',
      'X-Copilot-Budget-Mode': routing.budgetMode,
      'X-Copilot-Remaining-Turns': String(quotaStatus.remaining)
    }
    if (!shouldStream) {
      return jsonResponse({ text: offlineText, cards: offlineCards }, { headers })
    }
    return createImmediateSseResponse(headers, ({ emit }) => {
      emit('status', { step: 'budget', text: '🛡️ 今日公网预算已达安全上限，已开启静态知识护航' })
      streamCachedChunks(emit, offlineText)
      for (const c of offlineCards) emit('card', c)
      emit('done', {
        model: 'circuit-breaker',
        cache: 'MISS',
        budgetMode: routing.budgetMode,
        usage: { totalTokens: 0, spendUsd: 0 }
      })
    })
  }

  const nextQuota = quotaStatus
  const responseHeaders = {
    ...baseHeaders,
    'X-Copilot-Cache': 'MISS',
    'X-Copilot-Model': routing.model,
    'X-Copilot-Remaining-Turns': String(nextQuota.remaining),
    'X-Copilot-Budget-Mode': routing.budgetMode,
    ...(isAdmin ? { 'X-Copilot-Admin': 'active' } : {})
  }

  const runLivePipeline = async emit => {
    const embedKey = routing.activeApiKey || config.geminiFallbackKey || config.geminiPaidKey
    const initialUserText = context.selectionText
      ? `【读者划选原文】\n> ${String(context.selectionText).slice(0, 450)}\n\n【读者提问】\n${userQuery}`
      : userQuery
    const contents = buildConversationContents(rawMessages.slice(0, -1), initialUserText)

    emit('status', {
      step: 'retrieve',
      text: isAdmin
        ? '👑 正在并行加载公开与私有草稿知识库...'
        : '🔍 正在检索双站实战内容与工具库...'
    })

    // Parallelize embedding + index loading inside opened SSE stream
    const [queryVector, publicIndex, privateIndex] = await Promise.all([
      embedKey
        ? embedText({
            apiKey: embedKey,
            text: userQuery,
            taskType: 'RETRIEVAL_QUERY'
          }).catch(() => null)
        : Promise.resolve(null),
      loadPublicIndex(rawEnv, request),
      isAdmin ? loadPrivateIndex(rawEnv, true) : Promise.resolve({ chunks: [] })
    ])

    // Layer 0 Vector Semantic Cache (>= 0.94 cosine match, $0.00 LLM generation cost)
    if (canCheckL0 && queryVector) {
      const vecCached = await lookupVectorSemanticCache(rawEnv, {
        queryVector,
        scopeKey: 'public'
      })
      if (vecCached?.answer) {
        await recordMetricsEvent(rawEnv, {
          chat: true,
          cacheHit: true,
          question: userQuery,
          spendUsd: 0,
          tokens: 0,
          sourceSite
        })
        emit('status', { step: 'cache', text: '⚡ 命中语义相似度缓存，极速零成本输出中...' })
        streamCachedChunks(emit, vecCached.answer)
        for (const card of vecCached.cards || []) {
          emit('card', card)
        }
        return {
          text: vecCached.answer,
          cards: vecCached.cards || [],
          usage: { totalTokens: 0, promptTokens: 0, outputTokens: 0, spendUsd: 0 },
          model: vecCached.model || COPILOT_MODELS.fast,
          cache: 'HIT',
          matchType: vecCached.matchType || 'semantic',
          remainingTurns: nextQuota.remaining
        }
      }
    }

    // 确认未命中任何 L0 缓存、即将调用 LLM 时，才扣减 1 次配额（至多 1 次 KV put）
    const activeQuota = isAdmin ? quotaStatus : await consumeTurnQuota(rawEnv, identity, config)

    const ragResult = retrieveHybridChunks({
      query: context.selectionText ? `${userQuery}\n${context.selectionText}` : userQuery,
      queryVector,
      publicChunks: publicIndex.chunks || [],
      privateChunks: isAdmin ? privateIndex.chunks || [] : [],
      allowPrivateAdmin: isAdmin,
      currentPostId: context.currentPostId || '',
      currentSlug: context.currentSlug || '',
      currentCategory: context.currentCategory || '',
      topK: 5,
      maxTokensBudget: 2400
    })

    emit('status', {
      step: 'generate',
      text: isAdmin
        ? `👑 已锁定 ${ragResult.chunks.length} 条参考片段，私人秘书正在推演...`
        : `📚 已锁定 ${ragResult.chunks.length} 条高相关原稿，正在实时生成...`
    })

    const systemPrompt = isAdmin
      ? buildAdminSystemPrompt({
          offers: config.offers,
          retrievedContextText: formatChunksForPrompt(ragResult.chunks)
        })
      : buildPublicSystemPrompt({
          brandName: config.brandName,
          offers: config.offers,
          currentPostContext: context.currentTitle ? context : null,
          retrievedContextText: formatChunksForPrompt(ragResult.chunks)
        })

    const cards = []
    let fullText = ''
    const totalUsage = { promptTokens: 0, outputTokens: 0, cachedTokens: 0, totalTokens: 0, spendUsd: 0 }
    let workingModel = routing.model
    let workingKey = routing.activeApiKey
    const addUsageCost = usageMetadata => {
      const cost = computeUsageCostUsd(workingModel, usageMetadata)
      totalUsage.promptTokens += cost.promptTokens
      totalUsage.outputTokens += cost.outputTokens
      totalUsage.cachedTokens += cost.cachedTokens
      totalUsage.totalTokens += cost.totalTokens
      totalUsage.spendUsd = Math.round((totalUsage.spendUsd + cost.usd) * 1_000_000) / 1_000_000
    }

    if (!isAdmin) {
      // Single-turn direct streaming for public visitors (zero Round-0 functionCall blocking!)
      const stripper = createMetaStrippingEmitter(delta => {
        fullText += delta
        emit('delta', { text: delta })
      })

      const callPublicStream = async (apiKey, model, thinkingLevel = 'LOW') =>
        streamGenerateContent({
          apiKey,
          model,
          systemInstruction: systemPrompt,
          contents,
          tools: undefined,
          generationConfig: {
            thinkingConfig: { thinkingLevel },
            maxOutputTokens: 4096
          },
          onThinkingStart: () => {
            emit('status', { step: 'thinking', text: '💭 正在快速组织要点，即将开始输出...' })
          },
          onTextDelta: chunk => {
            stripper.push(chunk)
          }
        })

      let streamOut
      try {
        streamOut = await callPublicStream(workingKey, workingModel, 'LOW')
      } catch (err) {
        if (config.geminiFallbackKey && workingKey !== config.geminiFallbackKey) {
          workingKey = config.geminiFallbackKey
          workingModel = COPILOT_MODELS.fast
          emit('status', { step: 'fallback', text: '⚡ 主通道限流，正在自动切换备用通道继续推演...' })
          streamOut = await callPublicStream(workingKey, workingModel, 'LOW')
        } else {
          throw err
        }
      }

      addUsageCost(streamOut.usageMetadata)
      const { meta } = stripper.flush()
      const resolvedCards = resolvePublicCards({
        userQuery,
        fullText,
        ragResult,
        routing,
        meta
      })
      for (const c of resolvedCards) {
        cards.push(c)
        emit('card', c)
      }
    } else {
      // Private Chief of Staff mode preserves multi-turn real Admin Tool Calling
      const tools = ADMIN_TOOL_DECLARATIONS
      const turnContents = [...contents]
      const generationCfg = {
        thinkingConfig: { thinkingLevel: 'MEDIUM' },
        maxOutputTokens: 4096
      }

      for (let round = 0; round < 3; round++) {
        const roundTools = round === 2 ? undefined : tools
        let streamOut
        try {
          streamOut = await streamGenerateContent({
            apiKey: workingKey,
            model: workingModel,
            systemInstruction: systemPrompt,
            contents: turnContents,
            tools: roundTools,
            generationConfig: generationCfg,
            onThinkingStart: () => {
              emit('status', { step: 'thinking', text: '💭 私人秘书正在综合数据并规划调用...' })
            },
            onTextDelta: delta => {
              fullText += delta
              emit('delta', { text: delta })
            }
          })
        } catch (err) {
          if (config.geminiFallbackKey && workingKey !== config.geminiFallbackKey) {
            workingKey = config.geminiFallbackKey
            workingModel = COPILOT_MODELS.fast
            emit('status', { step: 'fallback', text: '⚡ 主通道限流，正在自动切换备用通道继续推演...' })
            streamOut = await streamGenerateContent({
              apiKey: workingKey,
              model: workingModel,
              systemInstruction: systemPrompt,
              contents: turnContents,
              tools: roundTools,
              generationConfig: { thinkingConfig: { thinkingLevel: 'LOW' }, maxOutputTokens: 4096 },
              onTextDelta: delta => {
                fullText += delta
                emit('delta', { text: delta })
              }
            })
          } else {
            throw err
          }
        }

        addUsageCost(streamOut.usageMetadata)
        if (!streamOut.functionCalls.length) break

        turnContents.push({
          role: 'model',
          parts: streamOut.rawModelParts.length
            ? streamOut.rawModelParts
            : streamOut.functionCalls.map(fc => ({ functionCall: fc }))
        })

        const functionResponseParts = []
        for (const fc of streamOut.functionCalls) {
          emit('status', { step: 'tool', text: `🛠️ 正在执行私人秘书工具：${fc.name}...` })
          const execOut = await executeCopilotToolCall({
            name: fc.name,
            args: fc.args || {},
            isAdmin: true,
            env: rawEnv,
            config,
            request,
            retrievedCitations: ragResult.citations,
            publicPosts: publicIndex.posts || []
          })
          if (execOut.uiCard) {
            cards.push(execOut.uiCard)
            emit('card', execOut.uiCard)
          }
          functionResponseParts.push({
            functionResponse: {
              name: fc.name,
              response: execOut.toolResult
            }
          })
        }
        turnContents.push({ role: 'user', parts: functionResponseParts })
      }

      if (!fullText.trim() && turnContents.length > contents.length) {
        try {
          const finalOut = await streamGenerateContent({
            apiKey: workingKey,
            model: workingModel,
            systemInstruction: systemPrompt,
            contents: turnContents,
            tools: undefined,
            generationConfig: { thinkingConfig: { thinkingLevel: 'LOW' }, maxOutputTokens: 4096 },
            onTextDelta: delta => {
              fullText += delta
              emit('delta', { text: delta })
            }
          })
          addUsageCost(finalOut.usageMetadata)
        } catch {
          // fall through to safeguard below
        }
      }
    }

    let usedEmergencyFallback = false
    if (!fullText.trim()) {
      usedEmergencyFallback = true
      const hasLead = cards.some(c => c.type === 'lead_capture')
      const hasProduct = cards.some(c => c.type === 'product_bridge')
      const hasCitation = cards.some(c => c.type === 'citation')
      const summaryLines = []
      if (hasCitation) summaryLines.push('已为你整理相关博客原文与深度复盘参考，点击下方溯源卡片即可直达全文。')
      if (hasProduct) summaryLines.push('同时已附上主站对应的在线工具入口，方便你直接体验验证。')
      if (hasLead) summaryLines.push('如需针对你的业务场景进一步对接，欢迎在下方卡片留下微信或邮箱。')
      if (isAdmin && !summaryLines.length) summaryLines.push('已完成指令调用，核心结果已在后台工具回传并归档。')
      if (!summaryLines.length) summaryLines.push('已为你完成知识库检索与整理，欢迎继续追问任何细节。')
      const fallbackText = summaryLines.join('\n\n')
      fullText = fallbackText
      emit('delta', { text: fallbackText })
    }

    await recordMetricsEvent(rawEnv, {
      chat: true,
      cacheHit: false,
      model: workingModel,
      tokens: totalUsage.totalTokens,
      spendUsd: totalUsage.spendUsd,
      question: isAdmin ? '' : userQuery,
      sourceSite
    })

    // Cache public first-turn clean prose + final cards into L0
    if (canCheckL0 && !usedEmergencyFallback && fullText.trim().length >= 40 && totalUsage.totalTokens > 0) {
      await saveSemanticCache(rawEnv, {
        normHash,
        queryText: userQuery,
        queryVector,
        scopeKey: 'public',
        payload: {
          answer: fullText,
          cards,
          model: workingModel,
          cachedAt: new Date().toISOString()
        }
      })
    }

    return {
      text: fullText,
      cards,
      usage: totalUsage,
      model: workingModel,
      cache: 'MISS',
      remainingTurns: activeQuota.remaining
    }
  }

  if (!shouldStream) {
    try {
      const collector = []
      const res = await runLivePipeline((evt, data) => collector.push({ evt, data }))
      return jsonResponse(
        {
          text: res.text,
          cards: res.cards,
          usage: res.usage,
          model: res.model,
          cache: res.cache || 'MISS',
          remainingTurns: res.remainingTurns ?? nextQuota.remaining,
          budgetMode: routing.budgetMode
        },
        { headers: responseHeaders }
      )
    } catch (err) {
      return jsonResponse(
        { error: `请求处理异常：${err.message}` },
        { status: 502, headers: responseHeaders }
      )
    }
  }

  return createImmediateSseResponse(responseHeaders, async ({ emit, enqueueRaw }) => {
    enqueueRaw(encoder.encode(': connected\n\n'))
    const res = await runLivePipeline(emit)
    emit('done', {
      model: res.model,
      cache: res.cache || 'MISS',
      ...(res.matchType ? { matchType: res.matchType } : {}),
      budgetMode: res.cache === 'HIT' ? 'l0_cache' : routing.budgetMode,
      remainingTurns: res.remainingTurns ?? nextQuota.remaining,
      usage: res.usage,
      isAdmin
    })
  })
}
