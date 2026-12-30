import Comment from '@/components/Comment'
import LazyImage from '@/components/LazyImage'
import NotionPage from '@/components/NotionPage'
import ShareBar from '@/components/ShareBar'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import AiCenterStage from './components/AiCenterStage'
import ArticleToc from './components/ArticleToc'
import CountUp from './components/CountUp'
import MagneticButton from './components/MagneticButton'
import PosterCanvas from './components/PosterCanvas'
import SmoothScroll from './components/SmoothScroll'
import SplitReveal from './components/SplitReveal'
import SpotlightTiltCard from './components/SpotlightTiltCard'
import CONFIG from './config'
import { PALETTE_LIST, resolvePaletteId } from './palettes'
import PosterStyle from './poster-style'
import Style from './style'

const c = key => siteConfig(key, CONFIG[key], CONFIG)

const splitItems = key =>
  String(c(key) || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)

const siteName = () =>
  c('TANGLY_NAME') || siteConfig('AUTHOR') || siteConfig('TITLE') || 'Tangly1024'

const isExternal = href => typeof href === 'string' && /^https?:\/\//.test(href)

const getPostHref = post => post?.href || (post?.slug ? `/${post.slug}` : '#')

const parseQuestion = raw => {
  const [question = '', note = ''] = raw.split('|').map(part => part.trim())
  return { question, note }
}

const parseNowItem = raw => {
  const [title = '', stage = '进行中', detail = ''] = raw
    .split('|')
    .map(part => part.trim())
  return { title, stage, detail }
}

const CopyEmailButton = ({ email }) => {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  if (!email) return null

  const onCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(email)
      } else {
        const input = document.createElement('input')
        input.value = email
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
      }
      setCopied(true)
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(() => setCopied(false), 2000)
    } catch {
      window.location.href = `mailto:${email}`
    }
  }

  return (
    <button
      type='button'
      onClick={() => {
        void onCopy()
      }}
      aria-live='polite'
      className={`tangly-connect-pill ${copied ? 'is-copied' : ''}`}
    >
      <span>{copied ? '已复制邮箱 ✓' : `复制邮箱 · ${email}`}</span>
    </button>
  )
}

const parseRssDate = raw => {
  if (!raw) return '近期'
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return '近期'
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`
}

const stripHtmlSummary = (raw, maxLen = 120) => {
  if (!raw) return ''
  const plain = String(raw)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim()
  if (plain.length <= maxLen) return plain
  return `${plain.slice(0, maxLen)}…`
}

const parseRssItems = (xmlText, blogBaseUrl) => {
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml')
  const items = Array.from(doc.querySelectorAll('item')).slice(0, 6)
  const base = String(blogBaseUrl || 'https://blog.tangly1024.com').replace(
    /\/$/,
    ''
  )

  return items
    .map((item, idx) => {
      const title = item.querySelector('title')?.textContent?.trim() || ''
      let link = item.querySelector('link')?.textContent?.trim() || ''
      if (link.startsWith('/')) link = `${base}${link}`
      const pubDate = parseRssDate(
        item.querySelector('pubDate')?.textContent?.trim()
      )
      const descRaw =
        item.querySelector('description')?.textContent ||
        item.getElementsByTagName('content:encoded')[0]?.textContent ||
        item.getElementsByTagNameNS(
          'http://purl.org/rss/1.0/modules/content/',
          'encoded'
        )[0]?.textContent ||
        ''
      const summary = stripHtmlSummary(descRaw, 120)
      return {
        id: link || `rss-${idx}`,
        title,
        link: link || base,
        pubDate,
        summary
      }
    })
    .filter(item => Boolean(item.title))
}

const FALLBACK_GRADIENTS = [
  'linear-gradient(135deg, var(--p-accent-soft) 0%, var(--p-band-bg) 100%)',
  'linear-gradient(135deg, var(--p-band-bg) 0%, var(--p-accent-soft) 100%)',
  'linear-gradient(160deg, var(--p-surface-elevated) 0%, var(--p-band-bg) 100%)',
  'linear-gradient(125deg, var(--p-band-bg) 0%, var(--p-surface-elevated) 100%)'
]

/* ------------------------------------------------------------------ *
 * 顶栏与基础件
 * ------------------------------------------------------------------ */

const SiteHeader = ({ palette, onSelectPalette }) => {
  const router = useRouter()
  const isHome = router.pathname === '/'
  const prefix = isHome ? '' : '/'
  const [scrolled, setScrolled] = useState(false)
  const scrolledRef = useRef(false)
  const showSwitcher = Boolean(c('TANGLY_SHOW_PALETTE_SWITCHER'))

  useEffect(() => {
    if (!isHome || typeof window === 'undefined') {
      scrolledRef.current = false
      setScrolled(false)
      return
    }
    const update = () => {
      const next = window.scrollY > 40
      if (next !== scrolledRef.current) {
        scrolledRef.current = next
        setScrolled(next)
      }
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [isHome])

  return (
    <header
      className={`tangly-header ${isHome ? 'is-overlay' : ''} ${isHome && scrolled ? 'is-scrolled' : ''}`}
    >
      <div className='tangly-container flex h-16 items-center justify-between gap-4'>
        <div className='flex items-center gap-6'>
          <SmartLink
            href='/'
            className='tangly-brand-name tangly-serif text-base font-bold tracking-tight whitespace-nowrap'
          >
            {siteName()}
          </SmartLink>

          <nav
            aria-label='主导航'
            className='hidden items-center gap-5 text-sm md:flex'
          >
            {[
              [`${prefix}#paradigm`, '理念'],
              [`${prefix}#questions`, '问题'],
              [`${prefix}#lab`, '实验'],
              [`${prefix}#writing`, '思考'],
              [`${prefix}#contact`, '联系'],
              ['/archive', '归档']
            ].map(([href, label]) => (
              <SmartLink key={href} href={href} className='tangly-nav-link'>
                {label}
              </SmartLink>
            ))}
          </nav>
        </div>

        <div className='flex items-center gap-3'>
          <nav
            aria-label='移动端导航'
            className='flex items-center gap-3.5 text-xs md:hidden'
          >
            <SmartLink
              href={`${prefix}#lab`}
              className='tangly-nav-link whitespace-nowrap'
            >
              实验
            </SmartLink>
            <SmartLink
              href={c('TANGLY_POSTER_BLOG_URL') || 'https://blog.tangly1024.com'}
              className='tangly-nav-link whitespace-nowrap'
            >
              博客↗
            </SmartLink>
            <SmartLink
              href='/archive'
              className='tangly-nav-link whitespace-nowrap'
            >
              归档
            </SmartLink>
          </nav>
          {showSwitcher && (
            <div
              className='tangly-palette-dots'
              role='group'
              aria-label='切换配色预设'
            >
              {PALETTE_LIST.map(p => (
                <button
                  key={p.id}
                  type='button'
                  title={p.label}
                  aria-label={`配色：${p.label}`}
                  aria-pressed={palette === p.id}
                  onClick={() => onSelectPalette?.(p.id)}
                  style={{
                    background: `linear-gradient(135deg, ${p.swatch} 52%, ${p.swatchAccent} 52%)`
                  }}
                  className={`tangly-palette-dot ${palette === p.id ? 'is-active' : ''}`}
                />
              ))}
            </div>
          )}
          {c('TANGLY_STATUS_TEXT') && (
            <span className='tangly-status-pill hidden sm:inline-flex'>
              <span className='tangly-status-dot' aria-hidden='true' />
              {c('TANGLY_STATUS_TEXT')}
            </span>
          )}
        </div>
      </div>
    </header>
  )
}

