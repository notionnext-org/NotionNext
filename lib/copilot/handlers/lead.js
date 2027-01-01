/**
 * /api/copilot/lead 商业留资入库 Notion CRM + 原地解锁 25 轮额度 + 可选 Webhook 提醒
 */

import { BLOG_BASE_URL, corsHeaders, jsonResponse } from '../constants.js'
import { getClientIdentity, getCopilotRuntimeConfig } from '../env.js'
import { createPage, textToNotionRichText } from '../notionRest.js'
import { hasIpUnlockedToday, recordMetricsEvent, unlockDeviceQuota } from '../storage.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_REGEX = /^\+?[\d\s-]{8,20}$/
const WECHAT_REGEX = /^[a-zA-Z][-_a-zA-Z0-9]{5,19}$/

const CONTACT_PREFIX_REGEX = /^(微信|微信号|wx|wechat|手机|手机号|电话|邮箱|email)[:：\s]+/i

function isValidContact(contact = '') {
  const s = String(contact || '').trim().replace(CONTACT_PREFIX_REGEX, '').trim()
  if (s.length < 6 || s.length > 140) return false
  if (EMAIL_REGEX.test(s)) return true
  if (PHONE_REGEX.test(s) && s.replace(/\D/g, '').length >= 8) return true
  if (WECHAT_REGEX.test(s)) return true
  return false
}

const VALID_DIRECTIONS = new Set([
  'AI工作流顾问',
  '商业建站与IP系统',
  '交易风控交流',
  '其他合作'
])

const VALID_INTENTS = new Set(['🔥高意向', '⚡中意向', '🌱订阅解锁'])

function normalizeSourceUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return BLOG_BASE_URL
  try {
    const u = new URL(rawUrl)
    return u.toString()
  } catch {
    return BLOG_BASE_URL
  }
}

export async function handleLeadRequest(request, rawEnv) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  let body = {}
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ error: 'Invalid JSON' }, { status: 400, headers })
  }

  // 蜜罐字段拦截自动化脚本批量灌库
  const honeypot = String(body.hp_field || body.honeypot || body.company_website || '').trim()
  if (honeypot) {
    return jsonResponse({ error: '请求校验未通过，请刷新后重试' }, { status: 400, headers })
  }

  const contact = String(body.contact || '').trim()
  if (!isValidContact(contact)) {
    return jsonResponse(
      { error: '请填写有效的邮箱地址、手机号或微信号（6 位以上字母/数字/邮箱）' },
      { status: 400, headers }
    )
  }

  // 防刷硬门禁：同一 IP 每日仅允许解锁与入库 1 次（防换 deviceId 反复自举解锁 25 轮）
  const identity = await getClientIdentity(request, body)
  const alreadyUnlocked = await hasIpUnlockedToday(rawEnv, identity)
  if (alreadyUnlocked) {
    return jsonResponse(
      { error: '今日当前网络已提交过预约或解锁额度，请勿重复提交；如有急事请直接邮件联系 mail@tangly1024.com' },
      { status: 429, headers }
    )
  }

  const name = String(body.name || '').trim().slice(0, 80) || '博客访客'
  const direction = VALID_DIRECTIONS.has(body.direction) ? body.direction : 'AI工作流顾问'
  const intentLevel = VALID_INTENTS.has(body.intentLevel)
    ? body.intentLevel
    : /订阅|解锁/.test(`${direction}${body.painPoint || ''}`)
      ? '🌱订阅解锁'
      : /定制|报价|1v1|商业|合作|架构|企业/.test(`${direction}${body.painPoint || ''}${body.conversationSummary || ''}`)
        ? '🔥高意向'
        : '⚡中意向'

  const painPoint = String(body.painPoint || '').trim()
  const conversationSummary = String(body.conversationSummary || '').trim()
  const mergedSummary = [
    painPoint ? `核心痛点：${painPoint}` : '',
    conversationSummary ? `对话上下文摘要：${conversationSummary}` : ''
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 1900)

  const sourceUrl = normalizeSourceUrl(body.sourceUrl)
  const rawSite = String(body.sourceSite || '').trim().toLowerCase()
  let sourceHost = ''
  try {
    sourceHost = sourceUrl ? new URL(sourceUrl).hostname.toLowerCase() : ''
  } catch {}
  const sourceSite = ['blog', 'seo', 'starter'].includes(rawSite)
    ? rawSite
    : sourceHost === 'seo.tangly1024.com'
      ? 'seo'
      : sourceHost === 'starter.tangly1024.com'
        ? 'starter'
        : 'blog'
  const config = getCopilotRuntimeConfig(rawEnv)

  if (!config.notionToken || !config.crmDatabaseId) {
    return jsonResponse(
      { error: 'CRM 数据库尚未初始化或缺少 NOTION_TOKEN' },
      { status: 500, headers }
    )
  }

  try {
    const baseProps = {
      客户称呼: {
        title: textToNotionRichText(name)
      },
      联系方式: {
        rich_text: textToNotionRichText(contact)
      },
      需求方向: {
        select: { name: direction }
      },
      意向评级: {
        select: { name: intentLevel }
      },
      'AI 提炼痛点与对话摘要': {
        rich_text: textToNotionRichText(mergedSummary || '访客主动留资预约咨询')
      },
      '来源页面 URL': {
        url: sourceUrl
      },
      跟进状态: {
        select: { name: '待对接' }
      }
    }
    const extProps = {
      ...baseProps,
      来源站点: { select: { name: sourceSite } },
      '购买 SKU': { select: { name: 'free-lead' } }
    }
    let created
    try {
      created = await createPage(config.notionToken, {
        parent: { database_id: config.crmDatabaseId },
        properties: extProps
      })
    } catch {
      created = await createPage(config.notionToken, {
        parent: { database_id: config.crmDatabaseId },
        properties: baseProps
      })
    }

    await unlockDeviceQuota(rawEnv, identity)
    await recordMetricsEvent(rawEnv, { newLead: true, sourceSite })

    // Optional real-time webhook push (Feishu / Telegram / WeCom / generic JSON)
    if (config.notifyWebhookUrl) {
      fetch(config.notifyWebhookUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          msg_type: 'text',
          content: {
            text: `🎯 Tangly Copilot 新商机线索 [${intentLevel}]\n称呼: ${name}\n联系: ${contact}\n方向: ${direction}\n摘要: ${painPoint.slice(0, 140)}\nNotion: ${created.url}`
          },
          text: `Tangly Copilot 新线索: ${name} (${contact}) - ${direction}`
        })
      }).catch(() => {})
    }

    return jsonResponse(
      {
        ok: true,
        leadId: created.id,
        leadUrl: created.url,
        unlockedDailyTurns: config.unlockedDailyTurns,
        message: '✅ 已送达 Tangly 私人工作台，并附上本次对话简报，Tangly 将在 24h 内与你对接'
      },
      { headers }
    )
  } catch (err) {
    return jsonResponse(
      { error: `写入 Notion CRM 失败：${err.message}` },
      { status: 502, headers }
    )
  }
}
