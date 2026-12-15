import assert from 'node:assert/strict'
import test from 'node:test'
import {
  evaluateDeployGitGuard,
  evaluateDeployStatusSnapshot,
  evaluateMainSiteAudit,
  isCommitShaMatched,
  parseCliArgs,
  sanitizePublicConfigMap,
  selectEffectiveProductionDeployment,
  selectQueuedDeploymentsToCancel,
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
  assert.deepEqual(evaluateDeployGitGuard(exactSynced), evaluateDeployGitGuard(exactSynced))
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
  assert.equal(isCommitShaMatched('A54B5C7B7751270C3C887E848C0E35B35A5140C1', 'a54b5c7b'), true)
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
  const created = await triggerCfDeployment('tok', 'acc', 'notionnext-seo-lesson', async () => ({ id: 'dep-1' }))
  assert.deepEqual(created, { id: 'dep-1', triggered: true, skipped304: false })

  const skipped = await triggerCfDeployment('tok', 'acc', 'notionnext-org-blog', async () => {
    const err = new Error('Cloudflare API POST failed: HTTP 304')
    err.status = 304
    throw err
  })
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
    deployment_trigger: { metadata: { commit_hash: '6a9671bcf67dd82850a494c49c923240150fbf80' } }
  }
  const externalLatestDep = {
    id: '4374850b',
    environment: 'production',
    latest_stage: { name: 'deploy', status: 'success' },
    deployment_trigger: { metadata: { commit_hash: '9e31f394235c44a405dd8d0f199a2fa925c431f3' } }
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
    deployment_trigger: { metadata: { commit_hash: '3a9a751c99afd296e2542b3978e50512a740de02' } }
  }
  const oldCanonical = {
    id: '9c527628',
    environment: 'production',
    latest_stage: { name: 'deploy', status: 'success' },
    deployment_trigger: { metadata: { commit_hash: 'a54b5c7b7751270c3c887e848c0e35b35a5140c1' } }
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
    { id: 'dep-q-prod', environment: 'production', latest_stage: { name: 'queued', status: 'active' } },
    { id: 'dep-b-prod', environment: 'production', latest_stage: { name: 'build', status: 'active' } },
    { id: 'dep-b-prev', environment: 'preview', latest_stage: { name: 'build', status: 'active' } },
    { id: 'dep-done', environment: 'production', latest_stage: { name: 'deploy', status: 'success' } },
    { id: 'dep-fail', environment: 'preview', latest_stage: { name: 'build', status: 'failure' } }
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

test('parseCliArgs parses audit-main options and sanitizePublicConfigMap masks secrets', () => {
  const auditArgs = parseCliArgs([
    'audit-main',
    '--url=https://www.tangly1024.com',
    '--article-path=/article/test-post',
    '--wait-ms=5000',
    '--skip-cf'
  ])
  assert.equal(auditArgs.mode, 'audit-main')
  assert.equal(auditArgs.url, 'https://www.tangly1024.com')
  assert.equal(auditArgs['article-path'], '/article/test-post')
  assert.equal(auditArgs['wait-ms'], '5000')
  assert.equal(auditArgs['skip-cf'], true)

  const sanitizedCf = sanitizePublicConfigMap(
    {
      NEXT_PUBLIC_THEME: { type: 'plain_text', value: 'tangly' },
      NOTION_TOKEN: { type: 'secret_text', value: 'secret_super_private' },
      ADMIN_API_KEY: { type: 'plain_text', value: 'key-123456' }
    },
    { mode: 'cf' }
  )
  assert.deepEqual(sanitizedCf, {
    ADMIN_API_KEY: { type: 'plain_text', configured: true, value: '[REDACTED]' },
    NEXT_PUBLIC_THEME: { type: 'plain_text', value: 'tangly' },
    NOTION_TOKEN: { type: 'secret_text', configured: true }
  })
})

test('evaluateMainSiteAudit classifies severe ads and bloat signals vs clean baseline idempotently', () => {
  const bloatedInput = {
    cfConfig: {
      productionEnvVars: {
        NEXT_PUBLIC_THEME: { type: 'plain_text', value: 'tangly' },
        NEXT_PUBLIC_ADSENSE_GOOGLE_ID: { type: 'plain_text', value: 'ca-pub-2708419466378217' }
      }
    },
    notionConfig: {
      THEME: 'tangly',
      GLOBAL_CSS: '.bg-primary{background-color:#433D8B !important;}',
      STARTER_PRICING_TEXT: 'legacy',
      AD_WWADS_ID: '123'
    },
    adsTxt: 'google.com, pub-2708419466378217, DIRECT, f08c47fec0942fa0',
    homeDesktop: {
      loaded: true,
      themeIdFromDom: 'theme-tangly',
      hasPosterDom: true,
      hasLegacyBentoCss: true,
      inlineStyleTagCount: 4,
      inlineStyleTotalChars: 48200,
      splitCharCount: 28,
      canvasList: [{ width: 1280, height: 820 }],
      hasCursorGlow: true,
      metaColorScheme: 'light',
      bodyBg: 'rgb(7, 7, 10)',
      headerNav: { visibleNavLinkCount: 5, hasHamburgerButton: false },
      adInventory: {
        adScripts: ['https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js', 'https://cdn.wwads.cn/js/makemoney.js'],
        adsenseIns: [{ visible: true, isFixedOrSticky: true }],
        autoPlacedNodes: [{ visible: true }, { visible: true }],
        wwadsNodes: [{ visible: true }],
        visibleAdCount: 3,
        fixedAdCount: 1,
        adViewportRatioPct: 18.5
      }
    },
    homeMobile: {
      loaded: true,
      headerNav: { visibleNavLinkCount: 0, hasHamburgerButton: false, mobileNavMissing: true },
      adInventory: {
        adScripts: ['https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js'],
        autoPlacedNodes: [{ visible: true }],
        visibleAdCount: 1,
        fixedAdCount: 1,
        adViewportRatioPct: 16
      }
    },
    articleDesktop: { loaded: true, adInventory: { visibleAdCount: 2 } },
    articleMobile: { loaded: true, adInventory: { visibleAdCount: 2 } }
  }

  const res1 = evaluateMainSiteAudit(bloatedInput)
  const res2 = evaluateMainSiteAudit(bloatedInput)
  assert.deepEqual(res1, res2)
  assert.equal(res1.ok, true)
  assert.equal(res1.themeIdentity.detectedTheme, 'tangly')
  assert.equal(res1.adInventory.intrusivenessLevel, 'severe')
  assert.equal(res1.adInventory.dualNetworkRendered, true)

  const signalIds = res1.bloatSignals.map(s => s.id)
  assert.ok(signalIds.includes('mobile-nav-missing'))
  assert.ok(signalIds.includes('inline-css-heavy'))
  assert.ok(signalIds.includes('split-char-nodes'))
  assert.ok(signalIds.includes('stacked-motion-layers'))
  assert.ok(signalIds.includes('config-style-conflict'))
  assert.ok(signalIds.includes('ad-network-bloat'))

  const cleanAudit = evaluateMainSiteAudit({
    homeDesktop: {
      loaded: true,
      themeIdFromDom: 'theme-tangly',
      inlineStyleTotalChars: 4200,
      headerNav: { visibleNavLinkCount: 4, hasHamburgerButton: false },
      adInventory: { visibleAdCount: 0 }
    },
    homeMobile: {
      loaded: true,
      headerNav: { visibleNavLinkCount: 0, hasHamburgerButton: true, mobileNavMissing: false },
      adInventory: { visibleAdCount: 0 }
    }
  })
  assert.equal(cleanAudit.ok, true)
  assert.equal(cleanAudit.adInventory.intrusivenessLevel, 'none')
  assert.deepEqual(cleanAudit.bloatSignals, [])
})
