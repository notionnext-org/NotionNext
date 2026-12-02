import LazyImage from '@/components/LazyImage'
import NotionIcon from '@/components/NotionIcon'
import SmartLink from '@/components/SmartLink'
import { useGlobal } from '@/lib/global'
import { formatDateFmt } from '@/lib/utils/formatDate'
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { edConfig, getPostHref } from '../lib/configHelper'
import CategoryItem from './CategoryItem'

const NotionPage = dynamic(() => import('@/components/NotionPage'), {
  ssr: false
})

/**
 * 空文章列表提示
 */
export const PostListEmpty = ({ currentSearch }) => {
  const { locale } = useGlobal()
  return (
    <div
      className='rounded-xl p-10 text-center'
      style={{
        border: '1px dashed var(--ed-line)',
        backgroundColor: 'var(--ed-surface)'
      }}>
      <div className='ed-mono ed-muted text-xs uppercase tracking-widest'>
        NO ARTICLES FOUND
      </div>
      <p
        className='ed-serif mt-2 text-lg font-semibold'
        style={{ color: 'var(--ed-text)' }}>
        {locale.COMMON.NO_POSTS || '暂无文章内容'}
        {currentSearch ? `（${currentSearch}）` : ''}
      </p>
    </div>
  )
}

/**
 * 标准刊物卡片（统一材质、无亮橙边框、底边严格齐平）
 */
