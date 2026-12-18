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
import WWAds from '@/components/WWAds'
import DashboardBody from '@/components/ui/dashboard/DashboardBody'
import DashboardHeader from '@/components/ui/dashboard/DashboardHeader'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { isBrowser } from '@/lib/utils'
import { SignIn, SignUp } from '@clerk/nextjs'
import SmartLink from '@/components/SmartLink'
import { useRouter } from 'next/router'
import { createContext, useContext, useEffect, useRef, useState } from 'react'
import ArticleInfo from './components/ArticleInfo'
import { ArticleLock } from './components/ArticleLock'
import BannerFullWidth from './components/BannerFullWidth'
import CTA from './components/CTA'
import Catalog from './components/Catalog'
import CatalogFloat from './components/CatalogFloat'
import CategoryGroup from './components/CategoryGroup'
import Footer from './components/Footer'
import Header from './components/Header'
import Hero from './components/Hero'
import PostBannerGroupByCategory from './components/PostBannerGroupByCategory'
import PostGroupArchive from './components/PostGroupArchive'
import PostGroupLatest from './components/PostGroupLatest'
import PostListPage from './components/PostListPage'
import PostListRecommend from './components/PostListRecommend'
import PostListScroll from './components/PostListScroll'
import PostSimpleListHorizontal from './components/PostListSimpleHorizontal'
import PostNavAround from './components/PostNavAround'
import TagGroups from './components/TagGroups'
import TagItemMini from './components/TagItemMini'
import TouchMeCard from './components/TouchMeCard'
import CONFIG from './config'
import { Style } from './style'

