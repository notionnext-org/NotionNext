/**
 * 统一存储适配层：CF KV (COPILOT_KV) + Node 本地磁盘桥接 + Memory LRU
 * 支持 L0 语义缓存（含 epoch 失效）、限流配额、当日花费统计与公/私索引隔离加载。
 */

import { MODEL_PRICING_USD_PER_1M } from './constants.js'

const MEM_STORE_SYMBOL = '__TANGLY_COPILOT_MEM_V1__'
const NODE_BRIDGE_SYMBOL = '__TANGLY_COPILOT_NODE_BRIDGE_V1__'
const L0_RING_MAX_ENTRIES = 60
const L0_TTL_SECONDS = 86400
const EDGE_CACHE_ORIGIN = 'https://internal-cache.tangly1024.local'
const FREE_KV_DAILY_WRITE_CAP_DEFAULT = 300
const KV_COOLDOWN_MS = 15 * 60 * 1000
const METRICS_FLUSH_SPEND_DELTA_USD = 0.05
const METRICS_FLUSH_INTERVAL_MS = 10 * 60 * 1000

function getMemStore() {
  if (!globalThis[MEM_STORE_SYMBOL]) {
    globalThis[MEM_STORE_SYMBOL] = {
      kv: new Map(),
      publicIndex: null,
      publicIndexAt: 0,
      privateIndex: null,
      privateIndexAt: 0,
      kvWriteGuard: { dateKey: '', count: 0, cooldownUntil: 0 },
      spendTracker: { dateKey: '', lastKvSpendUsd: 0, extraUsd: 0, pendingSpendUsd: 0, lastFlushAt: 0 },
      metricsCache: new Map()
    }
  }
  return globalThis[MEM_STORE_SYMBOL]
}

export function resetMemStoreForTests() {
  delete globalThis[MEM_STORE_SYMBOL]
}

export function isCriticalKvKey(key = '') {
  return String(key || '').startsWith('billing:')
}

function getFreeKvWriteCap(env = {}) {
  const n = Number(env?.COPILOT_FREE_KV_DAILY_WRITE_CAP)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : FREE_KV_DAILY_WRITE_CAP_DEFAULT
}

function getEdgeCache() {
  try {
    return globalThis.caches?.default || null
  } catch {
    return null
  }
}

function buildEdgeCacheRequest(key) {
  return new Request(`${EDGE_CACHE_ORIGIN}/${encodeURIComponent(String(key || ''))}`, { method: 'GET' })
}

export async function edgeCacheGetJson(key) {
  const mem = getMemStore().kv.get(key)
  if (mem) {
    if (!mem.expiresAt || mem.expiresAt > Date.now()) {
      return mem.value
    }
    getMemStore().kv.delete(key)
  }

  const cache = getEdgeCache()
  if (cache) {
    try {
      const res = await cache.match(buildEdgeCacheRequest(key))
      if (res && res.ok) {
        const val = await res.json()
        if (val !== null && val !== undefined) return val
      }
    } catch {
      // ignore edge cache read failures
    }
  }

  const bridge = getNodeBridge()
  if (bridge?.kvGetJson) {
    return bridge.kvGetJson(key)
  }
  return null
}

export async function edgeCachePutJson(key, value, ttlSeconds = 3600) {
  const ttl = Math.max(60, Number(ttlSeconds || 3600))
  const expiresAt = Date.now() + ttl * 1000
  const memMap = getMemStore().kv
  if (memMap.size > 400) {
    const oldestKey = memMap.keys().next().value
    memMap.delete(oldestKey)
  }
  memMap.set(key, { value, expiresAt })

  const cache = getEdgeCache()
  if (cache) {
    try {
      const req = buildEdgeCacheRequest(key)
      const res = new Response(JSON.stringify(value), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': `public, max-age=${ttl}`
        }
      })
      await cache.put(req, res)
    } catch {
      // ignore edge cache write failures
    }
  }

  const bridge = getNodeBridge()
  if (bridge?.kvPutJson) {
    await bridge.kvPutJson(key, value, ttl)
  }
  return { ok: true, persisted: false, sink: cache ? 'edge-cache' : 'memory' }
}

export function getNodeBridge() {
  return globalThis[NODE_BRIDGE_SYMBOL] || null
}

