import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { run } from './prune-index.mjs'

function makeHtml({ posts, notionConfig = {}, chunkSrcs = [] }) {
  const payload = JSON.stringify({
    props: {
      pageProps: {
        siteInfo: { title: 'Tangly Blog' },
        NOTION_CONFIG: { THEME: 'editorial', ...notionConfig },
        posts,
        archivePosts: { '2026-12': posts }
      }
    }
  })
  const scripts = chunkSrcs
    .map(src => `<script src="${src}"></script>`)
    .join('\n')
  return `<!doctype html><html><head>${scripts}</head><body><script id="__NEXT_DATA__" type="application/json">${payload}</script></body></html>`
}

function makeSitemap(urls) {
  return `<urlset>${urls.map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>`
}

function createFakeClientFactory(store) {
  return (_appId, _key) => ({
    initIndex: _indexName => ({
      browseObjects: async ({ batch }) => {
        batch([...store.values()])
      },
      search: async () => ({
        hits: [...store.values()],
        nbHits: store.size,
        nbPages: 1
      }),
      deleteObjects: ids => ({
        wait: async () => {
          for (const id of ids) store.delete(id)
          return { objectIDs: ids }
        }
      }),
      saveObjects: objects => ({
        wait: async () => {
          for (const obj of objects) store.set(obj.objectID, obj)
          return { objectIDs: objects.map(o => o.objectID) }
        }
      })
    })
  })
}

function makeFixtureFetch(chunkExtra = '') {
  const html = makeHtml({
    posts: [
      { id: '1111-1111', title: 'Keep 1', slug: 'article/keep-1' },
      { id: '2222-2222', title: 'Keep 2', slug: 'keep-2' },
      { id: '3333-3333', title: 'Locked', slug: 'locked', password: 'protected' }
    ],
    chunkSrcs: ['/_next/static/chunks/pages/_app-123.js']
  })
  const sitemap = makeSitemap([
    'https://blog.example.com/',
    'https://blog.example.com/archive',
    'https://blog.example.com/about',
    'https://blog.example.com/article/keep-1',
    'https://blog.example.com/keep-2'
  ])
  const aboutHtml = `<!doctype html><html><body><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
    props: { pageProps: { post: { id: 'page-about', title: 'About', slug: 'about' } } }
  })}</script></body></html>`
  const chunk =
    chunkExtra ||
    'var e={ALGOLIA_APP_ID:"APP123456",ALGOLIA_SEARCH_ONLY_APP_KEY:"0123456789abcdef0123456789abcdef",ALGOLIA_INDEX:"blog_idx"};'

  return async url => {
    if (url.endsWith('/archive') || url.endsWith('/')) return html
    if (url.endsWith('/about')) return aboutHtml
    if (url.endsWith('/sitemap.xml')) return sitemap
    if (url.includes('/_next/static/chunks/')) return chunk
    throw new Error(`Unexpected URL: ${url}`)
  }
}

