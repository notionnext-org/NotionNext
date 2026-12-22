'use client'

import { useCallback, useEffect, useState } from 'react'
import TanglyMatrixBar from '@/components/TanglyMatrixBar'
import LemonOverlayModal from '@/components/Billing/LemonOverlay'
import {
  CopilotDynamicIsland,
  CopilotProvider,
  CopilotWorkspace
} from '@/components/TanglyCopilot'
import { PRODUCT_SKUS } from '@/lib/lemonsqueezy/catalog'
import playbookData from '@/data/seo-playbook-12.json'

function resolveBillingApiBase() {
  return String(process.env.NEXT_PUBLIC_BILLING_API_BASE || '')
    .trim()
    .replace(/\/+$/, '')
}

const SAMPLE_TARGETS = [
  { label: 'blog.tangly1024.com', url: 'https://blog.tangly1024.com' },
  { label: 'www.tangly1024.com', url: 'https://www.tangly1024.com' },
  { label: 'docs.tangly1024.com', url: 'https://docs.tangly1024.com' }
]

const MODULE_DESCRIPTIONS = {
  'Module 1': {
    tabLabel: '01 技术止血',
    badge: 'MODULE 01 · 技术止血',
    subtitle: '先堵住 7 个权重漏水点，修好规范链接与 301。'
  },
  'Module 2': {
    tabLabel: '02 AI 可见度',
    badge: 'MODULE 02 · AI 可见度',
    subtitle: '让 ChatGPT、Gemini 与 Perplexity 优先引用你。'
  },
  'Module 3': {
    tabLabel: '03 高意向转化',
    badge: 'MODULE 03 · 高意向转化',
    subtitle: '用微工具和购买意图词，把流量承接到成交。'
  }
}

const MODULE_TABS = [
  { key: 'Module 1', label: '01 技术止血' },
  { key: 'Module 2', label: '02 AI 可见度' },
  { key: 'Module 3', label: '03 高意向转化' },
  { key: 'all', label: '全部 12 讲' }
]

function ScoreMeter({ label, score, tone = 'emerald', hint }) {
  const colorMap = {
    emerald: 'from-[#ff8a5b] to-[#ff5a1f] text-[#ff8a5b]',
    sky: 'from-sky-400 to-blue-500 text-sky-400',
    amber: 'from-amber-400 to-orange-400 text-amber-300'
  }
  const cls = colorMap[tone] || colorMap.emerald
  const width = Math.max(4, Math.min(100, Number(score || 0)))
  return (
    <div className='rounded-2xl border border-white/10 bg-[#14161f] p-4'>
      <div className='flex items-baseline justify-between'>
        <span className='text-xs font-medium text-[#9a968d]'>{label}</span>
        <span className={`font-mono text-2xl font-bold ${cls.split(' ').pop()}`}>{score}</span>
      </div>
      <div className='mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/10'>
        <div
          className={`h-full rounded-full bg-gradient-to-r ${cls.split(' ').slice(0, 2).join(' ')} transition-all duration-700`}
          style={{ width: `${width}%` }}
        />
      </div>
      {hint && <div className='mt-2 text-[11px] text-[#9a968d]'>{hint}</div>}
    </div>
  )
}

