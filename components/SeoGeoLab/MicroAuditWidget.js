'use client'

import { useState } from 'react'

const FOCUS_LABELS = {
  canonical: {
    title: 'Canonical & 动态参数速测',
    desc: '测 ?theme= 泄漏与 Canonical 规范链接'
  },
  architecture: {
    title: '架构与索引合规速测',
    desc: '测 robots.txt 与 sitemap.xml 状态'
  },
  schema: {
    title: 'JSON-LD 与图片 Alt 速测',
    desc: '抓包检测占位 Alt 与实体 Schema'
  },
  ia: { title: '信息架构与内链权重速测', desc: '测站内内链比与外链流失率' },
  geo: { title: 'AI 大模型引用力速测', desc: '测大模型抓取信噪比与 GEO 得分' },
  llms_txt: {
    title: '/llms.txt 实时探测',
    desc: '测根目录 /llms.txt 结构与边界'
  },
  entity: {
    title: '个人 IP 实体图谱速测',
    desc: '测 Person 与 Organization 结构化绑定'
  },
  citation: { title: '高引用率结构信噪比速测', desc: '测文本密度与结构化标记' },
  keywords: {
    title: '购买意图与转化锚点速测',
    desc: '测 CTA 锚点密度与商业引导'
  },
  tools: { title: '微工具交互留存速测', desc: '测站内工具与转化出口布局' },
  cta: { title: '首屏与页脚动线速测', desc: '测有效 CTA 与外链流失占比' },
  copilot: {
    title: 'AI 主理人协同就绪度速测',
    desc: '一站测技术 SEO、GEO 与转化闭环'
  }
}

export default function MicroAuditWidget({
  focus = 'llms_txt',
  defaultPrompt = '',
  onUnlockPro
}) {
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
      className='rounded-2xl border border-white/10 bg-[#0e0f14] p-5 text-[#f2f0eb] shadow-sm'
    >
      <div className='inline-flex items-center gap-1.5 rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#ff8a5b]'>
        <span className='h-1.5 w-1.5 rounded-full bg-[#ff5a1f]' />
        <span>边学边测 · LIVE LAB</span>
      </div>
      <h4 className='mt-2.5 text-sm font-bold text-[#f2f0eb]'>{meta.title}</h4>
      <p className='mt-1 text-xs leading-relaxed text-[#9a968d]'>
        {defaultPrompt || meta.desc}
      </p>

      <form
        onSubmit={e => {
          void runQuickAudit(e)
        }}
        className='mt-3 space-y-2'
      >
        <input
          type='text'
          value={url}
          onChange={e => setUrl(e.target.value)}
          placeholder='https://yourdomain.com'
          className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-xs text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
        />
        <button
          type='submit'
          disabled={loading}
          className='w-full rounded-xl bg-[#ff5a1f] px-3 py-2 text-xs font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'
        >
          {loading ? '实测抓取中...' : '⚡ 立即单点实测'}
        </button>
      </form>

      {err && (
        <div className='mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200'>
          {err}
        </div>
      )}

      {result && (
        <div className='mt-4 space-y-2.5 border-t border-white/10 pt-3 text-xs'>
          <div className='grid grid-cols-3 gap-1.5 text-center'>
            <div className='rounded-lg border border-white/10 bg-[#14161f] p-2'>
              <div className='text-[10px] text-[#9a968d]'>技术 SEO</div>
              <div className='font-mono text-sm font-bold text-[#f2f0eb]'>
                {result.scores.technical}
              </div>
            </div>
            <div className='rounded-lg border border-white/10 bg-[#14161f] p-2'>
              <div className='text-[10px] text-[#9a968d]'>GEO 引用力</div>
              <div className='font-mono text-sm font-bold text-[#ff8a5b]'>
                {result.scores.geo}
              </div>
            </div>
            <div className='rounded-lg border border-white/10 bg-[#14161f] p-2'>
              <div className='text-[10px] text-[#9a968d]'>转化动线</div>
              <div className='font-mono text-sm font-bold text-amber-300'>
                {result.scores.conversion}
              </div>
            </div>
          </div>

          <div className='space-y-1 text-[11px] text-[#d6d3cb]'>
            <div className='flex justify-between'>
              <span>llms.txt</span>
              <span
                className={
                  result.signals.llmsOk
                    ? 'font-semibold text-emerald-400'
                    : 'font-semibold text-rose-400'
                }
              >
                {result.signals.llmsOk ? '✓ 已部署' : '✕ 缺失'}
              </span>
            </div>
            <div className='flex justify-between'>
              <span>Canonical 无参</span>
              <span
                className={
                  result.signals.canonicalClean
                    ? 'font-semibold text-emerald-400'
                    : 'font-semibold text-rose-400'
                }
              >
                {result.signals.canonicalClean ? '✓ 干净' : '✕ 异常'}
              </span>
            </div>
            <div className='flex justify-between'>
              <span>JSON-LD 实体</span>
              <span className='font-mono text-[10px]'>
                {result.signals.schemas?.length
                  ? result.signals.schemas.slice(0, 2).join(', ')
                  : '未检测到'}
              </span>
            </div>
          </div>

          <div className='flex gap-2 pt-1'>
            <a
              href={`/?url=${encodeURIComponent(result.targetUrl)}`}
              className='flex-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1.5 text-center text-[11px] font-medium text-[#f2f0eb] hover:bg-white/10'
            >
              完整报告
            </a>
            {onUnlockPro ? (
              <button
                type='button'
                onClick={() => onUnlockPro(result.targetUrl)}
                className='flex-1 rounded-lg border border-[#ff5a1f]/40 bg-[#ff5a1f]/15 px-2 py-1.5 text-center text-[11px] font-semibold text-[#ff8a5b] hover:bg-[#ff5a1f]/25'
              >
                $9.9 生成修复代码
              </button>
            ) : (
              <a
                href='https://starter.tangly1024.com/#shelf'
                className='flex-1 rounded-lg border border-[#ff5a1f]/40 bg-[#ff5a1f]/15 px-2 py-1.5 text-center text-[11px] font-semibold text-[#ff8a5b] hover:bg-[#ff5a1f]/25'
              >
                升级 Pro 套件 →
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