const IndexSkeleton = () => (
  <div className='pt-10 md:pt-18'>
    <div className='w-full bg-[#f6f6f1] dark:bg-black'>
      <div className='mx-auto w-full max-w-screen-3xl px-4 py-10 lg:px-0'>
        <div className='grid gap-10 xl:grid-cols-2'>
          <section className='space-y-5'>
            <div className='h-80 w-full animate-pulse bg-gray-200 dark:bg-gray-800' />
            <div className='h-4 w-24 animate-pulse bg-gray-200 dark:bg-gray-800' />
            <div className='h-10 w-4/5 animate-pulse bg-gray-200 dark:bg-gray-800' />
            <div className='h-4 w-2/3 animate-pulse bg-gray-200 dark:bg-gray-800' />
          </section>
          <section className='space-y-6'>
            <div className='h-48 w-full animate-pulse bg-gray-200 dark:bg-gray-800' />
            {[0, 1].map(item => (
              <div
                key={item}
                className='flex gap-6 border-t border-gray-300 pt-6 dark:border-gray-800'>
                <div className='min-w-0 flex-1 space-y-3'>
                  <div className='h-4 w-20 animate-pulse bg-gray-200 dark:bg-gray-800' />
                  <div className='h-6 w-4/5 animate-pulse bg-gray-200 dark:bg-gray-800' />
                  <div className='h-4 w-2/3 animate-pulse bg-gray-200 dark:bg-gray-800' />
                </div>
                <div className='h-32 w-32 shrink-0 animate-pulse bg-gray-200 dark:bg-gray-800' />
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  </div>
)

const SlugSkeleton = () => (
  <div className='w-full max-w-screen-3xl mx-auto'>
    <div className='flex flex-col gap-y-4 py-4 px-2 lg:px-0'>
      <div className='mx-auto h-6 w-48 animate-pulse bg-gray-200 dark:bg-gray-800' />
      <div className='mx-auto h-12 w-3/4 max-w-3xl animate-pulse bg-gray-200 dark:bg-gray-800' />
      <div className='mx-auto h-7 w-2/3 max-w-2xl animate-pulse bg-gray-200 dark:bg-gray-800' />
    </div>
    <div className='aspect-video w-full animate-pulse bg-gray-200 dark:bg-gray-800' />
    <div className='grid grid-cols-1 lg:grid-cols-5 gap-8 py-12'>
      <div className='hidden h-80 animate-pulse bg-gray-200 dark:bg-gray-800 lg:col-span-1 lg:block' />
      <div className='mx-auto w-full max-w-3xl space-y-4 px-2 lg:col-span-3 lg:px-0'>
        <div className='h-6 w-full animate-pulse bg-gray-200 dark:bg-gray-800' />
        <div className='h-6 w-11/12 animate-pulse bg-gray-200 dark:bg-gray-800' />
        <div className='h-6 w-10/12 animate-pulse bg-gray-200 dark:bg-gray-800' />
        <div className='h-48 w-full animate-pulse bg-gray-200 dark:bg-gray-800' />
      </div>
      <div className='hidden h-96 animate-pulse bg-gray-200 dark:bg-gray-800 lg:col-span-1 lg:block' />
    </div>
  </div>
)

// 主题全局状态
const ThemeGlobalMagzine = createContext()
export const useMagzineGlobal = () => useContext(ThemeGlobalMagzine)

/**
 * 基础布局
 * 采用左右两侧布局，移动端使用顶部导航栏
 * @returns {JSX.Element}
 * @constructor
 */
const LayoutBase = props => {
  const { children } = props
  const [tocVisible, changeTocVisible] = useState(false)
  const searchModal = useRef(null)

  return (
    <ThemeGlobalMagzine.Provider
      value={{ searchModal, tocVisible, changeTocVisible }}>
      <CopilotProvider post={props?.post}>
        {/* CSS样式 */}
        <Style />

        <div
          id='theme-magzine'
          className={`${siteConfig('FONT_STYLE')} bg-[#F7F6F2] dark:bg-[#0B0F17] w-full h-full min-h-screen flex flex-col justify-between dark:text-gray-300 scroll-smooth`}>
          <main
            id='wrapper'
            className='relative flex flex-col justify-between w-full h-full mx-auto'>
            {/* 主区 */}
            <div
              id='container-wrapper'
              className='w-full h-full min-h-screen flex flex-col relative z-10'>
              <Header {...props} />

              <div
                id='main'
                role='main'
                className='flex-grow min-h-[60vh] bg-[#F7F6F2] dark:bg-[#0B0F17]'
              >
                {children}
              </div>

              <Footer title={siteConfig('TITLE')} />
            </div>
          </main>

          {/* 全局Loading */}
          <LoadingCover />
          {/* 全局搜索遮罩 */}
          <AlgoliaSearchModal cRef={searchModal} {...props} />
          <CopilotDynamicIsland />
          <CopilotWorkspace />
        </div>
      </CopilotProvider>
    </ThemeGlobalMagzine.Provider>
  )
}

const parseListConfig = (raw, fallback) => {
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

const getAgedPostYearMonth = (post, agedMonths = 24) => {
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
 * 首页
 * 首页就是一个博客列表
 * @param {*} props
 * @returns
 */
const LayoutIndex = props => {
  const posts = Array.isArray(props?.posts) ? props.posts : []
  const allNavPages = Array.isArray(props?.allNavPages) ? props.allNavPages : posts

  if (posts.length === 0) {
    return <IndexSkeleton />
  }

  const hiddenCategories = new Set(
    parseListConfig(
      siteConfig('MAGZINE_HOME_HIDDEN_CATEGORIES', null, CONFIG),
      ['技术归档', '技术工具']
    )
  )

  const visiblePosts = posts.filter(p => p && !hiddenCategories.has(p.category))
  const feedPosts = visiblePosts.length >= 3 ? visiblePosts : posts

  const allPublishedPosts = allNavPages.filter(p => p && (!p.type || p.type === 'Post'))
  const pillarCounts = {}
  if (Array.isArray(props?.categoryOptions)) {
    for (const opt of props.categoryOptions) {
      if (opt?.name) {
        pillarCounts[opt.name] = Number(opt.count || 0)
      }
    }
  } else {
    for (const p of allPublishedPosts) {
      if (p.category) {
        pillarCounts[p.category] = (pillarCounts[p.category] || 0) + 1
      }
    }
  }
  const totalPostsCount = Number(props?.postCount || 0) || allPublishedPosts.length || posts.length

  // ===== 1. Hero区域 =====
  const heroTopPosts = feedPosts.slice(0, 1)
  const heroSubPosts = feedPosts.slice(
    heroTopPosts.length,
    heroTopPosts.length + siteConfig('MAGZINE_HERO_SUB_POST_COUNT', 2, CONFIG)
  )

  // ===== 2. 剩余文章（严格排除归档技术分类） =====
  const remainingPosts = feedPosts.slice(
    heroTopPosts.length + heroSubPosts.length
  )

  // ===== 3. 最新文章 =====
  const newPosts = remainingPosts.slice(0, siteConfig('MAGZINE_LATEST_POST_COUNT', 4, CONFIG))

  return (
    <div className='pt-8 md:pt-12'>
      {/* 第一屏：Hero 报刊双栏 */}
      <Hero
        topPosts={heroTopPosts}
        subPosts={heroSubPosts}
        pillarCounts={pillarCounts}
        totalPosts={totalPostsCount}
      />

      {/* 屏间深石墨 Copilot 指令腰带 */}
      <div className='w-full mx-auto max-w-screen-3xl px-2 lg:px-5'>
        <CopilotHeroCommandBar />
      </div>

      {/* 第二屏：01 / LATEST 最新思考四列竖线网格 */}
      <PostSimpleListHorizontal
        eyebrow='01 / LATEST'
        title='最新思考'
        href='/archive'
        posts={newPosts}
      />

      {/* 第三屏：02 / COLUMNS 核心专栏 2×2 Bento 矩阵 + 全站归档收口条 */}
      <PostBannerGroupByCategory {...props} />

      {/* 行动呼吁 */}
      <CTA {...props} />
    </div>
  )
}

/**
 * 博客列表
 * @returns
 */
const LayoutPostList = props => {
  // 当前筛选的分类或标签
  const { category, tag, NOTION_CONFIG } = props

  return (
    <div className=' max-w-screen-3xl mx-auto w-full px-2 lg:px-0'>
      {/* 一个顶部条 */}
      <h2 className='py-8 text-2xl font-bold'>{category || tag}</h2>

      {siteConfig('POST_LIST_STYLE', 'page', NOTION_CONFIG) === 'page' ? (
        <PostListPage {...props} />
      ) : (
        <PostListScroll {...props} />
      )}
    </div>
  )
}

/**
 * 文章详情
 * @param {*} props
 * @returns
 */
const LayoutSlug = props => {
  const { post, recommendPosts, prev, next, lock, validPassword } = props
  const { locale } = useGlobal()
  const router = useRouter()
  const waiting404 = siteConfig('POST_WAITING_TIME_FOR_404') * 1000
  useEffect(() => {
    // 404
    if (!post && router?.route?.indexOf('/[prefix]') === 0) {
      setTimeout(() => {
        if (isBrowser) {
          const article = document.querySelector(
            '#article-wrapper #notion-article'
          )
          if (!article) {
            router.push('/404').then(() => {
              console.warn('找不到页面', router.asPath)
            })
          }
        }
      }, waiting404)
    }
  }, [router])

  return (
    <>
      <div className='w-full mx-auto max-w-screen-3xl'>
        {/* 文章锁 */}
        {lock && <ArticleLock validPassword={validPassword} />}

        {!lock && (
          <div className='w-full max-w-screen-3xl mx-auto'>
            {post && (
              <>
                {/* 文章信息 */}
                <ArticleInfo {...props} />

                {/* 文章区块分为三列 */}
                <div className='grid grid-cols-1 lg:grid-cols-5 gap-8 py-12'>
                  <div className='h-full lg:col-span-1 hidden lg:block'>
                    <Catalog
                      post={post}
                      toc={post?.toc || []}
                      className='sticky top-20'
                    />
                  </div>

                  {/* Notion文章主体 */}
                  <article className='max-w-3xl lg:col-span-3 w-full mx-auto px-2 lg:px-0'>
                    {/* 过时技术文章时效温和提示条 */}
                    {(() => {
                      const agedYm = getAgedPostYearMonth(
                        post,
                        siteConfig('MAGZINE_AGED_POST_MONTHS', 24, CONFIG)
                      )
                      if (!agedYm) return null
                      return (
                        <div
                          data-testid='aged-post-notice'
                          className='mb-6 rounded-xl border border-amber-500/30 bg-amber-50/80 dark:bg-amber-950/30 px-4 py-3 text-sm leading-relaxed text-amber-950 dark:text-amber-100'>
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

                    {/* 正文前广告：与左右侧栏顶部对齐 */}
                    <WWAds
                      orientation='horizontal'
                      className='!mt-0 w-full mb-8'
                    />

                    <div id='article-wrapper'>
                      <NotionPage post={post} />
                    </div>

                    <CopilotSelectionPopover />
                    {post?.type === 'Post' && <CopilotArticleEndCallout />}

                    {/* 正文末尾广告：与正文保持足够间距 */}
                    <WWAds orientation='horizontal' className='w-full my-8' />

                    {/* 文章底部区域  */}
                    <section>
                      <div className='py-2 flex justify-end flex-nowrap overflow-x-auto scroll-hidden gap-x-3'>
                        {siteConfig('MAGZINE_POST_DETAIL_TAG') &&
                          post?.tagItems?.map(tag => (
                            <TagItemMini key={tag.name} tag={tag} />
                          ))}
                      </div>
                      {/* 分享 */}
                      <ShareBar post={post} />
                      {/* 上一篇下一篇 */}
                      <PostNavAround prev={prev} next={next} />

                      {/* 评论区 */}
                      <Comment frontMatter={post} />
                    </section>
                  </article>

                  <div className='lg:col-span-1 flex flex-col justify-between px-2 lg:px-0 space-y-2 lg:space-y-0'>
                    {/* meta信息 */}
                    <section className='text-lg gap-y-6 text-center lg:text-left'>
                      <div className='text-gray-500 py-1 dark:text-gray-600 '>
                        {/* <div className='whitespace-nowrap'>
          <i className='far fa-calendar mr-2' />
          {post?.publishDay}
        </div> */}
                        <div className='whitespace-nowrap mr-2'>
                          <i className='far fa-calendar-check mr-2' />
                          {post?.lastEditedDay}
                        </div>
                        <div className='hidden busuanzi_container_page_pv  mr-2 whitespace-nowrap'>
                          <i className='mr-1 fas fa-fire' />
                          <span className='busuanzi_value_page_pv' />
                        </div>
                      </div>
                    </section>

                    {/* 最新文章区块 */}
                    <div>
                      <PostGroupLatest {...props} vertical={true} />
                    </div>

                    {/* 留白 */}
                    <div></div>

                    {/* 文章分类区块 */}
                    <div>
                      <CategoryGroup {...props} />
                    </div>

                    <div>
                      <TouchMeCard />
                    </div>

                    {/* 底部留白 */}
                    <div></div>
                  </div>
                </div>

                {/* 移动端目录 */}
                <CatalogFloat {...props} />
              </>
            )}

            {!post && (
              <SlugSkeleton />
            )}
          </div>
        )}
      </div>

      <div>
        {/* 广告醒图 */}
        <BannerFullWidth />
        {/* 推荐关联文章 */}
        {recommendPosts && recommendPosts.length > 0 && (
          <PostSimpleListHorizontal
            title={locale.COMMON.RELATE_POSTS}
            posts={recommendPosts}
          />
        )}
      </div>
    </>
  )
}

/**
 * 搜索
 * @param {*} props
 * @returns
 */
const LayoutSearch = props => {
  const { locale } = useGlobal()
  const { keyword } = props
  const router = useRouter()
  const currentSearch = keyword || router?.query?.s

  useEffect(() => {
    if (isBrowser) {
      replaceSearchResult({
        doms: document.getElementById('posts-wrapper'),
        search: keyword,
        target: {
          element: 'span',
          className: 'text-red-500 border-b border-dashed'
        }
      })
    }
  }, [])

  return (
    <div className='max-w-screen-3xl w-full mx-auto'>
      {/* 搜索导航栏 */}
      <div className='py-12'>
        <div className='pb-4 w-full'>{locale.NAV.SEARCH}</div>
        {!currentSearch && (
          <>
            <TagGroups {...props} />
            <CategoryGroup {...props} />
          </>
        )}
      </div>

      {/* 文章列表 */}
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
 * 归档
 * @param {*} props
 * @returns
 */
const LayoutArchive = props => {
  const { archivePosts } = props
  return (
    <>
      <div className='w-full max-w-screen-3xl mx-auto mt-14 min-h-full'>
        {Object.keys(archivePosts)?.map(archiveTitle => (
          <PostGroupArchive
            key={archiveTitle}
            archiveTitle={archiveTitle}
            posts={archivePosts[archiveTitle]}
          />
        ))}
      </div>
    </>
  )
}

/**
 * 404
 * @param {*} props
 * @returns
 */
const Layout404 = props => {
  return (
    <>
      <div className='w-full py-40 flex justify-center items-center'>
        404 Not found.
      </div>
      {/* 文章推荐  */}
      <PostListRecommend {...props} />
    </>
  )
}

/**
 * 分类列表
 * @param {*} props
 * @returns
 */
const LayoutCategoryIndex = props => {
  const { categoryOptions } = props
  const { locale } = useGlobal()
  return (
    <div className='w-full max-w-screen-3xl mx-auto min-h-96'>
      <div className='bg-white dark:bg-gray-700 py-10'>
        <div className='dark:text-gray-200 mb-5 text-2xl font-bold'>
          {/* <i className='mr-4 fas fa-th' /> */}
          {locale.COMMON.CATEGORY}:
        </div>
        <div id='category-list' className='duration-200 flex flex-wrap'>
          {categoryOptions?.map(category => {
            return (
              <SmartLink
                key={category.name}
                href={`/category/${category.name}`}
                passHref
                legacyBehavior>
                <div
                  className={
                    'hover:text-black dark:hover:text-white dark:text-gray-300 dark:hover:bg-gray-600 px-5 cursor-pointer py-2 hover:bg-gray-100'
                  }>
                  {/* <i className='mr-4 fas fa-folder' /> */}
                  {category.name}({category.count})
                </div>
              </SmartLink>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/**
 * 标签列表
 * @param {*} props
 * @returns
 */
const LayoutTagIndex = props => {
  const { tagOptions } = props
  const { locale } = useGlobal()
  return (
    <div className='w-full max-w-screen-3xl mx-auto min-h-96'>
      <div className='bg-white dark:bg-gray-700 py-10'>
        <div className='dark:text-gray-200 mb-5  text-2xl font-bold'>
          {/* <i className='mr-4 fas fa-tag' /> */}
          {locale.COMMON.TAGS}:
        </div>
        <div id='tags-list' className='duration-200 flex flex-wrap'>
          {tagOptions?.map(tag => {
            return (
              <div key={tag.name} className='p-2'>
                <TagItemMini key={tag.name} tag={tag} />
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

/**
 * 登录页面
 * @param {*} props
 * @returns
 */
const LayoutSignIn = props => {
  const { post } = props
  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

  return (
    <>
      <div className='grow mt-20'>
        {/* clerk预置表单 */}
        {enableClerk && (
          <div className='flex justify-center py-6'>
            <SignIn />
          </div>
        )}
        <div id='article-wrapper'>
          <NotionPage post={post} />
        </div>
      </div>
    </>
  )
}

/**
 * 注册页面
 * @param {*} props
 * @returns
 */
const LayoutSignUp = props => {
  const { post } = props
  const enableClerk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY

  return (
    <>
      <div className='grow mt-20'>
        {/* clerk预置表单 */}
        {enableClerk && (
          <div className='flex justify-center py-6'>
            <SignUp />
          </div>
        )}
        <div id='article-wrapper'>
          <NotionPage post={post} />
        </div>
      </div>
    </>
  )
}

/**
 * 仪表盘
 * @param {*} props
 * @returns
 */
const LayoutDashboard = props => {
  const { post } = props

  return (
    <>
      <div className='container grow'>
        <div className='flex flex-wrap justify-center -mx-4'>
          <div id='container-inner' className='w-full p-4'>
            {post && (
              <div id='article-wrapper' className='mx-auto'>
                <NotionPage {...props} />
              </div>
            )}
          </div>
        </div>
      </div>
      {/* 仪表盘 */}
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
