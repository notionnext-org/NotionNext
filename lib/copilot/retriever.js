/**
 * 双站混合检索引擎 (Hybrid Int8 Quantized Vector + BM25 + RRF + 物理隔离网关)
 */

const b64Chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'

function bytesToBase64(bytes) {
  let out = ''
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i]
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0
    const trip = (b0 << 16) | (b1 << 8) | b2
    out += b64Chars[(trip >> 18) & 63]
    out += b64Chars[(trip >> 12) & 63]
    out += i + 1 < bytes.length ? b64Chars[(trip >> 6) & 63] : '='
    out += i + 2 < bytes.length ? b64Chars[trip & 63] : '='
  }
  return out
}

const INT8_DECODE_CACHE = new Map()

function decodeInt8Record(b64) {
  if (!b64) return null
  const cached = INT8_DECODE_CACHE.get(b64)
  if (cached) return cached

  let bytes
  if (typeof atob === 'function') {
    const bin = atob(b64)
    bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i)
    }
  } else {
    const clean = String(b64).replace(/[^A-Za-z0-9+/=]/g, '')
    const len = clean.length
    let padding = 0
    if (clean.endsWith('==')) padding = 2
    else if (clean.endsWith('=')) padding = 1
    const outLen = (len * 3) / 4 - padding
    bytes = new Uint8Array(outLen)
    let p = 0
    for (let i = 0; i < len; i += 4) {
      const c0 = b64Chars.indexOf(clean[i])
      const c1 = b64Chars.indexOf(clean[i + 1])
      const c2 = clean[i + 2] === '=' ? 0 : b64Chars.indexOf(clean[i + 2])
      const c3 = clean[i + 3] === '=' ? 0 : b64Chars.indexOf(clean[i + 3])
      const trip = (c0 << 18) | (c1 << 12) | (c2 << 6) | c3
      if (p < outLen) bytes[p++] = (trip >> 16) & 255
      if (p < outLen) bytes[p++] = (trip >> 8) & 255
      if (p < outLen) bytes[p++] = trip & 255
    }
  }

  const int8 = new Int8Array(bytes.buffer)
  let sumSqB = 0
  for (let i = 0; i < int8.length; i++) {
    const v = int8[i]
    sumSqB += v * v
  }
  const record = { int8, normB: Math.sqrt(sumSqB) }
  if (INT8_DECODE_CACHE.size > 4000) {
    INT8_DECODE_CACHE.clear()
  }
  INT8_DECODE_CACHE.set(b64, record)
  return record
}

function fastCosineWithQueryNorm(queryFloatVec, queryNorm, b64Int8) {
  if (!b64Int8) return 0
  const rec = decodeInt8Record(b64Int8)
  if (!rec || rec.int8.length !== queryFloatVec.length || !rec.normB || !queryNorm) return 0
  const int8 = rec.int8
  let dot = 0
  for (let i = 0; i < int8.length; i++) {
    dot += queryFloatVec[i] * int8[i]
  }
  return dot / (queryNorm * rec.normB)
}

export function quantizeVectorToInt8Base64(floatVec) {
  if (!Array.isArray(floatVec) || floatVec.length === 0) return ''
  let maxAbs = 0
  for (let i = 0; i < floatVec.length; i++) {
    const a = Math.abs(floatVec[i])
    if (a > maxAbs) maxAbs = a
  }
  const scale = maxAbs || 1
  const int8 = new Int8Array(floatVec.length)
  for (let i = 0; i < floatVec.length; i++) {
    int8[i] = Math.max(-127, Math.min(127, Math.round((floatVec[i] / scale) * 127)))
  }
  return bytesToBase64(new Uint8Array(int8.buffer))
}

export function cosineSimilarityInt8(queryFloatVec, b64Int8) {
  if (!Array.isArray(queryFloatVec) || !queryFloatVec.length || !b64Int8) return 0
  let sumSqA = 0
  for (let i = 0; i < queryFloatVec.length; i++) {
    sumSqA += queryFloatVec[i] * queryFloatVec[i]
  }
  return fastCosineWithQueryNorm(queryFloatVec, Math.sqrt(sumSqA), b64Int8)
}

export function tokenizeForBm25(text) {
  const lower = String(text || '').toLowerCase()
  const tokens = []

  // English / alphanumeric / URL slug tokens
  const latinMatches = lower.match(/[a-z0-9._-]{2,}/g) || []
  for (const m of latinMatches) tokens.push(m)

  // Chinese unigrams + bigrams for robust CJK recall
  const cjkSegments = lower.match(/[\u4e00-\u9fff]+/g) || []
  for (const seg of cjkSegments) {
    for (let i = 0; i < seg.length; i++) {
      tokens.push(seg[i])
      if (i + 1 < seg.length) {
        tokens.push(seg.slice(i, i + 2))
      }
    }
  }
  return tokens
}

