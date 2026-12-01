import Comment from '@/components/Comment'
import { Moon, Sun } from '@/components/HeroIcons'
import LazyImage from '@/components/LazyImage'
import NotionPage from '@/components/NotionPage'
import ShareBar from '@/components/ShareBar'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
import { useEffect, useRef } from 'react'
import CONFIG from './config'
import Style from './style'

const c = key => siteConfig(key, CONFIG[key], CONFIG)

const splitItems = key =>
  String(c(key) || '')
    .split(',')
    .map(item => item.trim())
    .filter(Boolean)

const siteName = () =>
  c('TANGLY_NAME') || siteConfig('AUTHOR') || siteConfig('TITLE') || 'Tangly'

const heroTitle = () =>
  c('TANGLY_TITLE') || siteConfig('AUTHOR') || siteConfig('TITLE') || 'Tangly'

const isExternal = href => typeof href === 'string' && /^https?:\/\//.test(href)

const getPostHref = post => post?.href || (post?.slug ? `/${post.slug}` : '#')

const getIconSrc = icon =>
  typeof icon === 'string' && icon.startsWith('/icons/')
    ? `https://www.notion.so${icon}`
    : icon

const parseWork = raw => {
  const [name = '', summary = '', metric = '', href = ''] = raw
    .split('|')
    .map(part => part.trim())
  return { name, summary, metric, href: href || '#' }
}

const parseNow = raw => {
  const [title = '', progress = ''] = raw.split('|').map(part => part.trim())
  return { title, progress }
}

const collectSocialLinks = () => {
  const items = [
    { label: 'GitHub', value: siteConfig('CONTACT_GITHUB') },
    { label: 'X / Twitter', value: siteConfig('CONTACT_TWITTER') },
    { label: 'Telegram', value: siteConfig('CONTACT_TELEGRAM') },
    { label: '微博', value: siteConfig('CONTACT_WEIBO') },
    { label: 'Bilibili', value: siteConfig('CONTACT_BILIBILI') },
    { label: 'YouTube', value: siteConfig('CONTACT_YOUTUBE') },
    { label: 'Email', value: siteConfig('CONTACT_EMAIL'), isEmail: true }
  ]

  return items
    .filter(item => Boolean(item.value))
    .map(item => ({
      label: item.label,
      href:
        item.isEmail && !String(item.value).startsWith('mailto:')
          ? `mailto:${item.value}`
          : item.value
    }))
}

const pickFeaturedPosts = (posts = []) => {
  const limit = Number(c('TANGLY_WRITING_COUNT')) || 6
  const featuredTag = String(c('TANGLY_FEATURED_TAG') || '精选').trim()

  if (!featuredTag) return posts.slice(0, limit)

  const featured = posts.filter(
    post => Array.isArray(post?.tags) && post.tags.includes(featuredTag)
  )

  if (featured.length >= limit) return featured.slice(0, limit)
  if (featured.length > 0) {
    const featuredIds = new Set(featured.map(p => p.id || p.slug || p.title))
    const rest = posts.filter(
      p => !featuredIds.has(p.id || p.slug || p.title)
    )
    return [...featured, ...rest].slice(0, limit)
  }

  return posts.slice(0, limit)
}

const handleSpotlightMove = e => {
  const rect = e.currentTarget.getBoundingClientRect()
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`)
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`)
}

/* ------------------------------------------------------------------ *
 * 基础组件
 * ------------------------------------------------------------------ */

const ActionLink = ({ href, children, primary = false, className = '' }) => (
  <SmartLink
    href={href}
    target={isExternal(href) ? '_blank' : undefined}
    rel={isExternal(href) ? 'noreferrer' : undefined}
    className={`${primary ? 'tangly-btn-primary' : 'tangly-btn-secondary'} ${className}`}
  >
    {children}
  </SmartLink>
)

const SectionHead = ({ index, title, description, action }) => (
  <div className='tangly-section-head' data-reveal=''>
    <div className='min-w-0'>
      <div className='tangly-section-index'>{index}</div>
      <h2 className='tangly-section-title'>{title}</h2>
      {description && (
        <p className='tangly-muted mt-3 max-w-2xl text-sm leading-7 sm:text-base'>
          {description}
        </p>
      )}
    </div>
    {action && <div className='shrink-0'>{action}</div>}
  </div>
)

const SiteAvatar = ({ icon, title }) => {
  const iconSrc = getIconSrc(icon)

  if (
    typeof iconSrc === 'string' &&
    (iconSrc.startsWith('http') ||
      iconSrc.startsWith('data:') ||
      iconSrc.startsWith('/'))
  ) {
    return (
      <LazyImage
        priority
        src={iconSrc}
        fallbackSrc='/avatar.svg'
        alt={title}
        className='h-12 w-12 rounded-full border border-[var(--tangly-hairline)] object-cover'
      />
    )
  }

  return (
    <div className='flex h-12 w-12 items-center justify-center rounded-full border border-[var(--tangly-hairline)] bg-[var(--tangly-console-card)] text-lg font-semibold'>
      {iconSrc || 'T'}
    </div>
  )
}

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

