/**
 * Stage 2 Notion 零代码运营表与私有 CRM 自动初始化、日报汇总与回滚脚本库
 */

import fs from 'node:fs'
import path from 'node:path'
import { DEFAULT_SERVICES_OFFER } from '../constants.js'
import {
  createDatabase,
  createPage,
  extractPlainText,
  notionRequest,
  queryDatabaseAll,
  retrieveDatabase,
  textToNotionRichText,
  updatePage
} from '../notionRest.js'
import { todayDateKey } from '../storage.js'

export const CRM_DB_TITLE = 'Tangly Copilot · 商业线索 CRM'
export const METRICS_DB_TITLE = 'Tangly Copilot · 运行账单与访客热词日报'
export const DEFAULT_CONFIG_PARENT_PAGE_ID = 'e87e7234-4241-41c6-afcc-82e7040da109'

const LEGACY_WIDGET_KEYS = new Set([
  'AI_CHAT_API',
  'DOCS_CHAT_API',
  'COZE_BOT_ID',
  'CHATBASE_ID',
  'DIFY_CHATBOT_ENABLED',
  'WEB_WHIZ_ENABLED'
])

export const REQUIRED_COPILOT_CONFIG_ROWS = [
  {
    name: 'COPILOT_ENABLE',
    value: 'true',
    note: 'Tangly Copilot 总开关（覆盖旧版 AI 挂件）'
  },
  {
    name: 'COPILOT_BRAND_NAME',
    value: 'Tangly Copilot',
    note: '数字主理人品牌名称'
  },
  {
    name: 'COPILOT_STATUS_TEXT',
    value: '数字主理人在线 · 已同步双站实战复盘与工具库',
    note: '在线状态标语'
  },
  {
    name: 'COPILOT_FREE_DAILY_TURNS',
    value: '8',
    note: '匿名访客每日免费深度对话轮数'
  },
  {
    name: 'COPILOT_UNLOCKED_DAILY_TURNS',
    value: '25',
    note: '留资/订阅解锁后每日轮数'
  },
  {
    name: 'COPILOT_DAILY_BUDGET_USD',
    value: '1.50',
    note: '单日公网 API 美元硬熔断上限'
  },
  {
    name: 'COPILOT_SERVICES_OFFER',
    value: JSON.stringify(DEFAULT_SERVICES_OFFER),
    note: '当前主推 3 项商业转化出口配置 JSON'
  }
]

function buildCrmDatabaseSchema(parentPageId) {
  return {
    parent: { type: 'page_id', page_id: parentPageId },
    icon: { type: 'emoji', emoji: '🎯' },
    title: [{ type: 'text', text: { content: CRM_DB_TITLE } }],
    is_inline: false,
    properties: {
      客户称呼: { title: {} },
      联系方式: { rich_text: {} },
      需求方向: {
        select: {
          options: [
            { name: 'AI工作流顾问', color: 'blue' },
            { name: '商业建站与IP系统', color: 'purple' },
            { name: '交易风控交流', color: 'orange' },
            { name: '其他合作', color: 'gray' }
          ]
        }
      },
      意向评级: {
        select: {
          options: [
            { name: '🔥高意向', color: 'red' },
            { name: '⚡中意向', color: 'yellow' },
            { name: '🌱订阅解锁', color: 'green' }
          ]
        }
      },
      'AI 提炼痛点与对话摘要': { rich_text: {} },
      '来源页面 URL': { url: {} },
      提交时间: { created_time: {} },
      跟进状态: {
        select: {
          options: [
            { name: '待对接', color: 'red' },
            { name: '已联系', color: 'blue' },
            { name: '已成交', color: 'green' }
          ]
        }
      }
    }
  }
}

function buildMetricsDatabaseSchema(parentPageId) {
  return {
    parent: { type: 'page_id', page_id: parentPageId },
    icon: { type: 'emoji', emoji: '📊' },
    title: [{ type: 'text', text: { content: METRICS_DB_TITLE } }],
    is_inline: false,
    properties: {
      日期: { title: {} },
      当日总对话数: { number: { format: 'number' } },
      缓存命中率: { rich_text: {} },
      'Hydrogen Token 消耗': { number: { format: 'number' } },
      'Neon Token 消耗': { number: { format: 'number' } },
      '当日估算花费 (USD)': { number: { format: 'dollar' } },
      新增线索数: { number: { format: 'number' } },
      '访客 Top 10 真实提问摘要': { rich_text: {} }
    }
  }
}

