import LazyImage from '@/components/LazyImage'
import NotionIcon from '@/components/NotionIcon'
import NotionPage from '@/components/NotionPage'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import SmartLink from '@/components/SmartLink'
import CategoryItem from './CategoryItem'

function estimateMinutes(post) {
  if (post?.readTime && Number(post.readTime) > 0) return Number(post.readTime)
  const len = String(post?.summary || '').length + String(post?.title || '').length
  return Math.max(3, Math.min(18, Math.ceil(len / 35)))
}

/**
 * 水平左右布局的博客卡片（带报刊分割细线与阅读时长）
 */
const PostItemCardWide = ({ post, showSummary }) => {
  const showPreview = siteConfig('MAGZINE_POST_LIST_PREVIEW') && post?.blockMap
  const { locale } = useGlobal()
  const minutes = estimateMinutes(post)

  return (
    <article
      key={post?.id}
      className='group border-t border-[var(--editorial-hairline)] pt-4 pb-3 px-3 -mx-3 rounded-xl transition-colors hover:bg-[var(--editorial-card)]'>
      <div className='flex justify-between items-start gap-x-5'>
        {/* 卡牌左侧 */}
        <div className='min-w-0 flex-1 flex flex-col gap-y-2'>
          <div className='flex items-center gap-2 text-xs'>
            <span className='h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0' />
            {siteConfig('MAGZINE_POST_LIST_CATEGORY') && (
              <CategoryItem category={post?.category} />
            )}
          </div>

          <SmartLink
            href={post?.href || ''}
            passHref
            className='cursor-pointer font-semibold hover:underline text-lg leading-snug text-slate-900 dark:text-gray-100 dark:hover:text-white'>
            <h3 className='line-clamp-2 break-words'>
              {siteConfig('POST_TITLE_ICON') && (
                <NotionIcon icon={post?.pageIcon} />
              )}
              {post?.title}
            </h3>
          </SmartLink>

          {(!showPreview || showSummary) && (
            <main className='line-clamp-2 text-slate-600 dark:text-gray-300 text-xs sm:text-sm leading-relaxed'>
              {post?.summary}
            </main>
          )}

          {showPreview && (
            <div className='overflow-ellipsis truncate'>
              <NotionPage post={post} />
              <div className='pointer-events-none border-t pt-8 border-dashed'>
                <div className='w-full justify-start flex'>
                  <SmartLink
                    href={post?.href || ''}
                    passHref
                    className='hover:bg-opacity-100 hover:scale-105 duration-200 pointer-events-auto transform font-bold text-gray-500 cursor-pointer'>
                    {locale.COMMON.ARTICLE_DETAIL}
                    <i className='ml-1 fas fa-angle-right' />
                  </SmartLink>
                </div>
              </div>
            </div>
          )}

          <div className='flex items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-slate-400 pt-0.5'>
            <span>{post?.date?.start_date}</span>
            <span>·</span>
            <span>约 {minutes} 分钟</span>
          </div>
        </div>

        {/* 卡牌右侧图片 */}
        {post?.pageCoverThumbnail && (
          <SmartLink
            href={post?.href || ''}
            className='shrink-0 w-28 h-28 sm:w-32 sm:h-32 rounded-xl overflow-hidden bg-[#EFECE6] dark:bg-slate-800/70 ring-1 ring-inset ring-black/10 dark:ring-white/10'>
            <LazyImage
              alt={post?.title}
              src={post?.pageCoverThumbnail}
              width={160}
              height={160}
              className='w-full h-full object-cover group-hover:scale-105 duration-300'
            />
          </SmartLink>
        )}
      </div>
    </article>
  )
}

export default PostItemCardWide
