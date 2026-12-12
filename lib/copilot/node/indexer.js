/**
 * Stage 1 四路数据源全自动增量同步与向量索引生成器
 * 物理隔离 public 与 private_admin：
 * - public/copilot-index.json 仅写入 scope === 'public' 的源 A/B/C
 * - results/copilot/private-index.json 仅写入 scope === 'private_admin' 的源 D
 */

import fs from 'node:fs'
import path from 'node:path'
import { BLOG_BASE_URL, COPILOT_MODELS, EMBEDDING_DIMS, MAIN_SITE_URL, PRODUCT_CATALOG } from '../constants.js'
import { sha256Hex } from '../env.js'
import { batchEmbedTexts } from '../gemini.js'
import { extractPageMarkdownText, extractPlainText, queryDatabaseAll } from '../notionRest.js'
import { quantizeVectorToInt8Base64 } from '../retriever.js'

const SYNC_STATE_PATH = path.resolve(process.cwd(), 'results', 'copilot', 'sync-state.json')
const PUBLIC_INDEX_PATH = path.resolve(process.cwd(), 'public', 'copilot-index.json')
const PUBLIC_POSTS_PATH = path.resolve(process.cwd(), 'public', 'copilot-posts.json')
const PRIVATE_INDEX_PATH = path.resolve(process.cwd(), 'results', 'copilot', 'private-index.json')

const MAIN_SITE_TARGETS = [
  { url: 'https://www.tangly1024.com', productTag: 'main-site', defaultTitle: 'Tangly 主站 · 产品与商业服务中枢' },
  { url: 'https://www.tangly1024.com/about', productTag: 'main-site', defaultTitle: 'Tangly 主站 · 关于与合作咨询说明' },
  { url: 'https://starter.tangly1024.com', productTag: 'tangly-starter', defaultTitle: 'Tangly Starter · 全栈开源建站脚手架' },
  { url: 'https://trader.tangly1024.com', productTag: 'tangly-risk-lab', defaultTitle: 'Tangly Risk Lab · 交易与风控数据实验室' },
  { url: 'https://seo.tangly1024.com', productTag: 'tangly-seo', defaultTitle: 'Tangly SEO · 独立站内容结构诊断工具' }
]

const NOTIONNEXT_DOC_FILES = [
  'docs/user-guide/start-here.md',
  'docs/user-guide/config-site.md',
  'docs/user-guide/notion-database.md',
  'docs/user-guide/deploy-vercel.md',
  'docs/user-guide/deploy/cloudflare-pages.md',
  'docs/user-guide/themes/THEMES_CATALOG.md',
  'docs/user-guide/plugins/notion-next-ai-chat.md',
  'docs/user-guide/ai-configuration.md',
  'docs/user-guide/seo/google-seo.md',
  'docs/user-guide/troubleshooting.md'
]

/**
 * 按 H2 / H3 标题切分 Markdown，每块控制在 400~700 字符，并保留约 80 字符重叠窗口。
 */
