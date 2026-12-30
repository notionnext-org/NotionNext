import SmartLink from '@/components/SmartLink'
import { edConfig } from '../lib/configHelper'

const PILLAR_META = {
  'AI 协作与工程': {
    subtitle: 'Agent 工作流与全栈实践',
    dot: '#10b981'
  },
  '交易与风险认知': {
    subtitle: '风控系统与概率博弈',
    dot: '#f59e0b'
  },
  '思维认知与随笔': {
    subtitle: '底层规律与长期复盘',
    dot: '#0ea5e9'
  },
  '一人公司与建站': {
    subtitle: '个人 IP 与商业闭环',
    dot: '#8b5cf6'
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
 * 首屏右上角：主理人档案 & 四大专栏 2×2 直达矩阵卡
 */
export default function BannerItem({ pillarCounts = {}, totalPosts = 0 }) {
  const banner = edConfig('EDITORIAL_HOME_BANNER_ENABLE', true)
  if (!banner) {
    return null
  }

  const pillars = parsePillars(edConfig('EDITORIAL_HOME_PILLARS', null)).slice(0, 4)

  return (
    <section
      data-testid='editorial-profile-card'
      className='ed-hero-panel p-5 sm:p-6'>
      <div className='relative z-10 flex flex-col gap-3.5'>
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <div className='ed-kicker inline-flex items-center gap-2'>
            <span className='ed-kicker-dot' aria-hidden='true' />
            <span>TANGLY · DIGITAL GARDEN</span>
          </div>
          <span
            className='ed-mono rounded-full px-2.5 py-0.5 text-[11px]'
            style={{
              border: '1px solid var(--ed-line)',
              color: 'var(--ed-text-secondary)'
            }}>
            已沉淀 {totalPosts || 279} 篇实战长文
          </span>
        </div>

        <p
          className='text-sm font-medium leading-6'
          style={{ color: 'var(--ed-text)' }}>
          记录 AI 工程协作、交易风控系统与个人认知复盘
        </p>

        <div className='grid grid-cols-2 gap-2.5'>
          {pillars.map(name => {
            const meta = PILLAR_META[name] || {
              subtitle: '精选专栏文章',
              dot: '#10b981'
            }
            const count = pillarCounts[name] ?? 0
            return (
              <SmartLink
                key={name}
                href={`/category/${encodeURIComponent(name)}`}
                className='group flex flex-col justify-between rounded-xl p-3 transition-all hover:border-emerald-500/60'
                style={{
                  border: '1px solid var(--ed-line)',
                  backgroundColor: 'var(--ed-bg)'
                }}>
                <div className='flex items-center justify-between gap-1.5'>
                  <span
                    className='inline-flex items-center gap-1.5 truncate text-xs font-bold'
                    style={{ color: 'var(--ed-text)' }}>
                    <span
                      className='h-1.5 w-1.5 shrink-0 rounded-full'
                      style={{ backgroundColor: meta.dot }}
                    />
                    <span className='truncate'>{name}</span>
                  </span>
                  <span
                    className='ed-mono shrink-0 rounded px-1.5 py-0.5 text-[10px]'
                    style={{
                      border: '1px solid var(--ed-line)',
                      color: 'var(--ed-text-secondary)'
                    }}>
                    {count}
                  </span>
                </div>
                <span className='ed-muted mt-1.5 truncate text-[11px]'>
                  {meta.subtitle}
                </span>
              </SmartLink>
            )
          })}
        </div>
      </div>
    </section>
  )
}