export function registerNodeBridge(bridge) {
  globalThis[NODE_BRIDGE_SYMBOL] = bridge
}

export function todayDateKey(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(date)
  } catch {
    return date.toISOString().slice(0, 10)
  }
}

export async function kvGetJson(env, key) {
  if (env?.COPILOT_KV?.get) {
    try {
      const val = await env.COPILOT_KV.get(key, 'json')
      if (val !== null && val !== undefined) return val
    } catch {
      // fall through to node bridge / mem
    }
  }

  const mem = getMemStore().kv.get(key)
  if (mem) {
    if (!mem.expiresAt || mem.expiresAt > Date.now()) {
      return mem.value
    }
    getMemStore().kv.delete(key)
  }

  const bridge = getNodeBridge()
  if (bridge?.kvGetJson) {
    return bridge.kvGetJson(key)
  }
  return null
}

export async function kvPutJson(env, key, value, ttlSeconds = 0) {
  const expiresAt = ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : 0
  const memMap = getMemStore().kv
  if (memMap.size > 400) {
    const oldestKey = memMap.keys().next().value
    memMap.delete(oldestKey)
  }
  memMap.set(key, { value, expiresAt })

  const bridge = getNodeBridge()
  if (bridge?.kvPutJson) {
    await bridge.kvPutJson(key, value, ttlSeconds)
  }

  if (!env?.COPILOT_KV?.put) {
    return { ok: true, persisted: false, sink: 'memory' }
  }

  // 关键付费/订单键必须直通且失败显式上抛，便于 Creem Webhook 重试
  if (isCriticalKvKey(key)) {
    const opts = ttlSeconds >= 60 ? { expirationTtl: ttlSeconds } : undefined
    await env.COPILOT_KV.put(key, JSON.stringify(value), opts)
    return { ok: true, persisted: true, sink: 'kv', critical: true }
  }

  // 非关键键受单日写配额上限与 429 冷却保护，为 billing:* 留出账户级安全垫
  const guard = getMemStore().kvWriteGuard
  const dateKey = todayDateKey()
  if (guard.dateKey !== dateKey) {
    guard.dateKey = dateKey
    guard.count = 0
    guard.cooldownUntil = 0
  }
  const now = Date.now()
  if (now < guard.cooldownUntil) {
    return { ok: false, persisted: false, degraded: true, reason: 'kv_cooldown' }
  }
  const freeCap = getFreeKvWriteCap(env)
  if (guard.count >= freeCap) {
    return { ok: false, persisted: false, degraded: true, reason: 'kv_daily_soft_cap' }
  }

  try {
    const opts = ttlSeconds >= 60 ? { expirationTtl: ttlSeconds } : undefined
    await env.COPILOT_KV.put(key, JSON.stringify(value), opts)
    guard.count += 1
    return { ok: true, persisted: true, sink: 'kv' }
  } catch (err) {
    guard.cooldownUntil = now + KV_COOLDOWN_MS
    console.warn(
      JSON.stringify({
        event: 'kv_put_degraded',
        keyPrefix: String(key || '').split(':').slice(0, 2).join(':'),
        reason: String(err?.message || 'kv_write_failed').slice(0, 120)
      })
    )
    return { ok: false, persisted: false, degraded: true, reason: 'kv_write_failed' }
  }
}

export async function loadPublicIndex(env, request) {
  const mem = getMemStore()
  if (mem.publicIndex && Date.now() - mem.publicIndexAt < 60_000) {
    return mem.publicIndex
  }

  // 1. CF KV
  if (env?.COPILOT_KV?.get) {
    try {
      const kvIndex = await env.COPILOT_KV.get('copilot:index:public', 'json')
      if (kvIndex?.chunks) {
        mem.publicIndex = kvIndex
        mem.publicIndexAt = Date.now()
        return kvIndex
      }
    } catch {
      // try ASSETS fallback
    }
  }

  // 2. CF Pages static asset (/copilot-index.json)
  if (env?.ASSETS?.fetch && request?.url) {
    try {
      const assetUrl = new URL('/copilot-index.json', request.url)
      const assetRes = await env.ASSETS.fetch(new Request(assetUrl.toString()))
      if (assetRes.ok) {
        const assetJson = await assetRes.json()
        if (assetJson?.chunks) {
          mem.publicIndex = assetJson
          mem.publicIndexAt = Date.now()
          return assetJson
        }
      }
    } catch {
      // try Node bridge
    }
  }

  // 3. Node local file loader (for Next.js / dev / local E2E)
  const bridge = getNodeBridge()
  if (bridge?.loadPublicIndex) {
    const local = await bridge.loadPublicIndex()
    if (local?.chunks) {
      mem.publicIndex = local
      mem.publicIndexAt = Date.now()
      return local
    }
  }

  return {
    version: 1,
    embeddingDims: 768,
    generatedAt: null,
    stats: { docsCount: 0, chunksCount: 0 },
    posts: [],
    chunks: []
  }
}

