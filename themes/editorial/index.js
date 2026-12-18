import AlgoliaSearchModal from '@/components/AlgoliaSearchModal'
import Comment from '@/components/Comment'
import {
  CopilotArticleEndCallout,
  CopilotDynamicIsland,
  CopilotHeroCommandBar,
  CopilotProvider,
  CopilotSelectionPopover,
  CopilotWorkspace
} from '@/components/TanglyCopilot'
import LoadingCover from '@/components/LoadingCover'
import replaceSearchResult from '@/components/Mark'
import NotionPage from '@/components/NotionPage'
import ShareBar from '@/components/ShareBar'
import SmartLink from '@/components/SmartLink'
import WWAds from '@/components/WWAds'
import DashboardBody from '@/components/ui/dashboard/DashboardBody'
import DashboardHeader from '@/components/ui/dashboard/DashboardHeader'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { isBrowser } from '@/lib/utils'
import { SignIn, SignUp } from '@clerk/nextjs'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import {
  ArticleInfo,
  ArticleLock,
  Catalog,
  CatalogFloat,
  CategoryGroup,
  PostGroupLatest,
  PostNavAround,
  ReadingProgress,
  TouchMeCard
} from './components/ArticleSections'
import CategoryItem from './components/CategoryItem'
import Footer from './components/Footer'
import Header from './components/Header'
import Hero from './components/Hero'
import {
  CTA,
  PostBannerGroupByCategory,
  PostListRecommend,
  PostListSimpleHorizontal
} from './components/HomeSections'
import {
  PostGroupArchive,
  PostListPage,
  PostListScroll,
  TagGroups
} from './components/ListSections'
import TagItemMini from './components/TagItemMini'
import CONFIG from './config'
import { edConfig } from './lib/configHelper'
import { ThemeGlobalEditorial } from './lib/context'
import { Style } from './style'

const IndexSkeleton = () => (
  <div className='ed-container py-12'>
    <div className='grid gap-10 lg:grid-cols-12'>
      <div className='space-y-4 lg:col-span-7'>
        <div className='aspect-[16/10] w-full animate-pulse rounded-xl bg-black/10 dark:bg-white/10' />
        <div className='h-8 w-3/4 animate-pulse rounded bg-black/10 dark:bg-white/10' />
        <div className='h-4 w-2/3 animate-pulse rounded bg-black/10 dark:bg-white/10' />
      </div>
      <div className='space-y-5 lg:col-span-5'>
        <div className='h-44 w-full animate-pulse rounded-xl bg-black/10 dark:bg-white/10' />
        <div className='h-28 w-full animate-pulse rounded-xl bg-black/10 dark:bg-white/10' />
        <div className='h-28 w-full animate-pulse rounded-xl bg-black/10 dark:bg-white/10' />
      </div>
    </div>
  </div>
)

const SlugSkeleton = () => (
  <div className='ed-container py-12'>
    <div className='mx-auto max-w-3xl space-y-4 text-center'>
      <div className='mx-auto h-5 w-40 animate-pulse rounded-full bg-black/10 dark:bg-white/10' />
      <div className='mx-auto h-10 w-4/5 animate-pulse rounded bg-black/10 dark:bg-white/10' />
      <div className='mx-auto h-5 w-2/3 animate-pulse rounded bg-black/10 dark:bg-white/10' />
    </div>
    <div className='mx-auto mt-8 aspect-video max-w-5xl animate-pulse rounded-xl bg-black/10 dark:bg-white/10' />
  </div>
)

/**
 * 基础布局容器（严格交由 NotionNext 全局 APPEARANCE 与 html.dark 驱动双模）
 */
