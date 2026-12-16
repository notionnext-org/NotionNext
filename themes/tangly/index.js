import Comment from '@/components/Comment'
import LazyImage from '@/components/LazyImage'
import NotionPage from '@/components/NotionPage'
import ShareBar from '@/components/ShareBar'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import ArticleToc from './components/ArticleToc'
import CursorGlow from './components/CursorGlow'
import MagneticButton from './components/MagneticButton'
import PosterCanvas from './components/PosterCanvas'
import SplitReveal from './components/SplitReveal'
import { useGsap } from './components/useGsap'
import CONFIG from './config'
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
  'radial-gradient(circle at 20% 25%, rgba(255,90,31,0.38), transparent 60%), linear-gradient(135deg, #161217 0%, #0b0b10 100%)',
  'radial-gradient(circle at 80% 30%, rgba(15,181,166,0.34), transparent 60%), linear-gradient(135deg, #0d1619 0%, #090a0f 100%)',
  'radial-gradient(circle at 30% 75%, rgba(255,179,71,0.30), transparent 60%), linear-gradient(135deg, #19140e 0%, #0a0a0e 100%)',
  'radial-gradient(circle at 75% 70%, rgba(29,58,138,0.45), transparent 60%), linear-gradient(135deg, #0e1324 0%, #08080c 100%)',
  'radial-gradient(circle at 50% 25%, rgba(255,90,31,0.28), transparent 62%), linear-gradient(135deg, #151218 0%, #09090d 100%)',
  'radial-gradient(circle at 25% 60%, rgba(15,181,166,0.28), transparent 60%), linear-gradient(135deg, #10161a 0%, #08090c 100%)'
]

/* ------------------------------------------------------------------ *
 * 顶栏与基础件
 * ------------------------------------------------------------------ */

