import LazyImage from '@/components/LazyImage'
import NotionIcon from '@/components/NotionIcon'
import NotionPage from '@/components/NotionPage'
import { siteConfig } from '@/lib/config'
import { useGlobal } from '@/lib/global'
import SmartLink from '@/components/SmartLink'
import CONFIG from '../config'
import CategoryItem from './CategoryItem'
import TagItemMini from './TagItemMini'

/**
 * 置顶头条文章
 * @param {*} param0
 * @returns
 */
const PostItemCardTop = ({ post, showSummary }) => {
  const showPreview =
    siteConfig('MAGZINE_POST_LIST_PREVIEW', true, CONFIG) && post?.blockMap
  const { locale } = useGlobal()
  return (
    <article
      key={post?.id}
      className='mb-2 max-w-screen-3xl rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-card)] p-5 sm:p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none transition-colors'>
      <div className='flex flex-col w-full'>
        {siteConfig('MAGZINE_POST_LIST_COVER', true, CONFIG) &&
          post?.pageCoverThumbnail && (
            <SmartLink
              href={post?.href || ''}
              passHref
              className={
                'cursor-pointer hover:underline text-4xl leading-tight dark:text-gray-200 dark:hover:text-white'
              }>
              <div className='relative w-full aspect-[16/9] sm:aspect-auto sm:h-80 overflow-hidden rounded-xl mb-4 bg-[#EFECE6] dark:bg-slate-800/70 ring-1 ring-inset ring-black/10 dark:ring-white/10'>
                <LazyImage
                  priority
                  alt={post?.title}
                  src={post?.pageCoverThumbnail}
                  width={768}
                  height={320}
                  className='w-full h-full object-cover hover:scale-105 duration-300'
                />
              </div>
            </SmartLink>
          )}

        <div className='flex py-2 gap-x-1 items-center min-w-0'>
          {siteConfig('MAGZINE_POST_LIST_CATEGORY') && (
            <CategoryItem category={post?.category} />
          )}
          <div
            className={
              'flex min-w-0 flex-1 items-center justify-start flex-nowrap overflow-x-auto scroll-hidden gap-x-3 text-gray-400'
            }>
            {siteConfig('MAGZINE_POST_LIST_TAG') &&
              post?.tagItems?.map(tag => (
                <TagItemMini key={tag.name} tag={tag} />
              ))}
          </div>
        </div>

        <SmartLink
          href={post?.href || ''}
          passHref
          className={
            'cursor-pointer hover:underline leading-tight text-slate-900 dark:text-gray-100 dark:hover:text-white'
          }>
          <h2 className='text-2xl sm:text-3xl font-bold tracking-tight'>
            {siteConfig('POST_TITLE_ICON') && (
              <NotionIcon icon={post?.pageIcon} />
            )}
            {post?.title}
          </h2>
        </SmartLink>

        {(!showPreview || showSummary) && (
          <main className='my-3 text-slate-600 dark:text-gray-300 text-base leading-7 line-clamp-3'>
            {post?.summary}
          </main>
        )}

        {showPreview && (
          <div className='overflow-ellipsis truncate'>
            <NotionPage post={post} />
            <div className='pointer-events-none border-t pt-8 border-dashed'>
              <div className='w-full justify-start flex'>
                <SmartLink
                  href={post?.href}
                  passHref
                  className='hover:bg-opacity-100 hover:scale-105 duration-200 pointer-events-auto transform font-bold text-gray-500 cursor-pointer'>
                  {locale.COMMON.ARTICLE_DETAIL}
                  <i className='ml-1 fas fa-angle-right' />
                </SmartLink>
              </div>
            </div>
          </div>
        )}

        <div className='flex items-center justify-between pt-3 mt-1 border-t border-[var(--editorial-hairline)] text-xs font-mono text-slate-500 dark:text-slate-400'>
          <span>{post?.date?.start_date}</span>
          <span>阅读全文 ↗</span>
        </div>
      </div>
    </article>
  )
}

export default PostItemCardTop
