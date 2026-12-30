import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  buildAdsTxt,
  buildCloudflareRedirectsForStarter,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSecurityHeaders,
  loadEnvModeAndLink,
  mergeCustomRedirectsText,
  parseCustomRedirects,
  runMatrixExportPostProcess,
  shouldRunMatrixPostProcess
} from './prepare-site-export.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = path.resolve(__dirname, '../..')

test('opt-in security headers & custom redirects produce nothing when unset', () => {
  assert.deepEqual(parseCustomRedirects(''), [])
  assert.deepEqual(parseCustomRedirects('   '), [])
  assert.equal(buildSecurityHeaders({}), '')
  assert.equal(buildSecurityHeaders({ EXPORT_SECURITY_HEADERS: 'false' }), '')
})

test('parseCustomRedirects parses fragment URLs, defaults status to 302, and rejects malformed lines', () => {
  const input = [
    '# comment line',
    '/website-diagnosis https://store.example.com/#diagnosis?type=website 302',
    '/starter https://store.example.com/',
    '/risk-lab https://risk.example.com/ 301',
    'no-leading-slash https://example.com 302',
    '/bad-status https://example.com 200',
    '/bad-target javascript:alert(1) 302'
  ].join('; ')

  const parsed = parseCustomRedirects(input)
  assert.deepEqual(parsed, [
    {
      source: '/website-diagnosis',
      target: 'https://store.example.com/#diagnosis?type=website',
      status: '302'
    },
    {
      source: '/starter',
      target: 'https://store.example.com/',
      status: '302'
    },
    {
      source: '/risk-lab',
      target: 'https://risk.example.com/',
      status: '301'
    }
  ])

  const merged = mergeCustomRedirectsText(parsed, '/price / 301\n/starter /old 301\n')
  assert.match(merged, /\/website-diagnosis https:\/\/store\.example\.com\/#diagnosis\?type=website 302/)
  assert.match(merged, /\/price \/ 301/)
  assert.doesNotMatch(merged, /\/starter \/old 301/)
})

test('buildSecurityHeaders emits HSTS, nosniff, Referrer-Policy, XFO, and strips newline injection', () => {
  const headers = buildSecurityHeaders({
    EXPORT_SECURITY_HEADERS: 'true',
    EXPORT_X_FRAME_OPTIONS: 'DENY',
    EXPORT_CSP_POLICY: "default-src 'self';\nframe-ancestors 'none'"
  })

  assert.match(headers, /Strict-Transport-Security: max-age=31536000; includeSubDomains/)
  assert.match(headers, /X-Content-Type-Options: nosniff/)
  assert.match(headers, /Referrer-Policy: strict-origin-when-cross-origin/)
  assert.match(headers, /X-Frame-Options: DENY/)
  assert.match(headers, /Content-Security-Policy: default-src 'self'; frame-ancestors 'none'/)
})

test('starter llms.txt references Creem and 6 curated offerings cleanly', () => {
  const txt = buildLlmsTxt('starter', 'https://starter.tangly1024.com')
  assert.match(txt, /6 款严选标准化数字商品/)
  assert.match(txt, /\$149/)
  assert.match(txt, /\$19\/月/)
  assert.match(txt, /Creem 自动化履约模板/)
  assert.doesNotMatch(txt, /Lemon Squeezy/i)
})

test('docs llms.txt emits NotionNext manual portal links without blog fallback or Lemon Squeezy copy', () => {
  const txt = buildLlmsTxt('docs', 'https://docs.tangly1024.com')
  assert.match(txt, /NotionNext 官方帮助手册/)
  assert.match(txt, /https:\/\/docs\.tangly1024\.com\//)
  assert.match(txt, /https:\/\/notionnext\.tangly1024\.com/)
  assert.match(txt, /https:\/\/starter\.tangly1024\.com/)
  assert.doesNotMatch(txt, /Blog Matrix/i)
  assert.doesNotMatch(txt, /Lemon Squeezy/i)
})

test('opt-in guard skips default open-source export without writing tangly1024.com files', () => {
  assert.equal(shouldRunMatrixPostProcess({}), false)
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-export-noop-'))
  const outDir = path.join(tmpRoot, 'out')
  fs.mkdirSync(outDir, { recursive: true })
  try {
    const res = runMatrixExportPostProcess({ rootDir: tmpRoot, outDir, env: {} })
    assert.equal(res.skipped, true)
    assert.equal(fs.existsSync(path.join(outDir, 'robots.txt')), false)
    assert.equal(fs.existsSync(path.join(outDir, 'llms.txt')), false)
    assert.equal(fs.existsSync(path.join(outDir, 'ads.txt')), false)
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true })
  }
})