/**
 * 物理硬隔离：未经服务端 HMAC/密钥校验，绝不加载也不返回任何 private_admin 索引。
 */
export async function loadPrivateIndex(env, allowPrivateAdmin = false) {
  if (allowPrivateAdmin !== true) {
    return { generatedAt: null, chunks: [] }
  }

  const mem = getMemStore()
  if (mem.privateIndex && Date.now() - mem.privateIndexAt < 60_000) {
    return mem.privateIndex
  }

  if (env?.COPILOT_KV?.get) {
    try {
      const kvPrivate = await env.COPILOT_KV.get('copilot:index:private', 'json')
      if (kvPrivate?.chunks) {
        mem.privateIndex = kvPrivate
        mem.privateIndexAt = Date.now()
        return kvPrivate
      }
    } catch {
      // fall through
    }
  }

  const bridge = getNodeBridge()
  if (bridge?.loadPrivateIndex) {
    const localPrivate = await bridge.loadPrivateIndex()
    if (localPrivate?.chunks) {
      mem.privateIndex = localPrivate
      mem.privateIndexAt = Date.now()
      return localPrivate
    }
  }

  return { generatedAt: null, chunks: [] }
}

export function resetIndexMemoryCache() {
  const mem = getMemStore()
  mem.publicIndex = null
  mem.publicIndexAt = 0
  mem.privateIndex = null
  mem.privateIndexAt = 0
}

export async function getCacheEpoch(env) {
  const data = await kvGetJson(env, 'copilot:l0:epoch')
  return Number(data?.epoch || 1)
}

export async function bumpCacheEpoch(env) {
  const cur = await getCacheEpoch(env)
  await kvPutJson(env, 'copilot:l0:epoch', { epoch: cur + 1 }, 86400 * 30)
  return cur + 1
}

export function normalizeQueryText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[\s\u3000]+/g, ' ')
    .replace(/[？?！!。，,、；;：“”"''（）()【】[\]]/g, '')
    .trim()
}

function dotFloatArrays(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || !a.length) {
    return 0
  }
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    sum += a[i] * b[i]
  }
  return sum
}

export async function lookupExactSemanticCache(env, { normHash, scopeKey = 'public' }) {
  if (scopeKey !== 'public' || !normHash) return null
  const epoch = await getCacheEpoch(env)
  const exactKey = `copilot:l0:exact:${epoch}:${normHash}`
  const exact = (await edgeCacheGetJson(exactKey)) || (await kvGetJson(env, exactKey))
  if (exact?.answer) {
    return { ...exact, matchType: 'exact' }
  }
  return null
}

export async function lookupVectorSemanticCache(env, { queryVector, scopeKey = 'public' }) {
  if (scopeKey !== 'public' || !Array.isArray(queryVector) || !queryVector.length) return null
  const epoch = await getCacheEpoch(env)
  const ringKey = `copilot:l0:ring:${epoch}`
  const ring = (await edgeCacheGetJson(ringKey)) || (await kvGetJson(env, ringKey)) || []
  const now = Date.now()
  for (const item of ring) {
    if (!item || (item.expiresAt && item.expiresAt <= now)) continue
    const sim = dotFloatArrays(queryVector, item.vec || [])
    if (sim >= 0.94 && item.payload?.answer) {
      return { ...item.payload, matchType: 'semantic', similarity: sim }
    }
  }
  return null
}

