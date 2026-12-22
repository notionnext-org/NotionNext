import { render } from '@testing-library/react'
import { getLayoutLoading } from '@/themes/theme'

describe('getLayoutLoading', () => {
  it('renders a dark cinematic skeleton for tangly index without magazine warm paper', () => {
    const Loading = getLayoutLoading('tangly', 'LayoutIndex')
    const { container } = render(<Loading />)
    const root = container.firstChild

    expect(root).toHaveAttribute('data-loading-theme', 'tangly')
    expect(root).toHaveAttribute('data-loading-layout', 'LayoutIndex')
    expect(root.className).toContain('bg-[#07070a]')
    expect(container.innerHTML).not.toContain('bg-[#f6f6f1]')
    expect(container.innerHTML).not.toContain('bg-gray-200')
    expect(container.innerHTML).not.toContain('max-w-screen-3xl')
  })

  it('renders a dark editorial reading skeleton for tangly inner pages', () => {
    const Loading = getLayoutLoading('tangly', 'LayoutSlug')
    const { container } = render(<Loading />)
    const root = container.firstChild

    expect(root).toHaveAttribute('data-loading-theme', 'tangly')
    expect(root).toHaveAttribute('data-loading-layout', 'page')
    expect(root.className).toContain('bg-[#07070a]')
    expect(container.innerHTML).not.toContain('bg-[#f6f6f1]')
  })

  it('renders dual-mode warm paper / dark skeleton for editorial index', () => {
    const Loading = getLayoutLoading('editorial', 'LayoutIndex')
    const { container } = render(<Loading />)
    const root = container.firstChild

    expect(root).toHaveAttribute('data-loading-theme', 'editorial')
    expect(root.className).toContain('bg-[#f7f6f3]')
    expect(root.className).toContain('dark:bg-[#07070a]')
  })

  it('preserves the magazine skeleton for magzine', () => {
    const Loading = getLayoutLoading('magzine', 'LayoutIndex')
    const { container } = render(<Loading />)
    const root = container.firstChild

    expect(root).toHaveAttribute('data-loading-theme', 'magzine')
    expect(root).toHaveAttribute('data-loading-layout', 'LayoutIndex')
    expect(root.className).toContain('bg-[#f6f6f1]')
  })

  it('uses a transparent inheriting fallback for other themes', () => {
    const Loading = getLayoutLoading('simple', 'LayoutIndex')
    const { container } = render(<Loading />)
    const root = container.firstChild

    expect(root).toHaveAttribute('data-loading-theme', 'default')
    expect(root.className).toContain('bg-transparent')
    expect(container.innerHTML).not.toContain('bg-[#f6f6f1]')
  })

  it('normalizes comma-separated multi-theme config strings', () => {
    const Loading = getLayoutLoading('tangly,magzine', 'LayoutIndex')
    const { container } = render(<Loading />)

    expect(container.firstChild).toHaveAttribute('data-loading-theme', 'tangly')
  })
})