test('repository public/ads.txt does not hardcode personal publisher ID', () => {
  const adsContent = fs.readFileSync(path.join(REPO_ROOT, 'public', 'ads.txt'), 'utf8')
  assert.doesNotMatch(adsContent, /pub-2708419466378217/)
})

test('home mode emits independent robots.txt and llms.txt pointing to www.tangly1024.com', () => {
  const env = { NEXT_PUBLIC_SITE_MODE: 'home' }
  const { mode, link } = loadEnvModeAndLink(env)
  assert.equal(mode, 'home')
  assert.equal(link, 'https://www.tangly1024.com')
  const robots = buildRobotsTxt(link)
  assert.match(robots, /Host: https:\/\/www\.tangly1024\.com/)
  assert.match(robots, /Sitemap: https:\/\/www\.tangly1024\.com\/sitemap\.xml/)
  assert.doesNotMatch(robots, /blog\.tangly1024\.com/)
  const llms = buildLlmsTxt(mode, link)
  assert.match(llms, /Tangly1024/)
  assert.doesNotMatch(llms, /Blog Matrix/i)
})

test('starter mode emits legacy 301 redirects and trailing-slash sitemap entries', () => {
  const redirects = buildCloudflareRedirectsForStarter()
  assert.match(redirects, /\/diagnosis \/#diagnosis 301/)
  assert.match(redirects, /\/diagnosis\/\* \/#diagnosis 301/)
  assert.match(redirects, /\/ai-tools \/#shelf 301/)
  assert.match(redirects, /\/ai-tools\/\* \/#shelf 301/)

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-export-starter-'))
  const outDir = path.join(tmpRoot, 'out')
  fs.mkdirSync(outDir, { recursive: true })
  try {
    const res = runMatrixExportPostProcess({
      rootDir: tmpRoot,
      outDir,
      env: { NEXT_PUBLIC_SITE_MODE: 'starter' }
    })
    assert.equal(res.skipped, false)
    const sitemap = fs.readFileSync(path.join(outDir, 'sitemap.xml'), 'utf8')
    assert.match(sitemap, /<loc>https:\/\/starter\.tangly1024\.com\/<\/loc>/)
    assert.match(sitemap, /<loc>https:\/\/starter\.tangly1024\.com\/terms\/<\/loc>/)
    assert.match(sitemap, /<loc>https:\/\/starter\.tangly1024\.com\/privacy\/<\/loc>/)
    assert.match(sitemap, /<loc>https:\/\/starter\.tangly1024\.com\/refunds\/<\/loc>/)
    assert.doesNotMatch(sitemap, /\/orders\/lookup/)
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true })
  }
})

test('EXPORT_ADS_TXT writes ads.txt only when explicitly configured', () => {
  assert.equal(buildAdsTxt({}), '')
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nn-export-ads-'))
  const outDir = path.join(tmpRoot, 'out')
  fs.mkdirSync(outDir, { recursive: true })
  try {
    const res = runMatrixExportPostProcess({
      rootDir: tmpRoot,
      outDir,
      env: { EXPORT_ADS_TXT: 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0' }
    })
    assert.equal(res.skipped, false)
    assert.equal(fs.existsSync(path.join(outDir, 'robots.txt')), false)
    assert.equal(fs.existsSync(path.join(outDir, 'llms.txt')), false)
    const adsTxt = fs.readFileSync(path.join(outDir, 'ads.txt'), 'utf8')
    assert.match(adsTxt, /pub-1234567890123456/)
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true })
  }
})
