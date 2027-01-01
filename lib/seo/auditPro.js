/**
 * $9.9 付费深度诊断与定制修复代码包流式生成引擎（接入共用日预算硬熔断池）
 */

import { COPILOT_MODELS, STARTER_BASE_URL, corsHeaders, jsonResponse } from '../copilot/constants.js'
import { getCopilotRuntimeConfig, sha256Hex, verifyAdminSecret } from '../copilot/env.js'
import { streamGenerateContent } from '../copilot/gemini.js'
import {
  computeUsageCostUsd,
  edgeCacheGetJson,
  getDailyMetrics,
  kvGetJson,
  kvPutJson,
  recordMetricsEvent
} from '../copilot/storage.js'
import { runFreeAudit } from './auditFree.js'

const encoder = new TextEncoder()

function sseEvent(event, data) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

function buildProAuditPrompt(snapshot) {
  return `你是一位精通 Next.js / Cloudflare Pages 技术 SEO、大模型可见度（GEO / llms.txt）与独立站转化漏斗的资深架构师。
站长/客户刚刚付费解锁了针对以下真实抓包快照的深度修复交付包，请严格结合快照事实输出**可直接复制上线**的 Markdown 完整交付包（使用简体中文，硬核克制、无废话）。

【目标站点实时抓取快照】
- 目标 URL：${snapshot.targetUrl}
- 网站标题：${snapshot.title || '（缺失）'}
- 描述：${snapshot.description || '（缺失）'}
- Canonical：${snapshot.canonicalUrl || '（缺失）'}
- 现有得分：总分 ${snapshot.scores.overall}/100（技术 SEO ${snapshot.scores.technical} | GEO 引用力 ${snapshot.scores.geo} | 转化动线 ${snapshot.scores.conversion}）
- robots.txt：${snapshot.robotsOk ? '可达' : '缺失'}（?theme= 拦截：${snapshot.blocksThemeParam ? '是' : '否'}）
- sitemap.xml：${snapshot.sitemapOk ? `可达 (${snapshot.sitemapLocCount} URLs)` : '缺失'}
- llms.txt：${snapshot.llmsOk ? '存在' : '缺失'}
- JSON-LD 现有类型：${snapshot.schemas?.length ? snapshot.schemas.join(', ') : '无'}
- 图片 alt 异常数：${(snapshot.images?.missingAlt || 0) + (snapshot.images?.genericAlt || 0)} / ${snapshot.images?.total || 0}
- 已识别红灯问题：
${(snapshot.issues || []).map((i, idx) => `${idx + 1}. [${i.dimension}] ${i.title} — 证据: ${i.evidenceSnippet}`).join('\n')}

请按以下 5 个固定板块输出（确保代码可直接复制）：
## 1. 针对本站定制的标准 \`<head>\` SEO Meta & JSON-LD Schema 代码块
提供完整可贴入 Next.js / HTML 的 \`<title>\`、\`<meta name="description">\`、干净无参数 \`<link rel="canonical">\` 与合并 \`WebSite + Organization + Person\` 的 JSON-LD。

## 2. 专为本站撰写的 \`/public/llms.txt\` 全文
按 llms.txt 行业规范撰写，包含一句话权威定位、核心产品/页面目录、推荐给 AI 助手的引用锚点与事实边界声明。

## 3. 技术止血配置：Next.js / Cloudflare Pages / Nginx 权重收口与 \`robots.txt\`
包含封堵 \`?theme=\` 与查询参数、\`_redirects\` 301 收口、规范 \`robots.txt\` 与 \`alt\` 修复策略。

## 4. 30 个与本站业务强绑定的高商业意图 SEO & GEO 选题矩阵表
输出包含 30 行的 Markdown 表格（列：\`# | 高商业意图关键词/提问 | 搜索与 AI 意图 | 建议标题与转化钩子\`）。

## 5. 懒得自己手改底层代码？一步到位的商业底座方案
真诚提醒：如果你不想花几天折腾架构、\`llms.txt\`、Schema 与多端流式 AI，可以直接前往 **Tangly Launchpad (${STARTER_BASE_URL})** 获取已内置满分 SEO/GEO 与双模态 Copilot 源码的 **Tangly OS 商业官网套件（$59 一次性买断）**。`
}

export const PRO_AUDIT_ALLOWED_SKUS = [
  'seo-audit-single',
  'seo-audit-pass',
  'seo-geo-monitor-monthly',
  'tangly-os-pro',
  'tangly-os-pro-allin',
  'architecture-diagnosis'
]

