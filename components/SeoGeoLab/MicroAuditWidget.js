'use client'

import { useState } from 'react'

const FOCUS_LABELS = {
  canonical: { title: 'Canonical & 动态参数速测', desc: '检查目标站是否存在 ?theme= 泄漏或 Canonical 缺失' },
  architecture: { title: '架构与索引合规速测', desc: '检查 robots.txt、sitemap.xml 与 Canonical 一致性' },
  schema: { title: 'JSON-LD 与图片 Alt 速测', desc: '抓包检测 notion image 默认 Alt 与实体 Schema' },
  ia: { title: '信息架构与内链权重速测', desc: '评估站内内链比与外链权重外泄比例' },
  geo: { title: 'AI 大模型引用力速测', desc: '检测大模型爬虫抓取信噪比与 GEO 得分' },
  llms_txt: { title: '/llms.txt 实时探测', desc: '立即检测目标域名的 /llms.txt 是否部署并合格' },
  entity: { title: '个人 IP 实体图谱速测', desc: '检测 Person / Organization / WebSite 结构化绑定' },
  citation: { title: '高引用率结构信噪比速测', desc: '评估 HTML 与可见正文比例与结构化标记' },
  keywords: { title: '购买意图与转化锚点速测', desc: '检测 CTA 链接密度与页面商业引导信号' },
  tools: { title: '微工具交互留存速测', desc: '核查站内工具与行动召唤出口布局' },
  cta: { title: '首屏与页脚动线速测', desc: '检查页面有效 CTA 与无意义外链流失比例' },
  copilot: { title: 'AI 主理人协同就绪度速测', desc: '一站检测技术 SEO + GEO 引用力 + 转化闭环' }
}

export default function MicroAuditWidget({ focus = 'llms_txt', defaultPrompt = '', onUnlockPro }) {
  const [url, setUrl] = useState('https://blog.tangly1024.com')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [err, setErr] = useState('')
  const meta = FOCUS_LABELS[focus] || FOCUS_LABELS.llms_txt

  const runQuickAudit = async e => {
    e?.preventDefault?.()
    if (!url.trim()) return
    setLoading(true)
    setErr('')
    try {
      const res = await fetch('/api/seo/audit-free', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), focus })
      })
      const json = await res.json()
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `检测失败 (${res.status})`)
      }
      setResult(json)
    } catch (error) {
      setErr(error.message || '请求异常')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      data-testid='micro-audit-widget'
      className='rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-[#11141c]'>
      <div className='inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-700 dark:text-emerald-300'>
        <span className='h-1.5 w-1.5 rounded-full bg-emerald-500' />
        <span>边学边测 · LIVE LAB</span>
      </div>
      <h4 className='mt-2.5 text-sm font-bold text-zinc-900 dark:text-zinc-100'>{meta.title}</h4>
      <p className='mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400'>
        {defaultPrompt || meta.desc}
      </p>

      <form
        onSubmit={e => {
          void runQuickAudit(e)
        }}
        className='mt-3 space-y-2'>
        <input
          type='text'
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder='https://yourdomain.com'
          className='w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 outline-none focus:border-emerald-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100'
        />
        <button
          type='submit'
          disabled={loading}
          className='w-full rounded-xl bg-zinc-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600 disabled:opacity-60 dark:bg-emerald-500 dark:text-zinc-950 dark:hover:bg-emerald-400'>
          {loading ? '正在实测抓取...' : '⚡ 立即单点实测'}
        </button>
      </form>

      {err && (
        <div className='mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300'>
          {err}
        </div>
      )}

      {result && (
        <div className='mt-4 space-y-2.5 border-t border-zinc-200 pt-3 text-xs dark:border-zinc-800'>
          <div className='grid grid-cols-3 gap-1.5 text-center'>
            <div className='rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900'>
              <div className='text-[10px] text-zinc-500'>技术 SEO</div>
              <div className='font-mono text-sm font-bold text-zinc-900 dark:text-white'>
                {result.scores.technical}
              </div>
            </div>
            <div className='rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900'>
              <div className='text-[10px] text-zinc-500'>GEO 引用力</div>
              <div className='font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400'>
                {result.scores.geo}
              </div>
            </div>
            <div className='rounded-lg bg-zinc-50 p-2 dark:bg-zinc-900'>
              <div className='text-[10px] text-zinc-500'>转化动线</div>
              <div className='font-mono text-sm font-bold text-amber-600 dark:text-amber-400'>
                {result.scores.conversion}
              </div>
            </div>
          </div>

          <div className='space-y-1 text-[11px] text-zinc-600 dark:text-zinc-300'>
            <div className='flex justify-between'>
              <span>llms.txt</span>
              <span className={result.signals.llmsOk ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                {result.signals.llmsOk ? '✓ 已部署' : '✕ 缺失'}
              </span>
            </div>
            <div className='flex justify-between'>
              <span>Canonical 无参</span>
              <span className={result.signals.canonicalClean ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                {result.signals.canonicalClean ? '✓ 干净' : '✕ 异常'}
              </span>
            </div>
            <div className='flex justify-between'>
              <span>JSON-LD 实体</span>
              <span className='font-mono text-[10px]'>
                {result.signals.schemas?.length ? result.signals.schemas.slice(0, 2).join(', ') : '未检测到'}
              </span>
            </div>
          </div>

          <div className='flex gap-2 pt-1'>
            <a
              href={`/?url=${encodeURIComponent(result.targetUrl)}`}
              className='flex-1 rounded-lg border border-zinc-200 px-2 py-1.5 text-center text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'>
              完整报告
            </a>
            {onUnlockPro && (
              <button
                type='button'
                onClick={() => onUnlockPro(result.targetUrl)}
                className='flex-1 rounded-lg bg-emerald-500/15 px-2 py-1.5 text-center text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300'>
                $9.9 生成修复代码
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
