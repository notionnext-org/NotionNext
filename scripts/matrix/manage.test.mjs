import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {
  buildCommercialEnvExample,
  buildCommercialQuickstartMd,
  evaluateDeployGitGuard,
  evaluateDeployStatusSnapshot,
  isCommitShaMatched,
  parseCliArgs,
  scanStagingForSecrets,
  selectEffectiveProductionDeployment,
  selectQueuedDeploymentsToCancel,
  summarizeMetricsRecords,
  triggerCfDeployment
} from './manage.mjs'

test('evaluateDeployGitGuard blocks dirty or unsynced worktrees when triggering CF builds', () => {
  const dirtyGuard = evaluateDeployGitGuard({
    rootRepo: {
      exists: true,
      dirtyFiles: [' M components/SeoGeoLab/SeoGeoLabHome.js'],
      headSha: 'a54b5c7b7751270c',
      originMainSha: 'a54b5c7b7751270c',
      headTreeSha: 'tree111',
      originMainTreeSha: 'tree111'
    },
    triggerDeploy: true
  })
  assert.equal(dirtyGuard.allowed, false)
  assert.equal(dirtyGuard.mode, 'strict')
  assert.ok(dirtyGuard.errors.some(e => e.includes('未提交改动')))

  const divergedGuard = evaluateDeployGitGuard({
    rootRepo: {
      exists: true,
      dirtyFiles: [],
      headSha: '1111111111111111',
      originMainSha: '2222222222222222',
      headTreeSha: 'treeA',
      originMainTreeSha: 'treeB'
    },
    triggerDeploy: true
  })
  assert.equal(divergedGuard.allowed, false)
  assert.ok(divergedGuard.errors.some(e => e.includes('存在差异')))

  const starterUnsyncedGuard = evaluateDeployGitGuard({
    rootRepo: {
      exists: true,
      dirtyFiles: [],
      headSha: 'aaaa',
      originMainSha: 'aaaa',
      headTreeSha: 'treeA',
      originMainTreeSha: 'treeA'
    },
    starterRepo: {
      exists: true,
      dirtyFiles: [' M apps/starter/prebuilt/index.html'],
      headSha: 'bbbb',
      originMainSha: 'cccc',
      headTreeSha: 't1',
      originMainTreeSha: 't2'
    },
    triggerDeploy: true,
    triggerStarterCf: true
  })
  assert.equal(starterUnsyncedGuard.allowed, false)
  assert.equal(starterUnsyncedGuard.errors.length, 2)
  assert.ok(starterUnsyncedGuard.errors.every(e => e.includes('tangly-sites')))
})

test('evaluateDeployGitGuard allows sync-only, synced, squash-matched tree, and bypass mode idempotently', () => {
  const syncOnly = evaluateDeployGitGuard({
    rootRepo: {
      exists: true,
      dirtyFiles: [' M scripts/matrix/manage.mjs'],
      headSha: '1111',
      originMainSha: '2222',
      headTreeSha: 't1',
      originMainTreeSha: 't2'
    },
    triggerDeploy: false,
    triggerStarterCf: false
  })
  assert.equal(syncOnly.allowed, true)
  assert.equal(syncOnly.enforced, false)
  assert.equal(syncOnly.mode, 'sync-only')

  const exactSynced = {
    rootRepo: {
      exists: true,
      dirtyFiles: [],
      headSha: 'a54b5c7b',
      originMainSha: 'a54b5c7b',
      headTreeSha: 'treeSame',
      originMainTreeSha: 'treeSame'
    },
    triggerDeploy: true
  }
  assert.deepEqual(
    evaluateDeployGitGuard(exactSynced),
    evaluateDeployGitGuard(exactSynced)
  )
  assert.equal(evaluateDeployGitGuard(exactSynced).allowed, true)

  const squashTreeSynced = evaluateDeployGitGuard({
    rootRepo: {
      exists: true,
      dirtyFiles: [],
      headSha: 'fb0398ce',
      originMainSha: 'a54b5c7b',
      headTreeSha: 'identicalTreeHash',
      originMainTreeSha: 'identicalTreeHash'
    },
    triggerDeploy: true
  })
  assert.equal(squashTreeSynced.allowed, true)
  assert.equal(squashTreeSynced.errors.length, 0)

  const bypassed = evaluateDeployGitGuard({
    rootRepo: {
      exists: true,
      dirtyFiles: [' M data/seo-playbook-12.json'],
      headSha: '1111',
      originMainSha: '2222',
      headTreeSha: 't1',
      originMainTreeSha: 't2'
    },
    triggerDeploy: true,
    skipGitGuard: true
  })
  assert.equal(bypassed.allowed, true)
  assert.equal(bypassed.bypassed, true)
  assert.equal(bypassed.mode, 'bypassed')
  assert.ok(bypassed.warnings.length >= 2)
})

