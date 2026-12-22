'use client'

import { useState } from 'react'
import TanglyMatrixBar from '@/components/TanglyMatrixBar'
import LemonOverlayModal from '@/components/Billing/LemonOverlay'
import {
  CopilotDynamicIsland,
  CopilotProvider,
  CopilotWorkspace
} from '@/components/TanglyCopilot'
import { PRESET_IDEAS } from '@/lib/launchpad/mvpArchitect'
import { PRODUCT_SKUS } from '@/lib/lemonsqueezy/catalog'
import BlueprintRenderer from '@/components/Launchpad/BlueprintRenderer'

function LaunchpadWorkspace() {
  const [skill, setSkill] = useState('')
  const [audience, setAudience] = useState('')
  const [budget, setBudget] = useState('每天 2h / $50')
  const [presetId, setPresetId] = useState('')

  const [streaming, setStreaming] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [outputMd, setOutputMd] = useState('')
  const [cacheHeader, setCacheHeader] = useState('')
  const [remaining, setRemaining] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')

  const [checkoutSku, setCheckoutSku] = useState(null)
  const [prequalOpen, setPrequalOpen] = useState(false)
  const [prequalStage, setPrequalStage] = useState('已有产品或稳定客户线索')
  const [prequalBudget, setPrequalBudget] = useState('$1,500+ 商业系统改造预算')
  const [prequalPain, setPrequalPain] = useState('')
  const [prequalContact, setPrequalContact] = useState('')
  const [prequalPassed, setPrequalPassed] = useState(false)
  const [prequalSubmitting, setPrequalSubmitting] = useState(false)
  const [prequalMsg, setPrequalMsg] = useState('')

  const [purchasedToast, setPurchasedToast] = useState(null)

  const runArchitect = async (opts = {}) => {
    const payload = {
      skill: opts.skill ?? skill,
      audience: opts.audience ?? audience,
      budget: opts.budget ?? budget,
      presetId: opts.presetId ?? presetId
    }
    if (!payload.presetId && (!payload.skill.trim() || !payload.audience.trim())) {
      setErrorMsg('请先填写你的核心技能和目标受众，或直接点击上方预设胶囊体验。')
      return
    }
    setStreaming(true)
    setErrorMsg('')
    setOutputMd('')
    setCacheHeader('')
    setStatusText('🚀 正在唤醒 Tangly Launchpad 商业架构师...')

    try {
      const res = await fetch('/api/launchpad/mvp-architect', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const hdrCache = res.headers.get('X-Cache') || ''
      const hdrRem = res.headers.get('X-Launchpad-Remaining')
      if (hdrCache) setCacheHeader(hdrCache)
      if (hdrRem !== null) setRemaining(Number(hdrRem))

      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || `推演失败 (${res.status})`)
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''
      const processBlock = block => {
        if (!block.trim()) return
        let evt = 'message'
        let dataRaw = ''
        for (const line of block.split(/\r?\n/)) {
          if (line.startsWith('event:')) evt = line.slice(6).trim()
          else if (line.startsWith('data:')) dataRaw += line.slice(5).trim()
        }
        if (!dataRaw) return
        const data = JSON.parse(dataRaw)
        if (evt === 'status') setStatusText(data.text || '')
        else if (evt === 'delta') {
          setStatusText('')
          setOutputMd(prev => prev + String(data.text || ''))
        } else if (evt === 'error') {
          setErrorMsg(data.message || '推演遇到波动')
        }
      }
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const blocks = buf.split(/\r?\n\r?\n/)
        buf = blocks.pop() || ''
        for (const b of blocks) processBlock(b)
      }
      if (buf.trim()) processBlock(buf)
    } catch (err) {
      setErrorMsg(err.message)
    } finally {
      setStreaming(false)
      setStatusText('')
    }
  }

  const handlePresetClick = preset => {
    setPresetId(preset.id)
    setSkill(preset.skill)
    setAudience(preset.audience)
    setBudget(preset.budget)
    void runArchitect({
      presetId: preset.id,
      skill: preset.skill,
      audience: preset.audience,
      budget: preset.budget
    })
  }

  const submitPrequalification = async e => {
    e.preventDefault()
    if (!prequalContact.trim()) return
    setPrequalSubmitting(true)
    setPrequalMsg('')
    try {
      const res = await fetch('/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: '1v1 架构诊断预审客户',
          contact: prequalContact.trim(),
          direction: 'AI工作流顾问',
          intentLevel: '🔥高意向',
          sourceSite: 'starter',
          sourceUrl: 'https://starter.tangly1024.com/#diagnosis-1v1',
          painPoint: `[1v1 预审] 阶段:${prequalStage} | 预算:${prequalBudget} | 瓶颈:${prequalPain || '未补充'}`
        })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) throw new Error(json.error || '提交失败')
      setPrequalPassed(true)
      setPrequalMsg('✅ 预审已送达 Tangly 私人工作台（🔥高意向），已为您解锁 $199 席位直付锁定通道。')
    } catch (err) {
      setPrequalMsg(`⚠️ ${err.message}`)
    } finally {
      setPrequalSubmitting(false)
    }
  }

  return (
    <div className='min-h-screen bg-[#07070a] text-[#f2f0eb]'>
      <TanglyMatrixBar activeSite='starter' />

      {/* 首屏：3 分钟一人公司 MVP 商业闭环推演沙盒 */}
      <section
        id='sandbox'
        className='relative overflow-hidden border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(255,90,31,0.12),transparent_58%)] py-10 sm:py-14'>
        <div className='mx-auto max-w-5xl px-4 sm:px-6'>
          <div className='text-center'>
            <div className='inline-flex items-center gap-2 rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#ff8a5b]'>
              <span className='h-1.5 w-1.5 rounded-full bg-[#ff5a1f]' />
              <span>Tangly Launchpad</span>
            </div>
            <h1 className='mt-4 text-3xl font-extrabold tracking-tight text-[#f2f0eb] sm:text-5xl'>
              3 分钟推演你的
              <span className='block bg-gradient-to-r from-[#ffb08f] to-[#ff5a1f] bg-clip-text text-transparent sm:inline'>
                第一笔美金闭环
              </span>
            </h1>
            <p className='mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#9a968d] sm:text-base'>
              输入技能与受众，AI 帮你排雷、画收款路径与定价。
            </p>
          </div>

          <div className='mx-auto mt-7 max-w-4xl rounded-3xl border border-white/[0.12] bg-[#0e0f14] p-5 shadow-2xl sm:p-7'>
            <div className='mb-4 flex flex-wrap items-center gap-2'>
              <span className='text-xs font-semibold text-[#9a968d]'>快速试玩：</span>
              {PRESET_IDEAS.map(p => (
                <button
                  key={p.id}
                  type='button'
                  onClick={() => handlePresetClick(p)}
                  data-testid={`preset-${p.id}`}
                  className={`rounded-full border px-3 py-1 text-xs transition ${
                    presetId === p.id
                      ? 'border-[#ff5a1f]/50 bg-[#ff5a1f]/15 text-[#ff8a5b]'
                      : 'border-white/10 bg-white/[0.04] text-[#d6d3cb] hover:border-[#ff5a1f]/45 hover:text-[#ff8a5b]'
                  }`}>
                  {p.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={e => {
                e.preventDefault()
                setPresetId('')
                void runArchitect({ presetId: '' })
              }}
              className='grid gap-3 sm:grid-cols-12'>
              <div className='sm:col-span-5'>
                <label className='mb-1 block text-[11px] font-medium text-[#9a968d]'>
                  技能或想法
                </label>
                <input
                  type='text'
                  value={skill}
                  onChange={e => {
                    setPresetId('')
                    setSkill(e.target.value)
                  }}
                  placeholder='如：全栈开发 + AI 剪辑脚本'
                  className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
                />
              </div>
              <div className='sm:col-span-4'>
                <label className='mb-1 block text-[11px] font-medium text-[#9a968d]'>
                  目标受众
                </label>
                <input
                  type='text'
                  value={audience}
                  onChange={e => {
                    setPresetId('')
                    setAudience(e.target.value)
                  }}
                  placeholder='如：独立开发者 / 出海卖家'
                  className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
                />
              </div>
              <div className='sm:col-span-3'>
                <label className='mb-1 block text-[11px] font-medium text-[#9a968d]'>
                  时间与预算
                </label>
                <input
                  type='text'
                  value={budget}
                  onChange={e => {
                    setPresetId('')
                    setBudget(e.target.value)
                  }}
                  placeholder='每天 2h / $50'
                  className='h-10 w-full rounded-xl border border-white/15 bg-[#07070a] px-3.5 text-sm text-[#f2f0eb] placeholder-[#69665f] outline-none focus:border-[#ff5a1f]'
                />
              </div>

              <div className='mt-2 flex flex-wrap items-center justify-between gap-3 sm:col-span-12'>
                <div className='text-[11px] text-[#9a968d]'>
                  免费定制 3 次/日 · 预设样板不限次
                  {remaining !== null && ` · 今日余 ${String(remaining)} 次`}
                </div>
                <button
                  type='submit'
                  disabled={streaming}
                  data-testid='mvp-sandbox-submit'
                  className='h-10 rounded-xl bg-[#ff5a1f] px-6 text-sm font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'>
                  {streaming ? '推演中...' : '⚡ 生成闭环图纸'}
                </button>
              </div>
            </form>

            {errorMsg && (
              <div className='mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200'>
                {errorMsg}
              </div>
            )}

            {(statusText || outputMd) && (
              <div
                data-testid='mvp-sandbox-output'
                className='mt-6 rounded-2xl border border-white/10 bg-[#07070a]/70 p-5'>
                <div className='mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2 text-xs'>
                  <span className='font-semibold text-[#ff8a5b]'>
                    {statusText || '📐 四步商业推演图纸'}
                  </span>
                  {cacheHeader === 'HIT' && (
                    <span className='rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-[#d6d3cb]'>
                      秒级命中
                    </span>
                  )}
                </div>
                <BlueprintRenderer markdown={outputMd} />
                <div className='mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs'>
                  <span className='text-[#9a968d]'>
                    担心没自然流量？→{' '}
                    <a
                      href='https://seo.tangly1024.com'
                      className='font-semibold text-[#ff8a5b] underline'>
                      去 SEO &amp; GEO Lab 免费体检
                    </a>
                  </span>
                  <a
                    href='#shelf'
                    className='rounded-lg border border-[#ff5a1f]/35 bg-[#ff5a1f]/10 px-3 py-1.5 font-semibold text-[#ff8a5b] hover:bg-[#ff5a1f]/20'>
                    看下方商业基建 ↓
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 下半屏：严选 6 款商业基建 (Bento Grid) */}
      <section id='shelf' className='mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14'>
        <div className='mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div>
            <div className='font-mono text-xs font-bold text-[#ff8a5b]'>
              CURATED SHELF
            </div>
            <h2 className='mt-2 text-2xl font-extrabold text-[#f2f0eb] sm:text-3xl'>
              严选 6 款商业基建
            </h2>
            <p className='mt-1.5 text-sm text-[#9a968d]'>
              即买即用，支付后自动交付凭证与源码。
            </p>
          </div>
          <a
            href='/orders/lookup'
            className='inline-flex shrink-0 items-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[#f2f0eb] hover:border-[#ff5a1f]/50 hover:text-[#ff8a5b]'>
            📦 找回已购订单 →
          </a>
        </div>

        {purchasedToast && (
          <div className='mb-6 rounded-2xl border border-[#ff5a1f]/40 bg-[#ff5a1f]/15 p-4 text-sm text-[#ffb08f]'>
            ✅ 订单 #{purchasedToast.orderId || '已受理'} 支付成功！可前往{' '}
            <a href='/orders/lookup' className='font-bold underline'>
              /orders/lookup
            </a>{' '}
            提取源码套件或报告凭证。
          </div>
        )}

        <div className='grid gap-6 lg:grid-cols-3'>
          {/* Product 01: Tangly OS Pro ($59) */}
          <article
            data-testid='starter-shelf-card'
            className='relative flex flex-col justify-between rounded-3xl border border-[#ff5a1f]/45 bg-gradient-to-b from-[#1a100c] to-[#0e0f14] p-7 shadow-xl'>
            <div>
              <div className='flex items-center justify-between'>
                <span className='rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/15 px-3 py-1 font-mono text-[11px] font-bold text-[#ff8a5b]'>
                  旗舰套件
                </span>
                <span className='font-mono text-xs text-[#9a968d]'>纯数字资产</span>
              </div>
              <h3 className='mt-4 text-xl font-extrabold text-[#f2f0eb]'>
                Tangly OS 官网套件
              </h3>
              <div className='mt-3 flex items-baseline gap-2'>
                <span className='font-mono text-4xl font-extrabold text-[#ff5a1f]'>$59</span>
                <span className='text-xs text-[#9a968d]'>极客版 / $149 全家桶</span>
                <span className='text-sm text-[#69665f] line-through'>$129</span>
              </div>
              <p className='mt-3 text-xs leading-relaxed text-[#d6d3cb]'>
                本站同款多站源码，拿来直接上线收款。
              </p>
              <ul className='mt-4 space-y-2 text-xs text-[#d6d3cb]'>
                <li>✓ 商业主题 + 三站统一顶栏</li>
                <li>✓ AI 主理人 + 预算熔断</li>
                <li>✓ 全球收银 + 附赠 10 次体检</li>
              </ul>
              <details className='mt-4 rounded-xl border border-white/10 bg-[#07070a]/60 px-3 py-2 text-xs text-[#9a968d]'>
                <summary className='cursor-pointer select-none font-medium text-[#d6d3cb] hover:text-[#ff8a5b]'>
                  交付明细
                </summary>
                <p className='mt-2 leading-relaxed text-[#9a968d]'>
                  含精修 NotionNext 商业主题、Tangly Copilot 插件源码、SEO/GEO 与 llms.txt 预设、Creem 收银集成及订单自助提取页。
                </p>
              </details>
            </div>

            <div className='mt-6 grid grid-cols-2 gap-2.5'>
              <button
                type='button'
                onClick={() => setCheckoutSku(PRODUCT_SKUS['tangly-os-pro'])}
                data-testid='buy-product-01'
                className='h-11 rounded-xl bg-[#ff5a1f] px-3 text-xs font-bold text-[#07070a] transition hover:bg-[#ff703a]'>
                $59 极客版
              </button>
              <button
                type='button'
                onClick={() => setCheckoutSku(PRODUCT_SKUS['tangly-os-pro-allin'])}
                data-testid='buy-product-01-allin'
                className='h-11 rounded-xl border border-[#ff5a1f]/50 bg-[#ff5a1f]/15 px-3 text-xs font-bold text-[#ff8a5b] transition hover:bg-[#ff5a1f]/25'>
                $149 全家桶
              </button>
            </div>
          </article>

          {/* Product 02: SEO & GEO Audit ($9.9 / $29) */}
          <article
            data-testid='starter-shelf-card'
            className='flex flex-col justify-between rounded-3xl border border-white/[0.12] bg-[#0e0f14] p-7'>
            <div>
              <div className='flex items-center justify-between'>
                <span className='rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11px] font-bold text-[#f2f0eb]'>
                  高频刚需
                </span>
                <span className='font-mono text-xs text-[#9a968d]'>双站通用</span>
              </div>
              <h3 className='mt-4 text-xl font-extrabold text-[#f2f0eb]'>
                SEO &amp; GEO 深度体检
              </h3>
              <div className='mt-3 flex items-baseline gap-2'>
                <span className='font-mono text-4xl font-extrabold text-[#f2f0eb]'>$9.9</span>
                <span className='text-xs text-[#9a968d]'>/ 次 · 季卡 $29 · 月订 $19</span>
              </div>
              <p className='mt-3 text-xs leading-relaxed text-[#d6d3cb]'>
                抓包并生成可上线修复代码。
              </p>
              <ul className='mt-4 space-y-2 text-xs text-[#d6d3cb]'>
                <li>✓ Meta / Schema / llms.txt</li>
                <li>✓ 权重收口与 301 配置代码</li>
                <li>✓ 30 个高意图选题表</li>
              </ul>
              <details className='mt-4 rounded-xl border border-white/10 bg-[#07070a]/60 px-3 py-2 text-xs text-[#9a968d]'>
                <summary className='cursor-pointer select-none font-medium text-[#d6d3cb] hover:text-[#ff8a5b]'>
                  交付明细
                </summary>
                <p className='mt-2 leading-relaxed text-[#9a968d]'>
                  实时抓取域名并输出可复制上线的代码修复件，支持一键导出 .md；季卡含 10 次额度，在 seo. 与 starter. 双站通用。
                </p>
              </details>
            </div>

            <div className='mt-6 space-y-2.5'>
              <div className='grid grid-cols-2 gap-2.5'>
                <button
                  type='button'
                  onClick={() => setCheckoutSku(PRODUCT_SKUS['seo-audit-single'])}
                  className='h-11 rounded-xl bg-[#f2f0eb] px-3 text-xs font-bold text-[#07070a] transition hover:bg-white'>
                  $9.9 单次
                </button>
                <button
                  type='button'
                  onClick={() => setCheckoutSku(PRODUCT_SKUS['seo-audit-pass'])}
                  className='h-11 rounded-xl border border-white/20 bg-white/[0.05] px-3 text-xs font-bold text-[#f2f0eb] transition hover:border-[#ff5a1f]/50 hover:text-[#ff8a5b]'>
                  $29 季卡
                </button>
              </div>
              <button
                type='button'
                onClick={() => setCheckoutSku(PRODUCT_SKUS['seo-geo-monitor-monthly'])}
                data-testid='buy-seo-monthly'
                className='h-10 w-full rounded-xl border border-[#ff5a1f]/35 bg-[#ff5a1f]/10 px-3 text-xs font-semibold text-[#ff8a5b] transition hover:bg-[#ff5a1f]/20'>
                $19/月 连续监测订阅
              </button>
            </div>
          </article>

          {/* Product 03: 1v1 Architecture Diagnosis ($199) */}
          <article
            id='diagnosis-1v1'
            data-testid='starter-shelf-card'
            className='flex flex-col justify-between rounded-3xl border border-amber-400/25 bg-[#0e0f14] p-7'>
            <div>
              <div className='flex items-center justify-between'>
                <span className='rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 font-mono text-[11px] font-bold text-amber-200'>
                  限额 3 席/月
                </span>
                <span className='font-mono text-xs text-[#9a968d]'>1v1 诊断</span>
              </div>
              <h3 className='mt-4 text-xl font-extrabold text-[#f2f0eb]'>
                1v1 架构诊断
              </h3>
              <div className='mt-3 flex items-baseline gap-2'>
                <span className='font-mono text-4xl font-extrabold text-amber-300'>$199</span>
                <span className='text-xs text-[#9a968d]'>/ 90 分钟 · 可抵定制款</span>
              </div>
              <p className='mt-3 text-xs leading-relaxed text-[#d6d3cb]'>
                面向有预算的创始人，先预审再付费。
              </p>
              <ul className='mt-4 space-y-2 text-xs text-[#d6d3cb]'>
                <li>✓ 3 问预审，不合适当场劝退</li>
                <li>✓ 90 分钟拆解 + 落地路线图</li>
                <li>✓ 费用全额抵扣 $1,500+ 代建</li>
              </ul>
              <details className='mt-4 rounded-xl border border-white/10 bg-[#07070a]/60 px-3 py-2 text-xs text-[#9a968d]'>
                <summary className='cursor-pointer select-none font-medium text-[#d6d3cb] hover:text-amber-300'>
                  交付明细
                </summary>
                <p className='mt-2 leading-relaxed text-[#9a968d]'>
                  面向有明确预算的创始人与小团队，评估研发/内容 AI 流水线改造、商业官网矩阵搭建与私有知识库落地。
                </p>
              </details>
            </div>

            <button
              type='button'
              onClick={() => setPrequalOpen(true)}
              className='mt-6 h-11 w-full rounded-xl border border-amber-400/40 bg-amber-400/10 px-5 text-sm font-bold text-amber-200 transition hover:bg-amber-400 hover:text-[#07070a]'>
              发起 3 问资格预审
            </button>
          </article>
        </div>
      </section>

      {/* AI 3 问资格预审弹窗 */}
      {prequalOpen && (
        <div className='fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm'>
          <div className='relative w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e0f14] p-6 text-[#f2f0eb] shadow-2xl'>
            <button
              type='button'
              onClick={() => setPrequalOpen(false)}
              className='absolute top-4 right-4 text-xs text-[#9a968d] hover:text-[#f2f0eb]'>
              ✕
            </button>
            <div className='font-mono text-xs font-bold text-amber-300'>
              1v1 架构诊断 · 3 问资格预审（每月限 3 席）
            </div>
            <h3 className='mt-2 text-lg font-bold text-[#f2f0eb]'>
              先摸清您的业务阶段与预算，再决定是否付款预约
            </h3>

            <form
              onSubmit={e => {
                void submitPrequalification(e)
              }}
              className='mt-4 space-y-3 text-xs'>
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>1. 当前业务与团队阶段</label>
                <select
                  value={prequalStage}
                  onChange={e => setPrequalStage(e.target.value)}
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-[#f2f0eb]'>
                  <option>已有产品或稳定客户线索（寻求 AI 提效/扩量）</option>
                  <option>独立开发者/一人公司（搭建全球商业收款矩阵）</option>
                  <option>企业小团队（改造内部研发/内容 AI 流水线）</option>
                </select>
              </div>
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>2. 后续落地预算预期</label>
                <select
                  value={prequalBudget}
                  onChange={e => setPrequalBudget(e.target.value)}
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-[#f2f0eb]'>
                  <option>$1,500+ 商业系统全套定制（$199 诊断费可全额抵扣）</option>
                  <option>仅需 $199 单次深度架构诊断与方案文档</option>
                </select>
              </div>
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>3. 最想解决的核心卡点 &amp; 您的邮箱/微信</label>
                <textarea
                  rows={2}
                  value={prequalPain}
                  onChange={e => setPrequalPain(e.target.value)}
                  placeholder='简述业务现状、网址或最痛的手工瓶颈...'
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-[#f2f0eb]'
                />
                <input
                  type='text'
                  required
                  value={prequalContact}
                  onChange={e => setPrequalContact(e.target.value)}
                  placeholder='联系方式（邮箱或微信号）'
                  className='mt-2 w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-[#f2f0eb]'
                />
              </div>

              {prequalMsg && (
                <div className='rounded-xl border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 p-3 text-[#ffb08f]'>
                  {prequalMsg}
                </div>
              )}

              <div className='flex flex-wrap gap-2 pt-2'>
                <button
                  type='submit'
                  disabled={prequalSubmitting}
                  className='flex-1 rounded-xl bg-amber-400 px-4 py-2.5 font-bold text-[#07070a] hover:bg-amber-300'>
                  {prequalSubmitting ? '正在送达 CRM...' : '提交预审并记录 🔥高意向卡'}
                </button>
                {prequalPassed && (
                  <button
                    type='button'
                    onClick={() => {
                      setPrequalOpen(false)
                      setCheckoutSku(PRODUCT_SKUS['architecture-diagnosis'])
                    }}
                    className='flex-1 rounded-xl bg-[#ff5a1f] px-4 py-2.5 font-bold text-[#07070a] hover:bg-[#ff703a]'>
                    立即支付 $199 锁定席位 →
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className='border-t border-white/10 bg-[#050507] py-7 text-center text-xs text-[#9a968d]'>
        <div className='mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-4 px-4'>
          <span>© 2026 Tangly Launchpad · 一人公司商业工场</span>
          <span>·</span>
          <a href='https://seo.tangly1024.com' className='hover:text-[#f2f0eb]'>
            SEO &amp; GEO 体检台
          </a>
          <span>·</span>
          <a href='https://blog.tangly1024.com' className='hover:text-[#f2f0eb]'>
            Tangly 实战博客
          </a>
          <span>·</span>
          <a href='https://docs.tangly1024.com' className='hover:text-[#f2f0eb]'>
            NotionNext 文档
          </a>
          <span>·</span>
          <a href='/orders/lookup' className='hover:text-[#f2f0eb]'>
            📦 已购订单提取
          </a>
        </div>
      </footer>

      <LemonOverlayModal
        isOpen={Boolean(checkoutSku)}
        onClose={() => setCheckoutSku(null)}
        skuConfig={checkoutSku}
        sourceSite='starter'
        onPaymentSuccess={info => {
          setCheckoutSku(null)
          setPurchasedToast(info)
        }}
      />

      <CopilotDynamicIsland />
      <CopilotWorkspace />
    </div>
  )
}

export default function LaunchpadHome(props) {
  return (
    <CopilotProvider post={props?.post || null}>
      <LaunchpadWorkspace />
    </CopilotProvider>
  )
}