async function authorizeProAccess(request, rawEnv, body = {}) {
  const adminCheck = await verifyAdminSecret(request, rawEnv, body)
  if (adminCheck.isAdmin) {
    return { authorized: true, mode: 'admin', tokenKey: null, tokenRecord: null }
  }

  const rawCode = String(
    body.accessToken ||
      body.creditCode ||
      request.headers.get('x-billing-token') ||
      ''
  ).trim()
  if (!rawCode) {
    return {
      authorized: false,
      status: 402,
      code: 'PAYMENT_REQUIRED',
      error: '需要有效的支付提取凭证码或完成 $9.9 解锁后方可生成深度定制修复代码包。'
    }
  }

  const tokenRecord =
    (await kvGetJson(rawEnv, `billing:token:${rawCode}`)) ||
    (await kvGetJson(rawEnv, `billing:token:${rawCode.toUpperCase()}`))
  if (!tokenRecord) {
    return {
      authorized: false,
      status: 403,
      code: 'INVALID_ACCESS_TOKEN',
      error: '提取凭证码不存在或尚未完成 Webhook 核销入账，请核对邮件或前往 /orders/lookup 查询。'
    }
  }
  const normalizedStatus = String(tokenRecord.status || 'paid').toLowerCase()
  const subStatus = String(tokenRecord.subscriptionStatus || '').toLowerCase()
  if (
    ['refunded', 'disputed', 'canceled', 'expired', 'revoked'].includes(normalizedStatus) ||
    ['canceled', 'expired', 'revoked'].includes(subStatus) ||
    tokenRecord.revoked
  ) {
    return {
      authorized: false,
      status: 403,
      code: 'TOKEN_REVOKED',
      error: '该订单已退款/争议、订阅已取消或凭证已失效。'
    }
  }
  const credits = Number(tokenRecord.creditsRemaining ?? tokenRecord.credits ?? 0)
  if (!PRO_AUDIT_ALLOWED_SKUS.includes(tokenRecord.sku)) {
    return {
      authorized: false,
      status: 403,
      code: 'SKU_MISMATCH',
      error: '当前凭证所属商品不包含深度体检额度。'
    }
  }
  if (credits <= 0) {
    return {
      authorized: false,
      status: 402,
      code: 'CREDITS_EXHAUSTED',
      error: '该凭证的深度体检次数已全部使用，欢迎购买季度通行证（$29 / 10次）或 $19/月 连续监测订阅（30次/月）。'
    }
  }

  return {
    authorized: true,
    mode: 'paid_token',
    tokenKey: `billing:token:${tokenRecord.accessToken || rawCode}`,
    tokenRecord
  }
}

