import Comment from '@/components/Comment'
import { Moon, Sun } from '@/components/HeroIcons'
import LazyImage from '@/components/LazyImage'
import NotionPage from '@/components/NotionPage'
import ShareBar from '@/components/ShareBar'
import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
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
  <div className='tangly-section-head'>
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
        className='h-14 w-14 rounded-full border border-[var(--tangly-hairline)] object-cover'
      />
    )
  }

  return (
    <div className='flex h-14 w-14 items-center justify-center rounded-full border border-[var(--tangly-hairline)] bg-[var(--tangly-console-card)] text-xl font-semibold'>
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
            className='text-base font-semibold tracking-tight whitespace-nowrap'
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
 * 首页五个核心区块
 * ------------------------------------------------------------------ */

const HeroSection = ({ siteIcon }) => (
  <section className='tangly-hero'>
    <div className='tangly-container'>
      <div className='flex items-center gap-4'>
        <SiteAvatar icon={siteIcon} title={heroTitle()} />
        <div>
          <div className='tangly-kicker'>{c('TANGLY_KICKER')}</div>
          <div className='tangly-muted mt-1 text-sm'>tangly1024.com</div>
        </div>
      </div>

      <h1 className='tangly-hero-title mt-8 max-w-4xl'>{heroTitle()}</h1>

      <p className='tangly-hero-tagline mt-5 max-w-3xl'>
        {c('TANGLY_TAGLINE')}
      </p>

      {c('TANGLY_DESCRIPTION') && (
        <p className='tangly-muted mt-4 max-w-2xl text-base leading-7 sm:text-lg sm:leading-8'>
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
        </ActionLink>
      </div>
    </div>
  </section>
)

const WorksSection = () => {
  const works = splitItems('TANGLY_WORKS').map(parseWork)
  if (works.length === 0) return null

  return (
    <section id='works' className='tangly-section'>
      <div className='tangly-container'>
        <SectionHead
          index='01 / 代表作'
          title={c('TANGLY_WORKS_TITLE')}
          description={c('TANGLY_WORKS_DESCRIPTION')}
        />

        <div className='grid gap-4 md:grid-cols-3'>
          {works.map(work => {
            const external = isExternal(work.href)
            return (
              <SmartLink
                key={work.name}
                href={work.href}
                target={external ? '_blank' : undefined}
                rel={external ? 'noreferrer' : undefined}
                className='tangly-card group flex flex-col justify-between gap-6'
              >
                <div>
                  <div className='flex items-start justify-between gap-3'>
                    <h3 className='text-lg font-semibold tracking-tight group-hover:text-[var(--tangly-accent)]'>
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
                    <p className='tangly-muted mt-3 text-sm leading-6'>
                      {work.summary}
                    </p>
                  )}
                </div>

                {work.metric && (
                  <div>
                    <span className='tangly-metric-badge'>{work.metric}</span>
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
          index='02 / 正在做'
          title={c('TANGLY_NOW_TITLE')}
          description={c('TANGLY_NOW_DESCRIPTION')}
        />

        <div className='grid gap-4 md:grid-cols-3'>
          {items.map((item, idx) => (
            <div key={item.title} className='tangly-card'>
              <div className='tangly-muted text-xs font-semibold tracking-widest tabular-nums'>
                0{idx + 1}
              </div>
              <h3 className='mt-3 text-base font-semibold'>{item.title}</h3>
              {item.progress && (
                <p className='tangly-muted mt-2 text-sm leading-6'>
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

const PostRow = ({ post }) => (
  <SmartLink href={getPostHref(post)} className='tangly-post-row group'>
    <div className='flex items-baseline justify-between gap-4'>
      <div className='min-w-0 flex-1'>
        <div className='flex flex-wrap items-baseline gap-x-4 gap-y-1'>
          <span className='tangly-muted w-24 shrink-0 text-xs tabular-nums'>
            {post?.publishDay || post?.lastEditedDay || '最近更新'}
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

const WritingSection = ({ posts, postCount }) => {
  const featured = pickFeaturedPosts(posts)
  const total = postCount ?? posts?.length ?? 0

  return (
    <section id='writing' className='tangly-section'>
      <div className='tangly-container'>
        <SectionHead
          index='03 / 写作'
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
            featured.map(post => (
              <PostRow key={post.id || post.slug || post.title} post={post} />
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
          index='04 / 关于'
          title={c('TANGLY_ABOUT_TITLE')}
          action={
            c('TANGLY_ABOUT_MORE_URL') && (
              <ActionLink href={c('TANGLY_ABOUT_MORE_URL')}>
                {c('TANGLY_ABOUT_MORE_TEXT')} →
              </ActionLink>
            )
          }
        />

        <p className='max-w-2xl text-base leading-8 sm:text-lg'>
          {c('TANGLY_ABOUT_BODY')}
        </p>

        {socialLinks.length > 0 && (
          <div className='mt-6 flex flex-wrap gap-2.5'>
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

const LayoutIndex = props => {
  const siteIcon =
    props?.siteInfo?.icon ||
    siteConfig('AVATAR', '/avatar.svg', props?.NOTION_CONFIG) ||
    '/avatar.svg'
  const posts = props?.posts || []

  return (
    <main>
      <HeroSection siteIcon={siteIcon} />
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
        {meta && <span className='tangly-muted text-xs'>{meta}</span>}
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
    <h1 className='mt-3 text-3xl font-semibold tracking-tight sm:text-4xl'>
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
      <span className='tangly-muted tabular-nums'>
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