/* ------------------------------------------------------------------ *
 * 顶栏
 * ------------------------------------------------------------------ */

const SiteHeader = () => {
  const router = useRouter()
  const isHome = router.pathname === '/'
  const prefix = isHome ? '' : '/'

  return (
    <header className='tangly-header'>
      <div className='tangly-container flex h-16 items-center justify-between gap-4'>
        <div className='flex items-center gap-6'>
          <SmartLink
            href='/'
            className='tangly-serif text-base font-bold tracking-tight whitespace-nowrap'
          >
            {siteName()}
          </SmartLink>

          <nav
            aria-label='主导航'
            className='hidden items-center gap-5 text-sm md:flex'
          >
            {[
              [`${prefix}#works`, '代表作'],
              [`${prefix}#now`, '正在做'],
              [`${prefix}#writing`, '文章'],
              [`${prefix}#about`, '关于'],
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
          <DarkModeButton />
        </div>
      </div>
    </header>
  )
}

/* ------------------------------------------------------------------ *
 * 首页五个核心区块 + 跑马灯
 * ------------------------------------------------------------------ */

const HeroSection = ({ siteIcon, posts = [] }) => {
  const labLogs = posts.slice(0, 4)

  return (
    <section className='tangly-hero'>
      <div className='tangly-container grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center'>
        {/* 左侧：7 列编辑风主张 */}
        <div className='lg:col-span-7'>
          <div className='flex items-center gap-3.5'>
            <SiteAvatar icon={siteIcon} title={heroTitle()} />
            <div>
              <div className='tangly-kicker'>
                <span className='tangly-kicker-box' aria-hidden='true' />
                <span>{c('TANGLY_KICKER')}</span>
              </div>
              <div className='tangly-mono tangly-muted mt-0.5 text-xs'>
                tangly1024.com
              </div>
            </div>
          </div>

          <h1 className='tangly-hero-title mt-7'>{heroTitle()}</h1>

          <p className='tangly-hero-tagline mt-5 max-w-2xl'>
            {c('TANGLY_TAGLINE')}
          </p>

          {c('TANGLY_DESCRIPTION') && (
            <p className='tangly-muted mt-4 max-w-xl text-sm leading-7 sm:text-base sm:leading-7'>
              {c('TANGLY_DESCRIPTION')}
            </p>
          )}

          <div className='mt-8 flex flex-wrap items-center gap-3'>
            <ActionLink href={c('TANGLY_PRIMARY_URL')} primary>
              {c('TANGLY_PRIMARY_TEXT')}
              {isExternal(c('TANGLY_PRIMARY_URL')) && (
                <span aria-hidden='true'>↗</span>
              )}
            </ActionLink>
            <ActionLink href={c('TANGLY_SECONDARY_URL')}>
              {c('TANGLY_SECONDARY_TEXT')}
              {isExternal(c('TANGLY_SECONDARY_URL')) && (
                <span aria-hidden='true'>↗</span>
              )}
            </ActionLink>
          </div>
        </div>

        {/* 右侧：5 列实验日志面板（点阵纹理 + 光晕 + 真实文章） */}
        <div className='tangly-lab-wrap lg:col-span-5'>
          <div className='tangly-lab-panel'>
            <div className='tangly-lab-head'>
              <div className='tangly-mono text-xs font-semibold tracking-wider uppercase'>
                LAB LOG · 实验日志
              </div>
              <SmartLink
                href='/archive'
                className='tangly-mono tangly-nav-link text-xs'
              >
                全部 →
              </SmartLink>
            </div>

            <div>
              {labLogs.length > 0 ? (
                labLogs.map(post => (
                  <SmartLink
                    key={post.id || post.slug || post.title}
                    href={getPostHref(post)}
                    className='tangly-lab-item group'
                  >
                    <span className='tangly-mono tangly-muted shrink-0 text-xs'>
                      {post?.publishDay || post?.lastEditedDay || '近期'}
                    </span>
                    <span className='tangly-lab-title min-w-0 flex-1 truncate text-sm font-medium'>
                      {post?.title}
                    </span>
                    <span
                      aria-hidden='true'
                      className='tangly-arrow tangly-muted shrink-0 text-xs'
                    >
                      ↗
                    </span>
                  </SmartLink>
                ))
              ) : (
                <div className='tangly-muted p-6 text-center text-sm'>
                  暂无公开记录
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const MarqueeBand = () => {
  const keywords = splitItems('TANGLY_MARQUEE_ITEMS')
  if (keywords.length === 0) return null

  const renderGroup = (isDup = false) => (
    <div
      className={`flex shrink-0 items-center gap-6 px-3 ${isDup ? 'tangly-marquee-dup' : ''}`}
      aria-hidden={isDup ? 'true' : undefined}
    >
      {keywords.map(word => (
        <span
          key={`${isDup ? 'dup' : 'main'}-${word}`}
          className='tangly-mono tangly-muted inline-flex items-center gap-6 text-xs tracking-wider uppercase whitespace-nowrap'
        >
          <span>{word}</span>
          <span className='text-[var(--tangly-accent)]' aria-hidden='true'>
            ·
          </span>
        </span>
      ))}
    </div>
  )

  return (
    <div className='tangly-marquee-band'>
      <div className='tangly-marquee-track'>
        {renderGroup(false)}
        {renderGroup(true)}
      </div>
    </div>
  )
}

const WorksSection = () => {
  const works = splitItems('TANGLY_WORKS').map(parseWork)
  if (works.length === 0) return null

  return (
    <section id='works' className='tangly-section'>
      <div className='tangly-container'>
        <SectionHead
          index='01 / WORKS'
          title={c('TANGLY_WORKS_TITLE')}
          description={c('TANGLY_WORKS_DESCRIPTION')}
        />

        <div className='grid gap-4 md:grid-cols-3'>
          {works.map((work, idx) => {
            const external = isExternal(work.href)
            const isHeroCard = idx === 0
            const isWideFooterCard = idx === 3

            return (
              <SmartLink
                key={work.name}
                href={work.href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noreferrer' : undefined}
                onMouseMove={handleSpotlightMove}
                data-reveal=''
                style={{ '--reveal-delay': `${idx * 70}ms` }}
                className={`tangly-bento-card group flex flex-col justify-between gap-6 ${
                  isHeroCard
                    ? 'md:col-span-2 md:row-span-2 md:p-8'
                    : isWideFooterCard
                      ? 'md:col-span-3 md:flex-row md:items-center'
                      : ''
                }`}
              >
                <div>
                  <div className='flex items-start justify-between gap-3'>
                    <h3
                      className={`font-semibold tracking-tight group-hover:text-[var(--tangly-accent)] ${
                        isHeroCard
                          ? 'tangly-serif text-2xl sm:text-3xl'
                          : 'text-lg'
                      }`}
                    >
                      {work.name}
                    </h3>
                    <span
                      aria-hidden='true'
                      className='tangly-arrow tangly-muted text-base'
                    >
                      {external ? '↗' : '→'}
                    </span>
                  </div>
                  {work.summary && (
                    <p
                      className={`tangly-muted mt-3 leading-7 ${
                        isHeroCard ? 'max-w-lg text-base' : 'text-sm'
                      }`}
                    >
                      {work.summary}
                    </p>
                  )}
                </div>

                {work.metric && (
                  <div className='relative z-10'>
                    {isHeroCard ? (
                      <div className='border-t border-[var(--tangly-hairline)] pt-5'>
                        <div className='tangly-bento-hero-metric'>
                          {work.metric}
                        </div>
                        <div className='tangly-mono tangly-muted mt-1.5 text-xs'>
                          GitHub 开源社区持续维护中
                        </div>
                      </div>
                    ) : (
                      <span className='tangly-metric-badge'>{work.metric}</span>
                    )}
                  </div>
                )}
              </SmartLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}

const NowSection = () => {
  const items = splitItems('TANGLY_NOW').map(parseNow).slice(0, 3)
  if (items.length === 0) return null

  return (
    <section id='now' className='tangly-section'>
      <div className='tangly-container'>
        <SectionHead
          index='02 / NOW'
          title={c('TANGLY_NOW_TITLE')}
          description={c('TANGLY_NOW_DESCRIPTION')}
        />

        <div className='tangly-timeline'>
          {items.map((item, idx) => (
            <div
              key={item.title}
              data-reveal=''
              style={{ '--reveal-delay': `${idx * 90}ms` }}
              className='tangly-timeline-item'
            >
              <div className='tangly-timeline-node'>
                <span className='tangly-timeline-dot' aria-hidden='true' />
                <span>0{idx + 1}</span>
              </div>
              <h3 className='mt-4 text-lg font-semibold'>{item.title}</h3>
              {item.progress && (
                <p className='tangly-muted mt-2 text-sm leading-7'>
                  {item.progress}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

const PostRow = ({ post, index }) => (
  <SmartLink
    href={getPostHref(post)}
    data-reveal=''
    style={
      typeof index === 'number'
        ? { '--reveal-delay': `${Math.min(index, 6) * 55}ms` }
        : undefined
    }
    className='tangly-post-row group'
  >
    <div className='flex items-baseline justify-between gap-4'>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-baseline gap-x-4 gap-y-1'>
          {typeof index === 'number' && (
            <span className='tangly-post-num w-8 shrink-0'>
              {String(index + 1).padStart(2, '0')}
            </span>
          )}
          <span className='tangly-mono tangly-muted w-24 shrink-0 text-xs'>
            {post?.publishDay || post?.lastEditedDay || '近期'}
          </span>
          <h3 className='tangly-post-title text-base font-semibold sm:text-lg'>
            {post?.title}
          </h3>
        </div>
        {post?.summary && (
          <p
            className={`tangly-muted mt-2 line-clamp-2 max-w-3xl text-sm leading-6 ${
              typeof index === 'number' ? 'md:pl-40' : 'md:pl-28'
            }`}
          >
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

const WritingSection = ({ posts, postCount }) => {
  const featured = pickFeaturedPosts(posts)
  const total = postCount ?? posts?.length ?? 0

  return (
    <section id='writing' className='tangly-section'>
      <div className='tangly-container'>
        <SectionHead
          index='03 / WRITING'
          title={c('TANGLY_WRITING_TITLE')}
          description={c('TANGLY_WRITING_DESCRIPTION')}
          action={
            total > 0 && (
              <ActionLink href='/archive'>查看全部 {total} 篇</ActionLink>
            )
          }
        />

        <div>
          {featured.length > 0 ? (
            featured.map((post, idx) => (
              <PostRow
                key={post.id || post.slug || post.title}
                post={post}
                index={idx}
              />
            ))
          ) : (
            <EmptyState title='暂无公开文章' />
          )}
        </div>
      </div>
    </section>
  )
}

const AboutSection = () => {
  const socialLinks = collectSocialLinks()

  return (
    <section id='about' className='tangly-section border-b-0'>
      <div className='tangly-container'>
        <SectionHead
          index='04 / ABOUT'
          title={c('TANGLY_ABOUT_TITLE')}
          action={
            c('TANGLY_ABOUT_MORE_URL') && (
              <ActionLink href={c('TANGLY_ABOUT_MORE_URL')}>
                {c('TANGLY_ABOUT_MORE_TEXT')} →
              </ActionLink>
            )
          }
        />

        <blockquote className='tangly-quote max-w-3xl' data-reveal=''>
          {c('TANGLY_ABOUT_BODY')}
        </blockquote>

        {socialLinks.length > 0 && (
          <div
            className='mt-8 flex flex-wrap gap-2.5'
            data-reveal=''
            style={{ '--reveal-delay': '80ms' }}
          >
            {socialLinks.map(link => (
              <SmartLink
                key={link.label}
                href={link.href}
                target={isExternal(link.href) ? '_blank' : undefined}
                rel={isExternal(link.href) ? 'noreferrer' : undefined}
                className='tangly-social-link'
              >
                <span>{link.label}</span>
                <span aria-hidden='true' className='tangly-muted text-xs'>
                  ↗
                </span>
              </SmartLink>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

const EmptyState = ({ title = '暂无内容' }) => (
  <div className='tangly-muted rounded-lg border border-dashed border-[var(--tangly-hairline)] p-8 text-center text-sm'>
    {title}
  </div>
)

/* ------------------------------------------------------------------ *
 * 页脚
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
 * Layouts
 * ------------------------------------------------------------------ */

const LayoutBase = ({ children }) => {
  const accentOverride = c('TANGLY_COLOR_ACCENT')
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const targets = Array.from(root.querySelectorAll('[data-reveal]'))
    if (targets.length === 0) return

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach(el => el.classList.add('is-visible'))
      return
    }

    root.classList.add('js-reveal')

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    )

    targets.forEach(el => {
      const rect = el.getBoundingClientRect()
      if (rect.top < window.innerHeight) {
        el.classList.add('is-visible')
      } else {
        observer.observe(el)
      }
    })

    return () => observer.disconnect()
  })

  return (
    <div
      id='theme-tangly'
      ref={rootRef}
      className={`${siteConfig('FONT_STYLE')} flex min-h-screen flex-col`}
    >
      <Style accentOverride={accentOverride} />
      <SiteHeader />
      <div className='flex-1'>{children}</div>
      <TanglyFooter />
    </div>
  )
}

const LayoutIndex = props => {
  const siteIcon =
    props?.siteInfo?.icon ||
    siteConfig('AVATAR', '/avatar.svg', props?.NOTION_CONFIG) ||
    '/avatar.svg'
  const posts = props?.posts || []

  return (
    <main>
      <HeroSection siteIcon={siteIcon} posts={posts} />
      <MarqueeBand />
      <WorksSection />
      <NowSection />
      <WritingSection posts={posts} postCount={props?.postCount} />
      <AboutSection />
    </main>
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
      description='按时间记录的思考、工具实践与一人公司笔记。'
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
    <ActionLink href='/' primary>
      返回首页
    </ActionLink>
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
