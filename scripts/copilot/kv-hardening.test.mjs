import assert from 'node:assert/strict'
import test from 'node:test'

import { handleChatRequest } from '../../lib/copilot/handlers/chat.js'
import { handleLeadRequest } from '../../lib/copilot/handlers/lead.js'
import { decideRouting } from '../../lib/copilot/router.js'
import {
  consumeTurnQuota,
  getDailyMetrics,
  getQuotaStatus,
  kvPutJson,
  recordMetricsEvent,
  resetMemStoreForTests,
  saveSemanticCache,
  unlockDeviceQuota
} from '../../lib/copilot/storage.js'
import { handleAuditFreeRequest, runFreeAudit } from '../../lib/seo/auditFree.js'
import { handleMvpArchitectRequest, PRESET_IDEAS } from '../../lib/launchpad/mvpArchitect.js'

function createCountingKv({ failPutError = null } = {}) {
  const store = new Map()
  const stats = { gets: 0, puts: 0, putKeys: [] }
  return {
    store,
    stats,
    async get(key, type) {
      stats.gets += 1
      if (!store.has(key)) return null
      const raw = store.get(key)
      return type === 'json' ? JSON.parse(raw) : raw
    },
    async put(key, value) {
      if (failPutError) throw failPutError
      stats.puts += 1
      stats.putKeys.push(key)
      store.set(key, String(value))
    }
  }
}

test('kvPutJson degrades non-critical keys on 429 and enters cooldown, while throwing on billing:* keys', async () => {
  resetMemStoreForTests()
  let attemptCount = 0
  const failingKv = {
    async get() {
      return null
    },
    async put() {
      attemptCount += 1
      throw new Error('429 KV free daily put limit exceeded')
    }
  }
  const env = { COPILOT_KV: failingKv }

  const r1 = await kvPutJson(env, 'copilot:metrics:2027-01-01', { totalChats: 1 }, 3600)
  assert.equal(r1.ok, false)
  assert.equal(r1.degraded, true)
  assert.equal(r1.reason, 'kv_write_failed')
  assert.equal(attemptCount, 1)

  // 第二次非关键写入应命中冷却直接跳过 KV put
  const r2 = await kvPutJson(env, 'copilot:quota:2027-01-01:ip:abc', { count: 1 }, 3600)
  assert.equal(r2.ok, false)
  assert.equal(r2.reason, 'kv_cooldown')
  assert.equal(attemptCount, 1)

  // billing:* 关键支付键必须直通并抛错以便 Creem 重试
  await assert.rejects(
    () => kvPutJson(env, 'billing:order:ord_123', { status: 'paid' }, 3600),
    /429 KV free daily put limit exceeded/
  )
  assert.equal(attemptCount, 2)
})

test('kvPutJson enforces daily free soft write cap while allowing billing:* bypass', async () => {
  resetMemStoreForTests()
  const kv = createCountingKv()
  const env = { COPILOT_KV: kv, COPILOT_FREE_KV_DAILY_WRITE_CAP: '2' }

  const w1 = await kvPutJson(env, 'launchpad:quota:a', { count: 1 }, 3600)
  const w2 = await kvPutJson(env, 'launchpad:quota:b', { count: 1 }, 3600)
  const w3 = await kvPutJson(env, 'launchpad:quota:c', { count: 1 }, 3600)
  assert.equal(w1.ok, true)
  assert.equal(w2.ok, true)
  assert.equal(w3.ok, false)
  assert.equal(w3.reason, 'kv_daily_soft_cap')

  const bill = await kvPutJson(env, 'billing:token:tok_1', { ok: true }, 3600)
  assert.equal(bill.ok, true)
  assert.equal(bill.critical, true)
  assert.equal(kv.stats.puts, 3)
})

test('consumeTurnQuota writes exactly 1 merged KV key per turn and unlocked device does not raise shared IP count', async () => {
  resetMemStoreForTests()
  const kv = createCountingKv()
  const env = { COPILOT_KV: kv }
  const anonIdentity = { ipHash: 'ip123', deviceHash: 'dev_anon' }
  const unlockedIdentity = { ipHash: 'ip123', deviceHash: 'dev_unlocked' }
  const config = { freeDailyTurns: 8, unlockedDailyTurns: 25 }

  const res = await consumeTurnQuota(env, anonIdentity, config)
  assert.equal(res.used, 1)
  assert.equal(res.remaining, 7)
  assert.equal(kv.stats.puts, 1)
  assert.match(kv.stats.putKeys[0], /^copilot:quota:.*:ip:ip123$/)

  // 同 IP 下另一个已解锁设备连续消耗 2 次，不得抬高匿名访客的 ipCount（防 NAT 误连坐）
  await unlockDeviceQuota(env, unlockedIdentity)
  await consumeTurnQuota(env, unlockedIdentity, config)
  await consumeTurnQuota(env, unlockedIdentity, config)
  const anonAfter = await getQuotaStatus(env, anonIdentity, config)
  assert.equal(anonAfter.ipCount, 1)
  assert.equal(anonAfter.remaining, 7)
})

