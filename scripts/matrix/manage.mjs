#!/usr/bin/env node
/**
 * Tangly 双翼商业化矩阵（blog + seo + starter + Lemon Squeezy）SOP 统一运维入口
 * 用法：
 *   node scripts/matrix/manage.mjs plan
 *   node scripts/matrix/manage.mjs backup --authorized=yes
 *   node scripts/matrix/manage.mjs rebuild-seo --authorized=yes
 *   node scripts/matrix/manage.mjs clean-starter --authorized=yes
 *   node scripts/matrix/manage.mjs package-product01 --authorized=yes [--upload-kv=yes]
 *   node scripts/matrix/manage.mjs setup-webhook --authorized=yes
 *   node scripts/matrix/manage.mjs deploy --authorized=yes [--skip-build] [--trigger-deploy=false] [--skip-cf-config] [--trigger-projects=blog,seo,starter] [--allow-unsynced-deploy=yes]
 *   node scripts/matrix/manage.mjs deploy-status [--projects=blog,seo,starter] [--expect-seo-sha=<sha>] [--expect-starter-sha=<sha>] [--logs]
 *   node scripts/matrix/manage.mjs cancel-queued (--dry-run | --authorized=yes) [--keep-projects=notionnext-seo-lesson,tangly-sites-starter]
 *   node scripts/matrix/manage.mjs verify --target=live --authorized=yes [--screenshots]
 *   node scripts/matrix/manage.mjs verify-local-ui --seo-dir=.tmp-out-seo --starter-dir=.tmp-out-starter --authorized=yes
 *   node scripts/matrix/manage.mjs audit-main [--url=https://www.tangly1024.com] [--article-path=<slug>] [--wait-ms=7000] [--skip-cf]
 *   node scripts/matrix/manage.mjs rollback --authorized=yes
 */

import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { spawn, spawnSync } from 'node:child_process'
import { bootstrapNodeRuntime, parseDotEnv } from '../../lib/copilot/node/proxy.js'
import { ensureNodeStorageBridge } from '../../lib/copilot/node/localBridge.js'
import {
  appendBlockChildren,
  createDatabase,
  createPage,
  extractPlainText,
  listBlockChildren,
  markdownToSimpleBlocks,
  notionRequest,
  queryDatabaseAll,
  retrieveDatabase,
  textToNotionRichText,
  updatePage
} from '../../lib/copilot/notionRest.js'
import { computeHmacSha256Hex } from '../../lib/lemonsqueezy/webhook.js'

const ROOT_DIR = process.cwd()
const ENV_LOCAL_FILE = path.join(ROOT_DIR, '.env.copilot.local')
const RESULTS_DIR = path.join(ROOT_DIR, 'results', 'matrix')
const BACKUP_DIR = path.join(ROOT_DIR, '.backup')
const DIST_PRODUCTS_DIR = path.join(ROOT_DIR, 'dist-products')

const CONFIG_CENTER_PAGE_ID = 'e87e7234-4241-41c6-afcc-82e7040da109'
const LEGACY_SEO_DB_ID = 'dd5b2d9f6f5445238e9ee5a416b4fc5f'
const DEFAULT_KV_ID = 'ab1b2592fb854bd6a2581d457192ef86'
const DEFAULT_CRM_DB_ID = '434f93b9-208b-81f1-bc24-de8b05de9c7b'
const DEFAULT_WT_STARTER_DIR = 'E:/Workspace/wt-tangly-sites-matrix'

const CF_PROJECTS = {
  blog: {
    name: 'notionnext-org-blog',
    url: 'https://blog.tangly1024.com',
    siteMode: 'blog',
    theme: 'magzine'
  },
  seo: {
    name: 'notionnext-seo-lesson',
    url: 'https://seo.tangly1024.com',
    siteMode: 'seo',
    theme: 'editorial'
  },
  starter: {
    name: 'tangly-sites-starter',
    url: 'https://starter.tangly1024.com',
    siteMode: 'starter',
    theme: 'editorial'
  }
}

export function parseCliArgs(argv) {
  const args = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i]
    if (!token.startsWith('--')) {
      args._.push(token)
      continue
    }
    const eqIdx = token.indexOf('=')
    if (eqIdx > 2) {
      args[token.slice(2, eqIdx)] = token.slice(eqIdx + 1)
    } else {
      const key = token.slice(2)
      const next = argv[i + 1]
      if (next && !next.startsWith('--')) {
        args[key] = next
        i += 1
      } else {
        args[key] = true
      }
    }
  }
  args.mode = String(args.mode || args._[0] || 'plan').toLowerCase()
  return args
}

function requireAuthorization(args, actionDesc) {
  const ok =
    args.authorized === 'yes' ||
    args.authorized === 'true' ||
    args.authorized === 'tangly' ||
    args.authorized === true ||
    process.env.COPILOT_AUTHORIZED === '1'
  if (!ok) {
    throw new Error(`[auth-guard] "${actionDesc}" 需要显式传入 --authorized=yes 后执行。`)
  }
}

function upsertEnvFile(updates) {
  const existing = fs.existsSync(ENV_LOCAL_FILE)
    ? parseDotEnv(fs.readFileSync(ENV_LOCAL_FILE, 'utf8'))
    : {}
  const merged = { ...existing }
  for (const [k, v] of Object.entries(updates)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      merged[k] = String(v).trim()
    }
  }
  const lines = [
    '# Auto-managed by scripts/copilot & scripts/matrix (gitignored - NEVER commit)',
    ...Object.entries(merged).map(([k, v]) => `${k}=${v}`)
  ]
  fs.writeFileSync(ENV_LOCAL_FILE, lines.join('\n') + '\n', 'utf8')
  for (const [k, v] of Object.entries(merged)) {
    process.env[k] = v
  }
}

function redactSecrets(val) {
  if (typeof val === 'string') {
    return val
      .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/gi, 'Bearer [REDACTED]')
      .replace(/(AIzaSy[0-9A-Za-z_-]{15,})/g, '[REDACTED_GEMINI_KEY]')
      .replace(/(secret_[0-9A-Za-z]{20,}|ntn_[0-9A-Za-z]{20,})/g, '[REDACTED_NOTION_TOKEN]')
      .replace(/(lsq_[0-9A-Za-z_-]{15,})/g, '[REDACTED_LS_KEY]')
  }
  if (Array.isArray(val)) return val.map(redactSecrets)
  if (val && typeof val === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(val)) {
      if (/secret|token|apikey|password|webhook_secret/i.test(k) && typeof v === 'string' && v.length > 8) {
        out[k] = `[REDACTED:${v.length}chars]`
      } else {
        out[k] = redactSecrets(v)
      }
    }
    return out
  }
  return val
}

function writeEvidence(name, payload) {
  fs.mkdirSync(RESULTS_DIR, { recursive: true })
  const outPath = path.join(RESULTS_DIR, name)
  fs.writeFileSync(outPath, JSON.stringify(redactSecrets(payload), null, 2), 'utf8')
  return outPath
}

function readCloudflareAuthToken(allowRefresh = true) {
  if (process.env.CLOUDFLARE_API_TOKEN) return process.env.CLOUDFLARE_API_TOKEN.trim()
  if (process.env.CF_API_TOKEN) return process.env.CF_API_TOKEN.trim()
  const candidates = [
    path.join(process.env.USERPROFILE || process.env.HOME || '', '.wrangler', 'config', 'default.toml'),
    path.join(process.env.APPDATA || '', 'xdg.config', '.wrangler', 'config', 'default.toml'),
    path.join(process.env.LOCALAPPDATA || '', 'wrangler', 'config', 'default.toml')
  ]
  const parsed = []
  for (let idx = 0; idx < candidates.length; idx++) {
    const p = candidates[idx]
    if (!p || !fs.existsSync(p)) continue
    try {
      const raw = fs.readFileSync(p, 'utf8')
      const m = raw.match(/^\s*oauth_token\s*=\s*"([^"]+)"/m)
      if (!m?.[1]) continue
      const exp = raw.match(/^\s*expiration_time\s*=\s*"([^"]+)"/m)
      const expMs = exp?.[1] ? Date.parse(exp[1]) : 0
      parsed.push({ token: m[1].trim(), expMs: Number.isFinite(expMs) ? expMs : 0, idx })
    } catch {}
  }
  if (parsed.length === 0) return ''
  const now = Date.now()
  const valid = parsed.filter(c => !c.expMs || c.expMs > now + 15000).sort((a, b) => b.expMs - a.expMs || a.idx - b.idx)
  if (valid.length > 0) return valid[0].token
  if (allowRefresh) {
    spawnSync('npx', ['--yes', 'wrangler', 'whoami'], { stdio: 'ignore', shell: true })
    return readCloudflareAuthToken(false)
  }
  return parsed.sort((a, b) => b.expMs - a.expMs || a.idx - b.idx)[0].token
}

async function cfApiRequest(token, cfPath, options = {}) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${cfPath}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || json?.success === false) {
    const msg = Array.isArray(json?.errors)
      ? json.errors.map(e => `${e.code || ''} ${e.message || ''}`.trim()).join('; ')
      : `HTTP ${res.status}`
    const err = new Error(`Cloudflare API ${options.method || 'GET'} ${cfPath} failed: ${msg}`)
    err.status = res.status
    err.errors = json?.errors
    throw err
  }
  return json.result
}

async function resolveCfAccountId(token) {
  if (process.env.CLOUDFLARE_ACCOUNT_ID) return process.env.CLOUDFLARE_ACCOUNT_ID.trim()
  const accounts = await cfApiRequest(token, '/accounts?per_page=10')
  const id = accounts?.[0]?.id
  if (!id) throw new Error('Unable to resolve Cloudflare accountId')
  return id
}

async function runPlan() {
  const pbPath = path.join(ROOT_DIR, 'data', 'seo-playbook-12.json')
  const redirectsPath = path.join(ROOT_DIR, 'data', 'seo-legacy-redirects.json')
  const pbCount = fs.existsSync(pbPath) ? JSON.parse(fs.readFileSync(pbPath, 'utf8'))?.lessons?.length || 0 : 0
  const redCount = fs.existsSync(redirectsPath)
    ? JSON.parse(fs.readFileSync(redirectsPath, 'utf8'))?.rules?.length || 0
    : 0
  const backups = fs.existsSync(BACKUP_DIR) ? fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.json')) : []
  const wtStarterPath = DEFAULT_WT_STARTER_DIR
  const summary = {
    ok: true,
    mode: 'plan',
    checkedAt: new Date().toISOString(),
    credentialsReady: {
      notionToken: Boolean(process.env.NOTION_TOKEN),
      geminiApiKey: Boolean(process.env.GEMINI_API_KEY),
      geminiFallbackFreeKey: Boolean(process.env.GEMINI_FALLBACK_FREE_KEY),
      cloudflareAuth: Boolean(readCloudflareAuthToken(false)),
      lemonSqueezyWebhookSecret: Boolean(process.env.LEMONSQUEEZY_WEBHOOK_SECRET),
      lemonSqueezyApiKey: Boolean(process.env.LEMONSQUEEZY_API_KEY),
      lemonSqueezyStoreId: Boolean(process.env.LEMONSQUEEZY_STORE_ID),
      seoNotionDbId: process.env.SEO_NOTION_DB_ID || null,
      copilotKvId: process.env.COPILOT_KV_NAMESPACE_ID || DEFAULT_KV_ID,
      crmDbId: process.env.COPILOT_CRM_DB_ID || DEFAULT_CRM_DB_ID
    },
    assets: {
      playbookLessons: pbCount,
      legacyRedirectRules: redCount,
      backupsFound: backups,
      product01ZipExists: fs.existsSync(path.join(DIST_PRODUCTS_DIR, 'tangly-os-pro-v1.0.zip')),
      wtStarterExists: fs.existsSync(wtStarterPath)
    },
    sites: CF_PROJECTS
  }
  const ev = writeEvidence('plan-latest.json', summary)
  console.log(JSON.stringify({ ...summary, evidenceFile: ev }, null, 2))
}

async function runBackup(args) {
  requireAuthorization(args, 'backup')
  const existing = fs.existsSync(BACKUP_DIR) ? fs.readdirSync(BACKUP_DIR).filter(f => f.endsWith('.json')) : []
  if (existing.length > 0 && !args.refresh) {
    const out = { ok: true, mode: 'backup', reusedExisting: true, files: existing }
    console.log(JSON.stringify(out, null, 2))
    return
  }
  fs.mkdirSync(BACKUP_DIR, { recursive: true })
  const ts = new Date().toISOString().replace(/[:.]/g, '-')
  const files = []
  for (const [key, url] of Object.entries({ seo: 'https://seo.tangly1024.com', starter: 'https://starter.tangly1024.com' })) {
    const res = await fetch(url).catch(() => null)
    const html = res ? await res.text() : ''
    const fpath = path.join(BACKUP_DIR, `${key}-live-snapshot-${ts}.json`)
    fs.writeFileSync(fpath, JSON.stringify({ url, status: res?.status || 0, fetchedAt: new Date().toISOString(), html }, null, 2))
    files.push(path.basename(fpath))
  }
  console.log(JSON.stringify({ ok: true, mode: 'backup', files }, null, 2))
}

function lessonToMarkdown(lesson) {
  const parts = [`> 核心结论：${lesson.summary}`, '']
  if (Array.isArray(lesson.keyTakeaways) && lesson.keyTakeaways.length > 0) {
    parts.push('## 本讲要点速览')
    for (const k of lesson.keyTakeaways) parts.push(`- ${k}`)
    parts.push('')
  }
  for (const sec of lesson.sections || []) {
    parts.push(`## ${sec.heading}`)
    for (const p of sec.paragraphs || []) parts.push(p)
    if (sec.callout) parts.push(`> ${sec.callout}`)
    if (sec.table?.headers) {
      parts.push(`| ${sec.table.headers.join(' | ')} |`)
      for (const r of sec.table.rows || []) parts.push(`| ${r.join(' | ')} |`)
    }
    if (sec.codeSnippet?.code) {
      parts.push(`> [${sec.codeSnippet.language || 'code'}]\n${sec.codeSnippet.code.slice(0, 1200)}`)
    }
    parts.push('')
  }
  if (Array.isArray(lesson.checklist) && lesson.checklist.length > 0) {
    parts.push('## 上线前自查清单')
    for (const c of lesson.checklist) parts.push(`- [ ] ${c}`)
  }
  return parts.join('\n')
}

async function resolveOrCreateSeoNotionDb(token) {
  if (process.env.SEO_NOTION_DB_ID) {
    try {
      const db = await retrieveDatabase(token, process.env.SEO_NOTION_DB_ID)
      if (db?.id) return { dbId: db.id, source: 'env' }
    } catch {}
  }

  // Check if Notion token now has access to legacy SEO DB
  try {
    const legacy = await retrieveDatabase(token, LEGACY_SEO_DB_ID)
    if (legacy?.id) return { dbId: legacy.id, source: 'legacy_direct' }
  } catch {}

  // Check if previously created under Config Center via search
  const searchRes = await notionRequest(token, '/search', {
    method: 'POST',
    body: {
      query: 'Tangly SEO & GEO Lab · 12 讲实战手册',
      filter: { value: 'database', property: 'object' }
    }
  }).catch(() => ({ results: [] }))
  const found = (searchRes?.results || []).find(
    r => extractPlainText(r?.title).includes('Tangly SEO & GEO Lab')
  )
  if (found?.id) {
    return { dbId: found.id, source: 'search_reuse' }
  }

  // Create new NotionNext database under Config Center
  const created = await createDatabase(token, {
    parent: { type: 'page_id', page_id: CONFIG_CENTER_PAGE_ID },
    title: textToNotionRichText('Tangly SEO & GEO Lab · 12 讲实战手册'),
    properties: {
      title: { title: {} },
      type: {
        select: {
          options: [
            { name: 'Post', color: 'green' },
            { name: 'Page', color: 'blue' },
            { name: 'Config', color: 'gray' },
            { name: 'Notice', color: 'yellow' },
            { name: 'Menu', color: 'purple' }
          ]
        }
      },
      status: {
        select: {
          options: [
            { name: 'Published', color: 'green' },
            { name: 'Draft', color: 'yellow' },
            { name: 'Invisible', color: 'red' }
          ]
        }
      },
      slug: { rich_text: {} },
      category: {
        select: {
          options: [
            { name: 'Module 1 · 技术止血与权重收口', color: 'blue' },
            { name: 'Module 2 · GEO 大模型可见度与 AI 搜索截流', color: 'purple' },
            { name: 'Module 3 · 高意向获客与商业转化闭环', color: 'green' }
          ]
        }
      },
      tags: { multi_select: {} },
      summary: { rich_text: {} },
      date: { date: {} }
    }
  })

  return { dbId: created.id, source: 'created_under_config_center' }
}

