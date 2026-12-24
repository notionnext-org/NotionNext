/**
 * @jest-environment node
 */

import {
  TANGLY_DOCS_BRIDGE_LINKS,
  shouldRenderTanglyDocsBridge
} from '@/components/TanglyDocsBridge'

describe('TanglyDocsBridge docs-mode guard & commercial funnel links', () => {
  test('1. renders nothing for open-source defaults and non-docs site modes', () => {
    expect(shouldRenderTanglyDocsBridge(undefined)).toBe(false)
    expect(shouldRenderTanglyDocsBridge('')).toBe(false)
    expect(shouldRenderTanglyDocsBridge('blog')).toBe(false)
    expect(shouldRenderTanglyDocsBridge('starter')).toBe(false)
    expect(shouldRenderTanglyDocsBridge('seo')).toBe(false)
  })

  test('2. enables commercial bridge strictly when NEXT_PUBLIC_SITE_MODE is docs', () => {
    expect(shouldRenderTanglyDocsBridge('docs')).toBe(true)
    expect(shouldRenderTanglyDocsBridge(' DOCS ')).toBe(true)
  })

  test('3. exposes stable starter shelf, diagnosis, and seo lab URLs', () => {
    expect(TANGLY_DOCS_BRIDGE_LINKS.shelf).toBe(
      'https://starter.tangly1024.com/#shelf'
    )
    expect(TANGLY_DOCS_BRIDGE_LINKS.diagnosis).toBe(
      'https://starter.tangly1024.com/#diagnosis?type=website'
    )
    expect(TANGLY_DOCS_BRIDGE_LINKS.seoLab).toBe(
      'https://seo.tangly1024.com/'
    )
  })
})
