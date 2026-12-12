'use client'

import { useRouter } from 'next/router'
import { useState } from 'react'
import { useCopilot } from './CopilotProvider'

const DIRECTION_OPTIONS = [
  'AI工作流顾问',
  '商业建站与IP系统',
  '交易风控交流',
  '其他合作'
]

function normalizeBlogPathname(rawUrl) {
  if (!rawUrl) return null
  try {
    const u = new URL(rawUrl)
    if (u.hostname === 'blog.tangly1024.com' || (typeof window !== 'undefined' && u.hostname === window.location.hostname)) {
      return u.pathname + u.search + u.hash
    }
    return null
  } catch {
    if (String(rawUrl).startsWith('/')) return rawUrl
    return null
  }
}

export function CitationCardGroup({ card }) {
  const router = useRouter()
  const citations = Array.isArray(card?.citations) ? card.citations : []
  if (!citations.length) return null

  const handleOpen = (e, url) => {
    const internalPath = normalizeBlogPathname(url)
    if (internalPath) {
      e.preventDefault()
      router.push(internalPath)
    }
  }

  return (
    <div className='mt-3 space-y-2'>
      <div className='flex items-center gap-1.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400'>
        <span className='inline-block h-1.5 w-1.5 rounded-full bg-emerald-500' />
        <span>原文知识溯源（点击直达）</span>
      </div>
      <div className='flex gap-2.5 overflow-x-auto pb-1.5 snap-x tc-thin-scroll'>
        {citations.map((item, idx) => {
          const internalPath = normalizeBlogPathname(item.url)
          return (
            <a
              key={`${item.url}-${idx}`}
              href={item.url}
              target={internalPath ? undefined : '_blank'}
              rel={internalPath ? undefined : 'noopener noreferrer'}
              onClick={e => handleOpen(e, item.url)}
              className='snap-start shrink-0 w-[236px] rounded-xl border border-neutral-200/80 dark:border-neutral-700/80 bg-white/85 dark:bg-neutral-900/85 p-3 hover:border-emerald-500/60 dark:hover:border-emerald-400/60 transition-all shadow-sm group'>
              <div className='flex items-center justify-between gap-2 mb-1.5'>
                <span className='inline-flex items-center rounded-md bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 dark:text-neutral-300 truncate max-w-[155px]'>
                  {item.category || '实战文章'}
                </span>
                <span className='text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400'>
                  [{idx + 1}]
                </span>
              </div>
              <div className='text-xs font-semibold text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-2 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors'>
                {item.title}
              </div>
              {item.summary && (
                <p className='mt-1.5 text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed line-clamp-2'>
                  {item.summary}
                </p>
              )}
            </a>
          )
        })}
      </div>
    </div>
  )
}

export function ProductBridgeCardGroup({ card }) {
  const products = Array.isArray(card?.products) ? card.products : []
  if (!products.length) return null

  return (
    <div className='mt-3 space-y-2'>
      <div className='flex items-center gap-1.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400'>
        <span>🚀</span>
        <span>{card.reason || 'Tangly 主站在线工具与产品矩阵'}</span>
      </div>
      <div className='grid grid-cols-1 gap-2'>
        {products.map(prod => (
          <a
            key={prod.id || prod.url}
            href={prod.url}
            target='_blank'
            rel='noopener noreferrer'
            className='flex items-center justify-between gap-3 rounded-xl border border-indigo-200/70 dark:border-indigo-500/30 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/70 dark:from-indigo-950/40 dark:via-neutral-900 dark:to-sky-950/30 px-3.5 py-2.5 hover:border-indigo-400 transition-all group'>
            <div className='min-w-0 flex-1'>
              <div className='flex items-center gap-2'>
                <span className='text-xs font-bold text-neutral-900 dark:text-white truncate'>
                  {prod.name}
                </span>
                <span className='shrink-0 rounded-full bg-indigo-100 dark:bg-indigo-500/20 px-2 py-0.5 text-[10px] font-medium text-indigo-700 dark:text-indigo-300'>
                  {prod.badge || '主站直通'}
                </span>
              </div>
              <p className='mt-1 text-[11px] text-neutral-600 dark:text-neutral-300 line-clamp-2'>
                {prod.description}
              </p>
            </div>
            <span className='shrink-0 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 px-2.5 py-1.5 text-[11px] font-semibold group-hover:opacity-90 transition'>
              {prod.ctaLabel || '体验 ↗'}
            </span>
          </a>
        ))}
      </div>
    </div>
  )
}