export async function lookupSemanticCache(env, { normHash, queryVector, scopeKey = 'public' }) {
  const exact = await lookupExactSemanticCache(env, { normHash, scopeKey })
  if (exact) return exact
  return lookupVectorSemanticCache(env, { queryVector, scopeKey })
}

export async function saveSemanticCache(
  env,
  { normHash, queryText, queryVector, payload, scopeKey = 'public', persistToKv = false }
) {
  if (scopeKey !== 'public' || !payload?.answer) return
  const epoch = await getCacheEpoch(env)
  const exactKey = `copilot:l0:exact:${epoch}:${normHash}`
  // 默认仅写入 Memory LRU + Edge Cache API（0 次 KV put）；显式 persistToKv=true 才落盘 KV
  if (persistToKv) {
    await kvPutJson(env, exactKey, payload, L0_TTL_SECONDS)
  } else {
    await edgeCachePutJson(exactKey, payload, L0_TTL_SECONDS)
  }

  if (Array.isArray(queryVector) && queryVector.length > 0) {
    // Store ultra-compact normalized floats (rounded to 3 decimals in JSON)
    const compactVec = queryVector.map(v => Math.round(v * 1000) / 1000)
    const ringKey = `copilot:l0:ring:${epoch}`
    const now = Date.now()
    const existing = ((await edgeCacheGetJson(ringKey)) || (await kvGetJson(env, ringKey)) || []).filter(
      item => item && (!item.expiresAt || item.expiresAt > now) && item.normHash !== normHash
    )
    const nextRing = [
      {
        normHash,
        queryText: String(queryText || '').slice(0, 140),
        vec: compactVec,
        payload,
        expiresAt: now + L0_TTL_SECONDS * 1000
      },
      ...existing
    ].slice(0, L0_RING_MAX_ENTRIES)
    await edgeCachePutJson(ringKey, nextRing, L0_TTL_SECONDS)
  }
}

export async function getQuotaStatus(env, identity, config) {
  const dateKey = todayDateKey()
  const devUnlock = await kvGetJson(env, `copilot:unlock:dev:${identity.deviceHash}`)
  const unlocked = Boolean(devUnlock?.unlocked)
  const limit = unlocked ? config.unlockedDailyTurns : config.freeDailyTurns

  const ipData = (await kvGetJson(env, `copilot:quota:${dateKey}:ip:${identity.ipHash}`)) || { count: 0 }
  const ipCount = Number(ipData.count || 0)
  const devCount = Number(ipData?.devCounts?.[identity.deviceHash] ?? (unlocked ? ipCount : 0))

  if (unlocked) {
    const remaining = Math.max(0, limit - devCount)
    return { unlocked, limit, used: devCount, ipCount, devCount, remaining, exceeded: devCount >= limit, dateKey }
  }

  const used = Math.max(ipCount, devCount)
  const remaining = Math.max(0, limit - used)

  return { unlocked, limit, used, ipCount, devCount, remaining, exceeded: used >= limit, dateKey }
}

export async function consumeTurnQuota(env, identity, config) {
  const status = await getQuotaStatus(env, identity, config)
  const ipKey = `copilot:quota:${status.dateKey}:ip:${identity.ipHash}`
  const existing = (await kvGetJson(env, ipKey)) || { count: 0 }
  const devCounts =
    existing.devCounts && typeof existing.devCounts === 'object' ? { ...existing.devCounts } : {}

  // 合并为单键写入（仅 1 次 KV put，兼容旧结构与已解锁设备计数）
  if (status.unlocked) {
    const nextDev = status.devCount + 1
    devCounts[identity.deviceHash] = nextDev
    // 已解锁设备只更新自己的计数，绝不抬高共享 IP（NAT）下其他匿名访客的 ipCount
    const nextIp = Number(existing.count || 0)
    await kvPutJson(env, ipKey, { count: nextIp, devCounts }, 86400 * 2)
    return {
      ...status,
      used: nextDev,
      devCount: nextDev,
      remaining: Math.max(0, status.limit - nextDev)
    }
  }

  const nextCount = status.used + 1
  devCounts[identity.deviceHash] = nextCount
  await kvPutJson(env, ipKey, { count: nextCount, devCounts }, 86400 * 2)
  return {
    ...status,
    used: nextCount,
    ipCount: nextCount,
    devCount: nextCount,
    remaining: Math.max(0, status.limit - nextCount)
  }
}