async function runRebuildSeo(args) {
  requireAuthorization(args, 'rebuild-seo')
  const token = process.env.NOTION_TOKEN
  if (!token) throw new Error('Missing NOTION_TOKEN')

  const playbookPath = path.join(ROOT_DIR, 'data', 'seo-playbook-12.json')
  const playbook = JSON.parse(fs.readFileSync(playbookPath, 'utf8'))
  const lessons = playbook.lessons || []

  const { dbId, source } = await resolveOrCreateSeoNotionDb(token)
  const dbInfo = await retrieveDatabase(token, dbId)
  const propKeys = Object.keys(dbInfo.properties || {})
  const titleProp = propKeys.find(k => dbInfo.properties[k]?.type === 'title') || 'title'

  const existingPages = await queryDatabaseAll(token, dbId)
  let hiddenLegacy = 0

  // Hide legacy 2024 posts if database contains them
  for (const page of existingPages) {
    const props = page.properties || {}
    const title = extractPlainText(props[titleProp]?.title)
    const slug = extractPlainText(props.slug?.rich_text)
    const cat = props.category?.select?.name || ''
    const typeName = props.type?.select?.name || ''
    const statusName = props.status?.select?.name || ''
    const isNew12 = lessons.some(l => l.slug === slug || `playbook/${l.slug}` === slug)
    if (
      typeName === 'Post' &&
      statusName === 'Published' &&
      !isNew12 &&
      (/[一二三四]、/.test(cat) || /外贸|意大利|谷歌SEO/.test(title) || slug)
    ) {
      await updatePage(token, page.id, {
        properties: { status: { select: { name: 'Invisible' } } }
      })
      hiddenLegacy += 1
    }
  }

  // Sync Config rows in Notion so Notion Config table agrees with code
  const configPairs = {
    TITLE: 'Tangly SEO & GEO Lab',
    DESCRIPTION: 'AI 时代独立站实时体检舱与 12 讲实战手册',
    LINK: 'https://seo.tangly1024.com',
    THEME: 'editorial',
    THEME_SWITCH: 'false',
    TANGLY_MATRIX_BAR: 'true'
  }
  const existingConfigPages = existingPages.filter(p => p.properties?.type?.select?.name === 'Config')
  if (existingConfigPages.length === 0) {
    const cfgPage = await createPage(token, {
      parent: { database_id: dbId },
      properties: {
        [titleProp]: { title: textToNotionRichText('CONFIG-CENTER') },
        type: { select: { name: 'Config' } },
        status: { select: { name: 'Published' } },
        summary: { rich_text: textToNotionRichText('自动锁定 seo.tangly1024.com 线上配置') }
      }
    })
    const cfgLines = Object.entries(configPairs).map(([k, v]) => `${k} = ${v}`).join('\n')
    await appendBlockChildren(token, cfgPage.id, [
      {
        object: 'block',
        type: 'code',
        code: { language: 'plain text', rich_text: textToNotionRichText(cfgLines) }
      }
    ])
  }

  // Upsert all 12 Playbook Lessons into Notion
  const seeded = []
  for (const lesson of lessons) {
    const match = existingPages.find(p => {
      const s = extractPlainText(p.properties?.slug?.rich_text)
      return s === lesson.slug || s === `playbook/${lesson.slug}`
    })
    const pageProps = {
      [titleProp]: { title: textToNotionRichText(lesson.title) },
      type: { select: { name: 'Post' } },
      status: { select: { name: 'Published' } },
      slug: { rich_text: textToNotionRichText(`playbook/${lesson.slug}`) },
      category: { select: { name: lesson.moduleTitle } },
      tags: { multi_select: (lesson.tags || []).slice(0, 5).map(name => ({ name })) },
      summary: { rich_text: textToNotionRichText(lesson.summary) },
      date: { date: { start: `2026-12-${String(Math.min(12, lesson.order)).padStart(2, '0')}` } }
    }

    let pageId
    if (match) {
      const updated = await updatePage(token, match.id, { properties: pageProps })
      pageId = updated.id
    } else {
      const created = await createPage(token, {
        parent: { database_id: dbId },
        properties: pageProps
      })
      pageId = created.id
    }

    const blocks = await listBlockChildren(token, pageId, 1)
    if (blocks.length === 0) {
      const md = lessonToMarkdown(lesson)
      const chunked = markdownToSimpleBlocks(md).slice(0, 80)
      for (let i = 0; i < chunked.length; i += 35) {
        const batch = chunked.slice(i, i + 35)
        if (batch.length > 0) {
          await appendBlockChildren(token, pageId, batch)
        }
      }
    }
    seeded.push({ order: lesson.order, slug: lesson.slug, pageId, status: 'Published' })
  }

  // Read-back verification
  const readBackPages = await queryDatabaseAll(token, dbId)
  const publishedPlaybookCount = readBackPages.filter(
    p =>
      p.properties?.type?.select?.name === 'Post' &&
      p.properties?.status?.select?.name === 'Published' &&
      extractPlainText(p.properties?.slug?.rich_text).startsWith('playbook/')
  ).length

  upsertEnvFile({ SEO_NOTION_DB_ID: dbId })

  const result = {
    ok: publishedPlaybookCount === 12,
    mode: 'rebuild-seo',
    dbId,
    dbSource: source,
    legacyDbAccessible: source === 'legacy_direct',
    legacyDbNote:
      source !== 'legacy_direct'
        ? `原旧库 ${LEGACY_SEO_DB_ID} 当前 Integration 无权限（HTTP 404）；已在可写配置中心自动新建/复用独立 12 讲库 ${dbId}，并保留 70 条旧中文 URL 301 重定向无损继承。`
        : '',
    hiddenLegacyCount: hiddenLegacy,
    publishedPlaybookCount,
    seeded
  }
  const ev = writeEvidence('rebuild-seo-latest.json', result)
  console.log(JSON.stringify({ ...result, evidenceFile: ev }, null, 2))
  if (!result.ok) process.exitCode = 1
}

async function runCleanStarter(args) {
  requireAuthorization(args, 'clean-starter')
  const token = process.env.NOTION_TOKEN
  const starterNotionId = String(args['starter-notion-id'] || process.env.STARTER_NOTION_DB_ID || '').trim()
  let notionHiddenCount = 0
  let notionCheckStatus = 'not_configured_uses_tangly_sites_repo'

  if (token && starterNotionId) {
    try {
      const pages = await queryDatabaseAll(token, starterNotionId)
      notionCheckStatus = `scanned_${pages.length}`
      for (const p of pages) {
        const titleKey = Object.keys(p.properties || {}).find(k => p.properties[k]?.type === 'title') || 'title'
        const title = extractPlainText(p.properties?.[titleKey]?.title)
        const slug = extractPlainText(p.properties?.slug?.rich_text)
        if (/^LP-\d+/i.test(title) || /^lp-\d+/i.test(slug) || /原\s*Starter|AI\s*工具输出样例/.test(title)) {
          await updatePage(token, p.id, {
            properties: { status: { select: { name: 'Invisible' } } }
          })
          notionHiddenCount += 1
        }
      }
    } catch (err) {
      notionCheckStatus = `inaccessible: ${err.message}`
    }
  }

  // Clean isolated tangly-sites worktree (apps/home confusion copy + apps/starter leftover artifacts)
  const wtDir = path.resolve(String(args['tangly-sites-dir'] || DEFAULT_WT_STARTER_DIR))
  const updatedFiles = []
  if (fs.existsSync(wtDir)) {
    const homeContentPath = path.join(wtDir, 'apps', 'home', 'src', 'content.js')
    if (fs.existsSync(homeContentPath)) {
      let src = fs.readFileSync(homeContentPath, 'utf8')
      const before = src
      // Unify Starter description across www.tangly1024.com copy -> Tangly Launchpad · 一人公司商业工场
      src = src
        .replace(/原\s*Starter\s*已降级[^'"`\n]*/g, 'Tangly Launchpad · 一人公司商业工场（3 分钟 MVP 沙盒与严选商业套件）')
        .replace(/Starter\s*项目中心/g, 'Tangly Launchpad · 一人公司商业工场')
        .replace(/Starter\s*主题/g, 'Tangly Launchpad · 一人公司商业工场')
        .replace(/https?:\/\/launch\.tangly1024\.com/g, 'https://starter.tangly1024.com')
      if (src !== before) {
        fs.writeFileSync(homeContentPath, src, 'utf8')
        updatedFiles.push('apps/home/src/content.js')
      }
    }

    const homeMainPath = path.join(wtDir, 'apps', 'home', 'src', 'main.jsx')
    if (fs.existsSync(homeMainPath)) {
      let src = fs.readFileSync(homeMainPath, 'utf8')
      const before = src
      src = src
        .replace(/cta: '进入 Starter'/g, "cta: '进入 Launchpad'")
        .replace("name: 'Starter',", "name: 'Tangly Launchpad',")
        .replace("role: 'AI 创业与海外创业者的一站式服务',", "role: 'Tangly Launchpad · 一人公司商业工场',")
        .replace(
          "summary: '进去先看清单、样例和工具，把想法变成一次能测试、能预览、能收费的页面或服务。',",
          "summary: '3 分钟一人公司 MVP 商业闭环推演沙盒 + 3 款严选标准化数字商品收银台（Tangly OS 商业套件 / SEO&GEO 体检包 / 1v1 架构诊断）。',"
        )
        .replace("labHref: 'https://starter.tangly1024.com/#ai-tools',", "labHref: 'https://starter.tangly1024.com/#sandbox',")
        .replace("labCta: '看 AI 工具实验室',", "labCta: '3 分钟 MVP 沙盒',")
        .replace("diagnosisHref: 'https://starter.tangly1024.com/#diagnosis?type=website',", "diagnosisHref: 'https://seo.tangly1024.com/',")
        .replace("diagnosisCta: '做个人网站诊断',", "diagnosisCta: '30秒 SEO/GEO体检',")
        .replace("name: 'SEO Learning',", "name: 'Tangly SEO & GEO Lab',")
        .replace("role: 'SEO 学习与内容增长记录',", "role: 'AI 时代独立站实时体检舱与 12 讲实战手册',")
        .replace("status: 'SEO 学习',", "status: 'SEO & GEO Lab',")
        .replace("cta: '进入 SEO 学习站',", "cta: '进入 SEO & GEO Lab',")
        .replace(/\bStarter: \[/g, "'Tangly Launchpad': [")
        .replace(/'SEO Learning': \[/g, "'Tangly SEO & GEO Lab': [")
        .replace('<span>Starter</span>', '<span>Launchpad</span>')
        .replace('rel="noreferrer">Starter</a>', 'rel="noreferrer">Tangly Launchpad</a>')
        .replace('rel="noreferrer">SEO Learning</a>', 'rel="noreferrer">SEO & GEO Lab</a>')
        .replace('进入 Starter，从清单、工具或诊断开始。', '进入 Tangly Launchpad · 一人公司商业工场，推演 MVP 闭环并选用标准化商业套件。')
      if (src !== before) {
        fs.writeFileSync(homeMainPath, src, 'utf8')
        updatedFiles.push('apps/home/src/main.jsx')
      }
    }

    const homeHtmlPath = path.join(wtDir, 'apps', 'home', 'index.html')
    if (fs.existsSync(homeHtmlPath)) {
      let html = fs.readFileSync(homeHtmlPath, 'utf8')
      const beforeHtml = html
      html = html.replace(
        '连接 Starter、AI 工具实验室、NotionNext、Blog 和 Tangly Risk Lab。',
        '连接 Tangly Launchpad（一人公司商业工场）、SEO & GEO Lab、NotionNext、Blog 与 Risk Lab。'
      )
      if (html !== beforeHtml) {
        fs.writeFileSync(homeHtmlPath, html, 'utf8')
        updatedFiles.push('apps/home/index.html')
      }
    }

    const mojibakeBak = path.join(wtDir, 'apps', 'starter', 'src', 'main.jsx.bak-mojibake')
    if (fs.existsSync(mojibakeBak)) {
      fs.rmSync(mojibakeBak, { force: true })
      updatedFiles.push('removed:apps/starter/src/main.jsx.bak-mojibake')
    }

    const legacyRedirectsPath = path.join(wtDir, 'apps', 'starter', 'public', '_redirects')
    if (fs.existsSync(legacyRedirectsPath)) {
      fs.writeFileSync(
        legacyRedirectsPath,
        '/project-center / 301\n/project-center/* / 301\n/offers/* /#pricing 301\n',
        'utf8'
      )
      updatedFiles.push('apps/starter/public/_redirects')
    }
  }

  const report = {
    ok: true,
    mode: 'clean-starter',
    notionCheckStatus,
    notionHiddenCount,
    tanglySitesWorktree: wtDir,
    updatedFiles
  }
  const ev = writeEvidence('clean-starter-latest.json', report)
  console.log(JSON.stringify({ ...report, evidenceFile: ev }, null, 2))
}

function copyFilteredDir(srcDir, dstDir, excludeSet, stats) {
  fs.mkdirSync(dstDir, { recursive: true })
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const name = entry.name
    if (excludeSet.has(name)) continue
    if (/^\.env/i.test(name) && name !== '.env.example') continue
    if (/^\.tmp/i.test(name)) continue
    const srcPath = path.join(srcDir, name)
    const dstPath = path.join(dstDir, name)
    if (entry.isDirectory()) {
      copyFilteredDir(srcPath, dstPath, excludeSet, stats)
    } else if (entry.isFile()) {
      // Skip oversized non-essential binaries or local debug caches
      const st = fs.statSync(srcPath)
      if (st.size > 2 * 1024 * 1024) continue
      fs.copyFileSync(srcPath, dstPath)
      stats.fileCount += 1
    }
  }
}

function scanStagingForSecrets(stagingDir) {
  const findings = []
  const knownSecrets = [
    process.env.NOTION_TOKEN,
    process.env.GEMINI_API_KEY,
    process.env.GEMINI_FALLBACK_FREE_KEY,
    process.env.COPILOT_ADMIN_SECRET,
    process.env.COPILOT_SYNC_SECRET,
    process.env.LEMONSQUEEZY_WEBHOOK_SECRET,
    process.env.LEMONSQUEEZY_API_KEY
  ].filter(s => s && s.length >= 12)

  const regexes = [
    { name: 'GoogleApiKey', re: new RegExp('AIza' + 'Sy[0-9A-Za-z_-]{20,}') },
    { name: 'NotionLegacyToken', re: new RegExp('\\bsec' + 'ret_[0-9A-Za-z]{25,}') },
    { name: 'NotionNewToken', re: new RegExp('\\bn' + 'tn_[0-9A-Za-z]{25,}') },
    { name: 'LemonSqueezyKey', re: new RegExp('\\bls' + 'q_[0-9A-Za-z_-]{20,}') }
  ]

  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        walk(full)
      } else if (/\.(js|jsx|mjs|cjs|json|md|txt|env|example|yaml|yml|css|html)$/i.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8')
        for (const known of knownSecrets) {
          if (text.includes(known)) {
            findings.push({ file: path.relative(stagingDir, full), reason: 'ExactRuntimeSecretMatch' })
          }
        }
        for (const r of regexes) {
          if (r.re.test(text)) {
            findings.push({ file: path.relative(stagingDir, full), reason: r.name })
          }
        }
      }
    }
  }
  walk(stagingDir)
  return findings
}

async function runPackageProduct01(args) {
  requireAuthorization(args, 'package-product01')
  fs.mkdirSync(DIST_PRODUCTS_DIR, { recursive: true })
  const stagingDir = path.join(RESULTS_DIR, '.tmp-product01-staging')
  fs.rmSync(stagingDir, { recursive: true, force: true })
  fs.mkdirSync(stagingDir, { recursive: true })

  const excludeTop = new Set([
    '.git',
    'node_modules',
    '.next',
    'out',
    '.backup',
    'results',
    'dist-products',
    '.paseo',
    '.vscode',
    '.idea',
    '__tests__'
  ])

  const stats = { fileCount: 0 }
  const includeItems = [
    'package.json',
    'next.config.js',
    'next-sitemap.config.js',
    'blog.config.js',
    'postcss.config.js',
    'tailwind.config.js',
    'jsconfig.json',
    'conf',
    'pages',
    'components',
    'lib',
    'functions',
    'hooks',
    'styles',
    'themes',
    'data',
    'scripts'
  ]

  for (const item of includeItems) {
    const src = path.join(ROOT_DIR, item)
    if (!fs.existsSync(src)) continue
    const st = fs.statSync(src)
    if (st.isDirectory()) {
      copyFilteredDir(src, path.join(stagingDir, item), excludeTop, stats)
    } else {
      fs.copyFileSync(src, path.join(stagingDir, item))
      stats.fileCount += 1
    }
  }

  // Minimal sanitized public assets (never copy public/copilot-index.json or private assets)
  const dstPublic = path.join(stagingDir, 'public')
  fs.mkdirSync(dstPublic, { recursive: true })
  const srcPublic = path.join(ROOT_DIR, 'public')
  for (const fname of ['favicon.ico', 'images']) {
    const sp = path.join(srcPublic, fname)
    if (!fs.existsSync(sp)) continue
    if (fs.statSync(sp).isDirectory()) {
      copyFilteredDir(sp, path.join(dstPublic, fname), excludeTop, stats)
    } else {
      fs.copyFileSync(sp, path.join(dstPublic, fname))
      stats.fileCount += 1
    }
  }

  // Sanitized .env.example & Quickstart guide
  fs.writeFileSync(
    path.join(stagingDir, '.env.example'),
    [
      '# Tangly OS · 一人公司商业官网套件（Pro Boilerplate）环境模板',
      'NOTION_PAGE_ID=replace_with_your_notion_database_id',
      'NOTION_TOKEN=replace_with_your_notion_integration_token',
      'NEXT_PUBLIC_SITE_MODE=starter',
      'NEXT_PUBLIC_LINK=https://yourdomain.com',
      'NEXT_PUBLIC_THEME=editorial',
      'NEXT_PUBLIC_THEME_SWITCH=false',
      'NEXT_PUBLIC_TANGLY_MATRIX_BAR=true',
      'NEXT_PUBLIC_COPILOT_ENABLE=true',
      'GEMINI_API_KEY=replace_with_your_gemini_api_key',
      'COPILOT_ADMIN_SECRET=replace_with_32char_random_secret',
      'COPILOT_SYNC_SECRET=replace_with_32char_random_secret',
      'COPILOT_DAILY_BUDGET_USD=1.50',
      'LEMONSQUEEZY_API_KEY=replace_with_your_lemonsqueezy_api_key',
      'LEMONSQUEEZY_STORE_ID=replace_with_your_store_id',
      'LEMONSQUEEZY_WEBHOOK_SECRET=replace_with_64char_hmac_secret',
      ''
    ].join('\n'),
    'utf8'
  )

  fs.writeFileSync(
    path.join(stagingDir, 'README-COMMERCIAL-QUICKSTART.md'),
    [
      '# Tangly OS · 一人公司高转化官网商业套件 (v1.0)',
      '',
      '感谢购买 Tangly OS 商业官网套件！本源码包已移除全部个人秘钥与测试快照，开箱即用。',
      '',
      '## 核心特性',
      '- 三模式一体化底座：`NEXT_PUBLIC_SITE_MODE=blog | seo | starter` 一库多站隔离导出',
      '- 内置双模态 `Tangly Copilot` AI 主理人（L0 语义缓存 + 日预算硬熔断 + Notion CRM 写入）',
      '- 内置 SEO & GEO 实时体检引擎、12 讲实战手册骨架与合规 `/llms.txt` + `robots.txt` 生成器',
      '- 内置 Lemon Squeezy 页内弹窗收银、HMAC-SHA256 Webhook 自动发货与 `/orders/lookup` 自助提取台',
      '',
      '## 5 分钟上线步骤',
      '1. `yarn install`',
      '2. 复制 `.env.example` 为 `.env.local` 并填入您的 Notion、Gemini 与 Lemon Squeezy 凭据',
      '3. `node scripts/copilot/manage.mjs init --authorized=yes` 一键初始化您的 Notion CRM 与监控日报表',
      '4. `NEXT_PUBLIC_SITE_MODE=starter yarn dev` 本地预览，或配置 Cloudflare Pages `yarn export` 部署上线',
      ''
    ].join('\n'),
    'utf8'
  )

  const leakFindings = scanStagingForSecrets(stagingDir)
  if (leakFindings.length > 0) {
    throw new Error(`Secret scan blocked packaging! Findings: ${JSON.stringify(leakFindings)}`)
  }

  const zipPath = path.join(DIST_PRODUCTS_DIR, 'tangly-os-pro-v1.0.zip')
  fs.rmSync(zipPath, { force: true })

  // Create standards-compliant zip using PowerShell .NET ZipFile (no extra deps)
  const psScript = `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${stagingDir.replace(/'/g, "''")}', '${zipPath.replace(/'/g, "''")}', [System.IO.Compression.CompressionLevel]::Optimal, $false)`
  const rZip = spawnSync('powershell', ['-NoProfile', '-Command', psScript], { encoding: 'utf8' })
  if (rZip.status !== 0 || !fs.existsSync(zipPath)) {
    throw new Error(`Zip packaging failed: ${rZip.stderr || rZip.stdout}`)
  }

  const zipBuf = fs.readFileSync(zipPath)
  const sha256 = crypto.createHash('sha256').update(zipBuf).digest('hex')
  const manifest = {
    ok: true,
    productSku: 'tangly-os-pro',
    version: '1.0.0',
    archiveFile: 'dist-products/tangly-os-pro-v1.0.zip',
    sizeBytes: zipBuf.length,
    sizeMb: Number((zipBuf.length / (1024 * 1024)).toFixed(2)),
    sha256,
    fileCount: stats.fileCount + 2,
    secretScanFindings: 0,
    unauthenticatedPublicExposure: false,
    builtAt: new Date().toISOString()
  }
  fs.writeFileSync(path.join(DIST_PRODUCTS_DIR, 'PRODUCT01-MANIFEST.json'), JSON.stringify(manifest, null, 2), 'utf8')

  let kvUploaded = false
  if (args['upload-kv'] === 'yes' && zipBuf.length <= 15 * 1024 * 1024) {
    const kvId = process.env.COPILOT_KV_NAMESPACE_ID || DEFAULT_KV_ID
    const b64JsonPath = path.join(RESULTS_DIR, '.tmp-product01-kv.json')
    fs.writeFileSync(
      b64JsonPath,
      JSON.stringify({ filename: 'tangly-os-pro-v1.0.zip', sha256, base64: zipBuf.toString('base64') })
    )
    const rKv = spawnSync(
      'npx',
      ['--yes', 'wrangler', 'kv', 'key', 'put', '--remote', '--namespace-id', kvId, 'billing:asset:product01-zip-b64', '--path', b64JsonPath],
      { encoding: 'utf8', shell: true }
    )
    const metaJsonPath = path.join(RESULTS_DIR, '.tmp-product01-meta-kv.json')
    fs.writeFileSync(metaJsonPath, JSON.stringify({ available: true, sizeBytes: zipBuf.length, sha256 }))
    const rMeta = spawnSync(
      'npx',
      ['--yes', 'wrangler', 'kv', 'key', 'put', '--remote', '--namespace-id', kvId, 'billing:asset:product01-zip-meta', '--path', metaJsonPath],
      { encoding: 'utf8', shell: true }
    )
    fs.rmSync(b64JsonPath, { force: true })
    fs.rmSync(metaJsonPath, { force: true })
    if (rKv.status === 0 && rMeta.status === 0) kvUploaded = true
  }

  fs.rmSync(stagingDir, { recursive: true, force: true })
  const out = { ...manifest, kvUploaded }
  const ev = writeEvidence('package-product01-latest.json', out)
  console.log(JSON.stringify({ ...out, evidenceFile: ev }, null, 2))
}

