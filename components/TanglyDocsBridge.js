'use client'

export const TANGLY_DOCS_BRIDGE_LINKS = {
  shelf: 'https://starter.tangly1024.com/#shelf',
  diagnosis: 'https://starter.tangly1024.com/#diagnosis?type=website',
  seoLab: 'https://seo.tangly1024.com/'
}

/**
 * 仅在官方帮助手册站（NEXT_PUBLIC_SITE_MODE === 'docs'）启用商业化引导，
 * 对普通免费开源 NotionNext 站长保持零渲染、零样式侵入。
 */
export function shouldRenderTanglyDocsBridge(
  siteMode = process.env.NEXT_PUBLIC_SITE_MODE
) {
  return String(siteMode || '').trim().toLowerCase() === 'docs'
}

export default function TanglyDocsBridge({ variant = 'banner' }) {
  if (!shouldRenderTanglyDocsBridge()) {
    return null
  }

  if (variant === 'sidebar') {
    return (
      <aside
        data-testid='tangly-docs-bridge-sidebar'
        className='mt-4 rounded-xl border border-gray-200 bg-gray-50/90 p-3.5 text-xs leading-relaxed text-gray-700 dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-gray-300'>
        <div className='font-semibold text-gray-900 dark:text-gray-100'>
          商业化与 SEO 增长工具
        </div>
        <p className='mt-1 text-gray-600 dark:text-gray-400'>
          用 NotionNext 做产品官网或海外收款？先跑一遍上线健康体检。
        </p>
        <div className='mt-2.5 flex flex-col gap-1.5'>
          <a
            href={TANGLY_DOCS_BRIDGE_LINKS.diagnosis}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center justify-between rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 font-medium text-gray-900 transition hover:border-gray-400 dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-100 dark:hover:border-neutral-500'>
            <span>30 秒 SEO &amp; GEO 体检</span>
            <span aria-hidden='true'>↗</span>
          </a>
          <a
            href={TANGLY_DOCS_BRIDGE_LINKS.shelf}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center justify-between rounded-lg bg-gray-900 px-2.5 py-1.5 font-medium text-white transition hover:bg-gray-700 dark:bg-emerald-600 dark:hover:bg-emerald-500'>
            <span>Tangly OS 商业套件 ($59)</span>
            <span aria-hidden='true'>→</span>
          </a>
        </div>
      </aside>
    )
  }

  if (variant === 'footer') {
    return (
      <section
        data-testid='tangly-docs-bridge-footer'
        aria-label='NotionNext 商业化与 SEO 工具入口'
        className='my-6 rounded-xl border border-gray-200 bg-gray-50/90 p-4 text-sm text-gray-700 dark:border-neutral-800 dark:bg-neutral-900/80 dark:text-gray-300'>
        <div className='font-semibold text-gray-900 dark:text-gray-100'>
          建好站后如何接入海外收款与提升搜索收录？
        </div>
        <p className='mt-1 text-xs leading-relaxed text-gray-600 dark:text-gray-400'>
          开源免费版可满足个人博客与文档发布；如需面向海外客户收款、自动交付或系统排查 SEO / AI 搜索引用短板，可直接选用以下工具：
        </p>
        <div className='mt-3 flex flex-wrap items-center gap-2 text-xs font-medium'>
          <a
            href={TANGLY_DOCS_BRIDGE_LINKS.diagnosis}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center gap-1 rounded-lg bg-gray-900 px-3 py-1.5 text-white transition hover:bg-gray-700 dark:bg-emerald-600 dark:hover:bg-emerald-500'>
            免费测一测 SEO &amp; GEO 健康度 →
          </a>
          <a
            href={TANGLY_DOCS_BRIDGE_LINKS.shelf}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-gray-900 transition hover:border-gray-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-gray-100 dark:hover:border-neutral-500'>
            查看 $59 商业官网套件
          </a>
          <a
            href={TANGLY_DOCS_BRIDGE_LINKS.seoLab}
            target='_blank'
            rel='noopener noreferrer'
            className='inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-gray-700 underline decoration-gray-400 underline-offset-4 transition hover:text-gray-950 dark:text-gray-300 dark:hover:text-white'>
            进入 SEO 实战体检台 ↗
          </a>
        </div>
      </section>
    )
  }

  return (
    <div
      data-testid='tangly-docs-bridge-banner'
      className='mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-gray-50/90 px-3 py-2 text-xs leading-relaxed text-gray-700 dark:border-neutral-800 dark:bg-neutral-900/90 dark:text-gray-300'>
      <span>
        用 NotionNext 做商业官网或出海变现？
      </span>
      <div className='flex flex-wrap items-center gap-2 font-medium'>
        <a
          href={TANGLY_DOCS_BRIDGE_LINKS.diagnosis}
          target='_blank'
          rel='noopener noreferrer'
          className='text-emerald-700 underline underline-offset-4 hover:text-emerald-600 dark:text-emerald-400 dark:hover:text-emerald-300'>
          免费测一测站点 SEO/GEO 健康度 →
        </a>
        <span aria-hidden='true' className='text-gray-400'>
          ·
        </span>
        <a
          href={TANGLY_DOCS_BRIDGE_LINKS.shelf}
          target='_blank'
          rel='noopener noreferrer'
          className='text-gray-900 underline underline-offset-4 hover:text-gray-700 dark:text-gray-100 dark:hover:text-white'>
          查看 $59 商业套件
        </a>
      </div>
    </div>
  )
}
