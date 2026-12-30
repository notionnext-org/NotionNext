/**
 * @jest-environment node
 */

import { validatePublicAuditUrl, isBlockedIpv4Octets } from '@/lib/seo/ssrf'
import { PRODUCT_SKUS, getSkuConfig } from '@/lib/lemonsqueezy/catalog'
import { buildCheckoutPayload, handleCreateCheckoutRequest } from '@/lib/lemonsqueezy/client'
import { computeHmacSha256Hex, timingSafeEqualHex, handleWebhookRequest } from '@/lib/lemonsqueezy/webhook'
import { handleOrderLookupRequest, handleOrderDownloadRequest } from '@/lib/lemonsqueezy/lookup'
import { PRESET_IDEAS, handleMvpArchitectRequest } from '@/lib/launchpad/mvpArchitect'
import { handleAuditFreeRequest } from '@/lib/seo/auditFree'
import { PRO_AUDIT_ALLOWED_SKUS, handleAuditProRequest } from '@/lib/seo/auditPro'

function createMockKvEnv(extra = {}) {
  const store = new Map()
  return {
    env: {
      COPILOT_KV: {
        async get(key, type) {
          const val = store.get(key)
          if (val === undefined) return null
          return type === 'json' ? JSON.parse(val) : val
        },
        async put(key, val) {
          store.set(key, typeof val === 'string' ? val : JSON.stringify(val))
        }
      },
      LEMONSQUEEZY_WEBHOOK_SECRET: 'test_secret_hex_0123456789abcdef0123456789abcdef',
      COPILOT_DAILY_BUDGET_USD: '1.50',
      ...extra
    },
    store
  }
}

