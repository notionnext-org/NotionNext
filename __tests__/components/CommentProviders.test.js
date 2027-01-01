import { act, render, screen } from '@testing-library/react'
import Comment from '@/components/Comment'
import { siteConfig } from '@/lib/config'
import { useRouter } from 'next/router'

jest.mock('next/router', () => ({ useRouter: jest.fn() }))
jest.mock('@/lib/config', () => ({ siteConfig: jest.fn() }))
jest.mock('@/lib/utils', () => ({ isBrowser: true, isSearchEngineBot: false }))
jest.mock('@/components/Artalk', () => () => null)
jest.mock('@/components/Tabs', () => ({ children }) => (
  <>
    {children.filter(Boolean).map(child => (
      <span key={child.key}>{child.key}</span>
    ))}
  </>
))

it('does not render string-false providers alongside an enabled service', () => {
  useRouter.mockReturnValue({ isReady: false })
  let onIntersection
  const Observer = global.IntersectionObserver
  global.IntersectionObserver = class {
    constructor(callback) {
      onIntersection = callback
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  try {
    siteConfig.mockImplementation(key =>
      key === 'COMMENT_NOTION_ENABLE' ? true : 'false'
    )
    const { unmount } = render(<Comment frontMatter={{ id: 'post' }} />)
    expect(screen.queryByText('Notion')).not.toBeInTheDocument()
    act(() =>
      onIntersection([
        { isIntersecting: true, target: document.getElementById('comment') }
      ])
    )
    expect(screen.getByText('Notion')).toBeInTheDocument()
    expect(screen.queryByText('WebMention')).not.toBeInTheDocument()
    expect(screen.queryByText('Artalk')).not.toBeInTheDocument()
    unmount()
  } finally {
    global.IntersectionObserver = Observer
  }
})

it('scrolls to the comments before removing the target from a static article URL', () => {
  jest.useFakeTimers()
  const replace = jest.fn().mockResolvedValue(true)
  const originalUrl = window.location.href
  useRouter.mockReturnValue({
    isReady: true,
    asPath: '/post/demo.html?ref=list&target=comment',
    query: { ref: 'list', target: 'comment' },
    replace
  })
  siteConfig.mockImplementation(key => key === 'COMMENT_TWIKOO_ENV_ID')
  try {
    render(<Comment frontMatter={{ id: 'demo' }} />)
    expect(screen.getByText('Twikoo')).toBeInTheDocument()
    const scroll = jest.fn()
    document.getElementById('comment').scrollIntoView = scroll
    // A shallow route change cleans up the effect and cancels pending timers.
    expect(replace).not.toHaveBeenCalled()
    act(() => jest.runOnlyPendingTimers())
    expect(scroll).toHaveBeenCalledTimes(1)
    expect(replace).toHaveBeenCalledWith('/post/demo.html?ref=list', undefined, {
      scroll: false,
      shallow: true
    })
  } finally {
    window.history.replaceState(null, '', originalUrl)
    jest.useRealTimers()
  }
})