export const PostItemCard = ({ post, showSummary = false }) => {
  const { siteInfo } = useGlobal()
  const showCover = edConfig('EDITORIAL_POST_LIST_COVER', true)
  const showCategory = edConfig('EDITORIAL_POST_LIST_CATEGORY', true)
  const showIcon = edConfig('EDITORIAL_POST_TITLE_ICON', false)
  const cover = post?.pageCoverThumbnail || siteInfo?.pageCover
  const href = getPostHref(post)
  const dateText = post?.publishDate
    ? formatDateFmt(post.publishDate, 'yyyy-MM')
    : post?.date?.start_date || ''

  return (
    <article className='ed-surface-card group flex h-full flex-col overflow-hidden'>
      {showCover && cover && (
        <SmartLink href={href} className='block overflow-hidden'>
          <div className='aspect-[16/10] w-full overflow-hidden'>
            <LazyImage
              alt={post?.title}
              src={cover}
              width={480}
              height={300}
              className='ed-media-img h-full w-full object-cover'
            />
          </div>
        </SmartLink>
      )}

      <div className='flex flex-1 flex-col justify-between gap-4 p-5'>
        <div className='space-y-2.5'>
          <div className='flex items-center justify-between gap-2'>
            <div>{showCategory && <CategoryItem category={post?.category} />}</div>
            {dateText && <time className='ed-mono ed-subtle text-xs'>{dateText}</time>}
          </div>

          <SmartLink href={href} className='block'>
            <h4
              className='ed-serif line-clamp-2 text-lg font-bold leading-snug transition-colors group-hover:text-[var(--ed-accent)]'
              style={{ color: 'var(--ed-text)' }}>
              {showIcon && <NotionIcon icon={post?.pageIcon} />}
              {post?.title}
            </h4>
          </SmartLink>

          {showSummary && post?.summary && (
            <p className='ed-muted line-clamp-2 text-sm leading-6'>
              {post.summary}
            </p>
          )}
        </div>

        <div
          className='flex items-center justify-between pt-3 text-xs'
          style={{ borderTop: '1px solid var(--ed-line)' }}>
          <SmartLink
            href={href}
            className='ed-mono ed-muted inline-flex items-center gap-1 transition-colors group-hover:text-[var(--ed-accent)]'>
            <span>阅读</span>
            <span aria-hidden='true'>↗</span>
          </SmartLink>
          {post?.lastEditedDay && (
            <span className='ed-mono ed-subtle text-[11px]'>
              {post.lastEditedDay}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}

const PostItemCardSimple = ({ post, index }) => {
  const showCategory = edConfig('EDITORIAL_POST_LIST_CATEGORY', true)
  const showIcon = edConfig('EDITORIAL_POST_TITLE_ICON', false)
  const href = getPostHref(post)
  const numLabel =
    typeof index === 'number' ? String(index + 1).padStart(2, '0') : null

  return (
    <article
      className='group flex flex-col justify-between gap-3 pt-4 transition-colors'
      style={{ borderTop: '1px solid var(--ed-line)' }}>
      <div className='space-y-2.5'>
        <div className='flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2.5'>
            {numLabel && (
              <span className='ed-mono ed-subtle text-xs font-semibold transition-colors group-hover:text-[var(--ed-accent)]'>
                {numLabel}
              </span>
            )}
            {showCategory && <CategoryItem category={post?.category} />}
          </div>
          {post?.date?.start_date && (
            <time className='ed-mono ed-subtle text-xs'>{post.date.start_date}</time>
          )}
        </div>

        <SmartLink href={href} className='block'>
          <h4
            className='ed-serif line-clamp-2 text-lg font-bold leading-snug transition-colors group-hover:text-[var(--ed-accent)]'
            style={{ color: 'var(--ed-text)' }}>
            {showIcon && <NotionIcon icon={post?.pageIcon} />}
            {post?.title}
          </h4>
        </SmartLink>

        {post?.summary && (
          <p className='ed-muted line-clamp-2 text-xs leading-5'>{post.summary}</p>
        )}
      </div>

      <SmartLink
        href={href}
        className='ed-mono ed-subtle inline-flex items-center gap-1 pt-1 text-[11px] font-medium transition-colors group-hover:text-[var(--ed-accent)]'>
        <span>阅读</span>
        <span aria-hidden='true'>↗</span>
      </SmartLink>
    </article>
  )
}

/**
 * 无封面四列精编报刊条
 */
export const PostListSimpleHorizontal = ({
  kicker = '01 / LATEST',
  title,
  href,
  posts
}) => {
  if (!posts || posts.length === 0) {
    return null
  }

  return (
    <section
      className='py-12 sm:py-14'
      style={{ borderBottom: '1px solid var(--ed-line)' }}>
      <div className='ed-container'>
        <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
          <div>
            {kicker && (
              <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
                <span className='ed-kicker-dot' aria-hidden='true' />
                <span>{kicker}</span>
              </div>
            )}
            <h3
              className='ed-serif text-2xl font-bold tracking-tight sm:text-3xl'
              style={{ color: 'var(--ed-text)' }}>
              {title}
            </h3>
          </div>

          {href && (
            <SmartLink
              href={href}
              className='ed-btn-secondary inline-flex items-center justify-center gap-1.5'>
              <span>查看全部</span>
              <span aria-hidden='true'>→</span>
            </SmartLink>
          )}
        </div>

        <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4'>
          {posts.map((p, idx) => (
            <PostItemCardSimple key={p.id || idx} post={p} index={idx} />
          ))}
        </div>
      </div>
    </section>
  )
}

/**
 * 带封面的水平分组文章区
 */
export const PostListHorizontal = ({ kicker, title, href, posts, hasBg }) => {
  if (!posts || posts.length === 0) {
    return null
  }

  return (
    <section
      className={`py-12 sm:py-14 ${hasBg ? 'ed-band-alt' : ''}`}
      style={{ borderBottom: '1px solid var(--ed-line)' }}>
      <div className='ed-container'>
        <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
          <div>
            {kicker && (
              <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
                <span className='ed-kicker-dot' aria-hidden='true' />
                <span>{kicker}</span>
              </div>
            )}
            <h3
              className='ed-serif text-2xl font-bold tracking-tight sm:text-3xl'
              style={{ color: 'var(--ed-text)' }}>
              {title}
            </h3>
          </div>

          {href && (
            <SmartLink
              href={href}
              className='ed-btn-secondary inline-flex items-center justify-center gap-1.5'>
              <span>查看全部</span>
              <span aria-hidden='true'>→</span>
            </SmartLink>
          )}
        </div>

        <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4'>
          {posts.map((p, index) => (
            <PostItemCard key={p.id || index} post={p} />
          ))}
        </div>
      </div>
    </section>
  )
}

function groupArticlesByCategory(categoryOptions = [], sourcePosts = []) {
  if (!Array.isArray(sourcePosts) || sourcePosts.length === 0) {
    return []
  }

  const groups = []
  for (let i = 0; i < sourcePosts.length; i++) {
    const item = sourcePosts[i]
    const categoryName = item?.category || ''
    if (!categoryName) continue
    const existing = groups.find(g => g.category === categoryName)
    if (existing) {
      if (existing.items.length < 4) {
        existing.items.push(item)
      }
    } else {
      groups.push({ category: categoryName, items: [item] })
    }
  }

  const hiddenRaw = edConfig('EDITORIAL_HOME_HIDDEN_CATEGORY', '')
  const hiddenList = String(hiddenRaw || '')
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)

  const sortedGroups = []
  for (let i = 0; i < (categoryOptions || []).length; i++) {
    const option = categoryOptions[i]
    const match = groups.find(g => g.category === option?.name)
    if (match && !hiddenList.includes(match.category)) {
      sortedGroups.push(match)
    }
  }

  return sortedGroups
}

/**
 * 首页按分类陈列文章区块
 */
export const PostBannerGroupByCategory = props => {
  const { posts, categoryOptions = [], allNavPages = [] } = props
  if (!posts || posts.length === 0) {
    return null
  }

  const heroSub = Number(edConfig('EDITORIAL_HERO_SUB_POST_COUNT', 2)) || 2
  const latestCount = Number(edConfig('EDITORIAL_LATEST_POST_COUNT', 4)) || 4
  const skipCount = 1 + heroSub + latestCount
  const sourcePosts =
    allNavPages.length > skipCount ? allNavPages.slice(skipCount) : allNavPages

  const categoryFolders = groupArticlesByCategory(categoryOptions, sourcePosts)

  return (
    <>
      {categoryFolders.map((group, index) => {
        if (!group?.items?.length) return null
        const sectionNo = String(index + 2).padStart(2, '0')
        return (
          <PostListHorizontal
            key={group.category}
            hasBg={index % 2 === 1}
            kicker={`${sectionNo} / SECTION`}
            title={group.category}
            href={`/category/${encodeURIComponent(group.category)}`}
            posts={group.items}
          />
        )
      })}
    </>
  )
}

export function getRecommendPosts({ latestPosts = [], allNavPages = [] }) {
  const recommendTag = edConfig('EDITORIAL_RECOMMEND_POST_TAG', '')
  const count = Number(edConfig('EDITORIAL_RECOMMEND_POST_COUNT', 4)) || 4
  const sortByUpdate = edConfig('EDITORIAL_RECOMMEND_POST_SORT_BY_UPDATE_TIME', false)

  if (!recommendTag) {
    return (latestPosts || []).slice(0, count)
  }

  const source = [...(allNavPages || [])]
  if (sortByUpdate) {
    source.sort((a, b) => new Date(b?.lastEditedDate) - new Date(a?.lastEditedDate))
  }

  const matched = []
  for (const post of source) {
    if (matched.length >= count) break
    if (Array.isArray(post?.tags) && post.tags.includes(recommendTag)) {
      matched.push(post)
    }
  }

  if (matched.length === 0) {
    return (latestPosts || []).slice(0, count)
  }
  return matched
}

/**
 * 首页编辑推荐区块
 */
export const PostListRecommend = ({ latestPosts, allNavPages }) => {
  const recommendPosts = getRecommendPosts({ latestPosts, allNavPages })
  const title = edConfig('EDITORIAL_RECOMMEND_POST_TITLE', '编辑推荐')

  if (!recommendPosts || recommendPosts.length === 0) {
    return null
  }

  return (
    <section
      className='py-12 sm:py-14'
      style={{ borderBottom: '1px solid var(--ed-line)' }}>
      <div className='ed-container'>
        <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
              <span className='ed-kicker-dot' aria-hidden='true' />
              <span>CURATED · EDITOR PICKS</span>
            </div>
            <h3
              className='ed-serif text-2xl font-bold tracking-tight sm:text-3xl'
              style={{ color: 'var(--ed-text)' }}>
              {title}
            </h3>
          </div>
          <SmartLink
            href='/archive'
            className='ed-btn-secondary inline-flex items-center justify-center gap-1.5'>
            <span>全部文章</span>
            <span aria-hidden='true'>→</span>
          </SmartLink>
        </div>

        <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4'>
          {recommendPosts.map((p, idx) => (
            <PostItemCard key={p.id || idx} post={p} />
          ))}
        </div>
      </div>
    </section>
  )
}

/**
 * 底部公告行动呼吁区（同材质面板，自适应暗/浅双模）
 */
export const CTA = ({ notice }) => {
  const wrapperRef = useRef(null)
  const [shouldRender, setShouldRender] = useState(false)

  useEffect(() => {
    if (!notice?.blockMap || shouldRender) return

    const wrapper = wrapperRef.current
    if (!wrapper || typeof window === 'undefined' || !window.IntersectionObserver) {
      setShouldRender(true)
      return
    }

    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setShouldRender(true)
          observer.disconnect()
        }
      },
      { rootMargin: '400px 0px' }
    )

    observer.observe(wrapper)
    return () => observer.disconnect()
  }, [notice?.blockMap, shouldRender])

  if (!notice?.blockMap) {
    return null
  }

  return (
    <section className='py-12 sm:py-16'>
      <div className='ed-container'>
        <div ref={wrapperRef} className='ed-hero-panel ed-cta-panel p-8 sm:p-12'>
          <div className='relative z-10 mx-auto max-w-3xl text-center'>
            <div className='ed-kicker mb-4 inline-flex items-center gap-2'>
              <span className='ed-kicker-dot' aria-hidden='true' />
              <span>NOTICE · 站点公告</span>
            </div>
            {shouldRender && (
              <div id='announcement-content'>
                <NotionPage post={notice} />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
