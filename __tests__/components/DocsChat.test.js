import { render } from '@testing-library/react'
import DocsChat from '@/components/DocsChat'

jest.mock('@/lib/config', () => ({
  siteConfig: (key, defaultVal) => {
    if (key === 'AI_CHAT_API') return 'https://example.com/api/chat'
    return defaultVal
  }
}))

describe('DocsChat safe area insets', () => {
  it('pads fixed floating container and panel for mobile safe-area-inset-bottom', () => {
    const { unmount } = render(<DocsChat />)
    const styleTags = Array.from(document.head.querySelectorAll('style'))
    const cssText = styleTags
      .map(tag => {
        const sheetRules = tag.sheet?.cssRules
          ? Array.from(tag.sheet.cssRules)
              .map(rule => rule.cssText)
              .join('\n')
          : ''
        return `${tag.textContent || ''}\n${sheetRules}`
      })
      .join('\n')

    unmount()

    expect(cssText).toContain('env(safe-area-inset-bottom')
    expect(cssText).toContain('env(safe-area-inset-right')
  })
})
