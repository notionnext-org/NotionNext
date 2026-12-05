import SmartLink from '@/components/SmartLink'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import { useRouter } from 'next/router'
import { useEffect, useRef, useState } from 'react'
import { PostItemCard, PostListEmpty } from './HomeSections'
import TagItemMini from './TagItemMini'

/**
 * 简易上下页分页控件
 */
export const PaginationSimple = ({ page, totalPage }) => {
  const { locale } = useGlobal()
  const router = useRouter()
  const currentPage = Number(page) || 1
  const showNext = currentPage < Number(totalPage)
  const pagePrefix = router.asPath
    .split('?')[0]
    .replace(/\/page\/[1-9]\d*/, '')
    .replace(/\/$/, '')

  if (!totalPage || totalPage <= 1) {
    return null
  }

  return (
    <div className='my-10 flex items-center justify-between gap-4'>
      <SmartLink
        href={{
          pathname:
            currentPage === 2
              ? `${pagePrefix}/`
              : `${pagePrefix}/page/${currentPage - 1}`,
          query: router.query.s ? { s: router.query.s } : {}
        }}
        rel='prev'
        className={`ed-btn-secondary inline-flex items-center justify-center gap-1.5 ${
          currentPage <= 1 ? 'invisible' : ''
        }`}>
        ← {locale.PAGINATION.PREV}
      </SmartLink>

      <span className='ed-mono ed-muted text-xs'>
        {currentPage} / {totalPage}
      </span>

      <SmartLink
        href={{
          pathname: `${pagePrefix}/page/${currentPage + 1}`,
          query: router.query.s ? { s: router.query.s } : {}
        }}
        rel='next'
        className={`ed-btn-secondary inline-flex items-center justify-center gap-1.5 ${
          showNext ? '' : 'invisible'
        }`}>
        {locale.PAGINATION.NEXT} →
      </SmartLink>
    </div>
  )
}

/**
 * 分页文章列表
 */
export const PostListPage = ({ page = 1, posts = [], postCount = 0 }) => {
  const { NOTION_CONFIG } = useGlobal()
  const perPage = Number(siteConfig('POSTS_PER_PAGE', 12, NOTION_CONFIG)) || 12
  const totalPage = Math.ceil(postCount / perPage)

  if (!posts || posts.length === 0) {
    return <PostListEmpty />
  }

  return (
    <div>
      <div
        id='posts-wrapper'
        className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4'>
        {posts.map((p, index) => (
          <PostItemCard key={p.id || index} post={p} showSummary />
        ))}
      </div>
      <PaginationSimple page={page} totalPage={totalPage} />
    </div>
  )
}

/**
 * 滚动加载文章列表
 */
export const PostListScroll = ({ posts = [], currentSearch }) => {
  const { NOTION_CONFIG, locale } = useGlobal()
  const perPage = Number(siteConfig('POSTS_PER_PAGE', 12, NOTION_CONFIG)) || 12
  const [page, setPage] = useState(1)
  const router = useRouter()
  const targetRef = useRef(null)

  const searchKey = router?.query?.s || null
  const filteredPosts = searchKey
    ? posts.filter(post => {
        const tagContent = Array.isArray(post?.tags) ? post.tags.join(' ') : ''
        const text = `${post?.title || ''} ${post?.summary || ''} ${tagContent}`
        return text.toLowerCase().includes(String(searchKey).toLowerCase())
      })
    : posts

  const totalCount = filteredPosts.length
  const postsToShow = filteredPosts.slice(0, page * perPage)
  const hasMore = page * perPage < totalCount

  useEffect(() => {
    if (!hasMore) return
    let lastCheck = 0
    const onScroll = () => {
      const now = Date.now()
      if (now - lastCheck < 350) return
      lastCheck = now
      const scrollBottom = window.scrollY + window.innerHeight
      const clientHeight = targetRef.current?.clientHeight || 0
      if (scrollBottom > clientHeight + 120) {
        setPage(prev => prev + 1)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [hasMore])

  if (!postsToShow || postsToShow.length === 0) {
    return <PostListEmpty currentSearch={currentSearch} />
  }

  return (
    <div id='posts-wrapper' ref={targetRef}>
      <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4'>
        {postsToShow.map(post => (
          <PostItemCard key={post.id} post={post} showSummary />
        ))}
      </div>

      <div className='mt-8 text-center'>
        {hasMore ? (
          <button
            type='button'
            onClick={() => setPage(prev => prev + 1)}
            className='ed-btn-secondary inline-flex items-center justify-center'>
            {locale.COMMON.MORE}
          </button>
        ) : (
          <span className='ed-mono ed-muted text-xs'>{locale.COMMON.NO_MORE}</span>
        )}
      </div>
    </div>
  )
}

/**
 * 归档年份分组
 */
export const PostGroupArchive = ({ posts = [], archiveTitle }) => {
  if (!posts || posts.length === 0) {
    return null
  }

  return (
    <section className='mb-12'>
      <div
        className='mb-6 flex items-baseline justify-between pb-3'
        style={{ borderBottom: '1px solid var(--ed-line)' }}>
        <h2
          id={archiveTitle}
          className='ed-serif text-2xl font-bold'
          style={{ color: 'var(--ed-text)' }}>
          {archiveTitle}
        </h2>
        <span className='ed-mono ed-muted text-xs'>{posts.length} 篇</span>
      </div>

      <div className='grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4'>
        {posts.map((p, index) => (
          <PostItemCard key={p.id || index} post={p} />
        ))}
      </div>
    </section>
  )
}

/**
 * 标签组
 */
export const TagGroups = ({ tagOptions, currentTag }) => {
  const { locale } = useGlobal()
  if (!tagOptions || tagOptions.length === 0) return null

  return (
    <div className='py-4'>
      <div
        className='ed-serif mb-3 text-lg font-bold'
        style={{ color: 'var(--ed-text)' }}>
        {locale.COMMON.TAGS}
      </div>
      <div className='flex flex-wrap gap-2'>
        {tagOptions.map(tag => (
          <TagItemMini
            key={tag.name}
            tag={tag}
            selected={tag.name === currentTag}
          />
        ))}
      </div>
    </div>
  )
}
