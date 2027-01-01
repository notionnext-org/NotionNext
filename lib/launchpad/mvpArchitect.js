/**
 * Tangly Launchpad · 3 分钟一人公司 MVP 商业闭环推演沙盒（Web Standard APIs Only）
 * 支持：L0 KV 缓存免单 + 3 个预设胶囊秒出 + 匿名每日 3 次限流 + 流式 Gemini 4 推演
 */

import {
  COPILOT_MODELS,
  SEO_BASE_URL,
  STARTER_BASE_URL,
  corsHeaders,
  jsonResponse
} from '../copilot/constants.js'
import { getClientIdentity, getCopilotRuntimeConfig, sha256Hex } from '../copilot/env.js'
import { streamGenerateContent } from '../copilot/gemini.js'
import {
  computeUsageCostUsd,
  edgeCacheGetJson,
  edgeCachePutJson,
  getDailyMetrics,
  kvGetJson,
  kvPutJson,
  recordMetricsEvent,
  todayDateKey
} from '../copilot/storage.js'

const encoder = new TextEncoder()
const DAILY_FREE_LIMIT = 3

function sseEvent(event, data) {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
}

export const PRESET_IDEAS = [
  {
    id: 'ai-devtools-saas',
    label: '🔧 开发者效率工具',
    skill: '全栈开发 + Next.js / Chrome 插件开发，能快速做自动化脚本和 SaaS 小工具',
    audience: '海外独立开发者、AI 重度用户、中小技术团队负责人',
    budget: '每天 2 小时 / 启动预算 $50 以内',
    cachedReport: {
      antiHype: `### 🗡️ 毒舌证伪与“苦力跑步机”排雷\n\n别一上来就做“又一个全能 AI 聊天壳子”或免费攒 100 个插件点子。\n- **真伪陷阱**：开发者最容易陷入“边写代码边自我感动”，写三个月没人付 $1。\n- **破局切口**：找一个已有 Chrome 商店 1 星差评里反复骂的高频动作（例如：一键清洗导出 Notion/竞品线索为结构化 JSON/CSV），先做单点付费，$9.9 买断或按 Credits 消耗，不靠广告赚钱。`,
      mvpBlueprint: `### 📐 48 小时最小收款闭环图纸\n\n- **英雄区主标题**：别再手动复制粘贴竞品评论了——30 秒把 Chrome 插件差评变成可落地的产品需求表\n- **副标题**：无需写爬虫、无需配代理，输入插件 ID 直接生成痛点聚类与竞价关键词 CSV\n- **核心免费钩子**：首屏直接输入 1 个插件链接，免费吐出前 5 条高赞差评聚类（0 登录直接出结果）\n- **变现路径**：免费前 5 条结果 -> \`$9.9\` 解锁完整 100 条结构化报告（Lemon Squeezy 弹窗直付） -> \`$59\` 买走完整商业模板底座`,
      pricingLadder: `### 💰 三级火箭全球定价表\n\n| 阶梯 | 商品形态 | 美元 / 人民币锚点 | 核心目的 |\n| :--- | :--- | :--- | :--- |\n| **L0 免费钩子** | 单链接前 5 条差评诊断预览 + 邮件清单 | $0 / ¥0 | 验证搜索与社媒需求 |\n| **L1 标准自服务** | 单次全量导出包 / 10 次 Credits 通行证 | $9.9 ~ $29 (¥69 ~ ¥199) | 7×24 零人工美金现金流 |\n| **L2 高客单交付** | 1v1 工作流定制与行业监控台部署 | $199 ~ $1,500+ (¥1,499+) | 拉高客单与沉淀真实案例 |`,
      stackRecommendation: `### 🚀 一键装配推荐（拒绝重造轮子）\n\n- **官网与收银底座**：直接采用 **Tangly OS 商业官网套件 ($59)**，已内置 Notion 内容引擎 + Lemon Squeezy 弹窗收银 + 自助订单找回页，省去 3 周基础设施拼接。\n- **冷启动流量引擎**：推演完最怕上线没流量，立刻前往 [seo.tangly1024.com](${SEO_BASE_URL}) 跑一遍免费体检并学完《SEO & GEO 实战 12 讲》，让 ChatGPT 和 Google 把购买意图词直接送上门。`
    }
  },
  {
    id: 'expert-ip-consulting',
    label: '🧠 行业顾问 / IP',
    skill: '有 5 年+ 垂直行业实战经验（如跨境合规、B2B 增长、研发效能或交易风控）',
    audience: '有真实预算的中小企业主、想少踩坑的个人创业者',
    budget: '每天 1.5 小时 / 启动预算 $100 以内',
    cachedReport: {
      antiHype: `### 🗡️ 毒舌证伪与“苦力跑步机”排雷\n\n高客单顾问最大的坑是：**停手就停收 + 把最贵的 1v1 时间全耗在“免费问诊白嫖党”身上**。\n- **真伪陷阱**：别把微信加满不付费的人，然后每天花 2 小时免费回语音。\n- **破局切口**：必须把你的经验拆成“免费体检诊断表（筛选器） -> $59 标准化 SOP 工具包（过滤门槛） -> $199 付费资格预审诊断（可抵扣大单）”。`,
      mvpBlueprint: `### 📐 48 小时最小收款闭环图纸\n\n- **英雄区主标题**：用 3 个问题摸清你的真实卡点，48 小时拿走可落地的行业风控与增长路线图\n- **副标题**：不卖空洞网课，只交付经过实战验证的 SOP 检查表、话术库与 1v1 架构诊断\n- **核心免费钩子**：在线 60 秒自测打分器（答完直接给出得分与前 2 个红灯风险点）\n- **变现路径**：在线自测红灯 -> 留微信/邮箱领基础排查表 -> 付费 $199 预约 1v1 深度诊断席位（每月限 3 席制造真实稀缺）`,
      pricingLadder: `### 💰 三级火箭全球定价表\n\n| 阶梯 | 商品形态 | 美元 / 人民币锚点 | 核心目的 |\n| :--- | :--- | :--- | :--- |\n| **L0 免费钩子** | 3 问风险/增长自测打分 + 基础清单 | $0 / ¥0 | 建立专业权威、筛除不匹配人群 |\n| **L1 标准自服务** | 行业 SOP 模板库 & 诊断弹药包 | $29 ~ $59 (¥199 ~ ¥399) | 睡后验证付费意愿 |\n| **L2 高客单交付** | 1v1 架构诊断席位 -> 全套私有化落地 | $199 诊断 -> $1,500+ 交付 | 高利润现金流核心引擎 |`,
      stackRecommendation: `### 🚀 一键装配推荐\n\n- **高客单收银闭环**：用 **Tangly OS 商业官网套件 ($59)** 挂载自带“资格预审弹窗 + Notion CRM 自动入库”的咨询货架，只让筛选后合格的客户约到你。\n- **AI 搜索权威占位**：按照 [seo.tangly1024.com/playbook/entity-moat-for-personal-ip](${SEO_BASE_URL}/playbook/entity-moat-for-personal-ip) 配置个人实体 Schema 与 \`llms.txt\`，让大模型把你的名字直接排在赛道第一顺位。`
    }
  },
  {
    id: 'crossborder-microsite',
    label: '🌍 出海独立站',
    skill: '熟悉独立站建站、SEO 内容运营、AI 提示词与自动化脚本工作流',
    audience: '出海独立品牌卖家、英文利基站站长、内容创业小团队',
    budget: '每天 3 小时 / 启动预算 $30 以内',
    cachedReport: {
      antiHype: `### 🗡️ 毒舌证伪与“苦力跑步机”排雷\n\n2026 年千万别再靠铺 500 篇泛流量翻译腔水文赌 AdSense 分成了——AI 搜索和 Google 核心更新专杀纯水站。\n- **真伪陷阱**：没有“工具交互 + 机器可读权威信号”的内容站正在失去点击。\n- **破局切口**：改成 **“以免费微工具养内容 + 精准购买意图词 + Lemon Squeezy 数字套件”** 的双翼闭环，用 1 个在线诊断器撬动自然外链和直接美金转化。`,
      mvpBlueprint: `### 📐 48 小时最小收款闭环图纸\n\n- **英雄区主标题**：输入你的独立站域名，30 秒检测技术 SEO 漏水点与 AI 搜索引用力\n- **副标题**：免费排查前 3 个致命病灶，一键生成可上线修复代码、\`llms.txt\` 与 30 个长尾变现词\n- **核心免费钩子**：0 成本确定性爬虫毫秒级体检得分雷达 + 真实 HTML 证据片段\n- **变现路径**：免费看病灶 -> $9.9 解锁定制修复代码包 -> $59 卖同款商业官网套件模板`,
      pricingLadder: `### 💰 三级火箭全球定价表\n\n| 阶梯 | 商品形态 | 美元 / 人民币锚点 | 核心目的 |\n| :--- | :--- | :--- | :--- |\n| **L0 免费钩子** | 在线实时检测器 + 12 讲交互实战手册 | $0 / ¥0 | 拿自然外链、GEO 引用与邮件沉淀 |\n| **L1 标准自服务** | $9.9 定制修复报告 / $29 季度通行证 | $9.9 ~ $29 (¥69 ~ ¥199) | 高频低门槛美金变现 |\n| **L2 高客单交付** | Tangly OS 源码套件 / 全站架构重构 | $59 套件 / $199 诊断 | 规模化纯数字资产毛利 |`,
      stackRecommendation: `### 🚀 一键装配推荐\n\n- **直接对标样板**：你现在看到的 \`seo.tangly1024.com\` + \`starter.tangly1024.com\` 就是这套“以工具养内容、全自动收银交付”的活样板！\n- **立即动手**：点击下方 **$59 获取 Tangly OS 商业套件**，或前往 [seo.tangly1024.com](${SEO_BASE_URL}) 测试你现有的独立站域名。`
    }
  }
]

