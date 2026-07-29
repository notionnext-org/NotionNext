#!/usr/bin/env node

const fs = require('fs')
const path = require('path')

const NOTION_VERSION = '2022-06-28'
const ROOT = process.cwd()
const DEFAULT_SOURCE = path.join(ROOT, 'content/notion-sync/personal-profile.md')

function parseArgs(argv) {
  const args = {
    source: DEFAULT_SOURCE,
    dir: null,
    dryRun: false,
    check: false,
    replace: true
  }

  for (let i = 2; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--dry-run') args.dryRun = true
    else if (arg === '--check') args.check = true
    else if (arg === '--append') args.replace = false
    else if (arg === '--source') args.source = path.resolve(argv[++i])
    else if (arg.startsWith('--source=')) args.source = path.resolve(arg.slice(9))
    else if (arg === '--dir') args.dir = path.resolve(argv[++i])
    else if (arg.startsWith('--dir=')) args.dir = path.resolve(arg.slice(6))
    else if (arg === '--help' || arg === '-h') {
      printHelp()
      process.exit(0)
    }
  }

  return args
}

function printHelp() {
  console.log(`Usage:
  node scripts/notion-sync.js --check
  node scripts/notion-sync.js --source content/notion-sync/personal-profile.md --dry-run
  node scripts/notion-sync.js --source content/notion-sync/personal-profile.md
  node scripts/notion-sync.js --dir content/notion-sync/articles --dry-run
  node scripts/notion-sync.js --dir content/notion-sync/articles

Environment:
  NOTION_ACCESS_TOKEN  Official Notion integration token for writes.
  NOTION_DATABASE_ID   Optional official database id. If omitted, the script
                       tries NOTION_PAGE_ID, then discovers the collection id
                       with NOTION_TOKEN_V2.
  NOTION_PAGE_ID       Existing NotionNext page id.
  NOTION_TOKEN_V2      Optional private token used only to discover collection id.
`)
}

function loadEnv(filePath = path.join(ROOT, '.env.local')) {
  if (!fs.existsSync(filePath)) return

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue

    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = value
  }
}

function redact(value) {
  if (!value) return ''
  return '[set]'
}

