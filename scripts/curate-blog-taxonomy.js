#!/usr/bin/env node
/**
 * Idempotent Notion taxonomy, menu & Config curation script.
 * Usage:
 *   node scripts/curate-blog-taxonomy.js --dry-run
 *   node scripts/curate-blog-taxonomy.js --apply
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

const CATEGORY_MAP = {
  '人工智能': 'AI 协作与工程',
  AI: 'AI 协作与工程',
  'AI 协作与工程': 'AI 协作与工程',

  '交易投资': '交易与风险认知',
  '金融交易': '交易与风险认知',
  '交易与风险认知': '交易与风险认知',

  '思维认知': '思维认知与随笔',
  '个人成长': '思维认知与随笔',
  '随笔': '思维认知与随笔',
  '分享杂文': '思维认知与随笔',
  '杂文': '思维认知与随笔',
  '认知提升': '思维认知与随笔',
  '思维认知与随笔': '思维认知与随笔',

  '创业赚钱': '一人公司与建站',
  '一人公司与建站': '一人公司与建站',

  '技术工具': '技术归档',
  '技术归档': '技术归档'
}

function resolveTargetCategory(post) {
  const oldCat = post.category || ''
  const isPre2025SoftwareTutorial =
    post.date &&
    post.date < '2025-01-01' &&
    /\b(docker|react|redux|webpack|nginx|mysql|vscode|git|linux|css|html)\b|安装教程|环境配置/i.test(
      `${post.title} ${(post.tags || []).join(' ')}`
    )

  if (isPre2025SoftwareTutorial) {
    return '技术归档'
  }
  return CATEGORY_MAP[oldCat] || oldCat
}

async function main() {
  const rootDir = process.cwd()
  loadEnvFile(path.join(rootDir, '.env.local'))
  loadEnvFile(path.join(rootDir, '.env.copilot.local'))
  loadEnvFile(path.join(rootDir, '.env'))

  const args = process.argv.slice(2)
  const apply = args.includes('--apply')
  const dryRun = !apply || args.includes('--dry-run')

  const token = process.env.NOTION_TOKEN
  const databaseId = process.env.NOTION_PAGE_ID
  if (!token || !databaseId) {
    console.error('Missing NOTION_TOKEN or NOTION_PAGE_ID')
    process.exit(1)
  }

  const notion = new Client({ auth: token })
  const rawPages = await queryAllPages(notion, databaseId)

  const pages = rawPages.map(p => ({
    id: p.id,
    title: getText(p.properties.title),
    slug: getText(p.properties.slug),
    type: getText(p.properties.type),
    status: getText(p.properties.status),
    category: getText(p.properties.category),
    tags: getText(p.properties.tags) || [],
    date: getText(p.properties.date)
  }))

  // 1. Posts category migration
  const posts = pages.filter(p => p.type === 'Post')
  const beforeCounts = {}
  const afterCounts = {}
  const postUpdates = []

  for (const post of posts) {
    const oldCat = post.category || '(empty)'
    beforeCounts[oldCat] = (beforeCounts[oldCat] || 0) + 1
    const newCat = resolveTargetCategory(post)
    afterCounts[newCat || '(empty)'] = (afterCounts[newCat || '(empty)'] || 0) + 1

    const nextTags = [...post.tags]
    if (post.category && newCat && post.category !== newCat && !nextTags.includes(post.category)) {
      nextTags.push(post.category)
    }

    const tagsChanged = JSON.stringify(nextTags) !== JSON.stringify(post.tags)
    if (newCat !== post.category || tagsChanged) {
      postUpdates.push({
        id: post.id,
        title: post.title,
        oldCat: post.category,
        newCat,
        nextTags
      })
    }
  }

  // 2. Start Here article dynamic lookup
  const startHerePost =
    posts.find(p => p.status === 'Published' && /start-here/i.test(p.slug)) ||
    posts.find(p => p.status === 'Published' && /从这里开始/.test(p.title))
  const startHereHref = startHerePost
    ? `/article/${startHerePost.slug.replace(/^\/+/, '')}`
    : '/article/start-here-tangly-ai-personal-ip-system'

  // Pin each top-level Menu row by Notion page ID so SubMenus stay attached to their parent
  const TARGET_MENUS_BY_ID = {
    '3a0f93b9-208b-810d-9605-dc191bced84e': { title: '从这里开始', slug: startHereHref },
    '100f93b9-208b-80a9-9eb6-ecff39ba292a': { title: 'AI 协作', slug: '/category/AI 协作与工程' },
    '10ef93b9-208b-80d1-9946-e84c06e55e08': { title: '交易研究', slug: '/category/交易与风险认知' },
    '6c07306b-0711-4cc2-8f09-16bdf2368212': { title: '思维随笔', slug: '/category/思维认知与随笔' },
    'fc660a65-14a3-42e1-912e-dee857585a33': { title: '一人公司', slug: '/category/一人公司与建站' },
    'b474ddc4-a9ff-4e3f-b27f-7a41488bca3e': { title: '全站归档', slug: '/archive' }
  }

  // Keep high-value topic aggregation SubMenus under 交易研究 (10ef93b9...)
  const KEEP_SUBMENUS_BY_ID = {
    '10ef93b9-208b-8037-b0aa-d776baba74cf': { title: '价格行为', slug: '/tag/价格行为' },
    '10ef93b9-208b-80ef-b016-c8b5412a8652': { title: '交易认知', slug: '/tag/交易理念' },
    '1e2f93b9-208b-80ab-823c-f0b4b83c4dfa': { title: '主力行为', slug: '/tag/订单流' }
  }

  const menuRows = pages.filter(p => p.type === 'Menu')
  const subMenuRows = pages.filter(p => p.type === 'SubMenu')
  const menuUpdates = []
  for (const row of menuRows) {
    const target = TARGET_MENUS_BY_ID[row.id]
    if (!target) continue
    if (row.title !== target.title || row.slug !== target.slug || row.status !== 'Published') {
      menuUpdates.push({ id: row.id, from: `${row.title} (${row.slug})`, to: target })
    }
  }
  const subMenuRestoreUpdates = []
  const subMenuUpdates = []
  for (const row of subMenuRows) {
    const keepTarget = KEEP_SUBMENUS_BY_ID[row.id]
    if (keepTarget) {
      if (row.title !== keepTarget.title || row.slug !== keepTarget.slug || row.status !== 'Published') {
        subMenuRestoreUpdates.push({ id: row.id, from: `${row.title} (${row.status})`, to: keepTarget })
      }
    } else if (row.status === 'Published') {
      subMenuUpdates.push({ id: row.id, title: row.title })
    }
  }

  // 3. Find CONFIG-TABLE child database
  const configPage = pages.find(p => p.type === 'Config' || p.title === 'CONFIG')
  let configTableId = null
  let configRows = []
  if (configPage) {
    const blocks = await notion.blocks.children.list({ block_id: configPage.id, page_size: 100 })
    const childDb = blocks.results.find(b => b.type === 'child_database' && /CONFIG/i.test(b.child_database?.title || ''))
    if (childDb) {
      configTableId = childDb.id
      const rawCfg = await queryAllPages(notion, configTableId)
      configRows = rawCfg.map(r => ({
        id: r.id,
        key: getText(r.properties['配置名']),
        val: getText(r.properties['配置值'])
      }))
    }
  }

  const desiredConfigs = {
    THEME: 'editorial',
    EDITORIAL_HOME_PILLARS: JSON.stringify([
      'AI 协作与工程',
      '交易与风险认知',
      '思维认知与随笔',
      '一人公司与建站'
    ]),
    EDITORIAL_HOME_HIDDEN_CATEGORIES: JSON.stringify(['技术归档', '技术工具']),
    EDITORIAL_HOME_HIDDEN_CATEGORY: '技术归档,技术工具',
    EDITORIAL_AGED_POST_MONTHS: '24',
    MAGZINE_HOME_PILLARS: JSON.stringify([
      'AI 协作与工程',
      '交易与风险认知',
      '思维认知与随笔',
      '一人公司与建站'
    ]),
    MAGZINE_HOME_HIDDEN_CATEGORIES: JSON.stringify(['技术归档', '技术工具']),
    MAGZINE_HOME_HIDDEN_CATEGORY: '技术归档,技术工具',
    MAGZINE_AGED_POST_MONTHS: '24',
    MAGZINE_FOOTER_LINKS: JSON.stringify([
      {
        name: '开始了解',
        menus: [
          { title: '从这里开始', href: startHereHref },
          { title: 'Tangly1024 主站', href: 'https://tangly1024.com/' },
          { title: '关于作者', href: 'https://blog.tangly1024.com/about' },
          { title: '咨询与定制', href: 'https://docs.tangly1024.com/article/my-service' }
        ]
      },
      {
        name: '核心专栏',
        menus: [
          { title: 'AI 协作与工程', href: '/category/AI 协作与工程' },
          { title: '交易与风险认知', href: '/category/交易与风险认知' },
          { title: '思维认知与随笔', href: '/category/思维认知与随笔' },
          { title: '一人公司与建站', href: '/category/一人公司与建站' },
          { title: '全站时间轴归档', href: '/archive' }
        ]
      },
      {
        name: '项目矩阵',
        menus: [
          { title: 'Starter', href: 'https://starter.tangly1024.com/' },
          { title: 'SEO 系统', href: 'https://seo.tangly1024.com/' },
          { title: 'NotionNext', href: 'https://notionnext.tangly1024.com/' },
          { title: 'Trader Risk Lab', href: 'https://trader.tangly1024.com/' },
          { title: 'Github', href: 'https://github.com/notionnext-org/NotionNext' }
        ]
      },
      {
        name: '友情链接',
        menus: [
          { title: 'MacAppHQ', href: 'https://www.macapphq.com/' },
          { title: '语法校园', href: 'https://www.yufaxiaoyuan.top/' },
          { title: '积极的长腿怪', href: 'https://jjdctg.com' },
          { title: '自动驾驶小白说', href: 'https://www.helloxiaobai.cn/about' },
          { title: 'AI-皇帝', href: 'https://www.ai-hd.com/' },
          { title: 'LUCEN-成长考研', href: 'https://www.lucenczz.top/' },
          { title: '更多友链', href: 'https://blog.tangly1024.com/links' }
        ]
      }
    ])
  }

  console.log(`Mode: ${dryRun ? 'DRY-RUN' : 'APPLY'}`)
  console.log('Before category counts:', JSON.stringify(beforeCounts, null, 2))
  console.log('After category counts:', JSON.stringify(afterCounts, null, 2))
  console.log(`Post updates needed: ${postUpdates.length} / ${posts.length}`)
  console.log(`Menu updates needed: ${menuUpdates.length}`, menuUpdates)
  console.log(`SubMenu rows to publish/update: ${subMenuRestoreUpdates.length}`, subMenuRestoreUpdates)
  console.log(`SubMenu rows to unpublish (Draft): ${subMenuUpdates.length}`)
  console.log(`CONFIG-TABLE ID: ${configTableId}, keys to upsert: ${Object.keys(desiredConfigs).join(', ')}`)

  if (dryRun) {
    console.log('Dry-run complete. Re-run with --apply to commit changes to Notion.')
    return
  }

  // Apply post updates
  let donePosts = 0
  for (const u of postUpdates) {
    await notion.pages.update({
      page_id: u.id,
      properties: {
        category: { select: { name: u.newCat } },
        tags: { multi_select: u.nextTags.map(name => ({ name })) }
      }
    })
    donePosts++
    if (donePosts % 25 === 0) {
      console.log(`Updated posts: ${donePosts}/${postUpdates.length}`)
    }
  }
  console.log(`Updated all ${donePosts} posts.`)

  // Apply menu updates
  for (const m of menuUpdates) {
    await notion.pages.update({
      page_id: m.id,
      properties: {
        title: { title: [{ text: { content: m.to.title } }] },
        slug: { rich_text: [{ text: { content: m.to.slug } }] },
        status: { select: { name: 'Published' } }
      }
    })
  }
  for (const sm of subMenuRestoreUpdates) {
    await notion.pages.update({
      page_id: sm.id,
      properties: {
        title: { title: [{ text: { content: sm.to.title } }] },
        slug: { rich_text: [{ text: { content: sm.to.slug } }] },
        status: { select: { name: 'Published' } }
      }
    })
  }
  for (const sm of subMenuUpdates) {
    await notion.pages.update({
      page_id: sm.id,
      properties: {
        status: { select: { name: 'Draft' } }
      }
    })
  }
  console.log(`Updated ${menuUpdates.length} Menu rows, published ${subMenuRestoreUpdates.length} whitelisted SubMenu rows, and set ${subMenuUpdates.length} SubMenu rows to Draft.`)

  // Apply CONFIG-TABLE updates
  if (configTableId) {
    for (const [key, value] of Object.entries(desiredConfigs)) {
      const existingRows = configRows.filter(r => r.key === key)
      if (existingRows.length > 0) {
        for (const r of existingRows) {
          await notion.pages.update({
            page_id: r.id,
            properties: {
              '配置值': { rich_text: [{ text: { content: value } }] }
            }
          })
        }
      } else {
        await notion.pages.create({
          parent: { database_id: configTableId },
          properties: {
            '配置名': { title: [{ text: { content: key } }] },
            '配置值': { rich_text: [{ text: { content: value } }] }
          }
        })
      }
    }
    console.log('Upserted all CONFIG-TABLE entries.')
  }
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
