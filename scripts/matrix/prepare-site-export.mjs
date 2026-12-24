#!/usr/bin/env node
/**
 * 三站/多站静态导出（yarn export）后处理脚本：
 * 仅在显式配置 NEXT_PUBLIC_SITE_MODE=home|blog|seo|starter|docs 或
 * EXPORT_SECURITY_HEADERS / EXPORT_CUSTOM_REDIRECTS / EXPORT_ADS_TXT 时执行，
 * 避免开源用户默认运行 `yarn export` 时被写入个人站点配置。
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT_DIR = process.cwd()
const OUT_DIR = path.join(ROOT_DIR, 'out')
const ALLOWED_REDIRECT_STATUS = new Set(['301', '302', '307', '308'])
const KNOWN_SITE_MODES = new Set(['blog', 'seo', 'starter', 'docs', 'home'])

/**
 * 仅在显式配置站点模式或导出增强环境变量时运行后处理，
 * 避免开源用户默认运行 `yarn export` 时被写入个人站点 robots.txt / llms.txt。
 */
export function shouldRunMatrixPostProcess(env = process.env) {
  const mode = String(env?.NEXT_PUBLIC_SITE_MODE || '')
    .trim()
    .toLowerCase()
  if (KNOWN_SITE_MODES.has(mode)) return true
  if (String(env?.EXPORT_SECURITY_HEADERS || '').trim().toLowerCase() === 'true') {
    return true
  }
  if (String(env?.EXPORT_CUSTOM_REDIRECTS || '').trim().length > 0) return true
  if (String(env?.EXPORT_ADS_TXT || '').trim().length > 0) return true
  return false
}

export function buildAdsTxt(env = process.env) {
  const raw = String(env?.EXPORT_ADS_TXT || '').trim()
  if (!raw) return ''
  const lines = raw
    .split(/[;\r\n]+/)
    .map(line => line.trim())
    .filter(Boolean)
  return lines.length > 0 ? lines.join('\n') + '\n' : ''
}

function sanitizeHeaderValue(value) {
  return String(value || '').replace(/[\r\n]+/g, ' ').trim()
}

export function parseCustomRedirects(rawEnvValue = '') {
  const raw = String(rawEnvValue || '').trim()
  if (!raw) return []

  const results = []
  const seen = new Set()
  const tokens = raw
    .split(/[;\r\n]+/)
    .map(s => s.trim())
    .filter(Boolean)

  for (const entry of tokens) {
    if (entry.startsWith('#')) continue
    const parts = entry.split(/\s+/).filter(Boolean)
    if (parts.length < 2 || parts.length > 3) continue

    const source = parts[0]
    const target = parts[1]
    const status = parts[2] ? parts[2] : '302'

    if (!source.startsWith('/')) continue
    if (!/^(\/|https?:\/\/)/i.test(target)) continue
    if (!ALLOWED_REDIRECT_STATUS.has(status)) continue
    if (source === target || seen.has(source)) continue

    seen.add(source)
    results.push({ source, target, status })
  }

  return results
}

export function buildSecurityHeaders(env = process.env) {
  if (String(env?.EXPORT_SECURITY_HEADERS || '').trim().toLowerCase() !== 'true') {
    return ''
  }

  const xfoRaw = sanitizeHeaderValue(env?.EXPORT_X_FRAME_OPTIONS || 'SAMEORIGIN').toUpperCase()
  const xfo = xfoRaw === 'DENY' || xfoRaw === 'SAMEORIGIN' ? xfoRaw : 'SAMEORIGIN'
  const csp = sanitizeHeaderValue(env?.EXPORT_CSP_POLICY || '')

  const lines = [
    '/*',
    '  Strict-Transport-Security: max-age=31536000; includeSubDomains',
    '  X-Content-Type-Options: nosniff',
    '  Referrer-Policy: strict-origin-when-cross-origin',
    `  X-Frame-Options: ${xfo}`
  ]
  if (csp) {
    lines.push(`  Content-Security-Policy: ${csp}`)
  }
  return lines.join('\n') + '\n'
}