async function notionRequest(method, apiPath, body) {
  const token = process.env.NOTION_ACCESS_TOKEN
  if (!token) {
    throw new Error('Missing NOTION_ACCESS_TOKEN.')
  }

  const res = await fetch(`https://api.notion.com/v1${apiPath}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Notion-Version': NOTION_VERSION,
      'Content-Type': 'application/json'
    },
    body: body ? JSON.stringify(body) : undefined
  })

  const text = await res.text()
  let data
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    data = { raw: text }
  }

  if (!res.ok) {
    const error = new Error(data.message || `Notion API ${method} ${apiPath} failed`)
    error.status = res.status
    error.code = data.code
    error.body = data
    throw error
  }

  return data
}

async function tryGetDatabase(id) {
  try {
    return await notionRequest('GET', `/databases/${id}`)
  } catch (error) {
    return { error }
  }
}

function normalizeId(id) {
  return String(id || '').replace(/-/g, '')
}

function unwrapNotionValue(value) {
  return value?.value?.value || value?.value || value
}

async function discoverCollectionIdFromPrivateApi() {
  if (!process.env.NOTION_TOKEN_V2 || !process.env.NOTION_PAGE_ID) return null

  try {
    const { NotionAPI } = require('notion-client')
    const notion = new NotionAPI({
      authToken: process.env.NOTION_TOKEN_V2,
      apiBaseUrl: process.env.API_BASE_URL || 'https://www.notion.so/api/v3'
    })
    const recordMap = await notion.getPage(process.env.NOTION_PAGE_ID)
    const blocks = Object.fromEntries(
      Object.entries(recordMap.block || {}).map(([key, value]) => [
        key,
        unwrapNotionValue(value)
      ])
    )
    const rootKey = Object.keys(blocks).find(
      id => normalizeId(id) === normalizeId(process.env.NOTION_PAGE_ID)
    )
    const root = blocks[rootKey]
    return root?.collection_id || Object.keys(recordMap.collection || {})[0] || null
  } catch (error) {
    console.warn('[notion-sync] Failed to discover collection id with token_v2:', error.message)
    return null
  }
}

async function resolveDatabase() {
  const candidates = [
    process.env.NOTION_DATABASE_ID,
    process.env.NOTION_PAGE_ID,
    await discoverCollectionIdFromPrivateApi()
  ].filter(Boolean)

  const checked = []
  for (const id of [...new Set(candidates)]) {
    const db = await tryGetDatabase(id)
    if (!db.error) return { databaseId: id, database: db, checked }
    checked.push({
      id,
      status: db.error.status,
      code: db.error.code,
      message: db.error.message
    })
  }

  return { databaseId: null, database: null, checked }
}

function parseFrontmatter(input) {
  if (!input.startsWith('---\n')) return { meta: {}, body: input }

  const end = input.indexOf('\n---', 4)
  if (end === -1) return { meta: {}, body: input }

  const raw = input.slice(4, end).trim()
  const body = input.slice(input.indexOf('\n', end + 4) + 1)
  const meta = {}

  for (const line of raw.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/)
    if (!match) continue

    const key = match[1]
    let value = match[2].trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    meta[key] = value
  }

  return { meta, body }
}

function listMarkdownFiles(dir) {
  const files = []
  const entries = fs.readdirSync(dir, { withFileTypes: true })

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      files.push(...listMarkdownFiles(fullPath))
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.md') &&
      !entry.name.startsWith('_')
    ) {
      files.push(fullPath)
    }
  }

  return files.sort()
}

function getSources(args) {
  if (args.dir) {
    if (!fs.existsSync(args.dir)) {
      throw new Error(`Source directory not found: ${args.dir}`)
    }
    return listMarkdownFiles(args.dir)
  }

  if (!fs.existsSync(args.source)) {
    throw new Error(`Source file not found: ${args.source}`)
  }
  return [args.source]
}

function previewSource(source) {
  const raw = fs.readFileSync(source, 'utf8')
  const { meta, body } = parseFrontmatter(raw)
  return {
    source,
    title: meta.title,
    slug: meta.slug,
    blockCount: markdownToBlocks(body).length
  }
}

function richText(text) {
  const value = String(text || '')
  if (!value) return []

  const chunks = []
  for (let i = 0; i < value.length; i += 1900) {
    chunks.push({
      type: 'text',
      text: { content: value.slice(i, i + 1900) }
    })
  }
  return chunks
}

function makeBlock(type, text, extra = {}) {
  return {
    object: 'block',
    type,
    [type]: {
      rich_text: richText(text),
      ...extra
    }
  }
}

function normalizeCodeLanguage(language) {
  const value = String(language || '').trim().toLowerCase()
  if (!value || value === 'txt' || value === 'text' || value === 'plain') {
    return 'plain text'
  }
  return language
}

function flushParagraph(blocks, paragraphLines) {
  if (!paragraphLines.length) return
  blocks.push(makeBlock('paragraph', paragraphLines.join('\n')))
  paragraphLines.length = 0
}

function markdownToBlocks(markdown) {
  const blocks = []
  const paragraph = []
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let codeFence = null
  let codeLines = []

  for (const rawLine of lines) {
    const line = rawLine.replace(/\s+$/, '')

    if (line.startsWith('```')) {
      if (codeFence) {
        blocks.push(
          makeBlock('code', codeLines.join('\n'), {
            language: normalizeCodeLanguage(codeFence)
          })
        )
        codeFence = null
        codeLines = []
      } else {
        flushParagraph(blocks, paragraph)
        codeFence = line.slice(3).trim() || 'plain text'
      }
      continue
    }

    if (codeFence) {
      codeLines.push(rawLine)
      continue
    }

    if (!line.trim()) {
      flushParagraph(blocks, paragraph)
      continue
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/)
    if (heading) {
      flushParagraph(blocks, paragraph)
      const level = heading[1].length
      blocks.push(makeBlock(`heading_${level}`, heading[2].trim()))
      continue
    }

    const bullet = line.match(/^\s*[-*]\s+(.+)$/)
    if (bullet) {
      flushParagraph(blocks, paragraph)
      blocks.push(makeBlock('bulleted_list_item', bullet[1].trim()))
      continue
    }

    const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/)
    if (numbered) {
      flushParagraph(blocks, paragraph)
      blocks.push(makeBlock('numbered_list_item', numbered[1].trim()))
      continue
    }

    const quote = line.match(/^>\s+(.+)$/)
    if (quote) {
      flushParagraph(blocks, paragraph)
      blocks.push(makeBlock('quote', quote[1].trim()))
      continue
    }

    if (/^[-*_]{3,}$/.test(line.trim())) {
      flushParagraph(blocks, paragraph)
      blocks.push({ object: 'block', type: 'divider', divider: {} })
      continue
    }

    paragraph.push(line)
  }

  if (codeFence) {
    blocks.push(
      makeBlock('code', codeLines.join('\n'), {
        language: normalizeCodeLanguage(codeFence)
      })
    )
  }
  flushParagraph(blocks, paragraph)
  return blocks
}

