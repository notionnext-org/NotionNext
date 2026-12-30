/**
 * 统一存储适配层：CF KV (COPILOT_KV) + Node 本地磁盘桥接 + Memory LRU
 * 支持 L0 语义缓存（含 epoch 失效）、限流配额、当日花费统计与公/私索引隔离加载。
 */

import { MODEL_PRICING_USD_PER_1M } from './constants.js'

const MEM_STORE_SYMBOL = '__TANGLY_COPILOT_MEM_V1__'
const NODE_BRIDGE_SYMBOL = '__TANGLY_COPILOT_NODE_BRIDGE_V1__'
const L0_RING_MAX_ENTRIES = 60
const L0_TTL_SECONDS = 86400

function getMemStore() {
  if (!globalThis[MEM_STORE_SYMBOL]) {
    globalThis[MEM_STORE_SYMBOL] = {
      kv: new Map(),
      publicIndex: null,
      publicIndexAt: 0,
      privateIndex: null,
      privateIndexAt: 0
    }
  }
  return globalThis[MEM_STORE_SYMBOL]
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

  if (env?.COPILOT_KV?.put) {
    const opts = ttlSeconds >= 60 ? { expirationTtl: ttlSeconds } : undefined
    await env.COPILOT_KV.put(key, JSON.stringify(value), opts)
  }

  const bridge = getNodeBridge()
  if (bridge?.kvPutJson) {
    await bridge.kvPutJson(key, value, ttlSeconds)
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
  const exact = await kvGetJson(env, exactKey)
  if (exact?.answer) {
    return { ...exact, matchType: 'exact' }
  }
  return null
}

export async function lookupVectorSemanticCache(env, { queryVector, scopeKey = 'public' }) {
  if (scopeKey !== 'public' || !Array.isArray(queryVector) || !queryVector.length) return null
  const epoch = await getCacheEpoch(env)
  const ringKey = `copilot:l0:ring:${epoch}`
  const ring = (await kvGetJson(env, ringKey)) || []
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
  { normHash, queryText, queryVector, payload, scopeKey = 'public' }
) {
  if (scopeKey !== 'public' || !payload?.answer) return
  const epoch = await getCacheEpoch(env)
  const exactKey = `copilot:l0:exact:${epoch}:${normHash}`
  await kvPutJson(env, exactKey, payload, L0_TTL_SECONDS)

  if (Array.isArray(queryVector) && queryVector.length > 0) {
    // Store ultra-compact normalized floats (rounded to 3 decimals in JSON)
    const compactVec = queryVector.map(v => Math.round(v * 1000) / 1000)
    const ringKey = `copilot:l0:ring:${epoch}`
    const now = Date.now()
    const existing = ((await kvGetJson(env, ringKey)) || []).filter(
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
    await kvPutJson(env, ringKey, nextRing, L0_TTL_SECONDS)
  }
}

export async function getQuotaStatus(env, identity, config) {
  const dateKey = todayDateKey()
  const devUnlock = await kvGetJson(env, `copilot:unlock:dev:${identity.deviceHash}`)
  const unlocked = Boolean(devUnlock?.unlocked)
  const limit = unlocked ? config.unlockedDailyTurns : config.freeDailyTurns

  const devData = (await kvGetJson(env, `copilot:quota:${dateKey}:dev:${identity.deviceHash}`)) || { count: 0 }
  const devCount = Number(devData.count || 0)

  if (unlocked) {
    const remaining = Math.max(0, limit - devCount)
    return { unlocked, limit, used: devCount, ipCount: 0, devCount, remaining, exceeded: devCount >= limit, dateKey }
  }

  const ipData = (await kvGetJson(env, `copilot:quota:${dateKey}:ip:${identity.ipHash}`)) || { count: 0 }
  const ipCount = Number(ipData.count || 0)
  const used = Math.max(ipCount, devCount)
  const remaining = Math.max(0, limit - used)

  return { unlocked, limit, used, ipCount, devCount, remaining, exceeded: used >= limit, dateKey }
}

export async function consumeTurnQuota(env, identity, config) {
  const status = await getQuotaStatus(env, identity, config)
  const nextDev = status.devCount + 1
  if (status.unlocked) {
    await kvPutJson(env, `copilot:quota:${status.dateKey}:dev:${identity.deviceHash}`, { count: nextDev }, 86400 * 2)
    return {
      ...status,
      used: nextDev,
      remaining: Math.max(0, status.limit - nextDev)
    }
  }
  const nextCount = status.used + 1
  await Promise.all([
    kvPutJson(env, `copilot:quota:${status.dateKey}:ip:${identity.ipHash}`, { count: nextCount }, 86400 * 2),
    kvPutJson(env, `copilot:quota:${status.dateKey}:dev:${identity.deviceHash}`, { count: nextCount }, 86400 * 2)
  ])
  return {
    ...status,
    used: nextCount,
    remaining: Math.max(0, status.limit - nextCount)
  }
}

export async function unlockDeviceQuota(env, identity) {
  const payload = { unlocked: true, at: new Date().toISOString() }
  await kvPutJson(env, `copilot:unlock:dev:${identity.deviceHash}`, payload, 86400 * 30)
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
  const base = existing || {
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
  const rev = await kvGetJson(env, `billing:revenue:${dateKey}`)
  return {
    ...base,
    revenueUsd: Number(rev?.totalUsd || 0),
    ordersCount: Number(rev?.ordersCount || 0),
    revenueBySite: rev?.bySite || { blog: 0, seo: 0, starter: 0 }
  }
}

export async function recordMetricsEvent(env, event = {}) {
  const dateKey = todayDateKey()
  const key = `copilot:metrics:${dateKey}`
  const m = (await kvGetJson(env, key)) || {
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
  if (event.spendUsd) {
    m.spendUsd = Math.round((Number(m.spendUsd || 0) + Number(event.spendUsd || 0)) * 1_000_000) / 1_000_000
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

  await kvPutJson(env, key, m, 86400 * 14)
  return m
}