function SeoGeoLabWorkspace() {
  const billingBase = resolveBillingApiBase()
  const [targetUrl, setTargetUrl] = useState('https://blog.tangly1024.com')
  const [auditing, setAuditing] = useState(false)
  const [auditError, setAuditError] = useState('')
  const [auditResult, setAuditResult] = useState(null)

  const [leadEmail, setLeadEmail] = useState('')
  const [leadLoading, setLeadLoading] = useState(false)
  const [leadMsg, setLeadMsg] = useState('')

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false)
  const [selectedSkuKey, setSelectedSkuKey] = useState('seo-audit-single')
  const openCheckout = useCallback((skuKey = 'seo-audit-single') => {
    setSelectedSkuKey(skuKey)
    setCheckoutModalOpen(true)
  }, [])
  const [showTokenInput, setShowTokenInput] = useState(false)
  const [accessToken, setAccessToken] = useState('')
  const [proStreaming, setProStreaming] = useState(false)
  const [proStatus, setProStatus] = useState('')
  const [proMarkdown, setProMarkdown] = useState('')
  const [proError, setProError] = useState('')
  const [proReportMeta, setProReportMeta] = useState(null)
  const [copiedPro, setCopiedPro] = useState(false)
  const [activeModule, setActiveModule] = useState('Module 1')

  const runFreeAudit = useCallback(async rawUrl => {
    const clean = String(rawUrl || targetUrl).trim()
    if (!clean) return
    setAuditing(true)
    setAuditError('')
    try {
      const res = await fetch('/api/seo/audit-free', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ url: clean })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) {
        throw new Error(json.error || `体检失败 (${res.status})`)
      }
      setAuditResult(json)
    } catch (err) {
      setAuditError(err.message || '请求超时或目标无法访问')
    } finally {
      setAuditing(false)
    }
  }, [targetUrl])

  useEffect(() => {
    if (typeof window === 'undefined') return
    const qs = new URLSearchParams(window.location.search)
    const qUrl = qs.get('url')
    const qTok = qs.get('token')
    if (qTok) {
      setAccessToken(qTok)
      setShowTokenInput(true)
    }
    if (qUrl) {
      setTargetUrl(qUrl)
      void runFreeAudit(qUrl)
    }
  }, [runFreeAudit])

  const submitChecklistLead = async e => {
    e.preventDefault()
    if (!leadEmail.trim()) return
    setLeadLoading(true)
    setLeadMsg('')
    try {
      const res = await fetch(`${billingBase}/api/copilot/lead`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'SEO 体检线索',
          contact: leadEmail.trim(),
          direction: '商业建站与IP系统',
          intentLevel: '🌱订阅解锁',
          sourceSite: 'seo',
          sourceUrl: typeof window !== 'undefined' ? window.location.href : 'https://seo.tangly1024.com',
          painPoint: `请求基础排查清单 | 检测目标: ${auditResult?.targetUrl || targetUrl} | 总分: ${auditResult?.scores?.overall ?? '-'}`
        })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) throw new Error(json.error || '提交失败')
      setLeadMsg('✅ 已录入 Tangly CRM 🌱订阅线索，基础自查清单与后续更新将直达您的邮箱！')
      setLeadEmail('')
    } catch (err) {
      setLeadMsg(`⚠️ ${err.message}`)
    } finally {
      setLeadLoading(false)
    }
  }

  const runProGeneration = useCallback(
    async overrideToken => {
      const tok = String(overrideToken || accessToken).trim()
      if (!tok) {
        setShowTokenInput(true)
        setProError('请先输入支付后获得的提取凭证码 (TGLY-...)')
        return
      }
      setProStreaming(true)
      setProError('')
      setProMarkdown('')
      setProStatus('⚡ 正在核验凭证并连接 Gemini 4 生成定制修复代码包...')

      try {
        const res = await fetch(`${billingBase}/api/seo/audit-pro`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            accessToken: tok,
            auditId: auditResult?.auditId || '',
            url: auditResult?.targetUrl || targetUrl
          })
        })

        if (!res.ok || !res.body) {
          const errJson = await res.json().catch(() => ({}))
          throw new Error(errJson.error || `凭证校验失败 (${res.status})`)
        }

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buf = ''
        const handleEvt = block => {
          if (!block.trim()) return
          let evt = 'message'
          let dataRaw = ''
          for (const line of block.split(/\r?\n/)) {
            if (line.startsWith('event:')) evt = line.slice(6).trim()
            else if (line.startsWith('data:')) dataRaw += line.slice(5).trim()
          }
          if (!dataRaw) return
          const data = JSON.parse(dataRaw)
          if (evt === 'status') setProStatus(data.text || '')
          else if (evt === 'delta') {
            setProStatus('')
            setProMarkdown(prev => prev + String(data.text || ''))
          } else if (evt === 'report') {
            setProReportMeta(data)
          } else if (evt === 'error') {
            setProError(data.message || '生成出错')
          }
        }
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += decoder.decode(value, { stream: true })
          const parts = buf.split(/\r?\n\r?\n/)
          buf = parts.pop() || ''
          for (const p of parts) handleEvt(p)
        }
        if (buf.trim()) handleEvt(buf)
      } catch (err) {
        setProError(err.message)
      } finally {
        setProStreaming(false)
        setProStatus('')
      }
    },
    [accessToken, auditResult?.auditId, auditResult?.targetUrl, billingBase, targetUrl]
  )

  const handleLemonSuccess = async ({ orderId, email }) => {
    setCheckoutModalOpen(false)
    setShowTokenInput(true)
    setProStatus('✅ 支付完成！正在同步 Webhook 提取凭证并启动定制生成...')
    for (let attempt = 0; attempt < 6; attempt++) {
      await new Promise(r => setTimeout(r, 1500))
      const lookup = await fetch(`${billingBase}/api/billing/lookup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, orderId })
      })
      if (lookup.ok) {
        const lj = await lookup.json()
        const tok = lj.orders?.[0]?.accessToken
        if (tok) {
          setAccessToken(tok)
          void runProGeneration(tok)
          return
        }
      }
    }
    setProError('支付已确认！Webhook 若有数秒延迟，可前往 /orders/lookup 输入购买邮箱提取凭证码并贴入下方核销。')
  }

  const downloadProMarkdown = () => {
    if (!proMarkdown) return
    const blob = new Blob([proMarkdown], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `tangly-seo-geo-fix-pack-${Date.now()}.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  const lessons = Array.isArray(playbookData?.lessons) ? playbookData.lessons : []
  const groupedLessons = ['Module 1', 'Module 2', 'Module 3'].map(modKey => ({
    key: modKey,
    ...MODULE_DESCRIPTIONS[modKey],
    items: lessons.filter(l => l.module === modKey)
  }))

  return (
    <div className='min-h-screen bg-[#07070a] text-[#f2f0eb]'>
      <TanglyMatrixBar activeSite='seo' />

      {/* 首屏：Live SEO & GEO 实时站点体检舱 */}
      <section className='relative overflow-hidden border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(255,90,31,0.12),transparent_58%)] py-10 sm:py-14'>
        <div className='mx-auto max-w-5xl px-4 sm:px-6'>
          <div className='text-center'>
            <div className='inline-flex items-center gap-2 rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#ff8a5b]'>
              <span className='h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff5a1f]' />
              <span>Tangly SEO &amp; GEO Lab</span>
            </div>

            <h1 className='mt-4 text-3xl font-extrabold tracking-tight text-[#f2f0eb] sm:text-5xl'>
              测一测你的独立站，
              <span className='block bg-gradient-to-r from-[#ffb08f] to-[#ff5a1f] bg-clip-text text-transparent sm:inline'>
                漏掉了多少搜索流量
              </span>
            </h1>
            <p className='mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#9a968d] sm:text-base'>
              输入网址，30 秒实测技术 SEO 与 AI 搜索引用力，直接出 HTML 抓包证据。
            </p>
          </div>

          {/* 诊断输入舱 */}
          <div className='mx-auto mt-7 max-w-3xl rounded-2xl border border-white/[0.12] bg-[#0e0f14] p-4 shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:p-5'>
            <form
              onSubmit={e => {
                e.preventDefault()
                void runFreeAudit(targetUrl)
              }}
              className='flex flex-col gap-3 sm:flex-row'>
              <input
                type='text'
                value={targetUrl}
                onChange={e => setTargetUrl(e.target.value)}
                placeholder='输入网站地址，如 https://blog.tangly1024.com'
                aria-label='要体检的网站 URL'
                className='h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#07070a] px-4 text-sm text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
              />
              <button
                type='submit'
                disabled={auditing}
                data-testid='seo-audit-submit'
                className='inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#ff5a1f] px-5 text-sm font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'>
                {auditing ? '探测中...' : '⚡ 30 秒免费体检'}
              </button>
            </form>

            <div className='mt-3 flex flex-wrap items-center gap-2 text-xs text-[#9a968d]'>
              <span>试测示例：</span>
              {SAMPLE_TARGETS.map(s => (
                <button
                  key={s.url}
                  type='button'
                  onClick={() => {
                    setTargetUrl(s.url)
                    void runFreeAudit(s.url)
                  }}
                  className='rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[11px] text-[#d6d3cb] transition hover:border-[#ff5a1f]/45 hover:text-[#ff8a5b]'>
                  {s.label}
                </button>
              ))}
            </div>

            {auditError && (
              <div className='mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200'>
                {auditError}
              </div>
            )}
          </div>

          {/* 实时体检结果面板 */}
          {auditResult && (
            <div
              data-testid='seo-audit-results'
              className='mx-auto mt-7 max-w-4xl space-y-5 rounded-3xl border border-white/10 bg-[#0e0f14] p-5 sm:p-7'>
              <div className='flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4'>
                <div>
                  <div className='font-mono text-[11px] text-[#9a968d]'>
                    AUDIT TARGET · 耗时 {auditResult.elapsedMs}ms · {auditResult.cache}
                  </div>
                  <div className='mt-1 text-base font-bold text-[#f2f0eb] break-all'>
                    {auditResult.targetUrl}
                  </div>
                </div>
                <div className='rounded-2xl border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-4 py-2 text-center'>
                  <div className='text-[10px] text-[#ff8a5b]'>综合健康度</div>
                  <div className='font-mono text-2xl font-extrabold text-[#ff5a1f]'>
                    {auditResult.scores.overall}
                    <span className='text-xs text-[#9a968d]'>/100</span>
                  </div>
                </div>
              </div>

              {/* 三维得分雷达条 */}
              <div className='grid gap-4 sm:grid-cols-3'>
                <ScoreMeter
                  label='技术 SEO'
                  score={auditResult.scores.technical}
                  tone='sky'
                  hint={`Canonical无参: ${auditResult.signals.canonicalClean ? '✓' : '✕'} | 异常Alt: ${auditResult.signals.imagesBadAlt}`}
                />
                <ScoreMeter
                  label='AI 引用力 (GEO)'
                  score={auditResult.scores.geo}
                  tone='emerald'
                  hint={`llms.txt: ${auditResult.signals.llmsOk ? '✓' : '✕'} | Schema: ${auditResult.signals.schemas?.length || 0}项`}
                />
                <ScoreMeter
                  label='商业转化'
                  score={auditResult.scores.conversion}
                  tone='amber'
                  hint={`CTA 锚点: ${auditResult.signals.ctaMatches} | 外链占比: ${auditResult.signals.externalRatio}%`}
                />
              </div>

              {/* 前 3 个优先修复项 */}
              <div className='space-y-3'>
                <h3 className='text-sm font-bold text-[#f2f0eb]'>
                  前 {auditResult.topIssues?.length || 0} 个优先修复项
                </h3>
                {auditResult.topIssues?.length === 0 ? (
                  <div className='rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-200'>
                    未检测到致命基础病灶！可解锁下方 $9.9 定制包进一步生成 30 个高购买意图关键词与 GEO 深化方案。
                  </div>
                ) : (
                  auditResult.topIssues.map(issue => (
                    <div
                      key={issue.id}
                      className='rounded-2xl border border-rose-500/25 bg-rose-950/15 p-4'>
                      <div className='flex flex-wrap items-center gap-2'>
                        <span className='rounded-full bg-rose-500/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-rose-300'>
                          {issue.severity} · {issue.dimension}
                        </span>
                        <span className='text-sm font-semibold text-[#f2f0eb]'>{issue.title}</span>
                      </div>
                      <p className='mt-1.5 text-xs text-[#d6d3cb]'>{issue.impact}</p>
                      <pre className='mt-2.5 overflow-x-auto rounded-lg border border-white/10 bg-[#07070a] p-2.5 font-mono text-[11px] text-amber-200'>
                        {issue.evidenceSnippet}
                      </pre>
                    </div>
                  ))
                )}
              </div>

              {/* 完整报告解锁清单 */}
              <div className='rounded-2xl border border-white/10 bg-[#14161f] p-5'>
                <div className='flex flex-wrap items-center justify-between gap-2'>
                  <h4 className='text-sm font-bold text-[#f2f0eb]'>
                    深度修复代码包与 30 个长尾词
                  </h4>
                  <span className='rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#ff8a5b]'>
                    $9.9 单次解锁 · 含代码包
                  </span>
                </div>
                <div className='mt-3.5 grid gap-3 sm:grid-cols-2'>
                  {(auditResult.lockedFindings || []).map((item, idx) => (
                    <div
                      key={idx}
                      className='flex flex-col justify-between rounded-xl border border-white/10 bg-[#0b0c11] p-3.5'>
                      <div className='flex items-start justify-between gap-2'>
                        <div className='text-xs font-semibold leading-snug text-[#f2f0eb]'>
                          {item.title}
                        </div>
                        <span className='shrink-0 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[#ff8a5b]'>
                          🔒 解锁可见
                        </span>
                      </div>
                      <p className='mt-1.5 text-[11px] leading-relaxed text-[#9a968d]'>
                        {item.preview} · 含可直接复制上线的修复模板。
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 双轨转化区：等高双栏基线对齐 */}
              <div className='grid gap-5 rounded-2xl border border-white/10 bg-[#14161f] p-5 md:grid-cols-12 md:items-stretch'>
                <form
                  onSubmit={e => {
                    void submitChecklistLead(e)
                  }}
                  className='flex flex-col justify-between md:col-span-5'>
                  <div>
                    <div className='text-xs font-semibold text-[#f2f0eb]'>
                      免费领自查清单
                    </div>
                    <div className='mt-1 text-[11px] text-[#9a968d]'>
                      留下邮箱，接收独立站 SEO/GEO 基础排查表。
                    </div>
                  </div>
                  <div className='mt-3'>
                    <div className='flex gap-2'>
                      <input
                        type='email'
                        required
                        value={leadEmail}
                        onChange={e => setLeadEmail(e.target.value)}
                        placeholder='输入邮箱'
                        className='h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#07070a] px-3 text-xs text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
                      />
                      <button
                        type='submit'
                        disabled={leadLoading}
                        className='h-10 shrink-0 rounded-xl border border-white/15 bg-white/[0.06] px-4 text-xs font-semibold text-[#f2f0eb] transition hover:border-white/30 hover:bg-white/10'>
                        {leadLoading ? '发送中' : '领取'}
                      </button>
                    </div>
                    {leadMsg && <div className='mt-2 text-[11px] text-[#ff8a5b]'>{leadMsg}</div>}
                  </div>
                </form>

                <div className='flex flex-col justify-between md:col-span-7 md:border-l md:border-white/10 md:pl-5'>
                  <div>
                    <div className='flex flex-wrap items-center justify-between gap-2'>
                      <span className='text-xs font-semibold text-[#f2f0eb]'>
                        生成针对本次抓包的修复代码包
                      </span>
                      <button
                        type='button'
                        onClick={() => setShowTokenInput(v => !v)}
                        className='text-[11px] text-[#9a968d] underline hover:text-[#f2f0eb]'>
                        {showTokenInput ? '收起核销框' : '已有凭证码？点此核销'}
                      </button>
                    </div>
                    <div className='mt-1 text-[11px] text-[#9a968d]'>
                      含定制 SEO 代码、llms.txt 与 30 个长尾词（$29 季卡与 $19/月订阅支持 seo / starter 双站通用）
                    </div>
                  </div>
                  <div className='mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap'>
                    <button
                      type='button'
                      data-testid='seo-result-buy-single'
                      onClick={() => openCheckout('seo-audit-single')}
                      className='h-10 rounded-xl bg-[#ff5a1f] px-4 text-xs font-bold text-[#07070a] shadow-lg shadow-[#ff5a1f]/20 transition hover:bg-[#ff703a]'>
                      🔓 $9.9 单次解锁
                    </button>
                    <button
                      type='button'
                      data-testid='seo-result-buy-pass'
                      onClick={() => openCheckout('seo-audit-pass')}
                      className='h-10 rounded-xl border border-[#ff5a1f]/40 bg-[#ff5a1f]/10 px-4 text-xs font-bold text-[#ffb08f] transition hover:bg-[#ff5a1f]/20'>
                      ⚡ $29 十次通行证（仅 $2.9/次）
                    </button>
                    <button
                      type='button'
                      data-testid='seo-result-buy-monthly'
                      onClick={() => openCheckout('seo-geo-monitor-monthly')}
                      className='h-10 rounded-xl border border-white/20 bg-white/[0.06] px-4 text-xs font-bold text-[#f2f0eb] transition hover:border-[#ff5a1f]/50 hover:text-[#ff8a5b]'>
                      🔄 $19/月 连续监测（30次/月）
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 首屏常驻 Creem 全球收银直连方案条（未体检前即可直接选购） */}
          <div
            id='seo-plans'
            data-testid='seo-direct-plans'
            className='mx-auto mt-7 max-w-4xl rounded-3xl border border-white/10 bg-[#0e0f14] p-5 sm:p-6'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5'>
              <div>
                <div className='font-mono text-[11px] font-bold tracking-wider text-[#ff8a5b]'>
                  CREEM 全球安全收银 · 即买即得提取凭证
                </div>
                <p className='mt-1 text-xs text-[#9a968d]'>
                  支持 $9.9 单次修复代码包、$29 十次双站通行证，以及 $19/月 连续监测与自动复检订阅。
                </p>
              </div>
              <div className='flex flex-wrap items-center gap-3 text-xs'>
                <button
                  type='button'
                  onClick={() => setShowTokenInput(v => !v)}
                  className='text-[#d6d3cb] underline hover:text-[#ff8a5b]'>
                  {showTokenInput ? '收起核销框' : '已有凭证码？立即核销'}
                </button>
                <a href='/orders/lookup' className='text-[#9a968d] hover:text-[#f2f0eb]'>
                  已购找回 →
                </a>
              </div>
            </div>

            <div className='mt-4 grid gap-3 md:grid-cols-3'>
              <div className='flex flex-col justify-between rounded-2xl border border-white/10 bg-[#14161f] p-4'>
                <div>
                  <div className='flex items-baseline justify-between'>
                    <span className='font-mono text-xs font-bold text-[#f2f0eb]'>单次深度修复包</span>
                    <span className='font-mono text-lg font-extrabold text-[#ff5a1f]'>$9.9</span>
                  </div>
                  <p className='mt-1.5 text-[11px] leading-relaxed text-[#9a968d]'>
                    1 次实时抓包深度报告，含定制 Schema、llms.txt 与 30 个长尾词表。
                  </p>
                </div>
                <button
                  type='button'
                  data-testid='seo-plan-buy-single'
                  onClick={() => openCheckout('seo-audit-single')}
                  className='mt-3.5 h-10 w-full rounded-xl bg-[#ff5a1f] px-3 text-xs font-bold text-[#07070a] transition hover:bg-[#ff703a]'>
                  🔓 $9.9 单次解锁
                </button>
              </div>

              <div className='flex flex-col justify-between rounded-2xl border border-[#ff5a1f]/35 bg-[#14161f] p-4'>
                <div>
                  <div className='flex items-baseline justify-between'>
                    <span className='font-mono text-xs font-bold text-[#ff8a5b]'>十次季度通行证</span>
                    <span className='font-mono text-lg font-extrabold text-[#f2f0eb]'>$29</span>
                  </div>
                  <p className='mt-1.5 text-[11px] leading-relaxed text-[#9a968d]'>
                    10 次 Credits（仅 $2.9/次），支持 seo. 与 starter. 双站通用。
                  </p>
                </div>
                <button
                  type='button'
                  data-testid='seo-plan-buy-pass'
                  onClick={() => openCheckout('seo-audit-pass')}
                  className='mt-3.5 h-10 w-full rounded-xl border border-[#ff5a1f]/45 bg-[#ff5a1f]/15 px-3 text-xs font-bold text-[#ffb08f] transition hover:bg-[#ff5a1f]/25'>
                  ⚡ $29 十次通行证
                </button>
              </div>

              <div className='flex flex-col justify-between rounded-2xl border border-white/15 bg-[#14161f] p-4'>
                <div>
                  <div className='flex items-baseline justify-between'>
                    <span className='font-mono text-xs font-bold text-[#f2f0eb]'>连续监测月度订阅</span>
                    <span className='font-mono text-lg font-extrabold text-[#ff8a5b]'>$19/月</span>
                  </div>
                  <p className='mt-1.5 text-[11px] leading-relaxed text-[#9a968d]'>
                    每月自动续发 30 次双站修复额度 + llms.txt 波动复检（随时退订）。
                  </p>
                </div>
                <button
                  type='button'
                  data-testid='seo-plan-buy-monthly'
                  onClick={() => openCheckout('seo-geo-monitor-monthly')}
                  className='mt-3.5 h-10 w-full rounded-xl border border-white/20 bg-white/[0.06] px-3 text-xs font-bold text-[#f2f0eb] transition hover:border-[#ff5a1f]/50 hover:text-[#ff8a5b]'>
                  🔄 $19/月 连续监测
                </button>
              </div>
            </div>
          </div>

          {/* 凭证码核销 + Pro 报告流式输出区 */}
          {(showTokenInput || proMarkdown || proStatus || proError) && (
            <div className='mx-auto mt-5 max-w-4xl space-y-3 rounded-2xl border border-[#ff5a1f]/30 bg-[#0b0c11] p-5'>
              {showTokenInput && (
                <div className='flex flex-col gap-2 sm:flex-row'>
                  <input
                    type='text'
                    value={accessToken}
                    onChange={e => setAccessToken(e.target.value)}
                    placeholder='输入支付后获得的凭证码，例如 TGLY-SEO-XXXXXXXXXX'
                    className='h-10 min-w-0 flex-1 rounded-xl border border-white/15 bg-[#07070a] px-3.5 font-mono text-xs text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
                  />
                  <button
                    type='button'
                    disabled={proStreaming}
                    onClick={() => void runProGeneration()}
                    className='h-10 rounded-xl bg-[#ff5a1f] px-4 text-xs font-bold text-[#07070a] hover:bg-[#ff703a] disabled:opacity-60'>
                    {proStreaming ? '流式生成中...' : '⚡ 核销并生成定制交付包'}
                  </button>
                </div>
              )}

              {proStatus && <div className='text-xs text-[#ff8a5b]'>{proStatus}</div>}
              {proError && <div className='text-xs text-rose-300'>{proError}</div>}

              {proMarkdown && (
                <div className='space-y-3'>
                  <div className='flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2'>
                    <span className='text-xs font-bold text-[#ff8a5b]'>
                      ✅ 定制修复交付包已就绪 {proReportMeta?.reportId ? `(${proReportMeta.reportId})` : ''}
                    </span>
                    <div className='flex gap-2'>
                      <button
                        type='button'
                        onClick={() => {
                          navigator.clipboard?.writeText(proMarkdown)
                          setCopiedPro(true)
                          setTimeout(() => setCopiedPro(false), 1800)
                        }}
                        className='rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-xs text-[#f2f0eb] hover:bg-white/10'>
                        {copiedPro ? '已复制全文 ✓' : '一键复制代码包'}
                      </button>
                      <button
                        type='button'
                        onClick={downloadProMarkdown}
                        className='rounded-lg bg-[#ff5a1f]/20 px-3 py-1 text-xs font-semibold text-[#ff8a5b] hover:bg-[#ff5a1f]/30'>
                        下载 .md 完整报告
                      </button>
                    </div>
                  </div>
                  <pre className='max-h-[520px] overflow-auto whitespace-pre-wrap rounded-xl border border-white/10 bg-[#07070a] p-4 font-mono text-xs leading-relaxed text-[#f2f0eb]'>
                    {proMarkdown}
                  </pre>
                  <div className='rounded-xl border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 p-3 text-xs text-[#ffb08f]'>
                    💡 懒得自己改底层代码？直接前往{' '}
                    <a
                      href='https://starter.tangly1024.com'
                      className='font-bold text-[#ff8a5b] underline'>
                      starter.tangly1024.com 获取 Tangly OS 商业官网套件 ($59)
                    </a>
                    ，已内置满分 SEO/GEO 与 AI 主理人。
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* 下半屏：SEO & GEO 实战 12 讲交互式目录 */}
      <section id='playbook' className='mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14'>
        <div className='mb-7 flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end'>
          <div>
            <div className='font-mono text-xs font-semibold tracking-wider text-[#ff8a5b]'>
              PLAYBOOK · 12 讲实战手册
            </div>
            <h2 className='mt-2 text-2xl font-bold text-[#f2f0eb] sm:text-3xl'>
              SEO &amp; GEO 实战 12 讲
            </h2>
            <p className='mt-1.5 text-sm text-[#9a968d]'>
              每讲附带「边学边测」挂件，读完直接验自己的站。
            </p>
          </div>
          <a
            href='https://starter.tangly1024.com'
            className='inline-flex shrink-0 items-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-[#f2f0eb] transition hover:border-[#ff5a1f]/50 hover:text-[#ff8a5b]'>
            看建站成品：Tangly Launchpad →
          </a>
        </div>

        <div
          role='tablist'
          aria-label='课程模块切换'
          className='mb-7 flex flex-wrap gap-2'>
          {MODULE_TABS.map(tab => {
            const isActive = activeModule === tab.key
            return (
              <button
                key={tab.key}
                type='button'
                role='tab'
                aria-selected={isActive}
                data-testid={`module-tab-${tab.key}`}
                onClick={() => setActiveModule(tab.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  isActive
                    ? 'border-[#ff5a1f]/50 bg-[#ff5a1f]/15 text-[#ff8a5b]'
                    : 'border-white/10 bg-white/[0.03] text-[#9a968d] hover:border-white/25 hover:text-[#f2f0eb]'
                }`}>
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className='flex flex-col gap-8'>
          {groupedLessons.map(group => {
            const isVisible = activeModule === 'all' || activeModule === group.key
            return (
              <div
                key={group.key}
                aria-hidden={!isVisible}
                className={isVisible ? 'block' : 'hidden'}>
                <div className='mb-4'>
                  <div className='font-mono text-xs font-bold text-[#ff8a5b]'>{group.badge}</div>
                  <p className='mt-1 text-sm text-[#9a968d]'>{group.subtitle}</p>
                </div>
                <div className='grid gap-4 sm:grid-cols-2'>
                  {group.items.map(lesson => (
                    <a
                      key={lesson.slug}
                      href={`/playbook/${lesson.slug}`}
                      data-testid='seo-playbook-card'
                      className='group flex items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#0e0f14] p-5 transition hover:-translate-y-0.5 hover:border-[#ff5a1f]/45'>
                      <div className='min-w-0'>
                        <div className='flex items-center gap-2.5 font-mono text-[11px]'>
                          <span className='rounded-md bg-[#ff5a1f]/15 px-2 py-0.5 font-bold text-[#ff8a5b]'>
                            {String(lesson.order).padStart(2, '0')}
                          </span>
                          <span className='text-[#9a968d]'>{lesson.readTime || '8 分钟'}</span>
                        </div>
                        <h3 className='mt-2.5 text-base font-bold leading-snug text-[#f2f0eb] group-hover:text-[#ff8a5b]'>
                          {lesson.shortTitle || lesson.title}
                        </h3>
                        <p className='mt-1.5 text-xs leading-relaxed text-[#9a968d]'>
                          {lesson.oneLiner || lesson.summary}
                        </p>
                      </div>
                      <span
                        aria-hidden='true'
                        className='mt-1 shrink-0 font-mono text-sm text-[#9a968d] transition-transform group-hover:translate-x-0.5 group-hover:text-[#ff5a1f]'>
                        →
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <footer className='border-t border-white/10 bg-[#050507] py-7 text-center text-xs text-[#9a968d]'>
        <div className='mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-4 px-4'>
          <span>© 2026 Tangly SEO &amp; GEO Lab</span>
          <span>·</span>
          <a href='https://blog.tangly1024.com' className='hover:text-[#f2f0eb]'>
            Tangly 实战博客
          </a>
          <span>·</span>
          <a href='https://docs.tangly1024.com' className='hover:text-[#f2f0eb]'>
            NotionNext 文档
          </a>
          <span>·</span>
          <a href='https://starter.tangly1024.com' className='hover:text-[#f2f0eb]'>
            Tangly Launchpad 商业工场
          </a>
          <span>·</span>
          <a href='/orders/lookup' className='hover:text-[#f2f0eb]'>
            📦 已购订单提取
          </a>
        </div>
      </footer>

      <LemonOverlayModal
        isOpen={checkoutModalOpen}
        onClose={() => setCheckoutModalOpen(false)}
        skuConfig={PRODUCT_SKUS[selectedSkuKey] || PRODUCT_SKUS['seo-audit-single']}
        sourceSite='seo'
        targetUrl={auditResult?.targetUrl || targetUrl}
        onPaymentSuccess={handleLemonSuccess}
      />

      <CopilotDynamicIsland />
      <CopilotWorkspace />
    </div>
  )
}

export default function SeoGeoLabHome(props) {
  return (
    <CopilotProvider post={props?.post || null}>
      <SeoGeoLabWorkspace />
    </CopilotProvider>
  )
}
