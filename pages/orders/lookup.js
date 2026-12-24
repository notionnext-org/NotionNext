'use client'

import { useCallback, useEffect, useState } from 'react'
import TanglyMatrixBar from '@/components/TanglyMatrixBar'
import {
  CopilotDynamicIsland,
  CopilotProvider,
  CopilotWorkspace
} from '@/components/TanglyCopilot'

function resolveBillingApiBase() {
  return String(process.env.NEXT_PUBLIC_BILLING_API_BASE || '')
    .trim()
    .replace(/\/+$/, '')
}

function OrderLookupContent() {
  const billingBase = resolveBillingApiBase()
  const resolveAssetHref = raw => {
    const clean = String(raw || '').trim()
    return billingBase && clean.startsWith('/') ? `${billingBase}${clean}` : clean
  }
  const [email, setEmail] = useState('')
  const [orderId, setOrderId] = useState('')
  const [accessToken, setAccessToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [orders, setOrders] = useState([])

  const runLookup = useCallback(
    async params => {
      const payload = {
        email: (params?.email ?? email).trim(),
        orderId: (params?.orderId ?? orderId).trim(),
        accessToken: (params?.accessToken ?? accessToken).trim()
      }
      if (!payload.accessToken && !(payload.email && payload.orderId)) {
        setErrorMsg('请输入「购买邮箱 + 订单号」，或直接输入您的提取凭证码 (TGLY-...)')
        return
      }
      setLoading(true)
      setErrorMsg('')
      try {
        const res = await fetch(`${billingBase}/api/billing/lookup`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload)
        })
        const json = await res.json().catch(() => ({}))
        if (!res.ok || !json.ok) {
          throw new Error(json.error || `查询失败 (${res.status})`)
        }
        setOrders(json.orders || [])
      } catch (err) {
        setOrders([])
        setErrorMsg(err.message)
      } finally {
        setLoading(false)
      }
    },
    [accessToken, billingBase, email, orderId]
  )

  useEffect(() => {
    if (typeof window === 'undefined') return
    const qs = new URLSearchParams(window.location.search)
    const qEmail = qs.get('email') || ''
    const qOrder = qs.get('orderId') || ''
    const qToken = qs.get('token') || qs.get('accessToken') || ''
    if (qEmail) setEmail(qEmail)
    if (qOrder) setOrderId(qOrder)
    if (qToken) setAccessToken(qToken)
    if (qToken || (qEmail && qOrder)) {
      void runLookup({ email: qEmail, orderId: qOrder, accessToken: qToken })
    }
  }, [runLookup])

  return (
    <div className='min-h-screen bg-[#07070a] text-[#f2f0eb]'>
      <TanglyMatrixBar />

      <main className='mx-auto max-w-3xl px-4 py-10 sm:px-6'>
        <div className='rounded-3xl border border-white/[0.12] bg-[#0e0f14] p-6 shadow-2xl sm:p-8'>
          <div className='inline-flex items-center gap-2 rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-3 py-1 font-mono text-[11px] font-bold text-[#ff8a5b]'>
            <span>📦 ZERO-SUPPORT SELF-SERVICE · 7×24 自助售后提取台</span>
          </div>
          <h1 className='mt-4 text-2xl font-extrabold text-[#f2f0eb] sm:text-3xl'>
            已购订单、提取凭证码与报告自助找回
          </h1>
          <p className='mt-2 text-xs leading-relaxed text-[#9a968d]'>
            支持凭「购买邮箱 + Creem 订单号」或直接凭提取凭证码（如 <code className='text-[#ff8a5b]'>TGLY-OS-...</code>）秒级找回商业源码交付通道、Credits 余额与历史 SEO/GEO 报告。
          </p>

          <form
            onSubmit={e => {
              e.preventDefault()
              void runLookup()
            }}
            className='mt-6 space-y-3'>
            <div className='grid gap-3 sm:grid-cols-2'>
              <div>
                <label className='mb-1 block text-xs text-[#9a968d]'>购买邮箱</label>
                <input
                  type='email'
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder='you@domain.com'
                  className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] outline-none focus:border-[#ff5a1f]'
                />
              </div>
              <div>
                <label className='mb-1 block text-xs text-[#9a968d]'>订单号 (Order ID / Number)</label>
                <input
                  type='text'
                  value={orderId}
                  onChange={e => setOrderId(e.target.value)}
                  placeholder='例如 ord_xxx 或 1001'
                  className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] outline-none focus:border-[#ff5a1f]'
                />
              </div>
            </div>

            <div>
              <label className='mb-1 block text-xs text-[#9a968d]'>或者直接输入提取凭证码（可选）</label>
              <input
                type='text'
                value={accessToken}
                onChange={e => setAccessToken(e.target.value)}
                placeholder='TGLY-OS-XXXXXXXXXX'
                className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 font-mono text-sm text-[#f2f0eb] outline-none focus:border-[#ff5a1f]'
              />
            </div>

            {errorMsg && (
              <div className='rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200'>
                {errorMsg}
              </div>
            )}

            <button
              type='submit'
              disabled={loading}
              data-testid='lookup-submit'
              className='h-11 w-full rounded-xl bg-[#ff5a1f] px-5 text-sm font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'>
              {loading ? '正在检索订单账本...' : '🔍 立即查找并解锁交付物'}
            </button>
          </form>

          {orders.length > 0 && (
            <div data-testid='lookup-results' className='mt-8 space-y-5 border-t border-white/10 pt-6'>
              {orders.map(order => (
                <div
                  key={order.orderId}
                  className='rounded-2xl border border-[#ff5a1f]/30 bg-[#07070a]/70 p-5'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div>
                      <div className='font-mono text-xs text-[#ff8a5b]'>
                        订单 #{order.orderNumber || order.orderId} · {order.status.toUpperCase()}
                      </div>
                      <h2 className='mt-1 text-base font-bold text-[#f2f0eb]'>{order.productName}</h2>
                    </div>
                    <div className='flex flex-wrap items-center gap-2'>
                      {(order.billingType === 'recurring' || order.subscriptionStatus) && (
                        <div
                          data-testid='lookup-subscription-badge'
                          className={`rounded-xl border px-3 py-1.5 font-mono text-xs ${
                            order.subscriptionStatus === 'canceled' || order.subscriptionStatus === 'expired'
                              ? 'border-rose-500/35 bg-rose-500/10 text-rose-200'
                              : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                          }`}>
                          月度订阅 · {(order.subscriptionStatus || 'active').toUpperCase()} · 已续期{' '}
                          {Number(order.renewalsCount || 0)} 次
                        </div>
                      )}
                      <div className='rounded-xl border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-3 py-1.5 font-mono text-xs text-[#ff8a5b]'>
                        剩余体检 Credits：{order.creditsRemaining}
                      </div>
                    </div>
                  </div>

                  <div className='mt-4 rounded-xl border border-white/10 bg-[#14161f] p-3 font-mono text-xs'>
                    <div className='text-[#9a968d]'>专属提取凭证码 / License Key：</div>
                    <div className='mt-1 text-sm font-bold text-[#ff5a1f] select-all'>
                      {order.accessToken}
                    </div>
                  </div>

                  <div className='mt-4 flex flex-wrap gap-2.5'>
                    {order.deliverables?.canDownloadProduct01 && (
                      <>
                        <a
                          data-testid='lookup-download-zip'
                          href={resolveAssetHref(
                            order.deliverables.downloadZipUrl || `${order.deliverables.downloadGuideUrl}&format=zip`
                          )}
                          className='rounded-xl bg-[#ff5a1f] px-4 py-2 text-xs font-bold text-[#07070a] hover:bg-[#ff703a]'>
                          📦 一键下载源码 ZIP 安装包
                        </a>
                        <a
                          data-testid='lookup-download-guide'
                          href={resolveAssetHref(order.deliverables.downloadGuideUrl)}
                          className='rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#f2f0eb] hover:bg-white/10'>
                          📄 下载部署说明书 (.md)
                        </a>
                      </>
                    )}
                    <a
                      href={order.deliverables?.seoAuditPageUrl || `https://seo.tangly1024.com/?token=${encodeURIComponent(order.accessToken)}`}
                      className='rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#f2f0eb] hover:bg-white/10'>
                      ⚡ 前往 SEO Lab 使用体检额度 →
                    </a>
                  </div>

                  {Array.isArray(order.reports) && order.reports.length > 0 && (
                    <div className='mt-5 space-y-3 border-t border-white/10 pt-4'>
                      <div className='text-xs font-bold text-[#d6d3cb]'>
                        已生成的深度修复报告 ({order.reports.length})：
                      </div>
                      {order.reports.map(rep => (
                        <details
                          key={rep.reportId}
                          className='rounded-xl border border-white/10 bg-[#14161f] p-3 text-xs'>
                          <summary className='cursor-pointer font-semibold text-[#ff8a5b]'>
                            {rep.targetUrl} · {rep.createdAt?.slice(0, 10)} (点击展开完整修复代码)
                          </summary>
                          <pre className='mt-3 max-h-80 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-[#d6d3cb]'>
                            {rep.markdown}
                          </pre>
                        </details>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <CopilotDynamicIsland />
      <CopilotWorkspace />
    </div>
  )
}

export default function OrderLookupPage() {
  return (
    <CopilotProvider>
      <OrderLookupContent />
    </CopilotProvider>
  )
}

export function getStaticProps() {
  return {
    props: {
      siteInfo: {
        title: 'Tangly 1024 商业矩阵',
        description: '凭订单邮箱或提取凭证码自助找回已购报告、Credits 额度与商业源码套件。',
        pageCover: '/images/default.png'
      }
    }
  }
}