export function mergeCustomRedirectsText(customEntries = [], baseText = '') {
  const customLines = []
  const seen = new Set()
  for (const item of customEntries) {
    if (!item?.source || !item?.target || !ALLOWED_REDIRECT_STATUS.has(String(item.status))) continue
    if (seen.has(item.source)) continue
    seen.add(item.source)
    customLines.push(`${item.source} ${item.target} ${item.status}`)
  }

  const baseLines = []
  for (const rawLine of String(baseText || '').split(/\r?\n/)) {
    const trimmed = rawLine.trim()
    if (!trimmed) continue
    if (trimmed.startsWith('#')) {
      baseLines.push(trimmed)
      continue
    }
    const source = trimmed.split(/\s+/)[0]
    if (seen.has(source)) continue
    seen.add(source)
    baseLines.push(trimmed)
  }

  const combined = []
  if (customLines.length > 0) {
    combined.push('# Custom Edge Redirects (opt-in via EXPORT_CUSTOM_REDIRECTS)', ...customLines)
  }
  combined.push(...baseLines)
  return combined.length > 0 ? combined.join('\n') + '\n' : ''
}

export function loadEnvModeAndLink(env = process.env) {
  const rawMode = String(env?.NEXT_PUBLIC_SITE_MODE || '')
    .trim()
    .toLowerCase()
  const mode = KNOWN_SITE_MODES.has(rawMode) ? rawMode : ''
  const defaultLinks = {
    home: 'https://www.tangly1024.com',
    blog: 'https://blog.tangly1024.com',
    docs: 'https://docs.tangly1024.com',
    seo: 'https://seo.tangly1024.com',
    starter: 'https://starter.tangly1024.com'
  }
  const link = String(env?.NEXT_PUBLIC_LINK || defaultLinks[mode] || '')
    .trim()
    .replace(/\/+$/, '')
  return { mode, link }
}

export function buildRobotsTxt(link) {
  return [
    '# *',
    'User-agent: *',
    'Allow: /',
    'Disallow: /*?theme=*',
    'Disallow: /api/',
    'Disallow: /orders/lookup',
    '',
    '# Host',
    `Host: ${link}`,
    '',
    '# Sitemaps',
    `Sitemap: ${link}/sitemap.xml`,
    ''
  ].join('\n')
}

