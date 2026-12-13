#!/usr/bin/env node
/**
 * 三站静态导出（yarn export）后处理脚本：
 * 根据 NEXT_PUBLIC_SITE_MODE=blog|seo|starter 为 out/ 生成站点隔离的
 * robots.txt、llms.txt、sitemap.xml 与 _redirects。
 */

import fs from 'node:fs'
import path from 'node:path'

const ROOT_DIR = process.cwd()
const OUT_DIR = path.join(ROOT_DIR, 'out')

function loadEnvModeAndLink() {
  const mode = String(process.env.NEXT_PUBLIC_SITE_MODE || 'blog')
    .trim()
    .toLowerCase()
  const defaultLinks = {
    blog: 'https://blog.tangly1024.com',
    seo: 'https://seo.tangly1024.com',
    starter: 'https://starter.tangly1024.com'
  }
  const link = String(
    process.env.NEXT_PUBLIC_LINK || defaultLinks[mode] || defaultLinks.blog
  )
    .trim()
    .replace(/\/+$/, '')
  return { mode, link }
}

function buildRobotsTxt(link) {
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

function buildLlmsTxt(mode, link, lessons = []) {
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
      '> 3 分钟一人公司 MVP 商业闭环推演沙盒 + 3 款严选标准化数字商品收银台。',
      '',
      '## Verified Offerings',
      `- **Tangly OS · 一人公司高转化官网商业套件 (Pro Boilerplate)**: $59 USD 一次性买断，含完整 NotionNext/Next.js 商业源码、双模态 Tangly Copilot AI 主理人、SEO/GEO/llms.txt 底座与 Lemon Squeezy 自动化履约模板。`,
      '- **独立站 SEO & GEO 深度体检与 30 天增长弹药包**: $9.9 单次解锁 / $29 十次通行证，适用于 seo.tangly1024.com 与 starter.tangly1024.com 双站通用核销。',
      '- **AI 自动化工作流 & 一人公司操作系统 1v1 架构诊断**: $199 深度架构诊断席位预约（AI 3 问资格预审后解锁，可全额抵扣后续定制开发）。',
      '',
      '## Matrix Ecosystem',
      '- [Tangly 实战博客](https://blog.tangly1024.com): 一人公司工程与商业实践长文',
      '- [Tangly SEO & GEO Lab](https://seo.tangly1024.com): 30 秒独立站体检与 12 讲实战手册',
      `- [已购订单与交付提取中心](${link}/orders/lookup): 7×24 自助找回商业套件授权与 SEO 报告`,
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

function buildCloudflareRedirectsForStarter() {
  return [
    '# Cloudflare Pages 301 Redirects for starter.tangly1024.com (Clean legacy project-center drafts)',
    '/project-center / 301',
    '/project-center/* / 301',
    '/offers/* /#pricing 301',
    '/startup-assistant / 301',
    '/startup-assistant/* / 301',
    ''
  ].join('\n')
}

function removeSitemapShards() {
  if (!fs.existsSync(OUT_DIR)) return
  for (const name of fs.readdirSync(OUT_DIR)) {
    if (/^sitemap-\d+\.xml$/i.test(name)) {
      fs.rmSync(path.join(OUT_DIR, name), { force: true })
    }
  }
}

function main() {
  if (!fs.existsSync(OUT_DIR)) {
    console.log('[prepare-site-export] out/ directory does not exist yet; skipping post-process.')
    return
  }

  const { mode, link } = loadEnvModeAndLink()
  const playbookPath = path.join(ROOT_DIR, 'data', 'seo-playbook-12.json')
  const lessons = fs.existsSync(playbookPath)
    ? JSON.parse(fs.readFileSync(playbookPath, 'utf8'))?.lessons || []
    : []
  const today = new Date().toISOString().slice(0, 10)

  fs.writeFileSync(path.join(OUT_DIR, 'robots.txt'), buildRobotsTxt(link), 'utf8')
  fs.writeFileSync(path.join(OUT_DIR, 'llms.txt'), buildLlmsTxt(mode, link, lessons), 'utf8')

  if (mode === 'seo') {
    removeSitemapShards()
    const sitemapUrls = [
      { loc: `${link}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
      ...lessons.map(l => ({
        loc: `${link}/playbook/${l.slug}`,
        lastmod: today,
        changefreq: 'weekly',
        priority: '0.85'
      }))
    ]
    fs.writeFileSync(path.join(OUT_DIR, 'sitemap.xml'), buildSitemapXml(sitemapUrls), 'utf8')
    const redirectsTxt = buildCloudflareRedirectsForSeo()
    fs.writeFileSync(path.join(OUT_DIR, '_redirects'), redirectsTxt, 'utf8')
  } else if (mode === 'starter') {
    removeSitemapShards()
    const sitemapUrls = [
      { loc: `${link}/`, lastmod: today, changefreq: 'daily', priority: '1.0' }
    ]
    fs.writeFileSync(path.join(OUT_DIR, 'sitemap.xml'), buildSitemapXml(sitemapUrls), 'utf8')
    fs.writeFileSync(path.join(OUT_DIR, '_redirects'), buildCloudflareRedirectsForStarter(), 'utf8')
  }

  // Ensure legacy static blog routes do not bleed into commercial standalone exports
  if (mode === 'seo' || mode === 'starter') {
    const pruneFiles = ['feed', 'rss', 'category.html', 'tag.html', 'search.html', 'archive.html']
    for (const item of pruneFiles) {
      const target = path.join(OUT_DIR, item)
      if (fs.existsSync(target)) {
        fs.rmSync(target, { recursive: true, force: true })
      }
    }
    if (mode === 'starter') {
      const pbDir = path.join(OUT_DIR, 'playbook')
      if (fs.existsSync(pbDir)) fs.rmSync(pbDir, { recursive: true, force: true })
    }
  }

  console.log(
    JSON.stringify({
      ok: true,
      script: 'prepare-site-export',
      mode,
      link,
      outDir: OUT_DIR
    })
  )
}

main()
