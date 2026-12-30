/**
 * 自助订单提取与权益查询引擎（/api/billing/lookup & /api/billing/download）
 */

import { SEO_BASE_URL, STARTER_BASE_URL, corsHeaders, jsonResponse } from '../copilot/constants.js'
import { kvGetJson } from '../copilot/storage.js'
import { getSkuConfig } from './catalog.js'

export async function handleOrderLookupRequest(request, rawEnv) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'POST' && request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  let email = ''
  let orderId = ''
  let accessToken = ''
  let reportId = ''

  if (request.method === 'GET') {
    const u = new URL(request.url)
    email = (u.searchParams.get('email') || '').trim().toLowerCase()
    orderId = (u.searchParams.get('orderId') || '').trim()
    accessToken = (u.searchParams.get('accessToken') || u.searchParams.get('token') || '').trim()
    reportId = (u.searchParams.get('reportId') || '').trim()
  } else {
    let body = {}
    try {
      body = await request.json()
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body' }, { status: 400, headers })
    }
    email = String(body.email || '').trim().toLowerCase()
    orderId = String(body.orderId || '').trim()
    accessToken = String(body.accessToken || body.token || '').trim()
    reportId = String(body.reportId || '').trim()
  }

  if (reportId) {
    const rep = await kvGetJson(rawEnv, `billing:report:${reportId}`)
    if (!rep) {
      return jsonResponse({ ok: false, error: '未找到对应报告记录' }, { status: 404, headers })
    }
    return jsonResponse({ ok: true, report: rep }, { headers })
  }

  if (!accessToken && !(email && orderId)) {
    return jsonResponse(
      { ok: false, error: '请输入「购买邮箱 + 订单号」，或直接输入您的提取凭证码 (TGLY-...)' },
      { status: 400, headers }
    )
  }

  let matchedOrders = []
  if (accessToken) {
    const byTok =
      (await kvGetJson(rawEnv, `billing:token:${accessToken}`)) ||
      (await kvGetJson(rawEnv, `billing:token:${accessToken.toUpperCase()}`))
    if (byTok) matchedOrders = [byTok]
  } else if (email && orderId) {
    const directOrder = await kvGetJson(rawEnv, `billing:order:${orderId}`)
    if (directOrder && String(directOrder.email || '').toLowerCase() === email) {
      matchedOrders = [directOrder]
    } else {
      const byNum = await kvGetJson(rawEnv, `billing:ordernum:${orderId.replace(/^#/, '')}`)
      if (byNum?.orderId) {
        const rec = await kvGetJson(rawEnv, `billing:order:${byNum.orderId}`)
        if (rec && String(rec.email || '').toLowerCase() === email) {
          matchedOrders = [rec]
        }
      }
      if (matchedOrders.length === 0) {
        const list = (await kvGetJson(rawEnv, `billing:email:${email}`)) || []
        matchedOrders = list.filter(
          o => String(o.orderId) === orderId || String(o.orderNumber) === orderId.replace(/^#/, '')
        )
      }
    }
  }

  if (matchedOrders.length === 0) {
    return jsonResponse(
      { ok: false, error: '未匹配到订单记录，请确认购买邮箱与订单号/凭证码是否一致。' },
      { status: 404, headers }
    )
  }

  const hydrated = []
  for (const order of matchedOrders) {
    const latestTokenRec = order.accessToken
      ? await kvGetJson(rawEnv, `billing:token:${order.accessToken}`)
      : null
    const merged = latestTokenRec ? { ...order, ...latestTokenRec } : order
    const skuCfg = getSkuConfig(merged.sku)
    const reportBodies = []
    for (const r of (merged.reports || []).slice(0, 5)) {
      const fullRep = await kvGetJson(rawEnv, `billing:report:${r.reportId}`)
      if (fullRep) reportBodies.push(fullRep)
    }
    hydrated.push({
      orderId: merged.orderId,
      orderNumber: merged.orderNumber,
      sku: merged.sku,
      productName: merged.productName || skuCfg?.name || merged.sku,
      amountUsd: merged.amountUsd,
      status: merged.status || 'paid',
      accessToken: merged.accessToken,
      creditsTotal: merged.creditsTotal ?? skuCfg?.credits ?? 1,
      creditsRemaining: merged.creditsRemaining ?? 0,
      sourceSite: merged.sourceSite,
      targetUrl: merged.targetUrl || '',
      createdAt: merged.createdAt,
      deliverables: {
        canDownloadProduct01: merged.sku === 'tangly-os-pro' && merged.status !== 'refunded',
        downloadGuideUrl: `/api/billing/download?token=${encodeURIComponent(merged.accessToken)}`,
        seoAuditPageUrl: `${SEO_BASE_URL}/?token=${encodeURIComponent(merged.accessToken)}`,
        starterPageUrl: STARTER_BASE_URL
      },
      reports: reportBodies
    })
  }

  return jsonResponse({ ok: true, orders: hydrated }, { headers })
}

