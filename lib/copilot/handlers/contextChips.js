/**
 * /api/copilot/context-chips 返回当前页面上下文的 3 条动态延伸追问、轮播引导语与公开配额状态
 */

import {
  DEFAULT_CONTEXT_CHIPS,
  HERO_CAROUSEL_PROMPTS,
  corsHeaders,
  jsonResponse
} from '../constants.js'
import { getClientIdentity, getCopilotRuntimeConfig } from '../env.js'
import { getQuotaStatus, loadPublicIndex } from '../storage.js'

function buildChipsForPost(title = '', category = '', slug = '') {
  const cleanTitle = String(title || '').trim()
  const cat = String(category || '').trim()
  if (!cleanTitle) {
    return DEFAULT_CONTEXT_CHIPS
  }

  const chips = [
    `用 3 句话提炼《${cleanTitle.slice(0, 26)}》最反直觉的核心判断？`
  ]

  if (/ai|agent|工作流|coding|copilot/i.test(`${cleanTitle} ${cat} ${slug}`)) {
    chips.push('这套 AI 工作流如何从 0 到 1 落到我的真实业务或代码项目里？')
    chips.push('主站 Tangly Starter 或双站工具矩阵能直接加速哪一步？')
  } else if (/交易|风险|风控|趋势|信息差|trust|risk/i.test(`${cleanTitle} ${cat} ${slug}`)) {
    chips.push('文章里的系统规则与仓位风控边界，在 Tangly Risk Lab 里怎么验证？')
    chips.push('普通人最容易在哪一步破坏原本设定好的系统纪律？')
  } else if (/notionnext|建站|seo|主题|部署/i.test(`${cleanTitle} ${cat} ${slug}`)) {
    chips.push('如果要用 NotionNext 打造高转化个人品牌官网，哪些配置最关键？')
    chips.push('部署上线或主题改造时最容易踩的 2 个坑是什么？')
  } else {
    chips.push(`结合这篇《${cleanTitle.slice(0, 20)}》，给 3 条能立刻执行的落地动作？`)
    chips.push('主站 www.tangly1024.com 有哪些配套工具或服务能衔接这一步？')
  }
  return chips.slice(0, 3)
}

export async function handleContextChipsRequest(request, rawEnv) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  const url = new URL(request.url)
  const slug = url.searchParams.get('slug') || ''
  const postId = url.searchParams.get('postId') || ''
  let title = url.searchParams.get('title') || ''
  let category = url.searchParams.get('category') || ''

  const config = getCopilotRuntimeConfig(rawEnv)
  const identity = await getClientIdentity(request)
  const [publicIndex, quota] = await Promise.all([
    loadPublicIndex(rawEnv, request),
    getQuotaStatus(rawEnv, identity, config)
  ])

  if ((!title || !category) && (postId || slug)) {
    const cleanSlug = slug.replace(/^\/+/, '').trim()
    const matched = (publicIndex.posts || []).find(
      p => (postId && p.pageId === postId) || (cleanSlug && p.slug === cleanSlug)
    )
    if (matched) {
      title = title || matched.title
      category = category || matched.category
    }
  }

  return jsonResponse(
    {
      ok: true,
      brandName: config.brandName,
      chips: buildChipsForPost(title, category, slug),
      carouselPrompts: HERO_CAROUSEL_PROMPTS,
      offers: config.offers,
      quota: {
        unlocked: quota.unlocked,
        limit: quota.limit,
        remaining: quota.remaining,
        freeDailyTurns: config.freeDailyTurns,
        unlockedDailyTurns: config.unlockedDailyTurns
      },
      knowledgeStats: {
        docsCount: publicIndex?.stats?.docsCount || publicIndex?.posts?.length || 0,
        chunksCount: publicIndex?.stats?.chunksCount || publicIndex?.chunks?.length || 0,
        generatedAt: publicIndex?.generatedAt || null
      }
    },
    { headers }
  )
}
