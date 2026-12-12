/**
 * /api/copilot/chat 核心流式网关处理器（L0 缓存 -> 混合检索 -> L1/L2 路由 -> L3 限流与日预算熔断）
 */

import { COPILOT_MODELS, PRODUCT_CATALOG, corsHeaders, jsonResponse } from '../constants.js'
import {
  getClientIdentity,
  getCopilotRuntimeConfig,
  sha256Hex,
  verifyAdminSecret
} from '../env.js'
import { embedText, streamGenerateContent } from '../gemini.js'
import { buildAdminSystemPrompt, buildPublicSystemPrompt, ADMIN_TOOL_DECLARATIONS, PUBLIC_TOOL_DECLARATIONS } from '../prompts.js'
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

function sseEvent(event, data) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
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
  const context = body.context && typeof body.context === 'object' ? body.context : {}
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
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent('status', { step: 'quota', text: '今日匿名额度已达上限，已为你准备快速解锁通道' }))
        controller.enqueue(sseEvent('delta', { text: softMessage }))
        controller.enqueue(sseEvent('card', leadCard))
        controller.enqueue(
          sseEvent('done', {
            model: 'quota-gate',
            cache: 'BYPASS',
            budgetMode: 'quota_soft_gate',
            remainingTurns: 0,
            usage: { totalTokens: 0, spendUsd: 0 }
          })
        )
        controller.close()
      }
    })
    return new Response(stream, {
      status: 200,
      headers: { ...headers, 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store' }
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

  const buildL0HitResponse = async cached => {
    const nextQuota = await consumeTurnQuota(rawEnv, identity, config)
    await recordMetricsEvent(rawEnv, {
      chat: true,
      cacheHit: true,
      question: userQuery,
      spendUsd: 0,
      tokens: 0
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

    const hitStream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent('status', { step: 'cache', text: '⚡ 命中高频语义缓存，极速零成本输出中...' }))
        const text = String(cached.answer)
        const stepSize = 28
        for (let i = 0; i < text.length; i += stepSize) {
          controller.enqueue(sseEvent('delta', { text: text.slice(i, i + stepSize) }))
        }
        for (const card of cached.cards || []) {
          controller.enqueue(sseEvent('card', card))
        }
        controller.enqueue(
          sseEvent('done', {
            model: cached.model || COPILOT_MODELS.fast,
            cache: 'HIT',
            matchType: cached.matchType || 'exact',
            budgetMode: 'l0_cache',
            remainingTurns: nextQuota.remaining,
            usage: { totalTokens: 0, promptTokens: 0, outputTokens: 0, spendUsd: 0 }
          })
        )
        controller.close()
      }
    })

    return new Response(hitStream, {
      status: 200,
      headers: {
        ...hitHeaders,
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-store'
      }
    })
  }

  // Layer 0 Fast Path (<50ms, $0.00): Check Exact Cache BEFORE calling embedText!
  if (canCheckL0) {
    const exactCached = await lookupExactSemanticCache(rawEnv, { normHash, scopeKey: 'public' })
    if (exactCached?.answer) {
      return buildL0HitResponse(exactCached)
    }
  }

  // Compute embedding (used for L0 vector semantic cache >= 0.94 & Hybrid RAG)
  let queryVector = null
  const embedKey = routing.activeApiKey || config.geminiFallbackKey || config.geminiPaidKey
  if (embedKey) {
    try {
      queryVector = await embedText({
        apiKey: embedKey,
        text: userQuery,
        taskType: 'RETRIEVAL_QUERY'
      })
    } catch {
      queryVector = null
    }
  }

  // Layer 0 Vector Semantic Cache (>= 0.94 cosine match, $0.00 LLM generation cost)
  if (canCheckL0 && queryVector) {
    const vecCached = await lookupVectorSemanticCache(rawEnv, {
      queryVector,
      scopeKey: 'public'
    })
    if (vecCached?.answer) {
      return buildL0HitResponse(vecCached)
    }
  }

  // Load RAG indexes with strict scope isolation
  const [publicIndex, privateIndex] = await Promise.all([
    loadPublicIndex(rawEnv, request),
    isAdmin ? loadPrivateIndex(rawEnv, true) : Promise.resolve({ chunks: [] })
  ])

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

  const tools = isAdmin ? ADMIN_TOOL_DECLARATIONS : PUBLIC_TOOL_DECLARATIONS
  const initialUserText = context.selectionText
    ? `【读者划选原文】\n> ${String(context.selectionText).slice(0, 450)}\n\n【读者提问】\n${userQuery}`
    : userQuery
  const contents = buildConversationContents(rawMessages.slice(0, -1), initialUserText)

  // If circuit breaker tripped & no fallback API key is available -> offline graceful degradation
  if (!routing.activeApiKey) {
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
    const cbStream = new ReadableStream({
      start(controller) {
        controller.enqueue(sseEvent('status', { step: 'budget', text: '🛡️ 今日公网预算已达安全上限，已开启静态知识护航' }))
        controller.enqueue(sseEvent('delta', { text: offlineText }))
        for (const c of offlineCards) controller.enqueue(sseEvent('card', c))
        controller.enqueue(sseEvent('done', { model: 'circuit-breaker', cache: 'MISS', budgetMode: routing.budgetMode, usage: { totalTokens: 0, spendUsd: 0 } }))
        controller.close()
      }
    })
    return new Response(cbStream, {
      status: 200,
      headers: { ...headers, 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store' }
    })
  }

  const nextQuota = isAdmin ? quotaStatus : await consumeTurnQuota(rawEnv, identity, config)
  const responseHeaders = {
    ...baseHeaders,
    'X-Copilot-Cache': 'MISS',
    'X-Copilot-Model': routing.model,
    'X-Copilot-Remaining-Turns': String(nextQuota.remaining),
    'X-Copilot-Budget-Mode': routing.budgetMode,
    ...(isAdmin ? { 'X-Copilot-Admin': 'active' } : {})
  }

  const runAgentTurns = async emit => {
    const cards = []
    let fullText = ''
    let totalUsage = { promptTokens: 0, outputTokens: 0, cachedTokens: 0, totalTokens: 0, spendUsd: 0 }
    let workingModel = routing.model
    let workingKey = routing.activeApiKey
    const turnContents = [...contents]

    emit('status', {
      step: 'retrieve',
      text: isAdmin
        ? `👑 私人秘书正在联动公开知识库与私有工作台检索（${ragResult.chunks.length} 条片段）...`
        : `🔍 正在检索双站实战内容与工具库（锁定 ${ragResult.chunks.length} 条高相关原稿）...`
    })

    const generationCfg = {
      thinkingConfig: {
        thinkingLevel: isAdmin ? 'MEDIUM' : 'LOW'
      },
      maxOutputTokens: 4096
    }

    for (let round = 0; round < 3; round++) {
      // On public Q&A after round 0 executed tools cleanly, or on final round,
      // omit tools so Gemini immediately writes the complete grounded prose response.
      const roundTools =
        round === 2 || (!isAdmin && round >= 1 && cards.length > 0) ? undefined : tools
      let streamOut
      try {
        streamOut = await streamGenerateContent({
          apiKey: workingKey,
          model: workingModel,
          systemInstruction: systemPrompt,
          contents: turnContents,
          tools: roundTools,
          generationConfig: generationCfg,
          onTextDelta: delta => {
            fullText += delta
            emit('delta', { text: delta })
          }
        })
      } catch (err) {
        // Automatic fallback to free pool key if primary quota hits 429/exhausted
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

      const cost = computeUsageCostUsd(workingModel, streamOut.usageMetadata)
      totalUsage.promptTokens += cost.promptTokens
      totalUsage.outputTokens += cost.outputTokens
      totalUsage.cachedTokens += cost.cachedTokens
      totalUsage.totalTokens += cost.totalTokens
      totalUsage.spendUsd = Math.round((totalUsage.spendUsd + cost.usd) * 1_000_000) / 1_000_000

      if (!streamOut.functionCalls.length) {
        break
      }

      // Preserve exact rawModelParts (including thoughtSignature) before tool responses
      turnContents.push({
        role: 'model',
        parts: streamOut.rawModelParts.length
          ? streamOut.rawModelParts
          : streamOut.functionCalls.map(fc => ({ functionCall: fc }))
      })

      const functionResponseParts = []
      for (const fc of streamOut.functionCalls) {
        emit('status', {
          step: 'tool',
          text: isAdmin ? `🛠️ 正在执行私人秘书工具：${fc.name}...` : `📚 正在组织溯源卡片与交互建议...`
        })
        const execOut = await executeCopilotToolCall({
          name: fc.name,
          args: fc.args || {},
          isAdmin,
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

      turnContents.push({
        role: 'user',
        parts: functionResponseParts
      })
    }

    // If multiple rounds finished all with tool calls and left empty prose, force 1 text-only synthesis turn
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
        const fCost = computeUsageCostUsd(workingModel, finalOut.usageMetadata)
        totalUsage.promptTokens += fCost.promptTokens
        totalUsage.outputTokens += fCost.outputTokens
        totalUsage.cachedTokens += fCost.cachedTokens
        totalUsage.totalTokens += fCost.totalTokens
        totalUsage.spendUsd = Math.round((totalUsage.spendUsd + fCost.usd) * 1_000_000) / 1_000_000
      } catch {
        // fall through to deterministic fallback below
      }
    }

    // Guarantee grounded UI cards when public RAG cited real content or commercial/product intent hit
    if (!isAdmin) {
      if (!cards.some(c => c.type === 'citation') && ragResult.citations.length > 0) {
        const fallbackCitations = {
          type: 'citation',
          citations: ragResult.citations.slice(0, 3)
        }
        cards.push(fallbackCitations)
        emit('card', fallbackCitations)
      }
      if (routing.isCommercial && !cards.some(c => c.type === 'lead_capture')) {
        const leadCard = {
          type: 'lead_capture',
          presetDirection: /建站|官网|notionnext/i.test(userQuery) ? '商业建站与IP系统' : 'AI工作流顾问',
          suggestedPainPoint: userQuery.slice(0, 180),
          reason: '如果你需要针对自身场景做 1v1 落地方案或官网/工作流定制评估，欢迎留下联系方式与 Tangly 对接。'
        }
        cards.push(leadCard)
        emit('card', leadCard)
      } else if (!cards.some(c => c.type === 'product_bridge')) {
        const matchedProdIds = extractProductMatches(`${userQuery}\n${fullText}`)
        if (matchedProdIds.length > 0 && /(主站|工具|starter|risk\s*lab|tangly\s*seo|体验|项目)/i.test(`${userQuery}\n${fullText}`)) {
          const products = PRODUCT_CATALOG.filter(p => matchedProdIds.includes(p.id)).slice(0, 2)
          if (products.length > 0) {
            const pCard = {
              type: 'product_bridge',
              reason: '主站在线实战工具直达入口',
              products
            }
            cards.push(pCard)
            emit('card', pCard)
          }
        }
      }
    }

    // Tool-only empty text safeguard (ONLY after cards resolved, never cached in L0)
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
      question: isAdmin ? '' : userQuery
    })

    // Cache public first-turn answer into L0 ONLY when real grounded prose was generated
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

    return { text: fullText, cards, usage: totalUsage, model: workingModel }
  }

  if (!shouldStream) {
    try {
      const collector = []
      const res = await runAgentTurns((evt, data) => collector.push({ evt, data }))
      return jsonResponse(
        {
          text: res.text,
          cards: res.cards,
          usage: res.usage,
          model: res.model,
          cache: 'MISS',
          remainingTurns: nextQuota.remaining,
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

  const stream = new ReadableStream({
    async start(controller) {
      const emit = (evt, data) => controller.enqueue(sseEvent(evt, data))
      try {
        const res = await runAgentTurns(emit)
        emit('done', {
          model: res.model,
          cache: 'MISS',
          budgetMode: routing.budgetMode,
          remainingTurns: nextQuota.remaining,
          usage: res.usage,
          isAdmin
        })
      } catch (err) {
        emit('error', { message: `推演遇到临时波动：${err.message}` })
      } finally {
        controller.close()
      }
    }
  })

  return new Response(stream, {
    status: 200,
    headers: {
      ...responseHeaders,
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store'
    }
  })
}