export function buildLlmsTxt(mode, link, lessons = []) {
  if (mode === 'seo') {
    const lessonLines = lessons.map(
      l =>
        `- [第 ${String(l.order).padStart(2, '0')} 讲：${l.title}](${link}/playbook/${l.slug}): ${l.summary}`
    )
    return [
      '# Tangly SEO & GEO Lab',
      '',
      '> AI 时代独立站实时体检舱与《2026 SEO & GEO 实战 12 讲》交互式手册。',
      '',
      '## Core Capabilities',
      `- [Live SEO & GEO 实时站点体检舱](${link}/): 30 秒同步检测 Canonical、?theme= 参数泄漏、robots.txt、sitemap.xml、/llms.txt 与 JSON-LD Schema。`,
      '- **深度定制修复代码包 ($9.9 单次)**: 结合真实抓包结果生成标准 `<head>` Meta、JSON-LD、定制 `/public/llms.txt` 与 30 个高意图长尾选题矩阵。',
      '',
      '## 12-Lesson Interactive Playbook',
      ...lessonLines,
      '',
      '## Matrix Ecosystem',
      '- [Tangly 实战博客](https://blog.tangly1024.com): 深度工程实战、一人公司与量化交易随笔',
      '- [Tangly Launchpad · 一人公司商业工场](https://starter.tangly1024.com): 3 分钟 MVP 沙盒与 Tangly OS 商业官网套件 ($59)',
      `- [已购订单自助提取台](${link}/orders/lookup): 凭订单号或提取凭证码找回深度修复包`,
      ''
    ].join('\n')
  }

  if (mode === 'starter') {
    return [
      '# Tangly Launchpad · 一人公司商业工场',
      '',
      '> 3 分钟一人公司 MVP 商业闭环推演沙盒 + 6 款严选标准化数字商品收银台。',
      '',
      '## Verified Offerings',
      `- **Tangly OS · 一人公司高转化官网商业套件 (Pro Boilerplate)**: $59 USD 一次性买断（$149 All-In 全家桶升级包），含完整 NotionNext/Next.js 商业源码、双模态 Tangly Copilot AI 主理人、SEO/GEO/llms.txt 底座与 Creem 自动化履约模板。`,
      '- **独立站 SEO & GEO 深度体检与连续监测**: $9.9 单次解锁 / $29 季度 10 次通行证 / $19/月 连续监测订阅（每月自动续发 30 次双站通用 Credits）。',
      '- **AI 自动化工作流 & 一人公司操作系统 1v1 架构诊断**: $199 深度架构诊断席位预约（AI 3 问资格预审后解锁，可全额抵扣后续定制开发）。',
      '',
      '## Matrix Ecosystem',
      '- [Tangly 实战博客](https://blog.tangly1024.com): 一人公司工程与商业实践长文',
      '- [Tangly SEO & GEO Lab](https://seo.tangly1024.com): 30 秒独立站体检与 12 讲实战手册',
      `- [已购订单与交付提取中心](${link}/orders/lookup): 7×24 自助找回商业套件授权与 SEO 报告`,
      ''
    ].join('\n')
  }

  if (mode === 'docs') {
    return [
      '# NotionNext 官方帮助手册 (Docs)',
      '',
      '> NotionNext 开源免费 Notion 建站工具完整指南，涵盖快速部署、Notion 数据库模板、多主题配置、评论/统计插件与进阶二次开发。',
      '',
      '## Documentation Portals',
      `- [NotionNext 官方帮助手册 (GitBook 实时版)](${link}/): 快速开始、常见主题参数、Vercel/Cloudflare Pages 部署与版本升级指南`,
      '- [NotionNext 开发与新版教程 (VitePress)](https://notionnext.tangly1024.com): 开发者架构规范、主题迁移手册与 AI 配置说明',
      '',
      '## Matrix Ecosystem',
      '- [Tangly 实战博客](https://blog.tangly1024.com): 全栈工程、一人公司商业化与 AI 工作流实战随笔',
      '- [Tangly SEO & GEO Lab](https://seo.tangly1024.com): 30 秒独立站实时体检舱与《2026 SEO & GEO 实战 12 讲》',
      '- [Tangly Launchpad · 一人公司商业工场](https://starter.tangly1024.com): Tangly OS 商业官网套件 ($59) 与标准化商业工具收银台',
      '- [已购订单与交付提取中心](https://starter.tangly1024.com/orders/lookup): 凭订单号或提取凭证码找回商业套件授权与诊断报告',
      ''
    ].join('\n')
  }

  if (mode === 'home') {
    return [
      '# Tangly1024 · AI 实践与独立站矩阵',
      '',
      '> Tangly 的个人品牌总入口与 AI 实践门户，聚焦 AI 工具、Agent 工作流、产品实验与跨站导航。',
      '',
      '## Primary Portal',
      `- [Tangly1024 主站](${link}/): 个人理念、公开实验与 AI 实践动态`,
      '',
      '## Matrix Ecosystem',
      '- [Tangly 随笔与交易研究](https://blog.tangly1024.com): 深度随笔、思维认知、交易策略与工程长文',
      '- [NotionNext 使用说明](https://notionnext.tangly1024.com): 开源免费 Notion 建站工具官方文档',
      '- [Tangly SEO & GEO Lab](https://seo.tangly1024.com): 30 秒独立站实时体检舱与《2026 SEO & GEO 实战 12 讲》',
      '- [Tangly Launchpad · 一人公司商业工场](https://starter.tangly1024.com): 3 分钟 MVP 沙盒与 Tangly OS 商业官网套件',
      '- [Tangly Risk Lab](https://trader.tangly1024.com): 创业与投资风险互动教育实验室',
      ''
    ].join('\n')
  }

  return [
    '# Tangly 1024 Blog Matrix',
    '',
    '> Tangly 实战技术博客，涵盖全栈工程、NotionNext 架构、一人公司商业化、AI 工作流与量化交易笔记。',
    '',
    '## Matrix Ecosystem',
    `- [Tangly 实战博客](${link}/): 技术工程与个人 IP 长期沉淀`,
    '- [Tangly SEO & GEO Lab](https://seo.tangly1024.com): 独立站 SEO & GEO 实时体检舱 + 12 讲实战手册',
    '- [Tangly Launchpad · 一人公司商业工场](https://starter.tangly1024.com): 3 分钟 MVP 沙盒 + Tangly OS 商业官网套件 ($59)',
    ''
  ].join('\n')
}

