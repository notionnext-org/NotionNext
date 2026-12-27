import { act, render, screen, waitFor } from '@testing-library/react'
import { useRouter } from 'next/router'
import TwikooCommentCount from '@/components/TwikooCommentCount'
import TwikooCommentCounter from '@/components/TwikooCommentCounter'
import { siteConfig } from '@/lib/config'
import { loadExternalResource } from '@/lib/utils'

jest.mock('next/router', () => ({ useRouter: jest.fn() }))
jest.mock('@/lib/config', () => ({ siteConfig: jest.fn() }))
jest.mock('@/lib/global', () => ({ useGlobal: () => ({ theme: 'simple' }) }))
jest.mock('@/lib/utils', () => ({ loadExternalResource: jest.fn() }))

const post = { id: 'demo', slug: 'post/demo', href: '/post/demo.html' }
const config = {
  COMMENT_TWIKOO_COUNT_ENABLE: true,
  COMMENT_TWIKOO_CDN_URL: '/twikoo.js',
  COMMENT_TWIKOO_ENV_ID: 'https://comments.example.com'
}

beforeEach(() => {
  jest.clearAllMocks()
  siteConfig.mockImplementation(key => config[key])
  useRouter.mockReturnValue({ locale: 'zh-CN', defaultLocale: 'zh-CN' })
  window.twikoo = { getCommentsCount: jest.fn() }
})

afterEach(() => {
  delete window.twikoo
})

it.each([
  ['/post/demo.html', '/post/demo.html'],
  ['/post/demo', '/post/demo'],
  ['/post/demo.html?ref=home#section', '/post/demo.html'],
  ['/post/中文', '/post/%E4%B8%AD%E6%96%87'],
  ['/post/%E4%B8%AD%E6%96%87', '/post/%E4%B8%AD%E6%96%87'],
  [undefined, '/post/demo']
])(
  'uses the same root-relative path for links and counts with href %s',
  async (href, path) => {
    const item = { ...post, href }
    const getCounts = window.twikoo.getCommentsCount
    getCounts.mockResolvedValue([{ url: path, count: 0 }])
    render(
      <>
        <TwikooCommentCount post={item} />
        <TwikooCommentCounter posts={[item]} />
      </>
    )

    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', path + '?target=comment')
    expect(
      new URL(link.getAttribute('href'), 'https://example.com/category/news')
        .pathname
    ).toBe(path)
    await waitFor(() => expect(link).toHaveTextContent('0'))
    expect(link).not.toHaveClass('hidden')
    expect(getCounts).toHaveBeenCalledWith({
      envId: config.COMMENT_TWIKOO_ENV_ID,
      urls: [path],
      includeReply: true
    })
    expect(item.slug).toBe(post.slug)
  }
)

it('does not render links or request counts for external or missing paths', () => {
  const posts = [
    { href: 'https://example.org/a' },
    { href: '//example.org/b' },
    { href: '#section' },
    {}
  ]
  render(
    <>
      {posts.map((item, i) => (
        <TwikooCommentCount key={i} post={item} />
      ))}
      <TwikooCommentCounter posts={posts} />
    </>
  )
  expect(screen.queryByRole('link')).toBeNull()
  expect(loadExternalResource).not.toHaveBeenCalled()
})

it('matches counts by path in a localized list, regardless of response order', async () => {
  useRouter.mockReturnValue({ locale: 'en', defaultLocale: 'zh-CN' })
  const posts = [post, { id: 'other', href: '/en/other' }]
  window.twikoo.getCommentsCount.mockResolvedValue([
    { url: '/en/other', count: 5 },
    { url: '/en/post/demo.html', count: 3 }
  ])
  render(
    <>
      {posts.map(item => (
        <TwikooCommentCount key={item.id} post={item} />
      ))}
      <TwikooCommentCounter posts={posts} />
    </>
  )
  expect(await screen.findByRole('link', { name: '3' })).toHaveAttribute(
    'href',
    '/en/post/demo.html?target=comment'
  )
  expect(screen.getByRole('link', { name: '5' })).toHaveAttribute(
    'href',
    '/en/other?target=comment'
  )
})

it('ignores a late count for a previous list after client-side navigation', async () => {
  let finishFirst
  const getCounts = window.twikoo.getCommentsCount
  getCounts.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        finishFirst = resolve
      })
  )
  getCounts.mockResolvedValueOnce([{ url: '/post/demo.html', count: 2 }])
  const first = Object.freeze({ ...post, href: '/post/demo' })
  const { rerender } = render(<TwikooCommentCounter />)
  rerender(<TwikooCommentCounter posts={[first]} />)
  await waitFor(() => expect(getCounts).toHaveBeenCalledTimes(1))
  rerender(
    <>
      <TwikooCommentCounter posts={[post]} />
      <TwikooCommentCount post={post} />
    </>
  )
  const link = screen.getByRole('link')
  await waitFor(() => expect(link).toHaveTextContent('2'))
  await act(async () => finishFirst([{ url: '/post/demo', count: 9 }]))
  expect(link).toHaveTextContent('2')
})
