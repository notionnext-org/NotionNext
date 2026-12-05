import LazyImage from '@/components/LazyImage'
import NotionIcon from '@/components/NotionIcon'
import NotionPage from '@/components/NotionPage'
import SmartLink from '@/components/SmartLink'
import { useGlobal } from '@/lib/global'
import { edConfig, getPostHref } from '../lib/configHelper'
import CategoryItem from './CategoryItem'

/**
 * 首屏头条主文章（无重外框杂志风，垂直弹性撑满保证底边齐平）
 */
const PostItemCardTop = ({ post, showSummary }) => {
  const showPreview =
    edConfig('EDITORIAL_POST_LIST_PREVIEW', false) && post?.blockMap
  const showCover =
    edConfig('EDITORIAL_POST_LIST_COVER', true) && post?.pageCoverThumbnail
  const showCategory = edConfig('EDITORIAL_POST_LIST_CATEGORY', true)
  const showIcon = edConfig('EDITORIAL_POST_TITLE_ICON', false)
  const { locale } = useGlobal()
  const href = getPostHref(post)

  return (
    <article className='group flex h-full flex-col justify-between'>
      <div>
        {showCover && (
          <SmartLink
            href={href}
            className='relative block overflow-hidden rounded-xl'
            style={{ border: '1px solid var(--ed-line)' }}>
            <div className='aspect-[16/10] w-full overflow-hidden'>
              <LazyImage
                priority
                alt={post?.title}
                src={post?.pageCoverThumbnail}
                width={960}
                height={600}
                className='ed-media-img h-full w-full object-cover'
              />
            </div>
          </SmartLink>
        )}

        {/* 单行克制眉标：左分类，右日期 */}
        <div className='mt-5 flex items-center justify-between gap-4'>
          <div>{showCategory && <CategoryItem category={post?.category} />}</div>
          {post?.date?.start_date && (
            <time className='ed-mono ed-muted text-xs'>{post.date.start_date}</time>
          )}
        </div>

        <SmartLink href={href} className='mt-3 block'>
          <h2
            className='ed-serif font-bold tracking-tight transition-colors group-hover:text-[var(--ed-accent)]'
            style={{
              fontSize: 'clamp(1.7rem, 2.7vw, 2.35rem)',
              lineHeight: 1.24,
              color: 'var(--ed-text)'
            }}>
            {showIcon && <NotionIcon icon={post?.pageIcon} />}
            {post?.title}
          </h2>
        </SmartLink>

        {(!showPreview || showSummary) && post?.summary && (
          <p className='ed-muted mt-3 line-clamp-2 text-sm leading-7 sm:text-base'>
            {post.summary}
          </p>
        )}

        {showPreview && (
          <div className='mt-4 overflow-hidden'>
            <NotionPage post={post} />
          </div>
        )}
      </div>

      {/* 底部元信息行：靠 mt-auto 贴紧左栏底边与右栏底边对齐 */}
      <div
        className='mt-6 flex items-center justify-between pt-4'
        style={{ borderTop: '1px solid var(--ed-line)' }}>
        <SmartLink
          href={href}
          className='ed-mono inline-flex items-center gap-2 text-xs font-semibold tracking-wider uppercase transition-colors hover:text-[var(--ed-accent)]'
          style={{ color: 'var(--ed-text)' }}>
          <span>{locale.COMMON.ARTICLE_DETAIL || '阅读全文'}</span>
          <span aria-hidden='true'>→</span>
        </SmartLink>
        {post?.lastEditedDay && (
          <span className='ed-mono ed-subtle text-xs'>
            更新于 {post.lastEditedDay}
          </span>
        )}
      </div>
    </article>
  )
}

export default PostItemCardTop
