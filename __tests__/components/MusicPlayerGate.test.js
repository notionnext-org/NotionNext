import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import ExternalPlugins from '@/components/ExternalPlugins'
import MusicPlayerGate from '@/components/MusicPlayerGate'
import Player from '@/components/Player'
import { siteConfig } from '@/lib/config'
import { loadExternalResource } from '@/lib/utils'
import { EndspacePlayer } from '@/themes/endspace/components/EndspacePlayer'

jest.mock('styled-jsx/style', () => () => null)
jest.mock('@/lib/config', () => ({ siteConfig: jest.fn() }))
jest.mock('@/lib/utils', () => ({
  isBrowser: true,
  loadExternalResource: jest.fn()
}))
jest.mock('@/lib/global', () => ({ useGlobal: () => ({}) }))
jest.mock('@/lib/db/notion/convertInnerUrl', () => ({
  convertInnerUrl: jest.fn()
}))

const loadButton = { name: '加载音乐播放器' }
const originalIdle = window.requestIdleCallback
const originalCancel = window.cancelIdleCallback
let config

beforeEach(() => {
  config = {
    MUSIC_PLAYER: true,
    MUSIC_PLAYER_VISIBLE: true,
    MUSIC_PLAYER_AUTO_PLAY: false,
    MUSIC_PLAYER_METING: true,
    MUSIC_PLAYER_LRC_TYPE: 0,
    MUSIC_PLAYER_CDN_URL: '/aplayer.js',
    MUSIC_PLAYER_METING_CDN_URL: '/meting.js',
    MUSIC_PLAYER_AUDIO_LIST: [{ name: 'Demo', cover: '/cover.jpg' }]
  }
  siteConfig.mockImplementation(
    (key, fallback, overrides) => overrides?.[key] ?? config[key] ?? fallback
  )
})

afterEach(() => {
  window.requestIdleCallback = originalIdle
  window.cancelIdleCallback = originalCancel
  jest.useRealTimers()
})

it.each([undefined, 'immediate', 'unknown', false])(
  'keeps the original loading behavior for %p',
  async strategy => {
    config.MUSIC_PLAYER_LOAD_STRATEGY = strategy
    const { container } = render(
      <MusicPlayerGate>
        <Player />
      </MusicPlayerGate>
    )
    expect(container.querySelector('meting-js')).toHaveAttribute(
      'preload',
      'auto'
    )
    expect(loadExternalResource).toHaveBeenCalledWith('/aplayer.js', 'js')
    await waitFor(() =>
      expect(loadExternalResource).toHaveBeenCalledWith('/meting.js', 'js')
    )
  }
)

it('defers the stylesheet, scripts and Meting element until the load button is used', async () => {
  config.MUSIC_PLAYER_LOAD_STRATEGY = 'interaction'
  const widget = () => (
    <MusicPlayerGate>
      <Player />
    </MusicPlayerGate>
  )
  const { container, rerender } = render(widget())
  fireEvent.click(document.body)
  expect(container.querySelector('link, meting-js')).toBeNull()
  expect(loadExternalResource).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', loadButton))
  await waitFor(() => expect(loadExternalResource).toHaveBeenCalledTimes(2))
  rerender(widget())
  expect(container.querySelector('link[rel="stylesheet"]')).toBeInTheDocument()
  expect(container.querySelectorAll('meting-js')).toHaveLength(1)
  expect(screen.queryByRole('button', loadButton)).toBeNull()
  expect(loadExternalResource).toHaveBeenCalledTimes(2)
})

it('uses the global plugin idle signal without scheduling a second callback', () => {
  config.MUSIC_PLAYER_LOAD_STRATEGY = 'idle'
  window.requestIdleCallback = jest.fn()
  const widget = ready => (
    <MusicPlayerGate pluginsIdle={ready}>Player</MusicPlayerGate>
  )
  const { rerender } = render(widget(false))
  expect(screen.queryByText('Player')).toBeNull()
  expect(window.requestIdleCallback).not.toHaveBeenCalled()
  rerender(widget(true))
  expect(screen.getByText('Player')).toBeInTheDocument()
})

