/**
 * Lemon Squeezy REST API 客户端与动态 Checkout 创建器（Web Standard APIs Only）
 */

import { SEO_BASE_URL, STARTER_BASE_URL, corsHeaders, jsonResponse } from '../copilot/constants.js'
import { getClientIdentity } from '../copilot/env.js'
import { getSkuConfig } from './catalog.js'

const LS_API_BASE = 'https://api.lemonsqueezy.com/v1'

export function resolveSiteOrigin(sourceSite = 'starter') {
  const s = String(sourceSite || '').trim().toLowerCase()
  if (s === 'seo') return SEO_BASE_URL
  if (s === 'starter') return STARTER_BASE_URL
  return STARTER_BASE_URL
}

export function buildCheckoutPayload({
  storeId,
  variantId,
  skuConfig,
  clientEmail = '',
  sourceSite = 'starter',
  targetUrl = '',
  visitorFingerprint = '',
  redirectUrl = ''
}) {
  const siteOrigin = resolveSiteOrigin(sourceSite)
  const finalRedirect =
    redirectUrl ||
    `${siteOrigin}/orders/lookup?sku=${encodeURIComponent(skuConfig.sku)}${clientEmail ? `&email=${encodeURIComponent(clientEmail)}` : ''}`

  const customData = {
    source_site: sourceSite || 'starter',
    product_sku: skuConfig.sku,
    target_url: String(targetUrl || '').slice(0, 300),
    visitor_fingerprint: String(visitorFingerprint || '').slice(0, 64),
    client_email: String(clientEmail || '').slice(0, 140)
  }

  return {
    data: {
      type: 'checkouts',
      attributes: {
        custom_price: skuConfig.priceCents,
        product_options: {
          name: skuConfig.name,
          description: skuConfig.deliverySummary,
          redirect_url: finalRedirect,
          receipt_button_text: '前往自助提取交付物',
          receipt_link_url: finalRedirect,
          enabled_variants: [Number(variantId)]
        },
        checkout_options: {
          embed: true,
          media: false,
          button_color: '#10b981'
        },
        checkout_data: {
          ...(clientEmail ? { email: clientEmail } : {}),
          custom: customData
        }
      },
      relationships: {
        store: {
          data: {
            type: 'stores',
            id: String(storeId)
          }
        },
        variant: {
          data: {
            type: 'variants',
            id: String(variantId)
          }
        }
      }
    }
  }
}

async function lsFetch(apiKey, path, options = {}) {
  const res = await fetch(`${LS_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/vnd.api+json',
      'Content-Type': 'application/vnd.api+json',
      ...(options.headers || {})
    }
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const detail = data?.errors?.[0]?.detail || data?.message || `HTTP ${res.status}`
    const err = new Error(`Lemon Squeezy API error (${res.status}): ${detail}`)
    err.status = res.status
    err.payload = data
    throw err
  }
  return data
}

async function resolveStoreAndVariant(env, skuConfig) {
  const apiKey = String(env.LEMONSQUEEZY_API_KEY || '').trim()
  let storeId = String(env.LEMONSQUEEZY_STORE_ID || '').trim()
  if (!storeId) {
    const stores = await lsFetch(apiKey, '/stores?page[size]=5')
    storeId = String(stores?.data?.[0]?.id || '').trim()
  }
  if (!storeId) {
    throw new Error('未能检索到可用的 Lemon Squeezy Store ID')
  }

  const dedicatedVariant = String(env[skuConfig.variantEnvKey] || '').trim()
  const baseVariant = String(env.LEMONSQUEEZY_BASE_VARIANT_ID || '').trim()
  let variantId = dedicatedVariant || baseVariant
  if (!variantId) {
    const variants = await lsFetch(apiKey, '/variants?page[size]=20')
    const published = (variants?.data || []).find(v => v?.attributes?.status === 'published') || variants?.data?.[0]
    variantId = String(published?.id || '').trim()
  }
  if (!variantId) {
    throw new Error('店铺中尚无可用基础 Variant，请先在 Lemon Squeezy 创建一个基础数字商品或提供 LEMONSQUEEZY_BASE_VARIANT_ID')
  }

  return { storeId, variantId }
}

export async function handleCreateCheckoutRequest(request, rawEnv) {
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

  const skuConfig = getSkuConfig(body.sku)
  if (!skuConfig) {
    return jsonResponse({ ok: false, code: 'INVALID_SKU', error: '无效的商品 SKU' }, { status: 400, headers })
  }

  const apiKey = String(rawEnv.LEMONSQUEEZY_API_KEY || '').trim()
  if (!apiKey) {
    return jsonResponse(
      {
        ok: false,
        code: 'LEMONSQUEEZY_UNCONFIGURED',
        sku: skuConfig.sku,
        priceUsd: skuConfig.priceUsd,
        fallbackMode: 'lead_capture',
        error: 'Lemon Squeezy 支付接口尚未注入 LEMONSQUEEZY_API_KEY，已为你切换至早鸟预约/人工确认通道。'
      },
      { status: 503, headers }
    )
  }

  const clientEmail = String(body.email || '').trim().slice(0, 140)
  const sourceSite = ['blog', 'seo', 'starter'].includes(String(body.sourceSite || '').toLowerCase())
    ? String(body.sourceSite).toLowerCase()
    : 'starter'
  const targetUrl = String(body.targetUrl || '').trim().slice(0, 300)
  const identity = await getClientIdentity(request, body)
  const visitorFingerprint = String(body.visitorFingerprint || identity.deviceHash || '').slice(0, 64)

  try {
    const { storeId, variantId } = await resolveStoreAndVariant(rawEnv, skuConfig)
    const payload = buildCheckoutPayload({
      storeId,
      variantId,
      skuConfig,
      clientEmail,
      sourceSite,
      targetUrl,
      visitorFingerprint
    })
    const created = await lsFetch(apiKey, '/checkouts', {
      method: 'POST',
      body: JSON.stringify(payload)
    })

    const checkoutUrl = created?.data?.attributes?.url || ''
    const checkoutId = created?.data?.id || ''
    if (!checkoutUrl) {
      throw new Error('Lemon Squeezy 未返回有效的结账 URL')
    }

    return jsonResponse(
      {
        ok: true,
        checkoutId,
        checkoutUrl,
        sku: skuConfig.sku,
        priceUsd: skuConfig.priceUsd,
        storeId,
        variantId
      },
      { headers }
    )
  } catch (err) {
    return jsonResponse(
      {
        ok: false,
        code: 'CHECKOUT_CREATE_FAILED',
        error: err.message
      },
      { status: err.status || 502, headers }
    )
  }
}
