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

function estimateMinutes(post) {
  if (post?.readTime && Number(post.readTime) > 0) return Number(post.readTime)
  const len = String(post?.summary || '').length + String(post?.title || '').length
  return Math.max(3, Math.min(18, Math.ceil(len / 35)))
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

const PostItemCardSimple = ({ post, index }) => {
  const showCategory = edConfig('EDITORIAL_POST_LIST_CATEGORY', true)
  const showIcon = edConfig('EDITORIAL_POST_TITLE_ICON', false)
  const href = getPostHref(post)
  const numLabel =
    typeof index === 'number' ? String(index + 1).padStart(2, '0') : null
  const minutes = estimateMinutes(post)

  return (
    <article
      className='group flex flex-col justify-between gap-3 p-5 transition-colors hover:bg-black/[0.02] dark:hover:bg-white/[0.02]'
      style={{ borderBottom: '1px solid var(--ed-line)' }}>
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
          <p className='ed-muted line-clamp-3 text-xs leading-5'>{post.summary}</p>
        )}
      </div>

      <div
        className='flex items-center justify-between pt-3 text-[11px] ed-mono ed-subtle'
        style={{ borderTop: '1px solid var(--ed-line)' }}>
        <SmartLink
          href={href}
          className='inline-flex items-center gap-1 font-medium transition-colors group-hover:text-[var(--ed-accent)]'
          style={{ color: 'var(--ed-text)' }}>
          <span>阅读全文</span>
          <span aria-hidden='true'>↗</span>
        </SmartLink>
        <span>约 {minutes} 分钟</span>
      </div>
    </article>
  )
}

/**
 * 无封面四列精编报刊条（带 1px 竖向分栏细线）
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
      data-testid='editorial-latest-grid'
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

        <div
          className='grid grid-cols-1 overflow-hidden rounded-2xl md:grid-cols-2 lg:grid-cols-4 lg:divide-x'
          style={{
            border: '1px solid var(--ed-line)',
            backgroundColor: 'var(--ed-surface)',
            '--tw-divide-opacity': 1
          }}>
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

const PILLAR_DESC = {
  'AI 协作与工程': '多 Agent 工作流、Prompt 工程与 NotionNext 全栈实战',
  '交易与风险认知': '概率博弈、仓位控制与系统化交易心理复盘',
  '思维认知与随笔': '底层模型、历史哲思与个体长期成长记录',
  '一人公司与建站': '个人 IP 内容资产、SEO/GEO 与商业转化闭环'
}

function getPostTimestamp(post) {
  const raw = post?.date?.start_date || post?.publishDay || post?.lastEditedDay || ''
  const ts = Date.parse(raw)
  return Number.isNaN(ts) ? 0 : ts
}

function sortPillarPosts(list) {
  return [...list].sort((a, b) => {
    const aFeatured = (a?.tags || []).some(t => /必看|精选|推荐/.test(t)) ? 1 : 0
    const bFeatured = (b?.tags || []).some(t => /必看|精选|推荐/.test(t)) ? 1 : 0
    const aDate = String(a?.date?.start_date || a?.publishDay || '')
    const bDate = String(b?.date?.start_date || b?.publishDay || '')
    const aRecent = aDate >= '2025-01-01' ? 1 : 0
    const bRecent = bDate >= '2025-01-01' ? 1 : 0
    const scoreA = aFeatured * 2 + aRecent
    const scoreB = bFeatured * 2 + bRecent
    if (scoreA !== scoreB) return scoreB - scoreA
    return getPostTimestamp(b) - getPostTimestamp(a)
  })
}

/**
 * 02 / COLUMNS 核心专栏 2×2 Bento 矩阵 + 底部全站归档收口条
 */