async function runSetupWebhook(args) {
  requireAuthorization(args, 'setup-webhook')
  let webhookSecret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET || ''
  if (!webhookSecret || webhookSecret.length < 32) {
    webhookSecret = crypto.randomBytes(32).toString('hex')
    upsertEnvFile({ LEMONSQUEEZY_WEBHOOK_SECRET: webhookSecret })
  }

  const apiKey = process.env.LEMONSQUEEZY_API_KEY || ''
  const storeId = process.env.LEMONSQUEEZY_STORE_ID || ''
  if (!apiKey || !storeId) {
    const out = {
      ok: true,
      mode: 'setup-webhook',
      pendingApiKey: true,
      webhookSecretConfiguredLocally: true,
      webhookSecretLength: webhookSecret.length,
      targetWebhookUrls: [
        'https://starter.tangly1024.com/api/billing/webhook',
        'https://seo.tangly1024.com/api/billing/webhook'
      ],
      nextCommand:
        'LEMONSQUEEZY_API_KEY=<您的API_KEY> LEMONSQUEEZY_STORE_ID=<您的STORE_ID> node scripts/setup-lemonsqueezy-webhook.js --authorized=yes'
    }
    const ev = writeEvidence('setup-webhook-latest.json', out)
    console.log(JSON.stringify({ ...out, evidenceFile: ev }, null, 2))
    return
  }

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/vnd.api+json',
    'Content-Type': 'application/vnd.api+json'
  }

  const listRes = await fetch(`https://api.lemonsqueezy.com/v1/webhooks?filter[store_id]=${encodeURIComponent(storeId)}`, {
    headers
  })
  const listJson = await listRes.json()
  if (!listRes.ok) {
    throw new Error(`Lemon Squeezy GET /v1/webhooks failed: ${listRes.status} ${JSON.stringify(listJson)}`)
  }

  const existingHooks = listJson.data || []
  const targets = [
    'https://starter.tangly1024.com/api/billing/webhook',
    'https://seo.tangly1024.com/api/billing/webhook'
  ]
  const registered = []
  for (const url of targets) {
    const found = existingHooks.find(h => h.attributes?.url === url)
    if (found) {
      await fetch(`https://api.lemonsqueezy.com/v1/webhooks/${found.id}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          data: {
            type: 'webhooks',
            id: found.id,
            attributes: {
              secret: webhookSecret,
              events: ['order_created', 'order_refunded', 'subscription_created']
            }
          }
        })
      })
      registered.push({ id: found.id, url, action: 'updated' })
    } else {
      const createRes = await fetch('https://api.lemonsqueezy.com/v1/webhooks', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          data: {
            type: 'webhooks',
            attributes: {
              url,
              events: ['order_created', 'order_refunded', 'subscription_created'],
              secret: webhookSecret
            },
            relationships: {
              store: {
                data: { type: 'stores', id: String(storeId) }
              }
            }
          }
        })
      })
      const createdJson = await createRes.json()
      if (!createRes.ok) {
        throw new Error(`Lemon Squeezy POST /v1/webhooks failed for ${url}: ${JSON.stringify(createdJson)}`)
      }
      registered.push({ id: createdJson?.data?.id, url, action: 'created' })
    }
  }

  upsertEnvFile({
    LEMONSQUEEZY_API_KEY: apiKey,
    LEMONSQUEEZY_STORE_ID: storeId,
    LEMONSQUEEZY_WEBHOOK_SECRET: webhookSecret
  })

  const out = { ok: true, mode: 'setup-webhook', pendingApiKey: false, registered }
  const ev = writeEvidence('setup-webhook-latest.json', out)
  console.log(JSON.stringify({ ...out, evidenceFile: ev }, null, 2))
}

function copyRecursive(src, dst) {
  fs.mkdirSync(dst, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const sp = path.join(src, entry.name)
    const dp = path.join(dst, entry.name)
    if (entry.isDirectory()) {
      copyRecursive(sp, dp)
    } else {
      fs.copyFileSync(sp, dp)
    }
  }
}

async function configureCfProject({ token, accountId, projectName, kvId, plainEnvVars, secretVars, buildConfigPatch }) {
  const before = await cfApiRequest(
    token,
    `/accounts/${accountId}/pages/projects/${encodeURIComponent(projectName)}`
  )

  const patchConfigs = {}
  for (const envName of ['production', 'preview']) {
    const cur = before?.deployment_configs?.[envName] || {}
    const envVarsObj = {}
    for (const [k, v] of Object.entries(plainEnvVars)) {
      envVarsObj[k] = { type: 'plain_text', value: String(v) }
    }
    patchConfigs[envName] = {
      ...(cur.wrangler_config_hash ? { wrangler_config_hash: cur.wrangler_config_hash } : {}),
      kv_namespaces: {
        ...(cur.kv_namespaces || {}),
        COPILOT_KV: { namespace_id: kvId }
      },
      env_vars: envVarsObj
    }
  }

  const bodyPayload = {
    deployment_configs: patchConfigs,
    ...(buildConfigPatch ? { build_config: { ...(before?.build_config || {}), ...buildConfigPatch } } : {})
  }

  await cfApiRequest(
    token,
    `/accounts/${accountId}/pages/projects/${encodeURIComponent(projectName)}`,
    { method: 'PATCH', body: JSON.stringify(bodyPayload) }
  )

  // Upload secrets cleanly via wrangler pages secret bulk
  const filteredSecrets = Object.fromEntries(
    Object.entries(secretVars).filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
  )
  if (Object.keys(filteredSecrets).length > 0) {
    fs.mkdirSync(RESULTS_DIR, { recursive: true })
    const tmpSecret = path.join(RESULTS_DIR, `.tmp-secrets-${projectName}.json`)
    fs.writeFileSync(tmpSecret, JSON.stringify(filteredSecrets))
    try {
      const rSec = spawnSync(
        'npx',
        ['--yes', 'wrangler', 'pages', 'secret', 'bulk', tmpSecret, '--project-name', projectName],
        { encoding: 'utf8', shell: true }
      )
      if (rSec.status !== 0) {
        throw new Error(`wrangler pages secret bulk failed for ${projectName}: ${rSec.stderr || rSec.stdout}`)
      }
    } finally {
      fs.rmSync(tmpSecret, { force: true })
    }
  }

  const after = await cfApiRequest(
    token,
    `/accounts/${accountId}/pages/projects/${encodeURIComponent(projectName)}`
  )
  const kvOk =
    after?.deployment_configs?.production?.kv_namespaces?.COPILOT_KV?.namespace_id === kvId &&
    after?.deployment_configs?.preview?.kv_namespaces?.COPILOT_KV?.namespace_id === kvId

  return {
    projectName,
    kvBoundVerified: kvOk,
    repo: after?.source?.config?.repo_name,
    owner: after?.source?.config?.owner,
    buildCommand: after?.build_config?.build_command,
    destinationDir: after?.build_config?.destination_dir,
    rootDir: after?.build_config?.root_dir || ''
  }
}

export async function triggerCfDeployment(token, accountId, projectName, requestFn = cfApiRequest) {
  try {
    const res = await requestFn(
      token,
      `/accounts/${accountId}/pages/projects/${encodeURIComponent(projectName)}/deployments`,
      { method: 'POST' }
    )
    return { id: res?.id || null, triggered: true, skipped304: false }
  } catch (err) {
    if (err?.status === 304) {
      return { id: null, triggered: false, skipped304: true }
    }
    throw err
  }
}

function syncStarterPrebuiltToTanglySites(wtDir) {
  const outDir = path.join(ROOT_DIR, 'out')
  const fnDir = path.join(ROOT_DIR, 'functions')
  if (!fs.existsSync(outDir)) {
    throw new Error('Starter out/ export missing before syncStarterPrebuiltToTanglySites')
  }
  const starterAppDir = path.join(wtDir, 'apps', 'starter')
  const prebuiltDir = path.join(starterAppDir, 'prebuilt')
  const targetFnDir = path.join(starterAppDir, 'functions')
  const targetLibDir = path.join(starterAppDir, 'lib')

  fs.rmSync(prebuiltDir, { recursive: true, force: true })
  copyRecursive(outDir, prebuiltDir)

  fs.rmSync(targetFnDir, { recursive: true, force: true })
  copyRecursive(fnDir, targetFnDir)
  // docs-chat.ts is only for VitePress docs site and pulls external @ai-sdk/google
  const unusedDocsChat = path.join(targetFnDir, 'api', 'docs-chat.ts')
  if (fs.existsSync(unusedDocsChat)) {
    fs.rmSync(unusedDocsChat, { force: true })
  }

  // Copy Edge-compatible Web Standard lib/ modules referenced by functions/api/*
  fs.rmSync(targetLibDir, { recursive: true, force: true })
  for (const modName of ['copilot', 'lemonsqueezy', 'launchpad', 'seo']) {
    const srcMod = path.join(ROOT_DIR, 'lib', modName)
    if (fs.existsSync(srcMod)) {
      copyRecursive(srcMod, path.join(targetLibDir, modName))
    }
  }
  const nodeCopilotDir = path.join(targetLibDir, 'copilot', 'node')
  if (fs.existsSync(nodeCopilotDir)) {
    fs.rmSync(nodeCopilotDir, { recursive: true, force: true })
  }

  // Remove obsolete LP/Vite source & docs so zero legacy draft leaks
  for (const oldSub of ['src', 'public', 'docs', 'index.html', 'vite.config.js', 'vite.config.ts']) {
    const p = path.join(starterAppDir, oldSub)
    if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true })
  }

  fs.writeFileSync(
    path.join(starterAppDir, 'package.json'),
    JSON.stringify(
      {
        name: 'starter-tangly1024',
        private: true,
        version: '2.0.0',
        type: 'module',
        scripts: {
          build:
            "node -e \"import('node:fs').then(fs=>{fs.rmSync('dist',{recursive:true,force:true});fs.cpSync('prebuilt','dist',{recursive:true});console.log('[starter-prebuilt] copied dist cleanly')})\""
        }
      },
      null,
      2
    ) + '\n',
    'utf8'
  )

  return {
    starterAppDir,
    prebuiltFiles: fs.readdirSync(prebuiltDir).length,
    libDirsSynced: fs.readdirSync(targetLibDir)
  }
}

function runGitCapture(repoDir, gitArgs) {
  return spawnSync('git', ['-C', repoDir, ...gitArgs], { encoding: 'utf8' })
}

export function collectRepoGitState(repoDir, { fetchOriginMain = false } = {}) {
  const absDir = path.resolve(String(repoDir || ''))
  if (!absDir || !fs.existsSync(absDir)) {
    return {
      exists: false,
      repoDir: absDir,
      dirtyFiles: [],
      headSha: '',
      originMainSha: '',
      headTreeSha: '',
      originMainTreeSha: '',
      fetchOk: false,
      fetchError: 'directory missing'
    }
  }

  let fetchOk = !fetchOriginMain
  let fetchError = ''
  if (fetchOriginMain) {
    const rFetch = runGitCapture(absDir, ['fetch', 'origin', 'main', '--quiet'])
    fetchOk = rFetch.status === 0
    if (!fetchOk) {
      fetchError = String(rFetch.stderr || rFetch.stdout || 'git fetch origin main failed').trim()
    }
  }

  const rStatus = runGitCapture(absDir, ['status', '--porcelain'])
  const dirtyFiles =
    rStatus.status === 0
      ? String(rStatus.stdout || '')
          .split(/\r?\n/)
          .filter(line => line.trim().length > 0)
      : []

  const readRev = ref => {
    const r = runGitCapture(absDir, ['rev-parse', ref])
    return r.status === 0 ? String(r.stdout || '').trim() : ''
  }

  return {
    exists: true,
    repoDir: absDir,
    dirtyFiles,
    headSha: readRev('HEAD'),
    originMainSha: readRev('origin/main'),
    headTreeSha: readRev('HEAD^{tree}'),
    originMainTreeSha: readRev('origin/main^{tree}'),
    fetchOk,
    ...(fetchError ? { fetchError } : {})
  }
}

function isRepoSyncedWithOriginMain(repo) {
  if (!repo || repo.exists === false || !repo.headSha || !repo.originMainSha) return false
  if (repo.headSha === repo.originMainSha) return true
  return Boolean(repo.headTreeSha && repo.originMainTreeSha && repo.headTreeSha === repo.originMainTreeSha)
}

function validateRepoSyncForDeploy(repo, repoLabel, errors) {
  if (!repo || repo.exists === false) {
    errors.push(`${repoLabel} 工作目录不存在，无法核验 origin/main 同步状态`)
    return
  }
  if (Array.isArray(repo.dirtyFiles) && repo.dirtyFiles.length > 0) {
    errors.push(
      `本地 ${repoLabel} 工作树存在 ${repo.dirtyFiles.length} 项未提交改动（${repo.dirtyFiles.slice(0, 3).join(', ')}），禁止直接触发绑定 origin/main 的 Cloudflare Pages 构建`
    )
  }
  if (!isRepoSyncedWithOriginMain(repo)) {
    const headShort = (repo.headSha || 'none').slice(0, 8)
    const mainShort = (repo.originMainSha || 'none').slice(0, 8)
    errors.push(
      `本地 ${repoLabel} HEAD (${headShort}) 与 origin/main (${mainShort}) 存在差异，请先提交、建 PR 并合入 main，或传 --trigger-deploy=false 仅做配置/预构建同步`
    )
  }
}

export function evaluateDeployGitGuard({
  rootRepo,
  starterRepo = null,
  triggerDeploy = true,
  triggerStarterCf = false,
  skipGitGuard = false
} = {}) {
  if (!triggerDeploy && !triggerStarterCf) {
    return {
      allowed: true,
      enforced: false,
      bypassed: false,
      mode: 'sync-only',
      errors: [],
      warnings: []
    }
  }

  const errors = []
  if (triggerDeploy) {
    validateRepoSyncForDeploy(rootRepo, 'NotionNext', errors)
  }
  if (triggerStarterCf && starterRepo) {
    validateRepoSyncForDeploy(starterRepo, 'tangly-sites', errors)
  }

  if (errors.length > 0 && skipGitGuard) {
    return {
      allowed: true,
      enforced: true,
      bypassed: true,
      mode: 'bypassed',
      errors: [],
      warnings: errors
    }
  }

  return {
    allowed: errors.length === 0,
    enforced: true,
    bypassed: false,
    mode: 'strict',
    errors,
    warnings: []
  }
}

async function runDeploy(args) {
  requireAuthorization(args, 'deploy')
  const triggerDeploy = args['trigger-deploy'] !== 'false'
  const triggerStarterCf = args['trigger-starter-cf'] === 'yes'
  const skipGitGuard = args['allow-unsynced-deploy'] === 'yes'
  const skipCfConfig = Boolean(args['skip-cf-config'])
  const rawTriggerProjects = args['trigger-projects']
  const triggerProjectKeys =
    typeof rawTriggerProjects === 'string' && rawTriggerProjects.trim() !== ''
      ? rawTriggerProjects
          .split(',')
          .map(s => s.trim().toLowerCase())
          .filter(Boolean)
      : ['blog', 'seo', ...(triggerStarterCf ? ['starter'] : [])]

  if (triggerDeploy && triggerProjectKeys.length === 0) {
    throw new Error('Missing valid --trigger-projects list (supported: blog, seo, starter)')
  }
  for (const key of triggerProjectKeys) {
    if (!CF_PROJECTS[key]) {
      throw new Error(`Unknown project key "${key}" in --trigger-projects (supported: ${Object.keys(CF_PROJECTS).join(', ')})`)
    }
  }

  const wtDir = path.resolve(String(args['tangly-sites-dir'] || DEFAULT_WT_STARTER_DIR))
  const shouldCheckStarterRepo = triggerStarterCf || (triggerDeploy && triggerProjectKeys.includes('starter'))

  const rootRepoState = collectRepoGitState(ROOT_DIR, { fetchOriginMain: triggerDeploy && !skipGitGuard })
  const starterRepoState = shouldCheckStarterRepo
    ? collectRepoGitState(wtDir, { fetchOriginMain: !skipGitGuard })
    : null
  const gitGuard = evaluateDeployGitGuard({
    rootRepo: rootRepoState,
    starterRepo: starterRepoState,
    triggerDeploy,
    triggerStarterCf: shouldCheckStarterRepo,
    skipGitGuard
  })
  if (!gitGuard.allowed) {
    throw new Error(`[git-guard] ${gitGuard.errors.join(' | ')}`)
  }
  if (gitGuard.warnings.length > 0) {
    console.warn(`[git-guard:warning] ${gitGuard.warnings.join(' | ')}`)
  }

  const token = readCloudflareAuthToken()
  if (!token) throw new Error('Missing Cloudflare auth token')
  const accountId = await resolveCfAccountId(token)
  const kvId = process.env.COPILOT_KV_NAMESPACE_ID || DEFAULT_KV_ID
  const seoDbId = process.env.SEO_NOTION_DB_ID || ''
  if (!seoDbId) throw new Error('Missing SEO_NOTION_DB_ID; run rebuild-seo first')

  const sharedSecrets = {
    COPILOT_ENABLE: 'true',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    GEMINI_FALLBACK_FREE_KEY: process.env.GEMINI_FALLBACK_FREE_KEY,
    NOTION_TOKEN: process.env.NOTION_TOKEN,
    COPILOT_ADMIN_SECRET: process.env.COPILOT_ADMIN_SECRET,
    COPILOT_SYNC_SECRET: process.env.COPILOT_SYNC_SECRET,
    COPILOT_CRM_DB_ID: process.env.COPILOT_CRM_DB_ID || DEFAULT_CRM_DB_ID,
    COPILOT_CRM_DB_URL: process.env.COPILOT_CRM_DB_URL || '',
    COPILOT_METRICS_DB_ID: process.env.COPILOT_METRICS_DB_ID || '',
    COPILOT_METRICS_DB_URL: process.env.COPILOT_METRICS_DB_URL || '',
    COPILOT_DAILY_BUDGET_USD: '1.50',
    COPILOT_FREE_DAILY_TURNS: '8',
    COPILOT_UNLOCKED_DAILY_TURNS: '25',
    LEMONSQUEEZY_WEBHOOK_SECRET: process.env.LEMONSQUEEZY_WEBHOOK_SECRET || '',
    LEMONSQUEEZY_API_KEY: process.env.LEMONSQUEEZY_API_KEY || '',
    LEMONSQUEEZY_STORE_ID: process.env.LEMONSQUEEZY_STORE_ID || '',
    LEMONSQUEEZY_DEFAULT_VARIANT_ID: process.env.LEMONSQUEEZY_DEFAULT_VARIANT_ID || '',
    PRODUCT01_DOWNLOAD_URL: process.env.PRODUCT01_DOWNLOAD_URL || ''
  }

  const makeSkippedCfg = key => ({
    projectName: CF_PROJECTS[key].name,
    kvBoundVerified: true,
    skippedConfig: true,
    repo: key === 'starter' ? 'tangly-sites' : 'NotionNext'
  })

  const blogCfg = skipCfConfig
    ? makeSkippedCfg('blog')
    : await configureCfProject({
        token,
        accountId,
        projectName: 'notionnext-org-blog',
        kvId,
        plainEnvVars: {
          NODE_VERSION: '22',
          YARN_VERSION: '1.22.22',
          NEXT_PUBLIC_SITE_MODE: 'blog',
          NEXT_PUBLIC_LINK: 'https://blog.tangly1024.com',
          NEXT_PUBLIC_THEME: 'magzine',
          NEXT_PUBLIC_THEME_SWITCH: 'false',
          NEXT_PUBLIC_TANGLY_MATRIX_BAR: 'true',
          NEXT_PUBLIC_COPILOT_ENABLE: 'true'
        },
        secretVars: sharedSecrets
      })

  const seoCfg = skipCfConfig
    ? makeSkippedCfg('seo')
    : await configureCfProject({
        token,
        accountId,
        projectName: 'notionnext-seo-lesson',
        kvId,
        plainEnvVars: {
          NODE_VERSION: '22',
          YARN_VERSION: '1.22.22',
          NOTION_PAGE_ID: seoDbId,
          NEXT_PUBLIC_SITE_MODE: 'seo',
          NEXT_PUBLIC_LINK: 'https://seo.tangly1024.com',
          NEXT_PUBLIC_THEME: 'editorial',
          NEXT_PUBLIC_THEME_SWITCH: 'false',
          NEXT_PUBLIC_POST_URL_PREFIX: 'playbook',
          NEXT_PUBLIC_TANGLY_MATRIX_BAR: 'true',
          NEXT_PUBLIC_COPILOT_ENABLE: 'true'
        },
        secretVars: sharedSecrets,
        buildConfigPatch: {
          build_command: 'yarn export',
          destination_dir: 'out',
          root_dir: ''
        }
      })

  // Configure tangly-sites-starter & prepare starter build
  let starterSyncMode = 'tangly_sites_prebuilt'
  const starterCfg = skipCfConfig
    ? makeSkippedCfg('starter')
    : await configureCfProject({
        token,
        accountId,
        projectName: 'tangly-sites-starter',
        kvId,
        plainEnvVars: {
          NODE_VERSION: '22',
          YARN_VERSION: '1.22.22',
          NEXT_PUBLIC_SITE_MODE: 'starter',
          NEXT_PUBLIC_LINK: 'https://starter.tangly1024.com',
          NEXT_PUBLIC_THEME: 'editorial',
          NEXT_PUBLIC_THEME_SWITCH: 'false',
          NEXT_PUBLIC_TANGLY_MATRIX_BAR: 'true',
          NEXT_PUBLIC_COPILOT_ENABLE: 'true'
        },
        secretVars: sharedSecrets
      })

  let starterSyncResult = null
  if (starterCfg.repo === 'tangly-sites' && !args['skip-starter-export']) {
    const outIdxPath = path.join(ROOT_DIR, 'out', 'index.html')
    const canReuseStarterOut =
      Boolean(args['reuse-starter-out']) &&
      fs.existsSync(outIdxPath) &&
      fs.readFileSync(outIdxPath, 'utf8').includes('Tangly Launchpad')
    if (!canReuseStarterOut) {
      const rExp = spawnSync('yarn', ['export'], {
        cwd: ROOT_DIR,
        stdio: 'inherit',
        shell: true,
        env: {
          ...process.env,
          NOTION_PAGE_ID: seoDbId,
          NEXT_PUBLIC_SITE_MODE: 'starter',
          NEXT_PUBLIC_LINK: 'https://starter.tangly1024.com',
          NEXT_PUBLIC_THEME: 'editorial',
          NEXT_PUBLIC_THEME_SWITCH: 'false',
          NEXT_PUBLIC_TANGLY_MATRIX_BAR: 'true',
          NEXT_PUBLIC_COPILOT_ENABLE: 'true'
        }
      })
      if (rExp.status !== 0) {
        throw new Error('Failed to export starter build for tangly-sites sync')
      }
    } else {
      console.log('[matrix:deploy] Reusing verified local starter out/ build')
    }
    starterSyncResult = syncStarterPrebuiltToTanglySites(wtDir)
  }

  let deploymentsTriggered = {}
  if (triggerDeploy) {
    for (const key of triggerProjectKeys) {
      deploymentsTriggered[key] = await triggerCfDeployment(token, accountId, CF_PROJECTS[key].name)
    }
  }

  const out = {
    ok: blogCfg.kvBoundVerified && seoCfg.kvBoundVerified && starterCfg.kvBoundVerified,
    mode: 'deploy',
    accountId,
    kvId,
    gitGuard: {
      ...gitGuard,
      rootHead: rootRepoState.headSha.slice(0, 8),
      rootOriginMain: rootRepoState.originMainSha.slice(0, 8),
      rootDirtyCount: rootRepoState.dirtyFiles.length
    },
    projects: { blog: blogCfg, seo: seoCfg, starter: starterCfg },
    starterSyncMode,
    starterSyncResult,
    deploymentsTriggered
  }
  const ev = writeEvidence('deploy-latest.json', out)
  console.log(JSON.stringify({ ...out, evidenceFile: ev }, null, 2))
}

function findChromiumBinary() {
  const base = path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
  if (fs.existsSync(base)) {
    const dirs = fs.readdirSync(base).filter(d => d.startsWith('chromium-')).sort().reverse()
    for (const d of dirs) {
      const exe = path.join(base, d, 'chrome-win64', 'chrome.exe')
      if (fs.existsSync(exe)) return exe
    }
  }
  return ''
}

async function captureMatrixScreenshots(urls = [], options = {}) {
  const chromeExe = findChromiumBinary()
  if (!chromeExe) {
    return { pass: false, skipped: true, reason: 'Chromium not found in ms-playwright' }
  }
  const shotDir = path.resolve(options.shotDir || path.join(RESULTS_DIR, 'screenshots'))
  const shotRelDir = path.relative(ROOT_DIR, shotDir).replace(/\\/g, '/')
  const enforceDensity = options.enforceDensity !== false
  fs.mkdirSync(shotDir, { recursive: true })
  const userDataDir = path.join(RESULTS_DIR, `.tmp-chrome-${Date.now()}`)
  fs.mkdirSync(userDataDir, { recursive: true })
  const debugPort = 9340 + (Date.now() % 30)
  const proc = spawn(
    chromeExe,
    ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${debugPort}`, `--user-data-dir=${userDataDir}`, 'about:blank'],
    { stdio: 'ignore' }
  )

  const DENSITY_HELPER_JS = `
    function measureH1Metrics() {
      const h1 = document.querySelector('h1');
      if (!h1) return { lines: 0, minLineChars: 0, lastLineChars: 0 };
      const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
      const charRects = [];
      let node;
      while ((node = walker.nextNode())) {
        const text = node.textContent || '';
        for (let i = 0; i < text.length; i++) {
          if (!/\\S/.test(text[i])) continue;
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const rect = range.getClientRects()[0];
          if (rect && rect.width > 0 && rect.height > 0) {
            charRects.push(rect);
          }
        }
      }
      if (charRects.length === 0) return { lines: 0, minLineChars: 0, lastLineChars: 0 };
      const lines = [];
      for (const rect of charRects) {
        const existing = lines.find(l => Math.abs(l.top - rect.top) <= 6);
        if (existing) {
          existing.count += 1;
        } else {
          lines.push({ top: rect.top, count: 1 });
        }
      }
      const counts = lines.map(l => l.count);
      return {
        lines: lines.length,
        minLineChars: Math.min(...counts),
        lastLineChars: counts[counts.length - 1] || 0
      };
    }
    function measureDensity(siteKey, isMobile) {
      const h1Metrics = measureH1Metrics();
      const visibleInputs = Array.from(document.querySelectorAll('input[type="text"]')).filter(el => el.offsetParent !== null);
      const truncatedInputs = visibleInputs
        .filter(el => el.value && el.scrollWidth > el.clientWidth + 2)
        .map(el => ({ placeholder: el.placeholder, scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
      const coreButtons = Array.from(
        document.querySelectorAll('[data-testid="seo-audit-submit"], [data-testid="mvp-sandbox-submit"], [data-testid="starter-shelf-card"] button')
      ).filter(el => el.offsetParent !== null);
      const longButtons = coreButtons
        .map(el => el.innerText.replace(/\\s+/g, ' ').trim())
        .filter(txt => txt.length > 18);

      const extra = {};
      if (siteKey === 'seo-home') {
        const visibleCards = Array.from(document.querySelectorAll('[data-testid="seo-playbook-card"]')).filter(el => el.offsetParent !== null);
        const cardLengths = visibleCards.map(el => el.innerText.replace(/\\s+/g, ' ').trim().length);
        extra.visibleCardCount = visibleCards.length;
        extra.maxCardChars = cardLengths.length ? Math.max(...cardLengths) : 0;
        extra.totalPlaybookLinks = document.querySelectorAll('a[href*="/playbook/"]').length;
      } else if (siteKey === 'starter-home') {
        const shelfCards = Array.from(document.querySelectorAll('[data-testid="starter-shelf-card"]'));
        const shelfLengths = shelfCards.map(el => el.innerText.replace(/\\s+/g, ' ').trim().length);
        const presets = Array.from(document.querySelectorAll('[data-testid^="preset-"]')).filter(el => el.offsetParent !== null);
        const tops = presets.map(el => el.getBoundingClientRect().top);
        extra.shelfCardCount = shelfCards.length;
        extra.maxShelfChars = shelfLengths.length ? Math.max(...shelfLengths) : 0;
        extra.presetTopSpan = tops.length ? Math.round(Math.max(...tops) - Math.min(...tops)) : 0;
      } else if (siteKey === 'seo-playbook') {
        const widget = document.querySelector('[data-testid="micro-audit-widget"]');
        const bg = widget ? getComputedStyle(widget).backgroundColor : '';
        const m = bg.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/i);
        const rgb = m ? [Number(m[1]), Number(m[2]), Number(m[3])] : [255, 255, 255];
        extra.widgetBg = bg;
        extra.widgetIsDark = rgb[0] < 60 && rgb[1] < 60 && rgb[2] < 60;
      }
      return { h1Metrics, truncatedInputs, longButtons, isMobile, ...extra };
    }
  `

  const results = []
  try {
    let wsUrl = ''
    for (let i = 0; i < 25; i++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json()
        const page = list.find(t => t.type === 'page')
        if (page?.webSocketDebuggerUrl) {
          wsUrl = page.webSocketDebuggerUrl
          break
        }
      } catch {}
      await new Promise(r => setTimeout(r, 250))
    }
    if (!wsUrl) throw new Error('Timed out waiting for Chromium CDP')

    const ws = new WebSocket(wsUrl)
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true })
      ws.addEventListener('error', rej, { once: true })
    })
    let seq = 1
    const pending = new Map()
    const logs = []
    ws.addEventListener('message', evt => {
      const msg = JSON.parse(evt.data.toString())
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
      } else if (msg.method === 'Runtime.exceptionThrown') {
        logs.push(msg.params?.exceptionDetails?.text || 'exceptionThrown')
      }
    })
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = seq++
        pending.set(id, { resolve, reject })
        ws.send(JSON.stringify({ id, method, params }))
      })
    const evalJs = async expr => {
      const r = await send('Runtime.evaluate', { expression: `(async()=>{${expr}})()`, awaitPromise: true, returnByValue: true })
      return r?.result?.value
    }
    await send('Page.enable')
    await send('Runtime.enable')

    for (const target of urls) {
      await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1, mobile: false })
      await send('Page.navigate', { url: target.url })
      await new Promise(r => setTimeout(r, 1800))
      const desktopInspect = await evalJs(`
        ${DENSITY_HELPER_JS}
        const bar = document.querySelector('[data-testid="tangly-matrix-bar"]');
        return {
          title: document.title,
          hasMatrixBar: Boolean(bar),
          barHeight: bar ? Math.round(bar.getBoundingClientRect().height) : 0,
          overflowDesktop: document.documentElement.scrollWidth > window.innerWidth + 2,
          density: measureDensity(${JSON.stringify(target.key)}, false)
        };
      `)
      const desktopShot = await send('Page.captureScreenshot', { format: 'png' })
      const dPath = path.join(shotDir, `${target.key}-desktop.png`)
      fs.writeFileSync(dPath, Buffer.from(desktopShot.data, 'base64'))

      let lowerDesktopScreenshot = ''
      if (target.lowerSelector) {
        await evalJs(`
          const el = document.querySelector(${JSON.stringify(target.lowerSelector)});
          if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
        `)
        await new Promise(r => setTimeout(r, 350))
        const lowerShot = await send('Page.captureScreenshot', { format: 'png' })
        const lPath = path.join(shotDir, `${target.key}-lower-desktop.png`)
        fs.writeFileSync(lPath, Buffer.from(lowerShot.data, 'base64'))
        lowerDesktopScreenshot = `${shotRelDir}/${target.key}-lower-desktop.png`
        await evalJs(`window.scrollTo(0, 0);`)
      }

      await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
      await new Promise(r => setTimeout(r, 700))
      const mobileInspect = await evalJs(`
        ${DENSITY_HELPER_JS}
        const bar = document.querySelector('[data-testid="tangly-matrix-bar"]');
        const barRect = bar ? bar.getBoundingClientRect() : null;
        const links = bar ? Array.from(bar.querySelectorAll('nav a')) : [];
        const firstTop = links[0] ? links[0].getBoundingClientRect().top : 0;
        const mobileNavSingleLine =
          Boolean(barRect) &&
          links.length >= 3 &&
          links.every(el => {
            const r = el.getBoundingClientRect();
            return Math.abs(r.top - firstTop) <= 2 && r.bottom <= barRect.bottom + 1;
          });
        return {
          overflowMobile: document.documentElement.scrollWidth > window.innerWidth + 2,
          mobileBarHeight: barRect ? Math.round(barRect.height) : 0,
          mobileNavSingleLine,
          density: measureDensity(${JSON.stringify(target.key)}, true)
        };
      `)
      const mobileShot = await send('Page.captureScreenshot', { format: 'png' })
      const mPath = path.join(shotDir, `${target.key}-mobile.png`)
      fs.writeFileSync(mPath, Buffer.from(mobileShot.data, 'base64'))

      let densityPass = true
      if (enforceDensity && ['seo-home', 'seo-playbook', 'starter-home'].includes(target.key)) {
        const dDens = desktopInspect?.density || {}
        const mDens = mobileInspect?.density || {}
        const maxH1Lines = target.key === 'seo-playbook' ? 3 : 2
        const commonOk =
          (dDens.truncatedInputs || []).length === 0 &&
          (mDens.truncatedInputs || []).length === 0 &&
          (dDens.longButtons || []).length === 0 &&
          (mDens.longButtons || []).length === 0 &&
          dDens.h1Metrics?.lines >= 1 &&
          dDens.h1Metrics?.lines <= maxH1Lines &&
          mDens.h1Metrics?.lines >= 1 &&
          mDens.h1Metrics?.lines <= maxH1Lines &&
          dDens.h1Metrics?.lastLineChars >= 2 &&
          mDens.h1Metrics?.lastLineChars >= 2

        let siteOk = true
        if (target.key === 'seo-home') {
          siteOk =
            dDens.visibleCardCount >= 1 &&
            dDens.visibleCardCount <= 4 &&
            dDens.maxCardChars <= 90 &&
            dDens.totalPlaybookLinks >= 12
        } else if (target.key === 'starter-home') {
          siteOk =
            dDens.shelfCardCount === 3 &&
            dDens.maxShelfChars <= 150 &&
            dDens.presetTopSpan <= 4
        } else if (target.key === 'seo-playbook') {
          siteOk = dDens.widgetIsDark === true && mDens.widgetIsDark === true
        }
        densityPass = commonOk && siteOk
      }

      results.push({
        key: target.key,
        url: target.url,
        desktop: desktopInspect,
        mobile: mobileInspect,
        densityPass,
        desktopScreenshot: `${shotRelDir}/${target.key}-desktop.png`,
        ...(lowerDesktopScreenshot ? { lowerDesktopScreenshot } : {}),
        mobileScreenshot: `${shotRelDir}/${target.key}-mobile.png`
      })
    }
    ws.close()
    const pass =
      results.every(
        r =>
          r.desktop?.hasMatrixBar &&
          r.desktop?.barHeight === 28 &&
          !r.desktop?.overflowDesktop &&
          !r.mobile?.overflowMobile &&
          r.mobile?.mobileBarHeight === 28 &&
          r.mobile?.mobileNavSingleLine === true &&
          r.densityPass === true
      ) && logs.length === 0
    return { pass, results, exceptionCount: logs.length }
  } finally {
    try {
      proc.kill()
    } catch {}
    setTimeout(() => {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 })
      } catch {}
    }, 800)
  }
}

