import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  extractNextDataFromHtml,
  extractNextStaticScriptSrcs,
  normalizeSlug,
  parseCliArgs,
  run
} from './prune-index.mjs'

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

test('extractNextDataFromHtml, extractNextStaticScriptSrcs and normalizeSlug handle edge cases without ReDoS', () => {
  const htmlDouble = '<html><head></head><body><script type="application/json" id="__NEXT_DATA__">{"ok":true}</script></body></html>'
  assert.deepEqual(extractNextDataFromHtml(htmlDouble), { ok: true })

  const htmlSingle = "<SCRIPT id='__NEXT_DATA__' type='application/json'>{\"v\":2}</SCRIPT>"
  assert.deepEqual(extractNextDataFromHtml(htmlSingle), { v: 2 })

  assert.throws(() => extractNextDataFromHtml('<html><body>no next data</body></html>'), /__NEXT_DATA__/)

  const scriptHtml = [
    '<script src="/_next/static/chunks/main-1.js?v=1"></script>',
    "<script defer src='https://cdn.example.com/blog/_next/static/app.js'></script>",
    '<script data-src="/_next/static/ignored.js" src="/other/vendor.js"></script>',
    '<script src="/_next/static/styles/main.css"></script>'
  ].join('')
  assert.deepEqual(extractNextStaticScriptSrcs(scriptHtml), [
    '/_next/static/chunks/main-1.js?v=1',
    'https://cdn.example.com/blog/_next/static/app.js'
  ])

  assert.equal(normalizeSlug('///blog/post-1///', '///blog///'), 'post-1')
  assert.equal(normalizeSlug('/article/keep-1/'), 'article/keep-1')
})

test('apply rejects truncated plan, invalid maxDeleteRatio, stale plan, and skips empty backup on rerun', async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'algolia-guard-test-'))
  try {
    const store = new Map([
      ['1111-1111', { objectID: '1111-1111', title: 'Keep 1', slug: 'article/keep-1' }],
      ['old-1', { objectID: 'old-1', title: 'Old 1', slug: 'old-1' }]
    ])
    const clientFactory = createFakeClientFactory(store)

    // CLI 非法 --max-delete-ratio 必须拦截，不得静默绕过
    const badCli = parseCliArgs(['apply', '--max-delete-ratio=abc'])
    assert.ok(Number.isNaN(badCli.maxDeleteRatio))
    const emptyCli = parseCliArgs(['apply', '--max-delete-ratio='])
    assert.ok(Number.isNaN(emptyCli.maxDeleteRatio))

    for (const invalidRatio of [Number.NaN, -0.1, 1.5]) {
      await assert.rejects(
        () =>
          run({
            mode: 'plan',
            siteUrl: 'https://blog.example.com',
            maxDeleteRatio: invalidRatio,
            outDir: tempDir
          }),
        /Invalid maxDeleteRatio/
      )
    }

    // search-only-truncated plan 拦截
    const truncatedPlanPath = path.join(tempDir, 'truncated-plan.json')
    await writeFile(
      truncatedPlanPath,
      JSON.stringify({
        at: new Date().toISOString(),
        mode: 'plan',
        scanComplete: false,
        target: { siteUrl: 'https://blog.example.com', appId: 'APP123456', indexName: 'blog_idx' },
        stats: { validArchivePostCount: 1, remoteRecordCount: 2 },
        staleRecords: [{ objectID: 'old-1' }]
      }),
      'utf8'
    )
    await assert.rejects(
      () =>
        run({
          mode: 'apply',
          siteUrl: 'https://blog.example.com',
          planPath: truncatedPlanPath,
          adminKey: 'admin-key',
          authorized: 'test truncated guard',
          outDir: tempDir,
          clientFactory
        }),
      /search-only-truncated/
    )

    // 超过 24 小时过期 plan 拦截，传 allowStalePlan 放行
    const stalePlanPath = path.join(tempDir, 'stale-plan.json')
    await writeFile(
      stalePlanPath,
      JSON.stringify({
        at: new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(),
        mode: 'plan',
        scanComplete: true,
        target: { siteUrl: 'https://blog.example.com', appId: 'APP123456', indexName: 'blog_idx' },
        stats: { validArchivePostCount: 1, remoteRecordCount: 2 },
        staleRecords: [{ objectID: 'old-1' }]
      }),
      'utf8'
    )
    await assert.rejects(
      () =>
        run({
          mode: 'apply',
          siteUrl: 'https://blog.example.com',
          planPath: stalePlanPath,
          adminKey: 'admin-key',
          authorized: 'test stale plan guard',
          outDir: tempDir,
          clientFactory
        }),
      /stale/i
    )

    const firstApply = await run({
      mode: 'apply',
      siteUrl: 'https://blog.example.com',
      planPath: stalePlanPath,
      adminKey: 'admin-key',
      authorized: 'test allow stale plan',
      allowStalePlan: true,
      outDir: tempDir,
      clientFactory
    })
    assert.equal(firstApply.deletedCount, 1)
    assert.equal(firstApply.backedUpCount, 1)
    assert.ok(firstApply.backupPath)

    // 幂等重跑 apply：目标已无待删记录时，不落盘空 backup 文件
    const secondApply = await run({
      mode: 'apply',
      siteUrl: 'https://blog.example.com',
      planPath: stalePlanPath,
      adminKey: 'admin-key',
      authorized: 'test idempotent rerun',
      allowStalePlan: true,
      outDir: tempDir,
      clientFactory
    })
    assert.equal(secondApply.deletedCount, 0)
    assert.equal(secondApply.backedUpCount, 0)
    assert.equal(secondApply.backupPath, null)

    // 空备份传入 rollback 拒绝恢复
    const emptyBackupPath = path.join(tempDir, 'empty-backup.json')
    await writeFile(
      emptyBackupPath,
      JSON.stringify({
        target: { siteUrl: 'https://blog.example.com', appId: 'APP123456', indexName: 'blog_idx' },
        records: []
      }),
      'utf8'
    )
    await assert.rejects(
      () =>
        run({
          mode: 'rollback',
          backupPath: emptyBackupPath,
          adminKey: 'admin-key',
          authorized: 'test empty rollback',
          outDir: tempDir,
          clientFactory
        }),
      /no records/i
    )
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
})