const LayoutBase = props => {
  const { children } = props
  const [tocVisible, changeTocVisible] = useState(false)
  const searchModal = useRef(null)

  return (
    <ThemeGlobalEditorial.Provider
      value={{ searchModal, tocVisible, changeTocVisible }}>
      <CopilotProvider post={props?.post}>
        <Style />

        <div
          id='theme-editorial'
          className={`${siteConfig('FONT_STYLE')} flex min-h-screen w-full flex-col justify-between scroll-smooth`}>
          <Header {...props} />

          <main id='main' role='main' className='flex-grow'>
            {children}
          </main>

          <Footer title={siteConfig('TITLE')} />

          <LoadingCover />
          <AlgoliaSearchModal cRef={searchModal} {...props} />
          <CopilotDynamicIsland />
          <CopilotWorkspace />
        </div>
      </CopilotProvider>
    </ThemeGlobalEditorial.Provider>
  )
}

function parseListConfig(raw, fallback) {
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) return parsed
    } catch {
      return raw
        .split(',')
        .map(s => s.trim())
        .filter(Boolean)
    }
  }
  return fallback
}

function getAgedPostYearMonth(post, agedMonths = 24) {
  if (!post) return null
  const isArchivedTech =
    post.category === '技术归档' ||
    post.category === '技术工具' ||
    (Array.isArray(post.tags) &&
      post.tags.includes('技术工具') &&
      post.category === '技术归档')
  if (!isArchivedTech) return null

  const rawDate =
    post?.date?.start_date || post?.publishDay || post?.lastEditedDay || ''
  const ts = Date.parse(rawDate)
  if (Number.isNaN(ts)) return null

  const d = new Date(ts)
  const now = new Date()
  const monthsDiff =
    (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth())
  if (monthsDiff < Number(agedMonths || 24)) return null

  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  return `${yyyy}-${mm}`
}

/**
 * 杂志风首页：等高双栏 Hero -> 深石墨 Copilot 腰带 -> 01/LATEST 4列 -> 02/COLUMNS 2×2 Bento -> 归档条
 */
const LayoutIndex = props => {
  const posts = Array.isArray(props?.posts) ? props.posts : []
  const allNavPages = Array.isArray(props?.allNavPages) ? props.allNavPages : posts

  if (posts.length === 0) {
    return <IndexSkeleton />
  }

  const hiddenCategories = new Set(
    parseListConfig(
      edConfig('EDITORIAL_HOME_HIDDEN_CATEGORIES', null),
      ['技术归档', '技术工具']
    )
  )
  const visiblePosts = posts.filter(p => p && !hiddenCategories.has(p.category))
  const feedPosts = visiblePosts.length >= 3 ? visiblePosts : posts

  const pillarCounts = {}
  if (Array.isArray(props?.categoryOptions)) {
    for (const opt of props.categoryOptions) {
      if (opt?.name) pillarCounts[opt.name] = Number(opt.count || 0)
    }
  } else {
    for (const p of allNavPages) {
      if (p?.category) pillarCounts[p.category] = (pillarCounts[p.category] || 0) + 1
    }
  }
  const totalPostsCount = Number(props?.postCount || 0) || allNavPages.length || posts.length

  const subCount = Number(edConfig('EDITORIAL_HERO_SUB_POST_COUNT', 2)) || 2
  const latestCount = Number(edConfig('EDITORIAL_LATEST_POST_COUNT', 4)) || 4

  const heroTopPosts = feedPosts.slice(0, 1)
  const heroSubPosts = feedPosts.slice(1, 1 + subCount)
  const remainingPosts = feedPosts.slice(1 + heroSubPosts.length)
  const newPosts = remainingPosts.slice(0, latestCount)

  return (
    <div>
      <Hero
        topPosts={heroTopPosts}
        subPosts={heroSubPosts}
        pillarCounts={pillarCounts}
        totalPosts={totalPostsCount}
      />

      <div className='ed-container pt-4'>
        <CopilotHeroCommandBar />
      </div>

      <PostListSimpleHorizontal
        kicker='01 / LATEST'
        title='最新思考'
        href='/archive'
        posts={newPosts}
      />

      <PostBannerGroupByCategory {...props} />

      <CTA {...props} />
    </div>
  )
}

/**
 * 分类 / 标签 / 列表页
 */
