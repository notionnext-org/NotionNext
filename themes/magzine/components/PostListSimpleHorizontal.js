import SmartLink from '@/components/SmartLink'
import PostItemCardSimple from './PostItemCardSimple'
import PostListEmpty from './PostListEmpty'

/**
 * 01 / LATEST 最新思考：报刊四列竖线网格
 */
const PostSimpleListHorizontal = ({ title, href, posts, eyebrow = '01 / LATEST' }) => {
  if (!posts || posts.length === 0) {
    return <PostListEmpty />
  }

  return (
    <section
      data-testid='magzine-latest-grid'
      className='w-full py-8 bg-[var(--editorial-bg)]'>
      <div className='max-w-screen-3xl w-full mx-auto px-2 lg:px-5'>
        {/* 标题 */}
        <div className='flex justify-between items-end pb-4'>
          <div>
            <div className='font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-slate-400'>
              {eyebrow}
            </div>
            <h3 className='text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5'>
              {title}
            </h3>
          </div>
          {href && (
            <SmartLink
              className='hidden font-semibold sm:inline-flex items-center text-sm text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors'
              href={href}>
              <span>查看全部</span>
              <i className='ml-1.5 fas fa-arrow-right text-xs' />
            </SmartLink>
          )}
        </div>

        {/* 四列报刊竖线网格 */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-card)] overflow-hidden lg:divide-x divide-[var(--editorial-hairline)] shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none'>
          {posts?.map((p, idx) => (
            <PostItemCardSimple key={p.id} post={p} index={idx} />
          ))}
        </div>

        {href && (
          <SmartLink
            className='sm:hidden inline-flex items-center mt-4 text-sm font-semibold text-slate-700 dark:text-slate-200 underline'
            href={href}>
            <span>查看全部</span>
            <i className='ml-1.5 fas fa-arrow-right text-xs' />
          </SmartLink>
        )}
      </div>
    </section>
  )
}

export default PostSimpleListHorizontal
