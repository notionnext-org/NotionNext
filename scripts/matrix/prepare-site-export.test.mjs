import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildLlmsTxt,
  buildSecurityHeaders,
  mergeCustomRedirectsText,
  parseCustomRedirects
} from './prepare-site-export.mjs'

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