test('L0 exact cache hit in handleChatRequest triggers 0 KV puts', async () => {
  resetMemStoreForTests()
  const kv = createCountingKv()
  const env = {
    COPILOT_KV: kv,
    GEMINI_API_KEY: 'mock-paid-key'
  }

  // 写入 L0 语义缓存本身应为 0 KV put（仅 Edge/Memory）
  const seedReq = new Request('https://blog.tangly1024.com/api/copilot/chat', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': '1.2.3.4' },
    body: JSON.stringify({ query: '你好啊测试问题', stream: false })
  })
  const cryptoHash = await (await import('../../lib/copilot/env.js')).sha256Hex('你好啊测试问题')
  await saveSemanticCache(env, {
    normHash: cryptoHash,
    queryText: '你好啊测试问题',
    queryVector: [1, 0, 0],
    payload: { answer: '这是缓存回答测试内容，足够长度验证。', cards: [], model: 'gemini-4-hydrogen' }
  })
  assert.equal(kv.stats.puts, 0)

  const res = await handleChatRequest(seedReq, env)
  assert.equal(res.status, 200)
  const body = await res.json()
  assert.equal(body.cache, 'HIT')
  assert.equal(kv.stats.puts, 0)
})

test('lead.js rejects junk contacts, honeypot, and limits same IP to 1 unlock per day', async () => {
  resetMemStoreForTests()
  const kv = createCountingKv()
  let notionCalls = 0
  const origFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    if (new URL(String(url)).hostname === 'api.notion.com') {
      notionCalls += 1
      return new Response(JSON.stringify({ id: 'page_1', url: 'https://notion.so/page_1' }), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      })
    }
    return origFetch(url)
  }

  const env = {
    COPILOT_KV: kv,
    NOTION_TOKEN: 'secret_mock',
    COPILOT_CRM_DB_ID: 'db_mock'
  }

  try {
    // 1. 垃圾短串与带前缀过短串均拒绝
    const junkRes = await handleLeadRequest(
      new Request('https://seo.tangly1024.com/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9' },
        body: JSON.stringify({ contact: 'abc' })
      }),
      env
    )
    assert.equal(junkRes.status, 400)
    const junkPrefixed = await handleLeadRequest(
      new Request('https://seo.tangly1024.com/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9' },
        body: JSON.stringify({ contact: '微信：ab' })
      }),
      env
    )
    assert.equal(junkPrefixed.status, 400)
    assert.equal(notionCalls, 0)
    assert.equal(kv.stats.puts, 0)

    // 2. 蜜罐拦截
    const botRes = await handleLeadRequest(
      new Request('https://seo.tangly1024.com/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9' },
        body: JSON.stringify({ contact: 'bot@example.com', hp_field: 'spam.com' })
      }),
      env
    )
    assert.equal(botRes.status, 400)
    assert.equal(notionCalls, 0)
    assert.equal(kv.stats.puts, 0)

    // 3. 首次合法留资成功
    const okRes = await handleLeadRequest(
      new Request('https://seo.tangly1024.com/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9', 'x-copilot-device': 'dev-1' },
        body: JSON.stringify({ contact: 'buyer@example.com', painPoint: '需要咨询官网' })
      }),
      env
    )
    assert.equal(okRes.status, 200)
    assert.equal(notionCalls, 1)

    // 4. 同 IP 更换 deviceId 第二次提交：必须返回 429 且不写 Notion CRM 与 KV
    const putsAfterFirst = kv.stats.puts
    const repeatRes = await handleLeadRequest(
      new Request('https://seo.tangly1024.com/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '9.9.9.9', 'x-copilot-device': 'dev-2-spoof' },
        body: JSON.stringify({ contact: 'buyer2@example.com', painPoint: '再刷一次' })
      }),
      env
    )
    assert.equal(repeatRes.status, 429)
    assert.equal(notionCalls, 1)
    assert.equal(kv.stats.puts, putsAfterFirst)

    // 5. 带中文前缀的合法微信号应放行（独立 IP）
    const prefixedOk = await handleLeadRequest(
      new Request('https://seo.tangly1024.com/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'cf-connecting-ip': '8.8.8.8', 'x-copilot-device': 'dev-wx' },
        body: JSON.stringify({ contact: '微信：tangly1024', painPoint: '加微信咨询' })
      }),
      env
    )
    assert.equal(prefixedOk.status, 200)
    assert.equal(notionCalls, 2)
  } finally {
    globalThis.fetch = origFetch
  }
})