export async function hasIpUnlockedToday(env, identity) {
  const dateKey = todayDateKey()
  const rec = await kvGetJson(env, `copilot:unlock:ip:${dateKey}:${identity.ipHash}`)
  return Boolean(rec?.unlocked)
}

export async function unlockDeviceQuota(env, identity) {
  const dateKey = todayDateKey()
  const payload = { unlocked: true, at: new Date().toISOString() }
  await Promise.all([
    kvPutJson(env, `copilot:unlock:dev:${identity.deviceHash}`, payload, 86400 * 30),
    kvPutJson(env, `copilot:unlock:ip:${dateKey}:${identity.ipHash}`, payload, 86400 * 2)
  ])
}

export function computeUsageCostUsd(model, usage = {}) {
  const rate =
    MODEL_PRICING_USD_PER_1M[model] || MODEL_PRICING_USD_PER_1M['gemini-4-hydrogen']
  const promptTotal = Number(usage.promptTokenCount || 0)
  const cachedTokens = Math.min(promptTotal, Number(usage.cachedContentTokenCount || 0))
  const uncachedInput = Math.max(0, promptTotal - cachedTokens)
  const outputTokens =
    Number(usage.candidatesTokenCount || 0) + Number(usage.thoughtsTokenCount || 0)

  const usd =
    (uncachedInput * rate.input +
      cachedTokens * rate.cached +
      outputTokens * rate.output) /
    1_000_000
  return {
    usd: Math.round(usd * 1_000_000) / 1_000_000,
    totalTokens: promptTotal + outputTokens,
    promptTokens: promptTotal,
    outputTokens,
    cachedTokens
  }
}

export async function getDailyMetrics(env, dateKey = todayDateKey()) {
  const key = `copilot:metrics:${dateKey}`
  const existing = await kvGetJson(env, key)
  const base = existing ||
    getMemStore().metricsCache.get(dateKey) || {
      date: dateKey,
      totalChats: 0,
      cacheHits: 0,
      hydrogenTokens: 0,
      neonTokens: 0,
      spendUsd: 0,
      newLeads: 0,
      questionCounts: {}
    }
  if (!base.siteBreakdown) {
    base.siteBreakdown = { blog: 0, seo: 0, starter: 0 }
  }
  // 合并同 isolate 内存实时花费，彻底防止 KV 最终一致性导致预算并发穿透
  const tracker = getMemStore().spendTracker
  let effectiveSpendUsd = Number(base.spendUsd || 0)
  if (tracker.dateKey === dateKey) {
    tracker.lastKvSpendUsd = Math.max(tracker.lastKvSpendUsd, effectiveSpendUsd)
    effectiveSpendUsd = Math.round((tracker.lastKvSpendUsd + tracker.extraUsd) * 1_000_000) / 1_000_000
  }
  const rev = await kvGetJson(env, `billing:revenue:${dateKey}`)
  return {
    ...base,
    spendUsd: effectiveSpendUsd,
    revenueUsd: Number(rev?.totalUsd || 0),
    ordersCount: Number(rev?.ordersCount || 0),
    revenueBySite: rev?.bySite || { blog: 0, seo: 0, starter: 0 }
  }
}

