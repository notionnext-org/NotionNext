/**
 * 免费 0-Token 确定性 SEO & GEO 实时体检引擎（Web Standard APIs Only）
 */

import { corsHeaders, jsonResponse } from '../copilot/constants.js'
import { sha256Hex } from '../copilot/env.js'
import { edgeCacheGetJson, edgeCachePutJson } from '../copilot/storage.js'
import { safeFetchPublicUrl, validatePublicAuditUrl } from './ssrf.js'

const FREE_AUDIT_TTL_SEC = 600

const HTML_ENTITY_MAP = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&nbsp;': ' '
}

function decodeHtmlEntities(str = '') {
  return String(str).replace(/&(amp|lt|gt|quot|#39|nbsp);/gi, match => {
    return HTML_ENTITY_MAP[match.toLowerCase()] || match
  })
}

function stripTags(html = '') {
  const src = String(html || '')
  const lowerSrc = src.toLowerCase()
  const out = []
  const skipTagNames = ['script', 'style', 'noscript', 'svg']
  let i = 0
  while (i < src.length) {
    const ch = src[i]
    if (ch !== '<') {
      out.push(ch)
      i += 1
      continue
    }
    const lowerSlice = lowerSrc.slice(i + 1, i + 12)
    const matchedSkip = skipTagNames.find(
      name =>
        lowerSlice.startsWith(name) &&
        (lowerSlice.length === name.length || /[\s>/]/.test(lowerSlice[name.length]))
    )
    if (matchedSkip) {
      const openEnd = src.indexOf('>', i + 1)
      if (openEnd === -1) break
      const closeIdx = lowerSrc.indexOf(`</${matchedSkip}`, openEnd + 1)
      if (closeIdx === -1) {
        i = openEnd + 1
        continue
      }
      const closeEnd = src.indexOf('>', closeIdx + 2 + matchedSkip.length)
      i = closeEnd === -1 ? closeIdx + 2 + matchedSkip.length : closeEnd + 1
      out.push(' ')
      continue
    }
    const tagEnd = src.indexOf('>', i + 1)
    if (tagEnd === -1) break
    i = tagEnd + 1
    out.push(' ')
  }
  return decodeHtmlEntities(out.join('')).replace(/\s+/g, ' ').trim()
}

function getAttr(tagStr, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
  const m = String(tagStr).match(re)
  if (!m) return null
  return decodeHtmlEntities(m[1] ?? m[2] ?? m[3] ?? '')
}

function parseMetaTags(html) {
  const metas = []
  const tags = html.match(/<meta\b[^>]*>/gi) || []
  for (const tag of tags) {
    const name = (getAttr(tag, 'name') || getAttr(tag, 'property') || '').toLowerCase()
    const content = getAttr(tag, 'content') || ''
    if (name) metas.push({ name, content, raw: tag })
  }
  return metas
}

function parseLinkCanonical(html) {
  const links = html.match(/<link\b[^>]*>/gi) || []
  const canonicals = []
  for (const tag of links) {
    const rel = (getAttr(tag, 'rel') || '').toLowerCase()
    if (rel.split(/\s+/).includes('canonical')) {
      canonicals.push({ href: getAttr(tag, 'href') || '', raw: tag })
    }
  }
  return canonicals
}

function parseJsonLd(html) {
  const schemas = []
  const re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m
  while ((m = re.exec(html))) {
    const raw = (m[1] || '').trim()
    if (!raw) continue
    try {
      const parsed = JSON.parse(raw)
      const list = Array.isArray(parsed) ? parsed : parsed?.['@graph'] ? parsed['@graph'] : [parsed]
      for (const item of list) {
        if (item && typeof item === 'object') {
          const types = Array.isArray(item['@type']) ? item['@type'] : [item['@type']]
          for (const t of types) {
            if (t) schemas.push(String(t))
          }
        }
      }
    } catch {
      schemas.push('INVALID_JSON_LD')
    }
  }
  return schemas
}

function parseHeadings(html) {
  const counts = { h1: 0, h2: 0, h3: 0 }
  const samples = { h1: [], h2: [] }
  for (const level of ['h1', 'h2', 'h3']) {
    const re = new RegExp(`<${level}\\b[^>]*>([\\s\\S]*?)<\\/${level}>`, 'gi')
    let m
    while ((m = re.exec(html))) {
      counts[level] += 1
      const txt = stripTags(m[1]).slice(0, 80)
      if (txt && samples[level] && samples[level].length < 4) {
        samples[level].push(txt)
      }
    }
  }
  return { counts, samples }
}