test('plan -> apply -> verify -> rollback full lifecycle with idempotency and backup', async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'algolia-prune-test-'))
  try {
    const store = new Map([
      ['11111111', { objectID: '11111111', title: 'Keep 1', slug: 'article/keep-1' }],
      ['2222-2222', { objectID: '2222-2222', title: 'Keep 2', slug: 'keep-2' }],
      ['page-about', { objectID: 'page-about', title: 'About', slug: 'about' }],
      ['old-page-about', { objectID: 'old-page-about', title: 'Old About', slug: '/about' }],
      ['3333-3333', { objectID: '3333-3333', title: 'Locked', slug: 'locked' }],
      ['stale-old-1', { objectID: 'stale-old-1', title: 'Old Deleted', slug: 'old-deleted' }],
      ['dup-slug', { objectID: 'dup-slug', title: 'Old Copy', slug: 'keep-2' }]
    ])

    const fetchText = makeFixtureFetch()
    const clientFactory = createFakeClientFactory(store)

    const plan = await run({
      mode: 'plan',
      siteUrl: 'https://blog.example.com',
      adminKey: 'admin-key',
      outDir: tempDir,
      fetchText,
      clientFactory
    })
    assert.equal(plan.status, 'ok')
    assert.equal(plan.target.appId, 'APP123456')
    assert.equal(plan.target.indexName, 'blog_idx')
    assert.equal(plan.stats.keepCount, 3)
    assert.equal(plan.stats.staleCount, 4)
    assert.deepEqual(
      plan.staleRecords.map(r => r.objectID).sort(),
      ['3333-3333', 'dup-slug', 'old-page-about', 'stale-old-1']
    )

    // 4/7 > 50%，允许后执行；先验证未授权拦截
    await assert.rejects(
      () =>
        run({
          mode: 'apply',
          siteUrl: 'https://blog.example.com',
          planPath: plan.reportPath,
          adminKey: 'admin-key',
          outDir: tempDir,
          clientFactory
        }),
      /authorized/i
    )

    // 校验目标不匹配拦截
    await assert.rejects(
      () =>
        run({
          mode: 'apply',
          siteUrl: 'https://other.example.com',
          planPath: plan.reportPath,
          adminKey: 'admin-key',
          authorized: 'test mismatch',
          outDir: tempDir,
          clientFactory
        }),
      /mismatch/i
    )

    const applyRes = await run({
      mode: 'apply',
      siteUrl: 'https://blog.example.com',
      planPath: plan.reportPath,
      adminKey: 'admin-key',
      authorized: 'unit test prune',
      allowHighRatio: true,
      outDir: tempDir,
      clientFactory
    })
    assert.equal(applyRes.deletedCount, 4)
    assert.equal(store.size, 3)

    const backupJson = JSON.parse(await readFile(applyRes.backupPath, 'utf8'))
    assert.equal(backupJson.recordCount, 4)

    const verifyOk = await run({
      mode: 'verify',
      applyPath: applyRes.reportPath,
      adminKey: 'admin-key',
      outDir: tempDir,
      fetchText,
      clientFactory
    })
    assert.equal(verifyOk.status, 'verified')
    assert.equal(verifyOk.stats.remainingStaleCount, 0)

    // 回滚恢复
    const rollbackRes = await run({
      mode: 'rollback',
      backupPath: applyRes.backupPath,
      siteUrl: 'https://blog.example.com',
      adminKey: 'admin-key',
      authorized: 'unit test rollback',
      outDir: tempDir,
      clientFactory
    })
    assert.equal(rollbackRes.restoredCount, 4)
    assert.equal(store.size, 7)

    // 验证 verify 在残留场景下返回 mismatch
    const verifyMismatch = await run({
      mode: 'verify',
      planPath: plan.reportPath,
      adminKey: 'admin-key',
      outDir: tempDir,
      fetchText,
      clientFactory
    })
    assert.equal(verifyMismatch.status, 'mismatch')
    assert.equal(verifyMismatch.stats.remainingStaleCount, 4)
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
})

test('apply blocks high stale ratio unless --allow-high-ratio is passed', async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'algolia-ratio-test-'))
  try {
    const store = new Map([
      ['1111-1111', { objectID: '1111-1111', title: 'Keep 1', slug: 'article/keep-1' }],
      ['old-1', { objectID: 'old-1', title: 'Old 1', slug: 'old-1' }],
      ['old-2', { objectID: 'old-2', title: 'Old 2', slug: 'old-2' }],
      ['old-3', { objectID: 'old-3', title: 'Old 3', slug: 'old-3' }]
    ])
    const fetchText = makeFixtureFetch()
    const clientFactory = createFakeClientFactory(store)

    const plan = await run({
      mode: 'plan',
      siteUrl: 'https://blog.example.com',
      adminKey: 'admin-key',
      outDir: tempDir,
      fetchText,
      clientFactory
    })
    assert.equal(plan.stats.staleCount, 3)

    await assert.rejects(
      () =>
        run({
          mode: 'apply',
          siteUrl: 'https://blog.example.com',
          planPath: plan.reportPath,
          adminKey: 'admin-key',
          authorized: 'test high ratio',
          outDir: tempDir,
          clientFactory
        }),
      /stale ratio/i
    )

    const forced = await run({
      mode: 'apply',
      siteUrl: 'https://blog.example.com',
      planPath: plan.reportPath,
      adminKey: 'admin-key',
      authorized: 'test allow high ratio',
      allowHighRatio: true,
      outDir: tempDir,
      clientFactory
    })
    assert.equal(forced.deletedCount, 3)
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
})