async function searchAllDatabases(token) {
  const res = await notionRequest(token, '/search', {
    method: 'POST',
    body: {
      filter: { value: 'database', property: 'object' },
      page_size: 100
    }
  })
  return Array.isArray(res.results) ? res.results : []
}

export async function ensureNotionCopilotSetup({
  notionToken,
  configTableId = '3e14e96f-811c-41fc-bb3a-724f4ad228a0',
  snapshotPath = path.resolve(process.cwd(), 'results', 'copilot', 'notion-config-snapshot.json'),
  dryRun = false
}) {
  if (!notionToken) {
    throw new Error('Missing NOTION_TOKEN for Notion initialization')
  }

  const configDb = await retrieveDatabase(notionToken, configTableId)
  const parentPageId =
    configDb?.parent?.page_id || DEFAULT_CONFIG_PARENT_PAGE_ID

  const existingRows = await queryDatabaseAll(notionToken, configTableId)
  const parsedRows = existingRows.map(r => ({
    id: r.id,
    enabled: Boolean(r.properties?.['启用']?.checkbox),
    name: extractPlainText(r.properties?.['配置名']?.title).trim(),
    value: extractPlainText(r.properties?.['配置值']?.rich_text),
    note: extractPlainText(r.properties?.['备注']?.rich_text)
  }))

  // Save rollback snapshot before modifying anything
  if (!dryRun) {
    fs.mkdirSync(path.dirname(snapshotPath), { recursive: true })
    if (!fs.existsSync(snapshotPath)) {
      fs.writeFileSync(
        snapshotPath,
        JSON.stringify(
          {
            capturedAt: new Date().toISOString(),
            configTableId,
            parentPageId,
            originalRows: parsedRows
          },
          null,
          2
        )
      )
    }
  }

  const configActions = []
  for (const spec of REQUIRED_COPILOT_CONFIG_ROWS) {
    const existing = parsedRows.find(r => r.name === spec.name)
    if (!existing) {
      configActions.push({ name: spec.name, action: 'create', value: spec.value })
      if (!dryRun) {
        await createPage(notionToken, {
          parent: { database_id: configTableId },
          properties: {
            配置名: { title: textToNotionRichText(spec.name) },
            配置值: { rich_text: textToNotionRichText(spec.value) },
            启用: { checkbox: true },
            备注: { rich_text: textToNotionRichText(spec.note) }
          }
        })
      }
    } else if (existing.value !== spec.value || existing.enabled !== true) {
      configActions.push({ name: spec.name, action: 'update', id: existing.id })
      if (!dryRun) {
        await updatePage(notionToken, existing.id, {
          properties: {
            配置值: { rich_text: textToNotionRichText(spec.value) },
            启用: { checkbox: true },
            备注: { rich_text: textToNotionRichText(spec.note) }
          }
        })
      }
    } else {
      configActions.push({ name: spec.name, action: 'skip_identical', id: existing.id })
    }
  }

  // Disable legacy AI chatbot config rows cleanly without deleting user history
  for (const row of parsedRows) {
    if (LEGACY_WIDGET_KEYS.has(row.name) && row.enabled) {
      configActions.push({ name: row.name, action: 'disable_legacy', id: row.id })
      if (!dryRun) {
        await updatePage(notionToken, row.id, {
          properties: { 启用: { checkbox: false } }
        })
      }
    }
  }

  // Idempotently ensure CRM & Metrics private databases exist
  const dbs = await searchAllDatabases(notionToken)
  let crmDb = dbs.find(
    d => !d.archived && extractPlainText(d.title).trim() === CRM_DB_TITLE
  )
  let metricsDb = dbs.find(
    d => !d.archived && extractPlainText(d.title).trim() === METRICS_DB_TITLE
  )

  let crmStatus = 'existing'
  let metricsStatus = 'existing'

  if (!crmDb) {
    crmStatus = dryRun ? 'would_create' : 'created'
    if (!dryRun) {
      crmDb = await createDatabase(notionToken, buildCrmDatabaseSchema(parentPageId))
    }
  }
  if (!metricsDb) {
    metricsStatus = dryRun ? 'would_create' : 'created'
    if (!dryRun) {
      metricsDb = await createDatabase(notionToken, buildMetricsDatabaseSchema(parentPageId))
    }
  }

  const themeRow = parsedRows.find(r => r.name === 'THEME' && r.enabled)
  const postPrefixRow = parsedRows.find(r => r.name === 'POST_URL_PREFIX' && r.enabled)

  return {
    ok: true,
    dryRun,
    parentPageId,
    activeTheme: themeRow?.value || 'editorial',
    postUrlPrefix: postPrefixRow?.value || 'article',
    configActions,
    crmDatabase: crmDb
      ? { id: crmDb.id, url: crmDb.url, status: crmStatus, title: CRM_DB_TITLE }
      : null,
    metricsDatabase: metricsDb
      ? {
          id: metricsDb.id,
          url: metricsDb.url,
          status: metricsStatus,
          title: METRICS_DB_TITLE
        }
      : null
  }
}

