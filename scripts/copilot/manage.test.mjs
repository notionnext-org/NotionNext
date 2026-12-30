import assert from 'node:assert/strict'
import test from 'node:test'
import { sliceMarkdownByHeadings } from '../../lib/copilot/node/indexer.js'
import { detectCommercialIntent } from '../../lib/copilot/router.js'
import {
  quantizeVectorToInt8Base64,
  cosineSimilarityInt8,
  retrieveHybridChunks
} from '../../lib/copilot/retriever.js'
import {
  computeUsageCostUsd,
  consumeTurnQuota,
  getQuotaStatus,
  lookupExactSemanticCache,
  saveSemanticCache,
  unlockDeviceQuota
} from '../../lib/copilot/storage.js'
import { handleAdminRequest } from '../../lib/copilot/handlers/admin.js'
import {
  SSE_HEADERS,
  createMetaStrippingEmitter,
  handleChatRequest,
  selectCitationsFromProse
} from '../../lib/copilot/handlers/chat.js'
import { createNextApiAdapter } from '../../lib/copilot/node/nextAdapter.js'

test('sliceMarkdownByHeadings slices H2/H3 sections cleanly within budget', () => {
  const md = [
    '## 第一节 AI 工作流拆分',
    '内容规划阶段只读研究，不碰生产分支。'.repeat(28),
    '## 第二节 成本控制漏斗',
    '先命中 L0 语义缓存，再路由到 gemini-4-hydrogen。'.repeat(28)
  ].join('\n\n')
  const slices = sliceMarkdownByHeadings(md, { minLen: 350, maxLen: 700, overlap: 80 })
  assert.ok(slices.length >= 2, 'should produce multiple slices')
  assert.ok(slices.every(s => s.length <= 720), 'slices obey maxLen guard')
})

test('quantizeVectorToInt8Base64 preserves cosine similarity', () => {
  const v1 = Array.from({ length: 64 }, (_, i) => Math.sin(i * 0.3))
  const v2 = Array.from({ length: 64 }, (_, i) => Math.sin(i * 0.3) + 0.02)
  const vOpp = v1.map(x => -x)

  const b1 = quantizeVectorToInt8Base64(v1)
  const simSame = cosineSimilarityInt8(v1, b1)
  const simClose = cosineSimilarityInt8(v2, b1)
  const simOpp = cosineSimilarityInt8(vOpp, b1)

  assert.ok(simSame > 0.99, `expected >0.99, got ${simSame}`)
  assert.ok(simClose > 0.95, `expected >0.95, got ${simClose}`)
  assert.ok(simOpp < -0.99, `expected <-0.99, got ${simOpp}`)
})

test('retrieveHybridChunks hard-isolates private_admin unless verified', () => {
  const vec = quantizeVectorToInt8Base64([1, 0, 0, 0])
  const publicChunks = [
    {
      chunkId: 'pub-1',
      scope: 'public',
      sourceType: 'blog',
      title: '公开：AI 一人公司架构',
      url: 'https://blog.tangly1024.com/article/ai-solo',
      category: 'AI',
      text: '公开工作流复盘',
      vecB64: vec
    }
  ]
  const privateChunks = [
    {
      chunkId: 'priv-1',
      scope: 'private_admin',
      sourceType: 'private_draft',
      title: '草稿：未公开内部定价表',
      url: 'https://notion.so/secret',
      text: '私有秘密草稿机密定价',
      vecB64: vec
    }
  ]

  // Even if privateChunks were erroneously passed in publicChunks array, sanitizer strips them!
  const publicAttempt = retrieveHybridChunks({
    query: '秘密草稿机密定价',
    queryVector: [1, 0, 0, 0],
    publicChunks: [...publicChunks, ...privateChunks],
    privateChunks,
    allowPrivateAdmin: false
  })
  assert.ok(
    publicAttempt.chunks.every(c => c.scope === 'public'),
    'public retrieval MUST strip every non-public chunk'
  )
  assert.ok(!publicAttempt.chunks.some(c => c.chunkId === 'priv-1'))

  const adminAttempt = retrieveHybridChunks({
    query: '秘密草稿机密定价',
    queryVector: [1, 0, 0, 0],
    publicChunks,
    privateChunks,
    allowPrivateAdmin: true
  })
  assert.ok(adminAttempt.chunks.some(c => c.chunkId === 'priv-1'))
})

