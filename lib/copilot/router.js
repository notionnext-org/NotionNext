/**
 * 四层成本漏斗路由器：
 * L0 语义与高频缓存 -> L1 gemini-4-hydrogen -> L2 gemini-4-neon (高意向商业转化 / 私人秘书) -> L3 限流与日预算硬熔断
 */

import { COPILOT_MODELS } from './constants.js'
import { getDailyMetrics } from './storage.js'

const COMMERCIAL_INTENT_REGEX =
  /(定制|报价|费用|多少钱|收费|咨询|1v1|一对一|企业改造|架构诊断|商业合作|接私活|外包|建站服务|买断|付费|怎么合作|联系\s*tangly|预约|加微信|企业工作流)/i

const COMPLEX_PRODUCT_LEAD_REGEX =
  /(官网定制|一人公司官网|内容自动化工作流|商业方案|部署方案定制|团队培训|顾问)/i

export function detectCommercialIntent(query = '', history = []) {
  const combined = `${query}\n${history
    .slice(-2)
    .map(m => m.text || m.content || '')
    .join('\n')}`
  const direct = COMMERCIAL_INTENT_REGEX.test(query)
  const holistic = COMPLEX_PRODUCT_LEAD_REGEX.test(combined)
  return {
    isCommercial: direct || holistic,
    reason: direct ? 'commercial_keyword' : holistic ? 'commercial_context' : 'general_qa'
  }
}

export async function decideRouting({
  env,
  config,
  query,
  history = [],
  isAdmin = false,
  quotaStatus = { exceeded: false }
}) {
  const metrics = await getDailyMetrics(env)
  const spendUsd = Number(metrics.spendUsd || 0)
  const dailyBudgetUsd = Number(config.dailyBudgetUsd || 1.5)
  // 预留 10% 缓冲，防止 KV 最终一致性与并发请求击穿日预算硬上限
  const softBudgetUsd = dailyBudgetUsd * 0.9
  const budgetTripped = !isAdmin && spendUsd >= softBudgetUsd
  const intent = detectCommercialIntent(query, history)

  // Tier selection
  const targetModel =
    isAdmin || intent.isCommercial ? COPILOT_MODELS.pro : COPILOT_MODELS.fast

  // Key selection under hard USD circuit breaker
  let activeApiKey = config.geminiPaidKey
  let budgetMode = 'paid'

  if (budgetTripped) {
    if (config.geminiFallbackKey) {
      activeApiKey = config.geminiFallbackKey
      budgetMode = 'fallback_free_pool'
    } else {
      activeApiKey = ''
      budgetMode = 'circuit_breaker_cache_only'
    }
  } else if (!activeApiKey && config.geminiFallbackKey) {
    activeApiKey = config.geminiFallbackKey
    budgetMode = 'fallback_free_pool'
  }

  return {
    model: budgetTripped && config.geminiFallbackKey ? COPILOT_MODELS.fast : targetModel,
    activeApiKey,
    budgetMode,
    budgetTripped,
    spendUsd,
    dailyBudgetUsd,
    isCommercial: intent.isCommercial,
    intentReason: intent.reason,
    quotaExceeded: !isAdmin && Boolean(quotaStatus?.exceeded)
  }
}
