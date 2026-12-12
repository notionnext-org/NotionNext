/**
 * Tangly Copilot 核心常量、模型定价、产品目录与 HTTP 响应工具（兼容 CF Workers 与 Node）
 */

export const COPILOT_MODELS = {
  fast: 'gemini-4-hydrogen',
  pro: 'gemini-4-neon',
  embedding: 'gemini-embedding-001'
}

export const EMBEDDING_DIMS = 768

// 每百万 Token 美元定价（输出已涵盖思考 token，cached 为上下文缓存命中单价）
export const MODEL_PRICING_USD_PER_1M = {
  'gemini-4-hydrogen': { input: 1.5, output: 7.5, cached: 0.075 },
  'gemini-4-neon': { input: 3.0, output: 15.0, cached: 0.15 }
}

export const BLOG_BASE_URL = 'https://blog.tangly1024.com'
export const MAIN_SITE_URL = 'https://www.tangly1024.com'

export const DEFAULT_SERVICES_OFFER = [
  {
    id: 'ai-workflow',
    title: 'AI 一人公司与自动化工作流 1v1 架构诊断',
    tag: '高客单定制咨询',
    description:
      '拆解只读规划 + 本地执行的多 Agent 研发/内容工作流，针对真实团队与业务瓶颈给落地方案。',
    ctaLabel: '预约 1v1 架构诊断'
  },
  {
    id: 'ip-notionnext',
    title: '个人 IP 内容系统 & NotionNext 商业官网定制',
    tag: '建站与增长交付',
    description:
      '涵盖个人品牌内容体系、主站与博客双站导流闭环、主题深度改造及 Copilot AI 顾问交付。',
    ctaLabel: '咨询官网与系统定制'
  },
  {
    id: 'main-site-tools',
    title: 'Tangly 主站在线工具矩阵体验',
    tag: '免费引流入口',
    description:
      '直接体验 Tangly Starter、Tangly Risk Lab、Tangly SEO 等已上线实战产品与免费评测工具。',
    url: MAIN_SITE_URL,
    ctaLabel: '前往主站免费体验'
  }
]

export const PRODUCT_CATALOG = [
  {
    id: 'main-site',
    name: 'Tangly 主站 · 产品与合作矩阵',
    badge: '主站中枢',
    url: 'https://www.tangly1024.com',
    description:
      '汇聚 AI 一人公司实战工具、个人 IP 商业解决方案、NotionNext 生态与合作联系通道。',
    ctaLabel: '访问 www.tangly1024.com'
  },
  {
    id: 'tangly-starter',
    name: 'Tangly Starter',
    badge: '开源 / 建站脚手架',
    url: 'https://starter.tangly1024.com',
    description:
      '面向独立开发者与 AI 一人公司的全栈起步模板与高转化商业官网底座。',
    ctaLabel: '体验 Tangly Starter'
  },
  {
    id: 'tangly-risk-lab',
    name: 'Tangly Risk Lab',
    badge: '交易与风控实验室',
    url: 'https://trader.tangly1024.com',
    description:
      '将仓位风险管理、盈亏比模拟与交易纪律可视化的数据实验室，重风控边界而非盲目喊单。',
    ctaLabel: '进入 Risk Lab'
  },
  {
    id: 'tangly-seo',
    name: 'Tangly SEO',
    badge: '内容增长工具',
    url: 'https://seo.tangly1024.com',
    description:
      '聚焦独立站内容结构体检、语义布局与高转化搜索意图诊断的实用工具。',
    ctaLabel: '打开 Tangly SEO'
  }
]

export const ALLOWED_PRODUCT_HOSTNAMES = new Set([
  'www.tangly1024.com',
  'tangly1024.com',
  'starter.tangly1024.com',
  'trader.tangly1024.com',
  'seo.tangly1024.com',
  'blog.tangly1024.com',
  'notionnext.tangly1024.com'
])

export const HERO_CAROUSEL_PROMPTS = [
  '问问 Tangly：如何搭建只读规划 + 本地执行的 AI 编程工作流？',
  '如何用 NotionNext 打造高转化一人公司官网与内容飞轮？',
  '主站 Tangly Starter 和 Tangly Risk Lab 分别能解决什么问题？',
  '交易里常说的信息差、信任差和主线节奏控制该怎么落地？'
]

export const DEFAULT_CONTEXT_CHIPS = [
  'Tangly 的 AI 编程工作流是怎么分工的？',
  '主站有哪些实战项目或免费工具？',
  '如何从 0 到 1 搭建高转化个人 IP 与 NotionNext 独立站？'
]

export function corsHeaders(request, env = {}) {
  const origin = request?.headers?.get?.('origin') || ''
  const rawAllowed = env.COPILOT_CORS_ORIGINS || '*'
  const allowedList = String(rawAllowed)
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)

  const allowOrigin =
    allowedList.includes('*') || !origin
      ? '*'
      : allowedList.includes(origin)
        ? origin
        : 'https://blog.tangly1024.com'

  return {
    'access-control-allow-origin': allowOrigin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers':
      'content-type, authorization, x-copilot-admin-secret, x-copilot-device, x-copilot-sync-secret',
    'access-control-expose-headers':
      'X-Copilot-Cache, X-Copilot-Model, X-Copilot-Remaining-Turns, X-Copilot-Budget-Mode, X-Copilot-Admin'
  }
}

export function jsonResponse(body, init = {}) {
  return new Response(JSON.stringify(body), {
    status: init.status || 200,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...(init.headers || {})
    }
  })
}