export async function handleOrderDownloadRequest(request, rawEnv) {
  const headers = corsHeaders(request, rawEnv)
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers })
  }
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, { status: 405, headers })
  }

  const u = new URL(request.url)
  const token = (u.searchParams.get('token') || '').trim()
  const format = (u.searchParams.get('format') || 'md').toLowerCase()
  if (!token) {
    return jsonResponse({ ok: false, error: '缺少提取凭证码 token' }, { status: 401, headers })
  }

  const record =
    (await kvGetJson(rawEnv, `billing:token:${token}`)) ||
    (await kvGetJson(rawEnv, `billing:token:${token.toUpperCase()}`))
  if (!record || record.status === 'refunded') {
    return jsonResponse({ ok: false, error: '无效或已失效的提取凭证码' }, { status: 403, headers })
  }

  const skuCfg = getSkuConfig(record.sku)
  const externalZipUrl = String(rawEnv.PRODUCT01_DOWNLOAD_URL || '').trim()

  if (format === 'zip') {
    if (record.sku !== 'tangly-os-pro') {
      return jsonResponse({ ok: false, error: '当前凭证对应 SKU 不包含源码套件 ZIP 资产' }, { status: 403, headers })
    }
    if (externalZipUrl && /^https?:\/\//i.test(externalZipUrl)) {
      return Response.redirect(externalZipUrl, 302)
    }
    const asset = await kvGetJson(rawEnv, 'billing:asset:product01-zip-b64')
    if (asset?.base64) {
      const binStr = atob(asset.base64)
      const bytes = new Uint8Array(binStr.length)
      for (let i = 0; i < binStr.length; i++) {
        bytes[i] = binStr.charCodeAt(i)
      }
      return new Response(bytes, {
        status: 200,
        headers: {
          ...headers,
          'content-type': 'application/zip',
          'content-disposition': `attachment; filename="${asset.filename || 'tangly-os-pro-v1.0.zip'}"`
        }
      })
    }
    return jsonResponse(
      {
        ok: false,
        error: '鉴权下载通道已验证通过，但线上暂未上传脱敏套件 ZIP（PRODUCT01_DOWNLOAD_URL 或 KV 资产未绑定）。',
        archivePathHint: 'dist-products/tangly-os-pro-v1.0.zip',
        accessToken: record.accessToken
      },
      { status: 404, headers }
    )
  }

  const kvAssetMeta = await kvGetJson(rawEnv, 'billing:asset:product01-zip-meta')
  const authZipDownloadUrl =
    externalZipUrl ||
    (kvAssetMeta?.available
      ? `/api/billing/download?token=${encodeURIComponent(record.accessToken)}&format=zip`
      : '')

  const quickstartMd = `# Tangly OS · 一人公司高转化官网商业套件 (Pro Boilerplate) 交付凭证

- **授权凭证码**: \`${record.accessToken}\`
- **订单号**: #${record.orderNumber || record.orderId}
- **授权邮箱**: ${record.email || '已验证客户'}
- **包含权益**: ${skuCfg?.deliverySummary || record.productName}

## 1. 源码模板包获取（鉴权保护，严禁公开目录裸露）
${
  authZipDownloadUrl
    ? `- 授权直下入口（已绑定您的提取凭证码）：${authZipDownloadUrl}`
    : `- 当前站点未配置公共直链；您的凭证码 \`${record.accessToken}\` 已核销入账，可通过右下角 Tangly Copilot 工作台或联系主理人工作台核验提取脱敏商业包（仓库标准构建产物：\`dist-products/tangly-os-pro-v1.0.zip\`）。`
}

## 2. 5 分钟开箱部署步骤
1. 解压模板包后运行 \`yarn install\`。
2. 复制 \`.env.example\` 为 \`.env.local\`，填入你自己的 \`NOTION_PAGE_ID\`、\`NOTION_TOKEN\`、\`GEMINI_API_KEY\` 与 \`LEMONSQUEEZY_API_KEY\`。
3. 运行 \`node scripts/copilot/manage.mjs init --authorized=yes\` 自动初始化你的 Notion 私有 CRM 与日报表。
4. 本地验证：\`NEXT_PUBLIC_SITE_MODE=starter yarn dev\`（或 \`yarn export\` 部署至 Cloudflare Pages / Vercel）。
5. 您的订单同时包含 **${record.creditsRemaining ?? 10} 次** \`seo.tangly1024.com\` 深度 SEO & GEO 修复代码包生成额度，直接使用上方凭证码即可核销！
`

  if (format === 'json') {
    return jsonResponse(
      {
        ok: true,
        accessToken: record.accessToken,
        sku: record.sku,
        downloadUrl: authZipDownloadUrl || null,
        requiresManualOrEnvUrl: !authZipDownloadUrl,
        creditsRemaining: record.creditsRemaining ?? 0,
        quickstartMarkdown: quickstartMd
      },
      { headers }
    )
  }

  return new Response(quickstartMd, {
    status: 200,
    headers: {
      ...headers,
      'content-type': 'text/markdown; charset=utf-8',
      'content-disposition': `attachment; filename="tangly-os-pro-${record.accessToken}.md"`
    }
  })
}