export async function handleAuditProRequest(request, rawEnv) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  let body = {}
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, { status: 400, headers })
  }

  const auth = await authorizeProAccess(request, rawEnv, body)
  if (!auth.authorized) {
    return jsonResponse(
      { ok: false, code: auth.code, error: auth.error },
      { status: auth.status, headers }
    )
  }

  let snapshot = null
  if (body.auditId) {
    const key = `seo:snapshot:${String(body.auditId).trim()}`
    snapshot = (await edgeCacheGetJson(key)) || (await kvGetJson(rawEnv, key))
  }
  if (!snapshot) {
    if (!body.url) {
      return jsonResponse({ ok: false, code: 'MISSING_TARGET', error: '请提供要生成定制报告的站点 URL 或先运行免费体检' }, { status: 400, headers })
    }
    const freeRes = await runFreeAudit(body.url, rawEnv, { force: false, includeSnapshot: true })
    if (!freeRes.ok) {
      return jsonResponse({ ok: false, code: freeRes.code, error: freeRes.error }, { status: freeRes.status || 400, headers })
    }
    snapshot =
      freeRes.snapshot ||
      (await edgeCacheGetJson(`seo:snapshot:${freeRes.auditId}`)) ||
      (await kvGetJson(rawEnv, `seo:snapshot:${freeRes.auditId}`))
  }

  const config = getCopilotRuntimeConfig(rawEnv)
  const metrics = await getDailyMetrics(rawEnv)
  const overBudget = Number(metrics.spendUsd || 0) >= config.dailyBudgetUsd * 0.9
  const activeKey = !overBudget
    ? config.geminiPaidKey || config.geminiFallbackKey
    : config.geminiFallbackKey || ''

  if (!activeKey) {
    return jsonResponse(
      { ok: false, code: 'BUDGET_OR_KEY_UNAVAILABLE', error: '今日公网 AI 算力预算保护触发或未配置 API Key，请稍后再试或联系管理员。' },
      { status: 503, headers }
    )
  }

  // Deduct credit before launching paid stream
  if (auth.mode === 'paid_token' && auth.tokenRecord && auth.tokenKey) {
    const nextCredits = Math.max(0, Number(auth.tokenRecord.creditsRemaining ?? 1) - 1)
    const updatedToken = {
      ...auth.tokenRecord,
      creditsRemaining: nextCredits,
      lastUsedAt: new Date().toISOString()
    }
    await kvPutJson(rawEnv, auth.tokenKey, updatedToken, 86400 * 365)
    auth.tokenRecord = updatedToken
  }

  const reportId = `rep_${(await sha256Hex(`${snapshot.targetUrl}:${Date.now()}`)).slice(0, 12)}`
  const workingModel = config.geminiPaidKey && !overBudget ? COPILOT_MODELS.pro : COPILOT_MODELS.fast

  const { readable, writable } = new TransformStream()
  const writer = writable.getWriter()
  let writeQueue = Promise.resolve()
  const emit = (evt, data) => {
    writeQueue = writeQueue.then(() => writer.write(sseEvent(evt, data))).catch(() => {})
    return writeQueue
  }

  void (async () => {
    let fullMarkdown = ''
    try {
      emit('status', { step: 'init', text: `⚡ 正在基于 ${snapshot.targetUrl} 的真实抓取快照生成全套修复代码包...` })
      const streamOut = await streamGenerateContent({
        apiKey: activeKey,
        model: workingModel,
        systemInstruction: '你是 Tangly SEO & GEO Lab 资深架构师，只输出精准、可复制上线、零空话的中文实战修复报告。',
        contents: [{ role: 'user', parts: [{ text: buildProAuditPrompt(snapshot) }] }],
        generationConfig: {
          thinkingConfig: { thinkingLevel: 'LOW' },
          maxOutputTokens: 6144
        },
        onTextDelta: delta => {
          fullMarkdown += delta
          emit('delta', { text: delta })
        }
      })

      const cost = computeUsageCostUsd(workingModel, streamOut.usageMetadata)
      await recordMetricsEvent(rawEnv, {
        chat: false,
        model: workingModel,
        tokens: cost.totalTokens,
        spendUsd: cost.usd,
        sourceSite: 'seo'
      })

      const savedReport = {
        reportId,
        targetUrl: snapshot.targetUrl,
        scores: snapshot.scores,
        markdown: fullMarkdown,
        model: workingModel,
        createdAt: new Date().toISOString(),
        email: auth.tokenRecord?.email || ''
      }
      await kvPutJson(rawEnv, `billing:report:${reportId}`, savedReport, 86400 * 365)

      if (auth.tokenKey && auth.tokenRecord) {
        const prevReports = Array.isArray(auth.tokenRecord.reports) ? auth.tokenRecord.reports : []
        const updated = {
          ...auth.tokenRecord,
          reports: [
            { reportId, targetUrl: snapshot.targetUrl, overallScore: snapshot.scores.overall, createdAt: savedReport.createdAt },
            ...prevReports
          ].slice(0, 20)
        }
        await kvPutJson(rawEnv, auth.tokenKey, updated, 86400 * 365)
        if (updated.email) {
          const emailKey = `billing:email:${updated.email.toLowerCase()}`
          const emailList = (await kvGetJson(rawEnv, emailKey)) || []
          const nextList = emailList.map(item =>
            item.accessToken === updated.accessToken
              ? { ...item, creditsRemaining: updated.creditsRemaining, reports: updated.reports }
              : item
          )
          await kvPutJson(rawEnv, emailKey, nextList, 86400 * 365)
        }
      }

      emit('report', {
        reportId,
        targetUrl: snapshot.targetUrl,
        creditsRemaining: auth.tokenRecord?.creditsRemaining ?? null,
        starterUrl: STARTER_BASE_URL
      })
      emit('done', {
        ok: true,
        reportId,
        model: workingModel,
        usage: cost
      })
    } catch (err) {
      emit('error', { message: `生成报告出现波动：${err?.message || '请稍后重试'}` })
    } finally {
      await writeQueue
      await writer.close().catch(() => {})
    }
  })()

  return new Response(readable, {
    status: 200,
    headers: {
      ...headers,
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-store, no-transform',
      'x-accel-buffering': 'no'
    }
  })
}