function parseImages(html) {
  const imgs = html.match(/<img\b[^>]*>/gi) || []
  let missingAlt = 0
  let genericAlt = 0
  const badSnippets = []
  const genericPattern = /^(notion image|lazy loaded image|image|img|photo|picture|cover|avatar|icon|thumbnail)$/i
  for (const tag of imgs) {
    const alt = getAttr(tag, 'alt')
    if (alt === null || alt.trim() === '') {
      missingAlt += 1
      if (badSnippets.length < 3) badSnippets.push(tag.slice(0, 140))
    } else if (genericPattern.test(alt.trim())) {
      genericAlt += 1
      if (badSnippets.length < 3) badSnippets.push(tag.slice(0, 140))
    }
  }
  return { total: imgs.length, missingAlt, genericAlt, badSnippets }
}

function parseLinks(html, baseHostname) {
  const anchors = html.match(/<a\b[^>]*href\s*=[^>]*>/gi) || []
  let internal = 0
  let external = 0
  let ctaMatches = 0
  const ctaRegex = /(订阅|预约|诊断|咨询|购买|试用|体验|下载|开始|解锁|pricing|start|audit|book|buy|demo|newsletter|subscribe|checkout)/i

  const fullAnchors = html.match(/<a\b[^>]*href\s*=[^>]*>[\s\S]*?<\/a>/gi) || []
  for (const full of fullAnchors) {
    const href = (getAttr(full, 'href') || '').trim()
    if (!href || href.startsWith('#') || /^(javascript|data|vbscript):/i.test(href)) continue
    let parsedUrl
    try {
      parsedUrl = new URL(href, `https://${baseHostname}`)
    } catch {
      continue
    }
    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') continue
    const text = stripTags(full)
    if (ctaRegex.test(`${href} ${text}`)) ctaMatches += 1
    if (parsedUrl.hostname === baseHostname || parsedUrl.hostname.endsWith(`.${baseHostname}`)) {
      internal += 1
    } else {
      external += 1
    }
  }
  const total = anchors.length || internal + external
  return {
    total,
    internal,
    external,
    externalRatio: total > 0 ? Math.round((external / total) * 100) : 0,
    ctaMatches
  }
}