test('evaluateDeployStatusSnapshot and isCommitShaMatched classify ready, pending, and failed states', () => {
  assert.equal(
    isCommitShaMatched('A54B5C7B7751270C3C887E848C0E35B35A5140C1', 'a54b5c7b'),
    true
  )
  assert.equal(isCommitShaMatched('f905df3f1fac', 'F905DF3F'), true)
  assert.equal(isCommitShaMatched('f905df3f1fac', 'deadbeef'), false)
  assert.equal(isCommitShaMatched('', 'deadbeef'), false)
  assert.equal(isCommitShaMatched('', ''), true)

  const allReady = evaluateDeployStatusSnapshot([
    { projectKey: 'seo', ready: true, failed: false },
    { projectKey: 'starter', ready: true, failed: false }
  ])
  assert.equal(allReady.allReady, true)
  assert.equal(allReady.anyFailed, false)
  assert.equal(allReady.exitCode, 0)
  assert.deepEqual(allReady.pendingProjects, [])
  assert.deepEqual(allReady.failedProjects, [])

  const pendingSnap = evaluateDeployStatusSnapshot([
    { projectKey: 'seo', ready: false, failed: false },
    { projectKey: 'starter', ready: true, failed: false }
  ])
  assert.equal(pendingSnap.allReady, false)
  assert.equal(pendingSnap.anyFailed, false)
  assert.equal(pendingSnap.exitCode, 2)
  assert.deepEqual(pendingSnap.pendingProjects, ['seo'])

  const failedSnap = evaluateDeployStatusSnapshot([
    { projectKey: 'seo', ready: false, failed: true },
    { projectKey: 'starter', ready: false, failed: false }
  ])
  assert.equal(failedSnap.allReady, false)
  assert.equal(failedSnap.anyFailed, true)
  assert.equal(failedSnap.exitCode, 1)
  assert.deepEqual(failedSnap.failedProjects, ['seo'])
  assert.deepEqual(failedSnap.pendingProjects, ['starter'])
})

test('parseCliArgs parses deploy-status and sync-only deploy options correctly', () => {
  const statusArgs = parseCliArgs([
    'deploy-status',
    '--projects=seo,starter',
    '--expect-seo-sha=a54b5c7b',
    '--expect-starter-sha=f905df3f',
    '--logs'
  ])
  assert.equal(statusArgs.mode, 'deploy-status')
  assert.equal(statusArgs.projects, 'seo,starter')
  assert.equal(statusArgs['expect-seo-sha'], 'a54b5c7b')
  assert.equal(statusArgs['expect-starter-sha'], 'f905df3f')
  assert.equal(statusArgs.logs, true)

  const deployArgs = parseCliArgs([
    'deploy',
    '--authorized=yes',
    '--trigger-deploy=false',
    '--skip-cf-config',
    '--trigger-projects=seo'
  ])
  assert.equal(deployArgs.mode, 'deploy')
  assert.equal(deployArgs.authorized, 'yes')
  assert.equal(deployArgs['trigger-deploy'], 'false')
  assert.equal(deployArgs['skip-cf-config'], true)
  assert.equal(deployArgs['trigger-projects'], 'seo')
})

test('triggerCfDeployment tolerates HTTP 304 idempotently while rethrowing real API errors', async () => {
  const created = await triggerCfDeployment(
    'tok',
    'acc',
    'notionnext-seo-lesson',
    async () => ({ id: 'dep-1' })
  )
  assert.deepEqual(created, { id: 'dep-1', triggered: true, skipped304: false })

  const skipped = await triggerCfDeployment(
    'tok',
    'acc',
    'notionnext-org-blog',
    async () => {
      const err = new Error('Cloudflare API POST failed: HTTP 304')
      err.status = 304
      throw err
    }
  )
  assert.deepEqual(skipped, { id: null, triggered: false, skipped304: true })

  await assert.rejects(
    () =>
      triggerCfDeployment('tok', 'acc', 'notionnext-seo-lesson', async () => {
        const err = new Error('Cloudflare API POST failed: HTTP 500')
        err.status = 500
        throw err
      }),
    /HTTP 500/
  )
})

