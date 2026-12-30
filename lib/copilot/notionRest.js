/**
 * 纯 Web Standard fetch 的 Notion Official API (2022-06-28) 客户端
 * 同时运行于 Cloudflare Pages Functions 与 Node.js。
 */

const NOTION_API_BASE = 'https://api.notion.com/v1'
const NOTION_VERSION = '2022-06-28'

export function extractPlainText(richTextArr) {
  if (!Array.isArray(richTextArr)) return ''
  return richTextArr.map(item => item?.plain_text || item?.text?.content || '').join('')
}

export async function notionRequest(token, path, options = {}) {
  if (!token) {
    throw new Error('Missing NOTION_TOKEN')
  }
  const url = path.startsWith('http') ? path : `${NOTION_API_BASE}${path}`
  const method = options.method || 'GET'
  const headers = {
    Authorization: `Bearer ${token}`,
    'Notion-Version': NOTION_VERSION,
    'Content-Type': 'application/json',
    ...(options.headers || {})
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 25_000)
    let res
    try {
      res = await fetch(url, {
        method,
        headers,
        signal: controller.signal,
        body: options.body ? JSON.stringify(options.body) : undefined
      })
    } catch (fetchErr) {
      clearTimeout(timer)
      if (attempt < 2) {
        await new Promise(r => setTimeout(r, 800 * (attempt + 1)))
        continue
      }
      throw fetchErr
    }
    clearTimeout(timer)

    if (res.status === 429 && attempt < 2) {
      const retryAfter = Math.min(2500, Math.max(400, Number(res.headers.get('retry-after') || 1) * 1000))
      await new Promise(r => setTimeout(r, retryAfter))
      continue
    }

    const text = await res.text()
    let data = null
    try {
      data = text ? JSON.parse(text) : {}
    } catch {
      data = { raw: text }
    }

    if (!res.ok) {
      const err = new Error(`Notion API ${res.status}: ${data?.message || text.slice(0, 200)}`)
      err.status = res.status
      err.data = data
      throw err
    }
    return data
  }
}

export async function retrieveDatabase(token, databaseId) {
  return notionRequest(token, `/databases/${databaseId}`)
}

export async function retrievePage(token, pageId) {
  return notionRequest(token, `/pages/${pageId}`)
}

export async function queryDatabaseAll(token, databaseId, body = {}, maxPages = 10) {
  const results = []
  let startCursor = body.start_cursor || undefined
  let page = 0

  while (page < maxPages) {
    page += 1
    const payload = {
      page_size: body.page_size || 100,
      ...(body.filter ? { filter: body.filter } : {}),
      ...(body.sorts ? { sorts: body.sorts } : {}),
      ...(startCursor ? { start_cursor: startCursor } : {})
    }
    const res = await notionRequest(token, `/databases/${databaseId}/query`, {
      method: 'POST',
      body: payload
    })
    if (Array.isArray(res.results)) {
      results.push(...res.results)
    }
    if (!res.has_more || !res.next_cursor) break
    startCursor = res.next_cursor
  }
  return results
}

export async function createDatabase(token, payload) {
  return notionRequest(token, '/databases', {
    method: 'POST',
    body: payload
  })
}

export async function createPage(token, payload) {
  return notionRequest(token, '/pages', {
    method: 'POST',
    body: payload
  })
}

export async function updatePage(token, pageId, payload) {
  return notionRequest(token, `/pages/${pageId}`, {
    method: 'PATCH',
    body: payload
  })
}

export async function appendBlockChildren(token, blockId, children = []) {
  return notionRequest(token, `/blocks/${blockId}/children`, {
    method: 'PATCH',
    body: { children }
  })
}

const NESTED_CONTAINER_TYPES = new Set([
  'column_list',
  'column',
  'toggle',
  'synced_block'
])