const EmptyState = ({ title = '暂无内容' }) => (
  <div className='tangly-muted rounded-lg border border-dashed border-[var(--tangly-hairline)] p-8 text-center text-sm'>
    {title}
  </div>
)

const ExpCoverImage = ({ src, alt }) => {
  const [failed, setFailed] = useState(false)
  if (!src || failed || String(src).includes('bg_image')) return null
  return (
    <img
      src={src}
      alt={alt}
      loading='lazy'
      decoding='async'
      onError={() => setFailed(true)}
      className='h-full w-full object-cover'
    />
  )
}

/* ------------------------------------------------------------------ *
 * 电影级 60fps 首页（8 项合成器动画：惯性滚轮 / 遮罩升起 / 双光场 / 跑马灯 /
 * 滚动文字点亮 / 3D 卡片立起与聚光微倾 / 长廊推镜与进度 / 数字计数与幕启）
 * ------------------------------------------------------------------ */

const clamp01 = val => Math.max(0, Math.min(1, val))
const easeOutCubic = t => 1 - Math.pow(1 - t, 3)

const LayoutIndex = props => {
  const posterRef = useRef(null)
  const heroRef = useRef(null)
  const heroBgRef = useRef(null)
  const heroLeftRef = useRef(null)
  const heroRightRef = useRef(null)
  const marqueeScrollRef = useRef(null)
  const progressBarRef = useRef(null)
  const trackRef = useRef(null)
  const labProgressRef = useRef(null)
  const outroRef = useRef(null)
  const outroGlowRef = useRef(null)

  const motionLevel = String(c('TANGLY_MOTION_LEVEL') || 'full').toLowerCase()
  const isMotionOff = motionLevel === 'off'
  const isMotionFull = motionLevel === 'full'

  const scrollLab = delta => {
    if (!trackRef.current) return
    trackRef.current.scrollBy({ left: delta, behavior: 'smooth' })
  }

  const posts = props?.posts || []
  const labPosts = posts.slice(0, 6)
  const [blogPosts, setBlogPosts] = useState(null)
  const rssUrl = c('TANGLY_POSTER_BLOG_RSS')
  const blogUrl = c('TANGLY_POSTER_BLOG_URL')
  const questions = splitItems('TANGLY_POSTER_QUESTIONS')
    .map(parseQuestion)
    .slice(0, 3)
  const marqueeItems = splitItems('TANGLY_MARQUEE_ITEMS')
  const nowItems = splitItems('TANGLY_NOW_ITEMS')
    .map(parseNowItem)
    .slice(0, 4)
  const toolkitItems = splitItems('TANGLY_TOOLKIT_ITEMS')
  const flagshipTags = splitItems('TANGLY_FLAGSHIP_TAGS')
  const livePosts = posts.slice(0, 3)
  const docsUrl = c('TANGLY_DOCS_URL')
  const rssLink = c('TANGLY_RSS_URL')
  const githubUrl = c('TANGLY_GITHUB_URL')
  const contactEmail = siteConfig('CONTACT_EMAIL') || c('TANGLY_EMAIL')

  // 统一超轻 rAF 滚动管线：直接写入 DOM transform/opacity，绝对零 setState
  useEffect(() => {
    if (typeof window === 'undefined' || isMotionOff) return
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false

    const bentoCards = Array.from(
      posterRef.current?.querySelectorAll('.tangly-bento-card') || []
    )
    const qCards = Array.from(
      posterRef.current?.querySelectorAll('.tangly-q-card') || []
    )
    const expCards = Array.from(
      posterRef.current?.querySelectorAll('.tangly-exp-card') || []
    )
    const scrubEls = Array.from(
      posterRef.current?.querySelectorAll('.tangly-scrub-text') || []
    )
    const writingRows = Array.from(
      posterRef.current?.querySelectorAll('.tangly-w-row') || []
    )

    if (reduced) {
      scrubEls.forEach(el => {
        el.style.opacity = '1'
      })
      if (outroGlowRef.current) {
        outroGlowRef.current.style.opacity = '1'
        outroGlowRef.current.style.transform = 'translate3d(-50%, 0, 0) scale(1)'
      }
      return
    }

    let rafId = 0

    const updateFrame = () => {
      rafId = 0
      const vh = window.innerHeight || 900
      const scrollY = window.scrollY
      const docHeight = document.documentElement.scrollHeight - vh

      // 1. 顶部全局进度条
      if (progressBarRef.current) {
        const totalProg = docHeight <= 0 ? 0 : clamp01(scrollY / docHeight)
        progressBarRef.current.style.transform = `scaleX(${totalProg.toFixed(4)})`
      }

      // 2. Hero 大尺度分层景深（光场深推 + 左标题左飞上移 + 右活体卡右飞微旋，一滚整屏都在撕开推进）
      if (heroRef.current) {
        const heroH = heroRef.current.offsetHeight || vh
        const p = clamp01(scrollY / heroH)
        if (heroBgRef.current) {
          const by = (p * 30).toFixed(2)
          const bs = (1 + p * 0.24).toFixed(4)
          heroBgRef.current.style.transform = `translate3d(0, ${by}%, 0) scale(${bs})`
        }
        if (heroLeftRef.current) {
          const lx = (-p * 68).toFixed(1)
          const ly = (-p * 124).toFixed(1)
          const ls = (1 - p * 0.08).toFixed(4)
          const lo = Math.max(0.15, 1 - p * 1.1).toFixed(3)
          heroLeftRef.current.style.transform = `translate3d(${lx}px, ${ly}px, 0) scale(${ls})`
          heroLeftRef.current.style.opacity = lo
        }
        if (heroRightRef.current) {
          const rx = (p * 74).toFixed(1)
          const ry = (-p * 42).toFixed(1)
          const rr = (p * 2.6).toFixed(2)
          const rs = (1 - p * 0.05).toFixed(4)
          const ro = Math.max(0.18, 1 - p * 1.05).toFixed(3)
          heroRightRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0) rotate(${rr}deg) scale(${rs})`
          heroRightRef.current.style.opacity = ro
        }
      }

      // 2.5. 跑马灯叠加滚动速度位移
      if (marqueeScrollRef.current) {
        const mqShift = -(scrollY * 0.32) % 360
        marqueeScrollRef.current.style.transform = `translate3d(${mqShift.toFixed(1)}px, 0, 0)`
      }

      // 3. 滚动文字点亮扫过（Apple 式聚光）
      scrubEls.forEach((el, idx) => {
        const rect = el.getBoundingClientRect()
        const start = vh * 0.92
        const end = vh * 0.42
        const raw = clamp01((start - rect.top) / Math.max(1, start - end))
        const shifted = clamp01((raw - idx * 0.06) / 0.85)
        el.style.opacity = (0.24 + easedValue(shifted) * 0.76).toFixed(3)
      })

      // 3.5. Bento 名片墙卡片 3D 透视立起
      bentoCards.forEach((card, idx) => {
        const rect = card.getBoundingClientRect()
        const delayFactor = (idx % 3) * 0.05
        const p = easeOutCubic(
          clamp01((vh * 0.98 - rect.top) / (vh * 0.56) - delayFactor)
        )
        const y = ((1 - p) * 46).toFixed(2)
        const s = (0.94 + p * 0.06).toFixed(4)
        const rx = ((1 - p) * 7).toFixed(2)
        if (card.dataset.hovered !== 'true') {
          card.style.transform =
            p >= 0.999
              ? ''
              : `perspective(960px) translate3d(0, ${y}px, 0) rotateX(${rx}deg) scale(${s})`
        }
        card.style.opacity = (0.3 + p * 0.7).toFixed(3)
      })

      // 4. 问题卡片 3D 透视立起落位
      qCards.forEach(card => {
        const rect = card.getBoundingClientRect()
        const p = easeOutCubic(clamp01((vh * 0.98 - rect.top) / (vh * 0.56)))
        const y = ((1 - p) * 54).toFixed(2)
        const s = (0.93 + p * 0.07).toFixed(4)
        const rx = ((1 - p) * 9).toFixed(2)
        if (card.dataset.hovered !== 'true') {
          card.style.transform =
            p >= 0.999
              ? ''
              : `perspective(960px) translate3d(0, ${y}px, 0) rotateX(${rx}deg) scale(${s})`
        }
        card.style.opacity = (0.28 + p * 0.72).toFixed(3)
      })

      // 5. 实验长廊卡片交错纵深浮入
      expCards.forEach((card, idx) => {
        const rect = card.getBoundingClientRect()
        const delayFactor = (idx % 3) * 0.08
        const raw = clamp01((vh * 0.98 - rect.top) / (vh * 0.58) - delayFactor)
        const p = easeOutCubic(raw)
        const offset = idx % 2 === 0 ? 52 : 76
        const y = ((1 - p) * offset).toFixed(2)
        const s = (0.92 + p * 0.08).toFixed(4)
        card.style.transform =
          p >= 0.999 ? '' : `translate3d(0, ${y}px, 0) scale(${s})`
        card.style.opacity = (0.22 + p * 0.78).toFixed(3)
      })

      // 6. 文章行随滚轮轻盈浮入
      writingRows.forEach(row => {
        const rect = row.getBoundingClientRect()
        const p = easeOutCubic(clamp01((vh * 0.98 - rect.top) / (vh * 0.42)))
        const y = ((1 - p) * 28).toFixed(2)
        row.style.transform = p >= 0.999 ? '' : `translate3d(0, ${y}px, 0)`
        row.style.opacity = (0.25 + p * 0.75).toFixed(3)
      })

      // 7. 收尾舞台聚光幕启绽放
      if (outroRef.current && outroGlowRef.current) {
        const rect = outroRef.current.getBoundingClientRect()
        const p = easeOutCubic(clamp01((vh * 0.98 - rect.top) / (vh * 0.65)))
        const s = (0.68 + p * 0.42).toFixed(4)
        const ty = ((1 - p) * 22).toFixed(2)
        outroGlowRef.current.style.transform = `translate3d(-50%, ${ty}%, 0) scale(${s})`
        outroGlowRef.current.style.opacity = (0.28 + p * 0.72).toFixed(3)
      }
    }

    const easedValue = v => easeOutCubic(v)

    const schedule = () => {
      if (!rafId) rafId = window.requestAnimationFrame(updateFrame)
    }

    updateFrame()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [isMotionOff, posts.length, blogPosts?.length])

  // 横向实验长廊底部进度细线
  useEffect(() => {
    const track = trackRef.current
    const bar = labProgressRef.current
    if (!track || !bar || typeof window === 'undefined') return

    const syncTrack = () => {
      const max = track.scrollWidth - track.clientWidth
      const ratio = max <= 0 ? 1 : Math.max(0.18, Math.min(1, track.scrollLeft / max))
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`
    }

    syncTrack()
    track.addEventListener('scroll', syncTrack, { passive: true })
    window.addEventListener('resize', syncTrack, { passive: true })
    return () => {
      track.removeEventListener('scroll', syncTrack)
      window.removeEventListener('resize', syncTrack)
    }
  }, [labPosts.length])

  useEffect(() => {
    if (typeof window === 'undefined' || !rssUrl) {
      setBlogPosts([])
      return
    }
    let active = true
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 6000)

    fetch(rssUrl, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error(`RSS ${res.status}`)
        return res.text()
      })
      .then(xml => {
        if (!active) return
        const parsed = parseRssItems(xml, blogUrl)
        setBlogPosts(parsed)
      })
      .catch(() => {
        if (active) setBlogPosts([])
      })
      .finally(() => {
        window.clearTimeout(timer)
      })

    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [rssUrl, blogUrl])

  const rawEmail = siteConfig('CONTACT_EMAIL')
  const contactHref = rawEmail
    ? String(rawEmail).startsWith('mailto:')
      ? rawEmail
      : `mailto:${rawEmail}`
    : '/about'

  return (
    <main
      ref={posterRef}
      data-motion={motionLevel}
      className='tangly-poster'
    >
      <PosterStyle />
      <SmoothScroll enabled={isMotionFull} />
      <div className='tangly-scroll-progress-wrap' aria-hidden='true'>
        <div ref={progressBarRef} className='tangly-scroll-progress-bar' />
      </div>

      {/* 第 1 屏：左主标题 + 右活体实验室名片卡 */}
      <section ref={heroRef} className='tangly-p-hero'>
        <div ref={heroBgRef} className='tangly-poster-bg' aria-hidden='true'>
          <PosterCanvas />
        </div>
        <div className='tangly-p-hero-inner tangly-p-container grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12'>
          <div ref={heroLeftRef} className='lg:col-span-7'>
            <div className='tangly-p-kicker tangly-p-hero-kicker-anim'>
              <span className='tangly-p-kicker-dot' aria-hidden='true' />
              <span>{c('TANGLY_POSTER_KICKER')}</span>
            </div>

            <h1 className='tangly-p-hero-title mt-5'>
              <SplitReveal text={c('TANGLY_POSTER_TITLE')} />
            </h1>

            <p className='tangly-p-hero-intro mt-5'>
              {c('TANGLY_POSTER_INTRO')}
            </p>

            <div className='tangly-p-hero-actions mt-7 flex flex-wrap items-center gap-3.5'>
              <MagneticButton href={c('TANGLY_POSTER_PRIMARY_URL')} primary>
                {c('TANGLY_POSTER_PRIMARY_TEXT')}
              </MagneticButton>
              <MagneticButton href={c('TANGLY_POSTER_SECONDARY_URL')}>
                {c('TANGLY_POSTER_SECONDARY_TEXT')}
              </MagneticButton>
            </div>

            {c('TANGLY_HERO_PROOF_LINE') && (
              <p className='tangly-hero-proof tangly-mono mt-7 max-w-lg pt-4 text-xs tracking-wide'>
                {c('TANGLY_HERO_PROOF_LINE')}
              </p>
            )}
          </div>

          <div ref={heroRightRef} className='lg:col-span-5'>
            <SpotlightTiltCard maxTilt={3} className='tangly-live-card'>
              <div className='tangly-live-card-head'>
                <div className='flex min-w-0 items-center gap-3'>
                  <span className='tangly-live-avatar shrink-0' aria-hidden='true'>
                    T
                  </span>
                  <div className='min-w-0'>
                    <div className='tangly-live-name truncate text-sm font-bold'>
                      {siteName()}
                    </div>
                    <div className='tangly-p-muted truncate text-xs'>
                      {c('TANGLY_IDENTITY_ROLE')}
                    </div>
                  </div>
                </div>
                <span className='tangly-live-status'>
                  <span className='tangly-p-kicker-dot' aria-hidden='true' />
                  <span>{c('TANGLY_STATUS_TEXT')}</span>
                </span>
              </div>

              <div className='mt-3'>
                <div className='tangly-mono tangly-p-muted mb-1 flex items-center justify-between text-[11px] tracking-wider uppercase'>
                  <span>最新实验动态</span>
                  <span>更新于 {c('TANGLY_NOW_UPDATED')}</span>
                </div>
                {livePosts.length > 0 ? (
                  livePosts.map((post, idx) => (
                    <SmartLink
                      key={post.id || post.slug || idx}
                      href={getPostHref(post)}
                      className='tangly-live-item'
                    >
                      <span className='tangly-live-item-title truncate'>
                        {post.title}
                      </span>
                      <span className='tangly-mono tangly-p-muted shrink-0 text-[11px]'>
                        {post.publishDay || post.lastEditedDay || '近期'} ↗
                      </span>
                    </SmartLink>
                  ))
                ) : (
                  <div className='tangly-p-muted py-4 text-xs'>
                    实验室持续公开构建中，下滑查看代表作与文章。
                  </div>
                )}
              </div>

              <div className='tangly-live-foot mt-4 flex items-center justify-between pt-3.5 text-xs'>
                <SmartLink
                  href={c('TANGLY_FLAGSHIP_SITE_URL') || c('TANGLY_FLAGSHIP_URL')}
                  target='_blank'
                  rel='noreferrer'
                  className='tangly-mono tangly-p-accent-text transition hover:opacity-80'
                >
                  代表作：{c('TANGLY_FLAGSHIP_TITLE')} ↗
                </SmartLink>
                <a
                  href='#bento'
                  className='tangly-mono tangly-p-muted transition hover:opacity-80'
                >
                  个人档案 ↓
                </a>
              </div>
            </SpotlightTiltCard>
          </div>
        </div>
      </section>

      {/* 无限丝滑关键词跑马灯（叠加滚动驱动加速位移） */}
      {marqueeItems.length > 0 && (
        <div className='tangly-kinetic-band' aria-hidden='true'>
          <div ref={marqueeScrollRef} className='tangly-kinetic-scroll-layer'>
            <div className='tangly-kinetic-track'>
              {[0, 1].map(dup => (
                <div
                  key={`mq-${dup}`}
                  className={`flex items-center gap-10 ${dup === 1 ? 'tangly-kinetic-dup' : ''}`}
                >
                  {marqueeItems.map(item => (
                    <span key={`${dup}-${item}`} className='tangly-kinetic-item'>
                      <span>{item}</span>
                      <span className='tangly-kinetic-sep' />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 整屏滚动分镜：AI 时代独有的「AI 为中心」理念 */}
      <AiCenterStage
        kicker={c('TANGLY_PARADIGM_KICKER')}
        nodesConfig={c('TANGLY_PARADIGM_NODES')}
        motionOff={isMotionOff}
      />

      {/* 第 3 屏：非对称 Bento 个人品牌名片墙（代表作 + 此刻在做 + 工具栈 + 真实快照 + 矩阵入口） */}
      <section id='bento' className='tangly-p-bento'>
        <div className='tangly-p-container'>
          <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
            <div>
              <div className='tangly-p-kicker'>
                <span className='tangly-p-kicker-dot' aria-hidden='true' />
                <span>02 / PROFILE & NOW · 正在做的事与代表作</span>
              </div>
              <h2 className='tangly-serif mt-3 text-3xl font-bold tracking-tight sm:text-4xl'>
                用真实产物说话的公开名片。
              </h2>
            </div>
            <span className='tangly-mono tangly-p-muted text-xs'>
              更新于 {c('TANGLY_NOW_UPDATED')}
            </span>
          </div>

          <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
            {/* A. 代表作主卡 (2x1) */}
            <SpotlightTiltCard
              maxTilt={3}
              className='tangly-bento-card justify-between md:col-span-2'
            >
              <div>
                <div className='flex items-center justify-between gap-3'>
                  <span className='tangly-bento-label'>代表开源项目</span>
                  <span className='tangly-now-stage'>长期维护</span>
                </div>
                <h3 className='tangly-bento-title tangly-serif mt-3 text-2xl font-bold sm:text-3xl'>
                  {c('TANGLY_FLAGSHIP_TITLE')}
                </h3>
                <p className='tangly-p-muted mt-2.5 max-w-xl text-sm leading-6'>
                  {c('TANGLY_FLAGSHIP_DESC')}
                </p>
                <div className='mt-4 flex flex-wrap gap-2'>
                  {flagshipTags.map(tag => (
                    <span key={tag} className='tangly-bento-tag'>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <div className='mt-6 flex flex-wrap gap-3'>
                <SmartLink
                  href={c('TANGLY_FLAGSHIP_SITE_URL')}
                  target='_blank'
                  rel='noreferrer'
                  className='tangly-connect-pill'
                >
                  访问官网 ↗
                </SmartLink>
                <SmartLink
                  href={c('TANGLY_FLAGSHIP_URL')}
                  target='_blank'
                  rel='noreferrer'
                  className='tangly-connect-pill'
                >
                  GitHub 源码 ↗
                </SmartLink>
              </div>
            </SpotlightTiltCard>

            {/* B. 此刻在做 /now 竖卡 (1x2) */}
            <SpotlightTiltCard
              maxTilt={3}
              className='tangly-bento-card md:row-span-2 lg:col-span-1'
            >
              <div className='flex items-center justify-between gap-2'>
                <span className='tangly-bento-label'>NOW · 此刻聚焦</span>
              </div>
              <div className='mt-3 flex flex-1 flex-col justify-between'>
                <div>
                  {nowItems.map(item => (
                    <div key={item.title} className='tangly-now-row'>
                      <div className='flex items-center justify-between gap-2'>
                        <span className='tangly-bento-title text-sm font-semibold'>
                          {item.title}
                        </span>
                        <span className='tangly-now-stage'>{item.stage}</span>
                      </div>
                      {item.detail && (
                        <p className='tangly-p-muted mt-1.5 text-xs leading-5'>
                          {item.detail}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
                <p className='tangly-bento-divider tangly-mono tangly-p-muted mt-4 pt-3 text-[11px]'>
                  持续公开更新 · {c('TANGLY_NOW_UPDATED')}
                </p>
              </div>
            </SpotlightTiltCard>

            {/* C. 真实站点快照 (1x1) */}
            <SpotlightTiltCard maxTilt={3.5} className='tangly-bento-card justify-between'>
              <span className='tangly-bento-label'>真实内容快照</span>
              <div className='mt-5 grid grid-cols-2 gap-4'>
                <div>
                  <div className='tangly-bento-title tangly-serif text-3xl font-bold'>
                    <CountUp value={posts.length} />
                  </div>
                  <div className='tangly-p-muted mt-1 text-xs'>公开实验</div>
                </div>
                <div>
                  <div className='tangly-bento-title tangly-serif text-3xl font-bold'>
                    <CountUp value={questions.length} />
                  </div>
                  <div className='tangly-p-muted mt-1 text-xs'>长期问题</div>
                </div>
                <div className='tangly-bento-divider col-span-2 pt-3'>
                  <div className='tangly-p-accent-text tangly-serif text-2xl font-bold'>
                    <CountUp value={blogPosts?.length || 0} />
                    <span className='tangly-mono tangly-p-muted ml-2 text-xs font-normal'>
                      篇近期博客动态
                    </span>
                  </div>
                </div>
              </div>
            </SpotlightTiltCard>

            {/* D. 内容与知识矩阵双入口 (2x1，严丝合缝填满第 2 行左 2 列) */}
            <SpotlightTiltCard
              maxTilt={2.5}
              className='tangly-bento-card justify-between md:col-span-2'
            >
              <div>
                <span className='tangly-bento-label'>内容与知识矩阵</span>
                <p className='tangly-p-muted mt-2 text-sm leading-6'>
                  实验过程留在实验室，长文观点沉淀到博客，使用文档集中在文档站。
                </p>
              </div>
              <div className='mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2'>
                <SmartLink
                  href={blogUrl}
                  target='_blank'
                  rel='noreferrer'
                  className='tangly-matrix-link'
                >
                  <div>
                    <div className='tangly-bento-title text-sm font-bold'>
                      独立博客 · 长文与复盘
                    </div>
                    <div className='tangly-mono tangly-p-muted mt-1 text-xs'>
                      blog.tangly1024.com
                    </div>
                  </div>
                  <span className='tangly-p-muted text-base'>↗</span>
                </SmartLink>
                <SmartLink
                  href={docsUrl}
                  target='_blank'
                  rel='noreferrer'
                  className='tangly-matrix-link'
                >
                  <div>
                    <div className='tangly-bento-title text-sm font-bold'>
                      文档中心 · 教程与手册
                    </div>
                    <div className='tangly-mono tangly-p-muted mt-1 text-xs'>
                      docs.tangly1024.com
                    </div>
                  </div>
                  <span className='tangly-p-muted text-base'>↗</span>
                </SmartLink>
              </div>
            </SpotlightTiltCard>

            {/* E. 常用工具与工作流 (1x1，严丝合缝填满第 2 行第 4 列) */}
            <SpotlightTiltCard maxTilt={3.5} className='tangly-bento-card justify-between'>
              <span className='tangly-bento-label'>日常工具栈</span>
              <div className='mt-4 flex flex-wrap gap-2'>
                {toolkitItems.map(tool => (
                  <span key={tool} className='tangly-bento-tag'>
                    {tool}
                  </span>
                ))}
              </div>
              <p className='tangly-p-muted mt-4 text-xs leading-5'>
                先复用成熟方案，再用 AI 串起交付流水线。
              </p>
            </SpotlightTiltCard>
          </div>
        </div>
      </section>

      {/* 第 3 屏：我在想的问题（紧凑 3 列 + 滚动文字点亮 + 3D 立起） */}
      <section id='questions' className='tangly-p-questions'>
        <div className='tangly-p-container'>
          <div className='mb-10 flex flex-wrap items-end justify-between gap-4'>
            <div className='max-w-2xl'>
              <div className='tangly-p-kicker'>
                <span className='tangly-p-kicker-dot' aria-hidden='true' />
                <span>03 / QUESTIONS · 我在想的问题</span>
              </div>
              <h2 className='tangly-serif mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl'>
                <span className='tangly-scrub-text'>
                  先搞清楚真问题，再动手做产品。
                </span>
              </h2>
            </div>
            <p className='tangly-scrub-text tangly-p-muted max-w-sm text-sm leading-6'>
              不追每周刷屏的新名词，只盯这三件能沉淀下来的事。
            </p>
          </div>

          <div className='grid grid-cols-1 gap-5 md:grid-cols-3'>
            {questions.map((item, idx) => (
              <SpotlightTiltCard
                key={item.question}
                className='tangly-q-card flex flex-col justify-between'
              >
                <div>
                  <div className='tangly-q-num'>0{idx + 1}</div>
                  <h3 className='tangly-q-title mt-3 !text-xl sm:!text-[1.45rem]'>
                    {item.question}
                  </h3>
                  {item.note && (
                    <p className='tangly-q-note tangly-p-muted mt-3 text-sm leading-6'>
                      {item.note}
                    </p>
                  )}
                </div>
                <a
                  href='#lab'
                  className='tangly-q-note tangly-p-accent-text tangly-mono mt-6 inline-flex items-center gap-1.5 text-xs transition hover:opacity-80'
                >
                  <span>看相关实验</span>
                  <span aria-hidden='true'>↓</span>
                </a>
              </SpotlightTiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* 第 3 屏：实验进行中（自由横向长廊 + 左右按钮 + 错位视差） */}
      <section id='lab' className='tangly-p-lab'>
        <div className='tangly-p-container mb-10 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <div className='tangly-p-kicker'>
              <span className='tangly-p-kicker-dot' aria-hidden='true' />
              <span>04 / LAB EXPERIMENTS</span>
            </div>
            <h2 className='tangly-serif mt-3 text-3xl font-bold tracking-tight sm:text-5xl'>
              {c('TANGLY_POSTER_LAB_TITLE')}
            </h2>
          </div>
          <div className='flex items-center gap-4'>
            <p className='tangly-p-muted hidden max-w-sm text-sm leading-6 md:block'>
              {c('TANGLY_POSTER_LAB_DESC')}
            </p>
            <div className='flex items-center gap-2'>
              <button
                type='button'
                onClick={() => scrollLab(-420)}
                aria-label='向左滚动实验卡片'
                className='tangly-lab-nav-btn'
              >
                ←
              </button>
              <button
                type='button'
                onClick={() => scrollLab(420)}
                aria-label='向右滚动实验卡片'
                className='tangly-lab-nav-btn'
              >
                →
              </button>
            </div>
          </div>
        </div>

        <div className='tangly-lab-rail-wrap'>
          <div ref={trackRef} className='tangly-lab-track'>
            {labPosts.length > 0 ? (
              labPosts.map((post, idx) => {
                const cover = post?.pageCoverThumbnail || post?.pageCover
                const tag = post?.category || post?.tags?.[0] || '实验日志'
                const num = String(idx + 1).padStart(2, '0')
                const expId = `EXP-${num}`
                const bg = FALLBACK_GRADIENTS[idx % FALLBACK_GRADIENTS.length]

                return (
                  <SmartLink
                    key={post.id || post.slug || post.title}
                    href={getPostHref(post)}
                    className='tangly-exp-card group'
                  >
                    <div
                      className='tangly-exp-media'
                      style={{ background: bg }}
                    >
                      <span
                        className='tangly-exp-watermark tangly-serif'
                        aria-hidden='true'
                      >
                        {num}
                      </span>
                      <ExpCoverImage src={cover} alt={post?.title || expId} />
                      <div className='tangly-exp-badge'>{expId}</div>
                    </div>

                    <div className='tangly-exp-content'>
                      <div>
                        <div className='flex items-center justify-between gap-2'>
                          <span className='tangly-now-stage'>{tag}</span>
                          <span className='tangly-exp-meta tangly-mono text-[11px]'>
                            {post?.publishDay || post?.lastEditedDay || '最近更新'}
                          </span>
                        </div>
                        <h3 className='tangly-exp-title tangly-serif mt-3 line-clamp-2 text-lg leading-snug font-bold sm:text-[1.22rem]'>
                          {post?.title}
                        </h3>
                        {post?.summary && (
                          <p className='tangly-exp-summary mt-2 line-clamp-2 text-sm leading-6'>
                            {post.summary}
                          </p>
                        )}
                      </div>

                      <div className='tangly-exp-foot mt-4 flex items-center justify-between pt-3 text-xs'>
                        <span className='tangly-mono tangly-p-muted'>
                          查看实验记录
                        </span>
                        <span
                          className='tangly-exp-arrow tangly-p-accent-text text-sm'
                          aria-hidden='true'
                        >
                          →
                        </span>
                      </div>
                    </div>
                  </SmartLink>
                )
              })
            ) : (
              <div className='tangly-p-container w-full'>
                <EmptyState title='暂无公开实验记录' />
              </div>
            )}
          </div>
          {labPosts.length > 0 && (
            <div className='tangly-lab-fade-right' aria-hidden='true' />
          )}
        </div>
        {labPosts.length > 0 && (
          <div className='tangly-p-container'>
            <div className='tangly-lab-progress' aria-hidden='true'>
              <div ref={labProgressRef} className='tangly-lab-progress-bar' />
            </div>
          </div>
        )}
      </section>

      {/* 第 4 屏：最近的思考（实时读取博客 RSS） */}
      <section id='writing' className='tangly-p-writing'>
        <div className='tangly-p-container'>
          <div className='mb-10 flex flex-wrap items-end justify-between gap-4'>
            <div>
              <div className='tangly-p-kicker'>
                <span className='tangly-p-kicker-dot' aria-hidden='true' />
                <span>{c('TANGLY_POSTER_WRITING_KICKER')}</span>
              </div>
              <h2 className='tangly-serif mt-3 text-3xl font-bold tracking-tight sm:text-5xl'>
                {c('TANGLY_POSTER_WRITING_TITLE')}
              </h2>
            </div>
            <SmartLink
              href={blogUrl}
              target='_blank'
              rel='noreferrer'
              className='tangly-mono tangly-p-muted text-xs tracking-wider transition hover:opacity-80'
            >
              去博客看全部 ↗
            </SmartLink>
          </div>

          <div>
            {blogPosts === null ? (
              [0, 1, 2].map(idx => (
                <div key={`skel-${idx}`} className='tangly-w-row'>
                  <div className='flex flex-col gap-3 md:flex-row md:items-center md:gap-8'>
                    <div className='tangly-w-skeleton w-24 shrink-0' />
                    <div className='tangly-w-skeleton w-full max-w-xl' />
                  </div>
                </div>
              ))
            ) : blogPosts.length > 0 ? (
              blogPosts.map(post => (
                <SmartLink
                  key={post.id}
                  href={post.link}
                  target='_blank'
                  rel='noreferrer'
                  className='tangly-w-row group'
                >
                  <div className='flex items-baseline justify-between gap-6'>
                    <div className='tangly-w-body min-w-0 flex-1'>
                      <div className='flex flex-col gap-2 md:flex-row md:items-baseline md:gap-8'>
                        <span className='tangly-mono tangly-p-muted w-28 shrink-0 text-xs'>
                          {post.pubDate}
                        </span>
                        <div className='min-w-0 flex-1'>
                          <h3 className='tangly-w-title'>{post.title}</h3>
                          {post.summary && (
                            <p className='tangly-w-summary line-clamp-2 max-w-3xl'>
                              {post.summary}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                    <span
                      aria-hidden='true'
                      className='tangly-w-arrow tangly-p-muted shrink-0 text-xl'
                    >
                      ↗
                    </span>
                  </div>
                </SmartLink>
              ))
            ) : (
              <SmartLink
                href={blogUrl}
                target='_blank'
                rel='noreferrer'
                className='tangly-w-row group'
              >
                <div className='flex items-center justify-between gap-4'>
                  <span className='tangly-p-muted text-base'>
                    博客暂时没连上，直接去 blog.tangly1024.com 看看 →
                  </span>
                  <span
                    aria-hidden='true'
                    className='tangly-w-arrow tangly-p-muted shrink-0 text-xl'
                  >
                    ↗
                  </span>
                </div>
              </SmartLink>
            )}
          </div>
        </div>
      </section>

      {/* 第 5 屏：收尾邀请 + 舞台光幕绽放 */}
      <section ref={outroRef} id='contact' className='tangly-p-outro'>
        <div
          ref={outroGlowRef}
          className='tangly-p-outro-glow'
          aria-hidden='true'
        />
        <div className='tangly-p-container relative z-10'>
          <div className='tangly-p-kicker'>
            <span className='tangly-p-kicker-dot' aria-hidden='true' />
            <span>06 / CONNECT & OPEN LAB</span>
          </div>

          <h2 className='tangly-p-outro-title mt-6 max-w-4xl'>
            <SplitReveal text={c('TANGLY_POSTER_OUTRO_TITLE')} />
          </h2>

          <p className='tangly-p-muted mt-5 max-w-xl text-base leading-7 sm:text-lg'>
            {c('TANGLY_POSTER_OUTRO_DESC')}
          </p>

          <div className='mt-9 flex flex-wrap items-center gap-3.5'>
            <MagneticButton href='#lab' primary>
              读最新实验
            </MagneticButton>
            <MagneticButton href={c('TANGLY_POSTER_SECONDARY_URL')}>
              去博客 ↗
            </MagneticButton>
            <MagneticButton href={contactHref}>联系我</MagneticButton>
          </div>

          <div className='tangly-bento-divider mt-8 flex flex-wrap items-center gap-2.5 pt-6'>
            <CopyEmailButton email={contactEmail} />
            {githubUrl && (
              <SmartLink
                href={githubUrl}
                target='_blank'
                rel='noreferrer'
                className='tangly-connect-pill'
              >
                GitHub ↗
              </SmartLink>
            )}
            {docsUrl && (
              <SmartLink
                href={docsUrl}
                target='_blank'
                rel='noreferrer'
                className='tangly-connect-pill'
              >
                文档站 ↗
              </SmartLink>
            )}
            {rssLink && (
              <SmartLink
                href={rssLink}
                target='_blank'
                rel='noreferrer'
                className='tangly-connect-pill'
              >
                RSS 订阅 ↗
              </SmartLink>
            )}
          </div>
        </div>
      </section>

      <div className='tangly-p-past-line py-4'>
        <div className='tangly-p-container flex flex-wrap items-center justify-between gap-3'>
          <span>
            {c('TANGLY_POSTER_PAST_LINE')} ·{' '}
            <SmartLink
              href={c('TANGLY_POSTER_PAST_URL')}
              target='_blank'
              rel='noreferrer'
            >
              GitHub ↗
            </SmartLink>
          </span>
          <span>tangly1024.com</span>
        </div>
      </div>
    </main>
  )
}

/* ------------------------------------------------------------------ *
 * 页脚（全站保留）
 * ------------------------------------------------------------------ */

const TanglyFooter = () => (
  <footer className='tangly-footer border-t border-[var(--tangly-hairline)]'>
    <div className='tangly-container flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between'>
      <div className='tangly-muted'>
        © {new Date().getFullYear()} {siteName()} · 基于{' '}
        <SmartLink href='https://github.com/tangly1024/NotionNext'>
          NotionNext
        </SmartLink>
      </div>
      <div className='flex flex-wrap gap-5'>
        <SmartLink href='/archive'>归档</SmartLink>
        <SmartLink href='/category'>分类</SmartLink>
        <SmartLink href='/tag'>标签</SmartLink>
        <SmartLink href='/search'>搜索</SmartLink>
      </div>
    </div>
  </footer>
)

/* ------------------------------------------------------------------ *
 * 子页面通用组件与 Layouts
 * ------------------------------------------------------------------ */

const PostRow = ({ post }) => (
  <SmartLink href={getPostHref(post)} className='tangly-post-row group'>
    <div className='flex items-baseline justify-between gap-4'>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-baseline gap-x-4 gap-y-1'>
          <span className='tangly-mono tangly-muted w-24 shrink-0 text-xs'>
            {post?.publishDay || post?.lastEditedDay || '近期'}
          </span>
          <h3 className='tangly-post-title text-base font-semibold sm:text-lg'>
            {post?.title}
          </h3>
        </div>
        {post?.summary && (
          <p className='tangly-muted mt-2 line-clamp-2 max-w-3xl text-sm leading-6 md:pl-28'>
            {post.summary}
          </p>
        )}
      </div>
      <span
        aria-hidden='true'
        className='tangly-arrow tangly-muted shrink-0 text-base'
      >
        ↗
      </span>
    </div>
  </SmartLink>
)

const LayoutBase = ({ children }) => {
  const accentOverride = c('TANGLY_COLOR_ACCENT')
  const defaultPalette = resolvePaletteId(c('TANGLY_PALETTE'))
  const [palette, setPalette] = useState(defaultPalette)

  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      const saved = window.localStorage.getItem('tangly-palette')
      if (saved) setPalette(resolvePaletteId(saved))
    } catch {
      // ignore storage errors
    }
  }, [])

  const handleSelectPalette = nextId => {
    const resolved = resolvePaletteId(nextId)
    setPalette(resolved)
    try {
      window.localStorage.setItem('tangly-palette', resolved)
    } catch {
      // ignore storage errors
    }
  }

  return (
    <div
      id='theme-tangly'
      data-palette={palette}
      className={`${siteConfig('FONT_STYLE')} flex min-h-screen flex-col`}
    >
      <Style accentOverride={accentOverride} />
      <SiteHeader palette={palette} onSelectPalette={handleSelectPalette} />
      <div className='flex-1'>{children}</div>
      <TanglyFooter />
    </div>
  )
}

const LayoutSlug = props => {
  const post = props?.post
  const prev = props?.prev
  const next = props?.next
  const toc = Array.isArray(post?.toc) ? post.toc : []
  const hasToc = toc.length > 0
  const cover = post?.pageCoverThumbnail || post?.pageCover
  const progressBarRef = useRef(null)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const onScroll = () => {
      const bar = progressBarRef.current
      if (!bar) return
      const doc = document.documentElement
      const total = doc.scrollHeight - window.innerHeight
      const progress =
        total <= 0 ? 0 : Math.max(0, Math.min(1, window.scrollY / total))
      bar.style.transform = `scaleX(${progress})`
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [post?.id])

  if (!post) {
    return (
      <main className='tangly-prose py-16'>
        <EmptyState title='没有找到内容' />
      </main>
    )
  }

  const isPost = post?.type === 'Post'

  return (
    <main>
      {/* 顶部实时阅读进度条 */}
      <div className='tangly-read-progress-wrap' aria-hidden='true'>
        <div
          ref={progressBarRef}
          className='tangly-read-progress-bar'
          style={{ transform: 'scaleX(0)' }}
        />
      </div>

      {/* 沉浸式暗色文章头图 */}
      <header className='tangly-article-hero'>
        {cover && !String(cover).includes('bg_image') && (
          <div className='tangly-article-cover'>
            <LazyImage
              src={cover}
              alt={post?.title || '文章封面'}
              className='h-full w-full object-cover'
            />
          </div>
        )}

        <div className='tangly-container relative z-10'>
          <div className='flex flex-wrap items-center justify-between gap-4'>
            <SmartLink
              href='/'
              className='tangly-mono tangly-nav-link text-xs tracking-wider uppercase'
            >
              ← 返回实验室首页
            </SmartLink>

            <div className='tangly-mono tangly-muted flex flex-wrap items-center gap-3 text-xs'>
              <span>{post?.publishDay || post?.lastEditedDay || '近期'}</span>
              {post?.category && (
                <>
                  <span aria-hidden='true'>·</span>
                  <SmartLink
                    href={`/category/${post.category}`}
                    className='tangly-nav-link'
                  >
                    {post.category}
                  </SmartLink>
                </>
              )}
            </div>
          </div>

          <h1 className='tangly-article-title mt-7 max-w-4xl'>
            {post?.title}
          </h1>

          {post?.summary && (
            <p className='tangly-muted mt-5 max-w-3xl text-base leading-7 sm:text-lg'>
              {post.summary}
            </p>
          )}

          {Array.isArray(post?.tags) && post.tags.length > 0 && (
            <div className='mt-6 flex flex-wrap gap-2'>
              {post.tags.map(tag => (
                <SmartLink
                  key={tag}
                  href={`/tag/${encodeURIComponent(tag)}`}
                  className='tangly-tag-pill'
                >
                  #{tag}
                </SmartLink>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* 双栏正文 + 右侧粘性 TOC */}
      <div
        className={`tangly-container tangly-article-grid ${hasToc ? 'has-toc' : ''}`}
      >
        <article id='article-wrapper' className='min-w-0 max-w-3xl'>
          <NotionPage {...props} />

          {isPost && (
            <>
              <div className='mt-10 border-t border-[var(--tangly-hairline)] pt-6'>
                <ShareBar post={post} />
              </div>

              {(prev || next) && (
                <nav aria-label='上下篇导航' className='tangly-prev-next'>
                  {prev ? (
                    <SmartLink href={getPostHref(prev)} className='tangly-pn-card'>
                      <span className='tangly-mono tangly-muted text-xs'>
                        ← 上一篇
                      </span>
                      <span className='tangly-serif text-base font-bold'>
                        {prev.title}
                      </span>
                    </SmartLink>
                  ) : (
                    <div />
                  )}

                  {next && (
                    <SmartLink
                      href={getPostHref(next)}
                      className='tangly-pn-card sm:text-right'
                    >
                      <span className='tangly-mono tangly-muted text-xs'>
                        下一篇 →
                      </span>
                      <span className='tangly-serif text-base font-bold'>
                        {next.title}
                      </span>
                    </SmartLink>
                  )}
                </nav>
              )}

              <div className='mt-10'>
                <Comment frontMatter={post} />
              </div>
            </>
          )}
        </article>

        {hasToc && (
          <div className='hidden lg:block'>
            <ArticleToc toc={toc} />
          </div>
        )}
      </div>
    </main>
  )
}

const PageShell = ({ title, description, children, wide = false }) => (
  <main className={`${wide ? 'tangly-container' : 'tangly-prose'} py-12`}>
    <div className='tangly-section-index'>{siteName()}</div>
    <h1 className='tangly-serif mt-3 text-3xl font-bold tracking-tight sm:text-4xl'>
      {title}
    </h1>
    {description && (
      <p className='tangly-muted mt-3 max-w-2xl text-sm leading-7'>
        {description}
      </p>
    )}
    <div className='mt-8'>{children}</div>
  </main>
)

const Pager = ({ page = 1, postCount = 0, posts = [] }) => {
  const router = useRouter()
  const perPage =
    Number(siteConfig('POSTS_PER_PAGE')) || posts.length || postCount || 1
  const currentPage = Number(page) || 1
  const totalPage = Math.ceil(postCount / perPage)
  const category = router.query.category
  const tag = router.query.tag
  const basePath = router.pathname.startsWith('/category/')
    ? `/category/${Array.isArray(category) ? category[0] : category || ''}`
    : router.pathname.startsWith('/tag/')
      ? `/tag/${Array.isArray(tag) ? tag[0] : tag || ''}`
      : ''

  if (totalPage <= 1) return null

  return (
    <div className='mt-10 flex items-center justify-between text-sm'>
      <SmartLink
        href={
          currentPage <= 2
            ? basePath || '/'
            : `${basePath}/page/${currentPage - 1}`
        }
        className={
          currentPage > 1 ? 'tangly-btn-secondary' : 'invisible'
        }
      >
        上一页
      </SmartLink>
      <span className='tangly-mono tangly-muted'>
        {currentPage} / {totalPage}
      </span>
      <SmartLink
        href={
          basePath
            ? `${basePath}/page/${currentPage + 1}`
            : `/page/${currentPage + 1}`
        }
        className={
          currentPage < totalPage ? 'tangly-btn-secondary' : 'invisible'
        }
      >
        下一页
      </SmartLink>
    </div>
  )
}

const LayoutPostList = props => {
  const posts = props.posts || []

  return (
    <PageShell
      title='全部文章'
      description='按时间记录的思考、工具实践与公开实验笔记。'
    >
      <div id='posts-wrapper'>
        {posts.length > 0 ? (
          posts.map(post => (
            <PostRow key={post.id || post.slug || post.title} post={post} />
          ))
        ) : (
          <EmptyState />
        )}
      </div>
      <Pager {...props} posts={posts} />
    </PageShell>
  )
}

const LayoutSearch = props => (
  <PageShell
    title='站内搜索'
    description={props.keyword ? `关键词：${props.keyword}` : '输入关键词查找文章。'}
  >
    <div id='posts-wrapper'>
      {(props.posts || []).length > 0 ? (
        props.posts.map(post => (
          <PostRow key={post.id || post.slug || post.title} post={post} />
        ))
      ) : (
        <EmptyState title='没有找到匹配文章' />
      )}
    </div>
  </PageShell>
)

const LayoutArchive = props => {
  const groups = Object.keys(props.archivePosts || {})

  return (
    <PageShell title='文章归档' description='按年份整理的公开文章。' wide>
      <div className='flex flex-col gap-10'>
        {groups.length > 0 ? (
          groups.map(year => (
            <section key={year}>
              <h2 className='tangly-section-index'>{year}</h2>
              <div className='mt-3'>
                {(props.archivePosts[year] || []).map(post => (
                  <PostRow
                    key={post.id || post.slug || post.title}
                    post={post}
                  />
                ))}
              </div>
            </section>
          ))
        ) : (
          <EmptyState />
        )}
      </div>
    </PageShell>
  )
}

const LayoutCategoryIndex = props => (
  <PageShell title='分类' description='按主题浏览文章。'>
    <div className='flex flex-wrap gap-3'>
      {(props.categoryOptions || []).map(category => (
        <SmartLink
          key={category.name}
          href={`/category/${category.name}`}
          className='tangly-social-link'
        >
          {category.name}
          {category.count ? ` (${category.count})` : ''}
        </SmartLink>
      ))}
    </div>
  </PageShell>
)

const LayoutTagIndex = props => (
  <PageShell title='标签' description='按标签浏览文章。'>
    <div className='flex flex-wrap gap-3'>
      {(props.tagOptions || []).map(tag => (
        <SmartLink
          key={tag.name}
          href={`/tag/${encodeURIComponent(tag.name)}`}
          className='tangly-social-link'
        >
          {tag.name}
          {tag.count ? ` (${tag.count})` : ''}
        </SmartLink>
      ))}
    </div>
  </PageShell>
)

const Layout404 = () => (
  <PageShell title='页面不存在' description='这个地址没有找到对应内容。'>
    <SmartLink href='/' className='tangly-btn-primary'>
      返回首页
    </SmartLink>
  </PageShell>
)

export {
  Layout404,
  LayoutBase,
  LayoutArchive,
  LayoutCategoryIndex,
  LayoutIndex,
  LayoutPostList,
  LayoutSearch,
  LayoutSlug,
  LayoutTagIndex,
  CONFIG as THEME_CONFIG
}