const LayoutPostList = props => {
  const { category, tag, NOTION_CONFIG } = props
  const heading = category || tag || '全部文章'

  return (
    <div className='ed-container py-10 sm:py-12'>
      <div
        className='mb-8 pb-5'
        style={{ borderBottom: '1px solid var(--ed-line)' }}>
        <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>{category ? 'CATEGORY' : tag ? 'TAG' : 'ARCHIVE'}</span>
        </div>
        <h1
          className='ed-serif text-3xl font-bold tracking-tight sm:text-4xl'
          style={{ color: 'var(--ed-text)' }}>
          {heading}
        </h1>
      </div>

      {siteConfig('POST_LIST_STYLE', 'page', NOTION_CONFIG) === 'page' ? (
        <PostListPage {...props} />
      ) : (
        <PostListScroll {...props} />
      )}
    </div>
  )
}

/**
 * 文章详情三栏阅读页
 */
const LayoutSlug = props => {
  const { post, recommendPosts, prev, next, lock, validPassword } = props
  const { locale } = useGlobal()
  const router = useRouter()
  const waiting404 = Number(siteConfig('POST_WAITING_TIME_FOR_404', 8)) * 1000

  useEffect(() => {
    if (!post && router?.route?.indexOf('/[prefix]') === 0) {
      const timer = setTimeout(() => {
        if (isBrowser) {
          const article = document.querySelector('#article-wrapper #notion-article')
          if (!article) {
            router.push('/404')
          }
        }
      }, waiting404)
      return () => clearTimeout(timer)
    }
  }, [post, router, waiting404])

  if (lock) {
    return <ArticleLock validPassword={validPassword} />
  }

  if (!post) {
    return <SlugSkeleton />
  }

  return (
    <>
      <ReadingProgress />

      <ArticleInfo {...props} />

      <div className='ed-container py-10 sm:py-12'>
        <div className='grid grid-cols-1 gap-10 lg:grid-cols-12'>
          {/* 左栏：粘性极简目录 */}
          <aside className='hidden lg:col-span-3 lg:block xl:col-span-2'>
            <Catalog toc={post?.toc || []} className='sticky top-24' />
          </aside>

          {/* 中栏：正文 + 标签 + 分享 + 上下篇 + 评论 */}
          <article className='min-w-0 lg:col-span-6 xl:col-span-7'>
            <div className='mx-auto max-w-3xl'>
              {(() => {
                const agedYm = getAgedPostYearMonth(
                  post,
                  edConfig('EDITORIAL_AGED_POST_MONTHS', 24)
                )
                if (!agedYm) return null
                return (
                  <div
                    data-testid='aged-post-notice'
                    className='mb-6 rounded-xl border border-amber-500/30 bg-amber-50/80 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:bg-amber-950/30 dark:text-amber-100'>
                    ⏳ <strong>时效提示</strong>：本文记录于早期技术实践（{agedYm}），部分工具版本或生态可能已演进。最新工作流与思考请翻阅{' '}
                    <SmartLink
                      href='/category/AI%20协作与工程'
                      className='font-semibold underline underline-offset-4 hover:text-emerald-700 dark:hover:text-emerald-300'>
                      AI 协作与工程
                    </SmartLink>{' '}
                    专栏。
                  </div>
                )
              })()}

              <WWAds orientation='horizontal' className='!mt-0 mb-8 w-full' />

              <div id='article-wrapper'>
                <NotionPage post={post} />
              </div>

              <CopilotSelectionPopover />
              {post?.type === 'Post' && <CopilotArticleEndCallout />}

              <WWAds orientation='horizontal' className='my-8 w-full' />

              {post?.type !== 'Page' &&
                edConfig('EDITORIAL_POST_DETAIL_TAG', true) &&
                Array.isArray(post?.tagItems) &&
                post.tagItems.length > 0 && (
                  <div className='mt-8 flex flex-wrap items-center gap-2'>
                    {post.tagItems.map(tag => (
                      <TagItemMini key={tag.name} tag={tag} />
                    ))}
                  </div>
                )}

              <div className='mt-6'>
                <ShareBar post={post} />
              </div>

              {post?.type !== 'Page' && <PostNavAround prev={prev} next={next} />}

              <div className='mt-10'>
                <Comment frontMatter={post} />
              </div>
            </div>
          </article>

          {/* 右栏：元信息 + 最新文章 + 分类 + 交流社群卡 */}
          <aside className='lg:col-span-3'>
            <div className='space-y-5 lg:sticky lg:top-24'>
              <div className='ed-surface-card p-5'>
                <div className='ed-kicker mb-2.5 inline-flex items-center gap-1.5 text-[10px]'>
                  <span className='ed-kicker-dot' aria-hidden='true' />
                  <span>METADATA</span>
                </div>
                <div className='space-y-2 text-xs'>
                  {post?.publishDay && (
                    <div className='flex items-center justify-between'>
                      <span className='ed-muted'>发布日期</span>
                      <span className='ed-mono font-medium'>{post.publishDay}</span>
                    </div>
                  )}
                  {post?.lastEditedDay && (
                    <div className='flex items-center justify-between'>
                      <span className='ed-muted'>最近更新</span>
                      <span className='ed-mono font-medium'>{post.lastEditedDay}</span>
                    </div>
                  )}
                  <div className='hidden busuanzi_container_page_pv'>
                    <div className='flex items-center justify-between'>
                      <span className='ed-muted'>阅读次数</span>
                      <span className='ed-mono busuanzi_value_page_pv font-medium' />
                    </div>
                  </div>
                </div>
              </div>

              {post?.type !== 'Page' && <PostGroupLatest {...props} />}
              {post?.type !== 'Page' && <CategoryGroup {...props} />}
              <TouchMeCard />
            </div>
          </aside>
        </div>
      </div>

      <CatalogFloat post={post} />

      {post?.type !== 'Page' && Array.isArray(recommendPosts) && recommendPosts.length > 0 && (
        <PostListSimpleHorizontal
          kicker='READ NEXT'
          title={locale.COMMON.RELATE_POSTS}
          posts={recommendPosts}
        />
      )}
    </>
  )
}