export function sliceMarkdownByHeadings(markdown, { minLen = 400, maxLen = 700, overlap = 80 } = {}) {
  const clean = String(markdown || '').replace(/\r\n/g, '\n').trim()
  if (!clean) return []

  const sections = clean.split(/\n(?=#{2,3}\s+)/)
  const rawChunks = []

  for (const sec of sections) {
    const trimmed = sec.trim()
    if (!trimmed) continue
    if (trimmed.length <= maxLen) {
      rawChunks.push(trimmed)
      continue
    }

    let pos = 0
    while (pos < trimmed.length) {
      let end = Math.min(trimmed.length, pos + maxLen)
      if (end < trimmed.length) {
        const breakIdx = trimmed.lastIndexOf('\n', end)
        if (breakIdx > pos + Math.floor(minLen * 0.6)) {
          end = breakIdx
        }
      }
      const part = trimmed.slice(pos, end).trim()
      if (part) rawChunks.push(part)
      if (end >= trimmed.length) break
      pos = Math.max(pos + 120, end - overlap)
    }
  }

  // Merge tiny trailing sections cleanly when below half minLen
  const merged = []
  for (const chunk of rawChunks) {
    if (
      merged.length > 0 &&
      merged[merged.length - 1].length < minLen &&
      merged[merged.length - 1].length + chunk.length + 2 <= maxLen + 80
    ) {
      merged[merged.length - 1] += '\n\n' + chunk
    } else {
      merged.push(chunk)
    }
  }
  return merged
}

const HTML_ENTITY_DECODE_MAP = {
  '&nbsp;': ' ',
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'"
}

const BLOCK_CLOSE_TAGS = new Set(['h1', 'h2', 'h3', 'p', 'li', 'div', 'section', 'article', 'tr'])
const SKIP_CONTENT_TAGS = new Set(['script', 'style', 'svg'])

function htmlToReadableText(html = '') {
  const src = String(html || '')
  let title = ''
  let metaDesc = ''

  const titleStart = src.search(/<title[^>]*>/i)
  if (titleStart >= 0) {
    const gt = src.indexOf('>', titleStart)
    const end = gt >= 0 ? src.toLowerCase().indexOf('</title', gt) : -1
    if (gt >= 0 && end > gt) {
      title = src.slice(gt + 1, end).replace(/\s+/g, ' ').trim()
    }
  }
  const metaDescMatch = src.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i)
  if (metaDescMatch) metaDesc = metaDescMatch[1].trim()

  const out = []
  let i = 0
  while (i < src.length) {
    const lt = src.indexOf('<', i)
    if (lt < 0) {
      out.push(src.slice(i))
      break
    }
    if (lt > i) out.push(src.slice(i, lt))
    const gt = src.indexOf('>', lt + 1)
    if (gt < 0) break

    const rawTag = src.slice(lt + 1, gt).trim()
    const isClosing = rawTag.startsWith('/')
    const tagName = (isClosing ? rawTag.slice(1) : rawTag)
      .split(/[\s/]/, 1)[0]
      .toLowerCase()

    if (!isClosing && SKIP_CONTENT_TAGS.has(tagName) && !rawTag.endsWith('/')) {
      const closeIdx = src.toLowerCase().indexOf(`</${tagName}`, gt + 1)
      if (closeIdx >= 0) {
        const closeEnd = src.indexOf('>', closeIdx)
        i = closeEnd >= 0 ? closeEnd + 1 : closeIdx + tagName.length + 2
        out.push(' ')
        continue
      }
    }

    out.push(isClosing && BLOCK_CLOSE_TAGS.has(tagName) ? '\n' : ' ')
    i = gt + 1
  }

  const body = out
    .join('')
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/gi, m => HTML_ENTITY_DECODE_MAP[m.toLowerCase()] || ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return { title, metaDesc, body }
}

function buildPublicBlogUrl(slug, type, postUrlPrefix = 'article') {
  const s = String(slug || '').trim().replace(/^\/+|\/+$/g, '')
  if (!s) return BLOG_BASE_URL
  if (/^https?:\/\//i.test(s)) return s
  if (type === 'Page') {
    return `${BLOG_BASE_URL}/${s}`
  }
  if (postUrlPrefix && !s.startsWith(`${postUrlPrefix}/`)) {
    return `${BLOG_BASE_URL}/${postUrlPrefix}/${s}`
  }
  return `${BLOG_BASE_URL}/${s}`
}

async function collectSourceABlogAndSourceDPrivate({ notionToken, blogDatabaseId, postUrlPrefix }) {
  const allPages = await queryDatabaseAll(notionToken, blogDatabaseId)
  const publicDocs = []
  const privateDocs = []

  for (const page of allPages) {
    const status = page.properties?.status?.select?.name || ''
    const type = page.properties?.type?.select?.name || ''
    if (!['Post', 'Page'].includes(type)) continue

    const title = extractPlainText(page.properties?.title?.title).trim()
    if (!title) continue
    const slug = extractPlainText(page.properties?.slug?.rich_text).trim()
    const category = page.properties?.category?.select?.name || ''
    const tags = (page.properties?.tags?.multi_select || []).map(t => t.name)
    const summary = extractPlainText(page.properties?.summary?.rich_text).trim()
    const updatedAt = page.last_edited_time || ''

    if (status === 'Published') {
      publicDocs.push({
        docKey: `blog:${page.id}`,
        sourceType: 'blog',
        scope: 'public',
        pageId: page.id,
        type,
        title,
        slug,
        url: buildPublicBlogUrl(slug, type, postUrlPrefix),
        category,
        tags,
        summary,
        updatedAt
      })
    } else if (status === 'Draft' || status === 'Invisible') {
      privateDocs.push({
        docKey: `private:${page.id}`,
        sourceType: 'private_draft',
        scope: 'private_admin',
        pageId: page.id,
        status,
        title,
        slug,
        url: page.url,
        notionUrl: page.url,
        category,
        tags,
        summary,
        updatedAt
      })
    }
  }

  return { publicDocs, privateDocs }
}

async function collectSourceBMainSite() {
  const docs = []

  for (const target of MAIN_SITE_TARGETS) {
    let extractedText = ''
    let resolvedTitle = target.defaultTitle
    let resolvedDesc = ''
    try {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 9000)
      const res = await fetch(target.url, { signal: controller.signal })
      clearTimeout(timer)
      if (res.ok) {
        const html = await res.text()
        const parsed = htmlToReadableText(html)
        if (parsed.title) resolvedTitle = `${target.defaultTitle} | ${parsed.title}`.slice(0, 120)
        resolvedDesc = parsed.metaDesc
        extractedText = parsed.body.slice(0, 6000)
      }
    } catch {
      // keep resilient offline/doc enrichment below
    }

    if (extractedText) {
      docs.push({
        docKey: `mainsite:${target.productTag}`,
        sourceType: 'main_site',
        scope: 'public',
        pageId: `mainsite-${target.productTag}`,
        productTag: target.productTag,
        title: resolvedTitle,
        url: target.url,
        category: '主站与产品矩阵',
        tags: [target.productTag, 'Tangly主站'],
        summary: resolvedDesc || extractedText.slice(0, 160),
        updatedAt: new Date().toISOString().slice(0, 10),
        rawText: `## ${resolvedTitle}\nURL: ${target.url}\n${resolvedDesc ? `简介: ${resolvedDesc}\n\n` : ''}${extractedText}`
      })
    }
  }

  // Structured authoritative product matrix summary anchored to public URLs
  const catalogSummary = PRODUCT_CATALOG.map(
    p => `### ${p.name}（${p.badge}）\n- 官方地址：${p.url}\n- 定位说明：${p.description}\n- 操作入口：${p.ctaLabel}`
  ).join('\n\n')
  docs.push({
    docKey: 'mainsite:catalog-overview',
    sourceType: 'main_site',
    scope: 'public',
    pageId: 'mainsite-catalog-overview',
    productTag: 'main-site',
    title: 'Tangly 主站产品矩阵与在线工具全览 (www.tangly1024.com)',
    url: MAIN_SITE_URL,
    category: '主站与产品矩阵',
    tags: ['Tangly主站', 'Tangly Starter', 'Tangly Risk Lab', 'Tangly SEO'],
    summary: '汇总 Tangly 主站、Tangly Starter、Tangly Risk Lab 与 Tangly SEO 的公开定位与入口。',
    updatedAt: new Date().toISOString().slice(0, 10),
    rawText: `## Tangly 主站产品矩阵总览\n\n${catalogSummary}\n\n## 合作与定制咨询出口\n- AI 一人公司与自动化工作流 1v1 架构诊断\n- 个人 IP 内容系统 & NotionNext 商业官网定制\n- Tangly 主站免费工具矩阵体验`
  })

  return docs
}

function collectSourceCNotionNextDocs() {
  const docs = []
  for (const rel of NOTIONNEXT_DOC_FILES) {
    const abs = path.resolve(process.cwd(), rel)
    if (!fs.existsSync(abs)) continue
    const stat = fs.statSync(abs)
    const raw = fs.readFileSync(abs, 'utf8')
    const stripped = raw.replace(/^---[\s\S]*?---\n/, '').trim()
    const h1Match = stripped.match(/^#\s+(.+)$/m)
    const title = h1Match ? h1Match[1].trim() : path.basename(rel, '.md')
    const docPath = rel
      .replace(/^docs\//, '')
      .replace(/\.md$/, '')
    docs.push({
      docKey: `nndoc:${rel}`,
      sourceType: 'notionnext_docs',
      scope: 'public',
      pageId: `nndoc-${path.basename(rel, '.md')}`,
      title: `NotionNext 官方指南：${title}`,
      url: `https://docs.tangly1024.com/${docPath}`,
      category: 'NotionNext 建站文档',
      tags: ['NotionNext', '建站文档'],
      summary: stripped.slice(0, 160),
      updatedAt: stat.mtime.toISOString(),
      rawText: stripped.slice(0, 8000)
    })
  }
  return docs
}

async function processDocsWithIncrementalCache({
  docs,
  notionToken,
  geminiKey,
  prevCache = {},
  concurrency = 6,
  label = 'public'
}) {
  const nextCache = {}
  const pendingEmbeddings = []
  const chunksOut = []
  let processed = 0

  // Fetch Notion body blocks with gentle concurrency
  for (let i = 0; i < docs.length; i += concurrency) {
    const batch = docs.slice(i, i + concurrency)
    await Promise.all(
      batch.map(async doc => {
        const cached = prevCache[doc.docKey]
        let slices = null

        if (doc.rawText !== undefined) {
          const textHash = await sha256Hex(`${doc.title}\n${doc.summary}\n${doc.rawText}`)
          if (cached && cached.textHash === textHash && Array.isArray(cached.chunks)) {
            nextCache[doc.docKey] = cached
            chunksOut.push(...cached.chunks)
            return
          }
          doc._textHash = textHash
          slices = sliceMarkdownByHeadings(doc.rawText)
        } else {
          // Notion page: use last_edited_time for fast skip!
          if (cached && cached.updatedAt === doc.updatedAt && Array.isArray(cached.chunks)) {
            nextCache[doc.docKey] = cached
            chunksOut.push(...cached.chunks)
            return
          }
          let bodyMd = ''
          try {
            bodyMd = await extractPageMarkdownText(notionToken, doc.pageId)
          } catch {
            bodyMd = ''
          }
          const combined = bodyMd || doc.summary || doc.title
          doc._textHash = await sha256Hex(`${doc.title}\n${doc.summary}\n${combined}`)
          slices = sliceMarkdownByHeadings(combined)
        }

        const docChunks = []
        // Dedicated Summary / High-weight Anchor Chunk per article/doc
        const summaryText = `标题：${doc.title}\n分类：${doc.category || doc.sourceType}\n标签：${(doc.tags || []).join(', ')}\n核心摘要：${doc.summary || slices[0]?.slice(0, 260) || doc.title}`
        docChunks.push({
          chunkId: `${doc.docKey}#summary`,
          docKey: doc.docKey,
          isSummary: true,
          scope: doc.scope,
          sourceType: doc.sourceType,
          productTag: doc.productTag || '',
          pageId: doc.pageId,
          status: doc.status || 'Published',
          title: doc.title,
          slug: doc.slug || '',
          url: doc.url,
          notionUrl: doc.notionUrl || '',
          category: doc.category || '',
          tags: doc.tags || [],
          summary: doc.summary || slices[0]?.slice(0, 140) || '',
          updatedAt: doc.updatedAt || '',
          text: summaryText
        })

        slices.forEach((sliceText, idx) => {
          docChunks.push({
            chunkId: `${doc.docKey}#${idx}`,
            docKey: doc.docKey,
            isSummary: false,
            scope: doc.scope,
            sourceType: doc.sourceType,
            productTag: doc.productTag || '',
            pageId: doc.pageId,
            status: doc.status || 'Published',
            title: doc.title,
            slug: doc.slug || '',
            url: doc.url,
            notionUrl: doc.notionUrl || '',
            category: doc.category || '',
            tags: doc.tags || [],
            summary: doc.summary || sliceText.slice(0, 140),
            updatedAt: doc.updatedAt || '',
            text: sliceText
          })
        })

        doc._pendingChunks = docChunks
        for (const ch of docChunks) {
          pendingEmbeddings.push({ doc, ch })
        }
      })
    )
    processed += batch.length
    if (processed % 30 === 0 || processed >= docs.length) {
      console.error(`[copilot:sync:${label}] fetched ${processed}/${docs.length} docs (pending chunks=${pendingEmbeddings.length})`)
    }
  }

  // Batch embed all changed/new chunks cleanly in 200-item waves with progress
  let embeddedCount = 0
  if (pendingEmbeddings.length > 0 && geminiKey) {
    const waveSize = 160
    for (let w = 0; w < pendingEmbeddings.length; w += waveSize) {
      const wave = pendingEmbeddings.slice(w, w + waveSize)
      const texts = wave.map(
        ({ ch }) => `【${ch.title}】${ch.category ? `(${ch.category}) ` : ''}\n${ch.text}`
      )
      const vecs = await batchEmbedTexts({
        apiKey: geminiKey,
        texts,
        model: COPILOT_MODELS.embedding,
        outputDimensionality: EMBEDDING_DIMS,
        taskType: 'RETRIEVAL_DOCUMENT'
      })
      for (let i = 0; i < wave.length; i++) {
        wave[i].ch.vecB64 = quantizeVectorToInt8Base64(vecs[i] || [])
      }
      embeddedCount += wave.length
      console.error(`[copilot:sync:${label}] embedded ${embeddedCount}/${pendingEmbeddings.length} chunks`)
    }
  }

  for (const doc of docs) {
    if (!doc._pendingChunks) continue
    nextCache[doc.docKey] = {
      updatedAt: doc.updatedAt,
      textHash: doc._textHash,
      chunks: doc._pendingChunks
    }
    chunksOut.push(...doc._pendingChunks)
  }

  return { chunks: chunksOut, cacheMap: nextCache, embeddedCount }
}

export async function runFourSourceSync({
  notionToken,
  geminiKey,
  blogDatabaseId = 'bee1fccf-a3bd-47a1-a7be-83cc71372d83',
  crmDatabaseId = '',
  metricsDatabaseId = '',
  postUrlPrefix = 'article'
}) {
  if (!notionToken) throw new Error('Missing NOTION_TOKEN for sync')

  let syncState = { docs: {} }
  if (fs.existsSync(SYNC_STATE_PATH)) {
    try {
      syncState = JSON.parse(fs.readFileSync(SYNC_STATE_PATH, 'utf8'))
    } catch {
      syncState = { docs: {} }
    }
  }

  const [{ publicDocs: sourceADocs, privateDocs: sourceDDocs }, sourceBDocs, sourceCDocs] =
    await Promise.all([
      collectSourceABlogAndSourceDPrivate({ notionToken, blogDatabaseId, postUrlPrefix }),
      collectSourceBMainSite(),
      Promise.resolve(collectSourceCNotionNextDocs())
    ])

  // Also include recent CRM leads & metrics into Source D private index
  if (crmDatabaseId) {
    try {
      const leads = await queryDatabaseAll(notionToken, crmDatabaseId, { page_size: 20 }, 1)
      for (const l of leads) {
        const name = extractPlainText(l.properties?.['客户称呼']?.title)
        const dir = l.properties?.['需求方向']?.select?.name || ''
        const status = l.properties?.['跟进状态']?.select?.name || ''
        const pain = extractPlainText(l.properties?.['AI 提炼痛点与对话摘要']?.rich_text)
        sourceDDocs.push({
          docKey: `crm:${l.id}`,
          sourceType: 'crm_lead',
          scope: 'private_admin',
          pageId: l.id,
          status,
          title: `CRM线索：${name} (${dir})`,
          url: l.url,
          notionUrl: l.url,
          category: 'CRM线索',
          tags: [dir, status].filter(Boolean),
          summary: pain.slice(0, 140),
          updatedAt: l.last_edited_time,
          rawText: `客户称呼：${name}\n方向：${dir}\n状态：${status}\n需求痛点与摘要：\n${pain}`
        })
      }
    } catch {
      // non-fatal
    }
  }

  if (metricsDatabaseId) {
    try {
      const metricsRows = await queryDatabaseAll(notionToken, metricsDatabaseId, { page_size: 14 }, 1)
      for (const m of metricsRows) {
        const dt = extractPlainText(m.properties?.['日期']?.title)
        const topQ = extractPlainText(m.properties?.['访客 Top 10 真实提问摘要']?.rich_text)
        const total = m.properties?.['当日总对话数']?.number || 0
        const usd = m.properties?.['当日估算花费 (USD)']?.number || 0
        sourceDDocs.push({
          docKey: `metrics:${m.id}`,
          sourceType: 'daily_metrics',
          scope: 'private_admin',
          pageId: m.id,
          status: 'Report',
          title: `Copilot 运行日报 ${dt}`,
          url: m.url,
          notionUrl: m.url,
          category: '运行日报',
          tags: ['日报', dt],
          summary: `对话 ${total} 次，花费 $${usd}`,
          updatedAt: m.last_edited_time,
          rawText: `日期：${dt}\n当日对话数：${total}\n花费 USD：${usd}\nTop提问：\n${topQ}`
        })
      }
    } catch {
      // non-fatal
    }
  }

  const allPublicDocs = [...sourceADocs, ...sourceBDocs, ...sourceCDocs]
  const pubRes = await processDocsWithIncrementalCache({
    docs: allPublicDocs,
    notionToken,
    geminiKey,
    prevCache: syncState.docs || {}
  })
  const privRes = await processDocsWithIncrementalCache({
    docs: sourceDDocs,
    notionToken,
    geminiKey,
    prevCache: syncState.docs || {}
  })

  // Guarantee zero scope contamination before persisting!
  const cleanPublicChunks = pubRes.chunks.filter(c => c.scope === 'public')
  const cleanPrivateChunks = privRes.chunks.filter(c => c.scope === 'private_admin')

  const postsMeta = allPublicDocs.map(d => ({
    pageId: d.pageId,
    sourceType: d.sourceType,
    title: d.title,
    slug: d.slug || '',
    url: d.url,
    category: d.category || '',
    tags: d.tags || [],
    summary: d.summary || ''
  }))

  const generatedAt = new Date().toISOString()
  const publicPayload = {
    version: 1,
    embeddingModel: COPILOT_MODELS.embedding,
    embeddingDims: EMBEDDING_DIMS,
    generatedAt,
    stats: {
      sourceACount: sourceADocs.length,
      sourceBCount: sourceBDocs.length,
      sourceCCount: sourceCDocs.length,
      docsCount: allPublicDocs.length,
      chunksCount: cleanPublicChunks.length
    },
    posts: postsMeta,
    chunks: cleanPublicChunks
  }

  const privatePayload = {
    version: 1,
    generatedAt,
    stats: {
      privateDocsCount: sourceDDocs.length,
      privateChunksCount: cleanPrivateChunks.length
    },
    chunks: cleanPrivateChunks
  }

  fs.mkdirSync(path.dirname(PUBLIC_INDEX_PATH), { recursive: true })
  fs.writeFileSync(PUBLIC_INDEX_PATH, JSON.stringify(publicPayload))
  fs.writeFileSync(
    PUBLIC_POSTS_PATH,
    JSON.stringify({
      version: 1,
      generatedAt,
      stats: publicPayload.stats,
      posts: postsMeta
    })
  )

  fs.mkdirSync(path.dirname(PRIVATE_INDEX_PATH), { recursive: true })
  fs.writeFileSync(PRIVATE_INDEX_PATH, JSON.stringify(privatePayload))

  fs.writeFileSync(
    SYNC_STATE_PATH,
    JSON.stringify({
      generatedAt,
      docs: { ...pubRes.cacheMap, ...privRes.cacheMap }
    })
  )

  return {
    ok: true,
    generatedAt,
    sourceACount: sourceADocs.length,
    sourceBCount: sourceBDocs.length,
    sourceCCount: sourceCDocs.length,
    sourceDCount: sourceDDocs.length,
    publicDocsCount: allPublicDocs.length,
    publicChunksCount: cleanPublicChunks.length,
    privateChunksCount: cleanPrivateChunks.length,
    embeddedNewChunks: pubRes.embeddedCount + privRes.embeddedCount,
    publicIndexBytes: fs.statSync(PUBLIC_INDEX_PATH).size,
    publicIndexPath: PUBLIC_INDEX_PATH,
    privateIndexPath: PRIVATE_INDEX_PATH
  }
}