test('selectEffectiveProductionDeployment prioritizes canonical_deployment on matching expectedSha', () => {
  const canonicalDep = {
    id: '7df72f6d',
    environment: 'production',
    latest_stage: { name: 'deploy', status: 'success' },
    deployment_trigger: {
      metadata: { commit_hash: '6a9671bcf67dd82850a494c49c923240150fbf80' }
    }
  }
  const externalLatestDep = {
    id: '4374850b',
    environment: 'production',
    latest_stage: { name: 'deploy', status: 'success' },
    deployment_trigger: {
      metadata: { commit_hash: '9e31f394235c44a405dd8d0f199a2fa925c431f3' }
    }
  }
  const pickedStarter = selectEffectiveProductionDeployment({
    canonicalDeployment: canonicalDep,
    deployments: [externalLatestDep, canonicalDep],
    expectedSha: '6a9671bc'
  })
  assert.equal(pickedStarter?.id, '7df72f6d')

  const queuedTargetDep = {
    id: '6fa44db5',
    environment: 'production',
    latest_stage: { name: 'queued', status: 'active' },
    deployment_trigger: {
      metadata: { commit_hash: '3a9a751c99afd296e2542b3978e50512a740de02' }
    }
  }
  const oldCanonical = {
    id: '9c527628',
    environment: 'production',
    latest_stage: { name: 'deploy', status: 'success' },
    deployment_trigger: {
      metadata: { commit_hash: 'a54b5c7b7751270c3c887e848c0e35b35a5140c1' }
    }
  }
  const pickedSeo = selectEffectiveProductionDeployment({
    canonicalDeployment: oldCanonical,
    deployments: [queuedTargetDep, oldCanonical],
    expectedSha: '3a9a751c'
  })
  assert.equal(pickedSeo?.id, '6fa44db5')
})

test('selectQueuedDeploymentsToCancel protects keepProjects, completed, and building production deploys idempotently', () => {
  const deployments = [
    {
      id: 'dep-q-prod',
      environment: 'production',
      latest_stage: { name: 'queued', status: 'active' }
    },
    {
      id: 'dep-b-prod',
      environment: 'production',
      latest_stage: { name: 'build', status: 'active' }
    },
    {
      id: 'dep-b-prev',
      environment: 'preview',
      latest_stage: { name: 'build', status: 'active' }
    },
    {
      id: 'dep-done',
      environment: 'production',
      latest_stage: { name: 'deploy', status: 'success' }
    },
    {
      id: 'dep-fail',
      environment: 'preview',
      latest_stage: { name: 'build', status: 'failure' }
    }
  ]

  assert.deepEqual(
    selectQueuedDeploymentsToCancel({
      projectName: 'notionnext-seo-lesson',
      deployments,
      keepProjects: ['notionnext-seo-lesson', 'tangly-sites-starter']
    }),
    []
  )

  const firstRun = selectQueuedDeploymentsToCancel({
    projectName: 'notionnext-org-blog',
    deployments,
    keepProjects: ['notionnext-seo-lesson', 'tangly-sites-starter']
  })
  const secondRun = selectQueuedDeploymentsToCancel({
    projectName: 'notionnext-org-blog',
    deployments,
    keepProjects: ['notionnext-seo-lesson', 'tangly-sites-starter']
  })
  assert.deepEqual(firstRun, secondRun)
  assert.deepEqual(
    firstRun.map(d => d.id),
    ['dep-q-prod', 'dep-b-prev']
  )
})