const SiteHeader = () => {
  const router = useRouter()
  const isHome = router.pathname === '/'
  const prefix = isHome ? '' : '/'
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    if (!isHome || typeof window === 'undefined') {
      setScrolled(false)
      return
    }
    const onScroll = () => {
      setScrolled(window.scrollY > 40)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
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

/* ------------------------------------------------------------------ *
 * 海报首页（5 屏电影感滚动叙事）
 * ------------------------------------------------------------------ */

const LayoutIndex = props => {
  const posterRef = useRef(null)
  const trackRef = useRef(null)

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

  useGsap(
    posterRef,
    ({ gsap, ScrollTrigger, reduced, isMobile }) => {
      if (reduced) return

      // 1. 首屏入场时间线
      const heroTl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      heroTl
        .from('.tangly-p-hero .tangly-char', {
          yPercent: 110,
          opacity: 0,
          stagger: 0.025,
          duration: 0.9
        })
        .from(
          '.tangly-p-hero-fade',
          {
            y: 18,
            opacity: 0,
            stagger: 0.08,
            duration: 0.7
          },
          '-=0.45'
        )

      // 桌面端：强幅度自然滚动驱动（取消整屏 Pin，绝不卡住滚轮）
      if (!isMobile && ScrollTrigger) {
        // 全局顶部实时滚动进度条
        gsap.to('.tangly-scroll-progress-bar', {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: posterRef.current,
            start: 'top top',
            end: 'bottom bottom',
            scrub: 0.12
          }
        })

        // 第 1 屏 Hero：随滚动明显缩放退场 + 背景纵深放大
        gsap.to('.tangly-p-hero-inner', {
          yPercent: -18,
          scale: 0.92,
          opacity: 0.15,
          ease: 'none',
          scrollTrigger: {
            trigger: '.tangly-p-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        })
        gsap.to('.tangly-poster-bg', {
          scale: 1.15,
          ease: 'none',
          scrollTrigger: {
            trigger: '.tangly-p-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        })

        // 第 2 屏：问题卡片随滚动放大、上移并点亮左边框
        gsap.utils.toArray('.tangly-q-card').forEach(card => {
          gsap.fromTo(
            card,
            { y: 52, scale: 0.93, opacity: 0.35 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 88%',
                end: 'top 42%',
                scrub: 0.4
              }
            }
          )
        })

        // 第 3 屏：实验长廊卡片大幅错位视差与入场（不劫持垂直滚轮）
        gsap.utils.toArray('.tangly-exp-card').forEach((card, idx) => {
          gsap.fromTo(
            card,
            { y: idx % 2 === 0 ? 70 : 110, scale: 0.92, opacity: 0.25 },
            {
              y: idx % 2 === 0 ? -12 : 12,
              scale: 1,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: '#lab',
                start: 'top 85%',
                end: 'center 45%',
                scrub: 0.5
              }
            }
          )
        })
      }

      // 第 5 屏：收尾大字揭示（仅桌面端）
      if (!isMobile && ScrollTrigger) {
        const outroChars = gsap.utils.toArray('.tangly-p-outro .tangly-char')
        if (outroChars.length > 0) {
          gsap.from(outroChars, {
            yPercent: 110,
            opacity: 0,
            stagger: 0.025,
            duration: 0.85,
            ease: 'power4.out',
            scrollTrigger: {
              trigger: '.tangly-p-outro',
              start: 'top 80%',
              once: true
            }
          })
        }
      }
    },
    [posts.length]
  )

  return (
    <main ref={posterRef} className='tangly-poster'>
      <PosterStyle />
      <CursorGlow />
      <div className='tangly-scroll-progress-wrap' aria-hidden='true'>
        <div className='tangly-scroll-progress-bar' />
      </div>

      {/* 第 1 屏：全屏暗色电影感海报首屏 */}
      <section className='tangly-p-hero'>
        <PosterCanvas />
        <div className='tangly-p-hero-inner tangly-p-container flex w-full flex-col justify-between gap-10'>
          <div className='max-w-5xl'>
            <div className='tangly-p-kicker tangly-p-hero-fade'>
              <span className='tangly-p-kicker-dot' aria-hidden='true' />
              <span>{c('TANGLY_POSTER_KICKER')}</span>
            </div>

            <h1 className='tangly-p-hero-title mt-6'>
              <SplitReveal text={c('TANGLY_POSTER_TITLE')} />
            </h1>

            <div className='mt-8 flex flex-col justify-between gap-8 lg:flex-row lg:items-end'>
              <div>
                <p className='tangly-p-hero-intro tangly-p-hero-fade'>
                  {c('TANGLY_POSTER_INTRO')}
                </p>

                <div className='tangly-p-hero-fade mt-7 flex flex-wrap items-center gap-3.5'>
                  <MagneticButton href={c('TANGLY_POSTER_PRIMARY_URL')} primary>
                    {c('TANGLY_POSTER_PRIMARY_TEXT')}
                  </MagneticButton>
                  <MagneticButton href={c('TANGLY_POSTER_SECONDARY_URL')}>
                    {c('TANGLY_POSTER_SECONDARY_TEXT')}
                  </MagneticButton>
                </div>
              </div>

              <div className='tangly-p-hero-fade hidden shrink-0 lg:block'>
                <div className='tangly-scroll-cue' aria-hidden='true'>
                  <span>SCROLL</span>
                  <span className='tangly-scroll-line' />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 第 2 屏：我在想的问题（左粘性标题 + 右侧放大高亮卡片） */}
      <section id='questions' className='tangly-p-questions'>
        <div className='tangly-p-container grid w-full grid-cols-1 gap-10 lg:grid-cols-12'>
          <div className='lg:col-span-4 lg:sticky lg:top-28 lg:self-start'>
            <div className='tangly-p-kicker'>
              <span className='tangly-p-kicker-dot' aria-hidden='true' />
              <span>{c('TANGLY_POSTER_QUESTIONS_LABEL')}</span>
            </div>
            <h2 className='tangly-serif mt-4 text-3xl font-bold tracking-tight sm:text-4xl'>
              先搞清楚真问题，再动手做产品。
            </h2>
            <p className='tangly-p-muted mt-3 text-sm leading-6'>
              不追每周刷屏的新名词，只盯这三件能沉淀下来的事。
            </p>
          </div>

          <div className='flex flex-col gap-5 lg:col-span-8'>
            {questions.map((item, idx) => (
              <div key={item.question} className='tangly-q-card'>
                <div className='tangly-q-num'>0{idx + 1}</div>
                <h3 className='tangly-q-title mt-3'>{item.question}</h3>
                {item.note && (
                  <p className='tangly-mono tangly-p-muted mt-3 text-xs sm:text-sm'>
                    {item.note}
                  </p>
                )}
              </div>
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
              <span>02 / LAB EXPERIMENTS</span>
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

        <div className='px-5 md:px-10'>
          <div ref={trackRef} className='tangly-lab-track'>
            {labPosts.length > 0 ? (
              labPosts.map((post, idx) => {
                const cover = post?.pageCoverThumbnail || post?.pageCover
                const tag = post?.category || post?.tags?.[0] || '实验日志'
                const expId = `EXP-${String(idx + 1).padStart(2, '0')}`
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
                      {cover && !String(cover).includes('bg_image') && (
                        <LazyImage
                          src={cover}
                          alt={post?.title || expId}
                          className='h-full w-full object-cover'
                        />
                      )}
                    </div>
                    <div className='tangly-exp-scrim' aria-hidden='true' />

                    <div className='tangly-exp-badge'>
                      <span className='text-[#ff5a1f]'>{expId}</span>
                      <span aria-hidden='true'>·</span>
                      <span>{tag}</span>
                    </div>

                    <div className='tangly-exp-content'>
                      <div className='tangly-mono tangly-p-muted text-xs'>
                        {post?.publishDay || post?.lastEditedDay || '最近更新'}
                      </div>
                      <h3 className='tangly-serif mt-2 line-clamp-2 text-xl leading-snug font-bold text-[#f2f0eb] sm:text-2xl'>
                        {post?.title}
                      </h3>
                      {post?.summary && (
                        <p className='tangly-p-muted mt-2.5 line-clamp-2 text-sm leading-6'>
                          {post.summary}
                        </p>
                      )}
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
        </div>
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
              className='tangly-mono text-xs tracking-wider text-[#9a968d] transition hover:text-[#ff5a1f]'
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
              blogPosts.map((post, idx) => (
                <SmartLink
                  key={post.id}
                  href={post.link}
                  target='_blank'
                  rel='noreferrer'
                  style={{ animationDelay: `${idx * 70}ms` }}
                  className='tangly-w-row tangly-w-row-in group'
                >
                  <div className='flex items-baseline justify-between gap-6'>
                    <div className='min-w-0 flex-1'>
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

      {/* 第 5 屏：收尾邀请 + NotionNext 过往一行 */}
      <section id='contact' className='tangly-p-outro'>
        <div className='tangly-p-outro-glow' aria-hidden='true' />
        <div className='tangly-p-container relative z-10'>
          <div className='tangly-p-kicker'>
            <span className='tangly-p-kicker-dot' aria-hidden='true' />
            <span>04 / OPEN LAB</span>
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

  return (
    <div
      id='theme-tangly'
      className={`${siteConfig('FONT_STYLE')} flex min-h-screen flex-col`}
    >
      <Style accentOverride={accentOverride} />
      <SiteHeader />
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