describe('Tangly Matrix SSRF, Lemon Squeezy Billing & Launchpad Tests', () => {
  test('1. SSRF validator blocks loopback, metadata, RFC1918 and IPv6 private ranges', () => {
    const blockedUrls = [
      'http://127.0.0.1',
      'http://127.0.0.1:8080/secret',
      'http://localhost:3000',
      'http://10.0.0.5/internal',
      'http://192.168.1.1',
      'http://172.16.0.10',
      'http://169.254.169.254/latest/meta-data/',
      'http://[::1]:8080',
      'http://[::ffff:127.0.0.1]',
      'ftp://example.com/file',
      'https://user:pass@example.com'
    ]
    for (const u of blockedUrls) {
      const check = validatePublicAuditUrl(u)
      expect(check.ok).toBe(false)
    }

    expect(isBlockedIpv4Octets([10, 1, 2, 3])).toBe(true)
    expect(isBlockedIpv4Octets([1, 1, 1, 1])).toBe(false)

    const valid = validatePublicAuditUrl('https://blog.tangly1024.com/article/test?foo=bar')
    expect(valid.ok).toBe(true)
    expect(valid.parsed.hostname).toBe('blog.tangly1024.com')
  })

  test('2. /api/seo/audit-free rejects private IPs with HTTP 403 before making outbound fetch', async () => {
    const { env } = createMockKvEnv()
    const req = new Request('https://seo.tangly1024.com/api/seo/audit-free', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: 'http://127.0.0.1:9000' })
    })
    const res = await handleAuditFreeRequest(req, env)
    expect(res.status).toBe(403)
    const json = await res.json()
    expect(json.ok).toBe(false)
    expect(json.code).toBe('SSRF_BLOCKED')
  })

  test('3. Catalog & Checkout payload enforces exact pricing and returns 503 when API key missing', async () => {
    expect(getSkuConfig('tangly-os-pro')?.priceCents).toBe(5900)
    expect(getSkuConfig('tangly-os-pro-allin')?.priceCents).toBe(14900)
    expect(getSkuConfig('seo-audit-single')?.priceCents).toBe(990)
    expect(getSkuConfig('seo-geo-monitor-monthly')?.priceCents).toBe(1900)
    expect(getSkuConfig('architecture-diagnosis')?.priceCents).toBe(19900)
    expect(Object.keys(PRODUCT_SKUS).length).toBe(6)

    const payload = buildCheckoutPayload({
      storeId: '12345',
      variantId: '999888',
      skuConfig: getSkuConfig('seo-audit-single'),
      clientEmail: 'buyer@example.com',
      sourceSite: 'seo',
      targetUrl: 'https://demo.tangly1024.com'
    })
    expect(payload.data.attributes.custom_price).toBe(990)
    expect(payload.data.attributes.checkout_options.embed).toBe(true)
    expect(payload.data.attributes.checkout_data.custom.source_site).toBe('seo')

    const { env } = createMockKvEnv()
    const req = new Request('https://starter.tangly1024.com/api/billing/create-checkout', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sku: 'tangly-os-pro', sourceSite: 'starter' })
    })
    const res = await handleCreateCheckoutRequest(req, env)
    expect(res.status).toBe(503)
    const json = await res.json()
    expect(json.code).toBe('LEMONSQUEEZY_UNCONFIGURED')
  })

  test('4. Webhook verifies HMAC-SHA256 strictly, is idempotent, supports refund revocation & self-service lookup', async () => {
    const { env } = createMockKvEnv()

    // Forged signature -> 401
    const forgedReq = new Request('https://starter.tangly1024.com/api/billing/webhook', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-signature': '0000000000000000000000000000000000000000000000000000000000000000'
      },
      body: JSON.stringify({ meta: { event_name: 'order_created' }, data: { id: 'ord-1' } })
    })
    const forgedRes = await handleWebhookRequest(forgedReq, env)
    expect(forgedRes.status).toBe(401)

    // Valid order_created webhook
    const orderPayload = JSON.stringify({
      meta: {
        event_name: 'order_created',
        test_mode: true,
        custom_data: {
          product_sku: 'tangly-os-pro',
          source_site: 'starter',
          target_url: 'https://example.com'
        }
      },
      data: {
        id: 'ls-ord-1001',
        attributes: {
          order_number: 55001,
          user_email: 'founder@example.com',
          user_name: '[E2E-TEST-ORDER] Founder',
          total: 5900,
          status: 'paid'
        }
      }
    })
    const validSig = await computeHmacSha256Hex(env.LEMONSQUEEZY_WEBHOOK_SECRET, orderPayload)
    expect(timingSafeEqualHex(validSig, validSig)).toBe(true)

    const validReq = new Request('https://starter.tangly1024.com/api/billing/webhook', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-signature': validSig,
        'x-event-name': 'order_created'
      },
      body: orderPayload
    })
    const okRes = await handleWebhookRequest(validReq, env, orderPayload)
    expect(okRes.status).toBe(200)
    const okJson = await okRes.json()
    expect(okJson.ok).toBe(true)
    expect(okJson.accessToken).toMatch(/^TGLY-/)
    expect(okJson.creditsRemaining).toBe(10)

    // Idempotent duplicate delivery
    const dupReq = new Request('https://starter.tangly1024.com/api/billing/webhook', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-signature': validSig,
        'x-event-name': 'order_created'
      },
      body: orderPayload
    })
    const dupRes = await handleWebhookRequest(dupReq, env, orderPayload)
    const dupJson = await dupRes.json()
    expect(dupRes.status).toBe(200)
    expect(dupJson.duplicate).toBe(true)
    expect(dupJson.accessToken).toBe(okJson.accessToken)

    // Order Lookup by email + orderNumber
    const lookupReq = new Request('https://starter.tangly1024.com/api/billing/lookup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'founder@example.com', orderId: '55001' })
    })
    const lookupRes = await handleOrderLookupRequest(lookupReq, env)
    expect(lookupRes.status).toBe(200)
    const lookupJson = await lookupRes.json()
    expect(lookupJson.orders[0].accessToken).toBe(okJson.accessToken)

    // Authorized download guide check
    const dlReq = new Request(
      `https://starter.tangly1024.com/api/billing/download?token=${encodeURIComponent(okJson.accessToken)}&format=json`
    )
    const dlRes = await handleOrderDownloadRequest(dlReq, env)
    expect(dlRes.status).toBe(200)
    const dlJson = await dlRes.json()
    expect(dlJson.ok).toBe(true)
    expect(dlJson.quickstartMarkdown).toContain(okJson.accessToken)

    // Refund revocation check
    const refundBody = JSON.stringify({
      meta: { event_name: 'order_refunded' },
      data: { id: 'ls-ord-1001', attributes: { status: 'refunded' } }
    })
    const refundSig = await computeHmacSha256Hex(env.LEMONSQUEEZY_WEBHOOK_SECRET, refundBody)
    const refundReq = new Request('https://starter.tangly1024.com/api/billing/webhook', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-signature': refundSig },
      body: refundBody
    })
    const refundRes = await handleWebhookRequest(refundReq, env, refundBody)
    expect(refundRes.status).toBe(200)

    const revokedDlReq = new Request(
      `https://starter.tangly1024.com/api/billing/download?token=${encodeURIComponent(okJson.accessToken)}`
    )
    const revokedDlRes = await handleOrderDownloadRequest(revokedDlReq, env)
    expect(revokedDlRes.status).toBe(403)
  })

  test('5. Launchpad MVP Sandbox serves presets at $0 L0 cache on repeat request', async () => {
    const { env } = createMockKvEnv()
    const presetId = PRESET_IDEAS[0].id

    const req1 = new Request('https://starter.tangly1024.com/api/launchpad/mvp-architect', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-copilot-device': 'test-mvp-dev-1'
      },
      body: JSON.stringify({ presetId })
    })
    const res1 = await handleMvpArchitectRequest(req1, env)
    expect(res1.status).toBe(200)
    const text1 = await res1.text()
    expect(text1).toContain('毒舌证伪')

    const req2 = new Request('https://starter.tangly1024.com/api/launchpad/mvp-architect', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-copilot-device': 'test-mvp-dev-2'
      },
      body: JSON.stringify({ presetId })
    })
    const res2 = await handleMvpArchitectRequest(req2, env)
    expect(res2.status).toBe(200)
    expect(res2.headers.get('x-cache')).toBe('HIT')
  })

  test('6. /api/seo/audit-pro allows $19/mo & $149 All-In SKUs and blocks revoked/canceled subscriptions', async () => {
    expect(PRO_AUDIT_ALLOWED_SKUS).toEqual([
      'seo-audit-single',
      'seo-audit-pass',
      'seo-geo-monitor-monthly',
      'tangly-os-pro',
      'tangly-os-pro-allin',
      'architecture-diagnosis'
    ])

    const { env, store } = createMockKvEnv()
    for (const [idx, sku] of ['seo-geo-monitor-monthly', 'tangly-os-pro-allin'].entries()) {
      const tok = `TGLY-TEST-ZERO-${idx}`
      store.set(`billing:token:${tok}`, JSON.stringify({
        sku,
        status: 'paid',
        subscriptionStatus: sku === 'seo-geo-monitor-monthly' ? 'active' : '',
        creditsRemaining: 0,
        revoked: false
      }))
      const req = new Request('https://starter.tangly1024.com/api/seo/audit-pro', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ accessToken: tok, url: 'https://blog.tangly1024.com' })
      })
      const res = await handleAuditProRequest(req, env)
      expect(res.status).toBe(402)
      const json = await res.json()
      expect(json.code).toBe('CREDITS_EXHAUSTED')
    }

    store.set('billing:token:TGLY-UNKNOWN-SKU', JSON.stringify({
      sku: 'unknown-legacy-sku',
      status: 'paid',
      creditsRemaining: 5,
      revoked: false
    }))
    const mismatchRes = await handleAuditProRequest(
      new Request('https://starter.tangly1024.com/api/seo/audit-pro', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ accessToken: 'TGLY-UNKNOWN-SKU', url: 'https://blog.tangly1024.com' })
      }),
      env
    )
    expect(mismatchRes.status).toBe(403)
    expect((await mismatchRes.json()).code).toBe('SKU_MISMATCH')

    for (const [idx, patch] of [
      { status: 'canceled', subscriptionStatus: 'canceled' },
      { status: 'paid', subscriptionStatus: 'canceled' },
      { status: 'disputed', subscriptionStatus: '' }
    ].entries()) {
      const tok = `TGLY-REVOKED-${idx}`
      store.set(`billing:token:${tok}`, JSON.stringify({
        sku: 'seo-geo-monitor-monthly',
        creditsRemaining: 30,
        revoked: false,
        ...patch
      }))
      const res = await handleAuditProRequest(
        new Request('https://starter.tangly1024.com/api/seo/audit-pro', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ accessToken: tok, url: 'https://blog.tangly1024.com' })
        }),
        env
      )
      expect(res.status).toBe(403)
      expect((await res.json()).code).toBe('TOKEN_REVOKED')
    }
  })
})