export async function upsertDailyMetricsToNotion({
  notionToken,
  metricsDbId,
  metrics
}) {
  if (!notionToken || !metricsDbId || !metrics) return null
  const dateKey = metrics.date || todayDateKey()
  const existing = await queryDatabaseAll(
    notionToken,
    metricsDbId,
    {
      filter: { property: '日期', title: { equals: dateKey } },
      page_size: 5
    },
    1
  )

  const hitRate =
    metrics.totalChats > 0
      ? `${Math.round((metrics.cacheHits / metrics.totalChats) * 100)}%`
      : '0%'
  const topQText = Object.entries(metrics.questionCounts || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([q, c], i) => `${i + 1}. (${c}次) ${q}`)
    .join('\n') || '（暂无公开提问记录）'

  const properties = {
    日期: { title: textToNotionRichText(dateKey) },
    当日总对话数: { number: Number(metrics.totalChats || 0) },
    缓存命中率: { rich_text: textToNotionRichText(hitRate) },
    'Hydrogen Token 消耗': { number: Number(metrics.hydrogenTokens || 0) },
    'Neon Token 消耗': { number: Number(metrics.neonTokens || 0) },
    '当日估算花费 (USD)': { number: Number(metrics.spendUsd || 0) },
    新增线索数: { number: Number(metrics.newLeads || 0) },
    '访客 Top 10 真实提问摘要': { rich_text: textToNotionRichText(topQText) }
  }

  if (existing.length > 0) {
    return updatePage(notionToken, existing[0].id, { properties })
  }
  return createPage(notionToken, {
    parent: { database_id: metricsDbId },
    properties
  })
}

export async function rollbackNotionCopilotSetup({
  notionToken,
  configTableId = '3e14e96f-811c-41fc-bb3a-724f4ad228a0',
  snapshotPath = path.resolve(process.cwd(), 'results', 'copilot', 'notion-config-snapshot.json')
}) {
  if (!fs.existsSync(snapshotPath)) {
    throw new Error(`Rollback snapshot not found: ${snapshotPath}`)
  }
  const snap = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'))
  const originalByName = new Map((snap.originalRows || []).map(r => [r.name, r]))
  const currentRows = await queryDatabaseAll(notionToken, configTableId)
  const actions = []

  for (const row of currentRows) {
    const name = extractPlainText(row.properties?.['配置名']?.title).trim()
    const orig = originalByName.get(name)
    if (name.startsWith('COPILOT_') && !orig) {
      await updatePage(notionToken, row.id, {
        properties: { 启用: { checkbox: false } }
      })
      actions.push({ name, action: 'disabled_created_copilot_row' })
    } else if (orig && (LEGACY_WIDGET_KEYS.has(name) || name.startsWith('COPILOT_'))) {
      await updatePage(notionToken, row.id, {
        properties: {
          启用: { checkbox: Boolean(orig.enabled) },
          配置值: { rich_text: textToNotionRichText(orig.value || '') }
        }
      })
      actions.push({ name, action: 'restored_original' })
    }
  }
  return { ok: true, actions }
}
