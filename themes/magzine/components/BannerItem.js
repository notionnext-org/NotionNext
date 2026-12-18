import { siteConfig } from '@/lib/config'
import SmartLink from '@/components/SmartLink'
import CONFIG from '../config'

const PILLAR_META = {
  'AI 协作与工程': {
    subtitle: 'Agent 工作流与全栈实践',
    dot: 'bg-emerald-500'
  },
  '交易与风险认知': {
    subtitle: '风控系统与概率博弈',
    dot: 'bg-amber-500'
  },
  '思维认知与随笔': {
    subtitle: '底层规律与长期复盘',
    dot: 'bg-sky-500'
  },
  '一人公司与建站': {
    subtitle: '个人 IP 与商业闭环',
    dot: 'bg-violet-500'
  }
}

function parsePillars(raw) {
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
  return ['AI 协作与工程', '交易与风险认知', '思维认知与随笔', '一人公司与建站']
}

/**
 * 主理人档案 & 四大专栏 2×2 直达矩阵卡
 */
export default function BannerItem({ pillarCounts = {}, totalPosts = 0 }) {
  const banner = siteConfig('MAGZINE_HOME_BANNER_ENABLE', true, CONFIG)
  if (!banner) {
    return null
  }

  const pillars = parsePillars(siteConfig('MAGZINE_HOME_PILLARS', null, CONFIG)).slice(0, 4)

  return (
    <section
      data-testid='magzine-editorial-profile-card'
      className='flex flex-col gap-4 rounded-2xl border border-[var(--editorial-border)] bg-[var(--editorial-card)] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] dark:shadow-none'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <span className='inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold tracking-[0.14em] uppercase text-slate-500 dark:text-slate-400'>
          <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
          TANGLY · DIGITAL GARDEN
        </span>
        <span className='rounded-full border border-[var(--editorial-border)] bg-slate-50 dark:bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300'>
          已沉淀 {totalPosts || 279} 篇实战长文
        </span>
      </div>

      <p className='text-sm leading-6 text-slate-700 dark:text-slate-200 font-medium'>
        记录 AI 工程协作、交易风控系统与个人认知复盘
      </p>

      <div className='grid grid-cols-2 gap-2.5'>
        {pillars.map(name => {
          const meta = PILLAR_META[name] || {
            subtitle: '精选专栏文章',
            dot: 'bg-emerald-500'
          }
          const count = pillarCounts[name] ?? 0
          return (
            <SmartLink
              key={name}
              href={`/category/${encodeURIComponent(name)}`}
              className='group flex flex-col justify-between rounded-xl border border-[var(--editorial-border)] bg-[#FAF9F6] dark:bg-slate-900/70 p-3 transition-all hover:border-emerald-500/60 hover:bg-white dark:hover:bg-slate-800/90'>
              <div className='flex items-center justify-between gap-1.5'>
                <span className='inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-gray-100 truncate'>
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                  <span className='truncate'>{name}</span>
                </span>
                <span className='shrink-0 rounded bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-600 dark:text-slate-300 group-hover:text-emerald-600 dark:group-hover:text-emerald-400'>
                  {count}
                </span>
              </div>
              <span className='mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 truncate'>
                {meta.subtitle}
              </span>
            </SmartLink>
          )
        })}
      </div>
    </section>
  )
}