/**
 * 站内搜索页
 */
const LayoutSearch = props => {
  const { locale } = useGlobal()
  const { keyword } = props
  const router = useRouter()
  const currentSearch = keyword || router?.query?.s

  useEffect(() => {
    if (isBrowser && keyword) {
      replaceSearchResult({
        doms: document.getElementById('posts-wrapper'),
        search: keyword,
        target: {
          element: 'span',
          className: 'underline decoration-2 underline-offset-4 font-semibold'
        }
      })
    }
  }, [keyword])

  return (
    <div className='ed-container py-10 sm:py-12'>
      <div
        className='mb-8 pb-5'
        style={{ borderBottom: '1px solid var(--ed-line)' }}>
        <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>SEARCH</span>
        </div>
        <h1
          className='ed-serif text-3xl font-bold tracking-tight'
          style={{ color: 'var(--ed-text)' }}>
          {currentSearch ? `搜索：${currentSearch}` : locale.NAV.SEARCH}
        </h1>
      </div>

      {!currentSearch && (
        <div className='space-y-6'>
          <TagGroups {...props} />
          <CategoryGroup {...props} />
        </div>
      )}

      {currentSearch && (
        <div>
          {siteConfig('POST_LIST_STYLE') === 'page' ? (
            <PostListPage {...props} />
          ) : (
            <PostListScroll {...props} />
          )}
        </div>
      )}
    </div>
  )
}

/**
 * 年份归档页
 */
const LayoutArchive = props => {
  const { archivePosts = {} } = props
  const years = Object.keys(archivePosts)

  return (
    <div className='ed-container py-10 sm:py-12'>
      <div
        className='mb-10 pb-5'
        style={{ borderBottom: '1px solid var(--ed-line)' }}>
        <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>ARCHIVE</span>
        </div>
        <h1
          className='ed-serif text-3xl font-bold tracking-tight sm:text-4xl'
          style={{ color: 'var(--ed-text)' }}>
          文章归档
        </h1>
      </div>

      {years.map(archiveTitle => (
        <PostGroupArchive
          key={archiveTitle}
          archiveTitle={archiveTitle}
          posts={archivePosts[archiveTitle]}
        />
      ))}
    </div>
  )
}

