'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

let lemonScriptPromise = null

export function ensureLemonSqueezyJs() {
  if (typeof window === 'undefined') return Promise.resolve(false)
  if (window.LemonSqueezy && window.createLemonSqueezy) {
    return Promise.resolve(true)
  }
  if (lemonScriptPromise) return lemonScriptPromise
  lemonScriptPromise = new Promise(resolve => {
    const script = document.createElement('script')
    script.src = 'https://assets.lemonsqueezy.com/lemon.js'
    script.async = true
    script.onload = () => {
      try {
        window.createLemonSqueezy?.()
      } catch {}
      resolve(true)
    }
    script.onerror = () => resolve(false)
    document.head.appendChild(script)
  })
  return lemonScriptPromise
}

export default function LemonOverlayModal({
  isOpen,
  onClose,
  skuConfig,
  sourceSite = 'starter',
  targetUrl = '',
  onPaymentSuccess
}) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [fallbackLeadMode, setFallbackLeadMode] = useState(false)
  const [leadSubmitted, setLeadSubmitted] = useState(false)
  const [leadNote, setLeadNote] = useState('')
  const activeEmailRef = useRef('')

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg('')
      setFallbackLeadMode(false)
      setLeadSubmitted(false)
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    ensureLemonSqueezyJs().then(ok => {
      if (ok && window.LemonSqueezy?.Setup) {
        window.LemonSqueezy.Setup({
          eventHandler: evt => {
            if (evt?.event === 'Checkout.Success') {
              const orderId = evt?.data?.order?.data?.id || evt?.data?.id || ''
              const buyerEmail = evt?.data?.order?.data?.attributes?.user_email || activeEmailRef.current
              window.LemonSqueezy?.Url?.Close?.()
              onPaymentSuccess?.({
                orderId: String(orderId),
                email: buyerEmail,
                sku: skuConfig?.sku
              })
            }
          }
        })
      }
    })
  }, [isOpen, skuConfig?.sku, onPaymentSuccess])

  const startCheckout = useCallback(
    async e => {
      e?.preventDefault?.()
      if (!skuConfig) return
      setLoading(true)
      setErrorMsg('')
      activeEmailRef.current = email.trim()

      try {
        const res = await fetch('/api/billing/create-checkout', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            sku: skuConfig.sku,
            email: email.trim(),
            sourceSite,
            targetUrl
          })
        })
        const json = await res.json().catch(() => ({}))
        if (res.status === 503 && json.code === 'LEMONSQUEEZY_UNCONFIGURED') {
          setFallbackLeadMode(true)
          setErrorMsg(json.error || '支付 Key 尚未注入，已切换为早鸟登记与人工发货通道。')
          return
        }
        if (!res.ok || !json.checkoutUrl) {
          throw new Error(json.error || `创建结账单失败 (${res.status})`)
        }

        const loaded = await ensureLemonSqueezyJs()
        if (loaded && window.LemonSqueezy?.Url?.Open) {
          window.LemonSqueezy.Url.Open(json.checkoutUrl)
        } else {
          window.open(json.checkoutUrl, '_blank', 'noopener,noreferrer')
        }
      } catch (err) {
        setErrorMsg(err.message || '结账初始化异常')
      } finally {
        setLoading(false)
      }
    },
    [email, skuConfig, sourceSite, targetUrl]
  )

  const submitEarlyBirdLead = async e => {
    e.preventDefault()
    if (!email.trim() || email.trim().length < 3) {
      setErrorMsg('请填写有效邮箱或微信号')
      return
    }
    setLoading(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: `购买意向 (${skuConfig?.shortName || skuConfig?.sku})`,
          contact: email.trim(),
          direction: skuConfig?.sku === 'architecture-diagnosis' ? 'AI工作流顾问' : '商业建站与IP系统',
          intentLevel: '🔥高意向',
          sourceSite,
          painPoint: `商品SKU: ${skuConfig?.sku} ($${skuConfig?.priceUsd}) | 目标站: ${targetUrl || '未填'} | 备注: ${leadNote || '请求购买通道'}`
        })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) {
        throw new Error(json.error || '登记失败')
      }
      setLeadSubmitted(true)
    } catch (err) {
      setErrorMsg(err.message)
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen || !skuConfig) return null

  return (
    <div className='fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm'>
      <div className='relative w-full max-w-md rounded-2xl border border-zinc-800 bg-[#11141b] p-6 text-zinc-100 shadow-2xl'>
        <button
          type='button'
          onClick={onClose}
          aria-label='关闭结账弹窗'
          className='absolute top-4 right-4 rounded-lg px-2 py-1 text-xs text-zinc-400 hover:bg-white/10 hover:text-white'>
          ✕
        </button>

        <div className='inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300'>
          <span>Lemon Squeezy 全球安全收银</span>
        </div>

        <h3 className='mt-3 text-lg font-bold text-white'>{skuConfig.name}</h3>
        <p className='mt-1.5 text-xs leading-relaxed text-zinc-400'>{skuConfig.deliverySummary}</p>

        <div className='mt-4 flex items-baseline gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3'>
          <span className='font-mono text-2xl font-bold text-emerald-400'>${skuConfig.priceUsd}</span>
          <span className='text-xs text-zinc-400'>USD</span>
          {skuConfig.compareAtUsd && (
            <span className='ml-2 text-xs text-zinc-500 line-through'>${skuConfig.compareAtUsd}</span>
          )}
        </div>

        {!fallbackLeadMode ? (
          <form
            onSubmit={e => {
              void startCheckout(e)
            }}
            className='mt-4 space-y-3'>
            <div>
              <label className='mb-1 block text-xs font-medium text-zinc-300'>
                接收交付凭证的邮箱（支付后自动绑定 /orders/lookup 提取）
              </label>
              <input
                type='email'
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder='you@domain.com'
                className='w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500'
              />
            </div>

            {errorMsg && (
              <div className='rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200'>
                {errorMsg}
              </div>
            )}

            <button
              type='submit'
              disabled={loading}
              className='flex w-full items-center justify-center rounded-xl bg-emerald-500 px-4 py-3 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60'>
              {loading ? '正在唤起 Lemon Squeezy 收银弹窗...' : `🔒 立即支付 $${skuConfig.priceUsd} 并原地解锁`}
            </button>
          </form>
        ) : leadSubmitted ? (
          <div className='mt-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs leading-relaxed text-emerald-200'>
            ✅ 已写入 Tangly Notion CRM（🔥高意向购买单）！站长将第一时间发送专属收款与交付凭证给您。
          </div>
        ) : (
          <form
            onSubmit={e => {
              void submitEarlyBirdLead(e)
            }}
            className='mt-4 space-y-3'>
            <div className='rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200'>
              {errorMsg}
            </div>
            <input
              type='text'
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder='请输入您的邮箱或微信号'
              className='w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500'
            />
            <input
              type='text'
              value={leadNote}
              onChange={e => setLeadNote(e.target.value)}
              placeholder='可选：补充您的网站 URL 或交付要求'
              className='w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-emerald-500'
            />
            <button
              type='submit'
              disabled={loading}
              className='flex w-full items-center justify-center rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60'>
              {loading ? '提交中...' : '📩 提交锁定席位 / 接收支付通道通知'}
            </button>
          </form>
        )}

        <div className='mt-3 flex items-center justify-between text-[11px] text-zinc-500'>
          <span>Webhook 自动签发永久提取码</span>
          <a href='/orders/lookup' className='text-zinc-300 underline hover:text-white'>
            已有订单？自助找回 →
          </a>
        </div>
      </div>
    </div>
  )
}