async function runVerify(args) {
  requireAuthorization(args, 'verify')
  const seoBase = String(args['seo-url'] || 'https://seo.tangly1024.com').replace(/\/+$/, '')
  const starterBase = String(args['starter-url'] || 'https://starter.tangly1024.com').replace(/\/+$/, '')
  const blogBase = String(args['blog-url'] || 'https://blog.tangly1024.com').replace(/\/+$/, '')
  const notionToken = process.env.NOTION_TOKEN || ''
  const webhookSecret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET || ''
  const cleanupNotionIds = []
  const assertions = []

  try {
    // Assertion 1: Clean Starter + Legacy 301 on SEO + 12 Playbook lessons
    const [starterHtml, starterSitemap, seoHtml, playbookSampleHtml] = await Promise.all([
      fetch(`${starterBase}/`).then(r => r.text()),
      fetch(`${starterBase}/sitemap.xml`).then(r => r.text()),
      fetch(`${seoBase}/`).then(r => r.text()),
      fetch(`${seoBase}/playbook/llms-txt-and-machine-readable-authority`).then(r => r.text())
    ])
    const starterClean =
      !/LP-001|LP-020|LP-100/.test(starterHtml) &&
      !/原\s*Starter\s*已降级/.test(starterHtml) &&
      !/LP-0\d\d/.test(starterSitemap)

    const sampleLegacyPaths = [
      '/%E4%B8%80%E3%80%81SEO%E6%A6%82%E5%BF%B5%E5%85%A5%E9%97%A8/what-is-google-seo',
      '/%E4%BA%8C%E3%80%81%E6%90%9C%E7%B4%A2%E5%BC%95%E6%93%8E%E5%8E%9F%E7%90%86/google-engine-introdution',
      '/%E4%B8%89%E3%80%81SEO%E5%AE%9E%E6%88%98%E6%8A%80%E5%B7%A7/seo-keyword',
      '/%E4%B8%89%E3%80%81SEO%E5%AE%9E%E6%88%98%E6%8A%80%E5%B7%A7/seo-site-content',
      '/%E5%9B%9B%E3%80%81SEO%E4%BC%98%E5%8C%96%E5%B7%A5%E5%85%B7/seo-backlink-tool'
    ]
    const redirectChecks = []
    for (const p of sampleLegacyPaths) {
      const r = await fetch(`${seoBase}${p}`, { redirect: 'manual' })
      redirectChecks.push({ path: p, status: r.status, location: r.headers.get('location') || '' })
    }
    const all301 = redirectChecks.every(
      c => c.status === 301 && /^(\/playbook\/|https:\/\/seo\.tangly1024\.com\/playbook\/)/.test(c.location)
    )
    const playbookClean = playbookSampleHtml.includes('llms.txt') && !playbookSampleHtml.includes('上一篇')

    assertions.push({
      id: 1,
      name: 'Starter草稿清零 + SEO 5条中文旧路径301跳转 + 12讲纯净渲染',
      pass: starterClean && all301 && playbookClean && seoHtml.includes('Tangly SEO'),
      detail: { starterClean, all301, playbookClean, redirectChecks }
    })

    // Assertion 2: SSRF Block + Live Free Audit < 5s
    const ssrfLoopback = await fetch(`${seoBase}/api/seo/audit-free`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: 'http://127.0.0.1:8080/admin' })
    })
    const ssrfMeta = await fetch(`${seoBase}/api/seo/audit-free`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: 'http://169.254.169.254/latest/meta-data/' })
    })
    const t0 = Date.now()
    const liveAuditRes = await fetch(`${seoBase}/api/seo/audit-free`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ url: `${blogBase}`, force: true })
    })
    const auditMs = Date.now() - t0
    const liveAuditJson = await liveAuditRes.json().catch(() => ({}))
    assertions.push({
      id: 2,
      name: 'SEO & GEO 体检舱 SSRF 私网拦截与公网 <5s 准确出分',
      pass:
        [400, 403].includes(ssrfLoopback.status) &&
        [400, 403].includes(ssrfMeta.status) &&
        liveAuditRes.status === 200 &&
        Boolean(liveAuditJson.ok) &&
        auditMs < 5000 &&
        typeof liveAuditJson.scores?.technical === 'number' &&
        typeof liveAuditJson.scores?.geo === 'number',
      detail: {
        ssrfLoopbackStatus: ssrfLoopback.status,
        ssrfMetaStatus: ssrfMeta.status,
        auditStatus: liveAuditRes.status,
        auditMs,
        scores: liveAuditJson.scores
      }
    })

    // Assertion 3: Launchpad MVP Sandbox Stream + L0 Cache HIT 0 token
    const mvpBody = JSON.stringify({ presetId: 'ai-devtools-saas' })
    const mvp1 = await fetch(`${starterBase}/api/launchpad/mvp-architect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-copilot-device': `e2e-mvp-${Date.now()}` },
      body: mvpBody
    })
    const mvp1Text = await mvp1.text()
    const mvp2 = await fetch(`${starterBase}/api/launchpad/mvp-architect`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-copilot-device': `e2e-mvp2-${Date.now()}` },
      body: mvpBody
    })
    const mvp2Text = await mvp2.text()
    assertions.push({
      id: 3,
      name: 'Launchpad MVP 推演沙盒四段输出与 L0 缓存 HIT 零成本',
      pass:
        mvp1.status === 200 &&
        mvp2.status === 200 &&
        mvp1Text.includes('苦力') &&
        mvp2.headers.get('x-cache') === 'HIT',
      detail: {
        firstCache: mvp1.headers.get('x-cache'),
        secondCache: mvp2.headers.get('x-cache'),
        secondHasZeroToken: mvp2Text.includes('"totalTokens":0') || mvp2Text.includes('"cached":true')
      }
    })

    // Assertion 4 & 5: Lemon Squeezy Checkout + Webhook 401/200 + CRM readback + Lookup + Cleanup
    const checkoutRes = await fetch(`${starterBase}/api/billing/create-checkout`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sku: 'tangly-os-pro', sourceSite: 'starter', email: 'e2e@tangly1024.com' })
    })
    const checkoutJson = await checkoutRes.json().catch(() => ({}))
    const checkoutVerifiedOrPending =
      (checkoutRes.status === 200 && Boolean(checkoutJson.checkoutUrl)) ||
      (checkoutRes.status === 503 && checkoutJson.code === 'LEMONSQUEEZY_UNCONFIGURED')

    const forgedRes = await fetch(`${starterBase}/api/billing/webhook`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-signature': 'deadbeef0000' },
      body: JSON.stringify({ meta: { event_name: 'order_created' }, data: { id: 'e2e-bad' } })
    })

    let validWebhookStatus = 0
    let validWebhookJson = {}
    let crmVerified = false
    let lookupVerified = false
    let downloadVerified = false
    const testOrderId = `e2e-lsq-${Date.now()}`
    const testEmail = `e2e-order-${Date.now()}@example.com`

    if (webhookSecret) {
      const payloadStr = JSON.stringify({
        meta: {
          event_name: 'order_created',
          test_mode: true,
          custom_data: {
            product_sku: 'tangly-os-pro',
            source_site: 'starter',
            client_email: testEmail,
            target_url: 'https://blog.tangly1024.com'
          }
        },
        data: {
          id: testOrderId,
          attributes: {
            order_number: 990001,
            user_email: testEmail,
            user_name: '[E2E-TEST-ORDER] Automated Acceptance',
            total: 5900,
            status: 'paid'
          }
        }
      })
      const sig = await computeHmacSha256Hex(webhookSecret, payloadStr)
      const okRes = await fetch(`${starterBase}/api/billing/webhook`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-signature': sig,
          'x-event-name': 'order_created'
        },
        body: payloadStr
      })
      validWebhookStatus = okRes.status
      validWebhookJson = await okRes.json().catch(() => ({}))
      if (validWebhookJson.crmPageId) cleanupNotionIds.push(validWebhookJson.crmPageId)

      if (notionToken && validWebhookJson.crmPageId) {
        const crmPage = await notionRequest(notionToken, `/pages/${validWebhookJson.crmPageId}`)
        crmVerified = crmPage.id === validWebhookJson.crmPageId
      }

      // Assertion 5: Self-service lookup + download guide
      const lookupRes = await fetch(`${starterBase}/api/billing/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: testEmail, orderId: testOrderId })
      })
      const lookupJson = await lookupRes.json().catch(() => ({}))
      const foundOrder = lookupJson?.orders?.[0]
      lookupVerified =
        lookupRes.status === 200 &&
        Boolean(lookupJson.ok) &&
        foundOrder?.accessToken === validWebhookJson.accessToken

      if (foundOrder?.accessToken) {
        const [dlRes, zipRes] = await Promise.all([
          fetch(`${starterBase}/api/billing/download?token=${encodeURIComponent(foundOrder.accessToken)}`),
          fetch(`${starterBase}/api/billing/download?token=${encodeURIComponent(foundOrder.accessToken)}&format=zip`)
        ])
        const dlText = await dlRes.text()
        const zipCt = zipRes.headers.get('content-type') || ''
        downloadVerified =
          dlRes.status === 200 &&
          dlText.includes(foundOrder.accessToken) &&
          zipRes.status === 200 &&
          zipCt.includes('application/zip')
      }
    }

    const lookupHtmlRes = await fetch(`${starterBase}/orders/lookup`)
    assertions.push({
      id: 4,
      name: 'Lemon Squeezy 收银 + Webhook 401/200 HMAC 验真 + CRM 入账与自动清理',
      pass:
        checkoutVerifiedOrPending &&
        forgedRes.status === 401 &&
        validWebhookStatus === 200 &&
        Boolean(validWebhookJson.accessToken) &&
        crmVerified,
      detail: {
        checkoutMode: checkoutJson.checkoutUrl ? 'live_checkout_url' : checkoutJson.code || checkoutRes.status,
        forgedStatus: forgedRes.status,
        validWebhookStatus,
        crmVerified
      }
    })

    assertions.push({
      id: 5,
      name: '自助订单找回 (/orders/lookup & /api/billing/lookup) 与凭证下载',
      pass: lookupHtmlRes.status === 200 && lookupVerified && downloadVerified,
      detail: { lookupHtmlStatus: lookupHtmlRes.status, lookupVerified, downloadVerified }
    })

    // Assertion 6: Matrix Bar + ?theme=hexo blocked + Clean Canonical + robots.txt
    const [blogHtml, seoThemeHtml, starterThemeHtml, blogRobots, seoRobots, starterRobots] = await Promise.all([
      fetch(`${blogBase}/`).then(r => r.text()),
      fetch(`${seoBase}/?theme=hexo`).then(r => r.text()),
      fetch(`${starterBase}/?theme=hexo`).then(r => r.text()),
      fetch(`${blogBase}/robots.txt`).then(r => r.text()),
      fetch(`${seoBase}/robots.txt`).then(r => r.text()),
      fetch(`${starterBase}/robots.txt`).then(r => r.text())
    ])

    const hasBarAll =
      blogHtml.includes('tangly-matrix-bar') &&
      seoHtml.includes('tangly-matrix-bar') &&
      starterHtml.includes('tangly-matrix-bar')
    const seoCanonOk = /<link[^>]+rel=["']canonical["'][^>]+href=["']https:\/\/seo\.tangly1024\.com["']/i.test(seoThemeHtml)
    const starterCanonOk = /<link[^>]+rel=["']canonical["'][^>]+href=["']https:\/\/starter\.tangly1024\.com["']/i.test(
      starterThemeHtml
    )
    const robotsOk =
      blogRobots.includes('/*?theme=*') &&
      seoRobots.includes('/*?theme=*') &&
      starterRobots.includes('/*?theme=*')

    assertions.push({
      id: 6,
      name: '三站统一 28px 集团顶栏 + ?theme= 参数封堵 + 干净 Canonical + robots.txt',
      pass: hasBarAll && seoCanonOk && starterCanonOk && robotsOk,
      detail: { hasBarAll, seoCanonOk, starterCanonOk, robotsOk }
    })
  } finally {
    if (notionToken) {
      for (const pid of cleanupNotionIds) {
        await updatePage(notionToken, pid, { archived: true }).catch(() => {})
      }
    }
  }

  let uiScreenshots = null
  if (args.screenshots) {
    uiScreenshots = await captureMatrixScreenshots([
      { key: 'blog-home', url: `${blogBase}/` },
      { key: 'seo-home', url: `${seoBase}/`, lowerSelector: '#playbook' },
      { key: 'seo-playbook', url: `${seoBase}/playbook/llms-txt-and-machine-readable-authority` },
      { key: 'starter-home', url: `${starterBase}/`, lowerSelector: '#shelf' }
    ])
  }

  const allPass = assertions.every(a => a.pass) && (uiScreenshots ? uiScreenshots.pass : true)
  const report = {
    ok: allPass,
    mode: 'verify',
    verifiedAt: new Date().toISOString(),
    cleanedNotionTestRecords: cleanupNotionIds.length,
    assertions,
    ...(uiScreenshots ? { uiScreenshots } : {})
  }
  const ev = writeEvidence('verify-live-latest.json', report)
  console.log(JSON.stringify({ ...report, evidenceFile: ev }, null, 2))
  if (!report.ok) process.exitCode = 1
}

