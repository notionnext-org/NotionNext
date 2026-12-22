import NotionIcon from '@/components/NotionIcon'
import NotionPage from '@/components/NotionPage'
import SmartLink from '@/components/SmartLink'
import { useGlobal } from '@/lib/global'
import { edConfig, getPostHref } from '../lib/configHelper'
import CategoryItem from './CategoryItem'
import SmartCoverImage from './SmartCoverImage'

function estimateMinutes(post) {
  if (post?.readTime && Number(post.readTime) > 0) return Number(post.readTime)
  const len = String(post?.summary || '').length + String(post?.title || '').length
  return Math.max(3, Math.min(18, Math.ceil(len / 35)))
}

/**
 * 水平左右布局次条文章（克制杂志版式，严格对齐首屏右列）
 */
const PostItemCardWide = ({ post, showSummary }) => {
  const showPreview =
    edConfig('EDITORIAL_POST_LIST_PREVIEW', false) && post?.blockMap
  const showCategory = edConfig('EDITORIAL_POST_LIST_CATEGORY', true)
  const showIcon = edConfig('EDITORIAL_POST_TITLE_ICON', false)
  const { locale } = useGlobal()
  const href = getPostHref(post)
  const minutes = estimateMinutes(post)

  return (
    <article className='group flex items-start justify-between gap-5'>
      <div className='flex min-w-0 flex-1 flex-col gap-2'>
        <div className='flex items-center gap-3'>
          {showCategory && <CategoryItem category={post?.category} />}
          {post?.date?.start_date && (
            <time className='ed-mono ed-subtle text-xs'>{post.date.start_date}</time>
          )}
          <span className='ed-mono ed-subtle text-xs'>· 约 {minutes} 分钟</span>
        </div>

        <SmartLink href={href} className='block'>
          <h3
            className='ed-serif line-clamp-2 text-lg font-bold leading-snug transition-colors group-hover:text-[var(--ed-accent)]'
            style={{ color: 'var(--ed-text)' }}>
            {showIcon && <NotionIcon icon={post?.pageIcon} />}
            {post?.title}
          </h3>
        </SmartLink>

        {(!showPreview || showSummary) && post?.summary && (
          <p className='ed-muted line-clamp-2 text-xs leading-6 sm:text-sm'>
            {post.summary}
          </p>
        )}

        {showPreview && (
          <div className='overflow-hidden'>
            <NotionPage post={post} />
            <SmartLink
              href={href}
              className='ed-mono mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:text-[var(--ed-accent)]'>
              <span>{locale.COMMON.ARTICLE_DETAIL}</span>
              <span aria-hidden='true'>→</span>
            </SmartLink>
          </div>
        )}
      </div>

      {post?.pageCoverThumbnail && (
        <SmartLink
          href={href}
          className='relative block h-24 w-32 shrink-0 overflow-hidden rounded-lg sm:w-36'>
          <SmartCoverImage
            mode='card'
            alt={post?.title}
            src={post.pageCoverThumbnail}
            targetRatio={1.5}
            width={240}
            containerClassName='h-full w-full rounded-lg'
            imgClassName='ed-media-img'
            style={{ border: '1px solid var(--ed-line)' }}
          />
        </SmartLink>
      )}
    </article>
  )
}

export default PostItemCardWide
