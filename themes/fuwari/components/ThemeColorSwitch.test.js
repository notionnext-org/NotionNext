import { fireEvent, render, screen } from '@testing-library/react'
import { getGlobalSnapshot } from '@/lib/global'
import { LayoutBase } from '@/themes/fuwari'

jest.mock('@/themes/fuwari/components/Toc', () => () => null)
jest.mock('@/components/NotionPage', () => () => null)
jest.mock('@/components/ShareBar', () => () => null)
jest.mock('@/lib/global', () => ({ getGlobalSnapshot: jest.fn(), useGlobal: () => ({}) }))
jest.mock('@/themes/fuwari/style', () => ({ Style: () => null }))

function layout(fixed, hue = 215) {
  getGlobalSnapshot.mockReturnValue({
    NOTION_CONFIG: { FUWARI_THEME_COLOR_FIXED: fixed, FUWARI_THEME_COLOR_HUE: hue }
  })
  return <LayoutBase post={{ fullWidth: true }} />
}

function renderLayout(fixed) {
  const { container, unmount, rerender } = render(layout(fixed))
  return { root: container.querySelector('#theme-fuwari'), unmount, rerender }
}

// jsdom does not resolve custom properties through var().
function primary(root) {
  return root.style.getPropertyValue('--fuwari-primary') ||
    root.style.getPropertyValue('--fuwari-default-primary')
}

afterEach(() => localStorage.removeItem('fuwari-theme-hue'))

it('keeps the configured hue on the surviving fixed layout', () => {
  localStorage.setItem('fuwari-theme-hue', '120')
  const first = renderLayout(true)
  const { root } = renderLayout(true)
  first.unmount()

  expect(root.querySelector('[data-fuwari-palette-trigger]')).toBeNull()
  expect(primary(root)).toBe('#4c90f0')
  expect(root.style.getPropertyValue('--fuwari-default-primary-soft')).toBe('hsla(215, 85%, 62%, 0.14)')
})

it('restores and changes the editable hue only on its own root', () => {
  const first = renderLayout(false)
  localStorage.setItem('fuwari-theme-hue', '120')
  const { root } = renderLayout(false)
  expect(primary(root)).toBe('#4cf04c')

  fireEvent.click(root.querySelector('[data-fuwari-palette-trigger]'))
  fireEvent.change(screen.getByRole('slider'), { target: { value: '125' } })
  expect(primary(root)).toBe('#4cf059')
  expect(primary(first.root)).toBe('#4c90f0')
  expect(localStorage.getItem('fuwari-theme-hue')).toBe('125')
})

it('keeps the footer statistics outside paragraphs', () => {
  const { root } = renderLayout(true)
  const stats = root.querySelector('footer .busuanzi_value_site_pv')
  expect(stats.closest('p')).toBeNull()
})

it.each([
  [true, 215, '#4c90f0'],
  [false, 220, '#4cf04c']
])('updates the same root when navigating to fixed=%s hue=%i', (fixed, hue, expected) => {
  localStorage.setItem('fuwari-theme-hue', '120')
  const { root, rerender } = renderLayout(false)
  expect(primary(root)).toBe('#4cf04c')

  rerender(layout(fixed, hue))
  expect(document.querySelector('#theme-fuwari')).toBe(root)
  expect(primary(root)).toBe(expected)
  expect(localStorage.getItem('fuwari-theme-hue')).toBe('120')
})