export async function runFreeAudit(
  rawUrl,
  env = {},
  { focus = '', force = false, internalBypass = false, includeSnapshot = false } = {}
) {
  const check = validatePublicAuditUrl(rawUrl)
  if (!check.ok) {
    return {
      ok: false,
      blocked: check.code === 'SSRF_BLOCKED',
      status: check.status,
      code: check.code,
      error: check.error
    }
  }

  const targetUrl = check.url
  const parsed = check.parsed
  const origin = parsed.origin
  const cacheKey = `seo:audit:free:${await sha256Hex(targetUrl)}`

  // 公开接口忽略外部 force=1 防爬虫强制穿透抓源站；仅内部 Pro 调用可显式 bypass
  const allowBypass = Boolean(force && internalBypass)
  if (!allowBypass) {
    const cached = await edgeCacheGetJson(cacheKey)
    if (cached?.ok) {
      if (includeSnapshot) {
        const snap = await edgeCacheGetJson(`seo:snapshot:${cached.auditId}`)
        if (snap) return { ...cached, cache: 'HIT', snapshot: snap }
      } else {
        return { ...cached, cache: 'HIT' }
      }
    }
  }

  const startedAt = Date.now()
  const [pageRes, robotsRes, sitemapRes, llmsRes] = await Promise.all([
    safeFetchPublicUrl(targetUrl, { timeoutMs: 8000, maxBytes: 2 * 1024 * 1024 }),
    safeFetchPublicUrl(`${origin}/robots.txt`, { timeoutMs: 4000, maxBytes: 256 * 1024 }),
    safeFetchPublicUrl(`${origin}/sitemap.xml`, { timeoutMs: 4000, maxBytes: 512 * 1024 }),
    safeFetchPublicUrl(`${origin}/llms.txt`, { timeoutMs: 4000, maxBytes: 256 * 1024 })
  ])

  if (!pageRes.ok) {
    return {
      ok: false,
      blocked: Boolean(pageRes.blocked),
      status: pageRes.status || 502,
      code: pageRes.code || 'FETCH_ERROR',
      error: pageRes.error || '无法抓取目标页面'
    }
  }

  const html = pageRes.text || ''
  const finalUrl = pageRes.url || targetUrl
  const finalHost = new URL(finalUrl).hostname
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
  const title = titleMatch ? stripTags(titleMatch[1]) : ''
  const metas = parseMetaTags(html)
  const descMeta = metas.find(m => m.name === 'description')
  const description = descMeta?.content || ''
  const robotsMeta = metas.find(m => m.name === 'robots')?.content || ''
  const canonicals = parseLinkCanonical(html)
  const canonicalUrl = canonicals[0]?.href || ''
  const schemas = parseJsonLd(html)
  const headings = parseHeadings(html)
  const images = parseImages(html)
  const links = parseLinks(html, finalHost)
  const plainText = stripTags(html)
  const textToHtmlRatio = html.length > 0 ? Math.round((plainText.length / html.length) * 100) : 0

  const robotsOk = robotsRes.ok && robotsRes.status === 200
  const robotsText = robotsOk ? robotsRes.text || '' : ''
  const blocksThemeParam = /\?theme=/i.test(robotsText)
  const hasSitemapHint = /sitemap:/i.test(robotsText)

  const sitemapOk =
    sitemapRes.ok &&
    sitemapRes.status === 200 &&
    /<(urlset|sitemapindex)\b/i.test(sitemapRes.text || '')
  const sitemapLocCount = sitemapOk
    ? (sitemapRes.text.match(/<loc>/gi) || []).length
    : 0

  const llmsOk =
    llmsRes.ok &&
    llmsRes.status === 200 &&
    !/<html/i.test(llmsRes.text || '') &&
    (llmsRes.text || '').trim().length >= 40
  const llmsHasLinks = llmsOk && /https?:\/\//i.test(llmsRes.text || '')

  // Score calculation (0..100)
  let techScore = 100
  const issues = []

  // 1. Canonical check
  let canonicalHasQuery = false
  let canonicalHostMismatch = false
  if (!canonicalUrl) {
    techScore -= 18
    issues.push({
      id: 'missing_canonical',
      severity: 'critical',
      dimension: 'Technical SEO',
      title: '缺少 <link rel="canonical"> 权威规范标签',
      impact: '镜像子域（如 .pages.dev）或携带追踪参数 URL 会被当成重复页面，直接稀释主域名权重。',
      evidenceSnippet: html.match(/<head\b[^>]*>[\s\S]{0,360}/i)?.[0] || '<head> 未检测到 rel="canonical"'
    })
  } else {
    try {
      const cu = new URL(canonicalUrl, finalUrl)
      canonicalHasQuery = Boolean(cu.search)
      canonicalHostMismatch = cu.hostname !== finalHost
    } catch {
      canonicalHasQuery = canonicalUrl.includes('?')
    }
    if (canonicalHasQuery) {
      techScore -= 16
      issues.push({
        id: 'canonical_with_query',
        severity: 'critical',
        dimension: 'Technical SEO',
        title: 'Canonical 标签包含查询参数（存在动态参数权重污染）',
        impact: '带 ?theme= / ?utm= 的规范链接会让搜索引擎把动态变体当成独立页面收录。',
        evidenceSnippet: canonicals[0]?.raw || canonicalUrl
      })
    } else if (canonicalHostMismatch) {
      techScore -= 15
      issues.push({
        id: 'canonical_host_mismatch',
        severity: 'critical',
        dimension: 'Technical SEO',
        title: `Canonical 域名指向不匹配 (${canonicalUrl})`,
        impact: '页面规范地址指向了另一个域名（如默认模板或旧主域），导致当前子域名完全丧失索引权重。',
        evidenceSnippet: canonicals[0]?.raw || canonicalUrl
      })
    }
  }

  // 2. Title & Meta Description
  if (!title || title.length < 10) {
    techScore -= 14
    issues.push({
      id: 'weak_title',
      severity: 'critical',
      dimension: 'Technical SEO',
      title: '页面 <title> 过短或缺失',
      impact: '搜索结果首屏摘要缺失核心意图词，点击率与相关性双低。',
      evidenceSnippet: titleMatch?.[0] || '<title>（缺失）</title>'
    })
  } else if (title.length > 70) {
    techScore -= 6
  }
  if (!description || description.length < 30) {
    techScore -= 10
    issues.push({
      id: 'weak_description',
      severity: 'high',
      dimension: 'Technical SEO',
      title: 'Meta Description 描述缺失或信息量不足',
      impact: '搜索引擎与 AI 摘要生成器无法抓到清晰的一句话价值定位。',
      evidenceSnippet: descMeta?.raw || '<meta name="description" ...> 缺失'
    })
  }

  // 3. Headings
  if (headings.counts.h1 === 0) {
    techScore -= 10
    issues.push({
      id: 'missing_h1',
      severity: 'high',
      dimension: 'Technical SEO',
      title: '页面缺少语义主标题 <h1>',
      impact: '爬虫与大模型难以识别本页唯一核心主题实体。',
      evidenceSnippet: '<h1> 未检出（当前 H2 数量: ' + headings.counts.h2 + '）'
    })
  } else if (headings.counts.h1 > 2) {
    techScore -= 6
  }

  // 4. Image alt / notion image check
  if (images.genericAlt > 0 || images.missingAlt > 0) {
    const penalty = Math.min(18, images.genericAlt * 4 + images.missingAlt * 2)
    techScore -= penalty
    issues.push({
      id: 'bad_image_alt',
      severity: images.genericAlt > 0 ? 'critical' : 'high',
      dimension: 'Technical SEO',
      title:
        images.genericAlt > 0
          ? `检测到 ${images.genericAlt} 张图片使用默认无效 alt（如 notion image）`
          : `检测到 ${images.missingAlt} 张图片缺失 alt 描述`,
      impact: '默认 alt 既浪费长尾图片搜索流量，也降低了页面在辅助阅读与多模态检索中的可理解度。',
      evidenceSnippet: images.badSnippets[0] || `img total=${images.total}, missingAlt=${images.missingAlt}, genericAlt=${images.genericAlt}`
    })
  }

  // 5. robots.txt & sitemap.xml
  if (!robotsOk) {
    techScore -= 10
    issues.push({
      id: 'missing_robots',
      severity: 'high',
      dimension: 'Technical SEO',
      title: '根目录 /robots.txt 不可达或未配置',
      impact: '缺少爬虫抓取边界与 Sitemap 指引，无法屏蔽 ?theme= 等参数路由。',
      evidenceSnippet: `GET ${origin}/robots.txt -> HTTP ${robotsRes.status || 'ERR'}`
    })
  } else if (!blocksThemeParam && /notionnext|theme=/i.test(html)) {
    techScore -= 6
    issues.push({
      id: 'robots_no_theme_disallow',
      severity: 'medium',
      dimension: 'Technical SEO',
      title: 'robots.txt 未拦截 /*?theme=* 动态主题参数',
      impact: '爬虫可能抓取大量 ?theme=hexo / ?theme=heo 等重复主题参数 URL。',
      evidenceSnippet: robotsText.slice(0, 220)
    })
  }

  if (!sitemapOk) {
    techScore -= 10
    issues.push({
      id: 'missing_sitemap',
      severity: 'high',
      dimension: 'Technical SEO',
      title: '/sitemap.xml 缺失或格式非法',
      impact: '新页面与结构化知识库无法被 Google Search Console 与 AI 爬虫高效发现。',
      evidenceSnippet: `GET ${origin}/sitemap.xml -> HTTP ${sitemapRes.status || 'ERR'}`
    })
  }

  // GEO Score (0..100)
  let geoScore = 30
  if (llmsOk) {
    geoScore += 28
    if (llmsHasLinks) geoScore += 7
  } else {
    issues.push({
      id: 'missing_llms_txt',
      severity: 'critical',
      dimension: 'GEO Readiness',
      title: '未部署 /llms.txt 机器可读站点权威声明',
      impact: 'ChatGPT / Gemini / Perplexity 在检索独立站时缺少结构化业务目录与事实锚点，极易漏引或产生幻觉。',
      evidenceSnippet: `GET ${origin}/llms.txt -> HTTP ${llmsRes.status || 'ERR'} (${llmsRes.ok ? '非有效 Markdown/文本结构' : '未部署'})`
    })
  }

  const usefulSchemas = schemas.filter(s => s && s !== 'INVALID_JSON_LD')
  const hasEntitySchema = usefulSchemas.some(s =>
    ['Person', 'Organization', 'Article', 'BlogPosting', 'TechArticle', 'FAQPage', 'SoftwareApplication', 'Course', 'Product'].includes(s)
  )
  if (usefulSchemas.length > 0) geoScore += 14
  if (hasEntitySchema) {
    geoScore += 12
  } else {
    issues.push({
      id: 'missing_rich_schema',
      severity: 'critical',
      dimension: 'GEO Readiness',
      title:
        usefulSchemas.length === 0
          ? '未检测到任何 JSON-LD 结构化数据'
          : `JSON-LD 仅含基础类型 (${usefulSchemas.join(', ')})，缺少 Person / Article / SoftwareApplication 实体`,
      impact: '大模型无法把“创始人实体—专业赛道—产品/教程矩阵”绑定为可信第一顺位答案。',
      evidenceSnippet:
        usefulSchemas.length > 0
          ? `<script type="application/ld+json">@type: ${usefulSchemas.join(', ')}</script>`
          : '<script type="application/ld+json"> 未在 HTML 中找到'
    })
  }

  if (textToHtmlRatio >= 12) geoScore += 9
  else if (textToHtmlRatio >= 6) geoScore += 5
  else {
    issues.push({
      id: 'low_signal_ratio',
      severity: 'medium',
      dimension: 'GEO Readiness',
      title: `正文信息信噪比偏低 (${textToHtmlRatio}%)`,
      impact: '过多前端框架水合脚本包裹有效正文，压缩了 RAG 爬虫抓取时的有效信息密度。',
      evidenceSnippet: `HTML ${html.length} chars / 可见文本 ${plainText.length} chars (信噪比 ${textToHtmlRatio}%)`
    })
  }

  // Conversion Score (0..100)
  let conversionScore = 45
  if (links.ctaMatches >= 3) conversionScore += 30
  else if (links.ctaMatches >= 1) conversionScore += 18
  else {
    issues.push({
      id: 'missing_cta',
      severity: 'high',
      dimension: 'Conversion',
      title: '首屏与正文缺少清晰的行动召唤（CTA）动线',
      impact: '访客即使被搜索或 AI 推荐进来，读完即走，缺乏留资、免费工具或直接购买入口。',
      evidenceSnippet: `共扫描 ${links.total} 个链接，检测到高意向 CTA 锚点 ${links.ctaMatches} 个`
    })
  }
  if (links.externalRatio <= 25) conversionScore += 15
  else if (links.externalRatio <= 45) conversionScore += 8
  else {
    issues.push({
      id: 'link_juice_leak',
      severity: 'medium',
      dimension: 'Conversion',
      title: `出站外链占比过高 (${links.externalRatio}%)，存在权重与访客双流失风险`,
      impact: '过多友情链接或无关外跳链接占用黄金转化位，拉低站内漏斗流转率。',
      evidenceSnippet: `内链 ${links.internal} vs 外链 ${links.external} (外链占比 ${links.externalRatio}%)`
    })
  }
  if (robotsMeta && !/noindex/i.test(robotsMeta)) conversionScore += 10
  else if (/noindex/i.test(robotsMeta)) {
    techScore -= 40
    issues.push({
      id: 'noindex_detected',
      severity: 'critical',
      dimension: 'Technical SEO',
      title: '检测到 meta robots="noindex"，整页被禁止收录！',
      impact: '搜索引擎与外部 AI 索引器会直接丢弃本页。',
      evidenceSnippet: `<meta name="robots" content="${robotsMeta}">`
    })
  } else {
    conversionScore += 10
  }

  techScore = Math.max(5, Math.min(100, techScore))
  geoScore = Math.max(5, Math.min(100, geoScore))
  conversionScore = Math.max(5, Math.min(100, conversionScore))
  const overallScore = Math.round(techScore * 0.4 + geoScore * 0.4 + conversionScore * 0.2)

  // Sort issues: prioritize focus if matched, then severity
  const severityRank = { critical: 0, high: 1, medium: 2 }
  issues.sort((a, b) => {
    if (focus && a.id.includes(focus) !== b.id.includes(focus)) {
      return a.id.includes(focus) ? -1 : 1
    }
    return (severityRank[a.severity] ?? 9) - (severityRank[b.severity] ?? 9)
  })

  const freeTopIssues = issues.slice(0, 3)
  const lockedFindings = [
    {
      title: `定制 <head> SEO Meta 与完整 JSON-LD 实体代码（${usefulSchemas.length === 0 ? '补齐 WebSite + Person + Article' : '升级实体关联图谱'}）`,
      preview: '针对当前页面标题与业务定位直接生成可复制粘贴的修复片段'
    },
    {
      title: '专为本站撰写的 /public/llms.txt 全文（适配 ChatGPT / Gemini / Perplexity 引用格式）',
      preview: '含站点核心定位、权威文章入口、产品清单与事实边界声明'
    },
    {
      title: 'Next.js / Nginx / Cloudflare 权重收口与 301 / robots.txt 阻断配置',
      preview: '彻底封堵 ?theme= 与镜像域名收录泄漏'
    },
    {
      title: '30 个与本站业务强绑定的高购买意图 SEO & GEO 选题矩阵表',
      preview: '包含关键词、搜索意图、商业切入角度与站内转化钩子'
    }
  ]

  const auditId = `aud_${(await sha256Hex(`${targetUrl}:${Date.now()}`)).slice(0, 14)}`
  const snapshot = {
    auditId,
    targetUrl: finalUrl,
    origin,
    title,
    description,
    canonicalUrl,
    schemas: usefulSchemas,
    headings: headings.counts,
    images: { total: images.total, missingAlt: images.missingAlt, genericAlt: images.genericAlt },
    links,
    textToHtmlRatio,
    robotsOk,
    blocksThemeParam,
    sitemapOk,
    sitemapLocCount,
    llmsOk,
    scores: {
      overall: overallScore,
      technical: techScore,
      geo: geoScore,
      conversion: conversionScore
    },
    issues
  }

  // 改存 Edge Cache + Memory LRU，彻底消除免费体检对 KV 的写入（0 次 KV put）
  await edgeCachePutJson(`seo:snapshot:${auditId}`, snapshot, 86400)

  const responsePayload = {
    ok: true,
    auditId,
    targetUrl: finalUrl,
    elapsedMs: Date.now() - startedAt,
    cache: 'MISS',
    scores: snapshot.scores,
    signals: {
      titleLength: title.length,
      descriptionLength: description.length,
      canonicalUrl: canonicalUrl || null,
      canonicalClean: Boolean(canonicalUrl && !canonicalHasQuery && !canonicalHostMismatch),
      robotsOk,
      blocksThemeParam,
      hasSitemapHint,
      sitemapOk,
      sitemapLocCount,
      llmsOk,
      llmsHasLinks,
      schemas: usefulSchemas,
      h1Count: headings.counts.h1,
      h2Count: headings.counts.h2,
      imagesTotal: images.total,
      imagesBadAlt: images.missingAlt + images.genericAlt,
      ctaMatches: links.ctaMatches,
      externalRatio: links.externalRatio,
      textToHtmlRatio
    },
    topIssues: freeTopIssues,
    totalIssuesCount: issues.length,
    lockedFindings
  }

  await edgeCachePutJson(cacheKey, responsePayload, FREE_AUDIT_TTL_SEC)
  return includeSnapshot ? { ...responsePayload, snapshot } : responsePayload
}

export async function handleAuditFreeRequest(request, rawEnv) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'POST' && request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  let targetUrl = ''
  let focus = ''
  let force = false
  if (request.method === 'GET') {
    const u = new URL(request.url)
    targetUrl = u.searchParams.get('url') || ''
    focus = u.searchParams.get('focus') || ''
    force = u.searchParams.get('force') === '1'
  } else {
    let body = {}
    try {
      body = await request.json()
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body' }, { status: 400, headers })
    }
    targetUrl = body.url || ''
    focus = body.focus || ''
    force = Boolean(body.force)
  }

  const result = await runFreeAudit(targetUrl, rawEnv, { focus, force })
  if (!result.ok) {
    return jsonResponse(
      {
        ok: false,
        blocked: Boolean(result.blocked),
        code: result.code || 'AUDIT_FAILED',
        error: result.error
      },
      {
        status: result.status || 400,
        headers: { ...headers, 'X-Audit-Cache': 'BYPASS' }
      }
    )
  }

  return jsonResponse(result, {
    status: 200,
    headers: {
      ...headers,
      'X-Audit-Cache': result.cache || 'MISS'
    }
  })
}
