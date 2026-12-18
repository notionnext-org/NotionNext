import NotionIcon from '@/components/NotionIcon'
import { siteConfig } from '@/lib/config'
import SmartLink from '@/components/SmartLink'
import CategoryItem from './CategoryItem'

function estimateMinutes(post) {
  if (post?.readTime && Number(post.readTime) > 0) return Number(post.readTime)
  const len = String(post?.summary || '').length + String(post?.title || '').length
  return Math.max(3, Math.min(18, Math.ceil(len / 35)))
}

/**
 * 报刊四列网格单篇卡片（不带图片）
 */
const PostItemCardSimple = ({ post, index = 0 }) => {
  const num = String(index + 1).padStart(2, '0')
  const minutes = estimateMinutes(post)

  return (
    <article
      key={post.id}
      className='group flex flex-col justify-between p-5 gap-y-3 border-b lg:border-b-0 border-[var(--editorial-hairline)] hover:bg-white dark:hover:bg-slate-800/40 transition-colors'>
      <div className='flex flex-col gap-y-2.5'>
        <div className='flex items-center justify-between gap-2'>
          <span className='font-mono text-xs font-semibold tracking-widest text-slate-400 dark:text-slate-500'>
            {num}
          </span>
          {siteConfig('MAGZINE_POST_LIST_CATEGORY') && (
            <CategoryItem category={post.category} />
          )}
        </div>

        <SmartLink
          href={post?.href || ''}
          passHref
          className='cursor-pointer hover:underline text-base sm:text-lg font-bold leading-snug text-slate-900 dark:text-gray-100 dark:hover:text-white'>
          <h2 className='line-clamp-2'>
            {siteConfig('POST_TITLE_ICON') && <NotionIcon icon={post.pageIcon} />}
            {post.title}
          </h2>
        </SmartLink>

        {post?.summary && (
          <p className='text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3'>
            {post.summary}
          </p>
        )}
      </div>

      <div className='flex items-center justify-between pt-3 mt-1 border-t border-[var(--editorial-hairline)] text-xs font-mono text-slate-500 dark:text-slate-400'>
        <SmartLink
          href={post?.href || ''}
          className='font-semibold text-slate-700 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors'>
          阅读全文 ↗
        </SmartLink>
        <span>约 {minutes} 分钟</span>
      </div>
    </article>
  )
}

export default PostItemCardSimple