function splitList(value) {
  if (!value) return []
  return String(value)
    .split(/[,，]/)
    .map(item => item.trim())
    .filter(Boolean)
}

function buildProperties(database, meta) {
  const properties = {}
  const schema = database.properties || {}

  for (const [name, property] of Object.entries(schema)) {
    const type = property.type
    const lower = name.toLowerCase()
    const value = meta[name] ?? meta[lower]
    if (value === undefined || value === '') continue

    if (type === 'title') {
      properties[name] = { title: richText(value) }
    } else if (type === 'rich_text') {
      properties[name] = { rich_text: richText(value) }
    } else if (type === 'select') {
      properties[name] = { select: { name: value } }
    } else if (type === 'multi_select') {
      properties[name] = {
        multi_select: splitList(value).map(item => ({ name: item }))
      }
    } else if (type === 'date') {
      properties[name] = { date: { start: value } }
    } else if (type === 'url') {
      properties[name] = { url: value }
    }
  }

  return properties
}

function getPropertyByName(database, name) {
  const target = String(name).toLowerCase()
  return Object.entries(database.properties || {}).find(
    ([propertyName]) => propertyName.toLowerCase() === target
  )
}

async function findExistingPage(database, meta) {
  const slugEntry = getPropertyByName(database, 'slug')
  if (slugEntry && meta.slug) {
    const [propertyName, property] = slugEntry
    const condition =
      property.type === 'rich_text'
        ? { rich_text: { equals: meta.slug } }
        : property.type === 'title'
          ? { title: { equals: meta.slug } }
          : null

    if (condition) {
      const result = await notionRequest('POST', `/databases/${database.id}/query`, {
        page_size: 1,
        filter: { property: propertyName, ...condition }
      })
      if (result.results?.[0]) return result.results[0]
    }
  }

  const titleEntry = Object.entries(database.properties || {}).find(
    ([, property]) => property.type === 'title'
  )
  if (titleEntry && meta.title) {
    const [propertyName] = titleEntry
    const result = await notionRequest('POST', `/databases/${database.id}/query`, {
      page_size: 1,
      filter: { property: propertyName, title: { equals: meta.title } }
    })
    if (result.results?.[0]) return result.results[0]
  }

  return null
}

async function listChildren(blockId) {
  const children = []
  let cursor

  do {
    const query = cursor
      ? `?start_cursor=${encodeURIComponent(cursor)}&page_size=100`
      : '?page_size=100'
    const result = await notionRequest('GET', `/blocks/${blockId}/children${query}`)
    children.push(...(result.results || []))
    cursor = result.has_more ? result.next_cursor : null
  } while (cursor)

  return children
}