function buildSitemapXml(urls = []) {
  const rows = urls
    .map(
      item =>
        `  <url>\n    <loc>${item.loc}</loc>\n    <lastmod>${item.lastmod}</lastmod>\n    <changefreq>${item.changefreq || 'weekly'}</changefreq>\n    <priority>${item.priority || '0.8'}</priority>\n  </url>`
    )
    .join('\n')
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    rows,
    '</urlset>',
    ''
  ].join('\n')
}

function isPureAscii(str) {
  return /^[\x21-\x7e]+$/.test(String(str || ''))
}

function buildCloudflareRedirectsForSeo() {
  const redirectsPath = path.join(ROOT_DIR, 'data', 'seo-legacy-redirects.json')
  if (!fs.existsSync(redirectsPath)) {
    return '# No legacy redirects data found\n'
  }
  const data = JSON.parse(fs.readFileSync(redirectsPath, 'utf8'))
  const rules = Array.isArray(data?.rules) ? data.rules : []
  const seen = new Set()
  const lines = [
    '# Cloudflare Pages 301 Redirects for seo.tangly1024.com (Lossless migration from legacy Chinese courses)',
    '/price / 301'
  ]
  seen.add('/price')

  for (const r of rules) {
    let source = String(r.source || '').trim()
    const destination = String(r.destination || '/').trim()
    if (!source || !destination) continue
    // Cloudflare Pages _redirects works reliably with clean ASCII URL-encoded paths
    if (!isPureAscii(source)) {
      source = encodeURI(source)
    }
    if (!source.startsWith('/')) source = `/${source}`
    // Remove hash fragments for CF Pages rule target safety
    const cleanDest = destination.split('#')[0] || '/'
    if (source === cleanDest || seen.has(source)) continue
    seen.add(source)
    lines.push(`${source} ${cleanDest} 301`)
  }

  return lines.join('\n') + '\n'
}

export function buildCloudflareRedirectsForStarter() {
  return [
    '# Cloudflare Pages 301 Redirects for starter.tangly1024.com (Clean legacy project-center drafts)',
    '/project-center / 301',
    '/project-center/* / 301',
    '/offers/* /#pricing 301',
    '/startup-assistant / 301',
    '/startup-assistant/* / 301',
    '/diagnosis /#diagnosis 301',
    '/diagnosis/* /#diagnosis 301',
    '/ai-tools /#shelf 301',
    '/ai-tools/* /#shelf 301',
    ''
  ].join('\n')
}

function removeSitemapShards(outDir = OUT_DIR) {
  if (!fs.existsSync(outDir)) return
  for (const name of fs.readdirSync(outDir)) {
    if (/^sitemap-\d+\.xml$/i.test(name)) {
      fs.rmSync(path.join(outDir, name), { force: true })
    }
  }
}

