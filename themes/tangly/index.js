import Comment from '@/components/Comment'
import { Moon, Sun } from '@/components/HeroIcons'
import LazyImage from '@/components/LazyImage'
import NotionPage from '@/components/NotionPage'
import ShareBar from '@/components/ShareBar'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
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

const DarkModeButton = () => {
  const { isDarkMode, toggleDarkMode } = useGlobal()

  return (
    <button
      type='button'
      onClick={toggleDarkMode}
      aria-label={isDarkMode ? '切换浅色模式' : '切换深色模式'}
      title={isDarkMode ? '切换浅色模式' : '切换深色模式'}
      className='tangly-icon-btn'
    >
      <span className='h-[18px] w-[18px]'>
        {isDarkMode ? <Sun /> : <Moon />}
      </span>
    </button>
  )
}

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
          {c('TANGLY_STATUS_TEXT') && (
            <span className='tangly-status-pill hidden sm:inline-flex'>
              <span className='tangly-status-dot' aria-hidden='true' />
              {c('TANGLY_STATUS_TEXT')}
            </span>
          )}
          {!isHome && <DarkModeButton />}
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
  const questionsRef = useRef(null)
  const labRef = useRef(null)
  const trackRef = useRef(null)

  const posts = props?.posts || []
  const postCount = props?.postCount ?? posts.length
  const labPosts = posts.slice(0, 6)
  const thinkingPosts =
    posts.length > 6 ? posts.slice(6, 12) : posts.slice(0, 6)
  const questions = splitItems('TANGLY_POSTER_QUESTIONS')
    .map(parseQuestion)
    .slice(0, 3)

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

      // 桌面端开启视差与固定滚动叙事
      if (!isMobile && ScrollTrigger) {
        // 首屏视差
        gsap.to('.tangly-p-hero-inner', {
          yPercent: -15,
          ease: 'none',
          scrollTrigger: {
            trigger: '.tangly-p-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        })
        gsap.to('.tangly-poster-bg', {
          scale: 1.1,
          ease: 'none',
          scrollTrigger: {
            trigger: '.tangly-p-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true
          }
        })

        // 第 2 屏：我在想的问题（固定滚动逐条高亮）
        const qItems = gsap.utils.toArray('.tangly-q-item')
        const qNums = gsap.utils.toArray('.tangly-q-num')
        if (questionsRef.current && qItems.length > 0) {
          gsap.set(qItems, { opacity: 0.15 })
          gsap.set('.tangly-q-progress', { scaleY: 0 })

          const qTl = gsap.timeline({
            scrollTrigger: {
              trigger: questionsRef.current,
              pin: true,
              start: 'top top',
              end: '+=220%',
              scrub: 0.6
            }
          })

          qTl.to('.tangly-q-progress', { scaleY: 1, ease: 'none', duration: qItems.length }, 0)
          qItems.forEach((item, i) => {
            qTl.to(item, { opacity: 1, duration: 0.6, ease: 'power2.out' }, i)
            if (qNums[i]) {
              qTl.to(qNums[i], { color: '#ff5a1f', duration: 0.4 }, i)
            }
            if (i > 0) {
              qTl.to(qItems[i - 1], { opacity: 0.35, duration: 0.5 }, i)
            }
          })
        }

        // 第 3 屏：实验进行中横向长廊
        const track = trackRef.current
        if (labRef.current && track) {
          const getDistance = () =>
            Math.max(0, track.scrollWidth - window.innerWidth + 96)

          if (getDistance() > 0) {
            const hTween = gsap.to(track, {
              x: () => -getDistance(),
              ease: 'none',
              scrollTrigger: {
                trigger: labRef.current,
                pin: true,
                start: 'top top',
                end: () => `+=${track.scrollWidth}`,
                scrub: 0.8,
                invalidateOnRefresh: true
              }
            })

            gsap.utils.toArray('.tangly-exp-media').forEach(media => {
              gsap.fromTo(
                media,
                { xPercent: -6 },
                {
                  xPercent: 6,
                  ease: 'none',
                  scrollTrigger: {
                    trigger: media,
                    containerAnimation: hTween,
                    start: 'left right',
                    end: 'right left',
                    scrub: true
                  }
                }
              )
            })
          }
        }
      }

      // 第 4 屏：思考行依次淡入（仅桌面端）
      if (!isMobile && ScrollTrigger) {
        const rows = gsap.utils.toArray('.tangly-w-row')
        if (rows.length > 0) {
          gsap.set(rows, { opacity: 0, y: 24 })
          ScrollTrigger.batch(rows, {
            start: 'top 88%',
            onEnter: batch =>
              gsap.to(batch, {
                opacity: 1,
                y: 0,
                stagger: 0.08,
                duration: 0.65,
                ease: 'power3.out'
              }),
            once: true
          })
        }

        // 第 5 屏：收尾大字揭示（仅桌面端）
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

      {/* 第 2 屏：我在想的问题（桌面端 Pin 逐条高亮） */}
      <section id='questions' ref={questionsRef} className='tangly-p-questions'>
        <div className='tangly-p-container w-full'>
          <div className='tangly-p-kicker mb-8'>
            <span className='tangly-p-kicker-dot' aria-hidden='true' />
            <span>{c('TANGLY_POSTER_QUESTIONS_LABEL')}</span>
          </div>

          <div className='tangly-q-rail'>
            <div className='tangly-q-track-line' aria-hidden='true'>
              <div className='tangly-q-progress' />
            </div>

            {questions.map((item, idx) => (
              <div key={item.question} className='tangly-q-item'>
                <div className='tangly-q-num'>0{idx + 1}</div>
                <h2 className='tangly-q-title mt-2'>{item.question}</h2>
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

      {/* 第 3 屏：实验进行中（桌面端横向滚动长廊） */}
      <section id='lab' ref={labRef} className='tangly-p-lab'>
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
          <p className='tangly-p-muted max-w-md text-sm leading-6'>
            {c('TANGLY_POSTER_LAB_DESC')}
          </p>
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

      {/* 第 4 屏：最近的思考（大字清单 + 悬停摘要展开） */}
      <section id='writing' className='tangly-p-writing'>
        <div className='tangly-p-container'>
          <div className='mb-10 flex flex-wrap items-end justify-between gap-4'>
            <div>
              <div className='tangly-p-kicker'>
                <span className='tangly-p-kicker-dot' aria-hidden='true' />
                <span>03 / WRITING</span>
              </div>
              <h2 className='tangly-serif mt-3 text-3xl font-bold tracking-tight sm:text-5xl'>
                {c('TANGLY_POSTER_WRITING_TITLE')}
              </h2>
            </div>
            <SmartLink
              href='/archive'
              className='tangly-mono text-xs tracking-wider text-[#9a968d] transition hover:text-[#ff5a1f]'
            >
              查看全部 {postCount} 篇 →
            </SmartLink>
          </div>

          <div>
            {thinkingPosts.length > 0 ? (
              thinkingPosts.map(post => (
                <SmartLink
                  key={post.id || post.slug || post.title}
                  href={getPostHref(post)}
                  className='tangly-w-row group'
                >
                  <div className='flex items-baseline justify-between gap-6'>
                    <div className='min-w-0 flex-1'>
                      <div className='flex flex-col gap-2 md:flex-row md:items-baseline md:gap-8'>
                        <span className='tangly-mono tangly-p-muted w-28 shrink-0 text-xs'>
                          {post?.publishDay || post?.lastEditedDay || '近期'}
                        </span>
                        <div className='min-w-0 flex-1'>
                          <h3 className='tangly-w-title'>{post?.title}</h3>
                          {post?.summary && (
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
              <EmptyState title='暂无思考文章' />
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
  const meta = [
    post?.publishDay || post?.lastEditedDay,
    post?.category,
    ...(post?.tags || [])
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <main className='tangly-prose py-12'>
      <div className='tangly-post-meta'>
        <SmartLink href='/' className='tangly-nav-link'>
          ← 返回首页
        </SmartLink>
        {meta && <span className='tangly-mono tangly-muted text-xs'>{meta}</span>}
      </div>
      <article id='article-wrapper'>
        {post ? (
          <>
            <NotionPage {...props} />
            <ShareBar post={post} />
            <Comment frontMatter={post} />
          </>
        ) : (
          <EmptyState title='没有找到内容' />
        )}
      </article>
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