async function archiveChildren(blockId) {
  const children = await listChildren(blockId)
  for (const child of children) {
    await notionRequest('PATCH', `/blocks/${child.id}`, { archived: true })
  }
  return children.length
}

async function appendChildren(blockId, blocks) {
  let appended = 0
  for (let i = 0; i < blocks.length; i += 100) {
    const children = blocks.slice(i, i + 100)
    await notionRequest('PATCH', `/blocks/${blockId}/children`, { children })
    appended += children.length
  }
  return appended
}

async function syncPage({ database, source, dryRun, replace }) {
  const raw = fs.readFileSync(source, 'utf8')
  const { meta, body } = parseFrontmatter(raw)
  const blocks = markdownToBlocks(body)
  const properties = buildProperties(database, meta)
  const existing = await findExistingPage(database, meta)

  const summary = {
    source,
    title: meta.title,
    slug: meta.slug,
    blockCount: blocks.length,
    propertyNames: Object.keys(properties),
    mode: existing ? (replace ? 'update-and-replace' : 'update-and-append') : 'create',
    existingPageId: existing?.id || null,
    dryRun
  }

  if (dryRun) return summary

  if (existing) {
    await notionRequest('PATCH', `/pages/${existing.id}`, { properties })
    const archived = replace ? await archiveChildren(existing.id) : 0
    const appended = await appendChildren(existing.id, blocks)
    return { ...summary, archived, appended, pageId: existing.id, url: existing.url }
  }

  const firstBatch = blocks.slice(0, 100)
  const page = await notionRequest('POST', '/pages', {
    parent: { database_id: database.id },
    properties,
    children: firstBatch
  })
  const appended = blocks.length > firstBatch.length
    ? await appendChildren(page.id, blocks.slice(100))
    : 0

  return {
    ...summary,
    appended: firstBatch.length + appended,
    pageId: page.id,
    url: page.url
  }
}

async function main() {
  const args = parseArgs(process.argv)
  loadEnv()

  console.log('[notion-sync] env', {
    NOTION_ACCESS_TOKEN: redact(process.env.NOTION_ACCESS_TOKEN),
    NOTION_DATABASE_ID: process.env.NOTION_DATABASE_ID || '',
    NOTION_PAGE_ID: process.env.NOTION_PAGE_ID || '',
    NOTION_TOKEN_V2: redact(process.env.NOTION_TOKEN_V2)
  })

  const sources = args.check ? [] : getSources(args)

  const { databaseId, database, checked } = await resolveDatabase()

  if (!database) {
    let localPreview = null
    if (args.dryRun && !args.check) {
      localPreview = sources.map(previewSource)
    }

    const payload = {
      ok: false,
      reason: 'Official Notion API cannot access the database.',
      localPreview,
      checked,
      nextStep:
        'Share the Notion database/page with the integration named in the API error, then rerun this command.'
    }
    console.log(JSON.stringify(payload, null, 2))
    if (args.dryRun) return
    process.exit(1)
  }

  if (args.check) {
    console.log(JSON.stringify({
      ok: true,
      databaseId,
      title: database.title?.map(item => item.plain_text).join('') || '',
      properties: Object.entries(database.properties || {}).map(([name, property]) => ({
        name,
        type: property.type
      }))
    }, null, 2))
    return
  }

  const results = []
  for (const source of sources) {
    results.push(await syncPage({
      database,
      source,
      dryRun: args.dryRun,
      replace: args.replace
    }))
  }

  console.log(JSON.stringify({ ok: true, count: results.length, results }, null, 2))
}

main().catch(error => {
  console.error('[notion-sync] failed:', error.message)
  if (error.status || error.code) {
    console.error(JSON.stringify({
      status: error.status,
      code: error.code,
      message: error.body?.message || error.message
    }, null, 2))
  }
  process.exit(1)
})
