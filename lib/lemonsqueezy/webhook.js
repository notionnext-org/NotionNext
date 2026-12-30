/**
 * Lemon Squeezy Webhook 签名验真（Web Crypto HMAC-SHA256）、幂等履约与 Notion CRM 实时入账
 */

import { STARTER_BASE_URL, corsHeaders, jsonResponse } from '../copilot/constants.js'
import { getCopilotRuntimeConfig, sha256Hex } from '../copilot/env.js'
import { createPage, textToNotionRichText } from '../copilot/notionRest.js'
import { kvGetJson, kvPutJson, todayDateKey } from '../copilot/storage.js'
import { getSkuConfig } from './catalog.js'

const encoder = new TextEncoder()

export async function computeHmacSha256Hex(secret, rawBody) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(secret || '')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(String(rawBody || '')))
  return Array.from(new Uint8Array(sig))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
}

export function timingSafeEqualHex(a, b) {
  const s1 = String(a || '').trim().toLowerCase()
  const s2 = String(b || '').trim().toLowerCase()
  if (!s1 || !s2 || s1.length !== s2.length) return false
  let diff = 0
  for (let i = 0; i < s1.length; i++) {
    diff |= s1.charCodeAt(i) ^ s2.charCodeAt(i)
  }
  return diff === 0
}

function resolveSkuFromAttributes(attrs = {}, custom = {}) {
  const explicitSku = String(custom.product_sku || custom.sku || '').trim().toLowerCase()
  if (getSkuConfig(explicitSku)) return getSkuConfig(explicitSku)

  const itemName = String(attrs.first_order_item?.product_name || attrs.product_name || '').toLowerCase()
  const total = Number(attrs.total || 0)
  if (itemName.includes('tangly os') || total >= 5000 && total < 15000) return getSkuConfig('tangly-os-pro')
  if (itemName.includes('1v1') || itemName.includes('架构') || total >= 15000) return getSkuConfig('architecture-diagnosis')
  if (itemName.includes('通行证') || itemName.includes('pass') || (total >= 2500 && total < 5000)) return getSkuConfig('seo-audit-pass')
  return getSkuConfig('seo-audit-single')
}

async function syncOrderToNotionCrm({
  env,
  orderRecord,
  isTestOrder = false
}) {
  const config = getCopilotRuntimeConfig(env)
  if (!config.notionToken || !config.crmDatabaseId) {
    return { synced: false, reason: 'missing_notion_crm_config', pageId: '' }
  }

  const labelPrefix = isTestOrder ? '[E2E-TEST-ORDER] ' : ''
  const titleText = `${labelPrefix}${orderRecord.customerName || orderRecord.email} (${orderRecord.sku})`.slice(0, 180)
  const direction =
    orderRecord.sku === 'architecture-diagnosis'
      ? 'AI工作流顾问'
      : '商业建站与IP系统'
  const summaryText = [
    `[Lemon Squeezy 订单成交] 订单号: #${orderRecord.orderNumber || orderRecord.orderId}`,
    `商品 SKU: ${orderRecord.sku} (${orderRecord.productName})`,
    `实收金额: $${orderRecord.amountUsd.toFixed(2)} USD`,
    `来源站点: ${orderRecord.sourceSite}`,
    `提取凭证码: ${orderRecord.accessToken}`,
    orderRecord.targetUrl ? `目标诊断站点: ${orderRecord.targetUrl}` : '',
    isTestOrder ? '测试标记: [E2E-TEST-ORDER]（自动化验收后可归档）' : ''
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 1900)

  const sourceUrl =
    orderRecord.sourceSite === 'seo'
      ? 'https://seo.tangly1024.com'
      : orderRecord.sourceSite === 'blog'
        ? 'https://blog.tangly1024.com'
        : STARTER_BASE_URL

  const baseProperties = {
    客户称呼: { title: textToNotionRichText(titleText) },
    联系方式: { rich_text: textToNotionRichText(orderRecord.email || 'unknown@buyer.local') },
    需求方向: { select: { name: direction } },
    意向评级: { select: { name: '🔥高意向' } },
    'AI 提炼痛点与对话摘要': { rich_text: textToNotionRichText(summaryText) },
    '来源页面 URL': { url: sourceUrl },
    跟进状态: { select: { name: '💰已付款成交' } }
  }

  const fullProperties = {
    ...baseProperties,
    来源站点: { select: { name: orderRecord.sourceSite } },
    '购买 SKU': { select: { name: orderRecord.sku } },
    '实收金额 (USD)': { number: Number(orderRecord.amountUsd || 0) },
    '订单号 / 凭证码': {
      rich_text: textToNotionRichText(`#${orderRecord.orderNumber || orderRecord.orderId} | ${orderRecord.accessToken}`)
    }
  }

  try {
    const created = await createPage(config.notionToken, {
      parent: { database_id: config.crmDatabaseId },
      properties: fullProperties
    })
    return { synced: true, pageId: created.id, url: created.url }
  } catch (err) {
    // Graceful fallback if Notion DB hasn't been extended with custom columns yet
    try {
      const created = await createPage(config.notionToken, {
        parent: { database_id: config.crmDatabaseId },
        properties: {
          ...baseProperties,
          跟进状态: { select: { name: '已成交' } }
        }
      })
      return { synced: true, pageId: created.id, url: created.url, fallbackSchema: true }
    } catch (err2) {
      return { synced: false, error: err2.message, pageId: '' }
    }
  }
}

