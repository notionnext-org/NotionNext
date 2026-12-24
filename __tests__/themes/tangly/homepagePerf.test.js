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

describe('tangly theme homepage v3 60fps cinematic motion guardrails', () => {
  it('blocks heavy GPU filters and transition:all while keeping all 8 lightweight animations', () => {
    const indexSrc = readThemeCode('index.js')
    const posterStyleSrc = readThemeCode('poster-style.js')
    const styleSrc = readThemeCode('style.js')
    const canvasSrc = readThemeCode('components/PosterCanvas.js')
    const cursorSrc = readThemeCode('components/CursorGlow.js')
    const spotSrc = readThemeCode('components/SpotlightTiltCard.js')
    const smoothSrc = readThemeCode('components/SmoothScroll.js')
    const aiStageSrc = readThemeCode('components/AiCenterStage.js')

    // Heavy patterns remain strictly banned
    expect(indexSrc).not.toMatch(/gsap|ScrollTrigger|useGsap|CursorGlow|<canvas/i)
    expect(aiStageSrc).not.toMatch(
      /gsap|ScrollTrigger|<canvas|backdrop-filter|mix-blend-mode|filter\s*:\s*blur\(|will-change|transition\s*:\s*all\b/i
    )
    expect(aiStageSrc).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(posterStyleSrc).not.toMatch(
      /feTurbulence|mix-blend-mode|backdrop-filter|filter\s*:\s*blur\(|will-change|transition\s*:\s*all\b/i
    )
    expect(styleSrc).not.toMatch(/backdrop-filter|filter\s*:\s*blur\(|transition\s*:\s*all\b/i)
    expect(canvasSrc).not.toMatch(/<canvas|requestAnimationFrame|feTurbulence|tangly-poster-noise/i)
    expect(cursorSrc).not.toMatch(/requestAnimationFrame|mix-blend-mode|tangly-cursor-glow/i)
    // Ensure spotlight card avoids inherited CSS variables on parent
    expect(spotSrc).not.toMatch(/setProperty\s*\(\s*['"]--spot/)
    // Ensure smooth scroll respects reduced motion & stops rAF when settled
    expect(smoothSrc).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(smoothSrc).toMatch(/cancelAnimationFrame/)

    // Key v3/v5 animations, palette presets & accessibility toggle present
    expect(posterStyleSrc).toMatch(/tangly-mask-slide-up/)
    expect(posterStyleSrc).toMatch(/tangly-marquee-loop/)
    expect(posterStyleSrc).toMatch(/tangly-btn-shimmer/)
    expect(posterStyleSrc).not.toMatch(/position:\s*sticky/)
    expect(posterStyleSrc).toMatch(/justify-content:\s*center/)
    // Static visual-consistency guardrails: prevent hardcoded legacy dark/orange leaks
    expect(posterStyleSrc).not.toMatch(
      /#101218|#ffb191|#ff5a1f|#07070a|#0f1016|rgba\(\s*10\s*,\s*11\s*,\s*14|rgba\(\s*12\s*,\s*13\s*,\s*18/i
    )
    expect(indexSrc).not.toMatch(
      /#101218|#ffb191|#ff5a1f|#07070a|#0f1016|rgba\(\s*255\s*,\s*90\s*,\s*31/i
    )
    expect(aiStageSrc).not.toMatch(/preserveAspectRatio=['"]xMidYMid meet['"]/)
    expect(posterStyleSrc).toMatch(/tangly-lab-fade-right/)
    expect(posterStyleSrc).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(indexSrc).toMatch(/TANGLY_MOTION_LEVEL/)
    expect(indexSrc).toMatch(/data-palette/)
    const palettesSrc = readThemeCode('palettes.js')
    expect(palettesSrc).toMatch(/editorial/)
    expect(palettesSrc).toMatch(/graphite/)
    expect(palettesSrc).toMatch(/forest/)
    expect(palettesSrc).toMatch(/swiss/)
  })

  it('renders all five homepage sections, marquee, tilt cards, counters, and lazy covers', () => {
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
    expect(screen.getAllByText('AI 游戏原型实验')).toHaveLength(2)

    expect(container.querySelector('canvas')).toBeNull()
    expect(container.querySelector('.tangly-poster-noise')).toBeNull()
    expect(container.querySelector('.tangly-cursor-glow')).toBeNull()
    expect(container.querySelector('.lazy-image-placeholder')).toBeNull()
    expect(container.querySelectorAll('.tangly-reveal-mask').length).toBeGreaterThanOrEqual(2)
    expect(container.querySelectorAll('.tangly-kinetic-track').length).toBe(1)
    expect(container.querySelectorAll('.tangly-live-card').length).toBe(1)
    expect(container.querySelector('#paradigm')).not.toBeNull()
    expect(container.querySelectorAll('.tangly-chaos-chip').length).toBe(6)
    expect(container.querySelectorAll('.tangly-galaxy-node').length).toBe(6)
    expect(container.querySelectorAll('.tangly-pipeline-card').length).toBe(4)
    expect(container.querySelector('.tangly-division-strip')).toHaveTextContent('写代码')
    fireEvent.click(screen.getByRole('button', { name: /写内容/ }))
    expect(container.querySelector('.tangly-division-strip')).toHaveTextContent('写内容')
    expect(container.querySelector('.tangly-division-strip')).toHaveTextContent('调研热点')
    expect(container.querySelectorAll('.tangly-bento-card').length).toBe(5)
    expect(container.querySelectorAll('.tangly-spot-card').length).toBe(9)
    expect(container.querySelectorAll('.tangly-lab-progress-bar').length).toBe(1)
    expect(container.querySelectorAll('.tangly-orb').length).toBe(2)
    expect(screen.getByRole('button', { name: /复制邮箱/ })).toBeInTheDocument()

    const coverImg = container.querySelector('img[alt="AI 游戏原型实验"]')
    expect(coverImg).not.toBeNull()
    expect(coverImg).toHaveAttribute('loading', 'lazy')
    expect(coverImg).toHaveAttribute('decoding', 'async')

    fireEvent.error(coverImg)
    expect(container.querySelector('img[alt="AI 游戏原型实验"]')).toBeNull()
  })
})
