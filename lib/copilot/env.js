/**
 * 环境变量、鉴权密钥对比与访客指纹工具（纯 Web Standard API）
 */

import { DEFAULT_SERVICES_OFFER } from './constants.js'

const encoder = new TextEncoder()

export function normalizeEnv(envLike) {
  if (envLike && typeof envLike === 'object' && Object.keys(envLike).length > 0) {
    return envLike
  }
  if (typeof process !== 'undefined' && process.env) {
    return process.env
  }
  return {}
}

export function parseBoolFlag(value, fallback = false) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value !== 0
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true
    if (['false', '0', 'no', 'off', ''].includes(normalized)) return false
  }
  return fallback
}

export function parsePositiveNumber(value, fallback) {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

export async function sha256Hex(input) {
  const bytes = encoder.encode(String(input || ''))
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest) {
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    return Array.from(new Uint8Array(digest))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('')
  }
  // FNV fallback strictly for non-crypto test sandboxes
  let h1 = 2166136261
  for (let i = 0; i < bytes.length; i++) {
    h1 ^= bytes[i]
    h1 = Math.imul(h1, 16777619)
  }
  return (h1 >>> 0).toString(16).padStart(8, '0')
}

export async function timingSafeEqualSecret(expected, provided) {
  if (!expected || !provided) return false
  const a = await sha256Hex(String(expected).trim())
  const b = await sha256Hex(String(provided).trim())
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

export function extractAdminSecret(request, body = {}) {
  const headerSecret = request?.headers?.get?.('x-copilot-admin-secret')
  if (headerSecret && headerSecret.trim()) return headerSecret.trim()

  const authHeader = request?.headers?.get?.('authorization') || ''
  if (/^Bearer\s+/i.test(authHeader)) {
    return authHeader.replace(/^Bearer\s+/i, '').trim()
  }

  if (typeof body?.adminSecret === 'string' && body.adminSecret.trim()) {
    return body.adminSecret.trim()
  }

  return ''
}

export async function verifyAdminSecret(request, rawEnv, body = {}) {
  const env = normalizeEnv(rawEnv)
  const expected = env.COPILOT_ADMIN_SECRET || ''
  const provided = extractAdminSecret(request, body)

  if (!provided) {
    return { isAdmin: false, provided: false, reason: 'missing' }
  }
  if (!expected) {
    return { isAdmin: false, provided: true, reason: 'server_unconfigured' }
  }
  const ok = await timingSafeEqualSecret(expected, provided)
  return {
    isAdmin: ok,
    provided: true,
    reason: ok ? 'verified' : 'invalid_secret'
  }
}

export async function getClientIdentity(request, body = {}) {
  const rawIp =
    request?.headers?.get?.('cf-connecting-ip') ||
    request?.headers?.get?.('x-forwarded-for')?.split(',')[0]?.trim() ||
    request?.headers?.get?.('x-real-ip') ||
    '127.0.0.1'

  const rawDevice =
    request?.headers?.get?.('x-copilot-device') ||
    (typeof body?.deviceId === 'string' ? body.deviceId.trim() : '') ||
    request?.headers?.get?.('user-agent') ||
    'anonymous-browser'

  const ipHash = (await sha256Hex(`ip:${rawIp}`)).slice(0, 20)
  const deviceHash = (await sha256Hex(`dev:${rawDevice}`)).slice(0, 20)

  return { ipHash, deviceHash }
}

export function getCopilotRuntimeConfig(rawEnv) {
  const env = normalizeEnv(rawEnv)
  let offers = DEFAULT_SERVICES_OFFER
  if (env.COPILOT_SERVICES_OFFER) {
    try {
      const parsed = JSON.parse(env.COPILOT_SERVICES_OFFER)
      if (Array.isArray(parsed) && parsed.length > 0) offers = parsed
    } catch {
      // keep default offers
    }
  }

  return {
    enable: parseBoolFlag(env.COPILOT_ENABLE ?? env.NEXT_PUBLIC_COPILOT_ENABLE, true),
    brandName: env.COPILOT_BRAND_NAME || 'Tangly Copilot',
    freeDailyTurns: parsePositiveNumber(env.COPILOT_FREE_DAILY_TURNS, 8),
    unlockedDailyTurns: parsePositiveNumber(env.COPILOT_UNLOCKED_DAILY_TURNS, 25),
    dailyBudgetUsd: parsePositiveNumber(env.COPILOT_DAILY_BUDGET_USD, 1.5),
    geminiPaidKey: env.GEMINI_API_KEY || env.GOOGLE_GENERATIVE_AI_API_KEY || '',
    geminiFallbackKey: env.GEMINI_FALLBACK_FREE_KEY || '',
    notionToken: env.NOTION_TOKEN || '',
    blogDatabaseId: env.NOTION_PAGE_ID || 'bee1fccf-a3bd-47a1-a7be-83cc71372d83',
    configTableId: env.COPILOT_CONFIG_DB_ID || '3e14e96f-811c-41fc-bb3a-724f4ad228a0',
    crmDatabaseId: env.COPILOT_CRM_DB_ID || '',
    metricsDatabaseId: env.COPILOT_METRICS_DB_ID || '',
    crmDatabaseUrl: env.COPILOT_CRM_DB_URL || '',
    metricsDatabaseUrl: env.COPILOT_METRICS_DB_URL || '',
    notifyWebhookUrl: env.COPILOT_NOTIFY_WEBHOOK_URL || '',
    syncSecret: env.COPILOT_SYNC_SECRET || env.COPILOT_ADMIN_SECRET || '',
    offers
  }
}
