/**
 * /api/copilot/sync 增量知识库同步 / Webhook 触发器（严格鉴权）
 */

import { corsHeaders, jsonResponse } from '../constants.js'
import { getCopilotRuntimeConfig, timingSafeEqualSecret, verifyAdminSecret } from '../env.js'
import { triggerKnowledgeSync } from '../tools.js'

export async function handleSyncRequest(request, rawEnv) {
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
    body = {}
  }

  const config = getCopilotRuntimeConfig(rawEnv)
  const adminAuth = await verifyAdminSecret(request, rawEnv, body)
  const syncHeader = request.headers.get('x-copilot-sync-secret') || body.syncSecret || ''
  const syncOk = config.syncSecret && syncHeader ? await timingSafeEqualSecret(config.syncSecret, syncHeader) : false

  if (!adminAuth.isAdmin && !syncOk) {
    return jsonResponse(
      { error: 'Unauthorized: 缺少有效的管理员或同步密钥' },
      { status: 401, headers }
    )
  }

  try {
    const result = await triggerKnowledgeSync({
      env: rawEnv,
      clearCache: body.clearCache !== false
    })
    return jsonResponse(result, { headers })
  } catch (err) {
    return jsonResponse({ error: `Sync failed: ${err.message}` }, { status: 500, headers })
  }
}
