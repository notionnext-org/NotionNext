#!/usr/bin/env node
/**
 * Rollback Notion database pages from .backup/notion-taxonomy-snapshot-*.json
 * Usage: node scripts/rollback-notion-taxonomy.js [--snapshot <path>] [--dry-run]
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

function findLatestSnapshot(rootDir) {
  const dir = path.join(rootDir, '.backup')
  if (!fs.existsSync(dir)) return null
  const files = fs
    .readdirSync(dir)
    .filter(f => f.startsWith('notion-taxonomy-snapshot-') && f.endsWith('.json'))
    .sort()
  if (!files.length) return null
  return path.join(dir, files[files.length - 1])
}

async function main() {
  const rootDir = process.cwd()
  loadEnvFile(path.join(rootDir, '.env.local'))
  loadEnvFile(path.join(rootDir, '.env.copilot.local'))
  loadEnvFile(path.join(rootDir, '.env'))

  const args = process.argv.slice(2)
  const dryRun = args.includes('--dry-run')
  const snapIdx = args.indexOf('--snapshot')
  const snapshotPath =
    snapIdx !== -1 && args[snapIdx + 1]
      ? path.resolve(rootDir, args[snapIdx + 1])
      : findLatestSnapshot(rootDir)

  if (!snapshotPath || !fs.existsSync(snapshotPath)) {
    console.error('Snapshot file not found:', snapshotPath)
    process.exit(1)
  }

  const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8'))
  const token = process.env.NOTION_TOKEN
  if (!token) {
    console.error('Missing NOTION_TOKEN')
    process.exit(1)
  }
  const notion = new Client({ auth: token })

  console.log(`Loaded snapshot: ${snapshotPath} (${snapshot.pages.length} pages), dryRun=${dryRun}`)
  let restored = 0
  for (const page of snapshot.pages) {
    if (dryRun) {
      restored++
      continue
    }
    const properties = {
      category: page.category ? { select: { name: page.category } } : { select: null },
      tags: { multi_select: (page.tags || []).map(name => ({ name })) },
      type: page.type ? { select: { name: page.type } } : { select: null },
      status: page.status ? { select: { name: page.status } } : { select: null },
      title: { title: [{ text: { content: page.title || '' } }] },
      slug: { rich_text: page.slug ? [{ text: { content: page.slug } }] : [] }
    }
    await notion.pages.update({ page_id: page.id, properties })
    restored++
    if (restored % 20 === 0) {
      console.log(`Restored ${restored}/${snapshot.pages.length}...`)
    }
  }
  console.log(`Done. ${dryRun ? 'Would restore' : 'Restored'} ${restored} pages.`)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