function normalizeInputs(body = {}) {
  const skill = String(body.skill || '').trim().slice(0, 400)
  const audience = String(body.audience || '').trim().slice(0, 300)
  const budget = String(body.budget || '').trim().slice(0, 200)
  const presetId = String(body.presetId || '').trim()
  return { skill, audience, budget, presetId }
}

function findMatchingPreset({ skill, audience, budget, presetId }) {
  if (presetId) {
    const byId = PRESET_IDEAS.find(p => p.id === presetId)
    if (byId) return byId
  }
  return PRESET_IDEAS.find(
    p => p.skill === skill && p.audience === audience && p.budget === budget
  ) || null
}

function streamTextChunks(emit, fullText) {
  const step = 28
  for (let i = 0; i < fullText.length; i += step) {
    emit('delta', { text: fullText.slice(i, i + step) })
  }
}

function presetToFullMarkdown(rep) {
  return [rep.antiHype, rep.mvpBlueprint, rep.pricingLadder, rep.stackRecommendation].join('\n\n')
}

function buildArchitectPrompt({ skill, audience, budget }) {
  return `你是 Tangly Launchpad 首席商业架构师，坚持“不赌纯卖时间苦力跑步机、不赌泛流量、48小时最小闭环先收第一笔美金”的一人公司实战哲学。

【创业者三项输入】
1. 核心技能或产品想法：${skill}
2. 目标受众：${audience}
3. 每日可投入小时与启动预算：${budget}

请严格按以下 4 个固定 Markdown 标题结构流式输出（简体中文、直白犀利、像真人合伙人拍桌子拆局，不讲废话）：

### 🗡️ 毒舌证伪与“苦力跑步机”排雷
指出这个方向最致命的 1~2 个伪需求坑或“停手就停收”时间陷阱，并给出一个窄而狠的差异化切口。

### 📐 48 小时最小收款闭环图纸
给出可直接贴上线的落地页英雄区文案（主标题、副标题、核心免费钩子）以及从流量 -> 免费价值 -> 付费的最小漏斗路径。

### 💰 三级火箭全球定价表
输出一张 Markdown 表格（列：\`阶梯 | 商品形态 | 建议美元定价 | 商业目的\`），设计 L0 免费引流钩子、L1 标准化自服务商品（$9.9~$59）、L2 高客单定制（$199+）。

### 🚀 一键装配推荐
根据他的资金与时间预算，明确推荐组合：
- 若需要商业官网 + Lemon Squeezy 收银 + AI 顾问底座，推荐下方 **Tangly OS 商业官网套件 ($59)**；
- 若急需自然获客与 AI 搜索引用力，直接引导前往 **Tangly SEO & GEO Lab (${SEO_BASE_URL})** 免费体检并学习 12 讲实战手册；
- 若属于高预算 B2B/定制路线，引导预约 **$199 1v1 架构诊断**。`
}

