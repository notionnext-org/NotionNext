import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { siteConfig } from '@/lib/config'
import InteractionSounds from '@/themes/endspace/components/InteractionSounds'
import FloatingControls from '@/themes/endspace/components/FloatingControls'

jest.mock('@/lib/config', () => ({ siteConfig: jest.fn() }))
jest.mock('notion-utils', () => ({ uuidToId: id => id }))
jest.mock('@/themes/endspace/components/SideBar', () => ({
  SideBar: () => null
}))

const originalAudioContext = window.AudioContext
const storageKey = 'endspace:interaction-sounds'
const toggle = () => screen.getByRole('button', { name: '交互音效' })
const logs = () => screen.getByRole('button', { name: 'Recent Logs' })
const renderTheme = () =>
  render(
    <InteractionSounds>
      <a href='#post'>
        <span>Article</span>
      </a>
      <div id='article-wrapper'>
        <a href='#note'>Footnote</a>
      </div>
      <a href='#menu' data-menu-link=''>Menu</a>
      <a href='#current' data-menu-link='' aria-current='page'>Current</a>
      <FloatingControls />
    </InteractionSounds>
  )

let context
const recording = {
  ok: true,
  arrayBuffer: () => Promise.resolve(new ArrayBuffer(16))
}
const waitForPlays = count =>
  waitFor(() => expect(context.createBufferSource).toHaveBeenCalledTimes(count))

beforeEach(() => {
  siteConfig.mockImplementation((key, fallback) => fallback)
  global.fetch.mockResolvedValue(recording)
  context = {
    state: 'running',
    decodeAudioData: jest.fn().mockResolvedValue({ duration: 1.2 }),
    createBufferSource: jest.fn(() => ({
      connect: jest.fn(),
      start: jest.fn()
    })),
    close: jest.fn().mockResolvedValue()
  }
  window.AudioContext = jest.fn(() => context)
})

afterEach(() => {
  global.fetch.mockReset()
  window.AudioContext = originalAudioContext
  localStorage.removeItem(storageKey)
  jest.restoreAllMocks()
})

it('plays distinct slices of one recording and limits rapid repeats', async () => {
  const clock = jest.spyOn(performance, 'now').mockReturnValue(0)
  const { unmount } = renderTheme()
  const article = screen.getByText('Article')
  fireEvent.mouseOver(article)
  fireEvent.click(screen.getByText('Footnote'))
  fireEvent.click(article, { ctrlKey: true })
  expect(window.AudioContext).not.toHaveBeenCalled()
  fireEvent.click(article)
  fireEvent.click(article)
  await waitForPlays(1)
  clock.mockReturnValue(200)
  fireEvent.click(logs())
  await waitForPlays(2)
  clock.mockReturnValue(400)
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  await waitForPlays(3)
  clock.mockReturnValue(600)
  fireEvent.click(screen.getByText('Current'))
  fireEvent.click(screen.getByText('Menu'))
  await waitForPlays(4)
  const sources = context.createBufferSource.mock.results.map(r => r.value)
  expect(sources).toHaveLength(4)
  expect(sources.map(source => source.start.mock.calls[0])).toEqual([
    [0, 0, 0.3],
    [0, 0.3, 0.3],
    [0, 0.6, 0.3],
    [0, 0.9, 0.3]
  ])
  expect(sources[3].buffer).toBe(sources[0].buffer)
  expect(global.fetch).toHaveBeenCalledTimes(1)
  expect(context.decodeAudioData).toHaveBeenCalledTimes(1)
  expect(window.AudioContext).toHaveBeenCalledTimes(1)
  unmount()
  expect(context.close).toHaveBeenCalledTimes(1)
})

it('remembers mute and only previews the sound when re-enabled', async () => {
  const { unmount } = renderTheme()
  fireEvent.click(toggle())
  unmount()
  global.fetch.mockClear()
  renderTheme()
  expect(global.fetch).not.toHaveBeenCalled()
  expect(toggle()).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(logs())
  expect(window.AudioContext).not.toHaveBeenCalled()
  fireEvent.click(toggle())
  await waitForPlays(1)
  expect(toggle()).toHaveAttribute('aria-pressed', 'true')
})

it('drops a pending sound when the listener mutes during loading', async () => {
  let finish
  global.fetch.mockReturnValueOnce(
    new Promise(resolve => {
      finish = resolve
    })
  )
  renderTheme()
  fireEvent.click(logs())
  fireEvent.click(toggle())
  finish(recording)
  await waitFor(() => expect(context.decodeAudioData).toHaveBeenCalled())
  expect(context.createBufferSource).not.toHaveBeenCalled()
})

it('keeps navigation usable if the recording is unavailable', async () => {
  global.fetch.mockRejectedValueOnce(new Error('offline'))
  renderTheme()
  fireEvent.click(logs())
  expect(
    await screen.findByRole('button', { name: 'Close' })
  ).toBeInTheDocument()
  expect(context.createBufferSource).not.toHaveBeenCalled()
})

it('keeps controls usable when audio is unavailable or disabled by the site', () => {
  window.AudioContext = undefined
  const { unmount } = renderTheme()
  fireEvent.click(logs())
  expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
  unmount()
  siteConfig.mockReturnValue(false)
  renderTheme()
  expect(screen.queryByRole('button', { name: '交互音效' })).toBeNull()
})
