/**
 * /api/copilot/admin 私人秘书专属控制面与工具调度（严格鉴权拦截 401/403）
 */

import { corsHeaders, jsonResponse } from '../constants.js'
import { getCopilotRuntimeConfig, verifyAdminSecret } from '../env.js'
import {
  createNotionDraft,
  getDashboardBrief,
  queryVisitorPainpoints,
  searchPrivateDrafts,
  triggerKnowledgeSync
} from '../tools.js'

export async function handleAdminRequest(request, rawEnv) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'POST' && request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  let body = {}
  if (request.method === 'POST') {
    try {
      body = await request.json()
    } catch {
      body = {}
    }
  }

  const auth = await verifyAdminSecret(request, rawEnv, body)
  if (!auth.isAdmin) {
    return jsonResponse(
      {
        error:
          auth.reason === 'invalid_secret'
            ? 'COPILOT_ADMIN_SECRET 校验不通过，已拒绝访问'
            : 'Unauthorized: 缺少管理员鉴权口令 COPILOT_ADMIN_SECRET'
      },
      { status: auth.provided ? 403 : 401, headers }
    )
  }

  const config = getCopilotRuntimeConfig(rawEnv)
  const url = new URL(request.url)
  const action = String(body.action || url.searchParams.get('action') || 'verify')

  try {
    switch (action) {
      case 'verify':
        return jsonResponse(
          {
            ok: true,
            isAdmin: true,
            crmDbUrl: config.crmDatabaseUrl,
            metricsDbUrl: config.metricsDatabaseUrl
          },
          { headers }
        )
      case 'brief': {
        const data = await getDashboardBrief({ env: rawEnv, config, days: body.days || 7 })
        return jsonResponse({ ok: true, action, data }, { headers })
      }
      case 'painpoints': {
        const data = await queryVisitorPainpoints({
          env: rawEnv,
          config,
          request,
          limit: body.limit || 10
        })
        return jsonResponse({ ok: true, action, data }, { headers })
      }
      case 'search-drafts': {
        const data = await searchPrivateDrafts({
          env: rawEnv,
          config,
          query: body.query || '',
          limit: body.limit || 8
        })
        return jsonResponse({ ok: true, action, data }, { headers })
      }
      case 'create-draft': {
        const data = await createNotionDraft({ config, args: body.args || body })
        return jsonResponse({ ok: true, action, data }, { headers })
      }
      case 'sync': {
        const data = await triggerKnowledgeSync({
          env: rawEnv,
          clearCache: body.clearCache !== false
        })
        return jsonResponse({ ok: true, action, data }, { headers })
      }
      default:
        return jsonResponse({ error: `Unknown admin action: ${action}` }, { status: 400, headers })
    }
  } catch (err) {
    return jsonResponse({ error: `Admin action failed: ${err.message}` }, { status: 500, headers })
  }
}