export async function handleMvpArchitectRequest(request, rawEnv) {
  const baseHeaders = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: baseHeaders })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers: baseHeaders })
  }

  let body = {}
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, { status: 400, headers: baseHeaders })
  }

  const input = normalizeInputs(body)
  const matchedPreset = findMatchingPreset(input)
  if (!matchedPreset && (!input.skill || !input.audience)) {
    return jsonResponse(
      { error: '请填写「核心技能/产品想法」与「目标受众」，或点击上方预设胶囊一键推演。' },
      { status: 400, headers: baseHeaders }
    )
  }

  const normKey = await sha256Hex(
    `${(matchedPreset ? matchedPreset.id : `${input.skill}|${input.audience}|${input.budget}`).toLowerCase().trim()}`
  )
  const cacheKey = `launchpad:mvp:${normKey}`
  const identity = await getClientIdentity(request, body)
  const dateKey = todayDateKey()
  const quotaKey = `launchpad:quota:${dateKey}:${identity.ipHash}`

  // 1. Check L0 Edge/Memory cache first (zero KV read/write cost)
  const kvCached = (await edgeCacheGetJson(cacheKey)) || (await kvGetJson(rawEnv, cacheKey))
  if (kvCached?.markdown) {
    await recordMetricsEvent(rawEnv, { chat: true, cacheHit: true, sourceSite: 'starter', tokens: 0, spendUsd: 0 })
    const hitHeaders = {
      ...baseHeaders,
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-store, no-transform',
      'X-Cache': 'HIT',
      'X-Copilot-Cache': 'HIT',
      'X-Copilot-Model': kvCached.model || 'l0-cache'
    }
    const { readable, writable } = new TransformStream()
    const writer = writable.getWriter()
    void (async () => {
      try {
        await writer.write(sseEvent('status', { step: 'cache', text: '⚡ 命中 L0 沙盒缓存，零成本秒级回放图纸...' }))
        streamTextChunks((e, d) => { void writer.write(sseEvent(e, d)) }, kvCached.markdown)
        await writer.write(sseEvent('cards', { recommendedSku: kvCached.recommendedSku || 'tangly-os-pro', seoLabUrl: SEO_BASE_URL, starterUrl: STARTER_BASE_URL }))
        await writer.write(sseEvent('done', { ok: true, cache: 'HIT', model: kvCached.model || 'l0-cache', usage: { totalTokens: 0, spendUsd: 0 } }))
      } finally {
        await writer.close().catch(() => {})
      }
    })()
    return new Response(readable, { status: 200, headers: hitHeaders })
  }

  // 2. If preset requested for the first time, warm L0 KV cache from curated expert blueprint
  if (matchedPreset) {
    const markdown = presetToFullMarkdown(matchedPreset.cachedReport)
    const cachedObj = {
      markdown,
      model: 'curated-blueprint-l0',
      recommendedSku: 'tangly-os-pro',
      createdAt: new Date().toISOString()
    }
    await edgeCachePutJson(cacheKey, cachedObj, 86400 * 30)
    await recordMetricsEvent(rawEnv, { chat: true, cacheHit: true, sourceSite: 'starter', tokens: 0, spendUsd: 0 })

    const { readable, writable } = new TransformStream()
    const writer = writable.getWriter()
    void (async () => {
      try {
        await writer.write(sseEvent('status', { step: 'blueprint', text: `⚡ 正在装配【${matchedPreset.label}】商业闭环图纸...` }))
        streamTextChunks((e, d) => { void writer.write(sseEvent(e, d)) }, markdown)
        await writer.write(sseEvent('cards', { recommendedSku: 'tangly-os-pro', seoLabUrl: SEO_BASE_URL, starterUrl: STARTER_BASE_URL }))
        await writer.write(sseEvent('done', { ok: true, cache: 'MISS', warmedL0: true, model: 'curated-blueprint-l0', usage: { totalTokens: 0, spendUsd: 0 } }))
      } finally {
        await writer.close().catch(() => {})
      }
    })()
    return new Response(readable, {
      status: 200,
      headers: {
        ...baseHeaders,
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-store, no-transform',
        'X-Cache': 'MISS',
        'X-Copilot-Cache': 'MISS',
        'X-Copilot-Model': 'curated-blueprint-l0'
      }
    })
  }

  // 3. Anonymous daily quota check (3 free custom runs / day)
  const quotaRec = (await kvGetJson(rawEnv, quotaKey)) || { count: 0 }
  if (Number(quotaRec.count || 0) >= DAILY_FREE_LIMIT) {
    const softMsg = `今日免费定制沙盒推演额度（${DAILY_FREE_LIMIT} 次）已用完 ☕\n\n你可以点击上方 3 个预设胶囊无限免费查看样板图纸，或者直接选购下方 **Tangly OS 商业官网套件 ($59)** / 留下联系方式预约 **1v1 架构诊断**。`
    const { readable, writable } = new TransformStream()
    const writer = writable.getWriter()
    void (async () => {
      try {
        await writer.write(sseEvent('status', { step: 'quota', text: '今日定制沙盒额度已达上限，已切换引导模式' }))
        streamTextChunks((e, d) => { void writer.write(sseEvent(e, d)) }, softMsg)
        await writer.write(sseEvent('cards', { quotaExceeded: true, recommendedSku: 'tangly-os-pro' }))
        await writer.write(sseEvent('done', { ok: true, budgetMode: 'quota_soft_gate', remaining: 0, usage: { totalTokens: 0, spendUsd: 0 } }))
      } finally {
        await writer.close().catch(() => {})
      }
    })()
    return new Response(readable, {
      status: 200,
      headers: {
        ...baseHeaders,
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-store, no-transform',
        'X-Cache': 'BYPASS',
        'X-Launchpad-Remaining': '0'
      }
    })
  }

  const config = getCopilotRuntimeConfig(rawEnv)
  const metrics = await getDailyMetrics(rawEnv)
  const overBudget = Number(metrics.spendUsd || 0) >= config.dailyBudgetUsd * 0.9
  const activeKey = !overBudget
    ? config.geminiPaidKey || config.geminiFallbackKey
    : config.geminiFallbackKey || ''

  if (!activeKey) {
    return jsonResponse(
      { ok: false, error: '当前站内公网预算保护已生效或缺少 API Key，请先体验预设胶囊或下方严选套件。' },
      { status: 503, headers: baseHeaders }
    )
  }

  const nextCount = Number(quotaRec.count || 0) + 1
  await kvPutJson(rawEnv, quotaKey, { count: nextCount }, 86400 * 2)
  const remaining = Math.max(0, DAILY_FREE_LIMIT - nextCount)

  const workingModel = COPILOT_MODELS.fast
  const { readable, writable } = new TransformStream()
  const writer = writable.getWriter()
  let writeQueue = Promise.resolve()
  const emit = (evt, data) => {
    writeQueue = writeQueue.then(() => writer.write(sseEvent(evt, data))).catch(() => {})
    return writeQueue
  }

  void (async () => {
    let fullMd = ''
    try {
      emit('status', { step: 'generate', text: '🗡️ 首席商业架构师正在排雷并绘制 48 小时 MVP 图纸...' })
      const out = await streamGenerateContent({
        apiKey: activeKey,
        model: workingModel,
        systemInstruction: '你是 Tangly Launchpad 首席商业架构师，直击商业本质、只讲可落地最小闭环。',
        contents: [{ role: 'user', parts: [{ text: buildArchitectPrompt(input) }] }],
        generationConfig: { thinkingConfig: { thinkingLevel: 'LOW' }, maxOutputTokens: 3072 },
        onTextDelta: d => {
          fullMd += d
          emit('delta', { text: d })
        }
      })

      const cost = computeUsageCostUsd(workingModel, out.usageMetadata)
      await recordMetricsEvent(rawEnv, {
        chat: true,
        cacheHit: false,
        model: workingModel,
        tokens: cost.totalTokens,
        spendUsd: cost.usd,
        sourceSite: 'starter',
        question: `MVP推演:${input.skill.slice(0, 40)}`
      })

      if (fullMd.trim().length >= 80) {
        await edgeCachePutJson(
          cacheKey,
          { markdown: fullMd, model: workingModel, recommendedSku: 'tangly-os-pro', createdAt: new Date().toISOString() },
          86400 * 7
        )
      }

      emit('cards', { recommendedSku: 'tangly-os-pro', seoLabUrl: SEO_BASE_URL, starterUrl: STARTER_BASE_URL })
      emit('done', { ok: true, cache: 'MISS', remaining, model: workingModel, usage: cost })
    } catch (err) {
      emit('error', { message: `推演遇到波动：${err?.message || '请稍后重试'}` })
    } finally {
      await writeQueue
      await writer.close().catch(() => {})
    }
  })()

  return new Response(readable, {
    status: 200,
    headers: {
      ...baseHeaders,
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-store, no-transform',
      'X-Cache': 'MISS',
      'X-Copilot-Cache': 'MISS',
      'X-Launchpad-Remaining': String(remaining),
      'X-Copilot-Model': workingModel
    }
  })
}