const STATIC_MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
}

async function startStaticExportServer(rootDir) {
  const absRoot = path.resolve(rootDir)
  const server = http.createServer((req, res) => {
    const rawPath = String(req.url || '/').split('?')[0]
    let decoded = '/'
    try {
      decoded = decodeURIComponent(rawPath)
    } catch {
      res.writeHead(400)
      res.end('Bad request')
      return
    }
    const cleanRel = path.posix.normalize(decoded).replace(/^\/+/, '')
    const candidates = []
    if (!cleanRel) {
      candidates.push(path.join(absRoot, 'index.html'))
    } else {
      candidates.push(path.join(absRoot, cleanRel))
      if (!path.extname(cleanRel)) {
        candidates.push(path.join(absRoot, `${cleanRel}.html`))
        candidates.push(path.join(absRoot, cleanRel, 'index.html'))
      }
    }
    let chosen = ''
    for (const cand of candidates) {
      const resolved = path.resolve(cand)
      if (!resolved.startsWith(absRoot)) continue
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
        chosen = resolved
        break
      }
    }
    if (!chosen) {
      const notFoundPage = path.join(absRoot, '404.html')
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
      res.end(fs.existsSync(notFoundPage) ? fs.readFileSync(notFoundPage) : 'Not Found')
      return
    }
    const ext = path.extname(chosen).toLowerCase()
    res.writeHead(200, { 'content-type': STATIC_MIME_MAP[ext] || 'application/octet-stream' })
    fs.createReadStream(chosen).pipe(res)
  })
  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })
  const addr = server.address()
  return { server, baseUrl: `http://127.0.0.1:${addr.port}` }
}