function computeBm25Score(queryTokens, docText, metaBoostText, avgDocLen = 420) {
  if (!queryTokens.length) return 0
  const docLower = String(docText || '').toLowerCase()
  const metaLower = String(metaBoostText || '').toLowerCase()
  const docTokens = tokenizeForBm25(docLower)
  if (!docTokens.length) return 0

  const tfMap = new Map()
  for (const t of docTokens) {
    tfMap.set(t, (tfMap.get(t) || 0) + 1)
  }

  const k1 = 1.4
  const b = 0.75
  const dlRatio = docTokens.length / Math.max(1, avgDocLen)
  let score = 0

  const uniqueQuery = new Set(queryTokens)
  for (const qTok of uniqueQuery) {
    const tf = tfMap.get(qTok) || 0
    if (tf > 0) {
      const weight = qTok.length > 1 ? 1.5 : 0.45
      score += weight * ((tf * (k1 + 1)) / (tf + k1 * (1 - b + b * dlRatio)))
    }
    if (metaLower.includes(qTok)) {
      score += qTok.length > 1 ? 1.8 : 0.35
    }
  }
  return score
}

function estimateTokenCount(str) {
  const s = String(str || '')
  let cjk = 0
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) > 255) cjk += 1
  }
  const nonCjk = s.length - cjk
  return Math.ceil(cjk * 1.45 + nonCjk * 0.32)
}

/**
 * 混合检索入口（RRF + 当前阅读上下文加权 + 严格的 public/private_admin 物理过滤）
 */
