'use client'

import { useEffect, useState } from 'react'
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

  const [deployModalOpen, setDeployModalOpen] = useState(false)
  const [deploySiteType, setDeploySiteType] =
    useState('个人品牌 / 博客 / 知识库')
  const [deployNote, setDeployNote] = useState('')
  const [deployContact, setDeployContact] = useState('')
  const [deploySubmitting, setDeploySubmitting] = useState(false)
  const [deployMsg, setDeployMsg] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.location.hash === '#deploy-service') {
      const el = document.getElementById('deploy-service')
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }
    }
  }, [])

  const submitDeployBooking = async e => {
    e.preventDefault()
    if (!deployContact.trim()) return
    setDeploySubmitting(true)
    setDeployMsg('')
    try {
      const res = await fetch('/api/copilot/lead', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: '官方代部署预约客户',
          contact: deployContact.trim(),
          direction: '商业建站与IP系统',
          intentLevel: '🔥高意向',
          sourceSite: 'starter',
          sourceUrl: 'https://starter.tangly1024.com/#deploy-service',
          painPoint: `[省心代部署 ¥499起] 场景:${deploySiteType} | 需求:${deployNote || '标准部署+域名加速'}`
        })
      })
      const json = await res.json().catch(() => ({}))
      if (!res.ok || !json.ok) throw new Error(json.error || '提交失败')
      setDeployMsg(
        '✅ 预约已送达 Tangly 团队，我们将在 24 小时内通过您留下的方式联系确认范围与排期。'
      )
      setDeployNote('')
    } catch (err) {
      setDeployMsg(`⚠️ ${err.message}`)
    } finally {
      setDeploySubmitting(false)
    }
  }

  const runArchitect = async (opts = {}) => {
    const payload = {
      skill: opts.skill ?? skill,
      audience: opts.audience ?? audience,
      budget: opts.budget ?? budget,
      presetId: opts.presetId ?? presetId
    }
    if (
      !payload.presetId &&
      (!payload.skill.trim() || !payload.audience.trim())
    ) {
      setErrorMsg(
        '请先填写你的核心技能和目标受众，或直接点击上方预设胶囊体验。'
      )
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
      setPrequalMsg(
        '✅ 预审已送达 Tangly 私人工作台（🔥高意向），已为您解锁 $199 席位直付锁定通道。'
      )
    } catch (err) {
      setPrequalMsg(`⚠️ ${err.message}`)
    } finally {
      setPrequalSubmitting(false)
    }
  }

  return (
    <div className='min-h-screen bg-[#07070a] text-[#f2f0eb]'>
      <TanglyMatrixBar activeSite='starter' />

      {/* 首屏：先讲清楚买到什么 */}
      <section className='border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(255,90,31,0.12),transparent_58%)] py-10 sm:py-14'>
        <div className='mx-auto max-w-5xl px-4 text-center sm:px-6'>
          <div className='inline-flex items-center gap-2 rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#ff8a5b]'>
            <span className='h-1.5 w-1.5 rounded-full bg-[#ff5a1f]' />
            <span>Tangly Launchpad</span>
          </div>
          <h1 className='mt-4 text-2xl font-extrabold tracking-tight text-[#f2f0eb] sm:text-5xl'>
            NotionNext 商业套件
            <span className='mt-1 block bg-gradient-to-r from-[#ffb08f] to-[#ff5a1f] bg-clip-text text-transparent'>
              开箱即收款与 AI 问答
            </span>
          </h1>
          <p className='mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#9a968d] sm:text-base'>
            开源版永久免费。Pro 套件替你省掉主题打磨、AI
            问答、线索与收款的搭建时间。
          </p>
          <div className='mt-6 flex flex-wrap justify-center gap-3'>
            <a
              href='#shelf'
              className='rounded-xl bg-[#ff5a1f] px-5 py-2.5 text-sm font-bold text-[#07070a] hover:bg-[#ff703a]'
            >
              查看套件与服务
            </a>
            <a
              href='https://preview.tangly1024.com'
              target='_blank'
              rel='noreferrer'
              className='rounded-xl border border-white/20 bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-[#f2f0eb] hover:border-[#ff5a1f]/50'
            >
              在线 Live Demo
            </a>
            <a
              href='#sandbox'
              className='rounded-xl border border-white/10 px-5 py-2.5 text-sm text-[#9a968d] hover:text-[#f2f0eb]'
            >
              3 分钟创业推演 ↓
            </a>
          </div>
          <div className='mx-auto mt-8 max-w-3xl overflow-hidden rounded-2xl border border-white/10 bg-[#0e0f14]'>
            <table className='w-full table-auto text-left text-xs'>
              <thead className='text-[#9a968d]'>
                <tr>
                  <th className='px-3 py-2.5'>能力</th>
                  <th className='px-3 py-2.5'>开源免费版</th>
                  <th className='px-3 py-2.5 text-[#ff8a5b]'>Pro 套件</th>
                </tr>
              </thead>
              <tbody className='text-[#d6d3cb]'>
                <tr className='border-t border-white/10'>
                  <td className='px-3 py-2.5'>Notion 建站 / 基础主题</td>
                  <td className='px-3 py-2.5'>✓</td>
                  <td className='px-3 py-2.5'>✓</td>
                </tr>
                <tr className='border-t border-white/10'>
                  <td className='px-3 py-2.5'>精修商业主题</td>
                  <td className='px-3 py-2.5'>—</td>
                  <td className='px-3 py-2.5'>✓</td>
                </tr>
                <tr className='border-t border-white/10'>
                  <td className='px-3 py-2.5'>AI 知识库陪读 + 线索入库</td>
                  <td className='px-3 py-2.5'>—</td>
                  <td className='px-3 py-2.5'>✓</td>
                </tr>
                <tr className='border-t border-white/10'>
                  <td className='px-3 py-2.5'>内置 SEO/GEO + 收款模板</td>
                  <td className='px-3 py-2.5'>自行配置</td>
                  <td className='px-3 py-2.5 text-[#ff8a5b]'>开箱即用</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 下半屏：官方商业套件与服务 (Bento Grid) */}
      <section
        id='shelf'
        className='mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14'
      >
        <div className='mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div>
            <div className='font-mono text-xs font-bold text-[#ff8a5b]'>
              CURATED SHELF
            </div>
            <h2 className='mt-2 text-2xl font-extrabold text-[#f2f0eb] sm:text-3xl'>
              官方商业套件与省心服务
            </h2>
            <p className='mt-1.5 text-sm text-[#9a968d]'>
              标品即买即用自动发码，代部署与诊断由官方团队确定性交付。
            </p>
          </div>
          <a
            href='/orders/lookup'
            className='inline-flex shrink-0 items-center rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-[#f2f0eb] hover:border-[#ff5a1f]/50 hover:text-[#ff8a5b]'
          >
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
            className='relative flex flex-col justify-between rounded-3xl border border-[#ff5a1f]/45 bg-gradient-to-b from-[#1a100c] to-[#0e0f14] p-7 shadow-xl'
          >
            <div>
              <div className='flex items-center justify-between'>
                <span className='rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/15 px-3 py-1 font-mono text-[11px] font-bold text-[#ff8a5b]'>
                  旗舰套件
                </span>
                <span className='font-mono text-xs text-[#9a968d]'>
                  数字资产
                </span>
              </div>
              <h3 className='mt-4 text-xl font-extrabold text-[#f2f0eb]'>
                Tangly OS 商业套件
              </h3>
              <div className='mt-3 flex items-baseline gap-2'>
                <span className='font-mono text-4xl font-extrabold text-[#ff5a1f]'>
                  $59
                </span>
                <span className='text-xs text-[#9a968d]'>
                  极客版 / $149 全家桶
                </span>
                <span className='text-sm text-[#69665f] line-through'>
                  $129
                </span>
              </div>
              <p className='mt-3 text-xs leading-relaxed text-[#d6d3cb]'>
                开箱上线的官网与 AI 底座。
              </p>
              <ul className='mt-4 space-y-2 text-xs text-[#d6d3cb]'>
                <li>✓ 刊物/电影/SaaS 精修主题</li>
                <li>✓ AI 陪读 + 线索入库</li>
                <li>✓ SEO/GEO + 收款模板</li>
              </ul>
              <details className='mt-4 rounded-xl border border-white/10 bg-[#07070a]/60 px-3 py-2 text-xs text-[#9a968d]'>
                <summary className='cursor-pointer select-none font-medium text-[#d6d3cb] hover:text-[#ff8a5b]'>
                  交付明细
                </summary>
                <p className='mt-2 leading-relaxed text-[#9a968d]'>
                  含精修 NotionNext 商业主题、Tangly Copilot 插件源码、SEO/GEO
                  与 llms.txt 预设、Creem 收银集成及订单自助提取页。
                </p>
              </details>
            </div>

            <div className='mt-6 grid grid-cols-2 gap-2.5'>
              <button
                type='button'
                onClick={() => setCheckoutSku(PRODUCT_SKUS['tangly-os-pro'])}
                data-testid='buy-product-01'
                className='h-11 rounded-xl bg-[#ff5a1f] px-3 text-xs font-bold text-[#07070a] transition hover:bg-[#ff703a]'
              >
                $59 极客版
              </button>
              <button
                type='button'
                onClick={() =>
                  setCheckoutSku(PRODUCT_SKUS['tangly-os-pro-allin'])
                }
                data-testid='buy-product-01-allin'
                className='h-11 rounded-xl border border-[#ff5a1f]/50 bg-[#ff5a1f]/15 px-3 text-xs font-bold text-[#ff8a5b] transition hover:bg-[#ff5a1f]/25'
              >
                $149 全家桶
              </button>
            </div>
          </article>

          {/* Product 02: 官方省心代部署 */}
          <article
            id='deploy-service'
            data-testid='starter-shelf-card'
            className='flex flex-col justify-between rounded-3xl border border-white/[0.12] bg-[#0e0f14] p-7'
          >
            <div>
              <div className='flex items-center justify-between'>
                <span className='rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 font-mono text-[11px] font-bold text-[#f2f0eb]'>
                  省心服务
                </span>
                <span className='font-mono text-xs text-[#9a968d]'>
                  确定性交付
                </span>
              </div>
              <h3 className='mt-4 text-xl font-extrabold text-[#f2f0eb]'>
                官方省心代部署
              </h3>
              <div className='mt-3 flex items-baseline gap-2'>
                <span className='font-mono text-4xl font-extrabold text-[#f2f0eb]'>
                  ¥499
                </span>
                <span className='text-xs text-[#9a968d]'>起 · 按范围报价</span>
              </div>
              <p className='mt-3 text-xs leading-relaxed text-[#d6d3cb]'>
                不想折腾？官方团队帮你上线。
              </p>
              <ul className='mt-4 space-y-2 text-xs text-[#d6d3cb]'>
                <li>✓ Notion 配置 + 主题调优</li>
                <li>✓ 域名绑定 + CDN 加速</li>
                <li>✓ 基础 SEO + 交付自维护</li>
              </ul>
              <details className='mt-4 rounded-xl border border-white/10 bg-[#07070a]/60 px-3 py-2 text-xs text-[#9a968d]'>
                <summary className='cursor-pointer select-none font-medium text-[#d6d3cb] hover:text-[#ff8a5b]'>
                  交付明细
                </summary>
                <p className='mt-2 leading-relaxed text-[#9a968d]'>
                  一对一协助完成首次部署、自定义域名解析、HTTPS
                  与主题参数配置，验收上线后归还完整维护权限。
                </p>
              </details>
            </div>
            <button
              type='button'
              data-testid='buy-deploy-service'
              onClick={() => {
                setDeployMsg('')
                setDeployModalOpen(true)
              }}
              className='mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-[#f2f0eb] px-3 text-xs font-bold text-[#07070a] transition hover:bg-white'
            >
              预约省心代部署 →
            </button>
          </article>

          {/* Product 03: 1v1 Architecture Diagnosis ($199) */}
          <article
            id='diagnosis-1v1'
            data-testid='starter-shelf-card'
            className='flex flex-col justify-between rounded-3xl border border-amber-400/25 bg-[#0e0f14] p-7'
          >
            <div>
              <div className='flex items-center justify-between'>
                <span className='rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 font-mono text-[11px] font-bold text-amber-200'>
                  限额 3 席/月
                </span>
                <span className='font-mono text-xs text-[#9a968d]'>
                  1v1 诊断
                </span>
              </div>
              <h3 className='mt-4 text-xl font-extrabold text-[#f2f0eb]'>
                1v1 架构诊断
              </h3>
              <div className='mt-3 flex items-baseline gap-2'>
                <span className='font-mono text-4xl font-extrabold text-amber-300'>
                  $199
                </span>
                <span className='text-xs text-[#9a968d]'>
                  / 90 分钟 · 可抵定制款
                </span>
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
                  面向有明确预算的创始人与小团队，评估研发/内容 AI
                  流水线改造、商业官网矩阵搭建与私有知识库落地。
                </p>
              </details>
            </div>

            <button
              type='button'
              onClick={() => setPrequalOpen(true)}
              className='mt-6 h-11 w-full rounded-xl border border-amber-400/40 bg-amber-400/10 px-5 text-sm font-bold text-amber-200 transition hover:bg-amber-400 hover:text-[#07070a]'
            >
              发起 3 问资格预审
            </button>
          </article>
        </div>
      </section>

      {/* 首屏：3 分钟一人公司 MVP 商业闭环推演沙盒 */}
      <section
        id='sandbox'
        className='relative overflow-hidden border-b border-white/10 bg-[radial-gradient(ellipse_at_top,rgba(255,90,31,0.12),transparent_58%)] py-10 sm:py-14'
      >
        <div className='mx-auto max-w-5xl px-4 sm:px-6'>
          <div className='text-center'>
            <div className='inline-flex items-center gap-2 rounded-full border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 px-3 py-1 font-mono text-[11px] font-semibold text-[#ff8a5b]'>
              <span className='h-1.5 w-1.5 rounded-full bg-[#ff5a1f]' />
              <span>Tangly Launchpad</span>
            </div>
            <h2 className='mt-4 text-2xl font-extrabold tracking-tight text-[#f2f0eb] sm:text-4xl'>
              3 分钟推演你的
              <span className='block bg-gradient-to-r from-[#ffb08f] to-[#ff5a1f] bg-clip-text text-transparent sm:inline'>
                第一笔美金闭环
              </span>
            </h2>
            <p className='mx-auto mt-3.5 max-w-xl text-sm leading-relaxed text-[#9a968d] sm:text-base'>
              输入技能与受众，AI 帮你排雷、画收款路径与定价。
            </p>
          </div>

          <div className='mx-auto mt-7 max-w-4xl rounded-3xl border border-white/[0.12] bg-[#0e0f14] p-5 shadow-2xl sm:p-7'>
            <div className='mb-4 flex flex-wrap items-center gap-2'>
              <span className='text-xs font-semibold text-[#9a968d]'>
                快速试玩：
              </span>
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
                  }`}
                >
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
              className='grid gap-3 sm:grid-cols-12'
            >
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
                  className='h-10 rounded-xl bg-[#ff5a1f] px-6 text-sm font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'
                >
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
                className='mt-6 rounded-2xl border border-white/10 bg-[#07070a]/70 p-5'
              >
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
                      className='font-semibold text-[#ff8a5b] underline'
                    >
                      去 SEO &amp; GEO Lab 免费体检
                    </a>
                  </span>
                  <a
                    href='#shelf'
                    className='rounded-lg border border-[#ff5a1f]/35 bg-[#ff5a1f]/10 px-3 py-1.5 font-semibold text-[#ff8a5b] hover:bg-[#ff5a1f]/20'
                  >
                    查看上方商业套件 ↑
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 官方省心代部署轻预约弹窗 */}
      {deployModalOpen && (
        <div className='fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm'>
          <div className='relative w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e0f14] p-6 text-[#f2f0eb] shadow-2xl'>
            <button
              type='button'
              onClick={() => setDeployModalOpen(false)}
              className='absolute top-4 right-4 text-xs text-[#9a968d] hover:text-[#f2f0eb]'
            >
              ✕
            </button>
            <div className='font-mono text-xs font-bold text-[#ff8a5b]'>
              官方省心代部署 · ¥499 起
            </div>
            <h3 className='mt-2 text-lg font-bold text-[#f2f0eb]'>
              留下建站需求与联系方式，24 小时内确认范围与排期
            </h3>

            <form
              onSubmit={e => {
                void submitDeployBooking(e)
              }}
              className='mt-4 space-y-3 text-xs'
            >
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>
                  1. 打算搭建的站点类型
                </label>
                <select
                  value={deploySiteType}
                  onChange={e => setDeploySiteType(e.target.value)}
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-base text-[#f2f0eb] sm:text-xs'
                >
                  <option>个人品牌 / 博客 / 知识库</option>
                  <option>产品官网 / SaaS 落地页</option>
                  <option>已有 NotionNext 站点迁移调优</option>
                </select>
              </div>
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>
                  2. 需求补充（可选：域名、参考风格或当前卡点）
                </label>
                <textarea
                  rows={2}
                  value={deployNote}
                  onChange={e => setDeployNote(e.target.value)}
                  placeholder='如：已有域名与 Notion 页面，希望帮配主题和 CDN 加速...'
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-base text-[#f2f0eb] sm:text-xs'
                />
              </div>
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>
                  3. 联系方式（微信或邮箱）
                </label>
                <input
                  type='text'
                  required
                  value={deployContact}
                  onChange={e => setDeployContact(e.target.value)}
                  placeholder='填写微信号或邮箱，方便直接对接'
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-base text-[#f2f0eb] sm:text-xs'
                />
              </div>

              {deployMsg && (
                <div className='rounded-xl border border-[#ff5a1f]/30 bg-[#ff5a1f]/10 p-3 text-[#ffb08f]'>
                  {deployMsg}
                </div>
              )}

              <button
                type='submit'
                disabled={deploySubmitting}
                className='h-11 w-full rounded-xl bg-[#ff5a1f] px-4 text-xs font-bold text-[#07070a] transition hover:bg-[#ff703a] disabled:opacity-60'
              >
                {deploySubmitting
                  ? '正在提交预约...'
                  : '提交预约（不立即扣款）'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* AI 3 问资格预审弹窗 */}
      {prequalOpen && (
        <div className='fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm'>
          <div className='relative w-full max-w-lg rounded-2xl border border-white/15 bg-[#0e0f14] p-6 text-[#f2f0eb] shadow-2xl'>
            <button
              type='button'
              onClick={() => setPrequalOpen(false)}
              className='absolute top-4 right-4 text-xs text-[#9a968d] hover:text-[#f2f0eb]'
            >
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
              className='mt-4 space-y-3 text-xs'
            >
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>
                  1. 当前业务与团队阶段
                </label>
                <select
                  value={prequalStage}
                  onChange={e => setPrequalStage(e.target.value)}
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-[#f2f0eb]'
                >
                  <option>已有产品或稳定客户线索（寻求 AI 提效/扩量）</option>
                  <option>独立开发者/一人公司（搭建全球商业收款矩阵）</option>
                  <option>企业小团队（改造内部研发/内容 AI 流水线）</option>
                </select>
              </div>
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>
                  2. 后续落地预算预期
                </label>
                <select
                  value={prequalBudget}
                  onChange={e => setPrequalBudget(e.target.value)}
                  className='w-full rounded-xl border border-white/15 bg-[#07070a] px-3 py-2 text-[#f2f0eb]'
                >
                  <option>
                    $1,500+ 商业系统全套定制（$199 诊断费可全额抵扣）
                  </option>
                  <option>仅需 $199 单次深度架构诊断与方案文档</option>
                </select>
              </div>
              <div>
                <label className='mb-1 block text-[#d6d3cb]'>
                  3. 最想解决的核心卡点 &amp; 您的邮箱/微信
                </label>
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
                  className='flex-1 rounded-xl bg-amber-400 px-4 py-2.5 font-bold text-[#07070a] hover:bg-amber-300'
                >
                  {prequalSubmitting
                    ? '正在送达 CRM...'
                    : '提交预审并记录 🔥高意向卡'}
                </button>
                {prequalPassed && (
                  <button
                    type='button'
                    onClick={() => {
                      setPrequalOpen(false)
                      setCheckoutSku(PRODUCT_SKUS['architecture-diagnosis'])
                    }}
                    className='flex-1 rounded-xl bg-[#ff5a1f] px-4 py-2.5 font-bold text-[#07070a] hover:bg-[#ff703a]'
                  >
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
          <a
            href='https://blog.tangly1024.com'
            className='hover:text-[#f2f0eb]'
          >
            Tangly 实战博客
          </a>
          <span>·</span>
          <a
            href='https://docs.tangly1024.com'
            className='hover:text-[#f2f0eb]'
          >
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