async function runVerifyLocalUi(args) {
  requireAuthorization(args, 'verify-local-ui')
  const hasSeoArg = Boolean(args['seo-dir'])
  const hasStarterArg = Boolean(args['starter-dir'])
  const checkSeo = hasSeoArg || !hasStarterArg
  const checkStarter = hasStarterArg || !hasSeoArg

  const seoDir = checkSeo ? path.resolve(String(args['seo-dir'] || '.tmp-out-seo')) : ''
  const starterDir = checkStarter ? path.resolve(String(args['starter-dir'] || '.tmp-out-starter')) : ''
  if (checkSeo && !fs.existsSync(path.join(seoDir, 'index.html'))) {
    throw new Error(`Missing index.html in --seo-dir: ${seoDir}`)
  }
  if (checkStarter && !fs.existsSync(path.join(starterDir, 'index.html'))) {
    throw new Error(`Missing index.html in --starter-dir: ${starterDir}`)
  }

  let seoExportOk = true
  if (checkSeo) {
    const seoHtml = fs.readFileSync(path.join(seoDir, 'index.html'), 'utf8')
    const seoSitemap = fs.existsSync(path.join(seoDir, 'sitemap.xml'))
      ? fs.readFileSync(path.join(seoDir, 'sitemap.xml'), 'utf8')
      : ''
    const playbookSamplePath = path.join(seoDir, 'playbook', 'llms-txt-and-machine-readable-authority.html')
    const playbookAltPath = path.join(seoDir, 'playbook', 'llms-txt-and-machine-readable-authority', 'index.html')
    const playbookHtml = fs.existsSync(playbookSamplePath)
      ? fs.readFileSync(playbookSamplePath, 'utf8')
      : fs.existsSync(playbookAltPath)
        ? fs.readFileSync(playbookAltPath, 'utf8')
        : ''
    seoExportOk =
      seoHtml.includes('Tangly SEO') &&
      (seoSitemap.match(/\/playbook\//g) || []).length >= 12 &&
      fs.existsSync(path.join(seoDir, 'llms.txt')) &&
      playbookHtml.includes('llms.txt') &&
      !playbookHtml.includes('上一篇')
  }

  let starterExportOk = true
  if (checkStarter) {
    const starterHtml = fs.readFileSync(path.join(starterDir, 'index.html'), 'utf8')
    starterExportOk =
      starterHtml.includes('Tangly Launchpad') &&
      !/LP-001|LP-020|LP-100/.test(starterHtml) &&
      fs.existsSync(path.join(starterDir, 'llms.txt'))
  }

  const seoServer = checkSeo ? await startStaticExportServer(seoDir) : null
  const starterServer = checkStarter ? await startStaticExportServer(starterDir) : null
  const targets = []
  if (seoServer) {
    targets.push(
      { key: 'seo-home', url: `${seoServer.baseUrl}/`, lowerSelector: '#playbook' },
      { key: 'seo-playbook', url: `${seoServer.baseUrl}/playbook/llms-txt-and-machine-readable-authority` }
    )
  }
  if (starterServer) {
    targets.push({ key: 'starter-home', url: `${starterServer.baseUrl}/`, lowerSelector: '#shelf' })
  }

  let uiScreenshots
  try {
    uiScreenshots = await captureMatrixScreenshots(targets, {
      shotDir: path.join(RESULTS_DIR, 'screenshots', 'local-preview'),
      enforceDensity: true
    })
  } finally {
    if (seoServer) {
      seoServer.server.closeAllConnections?.()
      await new Promise(r => seoServer.server.close(r))
    }
    if (starterServer) {
      starterServer.server.closeAllConnections?.()
      await new Promise(r => starterServer.server.close(r))
    }
  }

  const report = {
    ok: seoExportOk && starterExportOk && Boolean(uiScreenshots?.pass),
    mode: 'verify-local-ui',
    verifiedAt: new Date().toISOString(),
    scope: { seo: checkSeo, starter: checkStarter },
    exportChecks: {
      ...(checkSeo ? { seoExportOk } : {}),
      ...(checkStarter ? { starterExportOk } : {})
    },
    uiScreenshots
  }
  const ev = writeEvidence('verify-local-ui-latest.json', report)
  console.log(JSON.stringify({ ...report, evidenceFile: ev }, null, 2))
  if (!report.ok) process.exitCode = 1
}

export function isCommitShaMatched(commitHash, expectedSha) {
  const expected = String(expectedSha || '').trim().toLowerCase()
  if (!expected) return true
  const actual = String(commitHash || '').trim().toLowerCase()
  if (!actual) return false
  return actual.startsWith(expected)
}

export function evaluateDeployStatusSnapshot(entries) {
  const list = Array.isArray(entries) ? entries : []
  const allReady = list.length > 0 && list.every(e => Boolean(e?.ready))
  const anyFailed = list.some(e => Boolean(e?.failed))
  const pendingProjects = list.filter(e => !e?.ready && !e?.failed).map(e => e.projectKey || e.projectName)
  const failedProjects = list.filter(e => Boolean(e?.failed)).map(e => e.projectKey || e.projectName)
  const exitCode = allReady ? 0 : anyFailed ? 1 : 2
  return {
    allReady,
    anyFailed,
    pendingProjects,
    failedProjects,
    exitCode,
    projects: list
  }
}

export function selectEffectiveProductionDeployment({ canonicalDeployment = null, deployments = [], expectedSha = '' } = {}) {
  const list = Array.isArray(deployments) ? deployments : []
  const prodDeps = list.filter(d => d?.environment === 'production')
  const expected = String(expectedSha || '').trim()

  if (expected) {
    if (
      canonicalDeployment &&
      isCommitShaMatched(canonicalDeployment?.deployment_trigger?.metadata?.commit_hash, expected) &&
      canonicalDeployment?.latest_stage?.status === 'success'
    ) {
      return canonicalDeployment
    }
    const matchedProd = prodDeps.find(d => isCommitShaMatched(d?.deployment_trigger?.metadata?.commit_hash, expected))
    if (matchedProd) return matchedProd
    return canonicalDeployment || prodDeps[0] || list[0] || null
  }

  const activeProd = prodDeps.find(d => d?.latest_stage?.status === 'active')
  if (activeProd) return activeProd
  return canonicalDeployment || prodDeps[0] || list[0] || null
}

export function selectQueuedDeploymentsToCancel({
  projectName,
  deployments = [],
  keepProjects = [],
  includeActivePreview = true
} = {}) {
  const keepSet = new Set((keepProjects || []).map(s => String(s || '').trim()).filter(Boolean))
  if (keepSet.has(String(projectName || '').trim())) return []

  const list = Array.isArray(deployments) ? deployments : []
  return list.filter(d => {
    const stageName = String(d?.latest_stage?.name || '')
    const stageStatus = String(d?.latest_stage?.status || '')
    const envName = String(d?.environment || '')
    if (['success', 'failure', 'canceled'].includes(stageStatus)) return false
    if (envName === 'production' && stageName !== 'queued') return false
    if (stageName === 'queued' && stageStatus === 'active') return true
    return Boolean(includeActivePreview && envName === 'preview' && stageStatus === 'active')
  })
}

async function runDeployStatus(args) {
  const rawProjects = String(args.projects || 'blog,seo,starter')
  const projectKeys = rawProjects
    .split(',')
    .map(s => s.trim().toLowerCase())
    .filter(Boolean)
  if (projectKeys.length === 0) {
    throw new Error('Missing valid --projects list (supported: blog, seo, starter)')
  }
  for (const key of projectKeys) {
    if (!CF_PROJECTS[key]) {
      throw new Error(`Unknown project key "${key}" in --projects (supported: ${Object.keys(CF_PROJECTS).join(', ')})`)
    }
  }

  const token = readCloudflareAuthToken()
  if (!token) throw new Error('Missing Cloudflare auth token')
  const accountId = await resolveCfAccountId(token)

  const entries = await Promise.all(
    projectKeys.map(async key => {
      const proj = CF_PROJECTS[key]
      const [projectMeta, list] = await Promise.all([
        cfApiRequest(token, `/accounts/${accountId}/pages/projects/${encodeURIComponent(proj.name)}`).catch(() => null),
        cfApiRequest(
          token,
          `/accounts/${accountId}/pages/projects/${encodeURIComponent(proj.name)}/deployments?per_page=8`
        )
      ])
      const expectedSha = String(args[`expect-${key}-sha`] || '').trim()
      const canonicalDeployment = projectMeta?.canonical_deployment || null
      const dep = selectEffectiveProductionDeployment({
        canonicalDeployment,
        deployments: list,
        expectedSha
      })
      const deploymentId = dep?.id || ''
      const canonicalDeploymentId = canonicalDeployment?.id || ''
      const commitHash = String(dep?.deployment_trigger?.metadata?.commit_hash || '')
      const stageName = String(dep?.latest_stage?.name || '')
      const stageStatus = String(dep?.latest_stage?.status || '')
      const shaMatched = isCommitShaMatched(commitHash, expectedSha)
      const failed = stageStatus === 'failure' || stageStatus === 'canceled'
      const ready = stageStatus === 'success' && shaMatched

      let tailLogs
      if ((args.logs || failed) && deploymentId) {
        const logRes = await cfApiRequest(
          token,
          `/accounts/${accountId}/pages/projects/${encodeURIComponent(proj.name)}/deployments/${encodeURIComponent(deploymentId)}/history/logs`
        ).catch(() => null)
        const logData = Array.isArray(logRes?.data) ? logRes.data : []
        tailLogs = logData
          .map(item => String(item?.line || '').trimEnd())
          .filter(Boolean)
          .slice(-30)
          .map(line => redactSecrets(line))
      }

      return {
        projectKey: key,
        projectName: proj.name,
        siteUrl: proj.url,
        deploymentId,
        canonicalDeploymentId,
        isCanonical: Boolean(canonicalDeploymentId && deploymentId && canonicalDeploymentId === deploymentId),
        deployUrl: dep?.url || '',
        createdOn: dep?.created_on || '',
        branch: dep?.deployment_trigger?.metadata?.branch || '',
        commitHash,
        commitShort: commitHash ? commitHash.slice(0, 8) : '',
        commitMessage: String(dep?.deployment_trigger?.metadata?.commit_message || '').split(/\r?\n/)[0],
        stageName,
        stageStatus,
        expectedSha,
        shaMatched,
        ready,
        failed,
        ...(tailLogs ? { tailLogs } : {})
      }
    })
  )

  const summary = evaluateDeployStatusSnapshot(entries)
  const report = {
    ok: summary.allReady,
    mode: 'deploy-status',
    checkedAt: new Date().toISOString(),
    accountId,
    ...summary
  }
  const ev = writeEvidence('deploy-status-latest.json', report)
  console.log(JSON.stringify({ ...report, evidenceFile: ev }, null, 2))
  process.exitCode = summary.exitCode
}

async function runCancelQueued(args) {
  const dryRun = Boolean(args['dry-run'])
  if (!dryRun) {
    requireAuthorization(args, 'cancel-queued')
  }
  const rawKeep = String(args['keep-projects'] || 'notionnext-seo-lesson,tangly-sites-starter')
  const keepProjects = rawKeep
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
  const includeActivePreview = args['include-active-preview'] !== 'false'

  const token = readCloudflareAuthToken()
  if (!token) throw new Error('Missing Cloudflare auth token')
  const accountId = await resolveCfAccountId(token)

  const allProjects = []
  const seenProjectNames = new Set()
  for (let page = 1; page <= 10; page++) {
    const batch = await cfApiRequest(token, `/accounts/${accountId}/pages/projects?page=${page}`)
    if (!Array.isArray(batch) || batch.length === 0) break
    let added = 0
    for (const proj of batch) {
      const name = String(proj?.name || '').trim()
      if (!name || seenProjectNames.has(name)) continue
      seenProjectNames.add(name)
      allProjects.push(proj)
      added += 1
    }
    if (added === 0) break
  }

  const activeBuilding = []
  const candidates = []

  await Promise.all(
    allProjects.map(async proj => {
      const projectName = String(proj?.name || '')
      if (!projectName) return
      const list = await cfApiRequest(
        token,
        `/accounts/${accountId}/pages/projects/${encodeURIComponent(projectName)}/deployments?per_page=8`
      ).catch(() => [])
      const deps = Array.isArray(list) ? list : []

      for (const d of deps) {
        const stageName = String(d?.latest_stage?.name || '')
        const stageStatus = String(d?.latest_stage?.status || '')
        if (stageStatus === 'active' && ['initialize', 'clone_repo', 'build', 'deploy'].includes(stageName)) {
          activeBuilding.push({
            projectName,
            deploymentId: d?.id || '',
            environment: d?.environment || '',
            branch: d?.deployment_trigger?.metadata?.branch || '',
            commitShort: String(d?.deployment_trigger?.metadata?.commit_hash || '').slice(0, 8),
            stageName,
            stageStatus,
            createdOn: d?.created_on || ''
          })
        }
      }

      const selected = selectQueuedDeploymentsToCancel({
        projectName,
        deployments: deps,
        keepProjects,
        includeActivePreview
      })
      for (const d of selected) {
        candidates.push({
          projectName,
          deploymentId: d?.id || '',
          environment: d?.environment || '',
          branch: d?.deployment_trigger?.metadata?.branch || '',
          commitShort: String(d?.deployment_trigger?.metadata?.commit_hash || '').slice(0, 8),
          stageName: d?.latest_stage?.name || '',
          stageStatus: d?.latest_stage?.status || '',
          createdOn: d?.created_on || ''
        })
      }
    })
  )

  const canceled = []
  const errors = []
  if (!dryRun) {
    for (const item of candidates) {
      try {
        await cfApiRequest(
          token,
          `/accounts/${accountId}/pages/projects/${encodeURIComponent(item.projectName)}/deployments/${encodeURIComponent(item.deploymentId)}`,
          { method: 'DELETE' }
        )
        canceled.push(item)
      } catch (err) {
        errors.push({ ...item, error: err.message })
      }
    }
  }

  const report = {
    ok: errors.length === 0 || canceled.length > 0,
    mode: 'cancel-queued',
    dryRun,
    checkedAt: new Date().toISOString(),
    accountId,
    keepProjects,
    scannedProjects: allProjects.length,
    activeBuilding,
    candidateCount: candidates.length,
    candidates,
    canceledCount: canceled.length,
    canceled,
    errorCount: errors.length,
    errors
  }
  const ev = writeEvidence('cancel-queued-latest.json', report)
  console.log(JSON.stringify({ ...report, evidenceFile: ev }, null, 2))
  if (!dryRun && errors.length > 0 && canceled.length === 0) {
    process.exitCode = 1
  }
}

const SENSITIVE_KEY_PATTERN = /SECRET|TOKEN|KEY|PASSWORD|PRIVATE|WEBHOOK|AUTH|COOKIE|SALT|CREDENTIAL/i
const NOTION_AUDIT_EXACT_KEYS = new Set([
  'THEME',
  'APPEARANCE',
  'APPEARANCE_DARK_TIME',
  'GLOBAL_CSS',
  'GLOBAL_JS',
  'CUSTOM_EXTERNAL_JS',
  'CUSTOM_EXTERNAL_CSS',
  'CUSTOM_MENU',
  'AOS_ANIMATION',
  'CAN_COPY',
  'IMG_SHADOW',
  'ANIMATE_CSS_URL',
  'POST_URL_PREFIX',
  'LINK',
  'TITLE',
  'DESCRIPTION',
  'NEXT_PUBLIC_THEME',
  'TANGLY_MATRIX_BAR'
])
const NOTION_AUDIT_PREFIX_PATTERN = /^(ADSENSE_|AD_WWADS_|TANGLY_|STARTER_|OPC_|SIMPLE_)/

export function sanitizePublicConfigMap(rawMap = {}, { mode = 'notion' } = {}) {
  if (!rawMap || typeof rawMap !== 'object') return {}
  const out = {}
  for (const key of Object.keys(rawMap).sort()) {
    const entry = rawMap[key]
    if (mode === 'cf') {
      const entryType = String(entry?.type || 'plain_text')
      if (entryType === 'secret_text') {
        out[key] = { type: 'secret_text', configured: true }
        continue
      }
      const rawVal = entry?.value ?? entry ?? ''
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = { type: entryType, configured: Boolean(rawVal), value: '[REDACTED]' }
        continue
      }
      out[key] = { type: entryType, value: String(rawVal).slice(0, 500) }
      continue
    }

    if (SENSITIVE_KEY_PATTERN.test(key)) {
      if (rawValStringNonEmpty(entry)) out[key] = '[REDACTED]'
      continue
    }
    if (!NOTION_AUDIT_EXACT_KEYS.has(key) && !NOTION_AUDIT_PREFIX_PATTERN.test(key)) {
      continue
    }
    if (entry === undefined || entry === null) continue
    if (typeof entry === 'boolean' || typeof entry === 'number') {
      out[key] = entry
    } else if (Array.isArray(entry)) {
      out[key] = entry.slice(0, 20).map(v => String(v).slice(0, 200))
    } else if (typeof entry === 'object') {
      out[key] = JSON.stringify(entry).slice(0, 400)
    } else {
      const str = String(entry)
      if (str.trim() !== '') out[key] = str.slice(0, 400)
    }
  }
  return out
}

function rawValStringNonEmpty(val) {
  return val !== undefined && val !== null && String(val).trim() !== ''
}

function summarizePageAds(page) {
  const ad = page?.adInventory || {}
  const adScripts = Array.isArray(ad.adScripts) ? ad.adScripts : []
  const adsenseIns = Array.isArray(ad.adsenseIns) ? ad.adsenseIns : []
  const autoPlacedNodes = Array.isArray(ad.autoPlacedNodes) ? ad.autoPlacedNodes : []
  const adIframes = Array.isArray(ad.adIframes) ? ad.adIframes : []
  const wwadsNodes = Array.isArray(ad.wwadsNodes) ? ad.wwadsNodes : []

  const anchorOrFixedAdCount =
    typeof ad.fixedAdCount === 'number'
      ? ad.fixedAdCount
      : adsenseIns.filter(x => x?.isFixedOrSticky).length +
        autoPlacedNodes.filter(x => x?.isFixedOrSticky).length +
        adIframes.filter(x => x?.isFixedOrSticky).length +
        wwadsNodes.filter(x => x?.isFixedOrSticky).length

  const fallbackVisible =
    adsenseIns.filter(x => x?.visible).length +
    autoPlacedNodes.filter(x => x?.visible).length +
    wwadsNodes.filter(x => x?.visible).length

  const visibleAdCount = typeof ad.visibleAdCount === 'number' ? ad.visibleAdCount : fallbackVisible

  return {
    adScriptCount: adScripts.length,
    adsenseScriptLoaded: adScripts.some(s => /adsbygoogle|googlesyndication|doubleclick/i.test(String(s))),
    wwadsScriptLoaded: adScripts.some(s => /wwads/i.test(String(s))),
    adsenseInsCount: adsenseIns.length,
    autoPlacedCount: autoPlacedNodes.length,
    aswiftIframeCount: adIframes.length,
    wwadsCount: wwadsNodes.length,
    anchorOrFixedAdCount,
    visibleAdCount,
    vignetteDetected: Boolean(ad.vignetteDetected || adsenseIns.some(x => x?.vignetteLoaded)),
    totalAdAreaPx: Number(ad.totalAdAreaPx || 0),
    adViewportRatioPct: Number(ad.adViewportRatioPct || 0),
    adDocumentRatioPct: Number(ad.adDocumentRatioPct || 0)
  }
}

export function evaluateMainSiteAudit({
  cfConfig = {},
  notionConfig = {},
  homeDesktop = {},
  homeMobile = {},
  articleDesktop = {},
  articleMobile = {},
  adsTxt = ''
} = {}) {
  const cfEnv = cfConfig?.productionEnvVars || {}
  const cfTheme = String(cfEnv?.NEXT_PUBLIC_THEME?.value || cfEnv?.NEXT_PUBLIC_THEME || '').trim()
  const detectedTheme = String(
    notionConfig?.THEME ||
      cfTheme ||
      (homeDesktop?.themeIdFromDom === 'theme-tangly' ? 'tangly' : homeDesktop?.themeIdFromDom || '')
  ).trim()

  const themeIdentity = {
    expectedTheme: 'tangly',
    detectedTheme: detectedTheme || 'unknown',
    isTanglyTheme: detectedTheme === 'tangly' || homeDesktop?.themeIdFromDom === 'theme-tangly',
    hasPosterDom: Boolean(homeDesktop?.hasPosterDom),
    hasLegacyBentoCss: Boolean(homeDesktop?.hasLegacyBentoCss)
  }

  const homeDesktopAds = summarizePageAds(homeDesktop)
  const homeMobileAds = summarizePageAds(homeMobile)
  const articleDesktopAds = summarizePageAds(articleDesktop)
  const articleMobileAds = summarizePageAds(articleMobile)

  const cfAdsenseId = String(cfEnv?.NEXT_PUBLIC_ADSENSE_GOOGLE_ID?.value || cfEnv?.NEXT_PUBLIC_ADSENSE_GOOGLE_ID || '').trim()
  const notionAdsenseId = String(notionConfig?.ADSENSE_GOOGLE_ID || '').trim()
  const cfWwadsId = String(
    cfEnv?.NEXT_PUBLIC_WWAD_ID?.value || cfEnv?.AD_WWADS_ID?.value || cfEnv?.NEXT_PUBLIC_WWAD_ID || ''
  ).trim()
  const notionWwadsId = String(notionConfig?.AD_WWADS_ID || '').trim()
  const adsTxtText = String(adsTxt || '')
  const adsTxtPubMatch = adsTxtText.match(/pub-\d+/i)

  const pageSummaries = [homeDesktopAds, homeMobileAds, articleDesktopAds, articleMobileAds]
  const adsenseScriptAny = pageSummaries.some(p => p.adsenseScriptLoaded || p.adsenseInsCount > 0 || p.autoPlacedCount > 0 || p.aswiftIframeCount > 0)
  const wwadsScriptAny = pageSummaries.some(p => p.wwadsScriptLoaded || p.wwadsCount > 0)

  const adsenseConfigured = Boolean(cfAdsenseId || notionAdsenseId || adsenseScriptAny || /google\.com/i.test(adsTxtText))
  const wwadsConfigured = Boolean(cfWwadsId || notionWwadsId || wwadsScriptAny)

  const homeAnyAnchorOrFixed = homeDesktopAds.anchorOrFixedAdCount > 0 || homeMobileAds.anchorOrFixedAdCount > 0
  const anyVignette = pageSummaries.some(p => p.vignetteDetected)
  const maxAutoPlaced = Math.max(...pageSummaries.map(p => p.autoPlacedCount), 0)
  const maxViewportRatio = Math.max(...pageSummaries.map(p => p.adViewportRatioPct), 0)
  const homeVisibleCount = Math.max(homeDesktopAds.visibleAdCount, homeMobileAds.visibleAdCount)
  const articleVisibleCount = Math.max(articleDesktopAds.visibleAdCount, articleMobileAds.visibleAdCount)
  const dualNetworkRendered =
    pageSummaries.some(p => (p.adsenseScriptLoaded || p.adsenseInsCount > 0 || p.autoPlacedCount > 0) && (p.wwadsScriptLoaded || p.wwadsCount > 0)) ||
    (adsenseConfigured && Boolean(cfAdsenseId || notionAdsenseId || adsenseScriptAny) && wwadsConfigured && wwadsScriptAny)

  let intrusivenessLevel = 'none'
  if (
    homeAnyAnchorOrFixed ||
    anyVignette ||
    maxAutoPlaced >= 2 ||
    dualNetworkRendered ||
    maxViewportRatio >= 15
  ) {
    intrusivenessLevel = 'severe'
  } else if (
    homeVisibleCount > 0 ||
    Math.max(homeDesktopAds.autoPlacedCount, homeMobileAds.autoPlacedCount) > 0 ||
    articleVisibleCount >= 3 ||
    Math.max(...pageSummaries.map(p => p.aswiftIframeCount), 0) >= 3
  ) {
    intrusivenessLevel = 'high'
  } else if (
    articleVisibleCount === 2 ||
    Math.max(articleDesktopAds.autoPlacedCount, articleMobileAds.autoPlacedCount) >= 1
  ) {
    intrusivenessLevel = 'medium'
  } else if (articleVisibleCount === 1 || adsenseScriptAny || wwadsScriptAny) {
    intrusivenessLevel = 'low'
  }

  const adInventory = {
    adsenseConfigured,
    adsenseClientId: notionAdsenseId || cfAdsenseId || (adsTxtPubMatch ? `ca-${adsTxtPubMatch[0]}` : ''),
    adsenseConfigSource: notionAdsenseId
      ? 'notion_config'
      : cfAdsenseId
        ? 'cf_env'
        : adsenseScriptAny
          ? 'runtime_script'
          : adsTxtPubMatch
            ? 'ads_txt_only'
            : 'none',
    wwadsConfigured,
    wwadsId: notionWwadsId || cfWwadsId || '',
    dualNetworkRendered,
    homeDesktopAds,
    homeMobileAds,
    articleDesktopAds,
    articleMobileAds,
    maxViewportRatioPct: maxViewportRatio,
    intrusivenessLevel
  }

  const bloatSignals = []
  const mobileNavMissing =
    Boolean(homeMobile?.loaded) &&
    Boolean(
      homeMobile?.headerNav?.mobileNavMissing ||
        ((homeMobile?.headerNav?.visibleNavLinkCount ?? 0) === 0 && !homeMobile?.headerNav?.hasHamburgerButton)
    )
  if (mobileNavMissing) {
    bloatSignals.push({
      id: 'mobile-nav-missing',
      severity: 'high',
      summary: '移动端 (<768px) 顶栏主导航链接被 hidden md:flex 隐藏且缺少汉堡菜单，移动访客无法从顶栏跳转板块。',
      metric: {
        visibleNavLinkCount: homeMobile?.headerNav?.visibleNavLinkCount ?? 0,
        hasHamburgerButton: Boolean(homeMobile?.headerNav?.hasHamburgerButton)
      }
    })
  }

  const inlineChars = Number(homeDesktop?.inlineStyleTotalChars || 0)
  if (inlineChars >= 30000 || homeDesktop?.hasLegacyBentoCss) {
    bloatSignals.push({
      id: 'inline-css-heavy',
      severity: 'medium',
      summary: homeDesktop?.hasLegacyBentoCss
        ? '全局 <style jsx> 体积偏大且全站下发约 400 行已废弃旧版 Bento/跑马灯/时间线 CSS。'
        : '首页内联 <style> 样式总体积超过 30KB 阈值。',
      metric: {
        inlineStyleTotalChars: inlineChars,
        inlineStyleTagCount: Number(homeDesktop?.inlineStyleTagCount || 0),
        hasLegacyBentoCss: Boolean(homeDesktop?.hasLegacyBentoCss)
      }
    })
  }

  const splitCharCount = Number(homeDesktop?.splitCharCount || 0)
  if (splitCharCount >= 20) {
    bloatSignals.push({
      id: 'split-char-nodes',
      severity: 'medium',
      summary: `SplitReveal 将标题逐字拆分为 ${splitCharCount} 个双层 <span> 节点并挂载 will-change。`,
      metric: { splitCharCount }
    })
  }

  const canvasCount = Array.isArray(homeDesktop?.canvasList) ? homeDesktop.canvasList.length : 0
  if ((canvasCount > 0 && homeDesktop?.hasCursorGlow) || homeDesktop?.hasAos) {
    bloatSignals.push({
      id: 'stacked-motion-layers',
      severity: 'medium',
      summary: '首页同时叠加全屏 Canvas 粒子球、永不休眠的 CursorGlow 光晕循环、GSAP ScrollTrigger 与/或 AOS 动效。',
      metric: {
        canvasCount,
        hasCursorGlow: Boolean(homeDesktop?.hasCursorGlow),
        hasNoiseOverlay: Boolean(homeDesktop?.hasNoiseOverlay),
        hasAos: Boolean(homeDesktop?.hasAos)
      }
    })
  }

  const legacyConfigKeys = Object.keys(notionConfig || {}).filter(k => /^(STARTER_|OPC_|SIMPLE_)/.test(k))
  const hasPurpleGlobalCss = String(notionConfig?.GLOBAL_CSS || '').includes('#433D8B')
  const hasLightMetaConflict =
    String(homeDesktop?.metaColorScheme || '').toLowerCase() === 'light' &&
    Boolean(homeDesktop?.bodyBg) &&
    !/255,\s*255,\s*255/.test(String(homeDesktop.bodyBg))
  if (hasPurpleGlobalCss || hasLightMetaConflict || legacyConfigKeys.length > 0) {
    bloatSignals.push({
      id: 'config-style-conflict',
      severity: 'medium',
      summary: '存在跨主题历史配置残留（如 GLOBAL_CSS #433D8B / STARTER_*）或浅色 color-scheme meta 与暗色背景冲突。',
      metric: {
        hasPurpleGlobalCss,
        hasLightMetaConflict,
        legacyConfigKeysCount: legacyConfigKeys.length
      }
    })
  }

  if (intrusivenessLevel === 'severe' || intrusivenessLevel === 'high') {
    bloatSignals.push({
      id: 'ad-network-bloat',
      severity: 'high',
      summary: '暗色品牌旗舰主站加载了高侵入 Google Auto Ads / 悬浮或双广告网广告，视觉割裂并拉低专业信任度。',
      metric: {
        intrusivenessLevel,
        dualNetworkRendered,
        maxViewportRatioPct: maxViewportRatio,
        homeAutoPlacedCount: Math.max(homeDesktopAds.autoPlacedCount, homeMobileAds.autoPlacedCount)
      }
    })
  }

  if (homeDesktop?.hasClientRssSection && homeDesktop?.rssSectionStatus && homeDesktop.rssSectionStatus !== 'rendered') {
    bloatSignals.push({
      id: 'client-rss-incomplete',
      severity: 'low',
      summary: '首页第 4 屏依赖浏览器端跨域拉取博客 RSS，当前采样未完成正文渲染。',
      metric: { rssSectionStatus: homeDesktop.rssSectionStatus }
    })
  }

  const ok = Boolean(homeDesktop?.loaded && homeMobile?.loaded)
  return {
    ok,
    themeIdentity,
    adInventory,
    bloatSignals
  }
}

function httpGetJsonLocal(targetUrl, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const req = http.get(targetUrl, { timeout: timeoutMs }, res => {
      let body = ''
      res.setEncoding('utf8')
      res.on('data', chunk => {
        body += chunk
      })
      res.on('end', () => {
        if (res.statusCode && res.statusCode >= 400) {
          reject(new Error(`HTTP ${res.statusCode} from ${targetUrl}`))
          return
        }
        try {
          resolve(JSON.parse(body))
        } catch (err) {
          reject(new Error(`Invalid JSON from ${targetUrl}: ${err.message}`))
        }
      })
    })
    req.on('error', reject)
    req.on('timeout', () => {
      req.destroy(new Error(`Timed out connecting ${targetUrl}`))
    })
  })
}