test('detectCommercialIntent & computeUsageCostUsd follow Stage 4 pricing', () => {
  assert.equal(detectCommercialIntent('请问如何定制一套 NotionNext 商业官网报价？').isCommercial, true)
  assert.equal(detectCommercialIntent('NotionNext 默认字体怎么改？').isCommercial, false)

  const hCost = computeUsageCostUsd('gemini-4-hydrogen', {
    promptTokenCount: 1_000_000,
    cachedContentTokenCount: 500_000,
    candidatesTokenCount: 100_000,
    thoughtsTokenCount: 100_000
  })
  // 500k*1.5 + 500k*0.075 + 200k*7.5 = 0.75 + 0.0375 + 1.5 = 2.2875
  assert.equal(hCost.usd, 2.2875)
})

test('admin & private chat endpoints enforce strict 401/403 separation', async () => {
  const env = { COPILOT_ADMIN_SECRET: 'super-secret-token-123' }
  const r401 = await handleAdminRequest(
    new Request('http://localhost/api/copilot/admin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'brief' })
    }),
    env
  )
  assert.equal(r401.status, 401)

  const r403 = await handleAdminRequest(
    new Request('http://localhost/api/copilot/admin', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-copilot-admin-secret': 'wrong-token'
      },
      body: JSON.stringify({ action: 'brief' })
    }),
    env
  )
  assert.equal(r403.status, 403)

  const chatReject = await handleChatRequest(
    new Request('http://localhost/api/copilot/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ mode: 'admin', query: '看下草稿箱' })
    }),
    env
  )
  assert.equal(chatReject.status, 401)
})

test('L0 exact cache and device-scoped quota unlock work cleanly', async () => {
  const hash = 'test_exact_hash_' + Date.now()
  await saveSemanticCache(
    {},
    {
      normHash: hash,
      queryText: '测试缓存',
      queryVector: [1, 0, 0],
      scopeKey: 'public',
      payload: { answer: '缓存回答命中文本内容足够长', cards: [], model: 'gemini-4-hydrogen' }
    }
  )
  const hit = await lookupExactSemanticCache({}, { normHash: hash, scopeKey: 'public' })
  assert.equal(hit?.matchType, 'exact')
  assert.ok(hit?.answer?.includes('缓存回答命中'))

  const sharedIp = 'ip_nat_shared_' + Date.now()
  const devLead = { ipHash: sharedIp, deviceHash: 'dev_unlocked_' + Date.now() }
  const devAnon = { ipHash: sharedIp, deviceHash: 'dev_anon_' + Date.now() }
  const cfg = { freeDailyTurns: 8, unlockedDailyTurns: 25 }

  await unlockDeviceQuota({}, devLead)
  await consumeTurnQuota({}, devLead, cfg)
  const qLead = await getQuotaStatus({}, devLead, cfg)
  const qAnon = await getQuotaStatus({}, devAnon, cfg)
  assert.equal(qLead.unlocked, true)
  assert.equal(qLead.limit, 25)
  assert.equal(qAnon.unlocked, false)
  assert.equal(qAnon.limit, 8)
})

