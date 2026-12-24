'use client'

import { useCallback, useEffect, useState } from 'react'

function resolveBillingApiBase() {
  return String(process.env.NEXT_PUBLIC_BILLING_API_BASE || '')
    .trim()
    .replace(/\/+$/, '')
}

export function ensureLemonSqueezyJs() {
  return Promise.resolve(false)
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
  const billingBase = resolveBillingApiBase()

  useEffect(() => {
    if (!isOpen) {
      setErrorMsg('')
      setFallbackLeadMode(false)
      setLeadSubmitted(false)
    }
  }, [isOpen])

  const startCheckout = useCallback(
    async e => {
      e?.preventDefault?.()
      if (!skuConfig) return
      setLoading(true)
      setErrorMsg('')

      try {
        const res = await fetch(`${billingBase}/api/billing/create-checkout`, {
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
        if (
          res.status === 503 &&
          (json.code === 'CREEM_UNCONFIGURED' || json.code === 'LEMONSQUEEZY_UNCONFIGURED')
        ) {
          setFallbackLeadMode(true)
          setErrorMsg(json.error || '支付 Key 尚未注入，已切换为早鸟登记与人工发货通道。')
          return
        }
        if (!res.ok || !json.checkoutUrl) {
          throw new Error(json.error || `创建结账单失败 (${res.status})`)
        }

        const popup = window.open(json.checkoutUrl, '_blank', 'noopener,noreferrer')
        if (!popup) {
          window.location.href = json.checkoutUrl
        }
      } catch (err) {
        setErrorMsg(err.message || '结账初始化异常')
      } finally {
        setLoading(false)
      }
    },
    [billingBase, email, skuConfig, sourceSite, targetUrl]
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
      const res = await fetch(`${billingBase}/api/copilot/lead`, {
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
    <div className='fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm'>
      <div className='relative w-full max-w-md rounded-2xl border border-white/15 bg-[#0e0f14] p-6 text-[#f2f0eb] shadow-2xl'>
        <button
          type='button'
          onClick={onClose}
          aria-label='关闭结账弹窗'
          className='absolute top-4 right-4 rounded-lg px-2 py-1 text-xs text-[#9a968d] hover:bg-white/10 hover:text-[#f2f0eb]'>
          ✕
        </button>

        <div className='inline-flex items-center gap-1.5 rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#ff8a5b]'>
          <span>Creem 全球安全收银</span>
        </div>

        <h3 className='mt-3 text-lg font-bold text-[#f2f0eb]'>{skuConfig.name}</h3>
        <p className='mt-1.5 text-xs leading-relaxed text-[#9a968d]'>{skuConfig.deliverySummary}</p>

        <div className='mt-4 flex items-baseline gap-2 rounded-xl border border-white/10 bg-[#14161f] px-4 py-3'>
          <span className='font-mono text-2xl font-bold text-[#ff5a1f]'>${skuConfig.priceUsd}</span>
          <span className='text-xs text-[#9a968d]'>
            {skuConfig.billingType === 'recurring' ? '/ 月 · USD（可随时退订）' : 'USD'}
          </span>
          {skuConfig.compareAtUsd && (
            <span className='ml-2 text-xs text-[#69665f] line-through'>${skuConfig.compareAtUsd}</span>
          )}
        </div>

        {!fallbackLeadMode ? (
          <form
            onSubmit={e => {
              void startCheckout(e)
            }}
            className='mt-4 space-y-3'>
            <div>
              <label className='mb-1 block text-xs font-medium text-[#d6d3cb]'>
                接收交付凭证的邮箱（支付后自动绑定 /orders/lookup 提取）
              </label>
              <input
                type='email'
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder='you@domain.com'
                className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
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
              className='flex h-11 w-full items-center justify-center rounded-xl bg-[#ff5a1f] px-4 text-sm font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'>
              {loading
                ? '正在打开 Creem 安全结账页...'
                : skuConfig.billingType === 'recurring'
                  ? `🔒 立即订阅 $${skuConfig.priceUsd}/月 并原地解锁`
                  : `🔒 立即支付 $${skuConfig.priceUsd} 并原地解锁`}
            </button>
          </form>
        ) : leadSubmitted ? (
          <div className='mt-4 rounded-xl border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 p-4 text-xs leading-relaxed text-[#ffb08f]'>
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
              className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
            />
            <input
              type='text'
              value={leadNote}
              onChange={e => setLeadNote(e.target.value)}
              placeholder='可选：补充您的网站 URL 或交付要求'
              className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
            />
            <button
              type='submit'
              disabled={loading}
              className='flex h-11 w-full items-center justify-center rounded-xl bg-[#ff5a1f] px-4 text-sm font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'>
              {loading ? '提交中...' : '📩 提交锁定席位 / 接收支付通道通知'}
            </button>
          </form>
        )}

        <div className='mt-3 flex items-center justify-between text-[11px] text-[#9a968d]'>
          <span>Webhook 自动签发永久提取码</span>
          <a
            href={billingBase ? `${billingBase}/orders/lookup` : '/orders/lookup'}
            className='text-[#d6d3cb] underline hover:text-[#f2f0eb]'>
            已有订单？自助找回 →
          </a>
        </div>
      </div>
    </div>
  )
}