export async function listBlockChildren(token, blockId, maxDepth = 2) {
  const blocks = []
  let cursor = undefined
  let pageCount = 0
  do {
    pageCount += 1
    const qs = cursor ? `?page_size=100&start_cursor=${encodeURIComponent(cursor)}` : '?page_size=100'
    const res = await notionRequest(token, `/blocks/${blockId}/children${qs}`)
    const items = Array.isArray(res.results) ? res.results : []
    for (const block of items) {
      blocks.push(block)
      if (block.has_children && maxDepth > 1 && NESTED_CONTAINER_TYPES.has(block.type)) {
        try {
          const children = await listBlockChildren(token, block.id, maxDepth - 1)
          blocks.push(...children)
        } catch {
          // ignore inaccessible nested blocks
        }
      }
    }
    cursor = res.has_more ? res.next_cursor : null
  } while (cursor && pageCount < 3)
  return blocks
}

export function blockToMarkdownLine(block) {
  if (!block || !block.type) return ''
  const t = block.type
  const content = block[t]
  if (!content) return ''

  switch (t) {
    case 'heading_1':
      return `# ${extractPlainText(content.rich_text)}`
    case 'heading_2':
      return `## ${extractPlainText(content.rich_text)}`
    case 'heading_3':
      return `### ${extractPlainText(content.rich_text)}`
    case 'paragraph':
      return extractPlainText(content.rich_text)
    case 'bulleted_list_item':
      return `- ${extractPlainText(content.rich_text)}`
    case 'numbered_list_item':
      return `1. ${extractPlainText(content.rich_text)}`
    case 'to_do':
      return `- [${content.checked ? 'x' : ' '}] ${extractPlainText(content.rich_text)}`
    case 'quote':
      return `> ${extractPlainText(content.rich_text)}`
    case 'callout':
      return `> ${extractPlainText(content.rich_text)}`
    case 'code':
      return `\`\`\`${content.language || ''}\n${extractPlainText(content.rich_text)}\n\`\`\``
    case 'divider':
      return '---'
    case 'table_row':
      return Array.isArray(content.cells)
        ? `| ${content.cells.map(c => extractPlainText(c)).join(' | ')} |`
        : ''
    default:
      return content.rich_text ? extractPlainText(content.rich_text) : ''
  }
}

export async function extractPageMarkdownText(token, pageId) {
  const blocks = await listBlockChildren(token, pageId, 2)
  return blocks
    .map(blockToMarkdownLine)
    .map(s => s.trim())
    .filter(Boolean)
    .join('\n\n')
}

export function textToNotionRichText(str) {
  const text = String(str || '')
  const out = []
  for (let i = 0; i < text.length; i += 1900) {
    out.push({ type: 'text', text: { content: text.slice(i, i + 1900) } })
  }
  return out.length ? out : [{ type: 'text', text: { content: '' } }]
}

export function markdownToSimpleBlocks(markdown) {
  const lines = String(markdown || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
  const blocks = []

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) continue
    if (line.startsWith('### ')) {
      blocks.push({
        object: 'block',
        type: 'heading_3',
        heading_3: { rich_text: textToNotionRichText(line.slice(4)) }
      })
    } else if (line.startsWith('## ')) {
      blocks.push({
        object: 'block',
        type: 'heading_2',
        heading_2: { rich_text: textToNotionRichText(line.slice(3)) }
      })
    } else if (line.startsWith('# ')) {
      blocks.push({
        object: 'block',
        type: 'heading_1',
        heading_1: { rich_text: textToNotionRichText(line.slice(2)) }
      })
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      blocks.push({
        object: 'block',
        type: 'bulleted_list_item',
        bulleted_list_item: { rich_text: textToNotionRichText(line.slice(2)) }
      })
    } else if (line.startsWith('> ')) {
      blocks.push({
        object: 'block',
        type: 'quote',
        quote: { rich_text: textToNotionRichText(line.slice(2)) }
      })
    } else if (line === '---') {
      blocks.push({ object: 'block', type: 'divider', divider: {} })
    } else {
      blocks.push({
        object: 'block',
        type: 'paragraph',
        paragraph: { rich_text: textToNotionRichText(line) }
      })
    }
    if (blocks.length >= 90) break
  }

  return blocks
}
