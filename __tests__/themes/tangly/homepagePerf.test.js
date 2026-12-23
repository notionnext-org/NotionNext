import fs from 'node:fs'
import path from 'node:path'
import { fireEvent, render, screen } from '@testing-library/react'
import { LayoutIndex } from '@/themes/tangly'

jest.mock('@/lib/config', () => ({
  siteConfig: jest.fn((key, fallback, extendConfig) => {
    if (key === 'TANGLY_POSTER_BLOG_RSS') return ''
    if (extendConfig && Object.prototype.hasOwnProperty.call(extendConfig, key)) {
      return extendConfig[key]
    }
    return fallback
  })
}))

jest.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/', asPath: '/' })
}))

jest.mock('@/components/SmartLink', () => {
  return function MockSmartLink({ href, children, ...rest }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    )
  }
})

jest.mock('@/components/NotionPage', () => () => null)
jest.mock('@/components/ShareBar', () => () => null)
jest.mock('@/components/Comment', () => () => null)
jest.mock('@/themes/tangly/poster-style', () => () => null)
jest.mock('@/themes/tangly/style', () => () => null)
jest.mock('@/components/LazyImage', () => {
  return function MockLazyImage(props) {
    return (
      <img
        {...props}
        alt={props.alt || ''}
        className={`${props.className || ''} lazy-image-placeholder`}
      />
    )
  }
})

const themeDir = path.join(process.cwd(), 'themes', 'tangly')
const readThemeCode = rel =>
  fs
    .readFileSync(path.join(themeDir, rel), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1')

describe('tangly theme homepage performance guardrails', () => {
  it('blocks heavy runtime animation and GPU filter regressions in source files', () => {
    const indexSrc = readThemeCode('index.js')
    const posterStyleSrc = readThemeCode('poster-style.js')
    const styleSrc = readThemeCode('style.js')
    const canvasSrc = readThemeCode('components/PosterCanvas.js')
    const cursorSrc = readThemeCode('components/CursorGlow.js')
    const magneticSrc = readThemeCode('components/MagneticButton.js')
    const splitSrc = readThemeCode('components/SplitReveal.js')

    expect(indexSrc).not.toMatch(/gsap|ScrollTrigger|useGsap|CursorGlow|<canvas/i)
    expect(posterStyleSrc).not.toMatch(
      /feTurbulence|mix-blend-mode|backdrop-filter|will-change|@keyframes|\banimation\s*:/i
    )
    expect(styleSrc).not.toMatch(/backdrop-filter|filter\s*:\s*blur\(/i)

    expect(canvasSrc).not.toMatch(/<canvas|requestAnimationFrame|feTurbulence|tangly-poster-noise/i)
    expect(cursorSrc).not.toMatch(/requestAnimationFrame|mix-blend-mode|tangly-cursor-glow/i)
    expect(magneticSrc).not.toMatch(/getBoundingClientRect|onPointerMove|will-change/i)
    expect(splitSrc).not.toMatch(/tangly-char-mask|tangly-char|will-change/i)
  })

  it('renders all five homepage sections without heavy DOM wrappers or canvas', () => {
    const samplePosts = [
      {
        id: 'exp-1',
        slug: 'ai-game-prototype',
        title: 'AI 游戏原型实验',
        summary: '一次最小可验证原型记录',
        category: 'AI实验',
        publishDay: '2026-12-01',
        pageCover: 'https://example.com/cover.jpg'
      }
    ]

    const { container } = render(<LayoutIndex posts={samplePosts} />)

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      '在 AI 时代，'
    )
    expect(screen.getByText('实验进行中')).toBeInTheDocument()
    expect(screen.getByText('最近的思考')).toBeInTheDocument()
    expect(screen.getByText('AI 游戏原型实验')).toBeInTheDocument()

    expect(container.querySelector('canvas')).toBeNull()
    expect(container.querySelector('.tangly-poster-noise')).toBeNull()
    expect(container.querySelector('.tangly-cursor-glow')).toBeNull()
    expect(container.querySelector('.tangly-char-mask')).toBeNull()
    expect(container.querySelector('.lazy-image-placeholder')).toBeNull()

    const coverImg = container.querySelector('img[alt="AI 游戏原型实验"]')
    expect(coverImg).not.toBeNull()
    expect(coverImg).toHaveAttribute('loading', 'lazy')
    expect(coverImg).toHaveAttribute('decoding', 'async')

    fireEvent.error(coverImg)
    expect(container.querySelector('img[alt="AI 游戏原型实验"]')).toBeNull()
  })
})
