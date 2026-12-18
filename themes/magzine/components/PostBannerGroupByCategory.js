import { siteConfig } from '@/lib/config'
import SmartLink from '@/components/SmartLink'
import CONFIG from '../config'

const PILLAR_DESC = {
  'AI 协作与工程': '多 Agent 工作流、Prompt 工程与 NotionNext 全栈实战',
  '交易与风险认知': '概率博弈、仓位控制与系统化交易心理复盘',
  '思维认知与随笔': '底层模型、历史哲思与个体长期成长记录',
  '一人公司与建站': '个人 IP 内容资产、SEO/GEO 与商业转化闭环'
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

function estimateMinutes(post) {
  if (post?.readTime && Number(post.readTime) > 0) return Number(post.readTime)
  const len = String(post?.summary || '').length + String(post?.title || '').length
  return Math.max(3, Math.min(18, Math.ceil(len / 35)))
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
const PostBannerGroupByCategory = props => {
  const { posts, allNavPages, categoryOptions, postCount } = props
  const sourcePosts = Array.isArray(allNavPages) && allNavPages.length > 0 ? allNavPages : posts
  if (!sourcePosts || sourcePosts.length === 0) {
    return null
  }

  const pillars = parseListConfig(
    siteConfig('MAGZINE_HOME_PILLARS', null, CONFIG),
    ['AI 协作与工程', '交易与风险认知', '思维认知与随笔', '一人公司与建站']
  ).slice(0, 4)

  const hiddenCategories = new Set(
    parseListConfig(
      siteConfig('MAGZINE_HOME_HIDDEN_CATEGORIES', null, CONFIG),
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
    sourcePosts.filter(p => p && (!p.type || p.type === 'Post')).length

  return (
    <section
      data-testid='magzine-columns-bento'
      className='w-full py-10 bg-[var(--editorial-bg)]'>
      <div className='max-w-screen-3xl w-full mx-auto px-2 lg:px-5'>
        {/* 区块头部 */}
        <div className='flex justify-between items-end pb-5'>
          <div>
            <div className='font-mono text-[11px] font-semibold tracking-[0.16em] uppercase text-slate-500 dark:text-slate-400'>
              02 / COLUMNS
            </div>
            <h3 className='text-2xl font-bold tracking-tight text-slate-900 dark:text-white mt-0.5'>
              核心专栏
            </h3>
          </div>
          <SmartLink
            href='/category'
            className='hidden sm:inline-flex items-center text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors'>
            <span>全部分类</span>
            <i className='ml-1.5 fas fa-arrow-right text-xs' />
          </SmartLink>
        </div>

        {/* 2×2 Bento 矩阵 */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
          {pillarCards.map(col => (
            <article
              key={col.name}
              className='flex flex-col justify-between rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-card)] p-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none'>
              <div>
                {/* 专栏卡头部 */}
                <div className='flex items-start justify-between gap-4 pb-4 border-b border-[var(--editorial-hairline)]'>
                  <div className='min-w-0'>
                    <h4 className='text-lg font-bold text-slate-900 dark:text-white'>
                      {col.name}
                    </h4>
                    <p className='text-xs text-slate-500 dark:text-slate-400 mt-1 truncate'>
                      {col.subtitle}
                    </p>
                  </div>
                  <SmartLink
                    href={`/category/${encodeURIComponent(col.name)}`}
                    className='shrink-0 rounded-full border border-[var(--editorial-border)] bg-[#FAF9F6] dark:bg-slate-800/80 px-3 py-1 text-xs font-mono font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/60 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors'>
                    全部 {col.totalCount} 篇 →
                  </SmartLink>
                </div>

                {/* 首篇代表作（纯排印无杂图） */}
                {col.leadPost && (
                  <div className='py-4'>
                    <SmartLink
                      href={col.leadPost.href || ''}
                      className='block group'>
                      <h5 className='text-xl font-bold leading-snug text-slate-900 dark:text-gray-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2'>
                        {col.leadPost.title}
                      </h5>
                      {col.leadPost.summary && (
                        <p className='mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2'>
                          {col.leadPost.summary}
                        </p>
                      )}
                      <div className='mt-2.5 flex items-center gap-3 text-xs font-mono text-slate-500 dark:text-slate-400'>
                        <span>{col.leadPost.date?.start_date}</span>
                        <span>·</span>
                        <span>约 {estimateMinutes(col.leadPost)} 分钟</span>
                      </div>
                    </SmartLink>
                  </div>
                )}

                {/* 下方 3 篇紧凑列表 */}
                {col.listPosts.length > 0 && (
                  <ul className='divide-y divide-[var(--editorial-hairline)] border-t border-[var(--editorial-hairline)]'>
                    {col.listPosts.map((item, idx) => (
                      <li key={item.id}>
                        <SmartLink
                          href={item.href || ''}
                          className='group flex items-center justify-between gap-4 py-2.5 text-sm hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors'>
                          <span className='min-w-0 truncate text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'>
                            <span className='font-mono text-xs text-slate-400 dark:text-slate-500 mr-2'>
                              {String(idx + 1).padStart(2, '0')} ·
                            </span>
                            {item.title}
                          </span>
                          <span className='shrink-0 font-mono text-xs text-slate-400 dark:text-slate-500'>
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

        {/* 底部全站归档收口条 */}
        <div
          data-testid='magzine-archive-banner'
          className='mt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-card)] px-6 py-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none'>
          <div className='text-sm font-medium text-slate-700 dark:text-slate-200'>
            📚 早期技术工具笔记与全站 {totalAllPosts || 279}+ 篇历史文章已收纳至时间轴归档库
          </div>
          <SmartLink
            href='/archive'
            className='shrink-0 inline-flex items-center rounded-xl bg-slate-900 dark:bg-emerald-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-emerald-400 transition-colors'>
            浏览全站归档 →
          </SmartLink>
        </div>
      </div>
    </section>
  )
}

export default PostBannerGroupByCategory
