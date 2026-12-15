'use client'

import { useEffect, useState } from 'react'

const SITES = [
  {
    id: 'blog',
    label: '📝 Blog 实战长文',
    shortLabel: '📝 Blog',
    href: 'https://blog.tangly1024.com'
  },
  {
    id: 'docs',
    label: '📚 Docs 手册',
    shortLabel: '📚 Docs',
    href: 'https://docs.tangly1024.com'
  },
  {
    id: 'seo',
    label: '🔍 SEO & GEO 体检台',
    shortLabel: '🔍 SEO',
    href: 'https://seo.tangly1024.com'
  },
  {
    id: 'starter',
    label: '🚀 Starter 商业工场',
    shortLabel: '🚀 Starter',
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
      className='sticky top-0 z-[55] h-7 w-full overflow-hidden border-b border-white/10 bg-[#0b0d12]/95 text-[11px] text-zinc-300 backdrop-blur-md dark:bg-[#050608]/95'>
      <div className='mx-auto flex h-full max-w-[85rem] items-center justify-between gap-2 px-2 sm:gap-3 sm:px-6'>
        <a
          href='https://www.tangly1024.com'
          target='_blank'
          rel='noreferrer'
          className='inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] font-bold tracking-widest text-zinc-100 transition hover:text-emerald-400'>
          <span className='inline-block h-1.5 w-1.5 rounded-full bg-emerald-400' />
          <span className='hidden sm:inline'>TANGLY 1024</span>
          <span className='sm:hidden'>TANGLY</span>
        </a>

        <nav
          aria-label='Tangly 矩阵站点切换'
          style={{ flexWrap: 'nowrap' }}
          className='scroll-hidden flex min-w-0 flex-1 flex-nowrap items-center justify-start gap-1 overflow-x-auto overflow-y-hidden sm:justify-center sm:gap-2'>
          {SITES.map(site => {
            const isActive = resolvedSite === site.id
            return (
              <a
                key={site.id}
                href={site.href}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex h-5 shrink-0 items-center rounded-full px-1.5 font-medium whitespace-nowrap transition sm:px-2.5 ${
                  isActive
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                    : 'text-zinc-400 hover:bg-white/5 hover:text-zinc-100'
                }`}>
                <span className='hidden sm:inline'>{site.label}</span>
                <span className='sm:hidden'>{site.shortLabel}</span>
              </a>
            )
          })}
        </nav>

        <div className='flex shrink-0 items-center gap-1.5 sm:gap-2'>
          {resolvedSite !== 'docs' && (
            <button
              type='button'
              onClick={openCopilot}
              className='inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-white/5 px-2 text-[11px] font-medium whitespace-nowrap text-emerald-300 transition hover:bg-emerald-500/20'>
              <span className='hidden sm:inline'>✨ Copilot 在线</span>
              <span className='sm:hidden'>✨ AI</span>
            </button>
          )}
          <a
            href={ordersLookupHref}
            className='inline-flex h-5 shrink-0 items-center rounded-full border border-white/10 px-2 text-[11px] whitespace-nowrap text-zinc-300 transition hover:border-white/25 hover:text-white'>
            <span className='hidden md:inline'>📦 已购订单提取</span>
            <span className='md:hidden'>📦 订单</span>
          </a>
        </div>
      </div>
    </div>
  )
}