test('commercial bundle templates use Creem 6-SKU config and secret scanner catches leaked Creem tokens', () => {
  const envExample = buildCommercialEnvExample()
  assert.equal(envExample.includes('LEMONSQUEEZY'), false)
  for (const key of [
    'CREEM_API_KEY',
    'CREEM_WEBHOOK_SECRET',
    'CREEM_PRODUCT_TANGLY_OS_PRO',
    'CREEM_PRODUCT_TANGLY_OS_PRO_ALLIN',
    'CREEM_PRODUCT_SEO_AUDIT_SINGLE',
    'CREEM_PRODUCT_SEO_AUDIT_PASS',
    'CREEM_PRODUCT_SEO_GEO_MONITOR_MONTHLY',
    'CREEM_PRODUCT_ARCHITECTURE_DIAGNOSIS'
  ]) {
    assert.ok(envExample.includes(key), `Missing ${key} in .env.example`)
  }

  const proMd = buildCommercialQuickstartMd({ sku: 'tangly-os-pro' })
  const allInMd = buildCommercialQuickstartMd({ sku: 'tangly-os-pro-allin' })
  assert.equal(proMd.includes('Lemon Squeezy'), false)
  assert.equal(allInMd.includes('Lemon Squeezy'), false)
  assert.ok(proMd.includes('Creem'))
  assert.ok(allInMd.includes('tangly-sites-allin/apps/starter/'))

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'p01-scan-'))
  try {
    fs.writeFileSync(path.join(tmpDir, '.env.example'), envExample, 'utf8')
    fs.writeFileSync(path.join(tmpDir, 'README.md'), allInMd, 'utf8')
    assert.deepEqual(scanStagingForSecrets(tmpDir), [])

    fs.writeFileSync(
      path.join(tmpDir, 'leak.js'),
      'const k = "creem_live_abc1234567890xyz";',
      'utf8'
    )
    const leaked = scanStagingForSecrets(tmpDir)
    assert.equal(
      leaked.some(item => item.reason === 'CreemLiveKey'),
      true
    )
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('parseCliArgs parses metrics options and summarizeMetricsRecords dedupes orders while excluding E2E tests', () => {
  const args = parseCliArgs(['metrics', '--kv-id=kv123'])
  assert.equal(args.mode, 'metrics')
  assert.equal(args['kv-id'], 'kv123')

  const empty = summarizeMetricsRecords()
  assert.deepEqual(empty, {
    orders: {
      realPaidCount: 0,
      realRevenueUsd: 0,
      testOrdersExcluded: 0,
      revenueLedgerKeys: 0
    },
    seo: { snapshotCount: 0 },
    launchpad: { mvpSandboxCount: 0 },
    copilot: {
      activeDays: 0,
      totalChats: 0,
      totalCacheHits: 0,
      totalNewLeads: 0,
      totalSpendUsd: 0,
      siteBreakdown: { blog: 0, seo: 0, starter: 0 },
      latestDay: null
    }
  })

  const input = {
    dailyRecords: [
      {
        date: '2026-12-30',
        totalChats: 20,
        cacheHits: 18,
        spendUsd: 0.05,
        newLeads: 1,
        siteBreakdown: { blog: 2, seo: 1, starter: 17 }
      },
      {
        date: '2026-12-29',
        totalChats: 5,
        cacheHits: 2,
        spendUsd: 0.025,
        newLeads: 0,
        siteBreakdown: { blog: 4, seo: 0, starter: 1 }
      }
    ],
    orderRecords: [
      { orderId: 'ord-real-1', amountUsd: 59, customerName: 'Alice' },
      { orderId: 'ord-real-1', amountUsd: 59, customerName: 'Alice' },
      { orderId: 'ord-real-2', amountUsd: 19.9, customerName: 'Bob' },
      { orderId: 'e2e-lsq-1', amountUsd: 59, customerName: 'Tester' },
      { orderId: 'ord-flag-test', amountUsd: 9.9, testMode: true },
      {
        orderId: 'ord-tag-test',
        amountUsd: 29,
        customerName: '[E2E-TEST-ORDER] Bot'
      },
      null
    ],
    seoCount: 3,
    mvpCount: 7,
    revenueKeyCount: 2
  }
  const run1 = summarizeMetricsRecords(input)
  const run2 = summarizeMetricsRecords(input)
  assert.deepEqual(run1, run2)
  assert.deepEqual(run1.orders, {
    realPaidCount: 2,
    realRevenueUsd: 78.9,
    testOrdersExcluded: 3,
    revenueLedgerKeys: 2
  })
  assert.deepEqual(run1.seo, { snapshotCount: 3 })
  assert.deepEqual(run1.launchpad, { mvpSandboxCount: 7 })
  assert.equal(run1.copilot.activeDays, 2)
  assert.equal(run1.copilot.totalChats, 25)
  assert.equal(run1.copilot.totalCacheHits, 20)
  assert.equal(run1.copilot.totalNewLeads, 1)
  assert.equal(run1.copilot.totalSpendUsd, 0.075)
  assert.deepEqual(run1.copilot.siteBreakdown, { blog: 6, seo: 1, starter: 18 })
  assert.equal(run1.copilot.latestDay?.date, '2026-12-30')
})