export function retrieveHybridChunks({
  query,
  queryVector = null,
  publicChunks = [],
  privateChunks = [],
  allowPrivateAdmin = false,
  currentPostId = '',
  currentSlug = '',
  currentCategory = '',
  topK = 5,
  maxTokensBudget = 2400
}) {
  // HARDCORE SECURITY BARRIER:
  // Public requests MUST NEVER include private_admin chunks under any circumstance.
  const sanitizedPublic = (Array.isArray(publicChunks) ? publicChunks : []).filter(
    c => c && c.scope === 'public'
  )
  const pool = allowPrivateAdmin === true
    ? [
        ...sanitizedPublic,
        ...(Array.isArray(privateChunks) ? privateChunks : []).filter(
          c => c && c.scope === 'private_admin'
        )
      ]
    : sanitizedPublic

  if (!pool.length) {
    return { chunks: [], totalEstimatedTokens: 0, citations: [] }
  }

  const qTokens = tokenizeForBm25(query)
  const qMultiChar = Array.from(new Set(qTokens.filter(t => t.length >= 2))).slice(0, 18)
  const cleanCurSlug = String(currentSlug || '').replace(/^\/+/, '').trim()
  const hasQueryVec = Array.isArray(queryVector) && queryVector.length > 0
  let queryNorm = 0
  if (hasQueryVec) {
    for (let i = 0; i < queryVector.length; i++) {
      queryNorm += queryVector[i] * queryVector[i]
    }
    queryNorm = Math.sqrt(queryNorm)
  }

  // Stage 1: Ultra-fast candidate screening (avoids tokenizing 2,600+ documents per query in Workers)
  let candidates
  if (pool.length <= 120) {
    candidates = pool.map((chunk, idx) => ({
      idx,
      chunk,
      vecSim: hasQueryVec && chunk.vecB64 ? fastCosineWithQueryNorm(queryVector, queryNorm, chunk.vecB64) : 0
    }))
  } else {
    const preScored = new Array(pool.length)
    for (let idx = 0; idx < pool.length; idx++) {
      const chunk = pool[idx]
      const vecSim = hasQueryVec && chunk.vecB64
        ? fastCosineWithQueryNorm(queryVector, queryNorm, chunk.vecB64)
        : 0

      // Lightweight fast pre-score using title/tags/category & fast includes check
      let fastLex = 0
      const titleLower = String(chunk.title || '').toLowerCase()
      const textLower = hasQueryVec ? '' : String(chunk.text || '').toLowerCase()
      for (let k = 0; k < qMultiChar.length; k++) {
        const kw = qMultiChar[k]
        if (titleLower.includes(kw)) fastLex += 2
        else if (textLower && textLower.includes(kw)) fastLex += 1
      }
      const chunkSlug = String(chunk.slug || '').replace(/^\/+/, '').trim()
      const isCur =
        (currentPostId && chunk.pageId === currentPostId) ||
        (cleanCurSlug && chunkSlug && cleanCurSlug === chunkSlug)
      if (isCur) fastLex += 5

      preScored[idx] = { idx, chunk, vecSim, fastLex }
    }

    const pickedIdx = new Set()
    candidates = []
    if (hasQueryVec) {
      const byVecTop = [...preScored].sort((a, b) => b.vecSim - a.vecSim).slice(0, 70)
      for (const item of byVecTop) {
        if (!pickedIdx.has(item.idx)) {
          pickedIdx.add(item.idx)
          candidates.push(item)
        }
      }
    }
    const byLexTop = [...preScored].sort((a, b) => b.fastLex - a.fastLex).slice(0, 45)
    for (const item of byLexTop) {
      if (!pickedIdx.has(item.idx)) {
        pickedIdx.add(item.idx)
        candidates.push(item)
      }
    }
  }

  // Stage 2: Full CJK-bigram BM25 + RRF over screened candidates (<= 115 chunks)
  const avgLen = Math.max(
    180,
    candidates.reduce((acc, c) => acc + String(c.chunk.text || '').length, 0) / Math.max(1, candidates.length)
  )

  const scored = candidates.map(item => {
    const chunk = item.chunk
    const metaText = `${chunk.title || ''} ${chunk.category || ''} ${(chunk.tags || []).join(' ')} ${chunk.productTag || ''}`
    const bm25 = computeBm25Score(qTokens, chunk.text, metaText, avgLen)
    return {
      idx: item.idx,
      chunk,
      bm25,
      vecSim: item.vecSim
    }
  })

  // Rank lists for RRF
  const byVec = [...scored].sort((a, b) => b.vecSim - a.vecSim)
  const byBm25 = [...scored].sort((a, b) => b.bm25 - a.bm25)

  const vecRank = new Map()
  const bm25Rank = new Map()
  byVec.forEach((item, rank) => vecRank.set(item.idx, rank + 1))
  byBm25.forEach((item, rank) => bm25Rank.set(item.idx, rank + 1))

  const rrfK = 40

  const combined = scored.map(item => {
    const rrfVec = item.vecSim > 0 ? 1 / (rrfK + (vecRank.get(item.idx) || 999)) : 0
    const rrfBm25 = item.bm25 > 0 ? 1 / (rrfK + (bm25Rank.get(item.idx) || 999)) : 0

    let baseScore = rrfVec * 1.35 + rrfBm25 + Math.max(0, item.vecSim) * 0.25

    // Boost current reading post summary & chunks + same category +0.15
    const chunkSlug = String(item.chunk.slug || '').replace(/^\/+/, '').trim()
    const isCurrentPost =
      (currentPostId && item.chunk.pageId === currentPostId) ||
      (cleanCurSlug && chunkSlug && cleanCurSlug === chunkSlug)

    if (isCurrentPost) {
      baseScore += item.chunk.isSummary ? 0.35 : 0.2
    } else if (
      currentCategory &&
      item.chunk.category &&
      item.chunk.category === currentCategory
    ) {
      baseScore += 0.15
    }

    // 过时技术归档文章降权 -0.20，优先召回 2025-2026 最新方法论与专栏
    const chunkCategory = String(item.chunk.category || '')
    const chunkDate = String(item.chunk.date || '')
    const isArchivedTechChunk =
      chunkCategory === '技术归档' ||
      chunkCategory === '技术工具' ||
      (chunkDate && chunkDate < '2024-06-01' && /技术/.test(chunkCategory))
    if (isArchivedTechChunk) {
      baseScore -= 0.2
    }

    return {
      ...item.chunk,
      score: Math.round(baseScore * 10000) / 10000,
      vecSim: Math.round(item.vecSim * 1000) / 1000
    }
  })

  combined.sort((a, b) => b.score - a.score)

  // Diversify topK so one huge post doesn't monopolize all 5 slots (max 2 chunks per source url)
  const selected = []
  const perUrlCount = new Map()
  let usedTokens = 0

  for (const item of combined) {
    if (selected.length >= topK) break
    const key = item.url || item.pageId || item.title
    const cnt = perUrlCount.get(key) || 0
    if (cnt >= 2 && combined.length > topK * 2) continue

    const est = estimateTokenCount(item.text) + 45
    if (selected.length >= 2 && usedTokens + est > maxTokensBudget) continue

    perUrlCount.set(key, cnt + 1)
    selected.push(item)
    usedTokens += est
  }

  // Deduplicated candidate citation records for UI grounding
  const citationMap = new Map()
  for (const c of selected) {
    if (c.scope !== 'public' && !allowPrivateAdmin) continue
    const key = c.url || c.pageId
    if (!key || citationMap.has(key)) continue
    citationMap.set(key, {
      title: c.title,
      url: c.url,
      category: c.category || (c.sourceType === 'main_site' ? '主站产品' : '实战笔记'),
      summary: c.summary || String(c.text || '').slice(0, 120),
      sourceType: c.sourceType
    })
  }

  return {
    chunks: selected,
    totalEstimatedTokens: usedTokens,
    citations: Array.from(citationMap.values())
  }
}