/**
 * 404 页面
 */
const Layout404 = props => (
  <>
    <div className='ed-container py-24 text-center'>
      <div className='ed-kicker inline-flex items-center justify-center gap-2'>
        <span className='ed-kicker-dot' aria-hidden='true' />
        <span>404 · NOT FOUND</span>
      </div>
      <h1
        className='ed-serif mt-3 text-4xl font-bold'
        style={{ color: 'var(--ed-text)' }}>
        页面没有找到
      </h1>
      <p className='ed-muted mt-3 text-sm'>这个地址可能已移动或暂未公开。</p>
      <div className='mt-6'>
        <SmartLink
          href='/'
          className='ed-btn-primary inline-flex items-center justify-center'>
          返回首页
        </SmartLink>
      </div>
    </div>
    <PostListRecommend {...props} />
  </>
)

/**
 * 分类索引页
 */
const LayoutCategoryIndex = props => {
  const { categoryOptions = [] } = props
  const { locale } = useGlobal()

  return (
    <div className='ed-container py-12'>
      <div className='ed-surface-card p-6 sm:p-10'>
        <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>CATEGORIES</span>
        </div>
        <h1
          className='ed-serif mb-6 text-3xl font-bold'
          style={{ color: 'var(--ed-text)' }}>
          {locale.COMMON.CATEGORY}
        </h1>
        <div id='category-list' className='flex flex-wrap gap-3'>
          {categoryOptions.map(category => (
            <CategoryItem
              key={category.name}
              variant='pill'
              category={category.name}
              categoryCount={category.count}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

/**
 * 标签索引页
 */
const LayoutTagIndex = props => {
  const { tagOptions = [] } = props
  const { locale } = useGlobal()

  return (
    <div className='ed-container py-12'>
      <div className='ed-surface-card p-6 sm:p-10'>
        <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
          <span className='ed-kicker-dot' aria-hidden='true' />
          <span>TAGS</span>
        </div>
        <h1
          className='ed-serif mb-6 text-3xl font-bold'
          style={{ color: 'var(--ed-text)' }}>
          {locale.COMMON.TAGS}
        </h1>
        <div id='tags-list' className='flex flex-wrap gap-2.5'>
          {tagOptions.map(tag => (
            <TagItemMini key={tag.name} tag={tag} />
          ))}
        </div>
      </div>
    </div>
  )
}

const LayoutSignIn = props => {
  const { post } = props
  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  return (
    <div className='ed-container py-16'>
      {enableClerk && (
        <div className='flex justify-center py-6'>
          <SignIn />
        </div>
      )}
      {post && (
        <div id='article-wrapper' className='mx-auto max-w-3xl'>
          <NotionPage post={post} />
        </div>
      )}
    </div>
  )
}

const LayoutSignUp = props => {
  const { post } = props
  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  return (
    <div className='ed-container py-16'>
      {enableClerk && (
        <div className='flex justify-center py-6'>
          <SignUp />
        </div>
      )}
      {post && (
        <div id='article-wrapper' className='mx-auto max-w-3xl'>
          <NotionPage post={post} />
        </div>
      )}
    </div>
  )
}

const LayoutDashboard = props => {
  const { post } = props
  return (
    <>
      <div className='ed-container py-8'>
        {post && (
          <div id='article-wrapper' className='mx-auto'>
            <NotionPage {...props} />
          </div>
        )}
      </div>
      <DashboardHeader />
      <DashboardBody />
    </>
  )
}

export {
  Layout404,
  LayoutArchive,
  LayoutBase,
  LayoutCategoryIndex,
  LayoutDashboard,
  LayoutIndex,
  LayoutPostList,
  LayoutSearch,
  LayoutSignIn,
  LayoutSignUp,
  LayoutSlug,
  LayoutTagIndex,
  CONFIG as THEME_CONFIG
}