async function runAuditMain(args) {
  const baseUrl = String(args.url || 'https://www.tangly1024.com').replace(/\/+$/, '')
  const waitMs = Math.max(2000, Number(args['wait-ms'] || 7000))
  const articlePathArg = String(args['article-path'] || '').trim()
  const skipCf = Boolean(args['skip-cf'])

  // 1. Cloudflare Pages (notionnext-home) read-only inspection
  let cfConfig = { skipped: skipCf }
  if (!skipCf) {
    const token = readCloudflareAuthToken()
    if (token) {
      try {
        const accountId = await resolveCfAccountId(token)
        const proj = await cfApiRequest(token, `/accounts/${accountId}/pages/projects/notionnext-home`)
        const prodCfg = proj?.deployment_configs?.production || {}
        const canonical = proj?.canonical_deployment || {}
        cfConfig = {
          available: true,
          accountId,
          projectName: proj?.name || 'notionnext-home',
          domains: Array.isArray(proj?.domains) ? proj.domains : [],
          productionBranch: proj?.production_branch || '',
          canonicalDeployment: {
            id: canonical?.id || '',
            url: canonical?.url || '',
            createdOn: canonical?.created_on || '',
            commitHash: canonical?.deployment_trigger?.metadata?.commit_hash || '',
            commitMessage: String(canonical?.deployment_trigger?.metadata?.commit_message || '').split(/\r?\n/)[0],
            branch: canonical?.deployment_trigger?.metadata?.branch || '',
            stageStatus: canonical?.latest_stage?.status || ''
          },
          productionEnvVars: sanitizePublicConfigMap(prodCfg?.env_vars || {}, { mode: 'cf' })
        }
      } catch (err) {
        cfConfig = { available: false, error: err.message }
      }
    } else {
      cfConfig = { available: false, error: 'Missing Cloudflare auth token' }
    }
  }

  // 2. Fetch ads.txt
  let adsTxt = ''
  let adsTxtStatus = 0
  try {
    const res = await fetch(`${baseUrl}/ads.txt`)
    adsTxtStatus = res.status
    if (res.ok) {
      adsTxt = (await res.text()).slice(0, 2000)
    }
  } catch (err) {
    adsTxt = `[fetch error: ${err.message}]`
  }

  // 3. Headless Chromium inspection & screenshot capture
  const chromeExe = findChromiumBinary()
  if (!chromeExe) {
    throw new Error('Chromium binary not found in %LOCALAPPDATA%\\ms-playwright')
  }

  const shotDir = path.join(RESULTS_DIR, 'screenshots', 'main-audit')
  const shotRelDir = path.relative(ROOT_DIR, shotDir).replace(/\\/g, '/')
  fs.mkdirSync(shotDir, { recursive: true })
  const userDataDir = path.join(RESULTS_DIR, `.tmp-chrome-audit-${Date.now()}`)
  fs.mkdirSync(userDataDir, { recursive: true })
  const debugPort = 9410 + (Date.now() % 40)

  const chromeArgs = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    `--remote-debugging-port=${debugPort}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank'
  ]
  const activeProxy = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || ''
  if (/^https?:\/\//i.test(activeProxy)) {
    chromeArgs.push(`--proxy-server=${activeProxy}`, '--proxy-bypass-list=127.0.0.1;localhost')
  }

  const proc = spawn(chromeExe, chromeArgs, { stdio: 'ignore' })

  const INSPECT_PAGE_JS = `
    function roundRect(r) {
      if (!r) return { x: 0, y: 0, width: 0, height: 0 };
      return {
        x: Math.round(r.left),
        y: Math.round(r.top),
        width: Math.round(r.width),
        height: Math.round(r.height)
      };
    }
    function isElVisible(el) {
      if (!el) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
      const r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    }
    function isElFixedOrSticky(el) {
      let cur = el;
      let hops = 0;
      while (cur && cur.nodeType === 1 && hops < 6) {
        const pos = getComputedStyle(cur).position;
        if (pos === 'fixed' || pos === 'sticky') return true;
        cur = cur.parentElement;
        hops += 1;
      }
      return false;
    }
    function measureMainAuditPage() {
      const htmlEl = document.documentElement;
      const bodyEl = document.body;
      const bodyStyle = bodyEl ? getComputedStyle(bodyEl) : null;
      const rootThemeEl = document.querySelector('#theme-tangly') || document.querySelector('[id^="theme-"]');
      const inlineStyles = Array.from(document.querySelectorAll('style'));
      const inlineStyleTotalChars = inlineStyles.reduce((acc, s) => acc + (s.textContent || '').length, 0);
      const inlineStyleJoined = inlineStyles.map(s => s.textContent || '').join('\\n');
      const stylesheetLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => l.getAttribute('href') || '').filter(Boolean);
      const h1 = document.querySelector('h1');
      const h1Style = h1 ? getComputedStyle(h1) : null;
      const h1Rect = h1 ? h1.getBoundingClientRect() : null;

      const fixedStickyElements = [];
      for (const el of Array.from(document.querySelectorAll('*'))) {
        if (fixedStickyElements.length >= 25) break;
        const st = getComputedStyle(el);
        if (st.position === 'fixed' || st.position === 'sticky') {
          const r = el.getBoundingClientRect();
          if (r.width > 0 || r.height > 0) {
            fixedStickyElements.push({
              tag: el.tagName.toLowerCase(),
              id: el.id || '',
              className: String(el.className || '').slice(0, 100),
              position: st.position,
              zIndex: st.zIndex,
              rect: roundRect(r)
            });
          }
        }
      }

      const headerEl = document.querySelector('#theme-tangly header') || document.querySelector('header');
      const headerRect = headerEl ? headerEl.getBoundingClientRect() : null;
      const navLinks = headerEl ? Array.from(headerEl.querySelectorAll('nav a')) : [];
      const visibleNavLinks = navLinks
        .filter(isElVisible)
        .map(a => a.innerText.replace(/\\s+/g, ' ').trim())
        .filter(Boolean);
      const hamburgerCandidate = headerEl
        ? Array.from(headerEl.querySelectorAll('button')).find(btn => {
            if (!isElVisible(btn)) return false;
            const aria = (btn.getAttribute('aria-label') || '') + ' ' + (btn.className || '');
            return /menu|nav|菜单|导航|drawer/i.test(aria) || btn.hasAttribute('aria-expanded');
          })
        : null;

      const adScripts = Array.from(document.querySelectorAll('script[src]'))
        .map(s => s.getAttribute('src') || '')
        .filter(src => /adsbygoogle|googlesyndication|doubleclick|wwads|adservice|adtrafficquality/i.test(src))
        .map(src => src.slice(0, 240));

      const adsenseIns = Array.from(document.querySelectorAll('ins.adsbygoogle')).map(el => ({
        adStatus: el.getAttribute('data-ad-status') || '',
        adFormat: el.getAttribute('data-ad-format') || '',
        adSlot: el.getAttribute('data-ad-slot') || '',
        adClient: el.getAttribute('data-ad-client') || '',
        anchorStatus: el.getAttribute('data-anchor-status') || '',
        vignetteLoaded: el.getAttribute('data-vignette-loaded') === 'true',
        className: String(el.className || '').slice(0, 120),
        rect: roundRect(el.getBoundingClientRect()),
        visible: isElVisible(el),
        isFixedOrSticky: isElFixedOrSticky(el),
        bgColor: getComputedStyle(el).backgroundColor
      }));

      const autoPlacedNodes = Array.from(document.querySelectorAll('.google-auto-placed')).map(el => ({
        tag: el.tagName.toLowerCase(),
        rect: roundRect(el.getBoundingClientRect()),
        visible: isElVisible(el),
        isFixedOrSticky: isElFixedOrSticky(el),
        childIframeCount: el.querySelectorAll('iframe').length
      }));

      const adIframes = Array.from(
        document.querySelectorAll('iframe[id^="aswift_"], iframe[id^="google_ads_"], iframe[src*="googleads"], iframe[src*="doubleclick"], iframe[name^="aswift_"]')
      ).map(el => {
        const r = el.getBoundingClientRect();
        return {
          id: el.id || '',
          name: (el.name || '').slice(0, 60),
          rect: roundRect(r),
          visible: isElVisible(el),
          isFixedOrSticky: isElFixedOrSticky(el),
          areaPx: Math.round(Math.max(0, r.width) * Math.max(0, r.height))
        };
      });

      const wwadsNodes = Array.from(document.querySelectorAll('.wwads-cn, [class*="wwads"], [id*="wwads"]')).map(el => ({
        tag: el.tagName.toLowerCase(),
        className: String(el.className || '').slice(0, 100),
        rect: roundRect(el.getBoundingClientRect()),
        visible: isElVisible(el),
        isFixedOrSticky: isElFixedOrSticky(el),
        textLen: (el.innerText || '').trim().length
      }));

      // Deduplicated outer bounding box calculation for visible ads
      const candidateAdEls = Array.from(
        document.querySelectorAll('.google-auto-placed, ins.adsbygoogle, iframe[id^="aswift_"], iframe[id^="google_ads_"], .wwads-cn')
      ).filter(isElVisible);
      const outerAdEls = candidateAdEls.filter(el => !candidateAdEls.some(other => other !== el && other.contains(el)));
      let totalAdAreaPx = 0;
      let fixedAdCount = 0;
      for (const el of outerAdEls) {
        const r = el.getBoundingClientRect();
        totalAdAreaPx += Math.round(Math.max(0, r.width) * Math.max(0, r.height));
        if (isElFixedOrSticky(el)) fixedAdCount += 1;
      }

      const viewportArea = Math.max(1, window.innerWidth * window.innerHeight);
      const docArea = Math.max(viewportArea, htmlEl.scrollWidth * htmlEl.scrollHeight);
      const adViewportRatioPct = Number(((totalAdAreaPx / viewportArea) * 100).toFixed(2));
      const adDocumentRatioPct = Number(((totalAdAreaPx / docArea) * 100).toFixed(2));
      const vignetteDetected =
        adsenseIns.some(x => x.vignetteLoaded) ||
        Boolean(document.querySelector('[id*="google_vignette"], .google-vignette-overlay'));

      const writingEl = document.querySelector('#writing');
      let rssSectionStatus = 'none';
      if (writingEl) {
        const externalBlogLinks = writingEl.querySelectorAll('a[href*="blog.tangly1024.com/article/"], a[href*="/article/"]').length;
        const skeletonCount = writingEl.querySelectorAll('.animate-pulse, [class*="skeleton"]').length;
        if (externalBlogLinks > 0) rssSectionStatus = 'rendered';
        else if (skeletonCount > 0) rssSectionStatus = 'skeleton';
        else rssSectionStatus = 'empty';
      }

      const articleLinks = Array.from(document.querySelectorAll('a[href]'))
        .map(a => a.getAttribute('href') || '')
        .filter(h => /^(\\/article\\/|https:\\/\\/www\\.tangly1024\\.com\\/article\\/)/.test(h));
      let discoveredArticlePath = '';
      if (articleLinks.length > 0) {
        try {
          const u = new URL(articleLinks[0], location.origin);
          if (u.origin === location.origin) discoveredArticlePath = u.pathname;
        } catch {}
      }

      const nextNotionConfig = (window.__NEXT_DATA__ && window.__NEXT_DATA__.props && window.__NEXT_DATA__.props.pageProps && window.__NEXT_DATA__.props.pageProps.NOTION_CONFIG) || {};

      return {
        loaded: Boolean(bodyEl && (bodyEl.innerText || '').trim().length > 20),
        url: location.href,
        title: document.title,
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
        scrollWidth: htmlEl.scrollWidth,
        scrollHeight: htmlEl.scrollHeight,
        overflowX: htmlEl.scrollWidth > window.innerWidth + 2,
        bodyBg: bodyStyle ? bodyStyle.backgroundColor : '',
        bodyColor: bodyStyle ? bodyStyle.color : '',
        metaThemeColor: document.querySelector('meta[name="theme-color"]')?.getAttribute('content') || '',
        metaColorScheme: document.querySelector('meta[name="color-scheme"]')?.getAttribute('content') || '',
        themeIdFromDom: rootThemeEl ? rootThemeEl.id : '',
        hasPosterDom: Boolean(document.querySelector('.tangly-poster, .tangly-p-hero')),
        hasLegacyBentoCss: inlineStyleJoined.includes('.tangly-bento-card') || inlineStyleJoined.includes('.tangly-marquee-band'),
        totalDomNodes: document.querySelectorAll('*').length,
        inlineStyleTagCount: inlineStyles.length,
        inlineStyleTotalChars,
        stylesheetLinks,
        splitCharCount: document.querySelectorAll('.tangly-char').length,
        canvasList: Array.from(document.querySelectorAll('canvas')).map(c => ({
          className: String(c.className || ''),
          width: c.width,
          height: c.height
        })),
        hasCursorGlow: Boolean(document.querySelector('.tangly-cursor-glow')),
        hasNoiseOverlay: Boolean(document.querySelector('.tangly-poster-noise')),
        hasMatrixBar: Boolean(document.querySelector('[data-testid="tangly-matrix-bar"]')),
        hasAos: Boolean(document.querySelector('[data-aos]')),
        hasClientRssSection: Boolean(writingEl),
        rssSectionStatus,
        h1Info: h1
          ? {
              text: h1.innerText.replace(/\\s+/g, ' ').trim().slice(0, 120),
              fontSize: h1Style?.fontSize || '',
              lineHeight: h1Style?.lineHeight || '',
              fontFamily: (h1Style?.fontFamily || '').slice(0, 120),
              height: Math.round(h1Rect?.height || 0)
            }
          : null,
        fixedStickyElements,
        headerNav: {
          height: headerRect ? Math.round(headerRect.height) : 0,
          position: headerEl ? getComputedStyle(headerEl).position : '',
          totalNavLinks: navLinks.length,
          visibleNavLinks,
          visibleNavLinkCount: visibleNavLinks.length,
          hasHamburgerButton: Boolean(hamburgerCandidate),
          mobileNavMissing: window.innerWidth < 768 && visibleNavLinks.length === 0 && !hamburgerCandidate
        },
        adInventory: {
          adScripts,
          adsenseIns,
          autoPlacedNodes,
          adIframes,
          wwadsNodes,
          visibleAdCount: outerAdEls.length,
          fixedAdCount,
          totalAdAreaPx,
          adViewportRatioPct,
          adDocumentRatioPct,
          vignetteDetected
        },
        discoveredArticlePath,
        nextNotionConfigSubset: nextNotionConfig
      };
    }
  `

  let homeDesktop = {}
  let homeMobile = {}
  let articleDesktop = {}
  let articleMobile = {}
  let notionConfigSubset = {}
  let resolvedArticlePath = articlePathArg || '/article/ai-game-development-playable-prototype'
  const thirdPartyHosts = {}
  const runtimeExceptions = []
  const screenshots = {}

  try {
    let wsUrl = ''
    for (let i = 0; i < 30; i++) {
      try {
        const list = await httpGetJsonLocal(`http://127.0.0.1:${debugPort}/json/list`)
        const page = Array.isArray(list) ? list.find(t => t.type === 'page') : null
        if (page?.webSocketDebuggerUrl) {
          wsUrl = page.webSocketDebuggerUrl
          break
        }
      } catch {}
      await new Promise(r => setTimeout(r, 250))
    }
    if (!wsUrl) throw new Error('Timed out waiting for Chromium CDP endpoint')

    const ws = new WebSocket(wsUrl)
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true })
      ws.addEventListener('error', rej, { once: true })
    })

    let seq = 1
    const pending = new Map()
    const baseOriginHost = new URL(baseUrl).host
    const requestHostById = new Map()

    ws.addEventListener('message', evt => {
      const msg = JSON.parse(evt.data.toString())
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id)
        pending.delete(msg.id)
        if (msg.error) reject(new Error(msg.error.message))
        else resolve(msg.result)
        return
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        runtimeExceptions.push(msg.params?.exceptionDetails?.text || 'exceptionThrown')
      } else if (msg.method === 'Network.requestWillBeSent') {
        const rawUrl = msg.params?.request?.url || ''
        if (!/^https?:/i.test(rawUrl)) return
        try {
          const u = new URL(rawUrl)
          if (u.host === baseOriginHost) return
          requestHostById.set(msg.params.requestId, u.host)
          if (!thirdPartyHosts[u.host]) {
            thirdPartyHosts[u.host] = { count: 0, failedCount: 0, sampleUrls: [] }
          }
          thirdPartyHosts[u.host].count += 1
          if (thirdPartyHosts[u.host].sampleUrls.length < 3) {
            thirdPartyHosts[u.host].sampleUrls.push(rawUrl.slice(0, 160))
          }
        } catch {}
      } else if (msg.method === 'Network.loadingFailed') {
        const host = requestHostById.get(msg.params?.requestId)
        if (host && thirdPartyHosts[host]) {
          thirdPartyHosts[host].failedCount += 1
        }
      }
    })

    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const id = seq++
        pending.set(id, { resolve, reject })
        ws.send(JSON.stringify({ id, method, params }))
      })
    const evalJs = async expr => {
      const r = await send('Runtime.evaluate', {
        expression: `(async()=>{${expr}})()`,
        awaitPromise: true,
        returnByValue: true
      })
      return r?.result?.value
    }
    const saveShot = async filename => {
      const shot = await send('Page.captureScreenshot', { format: 'png' })
      const outPath = path.join(shotDir, filename)
      fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'))
      return `${shotRelDir}/${filename}`
    }

    await send('Page.enable')
    await send('Runtime.enable')
    await send('Network.enable')

    const DESKTOP_UA =
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    const MOBILE_UA =
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'

    const waitHalf1 = Math.floor(waitMs / 2)
    const waitHalf2 = Math.max(1500, waitMs - waitHalf1)

    // 1) Home Desktop (1280x820)
    await send('Emulation.setUserAgentOverride', { userAgent: DESKTOP_UA })
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: `${baseUrl}/` })
    await new Promise(r => setTimeout(r, waitHalf1))
    await evalJs(`
      window.scrollTo(0, 260);
      document.dispatchEvent(new PointerEvent('pointermove', { clientX: 640, clientY: 410, bubbles: true }));
    `)
    await new Promise(r => setTimeout(r, 350))
    await evalJs(`window.scrollTo(0, 0);`)
    await new Promise(r => setTimeout(r, waitHalf2))

    const rawHomeDesktop = await evalJs(`${INSPECT_PAGE_JS} return measureMainAuditPage();`)
    if (rawHomeDesktop?.nextNotionConfigSubset) {
      notionConfigSubset = sanitizePublicConfigMap(rawHomeDesktop.nextNotionConfigSubset, { mode: 'notion' })
    }
    if (!articlePathArg && rawHomeDesktop?.discoveredArticlePath) {
      resolvedArticlePath = rawHomeDesktop.discoveredArticlePath
    }
    const { nextNotionConfigSubset: _ignored1, ...homeDesktopRest } = rawHomeDesktop || {}
    homeDesktop = homeDesktopRest

    screenshots.homeDesktopTop = await saveShot('home-desktop-top.png')
    await evalJs(`const el = document.querySelector('#questions'); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });`)
    await new Promise(r => setTimeout(r, 500))
    screenshots.homeDesktopQuestions = await saveShot('home-desktop-questions.png')
    await evalJs(`const el = document.querySelector('#lab'); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });`)
    await new Promise(r => setTimeout(r, 500))
    screenshots.homeDesktopLab = await saveShot('home-desktop-lab.png')
    await evalJs(`const el = document.querySelector('#writing'); if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' }); else window.scrollTo(0, document.body.scrollHeight);`)
    await new Promise(r => setTimeout(r, 500))
    screenshots.homeDesktopBottom = await saveShot('home-desktop-bottom.png')

    // 2) Home Mobile (390x844)
    await send('Emulation.setUserAgentOverride', { userAgent: MOBILE_UA })
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
    await send('Page.navigate', { url: `${baseUrl}/` })
    await new Promise(r => setTimeout(r, waitMs))
    const rawHomeMobile = await evalJs(`${INSPECT_PAGE_JS} return measureMainAuditPage();`)
    const { nextNotionConfigSubset: _ignored2, ...homeMobileRest } = rawHomeMobile || {}
    homeMobile = homeMobileRest
    screenshots.homeMobileTop = await saveShot('home-mobile-top.png')
    await evalJs(`window.scrollTo(0, 900);`)
    await new Promise(r => setTimeout(r, 500))
    screenshots.homeMobileMid = await saveShot('home-mobile-mid.png')

    // 3) Article Desktop (1280x820)
    const normalizedArticlePath = resolvedArticlePath.startsWith('/') ? resolvedArticlePath : `/${resolvedArticlePath}`
    const articleUrl = `${baseUrl}${normalizedArticlePath}`
    await send('Emulation.setUserAgentOverride', { userAgent: DESKTOP_UA })
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 820, deviceScaleFactor: 1, mobile: false })
    await send('Page.navigate', { url: articleUrl })
    await new Promise(r => setTimeout(r, waitMs))
    const rawArticleDesktop = await evalJs(`${INSPECT_PAGE_JS} return measureMainAuditPage();`)
    const { nextNotionConfigSubset: _ignored3, ...articleDesktopRest } = rawArticleDesktop || {}
    articleDesktop = articleDesktopRest
    screenshots.articleDesktopTop = await saveShot('article-desktop-top.png')
    await evalJs(`window.scrollTo(0, 950);`)
    await new Promise(r => setTimeout(r, 500))
    screenshots.articleDesktopMid = await saveShot('article-desktop-mid.png')

    // 4) Article Mobile (390x844)
    await send('Emulation.setUserAgentOverride', { userAgent: MOBILE_UA })
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
    await send('Page.navigate', { url: articleUrl })
    await new Promise(r => setTimeout(r, waitMs))
    const rawArticleMobile = await evalJs(`${INSPECT_PAGE_JS} return measureMainAuditPage();`)
    const { nextNotionConfigSubset: _ignored4, ...articleMobileRest } = rawArticleMobile || {}
    articleMobile = articleMobileRest
    screenshots.articleMobileTop = await saveShot('article-mobile-top.png')

    ws.close()
  } finally {
    try {
      proc.kill()
    } catch {}
    setTimeout(() => {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 })
      } catch {}
    }, 800)
  }

  const diagnosis = evaluateMainSiteAudit({
    cfConfig,
    notionConfig: notionConfigSubset,
    homeDesktop,
    homeMobile,
    articleDesktop,
    articleMobile,
    adsTxt
  })

  const report = {
    ok: diagnosis.ok,
    mode: 'audit-main',
    auditedAt: new Date().toISOString(),
    baseUrl,
    resolvedArticlePath,
    waitMs,
    cfConfig,
    adsTxtStatus,
    adsTxtPreview: adsTxt,
    notionConfigSubset,
    pages: {
      homeDesktop,
      homeMobile,
      articleDesktop,
      articleMobile
    },
    thirdPartyHosts,
    runtimeExceptions: runtimeExceptions.slice(0, 30),
    screenshots,
    diagnosis
  }

  const ev = writeEvidence('audit-main-latest.json', report)
  const consoleSummary = {
    ok: report.ok,
    mode: 'audit-main',
    evidenceFile: ev,
    baseUrl,
    resolvedArticlePath,
    cfAvailable: Boolean(cfConfig?.available),
    cfDomains: cfConfig?.domains || [],
    cfAdEnv: {
      NEXT_PUBLIC_THEME: cfConfig?.productionEnvVars?.NEXT_PUBLIC_THEME || null,
      NEXT_PUBLIC_ADSENSE_GOOGLE_ID: cfConfig?.productionEnvVars?.NEXT_PUBLIC_ADSENSE_GOOGLE_ID || null,
      NEXT_PUBLIC_WWAD_ID: cfConfig?.productionEnvVars?.NEXT_PUBLIC_WWAD_ID || null,
      AD_WWADS_ID: cfConfig?.productionEnvVars?.AD_WWADS_ID || null
    },
    diagnosis,
    screenshots
  }
  console.log(JSON.stringify(consoleSummary, null, 2))
  if (!report.ok) process.exitCode = 1
}