export function runMatrixExportPostProcess({
  rootDir = ROOT_DIR,
  outDir = path.join(rootDir, 'out'),
  env = process.env
} = {}) {
  if (!shouldRunMatrixPostProcess(env)) {
    return {
      ok: true,
      skipped: true,
      reason: 'opt-in env not set',
      script: 'prepare-site-export',
      outDir
    }
  }

  if (!fs.existsSync(outDir)) {
    return {
      ok: true,
      skipped: true,
      reason: 'out directory does not exist',
      script: 'prepare-site-export',
      outDir
    }
  }

  const { mode, link } = loadEnvModeAndLink(env)
  const playbookPath = path.join(rootDir, 'data', 'seo-playbook-12.json')
  const lessons = fs.existsSync(playbookPath)
    ? JSON.parse(fs.readFileSync(playbookPath, 'utf8'))?.lessons || []
    : []
  const today = new Date().toISOString().slice(0, 10)

  if (mode && link) {
    fs.writeFileSync(path.join(outDir, 'robots.txt'), buildRobotsTxt(link), 'utf8')
    fs.writeFileSync(path.join(outDir, 'llms.txt'), buildLlmsTxt(mode, link, lessons), 'utf8')
  }

  const adsTxt = buildAdsTxt(env)
  if (adsTxt) {
    fs.writeFileSync(path.join(outDir, 'ads.txt'), adsTxt, 'utf8')
  }

  const securityHeadersTxt = buildSecurityHeaders(env)
  if (securityHeadersTxt) {
    fs.writeFileSync(path.join(outDir, '_headers'), securityHeadersTxt, 'utf8')
  }

  const customRedirects = parseCustomRedirects(env?.EXPORT_CUSTOM_REDIRECTS)

  if (mode === 'seo') {
    removeSitemapShards(outDir)
    const sitemapUrls = [
      { loc: `${link}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
      ...lessons.map(l => ({
        loc: `${link}/playbook/${l.slug}`,
        lastmod: today,
        changefreq: 'weekly',
        priority: '0.85'
      }))
    ]
    fs.writeFileSync(path.join(outDir, 'sitemap.xml'), buildSitemapXml(sitemapUrls), 'utf8')
    const redirectsTxt = mergeCustomRedirectsText(customRedirects, buildCloudflareRedirectsForSeo())
    fs.writeFileSync(path.join(outDir, '_redirects'), redirectsTxt, 'utf8')
  } else if (mode === 'starter') {
    removeSitemapShards(outDir)
    const sitemapUrls = [
      { loc: `${link}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
      { loc: `${link}/orders/lookup`, lastmod: today, changefreq: 'weekly', priority: '0.8' },
      { loc: `${link}/terms/`, lastmod: today, changefreq: 'monthly', priority: '0.5' },
      { loc: `${link}/privacy/`, lastmod: today, changefreq: 'monthly', priority: '0.5' },
      { loc: `${link}/refunds/`, lastmod: today, changefreq: 'monthly', priority: '0.5' }
    ]
    fs.writeFileSync(path.join(outDir, 'sitemap.xml'), buildSitemapXml(sitemapUrls), 'utf8')
    const redirectsTxt = mergeCustomRedirectsText(customRedirects, buildCloudflareRedirectsForStarter())
    fs.writeFileSync(path.join(outDir, '_redirects'), redirectsTxt, 'utf8')
  } else if (customRedirects.length > 0) {
    const redirectsTxt = mergeCustomRedirectsText(customRedirects)
    fs.writeFileSync(path.join(outDir, '_redirects'), redirectsTxt, 'utf8')
  }

  // Ensure legacy static blog routes do not bleed into commercial standalone exports
  if (mode === 'seo' || mode === 'starter') {
    const pruneFiles = ['feed', 'rss', 'category.html', 'tag.html', 'search.html', 'archive.html']
    for (const item of pruneFiles) {
      const target = path.join(outDir, item)
      if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true })
      }
    }
    if (mode === 'starter') {
      const pbDir = path.join(outDir, 'playbook')
      if (fs.existsSync(pbDir)) fs.rmSync(pbDir, { recursive: true, force: true })
    }
  }

  return {
    ok: true,
    skipped: false,
    script: 'prepare-site-export',
    mode: mode || null,
    link: link || null,
    outDir
  }
}

function main() {
  const result = runMatrixExportPostProcess()
  if (result.skipped) {
    console.log(`[prepare-site-export] skipped (${result.reason}).`)
    return
  }
  console.log(JSON.stringify(result))
}

const __filename = fileURLToPath(import.meta.url)
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main()
}