export async function recordMetricsEvent(env, event = {}) {
  const dateKey = todayDateKey()
  const key = `copilot:metrics:${dateKey}`
  const store = getMemStore()
  const tracker = store.spendTracker

  // 在任何 await 之前同步累加花费到内存，堵死高并发预算穿透窗口
  if (tracker.dateKey !== dateKey) {
    tracker.dateKey = dateKey
    tracker.lastKvSpendUsd = 0
    tracker.extraUsd = 0
    tracker.pendingSpendUsd = 0
    tracker.lastFlushAt = 0
  }
  const eventSpend = Number(event.spendUsd || 0)
  if (eventSpend > 0) {
    tracker.extraUsd = Math.round((tracker.extraUsd + eventSpend) * 1_000_000) / 1_000_000
    tracker.pendingSpendUsd = Math.round((tracker.pendingSpendUsd + eventSpend) * 1_000_000) / 1_000_000
  }

  // 缓存命中与零开销心跳只打免费 Cloudflare 日志并更新内存，0 次 KV put
  const memExisting = store.metricsCache.get(dateKey)
  const shouldFlushKv =
    Boolean(event.newLead) ||
    tracker.pendingSpendUsd >= METRICS_FLUSH_SPEND_DELTA_USD ||
    (eventSpend > 0 && Date.now() - tracker.lastFlushAt >= METRICS_FLUSH_INTERVAL_MS)

  if (!shouldFlushKv) {
    const cur = memExisting || {
      date: dateKey,
      totalChats: 0,
      cacheHits: 0,
      hydrogenTokens: 0,
      neonTokens: 0,
      spendUsd: 0,
      newLeads: 0,
      siteBreakdown: { blog: 0, seo: 0, starter: 0 },
      questionCounts: {}
    }
    const site = ['blog', 'seo', 'starter'].includes(event.sourceSite) ? event.sourceSite : 'blog'
    if (event.chat) {
      cur.totalChats += 1
      cur.siteBreakdown[site] = (cur.siteBreakdown[site] || 0) + 1
    }
    if (event.cacheHit) cur.cacheHits += 1
    if (event.model && event.tokens) {
      if (String(event.model).includes('neon')) cur.neonTokens += Number(event.tokens || 0)
      else cur.hydrogenTokens += Number(event.tokens || 0)
    }
    if (eventSpend > 0) {
      cur.spendUsd = Math.round((Number(cur.spendUsd || 0) + eventSpend) * 1_000_000) / 1_000_000
    }
    store.metricsCache.set(dateKey, cur)
    console.log(
      JSON.stringify({
        event: 'copilot_metrics_buffered',
        dateKey,
        site,
        cacheHit: Boolean(event.cacheHit),
        spendUsd: eventSpend
      })
    )
    return cur
  }

  const flushedUsd = tracker.pendingSpendUsd
  tracker.pendingSpendUsd = 0
  tracker.lastFlushAt = Date.now()

  const m = (await kvGetJson(env, key)) ||
    memExisting || {
      date: dateKey,
      totalChats: 0,
      cacheHits: 0,
      hydrogenTokens: 0,
      neonTokens: 0,
      spendUsd: 0,
      newLeads: 0,
      siteBreakdown: { blog: 0, seo: 0, starter: 0 },
      questionCounts: {}
    }
  m.siteBreakdown = m.siteBreakdown || { blog: 0, seo: 0, starter: 0 }
  const site = ['blog', 'seo', 'starter'].includes(event.sourceSite) ? event.sourceSite : 'blog'

  if (event.chat) {
    m.totalChats += 1
    m.siteBreakdown[site] = (m.siteBreakdown[site] || 0) + 1
  }
  if (event.cacheHit) m.cacheHits += 1
  if (event.newLead) m.newLeads += 1

  if (event.model && event.tokens) {
    if (String(event.model).includes('neon')) {
      m.neonTokens += Number(event.tokens || 0)
    } else {
      m.hydrogenTokens += Number(event.tokens || 0)
    }
  }
  if (flushedUsd > 0) {
    const baseKvSpend = Math.max(Number(m.spendUsd || 0), tracker.lastKvSpendUsd)
    m.spendUsd = Math.round((baseKvSpend + flushedUsd) * 1_000_000) / 1_000_000
    tracker.lastKvSpendUsd = Math.max(tracker.lastKvSpendUsd, m.spendUsd)
    tracker.extraUsd = Math.max(0, Math.round((tracker.extraUsd - flushedUsd) * 1_000_000) / 1_000_000)
  }

  if (event.question) {
    const cleanQ = String(event.question).replace(/\s+/g, ' ').trim().slice(0, 80)
    if (cleanQ) {
      m.questionCounts = m.questionCounts || {}
      m.questionCounts[cleanQ] = (m.questionCounts[cleanQ] || 0) + 1
      // keep bounded to top 40 unique questions
      const entries = Object.entries(m.questionCounts).sort((a, b) => b[1] - a[1]).slice(0, 40)
      m.questionCounts = Object.fromEntries(entries)
    }
  }

  store.metricsCache.set(dateKey, m)
  await kvPutJson(env, key, m, 86400 * 14)
  return m
}