test('supports SUB_PATH deployments and reports unresolved sitemap pages beyond 25 limit', async () => {
  const tempDir = await mkdtemp(path.join(os.tmpdir(), 'algolia-subpath-test-'))
  try {
    const extraPages = Array.from({ length: 27 }, (_, idx) => `extra-${idx + 1}`)
    const archiveHtml = makeHtml({
      notionConfig: { SUB_PATH: '/blog' },
      posts: [{ id: 'post-1', title: 'Keep 1', slug: '/blog/article/keep-1' }],
      chunkSrcs: ['/blog/_next/static/chunks/pages/_app-123.js']
    })
    const sitemap = makeSitemap([
      'https://blog.example.com/blog/',
      'https://blog.example.com/blog/archive',
      'https://blog.example.com/blog/article/keep-1',
      ...extraPages.map(slug => `https://blog.example.com/blog/${slug}`)
    ])
    const chunk =
      'var e={ALGOLIA_APP_ID:"APP123456",ALGOLIA_SEARCH_ONLY_APP_KEY:"0123456789abcdef0123456789abcdef",ALGOLIA_INDEX:"blog_idx"};'

    const subPathFetch = async url => {
      if (url === 'https://blog.example.com/blog/archive') return archiveHtml
      if (url === 'https://blog.example.com/blog/') return archiveHtml
      if (url === 'https://blog.example.com/blog/sitemap.xml') return sitemap
      if (url === 'https://blog.example.com/blog/_next/static/chunks/pages/_app-123.js') return chunk
      for (const slug of extraPages) {
        if (url === `https://blog.example.com/blog/${slug}`) {
          return `<!doctype html><html><body><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({
            props: { pageProps: { post: { id: `id-${slug}`, title: slug, slug } } }
          })}</script></body></html>`
        }
      }
      throw new Error(`Unexpected URL: ${url}`)
    }

    const store = new Map([
      ['post-1', { objectID: 'post-1', title: 'Keep 1', slug: 'article/keep-1' }],
      ['id-extra-1', { objectID: 'id-extra-1', title: 'Extra 1', slug: 'extra-1' }],
      ['id-extra-26', { objectID: 'id-extra-26', title: 'Extra 26', slug: 'extra-26' }],
      ['id-extra-27', { objectID: 'id-extra-27', title: 'Extra 27', slug: 'extra-27' }],
      ['stale-1', { objectID: 'stale-1', title: 'Stale', slug: 'stale-1' }]
    ])

    const plan = await run({
      mode: 'plan',
      siteUrl: 'https://blog.example.com/blog',
      adminKey: 'admin-key',
      outDir: tempDir,
      fetchText: subPathFetch,
      clientFactory: createFakeClientFactory(store)
    })

    assert.equal(plan.target.siteUrl, 'https://blog.example.com/blog')
    assert.equal(plan.stats.unresolvedSitemapPageCount, 2)
    assert.equal(plan.stats.keepCount, 4)
    assert.equal(plan.stats.staleCount, 1)
    assert.deepEqual(plan.staleRecords.map(r => r.objectID), ['stale-1'])
  } finally {
    await rm(tempDir, { recursive: true, force: true })
  }
})
