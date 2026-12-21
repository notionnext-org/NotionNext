'use client'

import { useEffect, useState } from 'react'

const SITES = [
  {
    id: 'blog',
    label: '📝 Blog 实战长文',
    shortLabel: '📝 Blog',
    compactLabel: 'Blog',
    href: 'https://blog.tangly1024.com'
  },
  {
    id: 'docs',
    label: '📚 Docs 手册',
    shortLabel: '📚 Docs',
    compactLabel: 'Docs',
    href: 'https://docs.tangly1024.com'
  },
  {
    id: 'seo',
    label: '🔍 SEO & GEO 体检台',
    shortLabel: '🔍 SEO',
    compactLabel: 'SEO',
    href: 'https://seo.tangly1024.com'
  },
  {
    id: 'starter',
    label: '🚀 Starter 商业工场',
    shortLabel: '🚀 Starter',
    compactLabel: 'Starter',
    href: 'https://starter.tangly1024.com'
  }
]

function detectActiveSite(explicitSite = '') {
  const s = String(explicitSite || '').trim().toLowerCase()
  if (s === 'blog' || s === 'docs' || s === 'seo' || s === 'starter') return s
  const envSite = String(process.env.NEXT_PUBLIC_SITE_MODE || '').trim().toLowerCase()
  if (envSite === 'blog' || envSite === 'docs' || envSite === 'seo' || envSite === 'starter') return envSite
  if (typeof window !== 'undefined') {
    const host = window.location.hostname.toLowerCase()
    if (host.startsWith('seo.')) return 'seo'
    if (host.startsWith('starter.')) return 'starter'
    if (host.startsWith('docs.')) return 'docs'
    if (host.startsWith('blog.')) return 'blog'
  }
  return ''
}

export default function TanglyMatrixBar({ activeSite = '' }) {
  const [resolvedSite, setResolvedSite] = useState(() => detectActiveSite(activeSite))

  useEffect(() => {
    setResolvedSite(detectActiveSite(activeSite))
    document.documentElement.style.setProperty('--tangly-matrix-bar-offset', '28px')
    return () => {
      document.documentElement.style.removeProperty('--tangly-matrix-bar-offset')
    }
  }, [activeSite])

  const openCopilot = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('tangly:open-copilot'))
    }
  }

  const ordersLookupHref =
    resolvedSite === 'starter' || resolvedSite === 'seo'
      ? '/orders/lookup'
      : 'https://starter.tangly1024.com/orders/lookup'

  return (
    <div
      data-testid='tangly-matrix-bar'
      className='sticky top-0 z-[55] h-7 w-full max-w-full overflow-hidden border-b border-white/10 bg-[#07070a]/95 text-[11px] text-[#d6d3cb] backdrop-blur-md'>
      <div className='mx-auto box-border flex h-full w-full max-w-[85rem] items-center justify-between gap-1.5 px-2 sm:gap-2.5 sm:px-3 lg:gap-3 lg:px-5'>
        <a
          href='https://www.tangly1024.com'
          target='_blank'
          rel='noreferrer'
          className='inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-bold tracking-wider text-[#f2f0eb] transition hover:text-[#ff5a1f] sm:gap-1.5 sm:tracking-widest'>
          <span className='inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[#ff5a1f]' />
          <span className='hidden lg:inline'>TANGLY 1024</span>
          <span className='lg:hidden'>TANGLY</span>
        </a>

        <nav
          aria-label='Tangly 矩阵站点切换'
          style={{ flexWrap: 'nowrap' }}
          className='scroll-hidden flex min-w-0 flex-1 flex-nowrap items-center justify-start gap-0.5 overflow-x-auto overflow-y-hidden sm:gap-1 xl:justify-center xl:gap-2'>
          {SITES.map(site => {
            const isActive = resolvedSite === site.id
            return (
              <a
                key={site.id}
                href={site.href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex h-5 shrink-0 items-center rounded-full px-1.5 font-medium whitespace-nowrap transition sm:px-2 lg:px-2.5 ${
                  isActive
                    ? 'bg-[#ff5a1f]/15 text-[#ff8a5b] ring-1 ring-[#ff5a1f]/40'
                    : 'text-[#9a968d] hover:bg-white/5 hover:text-[#f2f0eb]'
                }`}>
                <span className='hidden lg:inline'>{site.label}</span>
                <span className='hidden sm:inline lg:hidden'>{site.shortLabel}</span>
                <span className='sm:hidden'>{site.compactLabel}</span>
              </a>
            )
          })}
        </nav>

        <div className='flex shrink-0 items-center gap-1 sm:gap-1.5 lg:gap-2'>
          {resolvedSite !== 'docs' && (
            <button
              type='button'
              onClick={openCopilot}
              className='inline-flex h-5 shrink-0 items-center gap-1 rounded-full border border-[#ff5a1f]/25 bg-[#ff5a1f]/10 px-1.5 text-[11px] font-medium whitespace-nowrap text-[#ff8a5b] transition hover:bg-[#ff5a1f]/20 sm:px-2'>
              <span className='hidden lg:inline'>✨ Copilot 在线</span>
              <span className='lg:hidden'>✨ AI</span>
            </button>
          )}
          <a
            href={ordersLookupHref}
            className='inline-flex h-5 shrink-0 items-center rounded-full border border-white/10 px-1.5 text-[11px] whitespace-nowrap text-[#d6d3cb] transition hover:border-white/25 hover:text-[#f2f0eb] sm:px-2'>
            <span className='hidden lg:inline'>📦 已购订单提取</span>
            <span className='lg:hidden'>📦 订单</span>
          </a>
        </div>
      </div>
    </div>
  )
}