export function LeadCaptureCard({ card }) {
  const { submitLead, messages } = useCopilot()
  const [direction, setDirection] = useState(
    DIRECTION_OPTIONS.includes(card?.presetDirection)
      ? card.presetDirection
      : 'AI工作流顾问'
  )
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [painPoint, setPainPoint] = useState(card?.suggestedPainPoint || '')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [submittedResult, setSubmittedResult] = useState(null)

  const handleSubmit = async e => {
    e.preventDefault()
    setErrorMsg('')
    if (!contact.trim() || contact.trim().length < 3) {
      setErrorMsg('请留下有效的微信号或邮箱，方便 Tangly 联系你')
      return
    }
    setSubmitting(true)
    try {
      const summary = messages
        .slice(-4)
        .map(m => `${m.role === 'user' ? '访客' : 'AI'}: ${String(m.text || '').slice(0, 120)}`)
        .join(' | ')
      const res = await submitLead({
        name: name.trim() || '博客访客',
        contact: contact.trim(),
        direction,
        painPoint: painPoint.trim(),
        conversationSummary: summary,
        sourceUrl: typeof window !== 'undefined' ? window.location.href : 'https://blog.tangly1024.com'
      })
      setSubmittedResult(res)
    } catch (err) {
      setErrorMsg(err.message || '提交遇到小问题，请稍后重试')
    } finally {
      setSubmitting(false)
    }
  }

  if (submittedResult?.ok) {
    return (
      <div className='mt-3 rounded-2xl border border-emerald-300/70 dark:border-emerald-700/60 bg-emerald-50/90 dark:bg-emerald-950/40 p-3.5 text-xs text-emerald-900 dark:text-emerald-100'>
        <div className='font-semibold leading-relaxed'>
          {submittedResult.message ||
            '✅ 已送达 Tangly 私人工作台，并附上本次对话简报，Tangly 将在 24h 内与你对接'}
        </div>
        <div className='mt-1.5 text-[11px] text-emerald-700 dark:text-emerald-300'>
          🎁 已为你原地解锁至每日 {submittedResult.unlockedDailyTurns || 25} 轮深度对话额度，可继续追问。
        </div>
      </div>
    )
  }

  return (
    <form
      onSubmit={e => {
        void handleSubmit(e)
      }}
      className='mt-3 rounded-2xl border border-amber-300/60 dark:border-amber-600/40 bg-gradient-to-br from-amber-50/75 via-white to-stone-50 dark:from-neutral-900 dark:via-neutral-900 dark:to-amber-950/20 p-3.5 space-y-2.5'>
      <div className='flex items-start justify-between gap-2'>
        <div>
          <div className='text-xs font-bold text-neutral-900 dark:text-amber-100'>
            💼 预约 Tangly 对接 / 解锁高额度
          </div>
          <p className='mt-0.5 text-[11px] text-neutral-600 dark:text-neutral-300 leading-snug'>
            {card?.reason || '填写方式后自动附带本次对话简报，Tangly 将在 24h 内回复并解锁今日 25 轮额度。'}
          </p>
        </div>
      </div>

      <div className='flex flex-wrap gap-1.5'>
        {DIRECTION_OPTIONS.map(opt => {
          const active = direction === opt
          return (
            <button
              key={opt}
              type='button'
              onClick={() => setDirection(opt)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-all ${
                active
                  ? 'bg-neutral-900 text-white dark:bg-amber-400 dark:text-neutral-950 shadow-sm'
                  : 'bg-white/90 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-400'
              }`}>
              {opt}
            </button>
          )
        })}
      </div>

      <div className='grid grid-cols-1 sm:grid-cols-2 gap-2'>
        <input
          type='text'
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder='你的称呼（选填）'
          maxLength={60}
          className='w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/90 px-3 py-1.5 text-xs text-neutral-900 dark:text-white outline-none focus:border-amber-500'
        />
        <input
          type='text'
          value={contact}
          onChange={e => setContact(e.target.value)}
          placeholder='微信号或邮箱（必填）*'
          required
          maxLength={120}
          className='w-full rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/90 px-3 py-1.5 text-xs text-neutral-900 dark:text-white outline-none focus:border-amber-500'
        />
      </div>

      <textarea
        rows={2}
        value={painPoint}
        onChange={e => setPainPoint(e.target.value)}
        placeholder='当前最想解决的一句话痛点或定制需求（AI 已预填，可微调）'
        maxLength={320}
        className='w-full resize-none rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/90 px-3 py-1.5 text-xs text-neutral-900 dark:text-white outline-none focus:border-amber-500'
      />

      {errorMsg && (
        <div className='text-[11px] font-medium text-rose-600 dark:text-rose-400'>
          {errorMsg}
        </div>
      )}

      <div className='flex items-center justify-between gap-2 pt-0.5'>
        <span className='text-[10px] text-neutral-500 dark:text-neutral-400'>
          提交直达 Tangly 私有 Notion CRM
        </span>
        <button
          type='submit'
          disabled={submitting}
          className='rounded-xl bg-neutral-900 hover:bg-neutral-800 dark:bg-amber-400 dark:hover:bg-amber-300 text-white dark:text-neutral-950 px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-50'>
          {submitting ? '正在发送...' : '发送简报并解锁额度 →'}
        </button>
      </div>
    </form>
  )
}
