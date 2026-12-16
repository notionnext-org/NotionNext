import { useState } from 'react'
import TanglyMatrixBar from '@/components/TanglyMatrixBar'
import MicroAuditWidget from '@/components/SeoGeoLab/MicroAuditWidget'
import LemonOverlayModal from '@/components/Billing/LemonOverlay'
import {
  CopilotDynamicIsland,
  CopilotProvider,
  CopilotWorkspace
} from '@/components/TanglyCopilot'
import { PRODUCT_SKUS } from '@/lib/lemonsqueezy/catalog'
import playbookData from '@/data/seo-playbook-12.json'

function PlaybookLessonContent({ lesson, allLessons }) {
  const [checkoutOpen, setCheckoutOpen] = useState(false)
  const [selectedSkuKey, setSelectedSkuKey] = useState('seo-audit-single')
  const [checkoutTarget, setCheckoutTarget] = useState('')
  const openCheckout = (skuKey = 'seo-audit-single', url = '') => {
    setSelectedSkuKey(skuKey)
    if (url) setCheckoutTarget(url)
    setCheckoutOpen(true)
  }
  const currentIdx = allLessons.findIndex(l => l.slug === lesson.slug)
  const sameModuleLessons = allLessons.filter(l => l.module === lesson.module)

  return (
    <div className='min-h-screen bg-[#07070a] text-[#f2f0eb]'>
      <TanglyMatrixBar activeSite='seo' />

      <div className='mx-auto max-w-6xl px-4 py-10 sm:px-6'>
        {/* Breadcrumb */}
        <nav aria-label='面包屑' className='mb-6 flex flex-wrap items-center gap-2 font-mono text-xs text-[#9a968d]'>
          <a href='/' className='hover:text-[#ff8a5b]'>
            🔍 SEO &amp; GEO 体检舱
          </a>
          <span>/</span>
          <span>{lesson.moduleTitle}</span>
          <span>/</span>
          <span className='text-[#f2f0eb]'>第 {String(lesson.order).padStart(2, '0')} 讲</span>
        </nav>

        <div className='grid grid-cols-1 gap-8 lg:grid-cols-12'>
          {/* 主栏：纯净实战长文正文（无普通博客上下篇与杂乱推荐） */}
          <main className='min-w-0 lg:col-span-8'>
            <article className='rounded-3xl border border-white/10 bg-[#0e0f14] p-6 sm:p-10'>
              <div className='flex flex-wrap items-center gap-2 font-mono text-xs text-[#ff8a5b]'>
                <span>{lesson.moduleTitle}</span>
                <span>·</span>
                <span>第 {String(lesson.order).padStart(2, '0')} / 12 讲</span>
                <span>·</span>
                <span>{lesson.readTime || '8 分钟'}</span>
              </div>

              <h1 className='mt-3 text-2xl font-extrabold leading-tight text-[#f2f0eb] sm:text-4xl'>
                {lesson.title}
              </h1>

              <p className='mt-4 rounded-2xl border border-[#ff5a1f]/25 bg-[#ff5a1f]/10 p-4 text-sm leading-relaxed text-[#f2f0eb]'>
                <strong className='text-[#ff8a5b]'>核心结论：</strong>
                {lesson.oneLiner || lesson.summary}
              </p>

              {Array.isArray(lesson.keyTakeaways) && lesson.keyTakeaways.length > 0 && (
                <details className='mt-4 rounded-2xl border border-white/10 bg-[#07070a]/70 px-4 py-3 text-xs text-[#d6d3cb]'>
                  <summary className='cursor-pointer select-none font-mono font-semibold text-[#f2f0eb] hover:text-[#ff8a5b]'>
                    展开本讲 {lesson.keyTakeaways.length} 条要点
                  </summary>
                  <ul className='mt-3 space-y-1.5 border-t border-white/10 pt-3 text-sm leading-relaxed text-[#d6d3cb]'>
                    {lesson.keyTakeaways.map((t, i) => (
                      <li key={i} className='flex gap-2'>
                        <span className='text-[#ff5a1f]'>•</span>
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              <div className='mt-8 space-y-8'>
                {(lesson.sections || []).map((sec, sIdx) => (
                  <section key={sIdx} className='space-y-4'>
                    <h2 className='border-b border-white/10 pb-2 text-xl font-bold text-[#f2f0eb]'>
                      {sec.heading}
                    </h2>
                    {(sec.paragraphs || []).map((p, pIdx) => (
                      <p key={pIdx} className='text-[15px] leading-8 text-[#d6d3cb]'>
                        {p}
                      </p>
                    ))}
                    {sec.callout && (
                      <div className='rounded-xl border-l-4 border-[#ff5a1f] bg-white/[0.04] p-4 text-sm text-[#f2f0eb]'>
                        {sec.callout}
                      </div>
                    )}
                    {sec.table && (
                      <div className='overflow-x-auto rounded-xl border border-white/10'>
                        <table className='w-full border-collapse text-left text-xs'>
                          <thead className='bg-white/5 font-mono text-[#d6d3cb]'>
                            <tr>
                              {(sec.table.headers || []).map((h, hi) => (
                                <th key={hi} className='border-b border-white/10 px-3.5 py-2.5'>
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {(sec.table.rows || []).map((row, ri) => (
                              <tr key={ri} className='border-b border-white/5 last:border-b-0'>
                                {row.map((cell, ci) => (
                                  <td key={ci} className='px-3.5 py-2.5 text-[#d6d3cb]'>
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {sec.codeSnippet && (
                      <div className='overflow-hidden rounded-xl border border-white/10 bg-[#07070a]'>
                        <div className='flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-3.5 py-1.5 font-mono text-[11px] text-[#9a968d]'>
                          <span>{sec.codeSnippet.language || 'code'}</span>
                          <span>可直接复制配置</span>
                        </div>
                        <pre className='overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[#ffb08f]'>
                          <code>{sec.codeSnippet.code}</code>
                        </pre>
                      </div>
                    )}
                  </section>
                ))}
              </div>

              {Array.isArray(lesson.checklist) && lesson.checklist.length > 0 && (
                <div className='mt-10 rounded-2xl border border-white/10 bg-[#14161f] p-5'>
                  <h3 className='text-base font-bold text-[#f2f0eb]'>✅ 上线前自查清单</h3>
                  <ul className='mt-3 space-y-2 text-sm text-[#d6d3cb]'>
                    {lesson.checklist.map((item, idx) => (
                      <li key={idx} className='flex items-start gap-2'>
                        <span className='font-mono text-[#ff8a5b]'>[ ]</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 商业闭环转换卡片 */}
              <div className='mt-10 rounded-2xl border border-[#ff5a1f]/35 bg-gradient-to-br from-[#1a100c] to-[#0e0f14] p-6'>
                <div className='text-sm font-bold text-[#f2f0eb]'>
                  把本讲规范落到你的站点
                </div>
                <p className='mt-1.5 text-xs leading-relaxed text-[#d6d3cb]'>
                  右侧「边学边测」可免费抓包，也可用 <strong className='text-[#ff8a5b]'>$9.9 单次</strong>、<strong className='text-[#ffb08f]'>$29 十次通行证</strong> 或 <strong className='text-[#f2f0eb]'>$19/月 连续监测</strong> 生成定制修复代码包，或直接采用 <strong className='text-amber-300'>Tangly OS ($59)</strong>。
                </p>
                <div className='mt-4 flex flex-wrap gap-2.5'>
                  <button
                    type='button'
                    data-testid='playbook-buy-single'
                    onClick={() => openCheckout('seo-audit-single')}
                    className='rounded-xl bg-[#ff5a1f] px-4 py-2 text-xs font-bold text-[#07070a] hover:bg-[#ff703a]'>
                    🔓 $9.9 单次解锁
                  </button>
                  <button
                    type='button'
                    data-testid='playbook-buy-pass'
                    onClick={() => openCheckout('seo-audit-pass')}
                    className='rounded-xl border border-[#ff5a1f]/45 bg-[#ff5a1f]/15 px-4 py-2 text-xs font-bold text-[#ffb08f] hover:bg-[#ff5a1f]/25'>
                    ⚡ $29 十次通行证
                  </button>
                  <button
                    type='button'
                    data-testid='playbook-buy-monthly'
                    onClick={() => openCheckout('seo-geo-monitor-monthly')}
                    className='rounded-xl border border-white/20 bg-white/[0.06] px-4 py-2 text-xs font-bold text-[#f2f0eb] hover:border-[#ff5a1f]/50 hover:text-[#ff8a5b]'>
                    🔄 $19/月 连续监测
                  </button>
                  <a
                    href='https://starter.tangly1024.com'
                    className='rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-[#f2f0eb] hover:bg-white/10'>
                    查看 Tangly OS ($59) →
                  </a>
                </div>
              </div>
            </article>
          </main>

          {/* 右侧固定栏：边学边测单点速测挂件 + 本模块目录 */}
          <aside className='lg:col-span-4'>
            <div className='space-y-5 lg:sticky lg:top-12'>
              <MicroAuditWidget
                focus={lesson.auditFocus}
                defaultPrompt={lesson.microAuditPrompt}
                onUnlockPro={url => openCheckout('seo-audit-single', url)}
              />

              <div className='rounded-2xl border border-white/10 bg-[#0e0f14] p-5'>
                <div className='font-mono text-[11px] font-bold text-[#ff8a5b]'>
                  {lesson.moduleTitle} · 课程索引
                </div>
                <div className='mt-3 space-y-2'>
                  {sameModuleLessons.map(item => {
                    const active = item.slug === lesson.slug
                    return (
                      <a
                        key={item.slug}
                        href={`/playbook/${item.slug}`}
                        className={`block rounded-xl px-3 py-2 text-xs transition ${
                          active
                            ? 'bg-[#ff5a1f]/15 font-bold text-[#ff8a5b] ring-1 ring-[#ff5a1f]/35'
                            : 'text-[#9a968d] hover:bg-white/5 hover:text-[#f2f0eb]'
                        }`}>
                        {String(item.order).padStart(2, '0')}. {item.shortTitle || item.title}
                      </a>
                    )
                  })}
                </div>
                <div className='mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs'>
                  {currentIdx > 0 ? (
                    <a
                      href={`/playbook/${allLessons[currentIdx - 1].slug}`}
                      className='text-[#9a968d] hover:text-[#ff8a5b]'>
                      ← 第 {String(allLessons[currentIdx - 1].order).padStart(2, '0')} 讲
                    </a>
                  ) : (
                    <span />
                  )}
                  {currentIdx < allLessons.length - 1 ? (
                    <a
                      href={`/playbook/${allLessons[currentIdx + 1].slug}`}
                      className='text-[#ff8a5b] hover:text-[#ff5a1f]'>
                      下一讲 →
                    </a>
                  ) : (
                    <a href='/' className='text-[#ff8a5b] hover:text-[#ff5a1f]'>
                      返回体检舱 →
                    </a>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <LemonOverlayModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        skuConfig={PRODUCT_SKUS[selectedSkuKey] || PRODUCT_SKUS['seo-audit-single']}
        sourceSite='seo'
        targetUrl={checkoutTarget}
      />

      <CopilotDynamicIsland />
      <CopilotWorkspace />
    </div>
  )
}

export default function PlaybookSlugPage({ lesson, allLessons }) {
  if (!lesson) return null
  const postContext = {
    id: `playbook-${lesson.slug}`,
    slug: `playbook/${lesson.slug}`,
    title: lesson.title,
    category: lesson.moduleTitle,
    summary: lesson.summary,
    type: 'Page'
  }
  return (
    <CopilotProvider post={postContext}>
      <PlaybookLessonContent lesson={lesson} allLessons={allLessons} />
    </CopilotProvider>
  )
}

export function getStaticPaths() {
  const siteMode = String(process.env.NEXT_PUBLIC_SITE_MODE || '').toLowerCase()
  if (siteMode && siteMode !== 'seo') {
    return {
      paths: [],
      fallback: false
    }
  }
  const lessons = Array.isArray(playbookData?.lessons) ? playbookData.lessons : []
  return {
    paths: lessons.map(l => ({ params: { slug: l.slug } })),
    fallback: false
  }
}

export function getStaticProps({ params }) {
  const lessons = Array.isArray(playbookData?.lessons) ? playbookData.lessons : []
  const lesson = lessons.find(l => l.slug === params?.slug) || null
  if (!lesson) {
    return { notFound: true }
  }
  return {
    props: {
      lesson,
      allLessons: lessons.map(l => ({
        order: l.order,
        module: l.module,
        moduleTitle: l.moduleTitle,
        slug: l.slug,
        title: l.title,
        shortTitle: l.shortTitle || l.title
      })),
      post: {
        id: `playbook-${lesson.slug}`,
        slug: `playbook/${lesson.slug}`,
        title: lesson.title,
        summary: lesson.summary,
        type: 'Page',
        category: lesson.moduleTitle
      }
    }
  }
}
