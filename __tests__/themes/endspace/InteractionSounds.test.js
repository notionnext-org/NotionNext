import { fireEvent, render, screen } from '@testing-library/react'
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
      <FloatingControls />
    </InteractionSounds>
  )

let context
beforeEach(() => {
  siteConfig.mockImplementation((key, fallback) => fallback)
  const param = {
    setValueAtTime: jest.fn(),
    linearRampToValueAtTime: jest.fn(),
    exponentialRampToValueAtTime: jest.fn()
  }
  context = {
    state: 'running',
    currentTime: 0,
    createOscillator: jest.fn(() => ({
      frequency: param,
      connect: target => target,
      start: jest.fn(),
      stop: jest.fn()
    })),
    createGain: () => ({ gain: param, connect: jest.fn() }),
    close: jest.fn().mockResolvedValue()
  }
  window.AudioContext = jest.fn(() => context)
})

afterEach(() => {
  window.AudioContext = originalAudioContext
  localStorage.removeItem(storageKey)
  jest.restoreAllMocks()
})

it('only plays for intentional navigation and limits rapid repeats', () => {
  const clock = jest.spyOn(performance, 'now').mockReturnValue(0)
  const { unmount } = renderTheme()
  const article = screen.getByText('Article')
  fireEvent.mouseOver(article)
  fireEvent.click(screen.getByText('Footnote'))
  fireEvent.click(article, { ctrlKey: true })
  expect(window.AudioContext).not.toHaveBeenCalled()
  fireEvent.click(article)
  fireEvent.click(article)
  expect(context.createOscillator).toHaveBeenCalledTimes(1)
  clock.mockReturnValue(200)
  fireEvent.click(logs())
  clock.mockReturnValue(400)
  fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  expect(context.createOscillator).toHaveBeenCalledTimes(5)
  expect(window.AudioContext).toHaveBeenCalledTimes(1)
  unmount()
  expect(context.close).toHaveBeenCalledTimes(1)
})

it('remembers mute and only previews the sound when re-enabled', () => {
  const { unmount } = renderTheme()
  fireEvent.click(toggle())
  unmount()
  renderTheme()
  expect(toggle()).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(logs())
  expect(window.AudioContext).not.toHaveBeenCalled()
  fireEvent.click(toggle())
  expect(toggle()).toHaveAttribute('aria-pressed', 'true')
  expect(context.createOscillator).toHaveBeenCalledTimes(2)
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