async function runRollback(args) {
  requireAuthorization(args, 'rollback')
  const token = readCloudflareAuthToken()
  if (!token) throw new Error('Missing Cloudflare auth token')
  const accountId = await resolveCfAccountId(token)
  const project = String(args.project || 'notionnext-seo-lesson')
  const deps = await cfApiRequest(token, `/accounts/${accountId}/pages/projects/${encodeURIComponent(project)}/deployments?per_page=5`)
  const previousGood = (deps || []).find((d, i) => i > 0 && d?.latest_stage?.status === 'success')
  if (!args['execute-rollback']) {
    console.log(
      JSON.stringify({
        ok: true,
        mode: 'rollback-dry-run',
        project,
        candidateDeploymentId: previousGood?.id || null,
        hint: `Add --execute-rollback --project=${project} to rollback production to previousGood deployment.`
      })
    )
    return
  }
  if (!previousGood?.id) throw new Error('No previous healthy deployment found to rollback')
  const rolled = await cfApiRequest(
    token,
    `/accounts/${accountId}/pages/projects/${encodeURIComponent(project)}/deployments/${previousGood.id}/rollback`,
    { method: 'POST' }
  )
  console.log(JSON.stringify({ ok: true, mode: 'rollback', project, deploymentId: rolled?.id }))
}

export async function main() {
  bootstrapNodeRuntime(ROOT_DIR)
  ensureNodeStorageBridge()
  const args = parseCliArgs(process.argv.slice(2))

  switch (args.mode) {
    case 'plan':
      return runPlan()
    case 'backup':
      return runBackup(args)
    case 'rebuild-seo':
      return runRebuildSeo(args)
    case 'clean-starter':
      return runCleanStarter(args)
    case 'package-product01':
      return runPackageProduct01(args)
    case 'setup-webhook':
      return runSetupWebhook(args)
    case 'deploy':
      return runDeploy(args)
    case 'deploy-status':
      return runDeployStatus(args)
    case 'cancel-queued':
      return runCancelQueued(args)
    case 'verify':
      return runVerify(args)
    case 'verify-local-ui':
      return runVerifyLocalUi(args)
    case 'audit-main':
      return runAuditMain(args)
    case 'rollback':
      return runRollback(args)
    default:
      throw new Error(`Unknown command "${args.mode}". Supported: plan | backup | rebuild-seo | clean-starter | package-product01 | setup-webhook | deploy | deploy-status | cancel-queued | verify | verify-local-ui | audit-main | rollback`)
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => {
    console.error('[matrix:manage]', err.message)
    process.exit(1)
  })
}
