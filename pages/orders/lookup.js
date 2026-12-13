'use client'

import { useCallback, useEffect, useState } from 'react'
import TanglyMatrixBar from '@/components/TanglyMatrixBar'
import {
  CopilotDynamicIsland,
  CopilotProvider,
  CopilotWorkspace
} from '@/components/TanglyCopilot'

function OrderLookupContent() {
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
        const res = await fetch('/api/billing/lookup', {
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
    [accessToken, email, orderId]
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
    <div className='min-h-screen bg-[#090b10] text-zinc-100'>
      <TanglyMatrixBar />

      <main className='mx-auto max-w-3xl px-4 py-12 sm:px-6'>
        <div className='rounded-3xl border border-white/15 bg-[#10141d] p-6 shadow-2xl sm:p-8'>
          <div className='inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300'>
            <span>📦 ZERO-SUPPORT SELF-SERVICE · 7×24 自助售后提取台</span>
          </div>
          <h1 className='mt-4 text-2xl font-extrabold text-white sm:text-3xl'>
            已购订单、提取凭证码与报告自助找回
          </h1>
          <p className='mt-2 text-xs leading-relaxed text-zinc-400'>
            支持凭「购买邮箱 + Lemon Squeezy 订单号」或直接凭提取凭证码（如 <code className='text-emerald-300'>TGLY-OS-...</code>）秒级找回商业源码交付通道、Credits 余额与历史 SEO/GEO 报告。
          </p>

          <form
            onSubmit={e => {
              e.preventDefault()
              void runLookup()
            }}
            className='mt-6 space-y-3'>
            <div className='grid gap-3 sm:grid-cols-2'>
              <div>
                <label className='mb-1 block text-xs text-zinc-400'>购买邮箱</label>
                <input
                  type='email'
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder='you@domain.com'
                  className='w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400'
                />
              </div>
              <div>
                <label className='mb-1 block text-xs text-zinc-400'>订单号 (Order ID / Number)</label>
                <input
                  type='text'
                  value={orderId}
                  onChange={e => setOrderId(e.target.value)}
                  placeholder='例如 1048291 或 #1001'
                  className='w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-400'
                />
              </div>
            </div>

            <div>
              <label className='mb-1 block text-xs text-zinc-400'>或者直接输入提取凭证码（可选）</label>
              <input
                type='text'
                value={accessToken}
                onChange={e => setAccessToken(e.target.value)}
                placeholder='TGLY-OS-XXXXXXXXXX'
                className='w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 font-mono text-sm text-white outline-none focus:border-emerald-400'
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
              className='w-full rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60'>
              {loading ? '正在检索订单账本...' : '🔍 立即查找并解锁交付物'}
            </button>
          </form>

          {orders.length > 0 && (
            <div data-testid='lookup-results' className='mt-8 space-y-5 border-t border-white/10 pt-6'>
              {orders.map(order => (
                <div
                  key={order.orderId}
                  className='rounded-2xl border border-emerald-500/30 bg-black/40 p-5'>
                  <div className='flex flex-wrap items-center justify-between gap-2'>
                    <div>
                      <div className='font-mono text-xs text-emerald-300'>
                        订单 #{order.orderNumber || order.orderId} · {order.status.toUpperCase()}
                      </div>
                      <h2 className='mt-1 text-base font-bold text-white'>{order.productName}</h2>
                    </div>
                    <div className='rounded-xl bg-emerald-500/15 px-3 py-1.5 font-mono text-xs text-emerald-300'>
                      剩余体检 Credits：{order.creditsRemaining}
                    </div>
                  </div>

                  <div className='mt-4 rounded-xl border border-white/10 bg-zinc-900/90 p-3 font-mono text-xs'>
                    <div className='text-zinc-400'>专属提取凭证码 / License Key：</div>
                    <div className='mt-1 text-sm font-bold text-emerald-400 select-all'>
                      {order.accessToken}
                    </div>
                  </div>

                  <div className='mt-4 flex flex-wrap gap-2.5'>
                    {order.deliverables?.canDownloadProduct01 && (
                      <a
                        href={order.deliverables.downloadGuideUrl}
                        className='rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400'>
                        ⬇️ 下载 Tangly OS 套件交付说明书 &amp; 源码地址
                      </a>
                    )}
                    <a
                      href={order.deliverables?.seoAuditPageUrl || `https://seo.tangly1024.com/?token=${encodeURIComponent(order.accessToken)}`}
                      className='rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10'>
                      ⚡ 前往 SEO Lab 使用体检额度 →
                    </a>
                  </div>

                  {Array.isArray(order.reports) && order.reports.length > 0 && (
                    <div className='mt-5 space-y-3 border-t border-white/10 pt-4'>
                      <div className='text-xs font-bold text-zinc-300'>
                        已生成的深度修复报告 ({order.reports.length})：
                      </div>
                      {order.reports.map(rep => (
                        <details
                          key={rep.reportId}
                          className='rounded-xl border border-white/10 bg-zinc-950 p-3 text-xs'>
                          <summary className='cursor-pointer font-semibold text-emerald-300'>
                            {rep.targetUrl} · {rep.createdAt?.slice(0, 10)} (点击展开完整修复代码)
                          </summary>
                          <pre className='mt-3 max-h-80 overflow-auto whitespace-pre-wrap font-mono text-[11px] text-zinc-300'>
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

export async function getStaticProps() {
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