export const PostBannerGroupByCategory = props => {
  const { posts, categoryOptions = [], allNavPages = [], postCount = 0 } = props
  const sourcePosts = Array.isArray(allNavPages) && allNavPages.length > 0 ? allNavPages : posts
  if (!sourcePosts || sourcePosts.length === 0) {
    return null
  }

  const pillars = parseListConfig(
    edConfig('EDITORIAL_HOME_PILLARS', null),
    ['AI 协作与工程', '交易与风险认知', '思维认知与随笔', '一人公司与建站']
  ).slice(0, 4)

  const hiddenCategories = new Set(
    parseListConfig(
      edConfig('EDITORIAL_HOME_HIDDEN_CATEGORIES', null),
      ['技术归档', '技术工具']
    )
  )

  const publishedPosts = sourcePosts.filter(
    p => p && (!p.type || p.type === 'Post') && !hiddenCategories.has(p.category)
  )

  const categoryCountMap = {}
  if (Array.isArray(categoryOptions)) {
    for (const opt of categoryOptions) {
      if (opt?.name) categoryCountMap[opt.name] = Number(opt.count || 0)
    }
  }

  const pillarCards = pillars.map(pillarName => {
    const matched = publishedPosts.filter(p => p.category === pillarName)
    const sorted = sortPillarPosts(matched)
    return {
      name: pillarName,
      subtitle: PILLAR_DESC[pillarName] || '精选深度专栏文章',
      totalCount: categoryCountMap[pillarName] ?? matched.length,
      leadPost: sorted[0] || null,
      listPosts: sorted.slice(1, 4)
    }
  })

  const totalAllPosts =
    Number(postCount || 0) ||
    Object.values(categoryCountMap).reduce((a, b) => a + b, 0) ||
    sourcePosts.length

  return (
    <section
      data-testid='editorial-columns-bento'
      className='py-12 sm:py-14'
      style={{ borderBottom: '1px solid var(--ed-line)' }}>
      <div className='ed-container'>
        <div className='mb-8 flex flex-wrap items-end justify-between gap-4'>
          <div>
            <div className='ed-kicker mb-2 inline-flex items-center gap-2'>
              <span className='ed-kicker-dot' aria-hidden='true' />
              <span>02 / COLUMNS</span>
            </div>
            <h3
              className='ed-serif text-2xl font-bold tracking-tight sm:text-3xl'
              style={{ color: 'var(--ed-text)' }}>
              核心专栏
            </h3>
          </div>
          <SmartLink
            href='/category'
            className='ed-btn-secondary inline-flex items-center justify-center gap-1.5'>
            <span>全部分类</span>
            <span aria-hidden='true'>→</span>
          </SmartLink>
        </div>

        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
          {pillarCards.map(col => (
            <article
              key={col.name}
              className='ed-surface-card flex flex-col justify-between p-6'>
              <div>
                <div
                  className='flex items-start justify-between gap-4 pb-4'
                  style={{ borderBottom: '1px solid var(--ed-line)' }}>
                  <div className='min-w-0'>
                    <h4
                      className='ed-serif text-lg font-bold'
                      style={{ color: 'var(--ed-text)' }}>
                      {col.name}
                    </h4>
                    <p className='ed-muted mt-1 truncate text-xs'>
                      {col.subtitle}
                    </p>
                  </div>
                  <SmartLink
                    href={`/category/${encodeURIComponent(col.name)}`}
                    className='ed-mono shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors hover:text-[var(--ed-accent)]'
                    style={{
                      border: '1px solid var(--ed-line)',
                      backgroundColor: 'var(--ed-bg)',
                      color: 'var(--ed-text)'
                    }}>
                    全部 {col.totalCount} 篇 →
                  </SmartLink>
                </div>

                {col.leadPost && (
                  <div className='py-4'>
                    <SmartLink
                      href={getPostHref(col.leadPost)}
                      className='group block'>
                      <h5
                        className='ed-serif line-clamp-2 text-xl font-bold leading-snug transition-colors group-hover:text-[var(--ed-accent)]'
                        style={{ color: 'var(--ed-text)' }}>
                        {col.leadPost.title}
                      </h5>
                      {col.leadPost.summary && (
                        <p className='ed-muted mt-2 line-clamp-2 text-sm leading-relaxed'>
                          {col.leadPost.summary}
                        </p>
                      )}
                      <div className='ed-mono ed-subtle mt-2.5 flex items-center gap-3 text-xs'>
                        <span>{col.leadPost.date?.start_date}</span>
                        <span>·</span>
                        <span>约 {estimateMinutes(col.leadPost)} 分钟</span>
                      </div>
                    </SmartLink>
                  </div>
                )}

                {col.listPosts.length > 0 && (
                  <ul
                    className='divide-y'
                    style={{ borderTop: '1px solid var(--ed-line)' }}>
                    {col.listPosts.map((item, idx) => (
                      <li key={item.id} style={{ borderColor: 'var(--ed-line)' }}>
                        <SmartLink
                          href={getPostHref(item)}
                          className='group flex items-center justify-between gap-4 py-2.5 text-sm transition-colors hover:text-[var(--ed-accent)]'>
                          <span
                            className='min-w-0 truncate group-hover:text-[var(--ed-accent)]'
                            style={{ color: 'var(--ed-text)' }}>
                            <span className='ed-mono ed-subtle mr-2 text-xs'>
                              {String(idx + 1).padStart(2, '0')} ·
                            </span>
                            {item.title}
                          </span>
                          <span className='ed-mono ed-subtle shrink-0 text-xs'>
                            {item.date?.start_date}
                          </span>
                        </SmartLink>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </article>
          ))}
        </div>

        <div
          data-testid='editorial-archive-banner'
          className='ed-surface-card mt-6 flex flex-col items-start justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center'>
          <div className='text-sm font-medium' style={{ color: 'var(--ed-text)' }}>
            📚 早期技术工具笔记与全站 {totalAllPosts || 279}+ 篇历史文章已收纳至时间轴归档库
          </div>
          <SmartLink
            href='/archive'
            className='ed-btn-primary shrink-0 inline-flex items-center justify-center'>
            浏览全站归档 →
          </SmartLink>
        </div>
      </div>
    </section>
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