export async function handleWebhookRequest(request, rawEnv, preReadRawBody = null) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  const secret = String(rawEnv.LEMONSQUEEZY_WEBHOOK_SECRET || '').trim()
  const providedSig = String(request.headers.get('x-signature') || '').trim()
  const rawBody = typeof preReadRawBody === 'string' ? preReadRawBody : await request.text()

  if (!secret || !providedSig) {
    return jsonResponse(
      { ok: false, error: 'Unauthorized: 缺少 X-Signature 或 Webhook 密钥未配置' },
      { status: 401, headers }
    )
  }

  const expectedSig = await computeHmacSha256Hex(secret, rawBody)
  if (!timingSafeEqualHex(expectedSig, providedSig)) {
    return jsonResponse(
      { ok: false, error: 'Unauthorized: Webhook HMAC-SHA256 签名校验不通过' },
      { status: 401, headers }
    )
  }

  let payload = {}
  try {
    payload = JSON.parse(rawBody || '{}')
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload' }, { status: 400, headers })
  }

  const eventName = String(payload?.meta?.event_name || request.headers.get('x-event-name') || '').trim()
  const custom = payload?.meta?.custom_data || {}
  const data = payload?.data || {}
  const attrs = data?.attributes || {}
  const orderId = String(attrs.order_id || data.id || attrs.identifier || '').trim()
  if (!orderId) {
    return jsonResponse({ ok: false, error: 'Missing order id in webhook payload' }, { status: 400, headers })
  }

  // Handle refund revocation
  if (eventName === 'order_refunded') {
    const existing = await kvGetJson(rawEnv, `billing:order:${orderId}`)
    if (existing) {
      const refunded = { ...existing, status: 'refunded', creditsRemaining: 0, refundedAt: new Date().toISOString() }
      await kvPutJson(rawEnv, `billing:order:${orderId}`, refunded, 86400 * 365)
      if (existing.accessToken) {
        await kvPutJson(rawEnv, `billing:token:${existing.accessToken}`, refunded, 86400 * 365)
      }
    }
    return jsonResponse({ ok: true, event: eventName, orderId, revoked: true }, { headers })
  }

  if (!['order_created', 'subscription_created', 'subscription_payment_success'].includes(eventName)) {
    return jsonResponse({ ok: true, event: eventName, ignored: true }, { headers })
  }

  // Idempotency lock on order_id
  const lockKey = `billing:webhook:processed:${orderId}`
  const already = await kvGetJson(rawEnv, lockKey)
  if (already?.accessToken) {
    return jsonResponse(
      {
        ok: true,
        duplicate: true,
        orderId,
        sku: already.sku,
        accessToken: already.accessToken,
        crmPageId: already.crmPageId || ''
      },
      { headers }
    )
  }

  const skuConfig = resolveSkuFromAttributes(attrs, custom)
  const email = String(attrs.user_email || custom.client_email || '').trim().toLowerCase()
  const customerName = String(attrs.user_name || '').trim() || email.split('@')[0] || 'Tangly Customer'
  const orderNumber = String(attrs.order_number || orderId).trim()
  const totalCents = Number(attrs.total ?? skuConfig.priceCents)
  const amountUsd = Math.round((totalCents / 100) * 100) / 100
  const sourceSite = ['blog', 'seo', 'starter'].includes(String(custom.source_site || '').toLowerCase())
    ? String(custom.source_site).toLowerCase()
    : 'starter'
  const targetUrl = String(custom.target_url || '').trim()
  const isTestOrder =
    Boolean(attrs.test_mode) ||
    JSON.stringify(payload).includes('[E2E-TEST-ORDER]')

  const tokenHash = (await sha256Hex(`${orderId}:${email}:${skuConfig.sku}:${Date.now()}`)).slice(0, 10).toUpperCase()
  const skuPrefix = skuConfig.sku === 'tangly-os-pro' ? 'OS' : skuConfig.sku === 'architecture-diagnosis' ? 'ARCH' : 'SEO'
  const accessToken = `TGLY-${skuPrefix}-${tokenHash}`

  const orderRecord = {
    orderId,
    orderNumber,
    eventName,
    sku: skuConfig.sku,
    productName: skuConfig.name,
    amountUsd,
    currency: String(attrs.currency || 'USD').toUpperCase(),
    email,
    customerName,
    sourceSite,
    targetUrl,
    accessToken,
    creditsTotal: skuConfig.credits,
    creditsRemaining: skuConfig.credits,
    status: 'paid',
    testMode: isTestOrder,
    reports: [],
    createdAt: new Date().toISOString()
  }

  await Promise.all([
    kvPutJson(rawEnv, `billing:order:${orderId}`, orderRecord, 86400 * 365),
    kvPutJson(rawEnv, `billing:ordernum:${orderNumber}`, { orderId, email, accessToken }, 86400 * 365),
    kvPutJson(rawEnv, `billing:token:${accessToken}`, orderRecord, 86400 * 365)
  ])

  if (email) {
    const emailKey = `billing:email:${email}`
    const prevList = (await kvGetJson(rawEnv, emailKey)) || []
    const nextList = [orderRecord, ...prevList.filter(i => i.orderId !== orderId)].slice(0, 25)
    await kvPutJson(rawEnv, emailKey, nextList, 86400 * 365)
  }

  const crmResult = await syncOrderToNotionCrm({ env: rawEnv, orderRecord, isTestOrder })

  // Accumulate daily revenue ledger (skip E2E test orders from revenue counter unless non-test)
  if (!isTestOrder) {
    const dk = todayDateKey()
    const revKey = `billing:revenue:${dk}`
    const prevRev = (await kvGetJson(rawEnv, revKey)) || { totalUsd: 0, ordersCount: 0, bySite: { blog: 0, seo: 0, starter: 0 } }
    prevRev.totalUsd = Math.round((Number(prevRev.totalUsd || 0) + amountUsd) * 100) / 100
    prevRev.ordersCount = Number(prevRev.ordersCount || 0) + 1
    prevRev.bySite = prevRev.bySite || { blog: 0, seo: 0, starter: 0 }
    prevRev.bySite[sourceSite] = Math.round((Number(prevRev.bySite[sourceSite] || 0) + amountUsd) * 100) / 100
    await kvPutJson(rawEnv, revKey, prevRev, 86400 * 30)
  }

  await kvPutJson(
    rawEnv,
    lockKey,
    {
      orderId,
      sku: skuConfig.sku,
      accessToken,
      crmPageId: crmResult.pageId || '',
      processedAt: new Date().toISOString()
    },
    86400 * 365
  )

  const config = getCopilotRuntimeConfig(rawEnv)
  if (config.notifyWebhookUrl && !isTestOrder) {
    fetch(config.notifyWebhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        text: `💰 新美金订单到账！$${amountUsd} USD | ${skuConfig.shortName} | 来源: ${sourceSite} | 客户: ${email} | 凭证: ${accessToken}`
      })
    }).catch(() => {})
  }

  return jsonResponse(
    {
      ok: true,
      event: eventName,
      orderId,
      orderNumber,
      sku: skuConfig.sku,
      amountUsd,
      accessToken,
      creditsRemaining: orderRecord.creditsRemaining,
      crmSynced: Boolean(crmResult.synced),
      crmPageId: crmResult.pageId || ''
    },
    { headers }
  )
}