it('keeps the native APlayer configuration and postpones autoplay until requested', async () => {
  config.MUSIC_PLAYER_LOAD_STRATEGY = 'interaction'
  config.MUSIC_PLAYER_METING = false
  config.MUSIC_PLAYER_AUTO_PLAY = true
  window.APlayer = jest.fn()
  try {
    render(
      <MusicPlayerGate>
        <Player />
      </MusicPlayerGate>
    )
    expect(window.APlayer).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', loadButton))
    await waitFor(() =>
      expect(window.APlayer).toHaveBeenCalledWith(
        expect.objectContaining({
          autoplay: true,
          audio: config.MUSIC_PLAYER_AUDIO_LIST
        })
      )
    )
    expect(loadExternalResource).toHaveBeenCalledTimes(1)
  } finally {
    delete window.APlayer
  }
})

it('observes the configured idle timeout and cancels pending work on unmount', () => {
  config.MUSIC_PLAYER_LOAD_STRATEGY = 'idle'
  window.requestIdleCallback = jest.fn(() => 42)
  window.cancelIdleCallback = jest.fn()
  const { unmount } = render(<MusicPlayerGate>Player</MusicPlayerGate>)
  expect(window.requestIdleCallback).toHaveBeenCalledWith(
    expect.any(Function),
    { timeout: 3000 }
  )
  expect(screen.queryByText('Player')).toBeNull()
  unmount()
  expect(window.cancelIdleCallback).toHaveBeenCalledWith(42)
})

it('falls back to a timer when idle callbacks are unavailable', () => {
  jest.useFakeTimers()
  window.requestIdleCallback = undefined
  config.MUSIC_PLAYER_LOAD_STRATEGY = 'idle'
  render(<MusicPlayerGate>Player</MusicPlayerGate>)
  act(() => jest.advanceTimersByTime(1999))
  expect(screen.queryByText('Player')).toBeNull()
  act(() => jest.advanceTimersByTime(1))
  expect(screen.getByText('Player')).toBeInTheDocument()
})

it('clears the fallback timer if the player disappears before idle', () => {
  jest.useFakeTimers()
  window.requestIdleCallback = undefined
  config.MUSIC_PLAYER_LOAD_STRATEGY = 'idle'
  const { unmount } = render(<MusicPlayerGate>Player</MusicPlayerGate>)
  unmount()
  expect(jest.getTimerCount()).toBe(0)
})

it('respects Notion overrides and the global, player and visibility switches', () => {
  const widget = overrides => (
    <ExternalPlugins
      NOTION_CONFIG={{
        MUSIC_PLAYER_LOAD_STRATEGY: 'interaction',
        ...overrides
      }}
    />
  )
  const { rerender } = render(widget({}))
  expect(screen.getByRole('button', loadButton)).toBeInTheDocument()
  for (const overrides of [
    { MUSIC_PLAYER: false },
    { DISABLE_PLUGIN: true },
    { MUSIC_PLAYER_VISIBLE: false }
  ]) {
    rerender(widget(overrides))
    expect(screen.queryByRole('button', loadButton)).toBeNull()
  }
})

it('keeps the Endspace cover and native audio independent of the global player', () => {
  config.MUSIC_PLAYER_LOAD_STRATEGY = 'interaction'
  const audio = jest.spyOn(window, 'Audio')
  jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
  const { container } = render(
    <>
      <MusicPlayerGate>
        <Player />
      </MusicPlayerGate>
      <EndspacePlayer isExpanded />
    </>
  )
  expect(audio).not.toHaveBeenCalled()
  expect(container.querySelector('img')).toBeNull()
  fireEvent.click(screen.getAllByRole('button', loadButton)[1])
  expect(audio).toHaveBeenCalledTimes(1)
  expect(container.querySelector('img')).toHaveAttribute('src', '/cover.jpg')
  expect(loadExternalResource).not.toHaveBeenCalled()
})