test('runFreeAudit triggers 0 KV puts on miss, hit, and external force=1, while returning snapshot for Pro', async () => {
  resetMemStoreForTests()
  const kv = createCountingKv()
  let htmlFetches = 0
  const origFetch = globalThis.fetch
  globalThis.fetch = async (url) => {
    const parsedUrl = new URL(String(url))
    if (parsedUrl.origin === 'https://example.org') {
      if (parsedUrl.pathname.endsWith('robots.txt')) return new Response('User-agent: *\nDisallow: /*?theme=\nSitemap: https://example.org/sitemap.xml', { status: 200 })
      if (parsedUrl.pathname.endsWith('sitemap.xml')) return new Response('<urlset><url><loc>https://example.org/</loc></url></urlset>', { status: 200 })
      if (parsedUrl.pathname.endsWith('llms.txt')) return new Response('# Example\nhttps://example.org/docs\nSome authoritative summary text.', { status: 200 })
      htmlFetches += 1
      return new Response('<html><head><title>Example Test Site Title</title><meta name="description" content="desc"><link rel="canonical" href="https://example.org/"></head><body><h1>Hello</h1></body></html>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' }
      })
    }
    return origFetch(url)
  }

  const env = { COPILOT_KV: kv }
  try {
    const r1 = await runFreeAudit('https://example.org/', env, { includeSnapshot: true })
    assert.equal(r1.ok, true)
    assert.equal(r1.cache, 'MISS')
    assert.ok(r1.snapshot?.auditId)
    assert.equal(kv.stats.puts, 0)
    assert.equal(htmlFetches, 1)

    // 外部 force=1 不应穿透缓存重抓源站
    const r2 = await handleAuditFreeRequest(
      new Request('https://seo.tangly1024.com/api/seo/audit-free?url=https://example.org/&force=1', { method: 'GET' }),
      env
    )
    const j2 = await r2.json()
    assert.equal(j2.ok, true)
    assert.equal(j2.cache, 'HIT')
    assert.equal(htmlFetches, 1)
    assert.equal(kv.stats.puts, 0)
  } finally {
    globalThis.fetch = origFetch
  }
})

test('router trips soft budget breaker using in-memory live spend before stale KV flush', async () => {
  resetMemStoreForTests()
  const kv = createCountingKv()
  const env = { COPILOT_KV: kv }
  await kv.put('copilot:metrics:' + (await import('../../lib/copilot/storage.js')).todayDateKey(), JSON.stringify({ spendUsd: 0.5 }))

  // 模拟高并发下刚产生 0.90 美元小额未落盘/刚累加支出，总计 1.40 >= 1.50 * 0.9 (1.35)
  await recordMetricsEvent(env, { chat: true, spendUsd: 0.9, sourceSite: 'seo' })
  const metrics = await getDailyMetrics(env)
  assert.ok(metrics.spendUsd >= 1.39)

  const routing = await decideRouting({
    env,
    config: { dailyBudgetUsd: 1.5, geminiPaidKey: 'paid', geminiFallbackKey: 'free' },
    query: '普通问题'
  })
  assert.equal(routing.budgetTripped, true)
  assert.equal(routing.budgetMode, 'fallback_free_pool')
  assert.equal(routing.activeApiKey, 'free')
})

test('mvpArchitect preset warm & hit trigger 0 KV puts', async () => {
  resetMemStoreForTests()
  const kv = createCountingKv()
  const env = { COPILOT_KV: kv }
  const preset = PRESET_IDEAS[0]

  const r1 = await handleMvpArchitectRequest(
    new Request('https://starter.tangly1024.com/api/launchpad/mvp-architect', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '2.2.2.2' },
      body: JSON.stringify({ presetId: preset.id })
    }),
    env
  )
  assert.equal(r1.status, 200)
  await r1.text()
  assert.equal(kv.stats.puts, 0)

  const r2 = await handleMvpArchitectRequest(
    new Request('https://starter.tangly1024.com/api/launchpad/mvp-architect', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '2.2.2.2' },
      body: JSON.stringify({ presetId: preset.id })
    }),
    env
  )
  assert.equal(r2.headers.get('X-Cache'), 'HIT')
  await r2.text()
  assert.equal(kv.stats.puts, 0)
})
