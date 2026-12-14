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
export const SEO_BASE_URL = 'https://seo.tangly1024.com'
export const STARTER_BASE_URL = 'https://starter.tangly1024.com'
export const MAIN_SITE_URL = 'https://www.tangly1024.com'

export const DEFAULT_SERVICES_OFFER = [
  {
    id: 'tangly-os-pro',
    title: 'Tangly OS · 一人公司高转化官网商业套件',
    tag: '$59 一次性买断',
    description:
      '深度精修 NotionNext 商业主题 + 双模态 Copilot 源码 + 满分 SEO/GEO/llms.txt + Lemon Squeezy 收银集成模板。',
    url: `${STARTER_BASE_URL}/#shelf`,
    ctaLabel: '前往 Starter 获取套件'
  },
  {
    id: 'seo-audit-pack',
    title: '独立站 SEO & GEO 深度体检与 30 天增长弹药包',
    tag: '$9.9 单次解锁',
    description:
      '30 秒实时检测独立站技术漏水点与 AI 搜索可见度，生成定制修复代码包、llms.txt 与 30 个购买意图长尾词矩阵。',
    url: SEO_BASE_URL,
    ctaLabel: '进入 SEO & GEO Lab 体检'
  },
  {
    id: 'ai-workflow',
    title: 'AI 一人公司与自动化工作流 1v1 架构诊断',
    tag: '$199 限额 3 席/月',
    description:
      '拆解研发/内容 AI 流水线改造、商业官网矩阵落地与私有知识库建设（可全额抵扣后续定制工程款）。',
    url: `${STARTER_BASE_URL}/#diagnosis-1v1`,
    ctaLabel: '预约 1v1 架构诊断'
  }
]

export const PRODUCT_CATALOG = [
  {
    id: 'tangly-seo',
    name: 'Tangly SEO & GEO Lab',
    badge: '免费体检 + $9.9 深度包',
    url: SEO_BASE_URL,
    description:
      'AI 时代独立站实时体检舱 + 12 讲交互式实战手册，30 秒诊断传统 SEO 防漏与大模型 GEO 引用力。',
    ctaLabel: '30秒深度体检'
  },
  {
    id: 'tangly-starter',
    name: 'Tangly Launchpad · 商业工场',
    badge: 'MVP 沙盒 + $59 套件',
    url: STARTER_BASE_URL,
    description:
      '3 分钟一人公司 MVP 商业闭环推演沙盒，及开箱即售的 Tangly OS 商业官网套件、体检包与 1v1 架构诊断。',
    ctaLabel: '进入商业工场'
  },
  {
    id: 'main-site',
    name: 'Tangly 主站 · 品牌与项目矩阵',
    badge: '主站中枢',
    url: MAIN_SITE_URL,
    description:
      '汇聚 Tangly 博客、SEO & GEO Lab、Launchpad 商业工场与 Risk Lab 风险教育。',
    ctaLabel: '访问 www.tangly1024.com'
  },
  {
    id: 'tangly-risk-lab',
    name: 'Tangly Risk Lab',
    badge: '交易与风控实验室',
    url: 'https://trader.tangly1024.com',
    description:
      '将仓位风险管理、盈亏比模拟与交易纪律可视化的数据实验室，重风控边界而非盲目喊单。',
    ctaLabel: '进入 Risk Lab'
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
