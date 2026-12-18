#!/usr/bin/env node
/**
 * Backup all Notion database pages (id, title, slug, type, status, category, tags, date, summary, icon)
 * plus any child Config database rows to .backup/notion-taxonomy-snapshot-<timestamp>.json
 */
const fs = require('fs')
const path = require('path')
const { Client } = require('@notionhq/client')

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)
  for (const line of lines) {
    if (!line || line.trim().startsWith('#')) continue
    const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/)
    if (!match) continue
    const key = match[1]
    let val = match[2].trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

function getText(prop) {
  if (!prop) return ''
  if (prop.type === 'title') return (prop.title || []).map(t => t.plain_text || '').join('')
  if (prop.type === 'rich_text') return (prop.rich_text || []).map(t => t.plain_text || '').join('')
  if (prop.type === 'select') return prop.select?.name || ''
  if (prop.type === 'status') return prop.status?.name || ''
  if (prop.type === 'multi_select') return (prop.multi_select || []).map(t => t.name)
  if (prop.type === 'date') return prop.date?.start || ''
  return ''
}

async function queryAllPages(notion, databaseId) {
  const results = []
  let cursor
  do {
    const res = await notion.databases.query({
      database_id: databaseId,
      start_cursor: cursor,
      page_size: 100
    })
    results.push(...res.results)
    cursor = res.has_more ? res.next_cursor : undefined
  } while (cursor)
  return results
}

async function findChildConfigDatabases(notion, configPageIds) {
  const childDbs = []
  for (const pageId of configPageIds) {
    let cursor
    const blocks = []
    do {
      const res = await notion.blocks.children.list({
        block_id: pageId,
        start_cursor: cursor,
        page_size: 100
      })
      blocks.push(...res.results)
      cursor = res.has_more ? res.next_cursor : undefined
    } while (cursor)

    for (const blk of blocks) {
      if (blk.type === 'child_database') {
        const dbMeta = await notion.databases.retrieve({ database_id: blk.id })
        const rows = await queryAllPages(notion, blk.id)
        childDbs.push({
          parentPageId: pageId,
          databaseId: blk.id,
          title: blk.child_database?.title || '',
          properties: Object.fromEntries(
            Object.entries(dbMeta.properties || {}).map(([k, v]) => [k, v.type])
          ),
          rows: rows.map(r => ({
            id: r.id,
            properties: Object.fromEntries(
              Object.entries(r.properties || {}).map(([k, v]) => [k, getText(v)])
            )
          }))
        })
      }
    }
  }
  return childDbs
}

async function main() {
  const rootDir = process.cwd()
  loadEnvFile(path.join(rootDir, '.env.local'))
  loadEnvFile(path.join(rootDir, '.env.copilot.local'))
  loadEnvFile(path.join(rootDir, '.env'))

  const token = process.env.NOTION_TOKEN
  const databaseId = process.env.NOTION_PAGE_ID
  if (!token || !databaseId) {
    console.error('Missing NOTION_TOKEN or NOTION_PAGE_ID in env')
    process.exit(1)
  }

  const notion = new Client({ auth: token })
  const dbMeta = await notion.databases.retrieve({ database_id: databaseId })
  const rawPages = await queryAllPages(notion, databaseId)

  const pages = rawPages.map(p => ({
    id: p.id,
    created_time: p.created_time,
    last_edited_time: p.last_edited_time,
    title: getText(p.properties.title),
    slug: getText(p.properties.slug),
    type: getText(p.properties.type),
    status: getText(p.properties.status),
    category: getText(p.properties.category),
    tags: getText(p.properties.tags) || [],
    date: getText(p.properties.date),
    summary: getText(p.properties.summary),
    icon: getText(p.properties.icon)
  }))

  const configPages = pages.filter(p => p.type === 'CONFIG' || p.type === 'Config' || p.title === 'CONFIG')
  const childConfigDatabases = await findChildConfigDatabases(
    notion,
    configPages.map(p => p.id)
  )

  const now = new Date()
  const ts = now.toISOString().replace(/[:.]/g, '-')
  const backupDir = path.join(rootDir, '.backup')
  fs.mkdirSync(backupDir, { recursive: true })
  const outPath = path.join(backupDir, `notion-taxonomy-snapshot-${ts}.json`)

  const snapshot = {
    createdAt: now.toISOString(),
    databaseId,
    databaseTitle: (dbMeta.title || []).map(t => t.plain_text || '').join(''),
    totalCount: pages.length,
    typeCounts: pages.reduce((acc, p) => {
      acc[p.type || '(empty)'] = (acc[p.type || '(empty)'] || 0) + 1
      return acc
    }, {}),
    categoryCounts: pages
      .filter(p => p.type === 'Post')
      .reduce((acc, p) => {
        acc[p.category || '(empty)'] = (acc[p.category || '(empty)'] || 0) + 1
        return acc
      }, {}),
    pages,
    childConfigDatabases
  }

  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf8')
  console.log(`Snapshot saved: ${outPath}`)
  console.log(`Total pages: ${snapshot.totalCount}`)
  console.log('Type counts:', JSON.stringify(snapshot.typeCounts))
  console.log('Post category counts:', JSON.stringify(snapshot.categoryCounts, null, 2))
  console.log('Child config DBs:', childConfigDatabases.length)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