test('createNextApiAdapter bridges Node req/res for JSON and SSE streams', async () => {
  const jsonAdapter = createNextApiAdapter(async req => {
    const body = await req.json()
    return new Response(JSON.stringify({ echo: body.hello }), {
      status: 201,
      headers: {
        'content-type': 'application/json',
        'x-copilot-cache': 'HIT'
      }
    })
  })
  const captured = { status: 0, headers: {}, body: null }
  await jsonAdapter(
    {
      method: 'POST',
      url: '/api/copilot/test',
      headers: { host: '127.0.0.1:3099', 'content-type': 'application/json' },
      body: { hello: 'world' }
    },
    {
      status(s) {
        captured.status = s
      },
      setHeader(k, v) {
        captured.headers[k.toLowerCase()] = v
      },
      send(buf) {
        captured.body = Buffer.isBuffer(buf) ? buf.toString('utf8') : String(buf)
      },
      end() {}
    }
  )
  assert.equal(captured.status, 201)
  assert.equal(captured.headers['x-copilot-cache'], 'HIT')
  assert.deepEqual(JSON.parse(captured.body), { echo: 'world' })

  const sseAdapter = createNextApiAdapter(
    () =>
      new Response(
        new ReadableStream({
          start(c) {
            c.enqueue(new TextEncoder().encode('event: delta\ndata: {"text":"hi"}\n\n'))
            c.close()
          }
        }),
        { status: 200, headers: { 'content-type': 'text/event-stream; charset=utf-8' } }
      )
  )
  const chunks = []
  let ended = false
  await sseAdapter(
    { method: 'GET', url: '/api/copilot/chat', headers: { host: '127.0.0.1:3099' } },
    {
      status() {},
      setHeader() {},
      write(chunk) {
        chunks.push(chunk.toString('utf8'))
      },
      end() {
        ended = true
      }
    }
  )
  assert.equal(ended, true)
  assert.ok(chunks.join('').includes('event: delta'))
})

test('SSE_HEADERS enforce zero-buffer edge streaming', () => {
  assert.equal(SSE_HEADERS['content-type'], 'text/event-stream; charset=utf-8')
  assert.ok(SSE_HEADERS['cache-control'].includes('no-transform'))
  assert.equal(SSE_HEADERS['x-accel-buffering'], 'no')
})

test('createMetaStrippingEmitter streams prose immediately and strips split TC_META comments safely', () => {
  const streamed = []
  const emitter = createMetaStrippingEmitter(d => streamed.push(d))
  emitter.push('结论：双轨分离最稳 [1]。')
  emitter.push('这里还有比较运算符 a < b 和 <div>示例</div>。\n')
  assert.equal(streamed.length, 2)
  assert.ok(streamed.join('').includes('<div>示例</div>'))

  // Split <!--TC_META:...--> across 4 awkward chunk boundaries
  emitter.push('结尾补充<!-')
  emitter.push('-TC_META:{"products":["tangly-starter"],')
  emitter.push('"lead":{"direction":"AI工作流顾问","painPoint":"架构诊断"}}')
  emitter.push('-->')
  const { meta } = emitter.flush()

  assert.equal(
    streamed.join(''),
    '结论：双轨分离最稳 [1]。这里还有比较运算符 a < b 和 <div>示例</div>。\n结尾补充'
  )
  assert.deepEqual(meta, {
    products: ['tangly-starter'],
    lead: { direction: 'AI工作流顾问', painPoint: '架构诊断' }
  })

  // Malformed JSON inside TC_META must safely discard marker and preserve trailing text
  const badOut = []
  const badEmitter = createMetaStrippingEmitter(d => badOut.push(d))
  badEmitter.push('正文\n<!--TC_META:{broken-json-->保留末尾文字')
  const badRes = badEmitter.flush()
  assert.equal(badRes.meta, null)
  assert.equal(badOut.join(''), '正文\n保留末尾文字')
})

test('selectCitationsFromProse maps [n] markers strictly to public retrieved chunks', () => {
  const chunks = [
    {
      scope: 'public',
      title: '第一篇',
      url: 'https://blog.tangly1024.com/article/one',
      summary: 's1',
      category: 'AI'
    },
    {
      scope: 'private_admin',
      title: '私密草稿',
      url: 'https://notion.so/secret',
      summary: 'secret'
    },
    {
      scope: 'public',
      title: '第三篇',
      url: 'https://blog.tangly1024.com/article/three',
      summary: 's3',
      category: '交易'
    }
  ]
  const picked = selectCitationsFromProse('参考 [3] 和 [1] 以及越权 [2] 和重复 [3]。', chunks, [chunks[0]])
  assert.equal(picked.length, 2)
  assert.equal(picked[0].url, 'https://blog.tangly1024.com/article/three')
  assert.equal(picked[1].url, 'https://blog.tangly1024.com/article/one')

  const fallback = selectCitationsFromProse('没有标注编号的回答', chunks, [chunks[0]])
  assert.equal(fallback.length, 1)
  assert.equal(fallback[0].title, '第一篇')
})
