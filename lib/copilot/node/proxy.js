/**
 * Node 环境防呆引导器：
 * 1. 检测 socks5:// HTTPS_PROXY（会导致 Node fetch ECONNRESET）并自动修复为 http://127.0.0.1:10808 + undici ProxyAgent
 * 2. 安全加载本地 .env.copilot.local 与已配置凭证（绝不打印密钥值）
 */

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

let proxyConfigured = false
let localEnvLoaded = false

export function parseDotEnv(content) {
  const out = {}
  for (const rawLine of String(content || '').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const idx = line.indexOf('=')
    if (idx <= 0) continue
    const key = line.slice(0, idx).trim()
    let val = line.slice(idx + 1).trim()
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    out[key] = val
  }
  return out
}

export function ensureProxyConfigured() {
  if (proxyConfigured) return
  proxyConfigured = true

  const rawHttps = process.env.HTTPS_PROXY || process.env.https_proxy || ''
  const rawHttp = process.env.HTTP_PROXY || process.env.http_proxy || ''
  const fallbackHttpProxy = /^http:\/\//i.test(rawHttp)
    ? rawHttp
    : 'http://127.0.0.1:10808'

  if (/^socks5h?:\/\//i.test(rawHttps) || !rawHttps) {
    if (/^socks5h?:\/\//i.test(rawHttps)) {
      process.env.HTTPS_PROXY = fallbackHttpProxy
      process.env.https_proxy = fallbackHttpProxy
      process.env.HTTP_PROXY = fallbackHttpProxy
      process.env.http_proxy = fallbackHttpProxy
    }
  }

  const targetProxy = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || ''
  if (/^https?:\/\//i.test(targetProxy)) {
    try {
      const undici = require('undici')
      if (undici?.ProxyAgent && undici?.setGlobalDispatcher) {
        undici.setGlobalDispatcher(new undici.ProxyAgent(targetProxy))
      }
    } catch {
      // undici global dispatcher optional in production containers without proxy
    }
  }
}

export function loadLocalEnvFiles(cwd = process.cwd()) {
  if (localEnvLoaded) return
  localEnvLoaded = true

  const files = [
    path.join(cwd, '.env.copilot.local'),
    path.join(cwd, '.env.local'),
    path.join(cwd, '.env')
  ]

  for (const filePath of files) {
    if (!fs.existsSync(filePath)) continue
    try {
      const parsed = parseDotEnv(fs.readFileSync(filePath, 'utf8'))
      for (const [k, v] of Object.entries(parsed)) {
        if (!process.env[k] && v) {
          process.env[k] = v
        }
      }
    } catch {
      // ignore malformed local file
    }
  }

  // Fallback read of Tangly blog deploy token if still unset locally
  if (!process.env.NOTION_TOKEN) {
    const blogDeployEnv = 'E:/Notion博客/.env.local.deploy'
    if (fs.existsSync(blogDeployEnv)) {
      try {
        const parsed = parseDotEnv(fs.readFileSync(blogDeployEnv, 'utf8'))
        if (parsed.NOTION_TOKEN) {
          process.env.NOTION_TOKEN = parsed.NOTION_TOKEN
        }
      } catch {
        // ignore
      }
    }
  }

  // Fallback read of local Magpie Google Paid + Fallback Key if running locally
  if (!process.env.GEMINI_API_KEY) {
    const home = process.env.USERPROFILE || process.env.HOME || ''
    const magpieProviders = path.join(home, '.config', 'magpie', 'providers.json')
    if (home && fs.existsSync(magpieProviders)) {
      try {
        const json = JSON.parse(fs.readFileSync(magpieProviders, 'utf8'))
        const google = (json.providers || []).find(p => p.id === 'google')
        if (google?.key && typeof google.key === 'string') {
          process.env.GEMINI_API_KEY = google.key
        }
        if (!process.env.GEMINI_FALLBACK_FREE_KEY && Array.isArray(google?.keys)) {
          const fallbackObj = google.keys.find(k => k?.key)
          if (fallbackObj?.key) {
            process.env.GEMINI_FALLBACK_FREE_KEY = fallbackObj.key
          }
        }
      } catch {
        // ignore
      }
    }
  }
}

export function bootstrapNodeRuntime(cwd = process.cwd()) {
  ensureProxyConfigured()
  loadLocalEnvFiles(cwd)
}
